import { test, expect, type Download, type Page } from '@playwright/test';
import { unzipSync, strFromU8 } from 'fflate';
const url = (recipe: unknown) => '/workflows#recipe=' + encodeURIComponent(JSON.stringify(recipe));
async function bytes(download: Download) { const stream = await download.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); return Buffer.concat(chunks); }
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); }
for (const width of [310, 768, 1440]) {
  test(`JSON check correction resumes a valid prefix and exports portable instructions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 }); await page.goto(url({ version: 2, source: 'json', steps: ['json-formatter'] }));
    const input = '{"name":"Ada","private_source_marker":42}'; await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill(input);
    await page.getByText('Add a workflow check', { exact: true }).click(); const add = page.getByRole('group', { name: 'Check the current output', exact: true }); await add.getByRole('textbox', { name: 'Required JSON pointers (one per line)', exact: true }).fill('/id'); await add.getByRole('button', { name: 'Add check', exact: true }).click();
    await page.getByRole('combobox', { name: 'Select tool to add', exact: true }).selectOption('json-minifier'); await page.getByRole('button', { name: '+ Add Step', exact: true }).click(); await page.getByRole('button', { name: /Run All Steps/ }).click();
    await expect(page.getByText(/Pipeline stopped: Step 2/)).toBeVisible(); await expect(page.getByText(/Required JSON field is missing at \/id/).first()).toBeVisible(); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveCount(0);
    const edit = page.getByRole('group', { name: 'Configure check at step 2', exact: true }); await edit.getByRole('textbox', { name: 'Required JSON pointers (one per line)', exact: true }).fill('/name'); await edit.getByRole('button', { name: 'Apply check changes', exact: true }).click();
    await expect(page.getByText(/Changes retained 1 successful steps/)).toBeVisible(); await page.getByRole('button', { name: 'Retry / resume from step 2', exact: true }).click(); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveValue(input); await expect(page.getByText(/Check passed · input unchanged/)).toBeVisible();
    await page.getByRole('button', { name: /Save to Local Storage/ }).click(); const waiting = page.waitForEvent('download'); await page.getByRole('button', { name: /Export JSON File/ }).click(); const exported = (await bytes(await waiting)).toString(); const recipe = JSON.parse(exported);
    expect(recipe.version).toBe(3); expect(recipe.steps[1]).toEqual({ check: 'json-required', paths: ['/name'], scope: 'root' }); expect(recipe.steps[2]).toBe('json-minifier'); expect(exported).not.toContain('private_source_marker');
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('private_source_marker'); await fits(page);
    await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill('{"changed":1}'); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveCount(0); await expect(page.getByRole('button', { name: /Retry \/ resume/ })).toHaveCount(0);
  });
  test(`CSV batch checks isolate duplicate and row-count failures at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 }); await page.goto(url({ version: 3, source: 'csv', steps: [{ check: 'csv-unique', columns: ['id'] }, { check: 'csv-rows', min: 1, max: 2 }, 'csv-to-json'] }));
    const batch = page.getByRole('region', { name: 'Batch workflow execution', exact: true }); await batch.getByLabel('Batch input files').setInputFiles([{ name: 'good.csv', mimeType: 'text/csv', buffer: Buffer.from('id,n\n1,Ada') }, { name: 'duplicate.csv', mimeType: 'text/csv', buffer: Buffer.from('id,n\nprivate-cell,A\nprivate-cell,B') }, { name: 'too-many.csv', mimeType: 'text/csv', buffer: Buffer.from('id\n1\n2\n3') }]);
    await batch.getByRole('button', { name: 'Run batch', exact: true }).click(); await expect(batch.getByText('1 of 3 files succeeded.', { exact: true })).toBeVisible(); await expect(batch.getByRole('alert').filter({ hasText: 'rows 1 and 2' })).toBeVisible(); await expect(batch.getByRole('alert').filter({ hasText: 'found 3' })).toBeVisible(); expect((await batch.getByRole('alert').allTextContents()).join(' ')).not.toContain('private-cell');
    await batch.getByLabel('Replace input for file 2', { exact: true }).setInputFiles({ name: 'repaired.csv', mimeType: 'text/csv', buffer: Buffer.from('id,n\n2,Lin') }); await batch.getByRole('button', { name: 'Retry file 2', exact: true }).click(); await expect(batch.getByText('2 of 3 files succeeded.', { exact: true })).toBeVisible();
    const waiting = page.waitForEvent('download'); await batch.getByRole('button', { name: 'Download successful results ZIP', exact: true }).click(); const files = unzipSync(await bytes(await waiting)); expect(Object.keys(files)).toHaveLength(2); for (const file of Object.values(files)) expect(Array.isArray(JSON.parse(strFromU8(file)))).toBe(true);
    expect(Object.values(files).map(file => strFromU8(file)).join('')).not.toContain('private-cell'); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('private-cell'); await fits(page);
  });
}
test('schema subset validates in a browser worker and invalid configuration cannot be applied', async ({ page }) => {
  await page.goto(url({ version: 3, source: 'json', steps: [{ check: 'json-schema', schema: { type: 'object', required: ['id'], properties: { id: { type: 'integer', minimum: 1 } } } }, 'json-minifier'] }));
  await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill('{"id":0}'); await page.getByRole('button', { name: /Run All Steps/ }).click(); await expect(page.getByText(/JSON schema check failed at \/id/).first()).toBeVisible();
  const edit = page.getByRole('group', { name: 'Configure check at step 1', exact: true }); const schema = edit.getByRole('textbox', { name: 'Declared JSON schema', exact: true }); await schema.fill('{"pattern":"unsupported"}'); await edit.getByRole('button', { name: 'Apply check changes', exact: true }).click(); await expect(edit.getByRole('alert')).toContainText('Unsupported check schema keyword');
  await schema.fill('{"type":"object","required":["id"],"properties":{"id":{"type":"integer","minimum":0}}}'); await edit.getByRole('button', { name: 'Apply check changes', exact: true }).click(); await page.getByRole('button', { name: 'Retry / resume from step 1', exact: true }).click(); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveValue('{"id":0}');
});
test('nonempty check stops a downstream step when a transformation removes all text', async ({ page }) => {
  await page.goto(url({ version: 3, source: 'text', steps: ['slug-generator', { check: 'nonempty' }, 'base64-encoder'] }));
  await page.getByRole('textbox', { name: 'TEXT Input Data', exact: true }).fill('!!!'); await page.getByRole('button', { name: /Run All Steps/ }).click(); await expect(page.getByText(/result is empty or whitespace-only/).first()).toBeVisible(); await expect(page.getByRole('button', { name: 'Retry / resume from step 2', exact: true })).toBeVisible();
});

