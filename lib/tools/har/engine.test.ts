import { describe, expect, it } from "vitest";
import { analyzeHar, HAR_MAX_ENTRIES } from "./engine";
const entry = { startedDateTime: "2026-01-01T00:00:00.000Z", time: 100, request: { method: "GET", url: "https://user:password@example.com/path?secret=private#unique-fragment-secret", headers: [{ name: "Authorization", value: "private-header" }], cookies: [{ value: "cookie-secret" }], postData: { text: "body-secret" } }, response: { status: 503, bodySize: -1, headers: [{ name: "Set-Cookie", value: "response-cookie" }], content: { size: 1000, mimeType: "application/json", text: "response-secret" } }, timings: { connect: 30, ssl: 20, wait: -1, receive: 20 } };
const har = (entries: unknown[]) => JSON.stringify({ log: { version: "1.2", entries } });
describe("HAR local analyzer", () => {
  it("redacts every header value, credentials, query and fragment, and omits cookies/bodies", () => {
    const report = analyzeHar(har([entry]));
    const serialized = JSON.stringify(report);
    for (const secret of ["password", "private", "unique-fragment-secret", "cookie-secret", "body-secret", "response-secret", "response-cookie"]) expect(serialized).not.toContain(secret);
    expect(report.entries[0].url).toBe("https://example.com/path?[redacted]");
    expect(report.entries[0].requestHeaders).toEqual([{ name: "Authorization", value: "[redacted]" }]);
    expect(report.unknownBodySizeCount).toBe(1); expect(report.knownBodyBytes).toBe(0); expect(report.httpErrors).toBe(1);
    expect(report.entries[0].resourceBytes).toBe(1000); expect(report.entries[0].timings.wait).toBeNull();
    expect(report.entries[0].timings.connect).toBe(30); expect(report.entries[0].timings.ssl).toBe(20);
  });
  it("uses recorded overlap for span, preserves zero and unknown separately", () => {
    const report = analyzeHar(har([entry, { ...entry, startedDateTime: "2026-01-01T00:00:00.050Z", time: 200, response: { status: 0, bodySize: 0 } }]));
    expect(report.recordedSpanMs).toBe(250); expect(report.noStatus).toBe(1); expect(report.entries[1].offsetMs).toBe(50); expect(report.entries[1].bodyBytes).toBe(0);
  });
  it("accepts empty captures and rejects malformed/oversized schemas", () => {
    expect(analyzeHar(har([])).requestCount).toBe(0);
    for (const input of ["", "{", "{}", '{"log":{"version":"1.1","entries":[]}}', har([{}]), har([{ ...entry, response: { status: 999 } }]), har([{ ...entry, startedDateTime: "2026-01-01" }]), har(Array(HAR_MAX_ENTRIES + 1).fill({}))]) expect(() => analyzeHar(input)).toThrow();
  });
});
