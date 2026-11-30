// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import WorkflowCheckEditor from './WorkflowCheckEditor';
afterEach(cleanup);
it('offers checks for the current format and rejects invalid drafts before changing a recipe', () => {
  const apply = vi.fn(); render(<WorkflowCheckEditor format="json" label="Add check" onApply={apply} />);
  expect(screen.queryByRole('option', { name: 'Require unique CSV keys' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Required JSON pointers (one per line)'), { target: { value: 'customer.email' } }); fireEvent.click(screen.getByRole('button', { name: 'Add check' })); expect(apply).not.toHaveBeenCalled(); expect(screen.getByRole('alert').textContent).toContain('JSON Pointers');
  fireEvent.change(screen.getByLabelText('Required JSON pointers (one per line)'), { target: { value: '/email\n/id' } }); fireEvent.change(screen.getByRole('combobox', { name: 'JSON check scope' }), { target: { value: 'each-item' } }); fireEvent.click(screen.getByRole('button', { name: 'Add check' })); expect(apply).toHaveBeenCalledWith({ check: 'json-required', paths: ['/email', '/id'], scope: 'each-item' });
});
it('blocks sample-bearing and unsupported schemas while allowing declared constraints', () => {
  const apply = vi.fn(); render(<WorkflowCheckEditor format="json" label="Add check" onApply={apply} />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Check type' }), { target: { value: 'json-schema' } });
  fireEvent.change(screen.getByLabelText('Declared JSON schema'), { target: { value: '{"examples":["private-source"]}' } }); fireEvent.click(screen.getByRole('button', { name: 'Add check' })); expect(apply).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Declared JSON schema'), { target: { value: '{"type":"string","minLength":1}' } }); fireEvent.click(screen.getByRole('button', { name: 'Add check' })); expect(apply).toHaveBeenCalledWith({ check: 'json-schema', schema: { type: 'string', minLength: 1 } });
});
