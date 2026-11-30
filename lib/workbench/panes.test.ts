// @vitest-environment node
import { expect, it } from 'vitest';
import { exportWorkspace, importWorkspace, parseWorkspace, parsePaneInputs, type LocalWorkspace } from './panes';
const workspace: LocalWorkspace = { id: 'demo', name: 'Debug', updatedAt: '2026-11-30T10:00:00.000Z', panes: [{ slug: 'json-formatter', inputs: { input: 'private-source', secondary: 'private-secondary' } }, { slug: 'jwt-decoder', inputs: { input: 'private-token' } }] };
it('exports layouts without inputs by default and strips outputs, files and unknown setup properties', () => {
  const raw = exportWorkspace({ ...workspace, output: 'private-output', files: ['private-file'] } as typeof workspace); expect(raw).not.toContain('private-'); expect(importWorkspace(raw).panes).toEqual([{ slug: 'json-formatter' }, { slug: 'jwt-decoder' }]);
});
it('includes only explicitly selected flat text snapshots on request and round-trips them', () => {
  const raw = exportWorkspace(workspace, true); expect(importWorkspace(raw)).toEqual(workspace); expect(raw).not.toContain('output');
});
it('rejects invalid or unbounded snapshots, tool routes and workspace versions', () => {
  for (const value of [{ input: {} }, { input: ['private'] }, { input: 'x'.repeat(250001) }, JSON.parse('{"__proto__":"private"}')]) expect(() => parsePaneInputs(value)).toThrow();
  for (const panes of [[], [{ slug: 'no-such-tool' }, { slug: 'json-formatter' }], Array(4).fill({ slug: 'json-formatter' })]) expect(() => parseWorkspace({ ...workspace, panes })).toThrow();
  expect(() => importWorkspace('{"format":"code-station-workspace","version":2}')).toThrow(); expect(() => importWorkspace('x'.repeat(2 * 1024 * 1024 + 1))).toThrow();
});
it('preserves literal input text and bounded numeric/boolean controls without evaluating them', () => {
  expect(parsePaneInputs({ input: '<script>private()</script>', limit: 0, enabled: false })).toEqual({ input: '<script>private()</script>', limit: 0, enabled: false });
});