test('opening a different recipe hash replaces instructions and invalidates prior results', async ({ page }) => {
  await page.goto(url({ version: 3, source: 'json', steps: [{ check: 'json-required', paths: ['/id'], scope: 'root' }, 'json-minifier'] }));
  await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill('{"id":1}'); await page.getByRole('button', { name: /Run All Steps/ }).click(); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveValue('{"id":1}');
  await page.goto(url({ version: 3, source: 'csv', steps: [{ check: 'csv-rows', min: 1, max: 2 }] })); await expect(page.getByRole('combobox', { name: 'Starting Format', exact: true })).toHaveValue('csv'); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveCount(0);
  await expect(page.getByRole('listitem', { name: 'Step 1: Check CSV row count', exact: true })).toBeVisible(); await page.getByRole('textbox', { name: 'CSV Input Data', exact: true }).fill('id\n1'); await page.getByRole('button', { name: /Run All Steps/ }).click(); await expect(page.getByRole('textbox', { name: 'Final pipeline result', exact: true })).toHaveValue('id\n1');
});

test('long JSON field errors wrap on a narrow phone without hiding retry controls', async ({ page }) => {
  await page.setViewportSize({ width: 310, height: 900 }); await page.goto(url({ version: 3, source: 'json', steps: [{ check: 'json-required', paths: ['/' + 'x'.repeat(190)], scope: 'root' }] }));
  await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill('{}'); await page.getByRole('button', { name: /Run All Steps/ }).click(); await expect(page.getByRole('button', { name: 'Retry / resume from step 1', exact: true })).toBeVisible(); await fits(page);
});

test('global search discovers workflow checks by CSV validation intent', async ({ page }) => {
  await page.goto('/about'); await page.getByRole('button', { name: /open command palette/i }).click(); const dialog = page.getByRole('dialog'); await dialog.getByRole('combobox').fill('csv uniqueness'); await dialog.getByRole('option', { name: /Workflows/ }).click(); await expect(page).toHaveURL(/\/workflows$/); await expect(page.getByText('Add a workflow check', { exact: true })).toBeVisible();
});

test('oversized check collections refuse the change and keep the previous setup', async ({ page }) => {
  const paths = Array.from({ length: 50 }, (_, index) => '/' + 'x'.repeat(180) + index); const recipe = { version: 3, source: 'json', steps: Array.from({ length: 3 }, () => ({ check: 'json-required', paths, scope: 'root' })) };
  const collection = { id: 'large-collection', name: 'Keep existing rules', tools: [], workflows: [] as { id: string; name: string; recipe: typeof recipe }[] };
  for (let index = 0; index < 20; index++) {
    const next = { ...collection, workflows: [...collection.workflows, { id: 'w-' + index, name: 'Rules ' + index, recipe }] };
    if (Buffer.byteLength(JSON.stringify({ format: 'code-station-collections', version: 1, collections: [next] }, null, 2)) > 524288) break;
    collection.workflows = next.workflows;
  }
  await page.addInitScript(({ collection, recipe }) => { localStorage.setItem('code-station-collections-v1', JSON.stringify([collection])); localStorage.setItem('codestation_saved_recipes', JSON.stringify([{ id: 'large-recipe', name: 'Another large check recipe', updatedAt: '2026-11-30', recipe }])); }, { collection, recipe });
  await page.goto('/workbench'); const region = page.locator('#project-collections'); const before = await page.evaluate(() => localStorage.getItem('code-station-collections-v1')); const links = await region.getByRole('link', { name: /^Rules \d+$/ }).count(); expect(links).toBeGreaterThan(1);
  await region.getByRole('combobox', { name: 'Add a saved workflow to Keep existing rules', exact: true }).selectOption('large-recipe'); await region.getByRole('button', { name: 'Add workflow', exact: true }).click();
  await expect(region.getByRole('alert')).toContainText('512 KiB'); expect(await region.getByRole('link', { name: /^Rules \d+$/ }).count()).toBe(links); expect(await page.evaluate(() => localStorage.getItem('code-station-collections-v1'))).toBe(before);
});
