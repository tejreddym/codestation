// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { executeWorkflowCheck, parseWorkflowCheck, parseCheckSchema, WorkflowCheckError, type WorkflowCheck } from './workflow-checks';
import { executePipeline, executeWorkflowStep, outputFormat, parseRecipe, validatePipeline, exportRecipeAsJson, type Recipe } from './workflows';
import { BatchWorkflowError, runWorkflowFile } from './batch-workflows';
import { exportCollections, importCollections } from './collections';
import { RedactionSession } from '../tools/redaction/engine';
import { strFromU8, unzipSync } from 'fflate';
const required: WorkflowCheck = { check: 'json-required', paths: ['/id'], scope: 'root' };
const unique: WorkflowCheck = { check: 'csv-unique', columns: ['id'] };
const recipe = (source: Recipe['source'], steps: Recipe['steps']): Recipe => ({ version: 3, source, steps });

describe('Input-preserving declarative workflow checks', () => {
  it('preserves exact JSON bytes, escapes pointer keys, and treats false/zero/null/empty as present', async () => {
    const input = '\uFEFF{ "a/b": {"~key":null}, "zero":0,"false":false,"empty":"" }\r\n';
    expect(await executeWorkflowCheck({ ...required, paths: ['/a~1b/~0key', '/zero', '/false', '/empty'] }, input)).toBe(input);
    await expect(executeWorkflowCheck({ ...required, paths: ['/missing'] }, input)).rejects.toMatchObject({ failure: { code: 'JSON_FIELD_MISSING', locations: ['/missing'] } });
  });
  it('checks every top-level array item and rejects empty arrays or invalid array indices', async () => {
    const check = { ...required, scope: 'each-item' as const };
    await expect(executeWorkflowCheck(check, '[{"id":1},{"other":"private-marker"}]')).rejects.toMatchObject({ failure: { locations: ['/1/id'] } });
    await expect(executeWorkflowCheck(check, '[]')).rejects.toThrow(/nonempty top-level/);
    await expect(executeWorkflowCheck({ ...required, paths: ['/01'] }, '[1,2]')).rejects.toThrow(/missing/);
    expect(await executeWorkflowCheck({ ...required, paths: ['/0'] }, '[null]')).toBe('[null]');
  });
  it('uses own properties, literal empty keys and prototype-looking fields safely', async () => {
    expect(await executeWorkflowCheck({ ...required, paths: ['/__proto__', '/'] }, '{"__proto__":"private","":0}')).toContain('private');
    await expect(executeWorkflowCheck({ ...required, paths: ['/toString'] }, '{}')).rejects.toThrow(/missing/);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('validates types, nested required fields, numeric bounds, items and additionalProperties', async () => {
    const check: WorkflowCheck = { check: 'json-schema', schema: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'object', required: ['id'], properties: { id: { type: 'integer', minimum: 1, maximum: 9 }, name: { type: 'string', minLength: 1 } }, additionalProperties: false } } };
    const input = '[{"id":1,"name":"Ada"}]'; expect(await executeWorkflowCheck(check, input)).toBe(input);
    await expect(executeWorkflowCheck(check, '[{"id":0,"extra":"private-marker"},{}]')).rejects.toMatchObject({ failure: { code: 'JSON_SCHEMA_MISMATCH', locations: ['/0/id', '/0/extra', '/1/id'] } });
    await expect(executeWorkflowCheck(check, '[]')).rejects.toThrow(/schema check failed/);
  });
  it('counts Unicode code points and supports booleans and empty required lists', async () => {
    expect(await executeWorkflowCheck({ check: 'json-schema', schema: { type: 'string', minLength: 1, maxLength: 1 } }, '"😀"')).toBe('"😀"');
    expect(parseCheckSchema({ required: [] })).toEqual({ required: [] });
    expect(await executeWorkflowCheck({ check: 'json-schema', schema: true }, 'null')).toBe('null');
    await expect(executeWorkflowCheck({ check: 'json-schema', schema: false }, 'null')).rejects.toThrow(/schema check failed/);
  });
  it.each([{ $ref: 'https://example.com/schema' }, { pattern: '.*' }, { enum: ['private-value'] }, { default: 'private' }, { examples: ['private'] }, { oneOf: [{}] }, { type: 'object', properties: { x: { type: 42 } } }, { minItems: 2, maxItems: 1 }])('rejects unsupported/invalid schema instructions %j', schema => {
    expect(() => parseCheckSchema(schema)).toThrow();
  });
  it('rejects malformed paths, unknown fields and invalid ranges before execution', () => {
    for (const value of [{ ...required, paths: ['id'] }, { ...required, paths: ['/bad~2'] }, { ...required, input: 'private' }, { ...required, paths: ['/id', '/id'] }, { check: 'csv-rows', min: 2, max: 1 }, { check: 'csv-rows', min: 0, max: 50001 }, { check: '__proto__' }, { check: 'json-schema' }]) expect(() => parseWorkflowCheck(value)).toThrow();
  });
  it('preserves quoted CSV bytes and uses a composite key without delimiter collisions', async () => {
    const input = '\uFEFFid,region,note\r\n"a,b",c,"hello\nworld"\r\na,"b,c",second\r\na,x,last\r\n';
    expect(await executeWorkflowCheck({ check: 'csv-unique', columns: ['id', 'region'] }, input)).toBe(input);
    await expect(executeWorkflowCheck(unique, input)).rejects.toMatchObject({ failure: { code: 'CSV_DUPLICATE_KEY', locations: ['data-row:2', 'data-row:3'] } });
  });
  it('compares CSV text exactly and reports duplicates without echoing cells', async () => {
    expect(await executeWorkflowCheck(unique, 'id\na\nA\n a')).toBe('id\na\nA\n a');
    try { await executeWorkflowCheck(unique, 'id,n\nprivate-id,1\nprivate-id,2'); throw new Error('expected failure'); }
    catch (cause) { expect(cause).toBeInstanceOf(WorkflowCheckError); expect(JSON.stringify(cause)).not.toContain('private-id'); expect((cause as Error).message).toContain('rows 1 and 2'); }
    await expect(executeWorkflowCheck(unique, 'id,n\n,1\n,2')).rejects.toThrow(/same selected key/);
  });
  it('counts data records, excluding headers and quoted newlines, with inclusive zero bounds', async () => {
    const input = 'id,n\n1,"a\nb"\n2,c\n'; expect(await executeWorkflowCheck({ check: 'csv-rows', min: 2, max: 2 }, input)).toBe(input);
    expect(await executeWorkflowCheck({ check: 'csv-rows', min: 0, max: 0 }, 'id,n\n')).toBe('id,n\n');
    await expect(executeWorkflowCheck({ check: 'csv-rows', min: 3, max: 5 }, input)).rejects.toMatchObject({ failure: { code: 'CSV_ROW_COUNT' } });
    await expect(executeWorkflowCheck(unique, 'other\n1')).rejects.toMatchObject({ failure: { code: 'CSV_COLUMN_MISSING', locations: ['id'] } });
  });
  it('rejects malformed/ambiguous inputs and enforces check bounds', async () => {
    for (const input of ['{"id":1,"id":2}', '{"id":9007199254740993}', '{']) await expect(executeWorkflowCheck(required, input)).rejects.toMatchObject({ failure: { code: 'INVALID_JSON' } });
    for (const input of ['id,id\n1,2', 'id,n\n"unfinished', 'id,n\n1']) await expect(executeWorkflowCheck(unique, input)).rejects.toBeInstanceOf(WorkflowCheckError);
    await expect(executeWorkflowCheck({ check: 'nonempty' }, 'x'.repeat(1000001))).rejects.toThrow(/exceeds/);
    await expect(executeWorkflowCheck(required, JSON.stringify(Array(50001).fill(null)))).rejects.toThrow(/50,000 nodes/);
    let schema: unknown = {}; for (let index = 0; index < 14; index++) schema = { items: schema }; expect(() => parseCheckSchema(schema)).toThrow(/12 levels/);
  });
  it('rejects empty results and leaves nonempty text byte-identical', async () => {
    await expect(executeWorkflowCheck({ check: 'nonempty' }, ' \n\t')).rejects.toMatchObject({ failure: { code: 'EMPTY_RESULT' } });
    expect(await executeWorkflowCheck({ check: 'nonempty' }, ' x\r\n')).toBe(' x\r\n');
  });
});

