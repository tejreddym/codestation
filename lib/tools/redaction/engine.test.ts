// @vitest-environment node
import { describe, expect, it } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { RedactionSession, executeRedaction, type Rule, type Source } from "./engine";
const source = (input: string, id = "document-1", format: Source["format"] = "json"): Source => ({ id, format, input });
const rule = (path: Rule["path"], action: Rule["action"] = "mask", document = "document-1", group?: string): Rule => ({ document, path, action, ...(group ? { group } : {}) });
describe("Reviewed local redaction", () => {
  it("inspects shapes without echoing raw scalar values and distinguishes literal wildcard keys", () => {
    const session = new RedactionSession(); const fields = session.inspect([source('{"*":"private-marker","users":[{"email":"sensitive@example.com"}]}')]);
    expect(JSON.stringify(fields)).not.toContain("private-marker"); expect(JSON.stringify(fields)).not.toContain("sensitive@example.com");
    expect(fields.documents[0].fields.map(field => field.path)).toEqual([["*"], ["users", null, "email"]]); expect(fields.documents[0].fields[1].suggested).toBe(true);
  });
  it("removes properties, masks values and preserves array positions without mutating source", () => {
    const session = new RedactionSession(); const input = '{"token":"private-token","items":["private-a","private-b"],"keep":true}';
    const result = session.redact([source(input)], [rule(["token"], "remove"), rule(["items", null], "remove")]);
    expect(JSON.parse(result.documents[0].output)).toEqual({ items: [null, null], keep: true }); expect(result.changed.removed).toBe(3); expect(input).toContain("private-token");
  });
  it("shares explicitly grouped aliases across JSON/CSV and preserves them through edits and inspections", () => {
    const session = new RedactionSession();
    const rules = [rule(["id"], "replace", "document-1", "customer"), rule(["customer"], "replace", "document-2", "customer")];
    const sources = [source('{"id":42}'), source("customer,total\n42,10\n42,20", "document-2", "csv")];
    const first = session.redact(sources, rules); expect(first.documents[0].output).toContain("customer_0001"); expect(first.documents[1].output.match(/customer_0001/g)).toHaveLength(2);
    session.inspect([source('{"id":7}')]); const other = session.redact([source('{"id":7}')], [rules[0]]); expect(other.documents[0].output).toContain("customer_0002");
    expect(session.redact([sources[0]], [rules[0]]).documents[0].output).toContain("customer_0001");
  });
  it("keeps unrelated groups distinct and avoids raw input aliases", () => {
    const session = new RedactionSession(); const result = session.redact([source('{"a":"value","b":"value","reserved":"user_0001"}')], [rule(["a"], "replace", "document-1", "user"), rule(["b"], "replace", "document-1", "order")]);
    expect(JSON.parse(result.documents[0].output)).toEqual({ a: "user_0002", b: "order_0001", reserved: "user_0001" });
    expect(() => session.redact([source('{"a":"user_0002"}')], [rule(["a"], "mask")])).toThrow(/collides/);
  });
  it("handles CSV quoting, dropped columns and explicit spreadsheet protection", () => {
    const session = new RedactionSession(); const result = session.redact([source('email,token,note\r\n"a@example.com",private-token,"hello, world"\r\n"b@example.com",private-other,=SUM(A1)', "document-1", "csv")], [rule(["email"]), rule(["token"], "remove")]);
    expect(result.documents[0].output).toBe('email,note\n[REDACTED],"hello, world"\n[REDACTED],\'=SUM(A1)'); expect(result.csvProtectedCells).toBe(1);
    expect(() => session.redact([source("a\n1", "document-1", "csv")], [rule(["a"], "remove")])).toThrow(/column must remain/);
  });
  it("blocks exports before review, after invalidation, and for remaining identical selected values", async () => {
    const session = new RedactionSession(); const result = session.redact([source('{"token":"private-token","duplicate":"private-token"}')], [rule(["token"])]);
    expect(result.remainingCopies).toBe(1); await expect(session.pack(result.id, true)).rejects.toThrow(/remain/);
    const clean = session.redact([source('{"token":"private-token"}')], [rule(["token"])]); await expect(session.pack(clean.id, false)).rejects.toThrow(/review/);
    session.invalidate(); await expect(session.pack(clean.id, true)).rejects.toThrow(/review/);
  });
  it("exports only transformed files, sanitized instructions and rules, never raw files or maps", async () => {
    const session = new RedactionSession(); const result = session.redact([source('{"email":"private-email@example.com","token":"private-live-token"}')], [rule(["email"], "replace", "document-1", "email"), rule(["token"], "remove")]);
    // External mutation must not alter the private reviewed snapshot.
    result.documents[0].output = "private-mutation";
    const zip = unzipSync(await session.pack(result.id, true, { version: 2, source: "json", steps: ["json-formatter"], input: "private-recipe-input", options: { secret: "private-option" } }));
    expect(Object.keys(zip).sort()).toEqual(["README.txt", "redaction-report.json", "transformed-01.json", "workflow.json"]);
    const all = Object.values(zip).map(value => strFromU8(value)).join("\n"); for (const secret of ["private-email", "private-live-token", "private-recipe-input", "private-option", "private-mutation"]) expect(all).not.toContain(secret);
    expect(JSON.parse(strFromU8(zip["workflow.json"]))).toEqual({ version: 2, source: "json", steps: ["json-formatter"] }); expect(JSON.parse(strFromU8(zip["transformed-01.json"]))).toEqual({ email: "email_0001" });
  });
  it("does not leak selected originals through public rule/group labels", async () => {
    const session = new RedactionSession(); const result = session.redact([source('{"x":"private_label"}')], [rule(["x"], "replace", "document-1", "private_label")]); await expect(session.pack(result.id, true)).rejects.toThrow(/public metadata/);
  });
  it("rejects ambiguous, malformed and bounded inputs or invalid rules", () => {
    const session = new RedactionSession();
    for (const input of ['{"x":1,"x":2}', '{"id":9007199254740993}', '{', "[]".repeat(100000)]) expect(() => session.inspect([source(input)])).toThrow();
    for (const csv of ["a,a\n1,2", "\n1", 'a,b\n"bad']) expect(() => session.inspect([source(csv, "document-1", "csv")])).toThrow();
    expect(() => session.inspect([source("x".repeat(250001))])).toThrow();
    expect(() => session.redact([source('{"x":1}')], [rule(["missing"])])).toThrow();
    expect(() => session.redact([source('{"x":1}')], [rule(["x"], "replace", "document-1", "bad group")])).toThrow();
    const proto = session.redact([source('{"__proto__":"private-proto","keep":1}')], [rule(["__proto__"])]); expect(JSON.parse(proto.documents[0].output)["__proto__"]).toBe("[REDACTED]"); expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it("offers identical stateless inspection and redaction contracts for tool callers", () => {
    expect(executeRedaction('{"email":"a@example.com"}', {}).documents[0]).toHaveProperty("fields");
    expect(JSON.stringify(executeRedaction('{"email":"private@example.com"}', { rules: JSON.stringify([rule(["email"])]) }))).not.toContain("private@example.com");
    expect(() => executeRedaction("{}", { format: "xml" })).toThrow();
  });
});

it("runs the same explicit redaction through the Node MCP bridge", async () => {
  const { executeNodePureTool } = await import("@/mcp/registry-bridge"); const output = await executeNodePureTool("data-redactor", '{"token":"private-node-marker"}', { format: "json", rules: JSON.stringify([rule(["token"])]) }); expect(output).toContain("[REDACTED]"); expect(output).not.toContain("private-node-marker");
});

it("includes reviewed issue notes, blocks original values in notes, and invalidates pending exports", async () => {
  const session = new RedactionSession(); const result = session.redact([source('{"token":"private-original-marker"}')], [rule(["token"])]);
  await expect(session.pack(result.id, true, undefined, "Original: private-original-marker")).rejects.toThrow(/notes contain/);
  const files = unzipSync(await session.pack(result.id, true, undefined, "1. Open the transformed example.\n2. Observe the reported validation error.")); expect(strFromU8(files["README.txt"])).toContain("Observe the reported validation error");
  const pending = session.pack(result.id, true); session.invalidate(); await expect(pending).rejects.toThrow(/Review changed/);
});
