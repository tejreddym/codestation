import { searchTools, type ToolSearchMetadata } from "./tool-search";
import { detectTools, detectionLimit, type Detection } from "./workbench/detection";
import { capabilityForRoute } from "@/config/conversion-capabilities";

/** Destinations with an explicit, non-executing text handoff adapter. */
const textDestinations = new Set([
  "json-formatter", "json-tree-viewer", "json-validator", "json-to-yaml", "uuid-parser", "jwt-decoder",
  "url-parser", "color-converter", "base64-decoder", "data-uri-decoder",
  "unix-timestamp-converter", "unix-milliseconds-converter", "timestamp-to-date", "epoch-converter",
  "cron-explainer", "cron-validator", "cron-next-run", "sql-formatter", "sql-validator",
  "sql-to-json", "markdown-preview", "markdown-formatter", "markdown-to-html",
  "data-redactor", "har-analyzer", "conflict-parse", "cidr-calculator", "ipv4-to-ipv6", "cert-inspector",
  "curl-to-fetch", "curl-to-any-language", "svg-formatter", "svg-minifier", "text-counter",
]);

export type DiscoveryTool = ToolSearchMetadata & { slug: string };
export type ToolDiscovery<T extends DiscoveryTool> = {
  tools: T[];
  detections: Detection[];
  message: string;
};

/** Search and structural suggestions share the same catalog and input limits. */
export function discoverTools<T extends DiscoveryTool>(catalog: readonly T[], input: string): ToolDiscovery<T> {
  if (input.length > detectionLimit) {
    return { tools: [], detections: [], message: "Search and format suggestions support up to 200,000 characters. Open a specific tool for larger input." };
  }
  const direct = searchTools(catalog, input);
  if (!input.trim()) return { tools: direct, detections: [], message: "" };
  try {
    const available = new Map(catalog.map(tool => [tool.slug, tool]));
    const detected = detectTools(input);
    const candidates = [...detected];
    const yamlConversion = capabilityForRoute("/tools/json-to-yaml");
    if (detected[0]?.format === "JSON" && detected[0].confidence === "high" && yamlConversion?.source === "json" && yamlConversion.inputKind === "text") {
      candidates.push({ ...detected[0], slug: "json-to-yaml", reason: "Convert valid JSON to YAML" });
    }
    const detections = candidates.filter(match => {
      if (match.format === "Plain Text" || !available.has(match.slug) || !textDestinations.has(match.slug)) return false;
      if (match.slug === "cert-inspector" && !input.includes("-----BEGIN CERTIFICATE-----")) return false;
      if (match.format === "Cron Expression" && input.trim().startsWith("@")) return match.slug === "cron-validator";
      if (match.format === "CIDR / IP Range" && input.includes(":")) return match.slug === "ipv4-to-ipv6" && !input.includes("/");
      // Keep millisecond content on the explicitly millisecond route.
      if (/^-?\d{13}$/.test(input.trim()) && match.format === "Unix Timestamp") return match.slug === "unix-milliseconds-converter";
      if (match.slug === "sql-to-json" && !/^\s*INSERT\s+INTO\b/i.test(input)) return false;
      return true;
    });
    const suggested = detections.map(match => available.get(match.slug)!);
    const seen = new Set(suggested.map(tool => tool.slug));
    const top = detections[0];
    return {
      tools: [...suggested, ...direct.filter(tool => !seen.has(tool.slug))],
      detections,
      message: top ? `${top.confidence === "possible" || top.format === "Unix Timestamp" ? "Possible" : "Looks like"} ${top.format}. Select a suggested tool to fill its input; review it before running.`
        : detected[0] && detected[0].format !== "Plain Text" ? `Looks like ${detected[0].format}, but no compatible input tools are available in this catalog. Search by tool name or use the global search.` : "",
    };
  } catch {
    return { tools: direct, detections: [], message: "Format suggestions are unavailable for this input. You can still search by tool name." };
  }
}
