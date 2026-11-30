export const HAR_MAX_BYTES = 10 * 1024 * 1024;
export const HAR_MAX_ENTRIES = 10_000;
type Row = Record<string, unknown>;
export type HarTiming = { blocked: number | null; dns: number | null; connect: number | null; ssl: number | null; send: number | null; wait: number | null; receive: number | null };
export type HarRequest = { index: number; method: string; url: string; host: string; status: number; mimeType: string; startedAt: string; offsetMs: number; durationMs: number | null; bodyBytes: number | null; resourceBytes: number | null; timings: HarTiming; requestHeaders: { name: string; value: string }[]; responseHeaders: { name: string; value: string }[] };
export type HarReport = { version: string; requestCount: number; httpErrors: number; noStatus: number; recordedSpanMs: number; knownBodyBytes: number; unknownBodySizeCount: number; redaction: string; entries: HarRequest[] };
function record(value: unknown, label: string): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Row;
}
const text = (value: unknown, limit = 4096) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, limit) : "";
const known = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : null;
function headers(value: unknown): { name: string; value: string }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 2000).flatMap(value => {
    if (!value || typeof value !== "object") return [];
    const name = text((value as Row).name, 256);
    return name ? [{ name, value: "[redacted]" }] : [];
  });
}

/** Parses HAR 1.2 locally. Output omits bodies/cookies and redacts credentials, query data and header values. */
export function analyzeHar(input: string): HarReport {
  if (typeof input !== "string" || !input.trim()) throw new Error("Choose a local HAR file or paste HAR JSON.");
  if (input.length > HAR_MAX_BYTES || new TextEncoder().encode(input).byteLength > HAR_MAX_BYTES) throw new Error("HAR input must be no larger than 10 MiB.");
  let parsed: unknown;
  try { parsed = JSON.parse(input); } catch { throw new Error("HAR must be valid JSON. No content was fetched or executed."); }
  const log = record(record(parsed, "HAR").log, "HAR log");
  if (log.version !== "1.2") throw new Error("This analyzer supports HAR version 1.2.");
  if (!Array.isArray(log.entries)) throw new Error("HAR log.entries must be an array.");
  if (log.entries.length > HAR_MAX_ENTRIES) throw new Error("HAR supports up to 10,000 requests. Export a smaller capture.");
  const starts: number[] = [];
  const entries = log.entries.map((value, index): HarRequest => {
    const entry = record(value, `Request ${index + 1}`);
    const request = record(entry.request, `Request ${index + 1} request`);
    const response = record(entry.response, `Request ${index + 1} response`);
    const startedAt = text(entry.startedDateTime, 80);
    const start = Date.parse(startedAt);
    if (!Number.isFinite(start) || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(startedAt)) throw new Error(`Request ${index + 1} needs an ISO timestamp with a timezone.`);
    if (typeof response.status !== "number" || !Number.isInteger(response.status) || !(response.status === 0 || response.status >= 100 && response.status <= 599)) throw new Error(`Request ${index + 1} has an invalid HTTP status.`);
    if (typeof request.url !== "string" || typeof request.method !== "string") throw new Error(`Request ${index + 1} needs a method and URL.`);
    let url = "[invalid URL]", host = "";
    try {
      const source = new URL(request.url);
      if (["http:", "https:"].includes(source.protocol)) { url = `${source.origin}${source.pathname}${source.search ? "?[redacted]" : ""}`; host = source.hostname; }
      else url = "[non-HTTP URL omitted]";
    } catch { /* Malformed URLs remain inert text. */ }
    starts.push(start);
    const timing = entry.timings && typeof entry.timings === "object" ? entry.timings as Row : {};
    const content = response.content && typeof response.content === "object" ? response.content as Row : {};
    return { index: index + 1, method: text(request.method, 30), url: text(url), host, status: response.status, mimeType: text(content.mimeType, 128), startedAt, offsetMs: 0,
      durationMs: known(entry.time), bodyBytes: known(response.bodySize), resourceBytes: known(content.size),
      timings: { blocked: known(timing.blocked), dns: known(timing.dns), connect: known(timing.connect), ssl: known(timing.ssl), send: known(timing.send), wait: known(timing.wait), receive: known(timing.receive) },
      requestHeaders: headers(request.headers), responseHeaders: headers(response.headers),
    };
  });
  const first = starts.length ? Math.min(...starts) : 0;
  for (let index = 0; index < entries.length; index++) entries[index].offsetMs = starts[index] - first;
  return { version: "1.2", requestCount: entries.length, httpErrors: entries.filter(entry => entry.status >= 400).length, noStatus: entries.filter(entry => entry.status === 0).length,
    recordedSpanMs: entries.reduce((max, entry) => Math.max(max, entry.offsetMs + (entry.durationMs ?? 0)), 0),
    knownBodyBytes: entries.reduce((sum, entry) => sum + (entry.bodyBytes ?? 0), 0), unknownBodySizeCount: entries.filter(entry => entry.bodyBytes === null).length,
    redaction: "Summary only: bodies and cookies omitted; all header values, URL credentials, query values and fragments removed. Paths, hostnames, header names and MIME labels remain; review before sharing. SSL overlaps connect time and must not be added twice. Unknown values remain unknown.", entries };
}
