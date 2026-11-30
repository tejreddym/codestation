/// <reference lib="webworker" />
import { executeWorkflowCheck, WorkflowCheckError, type WorkflowCheck } from '@/lib/workbench/workflow-checks';
self.onmessage = async (event: MessageEvent<{ check: WorkflowCheck; input: string }>) => {
  try { self.postMessage({ output: await executeWorkflowCheck(event.data.check, event.data.input) }); }
  catch (cause) { self.postMessage({ error: cause instanceof Error ? cause.message : 'Workflow check failed.', ...(cause instanceof WorkflowCheckError ? { failure: cause.failure } : {}) }); }
};
