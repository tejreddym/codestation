import { parseJson } from "../json-data/json";
import { parseCsv, stringifyCsv } from "../json-data/csv";
export type Source = { id: string; format: "json" | "csv"; input: string };
/** null is an array wildcard; literal keys (including '*') are strings. */
export type FieldPath = (string | null)[];
export type Rule = { document: string; path: FieldPath; action: "remove" | "mask" | "replace"; group?: string };
export type Field = { path: FieldPath; count: number; types: string[]; suggested: boolean };
export type Inspection = { documents: { id: string; format: Source["format"]; fields: Field[] }[] };
export type Review = { id: number; documents: { id: string; format: Source["format"]; output: string }[]; rules: Rule[]; changed: { removed: number; masked: number; replaced: number }; remainingCopies: number; csvProtectedCells: number; notice: string };
export const limits = { documents: 10, sourceCharacters: 250_000, totalCharacters: 1_000_000, totalBytes: 4 * 1024 * 1024, nodes: 50_000, depth: 30, fields: 1000, rules: 1000 };
const MASK = "[REDACTED]", DROP = Symbol("removed");
const scalar = (value: unknown) => value === null || ["string", "number", "boolean"].includes(typeof value);
const pathKey = (path: FieldPath) => JSON.stringify(path);
const ruleKey = (document: string, path: FieldPath) => JSON.stringify([document, path]);
const sensitiveName = /^(?:e[-_]?mail|password|passwd|secret|token|access[-_]?token|refresh[-_]?token|authorization|cookie|api[-_]?key|phone|mobile|ssn|address|full[-_]?name)$/i;
type Parsed = { source: Source; value: unknown; rows?: string[][]; fields: Field[] };
function parseSources(sources: Source[]): Parsed[] {
  if (!Array.isArray(sources) || !sources.length || sources.length > limits.documents) throw new Error("Choose 1–10 JSON/CSV documents.");
  const ids = new Set<string>(); let characters = 0, bytes = 0, nodes = 0, fieldsTotal = 0;
  return sources.map(source => {
    if (!source || !/^document-(?:[1-9]|10)$/.test(source.id) || ids.has(source.id) || !["json", "csv"].includes(source.format) || typeof source.input !== "string") throw new Error("Use unique document IDs and explicit JSON/CSV formats.");
    ids.add(source.id); characters += source.input.length; bytes += new TextEncoder().encode(source.input).byteLength;
    if (!source.input.trim() || source.input.length > limits.sourceCharacters || characters > limits.totalCharacters || bytes > limits.totalBytes) throw new Error("Each document supports 250,000 characters; session inputs support 1,000,000 characters / 4 MiB total.");
    const fields = new Map<string, Field>();
    const add = (path: FieldPath, value: unknown) => {
      if (++nodes > limits.nodes) throw new Error("Inputs exceed 50,000 scalar values. Use a smaller example.");
      const key = pathKey(path); let field = fields.get(key);
      if (!field) { if (++fieldsTotal > limits.fields) throw new Error("Inputs exceed 1,000 distinct fields. Use a smaller example."); field = { path, count: 0, types: [], suggested: sensitiveName.test(String(path.filter(part => part !== null).at(-1) ?? "")) }; fields.set(key, field); }
      field.count++; const type = value === null ? "null" : typeof value; if (!field.types.includes(type)) field.types.push(type);
      if (typeof value === "string" && (/^[^\s@]{1,120}@[^\s@]{1,120}\.[^\s@]{1,40}$/.test(value) || /^(?:Bearer\s+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/.test(value))) field.suggested = true;
    };
    if (source.format === "csv") {
      let rows: string[][];
      try { rows = parseCsv(source.input.replace(/^\uFEFF/, "")); } catch { throw new Error(`${source.id}: invalid CSV quoting or row widths. Use a comma-delimited table with consistent columns.`); }
      const headers = rows[0];
      if (rows.length < 2 || rows.length > 10001 || headers.length > 200 || headers.some(header => !header.trim() || header.length > 200) || new Set(headers).size !== headers.length) throw new Error("CSV needs unique nonempty headers, 1–10,000 data rows and at most 200 columns.");
      for (const row of rows.slice(1)) for (let index = 0; index < headers.length; index++) add([headers[index]], row[index]);
      return { source, value: rows, rows, fields: [...fields.values()] };
    }
    let value: unknown;
    try { value = parseJson(source.input.replace(/^\uFEFF/, "")); } catch (cause) { const at = cause instanceof Error ? cause.message.match(/line \d+, column \d+/)?.[0] : undefined; throw new Error(`${source.id}: invalid or ambiguous JSON${at ? ` (${at})` : ""}. Check duplicate keys, precision and syntax.`); }
    let objects = 0;
    const visit = (item: unknown, path: FieldPath) => {
      if (path.length > limits.depth || ++objects > limits.nodes * 2) throw new Error("JSON exceeds the supported 30-level / 100,000-node bound.");
      if (scalar(item)) { add(path, item); return; }
      if (Array.isArray(item)) { for (const child of item) visit(child, [...path, null]); return; }
      for (const [key, child] of Object.entries(item as Record<string, unknown>)) { if (key.length > 200) throw new Error("JSON field names support up to 200 characters."); visit(child, [...path, key]); }
    };
    visit(value, []); return { source, value, fields: [...fields.values()] };
  });
}
function cleanRules(value: Rule[], parsed: Parsed[]): Rule[] {
  if (!Array.isArray(value) || !value.length || value.length > limits.rules) throw new Error("Select 1–1,000 field rules before transforming.");
  const allowed = new Set(parsed.flatMap(item => item.fields.map(field => ruleKey(item.source.id, field.path))));
  const seen = new Set<string>();
  return value.map(rule => {
    if (!rule || !Array.isArray(rule.path) || !["mask", "remove", "replace"].includes(rule.action)) throw new Error("Use explicit remove, mask or replace rules.");
    const key = ruleKey(rule.document, rule.path);
    if (!allowed.has(key) || seen.has(key)) throw new Error("A rule is duplicated or no longer matches the inspected fields. Inspect the inputs again.");
    seen.add(key);
    if (rule.action === "replace" && (typeof rule.group !== "string" || !/^[a-z][a-z0-9_]{0,23}$/.test(rule.group))) throw new Error("Replacement groups use 1–24 lowercase letters, digits or underscores and begin with a letter.");
    return { document: rule.document, path: [...rule.path], action: rule.action, ...(rule.action === "replace" ? { group: rule.group } : {}) };
  });
}
export class RedactionSession {
  private aliases = new Map<string, string>();
  private counters = new Map<string, number>();
  private aliasBytes = 0;
  private serial = 0;
  private last: Review | null = null;
  private selectedOriginals = new Set<string>();
  invalidate() { this.last = null; this.selectedOriginals.clear(); }
  inspect(sources: Source[]): Inspection { this.last = null; return { documents: parseSources(sources).map(item => ({ id: item.source.id, format: item.source.format, fields: item.fields })) }; }
  redact(sources: Source[], rawRules: Rule[], csvSafe = true): Review {
    this.last = null;
    const parsed = parseSources(sources), rules = cleanRules(rawRules, parsed);
    const ruleMap = new Map(rules.map(rule => [ruleKey(rule.document, rule.path), rule]));
    const changed = { removed: 0, masked: 0, replaced: 0 }, originalStrings = new Set<string>(), reserved = new Set<string>();
    const collect = (value: unknown) => { if (scalar(value)) { reserved.add(String(value)); return; } if (Array.isArray(value)) value.forEach(collect); else Object.values(value as object).forEach(collect); };
    for (const item of parsed) collect(item.rows ? item.rows.slice(1) : item.value);
    const oldAliases = new Set(this.aliases.values());
    if ([...reserved].some(value => oldAliases.has(value))) throw new Error("An input value collides with an existing session alias. Reset aliases, then transform and review again.");
    const apply = (value: unknown, rule: Rule) => {
      const original = String(value); if (original.length >= 4 && original !== MASK) originalStrings.add(original);
      if (rule.action === "remove") { changed.removed++; return DROP; }
      if (rule.action === "mask") { changed.masked++; return MASK; }
      changed.replaced++;
      // Explicitly shared groups match text representations across JSON and CSV.
      const key = JSON.stringify([rule.group, original]);
      const existing = this.aliases.get(key); if (existing) return existing;
      if (this.aliases.size >= 50000 || this.aliasBytes + key.length * 2 > 8 * 1024 * 1024) throw new Error("The private alias session reached its memory bound. Clear the session and use smaller inputs.");
      let count = this.counters.get(rule.group!) ?? 0, alias: string;
      do { alias = `${rule.group}_${String(++count).padStart(4, "0")}`; } while (reserved.has(alias) || originalStrings.has(alias));
      this.counters.set(rule.group!, count); this.aliases.set(key, alias); this.aliasBytes += key.length * 2; return alias;
    };
    const transformed = parsed.map(item => {
      if (item.rows) {
        const headers = item.rows[0];
        const keep = headers.map((header, index) => ruleMap.get(ruleKey(item.source.id, [header]))?.action === "remove" ? -1 : index).filter(index => index >= 0);
        if (!keep.length) throw new Error("At least one CSV column must remain. Use mask instead of removing every column.");
        const data = item.rows.slice(1).map(row => {
          for (let index = 0; index < headers.length; index++) { const rule = ruleMap.get(ruleKey(item.source.id, [headers[index]])); if (rule?.action === "remove") apply(row[index], rule); }
          return keep.map(index => { const rule = ruleMap.get(ruleKey(item.source.id, [headers[index]])); return rule ? String(apply(row[index], rule)) : row[index]; });
        });
        return { item, value: [keep.map(index => headers[index]), ...data] };
      }
      const walk = (value: unknown, path: FieldPath): unknown => {
        if (scalar(value)) { const rule = ruleMap.get(ruleKey(item.source.id, path)); return rule ? apply(value, rule) : value; }
        if (Array.isArray(value)) return value.map(child => { const next = walk(child, [...path, null]); return next === DROP ? null : next; });
        const next = Object.create(null) as Record<string, unknown>;
        for (const [key, child] of Object.entries(value as object)) { const result = walk(child, [...path, key]); if (result !== DROP) next[key] = result; } return next;
      };
      const value = walk(item.value, []); return { item, value: value === DROP ? null : value };
    });
    let remainingCopies = 0, csvProtectedCells = 0, totalOutput = 0;
    const inspectCopies = (value: unknown) => { if (scalar(value)) { if (originalStrings.has(String(value))) remainingCopies++; return; } if (Array.isArray(value)) value.forEach(inspectCopies); else Object.values(value as object).forEach(inspectCopies); };
    const documents = transformed.map(({ item, value }) => {
      if (item.rows) inspectCopies((value as string[][]).slice(1)); else inspectCopies(value);
      let output: string;
      if (item.rows) {
        const safe = (value as string[][]).map(row => row.map(cell => { if (csvSafe && /^[\s]*[=+@-]|^[\t\r]/.test(cell)) { csvProtectedCells++; return `'${cell}`; } return cell; }));
        output = stringifyCsv(safe);
      } else output = JSON.stringify(value, null, 2);
      totalOutput += new TextEncoder().encode(output).byteLength;
      if (totalOutput > 4 * 1024 * 1024) throw new Error("Transformed output exceeds the 4 MiB review limit.");
      return { id: item.source.id, format: item.source.format, output };
    });
    const result: Review = { id: ++this.serial, documents, rules, changed, remainingCopies, csvProtectedCells,
      notice: "Only selected field values are transformed. Keys, structure and unselected values remain. Suggested fields and duplicate-value checks are incomplete; short/numeric identifiers need manual review. Replacements are pseudonyms, not guaranteed anonymization. Shared groups match equal text representations across formats. Clear releases application references, not guaranteed secure memory erasure." };
    this.last = structuredClone(result); this.selectedOriginals = originalStrings; return result;
  }
  async pack(reviewId: number, reviewed: boolean, recipe?: unknown, notes = ""): Promise<Uint8Array> {
    const review = this.last;
    if (!reviewed || !review || review.id !== reviewId) throw new Error("Transform and explicitly review the current output before exporting.");
    if (review.remainingCopies) throw new Error("Original selected values remain in other fields. Select those copies, transform again and review.");
    if (typeof notes !== "string" || notes.length > 4000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(notes)) throw new Error("Reproduction notes support up to 4,000 plain-text characters.");
    if ([...this.selectedOriginals].some(value => notes.includes(value))) throw new Error("Reproduction notes contain a selected original value. Remove it and review the notes again.");
    const files: Record<string, Uint8Array> = Object.create(null), encoder = new TextEncoder();
    for (let index = 0; index < review.documents.length; index++) { const doc = review.documents[index]; files[`transformed-${String(index + 1).padStart(2, "0")}.${doc.format}`] = encoder.encode(doc.output); }
    const report = { tool: "data-redactor", version: 1, documents: review.documents.map((doc, index) => ({ document: doc.id, file: `transformed-${String(index + 1).padStart(2, "0")}.${doc.format}`, format: doc.format })), rules: review.rules, changed: review.changed, csvProtectedCells: review.csvProtectedCells, notice: review.notice };
    const checkMetadata = (value: unknown): void => { if (typeof value === "string" && this.selectedOriginals.has(value)) throw new Error("A field or group label contains a selected original value. Rename that public metadata before exporting."); if (Array.isArray(value)) value.forEach(checkMetadata); else if (value && typeof value === "object") Object.values(value).forEach(checkMetadata); };
    checkMetadata(report);
    files["redaction-report.json"] = encoder.encode(JSON.stringify(report, null, 2));
    if (recipe !== undefined) {
      const { parseRecipe } = await import("../../workbench/workflows");
      if (!recipe || typeof recipe !== "object") throw new Error("Choose a valid workflow definition.");
      const raw = recipe as Record<string, unknown>;
      let clean; try { clean = parseRecipe(JSON.stringify({ version: raw.version, source: raw.source, steps: raw.steps })); } catch { throw new Error("The workflow definition is invalid or unsupported."); }
      files["workflow.json"] = encoder.encode(JSON.stringify(clean, null, 2));
    }
    files["README.txt"] = encoder.encode("Reviewed Code Station reproduction pack\n\n1. Inspect transformed-* files before sharing; unselected data and field names remain.\n2. Use transformed files to reproduce your issue in your local tools.\n3. If workflow.json is included, import its instructions in Code Station Workflows and use transformed files matching its starting format. Mixed JSON/CSV sets may need separate workflows.\n4. Read redaction-report.json for applied rules and known limits.\n\nOriginal files, original filenames and private alias lookup maps are excluded. No live requests were sent. This pack is not a guarantee of anonymization.\n\nReviewed reproduction notes (provided by the user):\n" + (notes || "No custom notes supplied.") + "\n");
    const { zipSync } = await import("fflate"); if (this.last !== review) throw new Error("Review changed during export. Transform and review again."); return zipSync(files, { level: 6 });
  }
}
export function executeRedaction(input: string, options: Record<string, unknown>) {
  const format = options.format ?? "json"; if (format !== "json" && format !== "csv") throw new Error("Choose json or csv format explicitly.");
  const session = new RedactionSession(), sources: Source[] = [{ id: "document-1", format, input }];
  let rules = options.rules;
  if (typeof rules === "string") { if (rules.length > 200000) throw new Error("Rules are too large."); try { rules = JSON.parse(rules); } catch { throw new Error("Rules must be valid JSON."); } }
  return rules === undefined ? session.inspect(sources) : session.redact(sources, rules as Rule[], options.csvSafe !== false);
}
