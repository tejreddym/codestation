/// <reference lib="webworker" />
import { RedactionSession, type Rule, type Source } from "@/lib/tools/redaction/engine";
const session = new RedactionSession();
type Request = { id: number; action: "inspect" | "redact"; sources: Source[]; rules?: Rule[]; csvSafe?: boolean } | { id: number; action: "pack"; reviewId: number; reviewed: boolean; recipe?: unknown; notes?: string } | { id: number; action: "invalidate" };
self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  try {
    if (request.action === "invalidate") { session.invalidate(); return; }
    if (request.action === "pack") { const bytes = await session.pack(request.reviewId, request.reviewed, request.recipe, request.notes); self.postMessage({ id: request.id, result: bytes }, [bytes.buffer]); }
    else self.postMessage({ id: request.id, result: request.action === "inspect" ? session.inspect(request.sources) : session.redact(request.sources, request.rules ?? [], request.csvSafe) });
  } catch (cause) { if (request.action !== "pack") session.invalidate(); self.postMessage({ id: request.id, error: cause instanceof Error ? cause.message : "Could not complete local redaction. Try smaller inputs." }); }
};
