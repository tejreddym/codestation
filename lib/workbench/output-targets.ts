import { tools, getTool } from "@/config/tools";
import { capabilityForRoute, conversionCapabilities } from "@/config/conversion-capabilities";

export function canReceiveText(slug: string): boolean {
  const tool = getTool(slug);
  if (!tool) return false;
  if (["unix-timestamp-converter", "unix-milliseconds-converter", "timestamp-to-date", "epoch-converter"].includes(slug)) return true;
  if (["curl-to-fetch", "curl-to-axios", "curl-to-python-requests", "fetch-to-curl", "svg-formatter", "svg-minifier"].includes(slug)) return true;
  if (tool.category === "Code Generation" && tool.localContract?.fields.some(field => field.name === "input")) return true;
  if (tool.dataContract?.fields.some(field => field.name === "input" && ["text", "textarea"].includes(field.control))) return true;
  if (tool.encodingContract?.fields.some(field => field.name === "input")) return true;
  if (tool.textContract?.fields.some(field => field.name === "text" && field.control === "textarea")) return true;
  if (tool.category === "Markdown" && tool.localContract?.fields.some(field => ["source", "html"].includes(field.name))) return true;
  return slug === "ai-token-counter";
}

/** Metadata determines direction; JSON/tabular guards prevent unsupported shape suggestions. */
export function outputTargets(sourceSlug: string, value: string) {
  if (!value || value.length > 1_000_000) return [];
  const source = capabilityForRoute(`/tools/${sourceSlug}`);
  let format = source?.target;
  let json: unknown;
  try { json = JSON.parse(value); format = "json"; } catch { /* Non-JSON formats need an explicit output contract. */ }
  const slugs = new Set(["text-counter", "case-converter", "whitespace-cleaner", "base64-encoder", "ai-token-counter"]);
  if (format === "json") {
    for (const slug of ["json-formatter", "json-minifier", "json-key-sorter", "json-to-yaml"]) slugs.add(slug);
    if (Array.isArray(json) && json.length && json.every(row => row && typeof row === "object" && !Array.isArray(row) && Object.values(row).every(value => value === null || ["string", "number", "boolean"].includes(typeof value)))) slugs.add("json-to-csv");
  } else if (source && ["json-data", "markdown", "encoding", "text"].includes(source.family)) {
    for (const capability of conversionCapabilities) {
      if (capability.family === source.family && capability.source === format && capability.inputKind === "text") slugs.add(capability.route.replace("/tools/", ""));
    }
  }
  return tools.filter(tool => tool.slug !== sourceSlug && slugs.has(tool.slug) && canReceiveText(tool.slug));
}
