import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseRecipe } from '../lib/workbench/workflows';
import { cliRecipeCompatibility } from '../lib/workbench/recipe-cli';
import { runWorkflowFile, BATCH_INPUT_BYTES } from '../lib/workbench/batch-workflows';
import { resolveLicense, getProUpgradeNotice } from './config';
import { resolveBridgeToolTier } from './registry-bridge';
import type { CliIoContext, CliExecutionResult } from './cli-tools';
function readBounded(filename: string, max: number): string {
  const descriptor = fs.openSync(path.resolve(filename), fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0));
  try {
    const stat = fs.fstatSync(descriptor); if (!stat.isFile() || stat.size > max) throw new Error('Choose a regular local file within the recipe/input size limit.');
    const buffer = Buffer.alloc(max + 1); let bytes = 0;
    while (bytes <= max) { const count = fs.readSync(descriptor, buffer, bytes, buffer.length - bytes, null); if (!count) break; bytes += count; }
    if (bytes > max) throw new Error('Local file exceeds the recipe/input size limit.');
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytes));
  } finally { fs.closeSync(descriptor); }
}
function sameFile(left: string, right: string): boolean {
  if (path.resolve(left) === path.resolve(right)) return true;
  try { const a = fs.statSync(left), b = fs.statSync(right); return a.dev === b.dev && a.ino === b.ino; } catch { return false; }
}
async function readStdin(io?: CliIoContext): Promise<string> {
  if (io?.stdinText) { const input = await io.stdinText(); if (Buffer.byteLength(input) > BATCH_INPUT_BYTES) throw new Error('Workflow stdin exceeds 2 MiB.'); return input; }
  if (io?.isStdinTTY ?? process.stdin.isTTY) throw new Error('Provide --in <file> or pipe UTF-8 text to stdin.');
  const chunks: Buffer[] = []; let bytes = 0;
  for await (const chunk of process.stdin) { const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); bytes += buffer.length; if (bytes > BATCH_INPUT_BYTES) { process.stdin.pause(); throw new Error('Workflow stdin exceeds 2 MiB.'); } chunks.push(buffer); }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
}
export async function runWorkflowCli(args: string[], io?: CliIoContext): Promise<CliExecutionResult> {
  const out = io?.stdout ?? (text => { process.stdout.write(text); }), err = io?.stderr ?? (text => { process.stderr.write(text); });
  if (args.includes('--help') || args.includes('-h')) { out('Usage: codestation-mcp workflow --recipe <recipe.json> [--in <input.txt>] [--out <output.txt>] [--key <license_key>]\nRuns a validated v1/v2/v3 text recipe with the browser engines. Inputs may come from stdin. Checks stop failures; no partial output is written. Pro steps require an active local license.\n'); return { handled: true, exitCode: 0 }; }
  try {
    const values: Record<string, string> = {}; const flags = new Set(['--recipe', '--in', '--out', '--key']);
    for (let index = 0; index < args.length; index++) {
      const flag = args[index]; if (flag === '--no-color') continue;
      if (!flags.has(flag) || values[flag] !== undefined || !args[index + 1] || args[index + 1].startsWith('--')) throw new Error('Use --recipe <file>, optional --in/--out <file> and --key <key>. Unknown, repeated or missing options are rejected.');
      values[flag] = args[++index];
    }
    if (!values['--recipe']) throw new Error('--recipe <file> is required.');
    const recipe = parseRecipe(readBounded(values['--recipe'], 128000)), support = cliRecipeCompatibility(recipe);
    if (!support.supported) throw new Error(support.reasons.join(' '));
    const license = resolveLicense(values['--key'], io?.cacheOptions);
    for (const step of recipe.steps) if (typeof step === 'string' && resolveBridgeToolTier(step) === 'pro' && !license.isPro) throw new Error(getProUpgradeNotice(step));
    const input = values['--in'] ? readBounded(values['--in'], BATCH_INPUT_BYTES) : await readStdin(io);
    const result = await runWorkflowFile(recipe, input);
    if (values['--out']) {
      const target = path.resolve(values['--out']);
      if (sameFile(target, values['--recipe']) || (values['--in'] && sameFile(target, values['--in']))) throw new Error('Choose an output path different from the recipe and input files, including file aliases.');
      fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, result.output, 'utf-8');
    } else out(result.output);
    return { handled: true, exitCode: 0 };
  } catch (cause) { err(`Workflow failed: ${cause instanceof Error ? cause.message : 'Processing failed.'}\n`); return { handled: true, exitCode: 1 }; }
}