describe('Versioned recipes, execution and portability', () => {
  it('keeps v1/v2 recipes compatible and requires v3 for check objects', () => {
    for (const version of [1, 2] as const) expect(parseRecipe(JSON.stringify({ version, source: 'json', steps: ['json-formatter'] })).version).toBe(version);
    expect(() => parseRecipe(JSON.stringify({ version: 2, source: 'json', steps: [required] }))).toThrow();
    expect(() => parseRecipe(JSON.stringify(recipe('csv', [required])))).toThrow(/supported conversion/);
    expect(() => parseRecipe(JSON.stringify(recipe('json-array', [unique])))).toThrow(/supported conversion/);
    const checked = recipe('json-array', [required, 'json-minifier']); expect(outputFormat(checked)).toBe('json-array'); expect(validatePipeline(checked).valid).toBe(true);
  });
  it('passes original data downstream and records check success and structured failure', async () => {
    const checked = recipe('json', [required, 'json-minifier']); const input = '{ "id": 1 }';
    const result = await executePipeline(checked, input); expect(result.success).toBe(true); expect(result.steps[0]).toMatchObject({ input, output: input, check: { kind: 'json-required', status: 'passed' } }); expect(result.finalOutput).toBe('{"id":1}');
    const failure = await executePipeline(checked, '{"private-marker":1}'); expect(failure.stoppedAtStep).toBe(0); expect(failure.steps).toHaveLength(1); expect(failure.steps[0].failure).toMatchObject({ code: 'JSON_FIELD_MISSING' }); expect(failure.error).not.toContain('private-marker');
  });
  it('stops a batch file on a check, exposes structured locations, and counts successful checks', async () => {
    const checked = recipe('csv', [unique, { check: 'csv-rows', min: 1, max: 3 }, 'csv-to-json']);
    expect(await runWorkflowFile(checked, 'id\n1\n2')).toMatchObject({ checksPassed: 2, format: 'json-array' });
    try { await runWorkflowFile(checked, 'id\nprivate-id\nprivate-id'); throw new Error('expected failure'); }
    catch (cause) { expect(cause).toBeInstanceOf(BatchWorkflowError); expect((cause as BatchWorkflowError).failure).toMatchObject({ stepIndex: 0, check: { code: 'CSV_DUPLICATE_KEY' } }); expect((cause as Error).message).toContain('Step 1'); expect((cause as Error).message).not.toContain('private-id'); }
    const controller = new AbortController(); controller.abort(); await expect(executeWorkflowStep(required, '{"id":1}', {}, controller.signal)).rejects.toThrow(/cancelled/);
  });
  it('round-trips checks through recipe and collection exports while excluding input data', () => {
    const checked = recipe('json', [required, 'json-minifier']); expect(parseRecipe(exportRecipeAsJson(checked))).toEqual(checked);
    const input = [{ id: 'a', name: 'Checked', tools: ['json-formatter'], workflows: [{ id: 'w', name: 'Validate', recipe: { ...checked, input: 'private-original', options: { secret: 'private-option' } } }] }];
    const archive = exportCollections(input, new Set(['json-formatter'])); expect(archive).not.toContain('private-original'); expect(archive).not.toContain('private-option'); expect(importCollections(archive, new Set(['json-formatter']))[0].workflows![0].recipe).toEqual(checked);
  });
  it('includes validated v3 checks in reviewed reproduction packs without source values', async () => {
    const session = new RedactionSession(); const review = session.redact([{ id: 'document-1', format: 'json', input: '{"id":"private-value"}' }], [{ document: 'document-1', path: ['id'], action: 'mask' }]);
    const files = unzipSync(await session.pack(review.id, true, recipe('json', [required]))); expect(JSON.parse(strFromU8(files['workflow.json']))).toEqual(recipe('json', [required])); expect(Object.values(files).map(value => strFromU8(value)).join('')).not.toContain('private-value');
  });
});

it('rejects oversized or multibyte collection exports without silently dropping definitions', () => {
  const paths = Array.from({ length: 50 }, (_, index) => '/' + 'x'.repeat(180) + index);
  const checked = recipe('json', Array.from({ length: 3 }, () => ({ check: 'json-required' as const, paths, scope: 'root' as const })));
  const workflows = Array.from({ length: 20 }, (_, index) => ({ id: `w-${index}`, name: 'Large rules', recipe: checked }));
  const collections = [{ id: 'c', name: 'Keep these', tools: [], workflows }]; const original = JSON.stringify(collections);
  expect(() => exportCollections(collections, new Set())).toThrow(/512 KiB/); expect(JSON.stringify(collections)).toBe(original);
  const unicodePaths = Array.from({ length: 50 }, (_, index) => '/' + '界'.repeat(170) + index);
  const unicodeRecipe = recipe('json', Array.from({ length: 3 }, () => ({ check: 'json-required' as const, paths: unicodePaths, scope: 'root' as const })));
  expect(() => exportCollections([{ id: 'c', name: 'Unicode rules', tools: [], workflows: workflows.slice(0, 8).map(item => ({ ...item, recipe: unicodeRecipe })) }], new Set())).toThrow(/512 KiB/);
});
