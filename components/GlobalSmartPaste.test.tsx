// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import GlobalSmartPaste from './GlobalSmartPaste';
import { WorkbenchProvider, useWorkbench } from './WorkbenchProvider';
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('./useSafeNavigation', () => ({ useSafePathname: () => '/', useSafeRouter: () => ({ push }) }));
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); push.mockClear(); }); afterEach(cleanup);
function Pending() { const { pending } = useWorkbench(); return <output data-testid="pending">{pending?.text}</output>; }
it('offers explicit suggestions on page paste and transfers the exact source only in memory', async () => {
  render(<WorkbenchProvider><GlobalSmartPaste /><Pending /></WorkbenchProvider>); const text = ' \n{"id":"private-paste"}\n'; fireEvent.paste(document.body, { clipboardData: { getData: () => text } });
  expect(screen.getByRole('dialog')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'JSON Formatter' })); await waitFor(() => expect(push).toHaveBeenCalledWith('/tools/json-formatter')); expect(screen.getByTestId('pending').textContent).toBe(text); expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('private-paste');
});
it('does not intercept ordinary editor/search paste, plain text, or another modal', () => {
  render(<WorkbenchProvider><GlobalSmartPaste /><input aria-label="Native input" /><div contentEditable suppressContentEditableWarning aria-label="Editor" /></WorkbenchProvider>);
  for (const target of [screen.getByLabelText('Native input'), screen.getByLabelText('Editor')]) { fireEvent.paste(target, { clipboardData: { getData: () => '{"id":1}' } }); expect(screen.queryByRole('dialog')).toBeNull(); }
  fireEvent.paste(document.body, { clipboardData: { getData: () => 'ordinary unclassified words' } }); expect(screen.queryByRole('dialog')).toBeNull();
});
it('Escape discards pasted text and restores the previous focus', async () => {
  render(<WorkbenchProvider><button>Focus origin</button><GlobalSmartPaste /></WorkbenchProvider>); const origin = screen.getByRole('button', { name: 'Focus origin' }); origin.focus(); fireEvent.paste(document.body, { clipboardData: { getData: () => 'curl https://example.com' } }); expect(screen.getByRole('button', { name: 'cURL to Fetch' })).toBeTruthy(); fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }); expect(screen.queryByRole('dialog')).toBeNull(); expect(document.activeElement).toBe(origin);
});
