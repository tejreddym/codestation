// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { runWorkflowCheckClient } from './workflow-checks-client';
class LocalWorker {
  static all: LocalWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null; onerror: (() => void) | null = null;
  terminate = vi.fn(); postMessage = vi.fn(); constructor() { LocalWorker.all.push(this); }
  reply(data: unknown) { this.onmessage?.({ data }); }
}
beforeEach(() => { LocalWorker.all = []; vi.stubGlobal('Worker', LocalWorker); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
it('terminates on abort and ignores a late successful result', async () => {
  const controller = new AbortController(); const pending = runWorkflowCheckClient({ check: 'nonempty' }, 'private-source', controller.signal);
  const rejection = expect(pending).rejects.toThrow(/cancelled/); controller.abort(); LocalWorker.all[0].reply({ output: 'private-source' }); await rejection; expect(LocalWorker.all[0].terminate).toHaveBeenCalled();
});
it('preserves structured check failure locations through the worker boundary', async () => {
  const pending = runWorkflowCheckClient({ check: 'nonempty' }, ' '); LocalWorker.all[0].reply({ error: 'Empty result', failure: { check: 'nonempty', code: 'EMPTY_RESULT', locations: [] } });
  await expect(pending).rejects.toMatchObject({ failure: { code: 'EMPTY_RESULT' } }); expect(LocalWorker.all[0].terminate).toHaveBeenCalled();
});
it('times out, terminates and releases processing rather than leaving a busy check', async () => {
  vi.useFakeTimers(); const pending = runWorkflowCheckClient({ check: 'nonempty' }, 'private-source'); const rejection = expect(pending).rejects.toThrow(/15 seconds/); await vi.advanceTimersByTimeAsync(15000); await rejection; expect(LocalWorker.all[0].terminate).toHaveBeenCalled();
});
