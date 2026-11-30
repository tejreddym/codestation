export type ToolId = "json-formatter" | "json-validator" | "json-minifier" | "json-to-yaml" | "yaml-to-json" | "json-to-csv" | "csv-to-json" | "json-diff" | "json-tree-viewer" | "json-schema-validator" | "json-schema-generator" | "jsonpath-tester" | "json-escape" | "json-key-sorter" | "json-array-to-object" | "json-object-to-array" | "jsonl-formatter" | "jsonl-validator" | "json-to-jsonl" | "jsonl-to-json" | "json-structure-inspector" | "json-statistics-analyzer" | "csv-formatter" | "csv-validator" | "csv-column-analyzer" | "csv-delimiter-detector" | "csv-to-tsv" | "tsv-to-csv" | "csv-to-markdown" | "csv-to-html" | "csv-cleaner" | "csv-column-reorderer" | "csv-row-filter" | "csv-deduplicator" | "csv-transposer" | "json-to-xml" | "xml-to-json" | "json-to-toml" | "toml-to-json" | "yaml-diff" | "yaml-formatter" | "yaml-validator" | "xml-formatter" | "xml-validator" | "xml-minifier" | "base64" | "url-encoder" | "jwt-decoder" | "html-encoder" | "html-decoder" | "unicode-converter" | "hex-converter" | "uuid-generator" | "password-generator" | "sha-256" | "sha-512" | "random-string" | "regex-tester" | "regex-escape" | "regex-replace-tester" | "regex-match-inspector" | "regex-group-extractor" | "regex-flag-tester" | "regex-pattern-builder" | "regex-capture-group-tester" | "regex-split-tester" | "timestamp-converter" | "text-counter" | "binary-encoder-decoder" | "ascii-converter" | "base32-encoder" | "base32-decoder" | "base58-encoder" | "base58-decoder" | "base64-url-encoder" | "base64-url-decoder" | "data-uri-encoder" | "data-uri-decoder" | "html-entity-encoder" | "html-entity-decoder" | "unicode-escape-encoder" | "unicode-escape-decoder" | "url-component-encoder" | "url-component-decoder" | "punycode-converter" | "hexadecimal-encoder" | "hexadecimal-decoder" | "octal-converter" | "md5-generator" | "sha-1-generator" | "sha-384-generator" | "hmac-generator" | "crc32-generator" | "checksum-generator" | "hash-compare" | "file-hash-generator" | "entropy-calculator" | "password-strength-checker" | "ulid-generator" | "nanoid-generator" | "uuid-parser" | "random-number-generator" | "secure-token-generator" | "hex-random-generator" | "secret-key-generator" | "text-counter" | "case-converter" | "duplicate-line-remover" | "sort-lines" | "reverse-lines" | "reverse-text" | "whitespace-cleaner" | "empty-line-remover" | "prefix-suffix-adder" | "find-replace" | "text-diff" | "slug-generator" | "lorem-ipsum-generator" | "random-text-generator" | "url-extractor" | "email-extractor" | "number-extractor" | "regex-line-extractor" | "line-deduplicator" | "line-shuffler" | "text-normalizer" | "tabs-to-spaces" | "spaces-to-tabs" | "line-ending-converter" | "lf-to-crlf" | "crlf-to-lf" | "bom-detector" | "bom-remover" | "sentence-counter" | "paragraph-counter" | "character-counter-no-spaces";

import { redactionTools, type RedactionToolId } from "./redaction-tools";
import { harTools, type HarToolId } from "./har-tools";
import { dateTimeTools, type DateTimeToolContract, type DateTimeToolId } from "./date-time-tools";
import { jsonDataTools, type DataToolContract, type JsonDataToolId } from "./json-data-tools";
import { encodingTools, type EncodingToolContract, type EncodingToolId } from "./encoding-tools";
import { securityTools, type SecurityToolContract, type SecurityToolId } from "./security-tools";
import { regexTools, type RegexToolContract, type RegexToolId } from "./regex-tools";
import { textTools, type TextToolContract, type TextToolId } from "./text-tools";
import { cronTools, type CronToolContract, type CronToolId } from "./cron-tools";
import { sqlTools, type SqlToolContract, type SqlToolId } from "./sql-tools";
import { webTools, type WebToolContract, type WebToolId } from "./web-tools";
import { apiTools, type ApiToolContract, type ApiToolId } from "./api-tools";
import { imageTools, type ImageToolId } from "./image-tools";
import { videoTools, isVideoToolId, type VideoToolId } from "./video-tools";
import type { LocalContract } from "./local-contract";
import type { ToolRuntimeCompatibility } from "./runtime-compatibility";
import { spreadsheetTools, type SpreadsheetToolId } from "./spreadsheet-tools";
import { markdownTools, type MarkdownToolId } from "./markdown-tools";
import { colorTools, type ColorToolId } from "./color-tools";
import { numericTools, type NumericToolId } from "./numeric-tools";
import { extendedTools, type ExtendedToolId } from "./extended-tools";
import { pdfTools, type PdfToolId } from "./pdf-tools";
import { qrBarcodeTools, type QrBarcodeToolId } from "./qr-barcode-tools";
import { audioTools, type AudioToolId } from "./audio-tools";
import { codeTools, type CodeToolId } from "./code-tools";
import { networkTools, type NetworkToolId } from "./network-tools";
import { cssPlaygroundTools, type CssPlaygroundToolId } from "./css-playground-tools";
import { devMathTools, type DevMathToolId } from "./dev-math-tools";
import { compressionTools, type CompressionToolId } from "./compression-tools";
import { cryptoPkiTools, isCryptoPkiToolId, type CryptoPkiToolId } from "./crypto-pki-tools";
import { aiPromptsTools, isAiPromptsToolId, type AiPromptsToolId } from "./ai-prompts-tools";
import { policyTools, isPolicyToolId, type PolicyToolId } from "./policy-tools";
import { gitTools, isGitToolId, type GitToolId } from "./git-tools";
import { financeTools, isFinanceToolId, type FinanceToolId } from "./finance-tools";
import { productivityTools, isProductivityToolId, type ProductivityToolId } from "./productivity-tools";

