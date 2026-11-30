/** Declarative recipe instructions. No samples, scripts, references or remote schemas. */
export type CheckSchema = boolean | {
  type?: 'null' | 'boolean' | 'object' | 'array' | 'number' | 'integer' | 'string';
  properties?: Record<string, CheckSchema>;
  required?: string[];
  items?: CheckSchema;
  additionalProperties?: boolean;
  minItems?: number; maxItems?: number;
  minLength?: number; maxLength?: number;
  minimum?: number; maximum?: number;
};
export type WorkflowCheck =
  | { check: 'json-required'; paths: string[]; scope: 'root' | 'each-item' }
  | { check: 'json-schema'; schema: CheckSchema }
  | { check: 'csv-unique'; columns: string[] }
  | { check: 'csv-rows'; min: number; max: number }
  | { check: 'nonempty' };
export type CheckFailure = { check: WorkflowCheck['check']; code: string; locations: string[] };
export class WorkflowCheckError extends Error {
  constructor(message: string, public readonly failure: CheckFailure) { super(message); this.name = 'WorkflowCheckError'; }
}
const own = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const pointerKey = (key: string) => key.replace(/~/g, '~0').replace(/\//g, '~1');
export const checkNames = { 'json-required': 'Require JSON fields', 'json-schema': 'Check JSON schema', 'csv-unique': 'Require unique CSV keys', 'csv-rows': 'Check CSV row count', nonempty: 'Require nonempty text' };
export function checkSource(check: WorkflowCheck): 'json' | 'csv' | 'any' { return check.check.startsWith('json-') ? 'json' : check.check.startsWith('csv-') ? 'csv' : 'any'; }
function list(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || !value.length || value.length > 50 || value.some(item => typeof item !== 'string' || !item.length || item.length > 200) || new Set(value).size !== value.length) throw new Error(`${label}: use 1–50 distinct nonempty strings, up to 200 characters each.`);
  return [...value];
}
export function pointerParts(path: string): string[] {
  if (!path.startsWith('/') || /~(?:[^01]|$)/.test(path)) throw new Error('JSON paths must be JSON Pointers beginning with /; escape ~ as ~0 and / as ~1.');
  const parts = path.slice(1).split('/'); if (parts.length > 30) throw new Error('JSON paths support up to 30 segments.');
  return parts.map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'));
}
export function parseCheckSchema(value: unknown): CheckSchema {
  let nodes = 0;
  function visit(schema: unknown, depth: number): CheckSchema {
    if (++nodes > 200 || depth > 12) throw new Error('Check schemas support 200 schema nodes and 12 levels.');
    if (typeof schema === 'boolean') return schema;
    if (!record(schema)) throw new Error('Each check schema must be an object or boolean.');
    const result: Record<string, unknown> = Object.create(null);
    const allowed = ['type', 'properties', 'required', 'items', 'additionalProperties', 'minItems', 'maxItems', 'minLength', 'maxLength', 'minimum', 'maximum'];
    if (Object.keys(schema).some(key => !allowed.includes(key))) throw new Error('Unsupported check schema keyword. Use only type, properties, required, items, additionalProperties, minItems/maxItems, minLength/maxLength and minimum/maximum.');
    for (const [key, item] of Object.entries(schema)) {
      if (key === 'type') {
        if (typeof item !== 'string' || !['null', 'boolean', 'object', 'array', 'number', 'integer', 'string'].includes(item)) throw new Error('Choose a supported single schema type.');
        result.type = item;
      } else if (key === 'properties') {
        if (!record(item) || Object.keys(item).length > 100 || Object.keys(item).some(name => name.length > 200)) throw new Error('Schema properties support up to 100 field names of 200 characters.');
        const properties: Record<string, CheckSchema> = Object.create(null);
        for (const [name, child] of Object.entries(item)) properties[name] = visit(child, depth + 1);
        result.properties = properties;
      } else if (key === 'items') result.items = visit(item, depth + 1);
      else if (key === 'required') {
        if (!Array.isArray(item) || item.length > 50 || item.some(name => typeof name !== 'string' || name.length > 200) || new Set(item).size !== item.length) throw new Error('Schema required must contain up to 50 distinct field names of at most 200 characters.');
        result.required = [...item];
      }
      else if (key === 'additionalProperties') {
        if (typeof item !== 'boolean') throw new Error('additionalProperties must be true or false.'); result[key] = item;
      } else {
        if (typeof item !== 'number' || !Number.isFinite(item) || (!['minimum', 'maximum'].includes(key) && (!Number.isSafeInteger(item) || item < 0 || item > 1_000_000))) throw new Error('Schema bounds must be finite numbers; lengths/counts must be integers from 0 to 1,000,000.');
        result[key] = item;
      }
    }
    for (const [min, max] of [['minItems', 'maxItems'], ['minLength', 'maxLength'], ['minimum', 'maximum']]) if (result[min] !== undefined && result[max] !== undefined && (result[min] as number) > (result[max] as number)) throw new Error('Schema minimum must not exceed maximum.');
    return result as CheckSchema;
  }
  if (value === undefined) throw new Error('A declared schema is required.');
  if (JSON.stringify(value).length > 16000) throw new Error('Check schemas support up to 16,000 characters.');
  return visit(value, 0);
}
export function parseWorkflowCheck(value: unknown): WorkflowCheck {
  if (!record(value) || typeof value.check !== 'string' || !own(checkNames, value.check)) throw new Error('Choose a supported workflow check.');
  const fields: Record<string, string[]> = { 'json-required': ['check', 'paths', 'scope'], 'json-schema': ['check', 'schema'], 'csv-unique': ['check', 'columns'], 'csv-rows': ['check', 'min', 'max'], nonempty: ['check'] };
  const allowedFields = fields[value.check];
  if (Object.keys(value).some(key => !allowedFields.includes(key))) throw new Error('Check instructions contain unsupported fields. Input data and arbitrary options are not accepted.');
  switch (value.check) {
    case 'json-required': {
      const paths = list(value.paths, 'Required JSON paths'); paths.forEach(pointerParts);
      if (value.scope !== 'root' && value.scope !== 'each-item') throw new Error('Choose root or each-item JSON scope.');
      return { check: value.check, paths, scope: value.scope };
    }
    case 'json-schema': return { check: value.check, schema: parseCheckSchema(value.schema) };
    case 'csv-unique': return { check: value.check, columns: list(value.columns, 'Unique CSV key columns') };
    case 'csv-rows': {
      const { min, max } = value;
      if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || (min as number) < 0 || (max as number) > 50000 || (min as number) > (max as number)) throw new Error('CSV row range must use integers with 0 ≤ minimum ≤ maximum ≤ 50,000.');
      return { check: value.check, min: min as number, max: max as number };
    }
    default: return { check: 'nonempty' };
  }
}

