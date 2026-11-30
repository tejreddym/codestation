/// <reference lib="webworker" />
import { analyzeHar } from "@/lib/tools/har/engine";
self.onmessage = (event: MessageEvent<{ id: number; input: string }>) => {
  try { self.postMessage({ id: event.data.id, report: analyzeHar(event.data.input) }); }
  catch (error) { self.postMessage({ id: event.data.id, error: error instanceof Error ? error.message : "HAR analysis failed." }); }
};
