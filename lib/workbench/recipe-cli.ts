import { classifyToolRuntime, getTool } from '@/config/tools';
import { parseRecipe, workflowStepName, type Recipe } from './workflows';
export function cliRecipeCompatibility(recipe: Recipe): { supported: boolean; reasons: string[] } {
  let clean: Recipe; try { clean = parseRecipe(JSON.stringify(recipe)); } catch (cause) { return { supported: false, reasons: [(cause as Error).message] }; }
  const reasons = clean.steps.flatMap((step, index) => typeof step === 'string' && (!getTool(step) || classifyToolRuntime(step) !== 'node-pure') ? [`Step ${index + 1} (${workflowStepName(step)}) is not supported by the text-only CLI recipe runner.`] : []);
  return { supported: !reasons.length, reasons };
}
export function exportCliRecipe(recipe: Recipe): { recipeJson: string; command: string } {
  const clean = parseRecipe(JSON.stringify(recipe)), status = cliRecipeCompatibility(clean);
  if (!status.supported) throw new Error(status.reasons.join(' '));
  // Fixed filenames only. Never interpolate names, source values, secrets or raw shell fragments.
  const definition = { version: clean.version, source: clean.source, steps: clean.steps };
  return { recipeJson: JSON.stringify(definition, null, 2), command: 'codestation-mcp workflow --recipe ./recipe.json --in ./input.txt --out ./output.txt --no-update-check' };
}
