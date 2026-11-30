/** Intent aliases point to canonical tools; they never execute a tool. */
export const searchAliases: Readonly<Record<string, readonly string[]>> = {
  "redact json": ["data-redactor"], "sanitize csv": ["data-redactor"], "mask secrets": ["data-redactor"], "safe repro": ["data-redactor"],
  "pretty json": ["json-formatter"], "prettify json": ["json-formatter"], "beautify json": ["json-formatter"],
  "check json": ["json-validator"], "decode jwt": ["jwt-decoder"], "inspect token": ["jwt-decoder"],
  "decode base64": ["base64-decoder"], "encode base64": ["base64-encoder"],
  "epoch ms": ["unix-milliseconds-converter"], "timestamp ms": ["unix-milliseconds-converter"],
  "unix time": ["unix-timestamp-converter"], "explain schedule": ["cron-explainer"],
  "format sql": ["sql-formatter"], "pretty sql": ["sql-formatter"],
  "clean csv": ["csv-cleaner"], "compare text": ["text-diff"], "compare json": ["json-diff"],
  "network log": ["har-analyzer"], "har viewer": ["har-analyzer"], "network waterfall": ["har-analyzer"],
};

export const searchExamples = [
  { name: "JSON object", text: '{\n  "project": "Code Station",\n  "active": true,\n  "items": [1, 2, 3]\n}' },
  { name: "URL", text: "https://example.com/products?category=tools&page=2#details" },
  { name: "Cron schedule", text: "*/5 * * * *" },
  { name: "SQL query", text: "SELECT id, name FROM users WHERE active = true ORDER BY name;" },
  { name: "Color", text: "#D9F975" },
  { name: "Unix milliseconds", text: "1728000000000" },
] as const;