/** Returns the exact original string when a check succeeds. Errors contain locations, never cell/scalar values. */
export async function executeWorkflowCheck(raw: WorkflowCheck, input: string): Promise<string> {
  const check = parseWorkflowCheck(raw);
  const fail = (code: string, message: string, locations: string[] = []): never => { throw new WorkflowCheckError(message, { check: check.check, code, locations: locations.slice(0, 20) }); };
  if (input.length > 1_000_000 || new TextEncoder().encode(input).byteLength > 4 * 1024 * 1024) fail('INPUT_LIMIT', 'Check input exceeds 1,000,000 characters / 4 MiB.');
  if (check.check === 'nonempty') { if (!input.trim()) fail('EMPTY_RESULT', 'The result is empty or whitespace-only.'); return input; }
  if (check.check === 'csv-unique' || check.check === 'csv-rows') {
    const { parseCsv } = await import('../tools/json-data/csv');
    let rows: string[][]; try { rows = parseCsv(input.replace(/^\uFEFF/, '')); } catch { return fail('INVALID_CSV', 'The check requires valid comma-delimited CSV with consistent row widths.'); }
    const headers = rows[0];
    if (headers.length > 200 || headers.some(header => !header.trim() || header.length > 200) || new Set(headers).size !== headers.length) fail('CSV_HEADERS', 'CSV checks require up to 200 unique, nonempty headers of at most 200 characters.');
    if (rows.length > 50001 || rows.length * headers.length > 200000) fail('INPUT_LIMIT', 'CSV checks support 50,000 data rows and 200,000 cells.');
    if (check.check === 'csv-rows') {
      const count = rows.length - 1;
      if (count < check.min || count > check.max) fail('CSV_ROW_COUNT', `Expected ${check.min}–${check.max} CSV data rows; found ${count}. The header is excluded.`);
    } else {
      const indices = check.columns.map(column => headers.indexOf(column));
      if (indices.includes(-1)) fail('CSV_COLUMN_MISSING', 'A required unique-key column is missing from the CSV header.', check.columns.filter((_, index) => indices[index] < 0));
      const seen = new Map<string, number>();
      for (let index = 1; index < rows.length; index++) {
        const key = JSON.stringify(indices.map(column => rows[index][column])); const first = seen.get(key);
        if (first !== undefined) fail('CSV_DUPLICATE_KEY', `CSV data rows ${first} and ${index} have the same selected key. Values are compared exactly, including case, whitespace and empty cells.`, [`data-row:${first}`, `data-row:${index}`]);
        seen.set(key, index);
      }
    }
    return input;
  }
  const { parseJson } = await import('../tools/json-data/json');
  let data: unknown;
  try { data = parseJson(input.replace(/^\uFEFF/, '')); }
  catch (cause) {
    if (cause instanceof Error && /JSON exceeds the [\d,]+-node limit/.test(cause.message)) return fail('INPUT_LIMIT', 'JSON checks support 50,000 nodes and 30 levels.');
    return fail('INVALID_JSON', 'The check requires strict JSON without duplicate keys or unsafe numeric precision.');
  }
  let nodes = 0;
  const bound = (value: unknown, depth: number) => {
    if (++nodes > 50000 || depth > 30) fail('INPUT_LIMIT', 'JSON checks support 50,000 nodes and 30 levels.');
    if (Array.isArray(value)) value.forEach(item => bound(item, depth + 1)); else if (record(value)) Object.values(value).forEach(item => bound(item, depth + 1));
  };
  bound(data, 0);
  if (check.check === 'json-required') {
    const inspect = (item: unknown, prefix: string) => {
      for (const path of check.paths) {
        let value = item;
        for (const part of pointerParts(path)) {
          if ((!record(value) && !Array.isArray(value)) || !own(value, part) || (Array.isArray(value) && !/^(?:0|[1-9]\d*)$/.test(part))) fail('JSON_FIELD_MISSING', `Required JSON field is missing at ${prefix}${path}. Presence allows null, false, zero and empty strings.`, [prefix + path]);
          value = (value as Record<string, unknown>)[part];
        }
      }
    };
    if (check.scope === 'each-item') {
      if (!Array.isArray(data) || !data.length) fail('JSON_ARRAY_REQUIRED', 'Each-item checks require a nonempty top-level JSON array.');
      (data as unknown[]).forEach((item, index) => inspect(item, '/' + index));
    } else inspect(data, '');
  } else {
    const errors: string[] = []; let work = 0;
    const validate = (value: unknown, schema: CheckSchema, path: string) => {
      if (++work > 200000) fail('CHECK_LIMIT', 'Schema check exceeds 200,000 validation visits.');
      if (schema === true) return;
      if (schema === false) { errors.push(path || '(root)'); return; }
      const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      if (schema.type && !(schema.type === 'integer' ? typeof value === 'number' && Number.isInteger(value) : schema.type === type)) { errors.push(path || '(root)'); return; }
      if (record(value)) {
        for (const key of schema.required ?? []) if (!own(value, key)) errors.push(path + '/' + pointerKey(key));
        for (const [key, child] of Object.entries(value)) {
          if (schema.properties && own(schema.properties, key)) validate(child, schema.properties[key], path + '/' + pointerKey(key));
          else if (schema.additionalProperties === false) errors.push(path + '/' + pointerKey(key));
        }
      }
      if (Array.isArray(value)) {
        if ((schema.minItems !== undefined && value.length < schema.minItems) || (schema.maxItems !== undefined && value.length > schema.maxItems)) errors.push(path || '(root)');
        if (schema.items !== undefined) value.forEach((item, index) => validate(item, schema.items!, path + '/' + index));
      }
      if (typeof value === 'string') {
        const length = [...value].length;
        if ((schema.minLength !== undefined && length < schema.minLength) || (schema.maxLength !== undefined && length > schema.maxLength)) errors.push(path || '(root)');
      }
      if (typeof value === 'number' && ((schema.minimum !== undefined && value < schema.minimum) || (schema.maximum !== undefined && value > schema.maximum))) errors.push(path || '(root)');
    };
    validate(data, check.schema, '');
    if (errors.length) fail('JSON_SCHEMA_MISMATCH', `JSON schema check failed at ${errors.slice(0, 5).join(', ')}${errors.length > 5 ? ' (more locations omitted)' : ''}. Correct these fields or update the declared schema.`, errors);
  }
  return input;
}
