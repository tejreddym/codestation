/// <reference lib="webworker" />
import { compareHar } from "@/lib/tools/har/comparison";
self.onmessage = (event: MessageEvent<{ before: string; after: string }>) => {
  try { self.postMessage({ result: compareHar(event.data.before, event.data.after) }); }
  catch (cause) { self.postMessage({ error: cause instanceof Error ? cause.message : "Could not compare HAR captures." }); }
};
