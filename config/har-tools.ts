import { localDefinition } from "./local-contract";
export const harToolIds = ["har-analyzer"] as const;
export type HarToolId = typeof harToolIds[number];
export const harTools = [localDefinition("har-analyzer", "HAR Network Analyzer", "API",
  [{ name: "input", label: "HAR 1.2 JSON", control: "textarea" }],
  ["Request waterfall", "HTTP error summary", "Known response body sizes", "Sanitized JSON summary"], {},
  ["Processes local HAR 1.2 logs up to 10 MiB / 10,000 requests. No requests are replayed and no URLs are fetched.", "Bodies and cookies are omitted; header values, URL credentials, query values, and fragments are removed. Paths, names, and MIME metadata remain; review before sharing.", "Recorded request timings are not a website performance score. Missing sizes and timings remain unknown; SSL is part of connect time."], "Analyze HAR")];
harTools[0].keywords = [...harTools[0].keywords, "har", "network", "waterfall", "http archive", "devtools", "request timings", "network log", "headers", "browser capture"];

harTools[0].description = "Inspect a browser network capture locally: compare request timings, find HTTP errors, and export a sanitized summary. No requests are replayed or uploaded.";
harTools[0].seo.description = harTools[0].description;
harTools[0].localContract.purpose = harTools[0].description;
harTools[0].relatedTools = ["http-header-parser", "api-response-formatter", "json-formatter"];
