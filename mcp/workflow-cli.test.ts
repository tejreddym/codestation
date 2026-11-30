// @vitest-environment node
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import * as fs from 'node:fs'; import * as os from 'node:os'; import * as path from 'node:path';
import { handleCliSubcommand } from './cli-tools';
import { exportCliRecipe } from '../lib/workbench/recipe-cli';
import { executePipeline, type Recipe } from '../lib/workbench/workflows';
let directory: string; let recipeFile: string;
const checked: Recipe = { version: 3, source: 'json', steps: [{ check: 'json-required', paths: ['/id'], scope: 'root' }, 'json-minifier'] };
beforeEach(() => { directory = fs.mkdtempSync(path.join(os.tmpdir(), 'codestation-recipe-')); recipeFile = path.join(directory, 'recipe.json'); fs.writeFileSync(recipeFile, JSON.stringify(checked)); });
afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));
it('exports fixed commands and recipe instructions without names, source data or shell fragments', () => {
  const result = exportCliRecipe({ ...checked, name: '$(private-command)' }); expect(result.command).toContain('workflow --recipe ./recipe.json'); expect(JSON.stringify(result)).not.toContain('private-command'); expect(JSON.parse(result.recipeJson)).toEqual(checked);
});
it('runs the identical browser engines and preserves stdout bytes with no extra newline', async () => {
  const input = '{ "id": 1 }\r\n', stdout: string[] = [], stderr: string[] = [];
  const result = await handleCliSubcommand('workflow', ['--recipe', recipeFile], { stdout: value => stdout.push(value), stderr: value => stderr.push(value), stdinText: async () => input });
  expect(result.exitCode).toBe(0); expect(stdout.join('')).toBe((await executePipeline(checked, input)).finalOutput); expect(stderr).toEqual([]);
});
it('writes no output on check failure and preserves an existing output file', async () => {
  const target = path.join(directory, 'output.json'); fs.writeFileSync(target, 'keep-existing'); const stderr: string[] = [];
  const result = await handleCliSubcommand('workflow', ['--recipe', recipeFile, '--out', target], { stdout: vi.fn(), stderr: value => stderr.push(value), stdinText: async () => '{"secret":"private-value"}' });
  expect(result.exitCode).toBe(1); expect(stderr.join('')).toContain('Step 1'); expect(stderr.join('')).not.toContain('private-value'); expect(fs.readFileSync(target, 'utf8')).toBe('keep-existing');
});
it('preflights Pro steps before reading input and rejects unknown/repeated flags', async () => {
  fs.writeFileSync(recipeFile, JSON.stringify({ version: 3, source: 'json', steps: ['json-to-typescript'] })); const input = vi.fn(async () => '{"private":1}');
  const result = await handleCliSubcommand('workflow', ['--recipe', recipeFile], { stdout: vi.fn(), stderr: vi.fn(), stdinText: input, cacheOptions: { cacheFile: path.join(directory, 'no-license'), forceInTest: true } }); expect(result.exitCode).toBe(1); expect(input).not.toHaveBeenCalled();
  for (const args of [['--recipe', recipeFile, '--execute', 'private'], ['--recipe', recipeFile, '--recipe', recipeFile], ['--recipe']]) expect((await handleCliSubcommand('workflow', args, { stderr: vi.fn(), stdout: vi.fn() })).exitCode).toBe(1);
});
it('supports legacy recipes, bounded UTF-8 files and different output paths', async () => {
  fs.writeFileSync(recipeFile, JSON.stringify({ version: 1, source: 'json', steps: ['json-formatter', 'json-minifier'] })); const input = path.join(directory, 'input.json'), output = path.join(directory, 'output.json'); fs.writeFileSync(input, '{"id":"界"}');
  expect((await handleCliSubcommand('workflow', ['--recipe', recipeFile, '--in', input, '--out', output], { stderr: vi.fn(), stdout: vi.fn() })).exitCode).toBe(0); expect(fs.readFileSync(output, 'utf8')).toBe('{"id":"界"}');
  expect((await handleCliSubcommand('workflow', ['--recipe', recipeFile, '--in', input, '--out', input], { stderr: vi.fn(), stdout: vi.fn() })).exitCode).toBe(1); expect(fs.readFileSync(input, 'utf8')).toBe('{"id":"界"}');
});

it('refuses output hardlinks to an input file rather than overwriting the source', async () => {
  const input = path.join(directory, 'source.json'), alias = path.join(directory, 'alias.json'); fs.writeFileSync(input, '{ "id": 1 }'); fs.linkSync(input, alias);
  expect((await handleCliSubcommand('workflow', ['--recipe', recipeFile, '--in', input, '--out', alias], { stderr: vi.fn(), stdout: vi.fn() })).exitCode).toBe(1); expect(fs.readFileSync(input, 'utf8')).toBe('{ "id": 1 }');
});
