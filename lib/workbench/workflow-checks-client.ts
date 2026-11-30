import { WorkflowCheckError, type CheckFailure, type WorkflowCheck } from './workflow-checks';
/** Single browser checks are cancellable off-thread; batch workers and Node use the same engine directly. */
export async function runWorkflowCheckClient(check: WorkflowCheck, input: string, signal?: AbortSignal): Promise<string> {
  if (signal?.aborted) throw new Error('Processing cancelled.');
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    const { executeWorkflowCheck } = await import('./workflow-checks');
    if (signal?.aborted) throw new Error('Processing cancelled.');
    return executeWorkflowCheck(check, input);
  }
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try { worker = new Worker(new URL('../../workers/workflow-check.worker.ts', import.meta.url), { type: 'module' }); }
    catch { reject(new Error('Local check worker could not start.')); return; }
    let timer: ReturnType<typeof setTimeout>;
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', cancel); worker.terminate(); };
    const cancel = () => { cleanup(); reject(new Error('Processing cancelled.')); };
    timer = setTimeout(() => { cleanup(); reject(new Error('Workflow check exceeded 15 seconds. Use a smaller input.')); }, 15000);
    signal?.addEventListener('abort', cancel, { once: true });
    worker.onmessage = (event: MessageEvent<{ output?: string; error?: string; failure?: CheckFailure }>) => {
      cleanup();
      if (event.data.error) reject(event.data.failure ? new WorkflowCheckError(event.data.error, event.data.failure) : new Error(event.data.error));
      else if (typeof event.data.output === 'string') resolve(event.data.output);
      else reject(new Error('Local check returned no output.'));
    };
    worker.onerror = () => { cleanup(); reject(new Error('Local check worker failed.')); };
    try { worker.postMessage({ check, input }); } catch { cleanup(); reject(new Error('Could not send data to the local check worker.')); }
  });
}