export { isCryptoPkiToolId, type CryptoPkiToolId } from "./crypto-pki-tools";
export { isAiPromptsToolId, type AiPromptsToolId } from "./ai-prompts-tools";
export { isPolicyToolId, type PolicyToolId } from "./policy-tools";
export { isGitToolId, type GitToolId } from "./git-tools";
export { isFinanceToolId, type FinanceToolId } from "./finance-tools";
export { isProductivityToolId, type ProductivityToolId } from "./productivity-tools";
export { isVideoToolId, type VideoToolId } from "./video-tools";
export {
  classifyToolRuntime,
  NODE_FILE_TOOL_IDS,
  BROWSER_ONLY_TOOL_IDS,
  type ToolRuntimeCompatibility,
} from "./runtime-compatibility";

/** Includes the legacy catalog plus typed station metadata; no browser code. */
export type RegisteredToolId = RedactionToolId
  | ToolId
  | HarToolId
  | DateTimeToolId
  | JsonDataToolId
  | EncodingToolId
  | SecurityToolId
  | RegexToolId
  | TextToolId
  | CronToolId
  | SqlToolId
  | WebToolId
  | ApiToolId
  | ImageToolId
  | VideoToolId
  | SpreadsheetToolId
  | MarkdownToolId
  | ColorToolId
  | NumericToolId
  | ExtendedToolId
  | PdfToolId
  | QrBarcodeToolId
  | AudioToolId
  | CodeToolId
  | NetworkToolId
  | CssPlaygroundToolId
  | DevMathToolId
  | CompressionToolId
  | CryptoPkiToolId
  | AiPromptsToolId
  | PolicyToolId
  | GitToolId
  | FinanceToolId
  | ProductivityToolId;
export type ToolDefinition = { id: RegisteredToolId; slug: string; name: string; description: string; category: string; keywords: readonly string[]; featured?: boolean; pairId?: string; direction?: "forward" | "reverse"; pairedTool?: RegisteredToolId; inputFormat?: string; outputFormat?: string; inputType?: string; outputType?: string; runtimeCompatibility?: ToolRuntimeCompatibility; dataContract?: DataToolContract; encodingContract?: EncodingToolContract; securityContract?: SecurityToolContract; regexContract?: RegexToolContract; dateTimeContract?: DateTimeToolContract; textContract?: TextToolContract; cronContract?: CronToolContract; sqlContract?: SqlToolContract; webContract?: WebToolContract; apiContract?: ApiToolContract; localContract?: LocalContract; relatedTools?: readonly string[]; seo?: { title?: string; description?: string }; };

export const tools: ToolDefinition[] = [
  ...jsonDataTools,
  ...encodingTools,
  ...securityTools,
  ...regexTools,
  ...dateTimeTools,
  ...textTools,
  ...cronTools,
  ...sqlTools,
  ...webTools,
  ...apiTools,
  ...harTools,
  ...redactionTools,
  ...imageTools.filter(tool => tool.id !== "favicon-generator"),
  ...(videoTools as unknown as ToolDefinition[]),
  ...spreadsheetTools,
  ...markdownTools,
  ...colorTools,
  ...numericTools,
  ...(extendedTools as unknown as ToolDefinition[]),
  ...(pdfTools as unknown as ToolDefinition[]),
  ...(qrBarcodeTools as unknown as ToolDefinition[]),
  ...(audioTools as unknown as ToolDefinition[]),
  ...(codeTools as unknown as ToolDefinition[]),
  ...(networkTools as unknown as ToolDefinition[]),
  ...(cssPlaygroundTools as unknown as ToolDefinition[]),
  ...(devMathTools as unknown as ToolDefinition[]),
  ...(compressionTools as unknown as ToolDefinition[]),
  ...(cryptoPkiTools as unknown as ToolDefinition[]),
  ...(aiPromptsTools as unknown as ToolDefinition[]),
  ...(policyTools as unknown as ToolDefinition[]),
  ...(gitTools as unknown as ToolDefinition[]),
  ...(financeTools as unknown as ToolDefinition[]),
  ...(productivityTools as unknown as ToolDefinition[]),
];

export function getTool(slug: string) { return tools.find((tool) => tool.slug === slug); }
