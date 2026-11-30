import { test, expect, type Page, type Download } from '@playwright/test';
const frame = (page: Page, index: number) => page.frameLocator(`iframe[title^="Pane ${index}:"]`);
async function pane(page: Page, index: number) { await page.getByRole('button', { name: new RegExp(`^Pane ${index} ·`) }).click(); return frame(page, index); }
async function bytes(download: Download) { const stream = await download.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); return Buffer.concat(chunks); }
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); }
for (const width of [310, 768, 1440]) test(`independent identical tool panes, explicit output transfer and stale clearing at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 950 }); await page.goto('/workbench'); await pane(page, 2); await page.getByRole('combobox', { name: 'Tool in pane 2', exact: true }).selectOption('json-formatter');
  const second = await pane(page, 2); await second.locator('textarea[name="input"]').fill('{"other":"private-pane-two"}'); const first = await pane(page, 1); await first.locator('textarea[name="input"]').fill('{"id":"private-pane-one"}'); await first.getByRole('button', { name: 'Format JSON', exact: true }).click();
  const expected = '{\n  "id": "private-pane-one"\n}'; await expect(first.locator('pre[aria-label]').first()).toHaveText(expected); await expect(second.locator('textarea[name="input"]')).toHaveValue('{"other":"private-pane-two"}');
  const send = page.getByRole('button', { name: 'Send output → pane 2', exact: true }); await expect(send).toBeEnabled(); await send.click(); await expect(second.locator('textarea[name="input"]')).toHaveValue(expected); await expect(second.locator('pre[aria-label]')).toHaveCount(0); await second.getByRole('button', { name: 'Format JSON', exact: true }).click(); await expect(second.locator('pre[aria-label]').first()).toHaveText(expected);
  await pane(page, 1); await first.locator('textarea[name="input"]').fill('{"changed":1}'); await expect(send).toBeDisabled(); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('private-pane-'); await fits(page);
});

test('named layouts exclude data by default; selected input snapshots restore and delete locally', async ({ page }) => {
  await page.goto('/workbench'); const first = frame(page, 1), second = frame(page, 2); await first.locator('textarea[name="input"]').fill('{"private-workspace":1}'); await second.locator('textarea[name="input"]').fill('{"left":1}'); await second.locator('textarea[name="secondary"]').fill('{"private-second":2}'); await page.getByText('Named local workspaces', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Workspace name', exact: true }).fill('Layout only'); await page.getByRole('button', { name: 'Save local workspace', exact: true }).click(); await expect(page.getByText(/Saved the layout locally without inputs/)).toBeVisible();
  const stored = async () => page.evaluate(async () => new Promise<{ layouts: unknown[]; inputs: unknown[] }>((resolve, reject) => { const open = indexedDB.open('code-station-workspaces', 1); open.onsuccess = () => { const db = open.result; const tx = db.transaction(['layouts', 'inputs'], 'readonly'); const layouts = tx.objectStore('layouts').getAll(), inputs = tx.objectStore('inputs').getAll(); tx.oncomplete = () => { resolve({ layouts: layouts.result, inputs: inputs.result }); db.close(); }; tx.onerror = () => reject(tx.error); }; }));
  const layout = await stored(); expect(JSON.stringify(layout)).not.toContain('private-'); expect(layout.inputs).toHaveLength(0);
  await page.getByRole('textbox', { name: 'Workspace name', exact: true }).fill('With inputs'); await page.getByRole('checkbox', { name: /Include current text inputs/ }).check(); await page.getByRole('button', { name: 'Save local workspace', exact: true }).click(); await expect(page.getByText(/Saved locally with text inputs/)).toBeVisible(); const captured = await stored(); expect(JSON.stringify(captured.layouts)).not.toContain('private-'); expect(JSON.stringify(captured.inputs)).toContain('private-workspace');
  await page.reload(); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue(''); await page.getByText('Named local workspaces', { exact: true }).click(); await page.getByRole('combobox', { name: 'Saved local workspaces', exact: true }).selectOption({ label: 'With inputs · 2 panes · includes text inputs' }); await page.getByRole('button', { name: 'Load selected workspace', exact: true }).click(); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue('{"private-workspace":1}'); await expect(frame(page, 2).locator('textarea[name="secondary"]')).toHaveValue('{"private-second":2}'); await expect(frame(page, 1).locator('pre[aria-label]')).toHaveCount(0);
  const waiting = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export .codestation.json', exact: true }).click(); const json = (await bytes(await waiting)).toString(); expect(json).not.toContain('private-'); expect(JSON.parse(json).workspace.panes).toEqual([{ slug: 'json-formatter' }, { slug: 'json-diff' }]);
  await expect(page.getByText(/Saving with this option off removes/)).toBeVisible(); await page.getByRole('button', { name: 'Save local workspace', exact: true }).click(); await expect.poll(async () => (await stored()).inputs.length).toBe(0);
  await page.getByRole('button', { name: 'Delete saved workspace', exact: true }).click(); await expect.poll(async () => (await stored()).inputs.length).toBe(0); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue('{"private-workspace":1}');
});

test('workspace file import is reviewed, validates versions and never autoruns restored text', async ({ page }) => {
  await page.goto('/workbench'); await page.getByText('Named local workspaces', { exact: true }).click();
  const payload = { format: 'code-station-workspace', version: 1, workspace: { id: 'imported', name: 'Reviewed import', updatedAt: '2026-11-30T10:00:00Z', panes: [{ slug: 'json-formatter', inputs: { input: '{"imported-private":1}' } }, { slug: 'unix-timestamp-converter' }] } };
  await page.getByLabel('Import workspace file', { exact: true }).setInputFiles({ name: 'setup.codestation.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(payload)) }); await expect(page.getByText(/This file includes text inputs/)).toBeVisible(); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue(''); await page.getByRole('button', { name: 'Open imported workspace', exact: true }).click(); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue('{"imported-private":1}'); await expect(frame(page, 1).locator('pre[aria-label]')).toHaveCount(0);
  await page.getByLabel('Import workspace file', { exact: true }).setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"code-station-workspace","version":2}') }); await expect(page.locator('main').getByRole('alert')).toContainText('version 1'); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue('{"imported-private":1}');
});

test('processed files travel between panes and converter target changes keep the source', async ({ page }) => {
  await page.goto('/workbench'); await page.getByRole('combobox', { name: 'Tool panes', exact: true }).selectOption('3'); for (const [index, slug] of [[1, 'image-resizer'], [2, 'image-compressor'], [3, 'jpg-to-webp']] as const) await page.getByRole('combobox', { name: `Tool in pane ${index}`, exact: true }).selectOption(slug);
  const png = Buffer.from(await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = 80; canvas.height = 40; return canvas.toDataURL('image/png').split(',')[1]; }), 'base64'); const first = frame(page, 1), second = frame(page, 2), third = frame(page, 3);
  await first.locator('input[type="file"]').setInputFiles({ name: 'private-image.png', mimeType: 'image/png', buffer: png }); await expect(first.getByLabel('Width', { exact: true })).toHaveValue('80'); await first.getByLabel('Width', { exact: true }).fill('20'); await first.getByRole('button', { name: 'Resize', exact: true }).click(); await page.getByRole('button', { name: 'Send output → pane 2', exact: true }).click(); await expect(second.getByText('Local image ready. Choose the action to process it.')).toBeVisible(); await second.getByRole('button', { name: 'Compress', exact: true }).click(); await page.getByRole('button', { name: 'Send output → pane 3', exact: true }).click(); await expect(third.getByText('Local image ready. Choose the action to process it.')).toBeVisible();
  await third.getByRole('combobox', { name: 'Output Format', exact: true }).selectOption('png'); await expect(page.getByRole('combobox', { name: 'Tool in pane 3', exact: true })).toHaveValue('jpg-to-png'); await third.getByRole('button', { name: /Convert/, exact: false }).first().click(); await expect(third.getByText('Result ready.', { exact: true })).toBeVisible(); const waiting = page.waitForEvent('download'); await third.getByRole('button', { name: 'Download PNG', exact: true }).click(); const data = await bytes(await waiting); expect(data.subarray(1, 4).toString()).toBe('PNG'); expect(data.readUInt32BE(16)).toBe(20); expect(data.readUInt32BE(20)).toBe(10);
});

test('global paste offers supported content without taking over native editors or sending input', async ({ page }) => {
  await page.goto('/about'); const input = 'curl https://example.com -H "Authorization: Bearer private-paste"'; const requests: string[] = []; page.on('request', request => requests.push(request.url() + (request.postData() ?? '')));
  // A real interaction confirms hydration before dispatching a non-replayed native paste event.
  await page.getByRole('button', { name: /open command palette/i }).click(); await expect(page.getByRole('dialog', { name: 'Command palette', exact: true })).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.evaluate(input => { const clipboardData = new DataTransfer(); clipboardData.setData('text/plain', input); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true })); }, input); const dialog = page.getByRole('dialog', { name: 'Choose a tool for this paste' }); await dialog.getByRole('button', { name: 'cURL to Fetch', exact: true }).click(); await expect(page).toHaveURL(/\/tools\/curl-to-fetch$/); await expect(page.locator('textarea[name="command"]')).toHaveValue(input);
  await page.locator('textarea[name="command"]').evaluate(element => { const clipboardData = new DataTransfer(); clipboardData.setData('text/plain', '{"native":1}'); element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true })); }); await expect(page.getByRole('dialog', { name: 'Choose a tool for this paste' })).toHaveCount(0); expect(requests.join(' ')).not.toContain('private-paste'); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('private-paste');
});

test('CLI export uses the exact applied check recipe and excludes working input', async ({ page }) => {
  const recipe = { version: 3, source: 'json', steps: [{ check: 'json-required', paths: ['/id'], scope: 'root' }, 'json-minifier'] }; await page.goto('/workflows#recipe=' + encodeURIComponent(JSON.stringify(recipe))); await page.getByRole('textbox', { name: 'JSON Input Data', exact: true }).fill('{"id":"private-cli-source"}');
  const waiting = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export recipe + CLI command', exact: true }).click(); const exported = (await bytes(await waiting)).toString(); expect(JSON.parse(exported)).toEqual(recipe); expect(exported).not.toContain('private-cli-source'); await expect(page.getByRole('textbox', { name: 'CLI command', exact: true })).toHaveValue(/codestation-mcp workflow --recipe/); await fits(page);
});

test('pane smart paste keeps the workspace open and treats SVG as inert input', async ({ page }) => {
  await page.goto('/workbench'); const first = frame(page, 1); await first.locator('textarea[name="input"]').waitFor(); const source = '<svg id="should-not-render" xmlns="http://www.w3.org/2000/svg"><script>window.privateSvgExecuted=true</script><rect width="10" height="10"/></svg>';
  await page.locator('iframe[title^="Pane 1:"]').scrollIntoViewIfNeeded();
  await first.locator('body').evaluate((body, source) => { const clipboardData = new DataTransfer(); clipboardData.setData('text/plain', source); body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true })); }, source);
  await first.getByRole('dialog', { name: 'Choose a tool for this paste' }).getByRole('button', { name: 'SVG Formatter', exact: true }).click(); await expect(page).toHaveURL(/\/workbench$/); await expect(page.getByRole('combobox', { name: 'Tool in pane 1', exact: true })).toHaveValue('svg-formatter'); await expect(first.locator('textarea[name="source"]')).toHaveValue(source); await expect(first.locator('#should-not-render')).toHaveCount(0); await expect(first.locator('pre[aria-label]')).toHaveCount(0);
});

test('identical tool panes retain independent WebMCP registrations and canonical annotations', async ({ page }) => {
  await page.addInitScript(() => {
    const registered = new Map<string, unknown>();
    Object.defineProperty(document, 'modelContext', { configurable: true, value: { registerTool: (tool: { name: string }) => registered.set(tool.name, tool), unregisterTool: (name: string) => registered.delete(name) } });
    Object.defineProperty(window, '__paneTools', { value: registered });
  });
  await page.goto('/workbench'); await page.getByRole('combobox', { name: 'Tool in pane 2', exact: true }).selectOption('json-formatter');
  for (const index of [1, 2]) {
    const embedded = frame(page, index); await expect(embedded.locator('main[data-webmcp-slug="json-formatter"]')).toHaveCount(1);
    await expect.poll(() => embedded.locator('body').evaluate(() => (window as unknown as { __paneTools: Map<string, unknown> }).__paneTools.has('codestation_json_formatter'))).toBe(true);
  }
  await page.getByRole('combobox', { name: 'Tool in pane 1', exact: true }).selectOption('unix-timestamp-converter');
  await expect(frame(page, 1).locator('main[data-webmcp-slug="unix-timestamp-converter"]')).toHaveCount(1);
  expect(await frame(page, 2).locator('body').evaluate(() => (window as unknown as { __paneTools: Map<string, unknown> }).__paneTools.has('codestation_json_formatter'))).toBe(true);
});

test('foreign, wrong-source and stale messages cannot publish pane output or replace inputs', async ({ page }) => {
  await page.goto('/workbench'); await frame(page, 1).locator('textarea[name="input"]').fill('{"keep":1}');
  await page.evaluate(() => {
    const child = document.querySelector<HTMLIFrameElement>('iframe[title^="Pane 1:"]')!.contentWindow;
    const data = { channel: 'code-station-pane-v1', type: 'output', token: 'wrong-token', slug: 'json-formatter', output: { kind: 'text', label: 'Forged', value: 'private-forged' } };
    window.dispatchEvent(new MessageEvent('message', { source: child, origin: 'https://foreign.invalid', data })); window.dispatchEvent(new MessageEvent('message', { source: window, origin: location.origin, data })); window.dispatchEvent(new MessageEvent('message', { source: child, origin: location.origin, data }));
  });
  await expect(page.getByRole('button', { name: 'Send output → pane 2', exact: true })).toBeDisabled(); await expect(frame(page, 1).locator('textarea[name="input"]')).toHaveValue('{"keep":1}'); await expect(frame(page, 2).locator('textarea[name="input"]')).toHaveValue('');
});
