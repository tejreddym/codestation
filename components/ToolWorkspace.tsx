"use client";

import dynamic from "next/dynamic";
import { isDateTimeToolId } from "@/config/date-time-tools";
import { isJsonDataToolId } from "@/config/json-data-tools";
import { isEncodingToolId } from "@/config/encoding-tools";
import { isSecurityToolId } from "@/config/security-tools";
import { isRegexToolId } from "@/config/regex-tools";
import { isTextToolId } from "@/config/text-tools";
import { isCronToolId } from "@/config/cron-tools";
import { isSqlToolId } from "@/config/sql-tools";
import { isWebToolId } from "@/config/web-tools";
import { isApiToolId } from "@/config/api-tools";
import { isImageToolId } from "@/config/image-tools";
import { isVideoToolId } from "@/config/video-tools";
import { isSpreadsheetToolId } from "@/config/spreadsheet-tools";
import { isMarkdownToolId } from "@/config/markdown-tools";
import { isColorToolId } from "@/config/color-tools";
import { isNumericToolId } from "@/config/numeric-contracts";
import { isExtendedToolId } from "@/config/extended-tools";
import { isPdfToolId } from "@/config/pdf-tools";
import { isQrBarcodeToolId } from "@/config/qr-barcode-tools";
import { isAudioToolId } from "@/config/audio-tools";
import { isCodeToolId } from "@/config/code-tools";
import { isNetworkToolId } from "@/config/network-tools";
import { isCssPlaygroundToolId } from "@/config/css-playground-tools";
import { isDevMathToolId } from "@/config/dev-math-tools";
import { isCompressionToolId } from "@/config/compression-tools";
import { isCryptoPkiToolId } from "@/config/crypto-pki-tools";
import { isAiPromptsToolId } from "@/config/ai-prompts-tools";
import { isPolicyToolId } from "@/config/policy-tools";
import { isGitToolId } from "@/config/git-tools";
import { isFinanceToolId } from "@/config/finance-tools";
import { isProductivityToolId } from "@/config/productivity-tools";
import type { RegisteredToolId } from "@/config/tools";

const DataRedactorTool = dynamic(() => import("./DataRedactorTool"), { loading: () => <p role="status">Loading redaction controls…</p> });
const HarAnalyzerTool = dynamic(() => import("./HarAnalyzerTool"), { loading: () => <p role="status">Loading HAR controls…</p> });

const FinanceStation = dynamic(() => import("./FinanceStation"), {
  loading: () => <p role="status">Loading Finance &amp; Calculators controls…</p>,
});

const PomodoroTimer = dynamic(() => import("./PomodoroTimer"), {
  loading: () => <p role="status">Loading Pomodoro Timer controls…</p>,
});

const InvoiceGeneratorTool = dynamic(
  () => import("./InvoiceGeneratorTool").then((mod) => mod.InvoiceGeneratorTool),
  {
    loading: () => <p role="status">Loading Invoice Generator controls…</p>,
  }
);

const GitStation = dynamic(() => import("./GitStation"), {
  loading: () => <p role="status">Loading Git &amp; Version Control controls…</p>,
});

const VideoStation = dynamic(() => import("./VideoStation"), {
  loading: () => <p role="status">Loading Video controls…</p>,
});

const PolicyGeneratorsStation = dynamic(() => import("./PolicyGeneratorsStation"), {
  loading: () => <p role="status">Loading Policy Generator controls…</p>,
});

const CryptoPkiStation = dynamic(() => import("./CryptoPkiStation"), {
  loading: () => <p role="status">Loading WebPKI &amp; Cryptography controls…</p>,
});

const AiPromptsStation = dynamic(() => import("./AiPromptsStation"), {
  loading: () => <p role="status">Loading AI &amp; Prompt Engineering controls…</p>,
});

const CompressionStation = dynamic(() => import("./CompressionStation"), {
  loading: () => <p role="status">Loading Compression &amp; Archive controls…</p>,
});

const DevMathStation = dynamic(() => import("./DevMathStation"), {
  loading: () => <p role="status">Loading Developer Math controls…</p>,
});

const CssPlaygroundStation = dynamic(() => import("./CssPlaygroundStation"), {
  loading: () => <p role="status">Loading CSS playground controls…</p>,
});

const NetworkStation = dynamic(() => import("./NetworkStation"), {
  loading: () => <p role="status">Loading Network &amp; DevOps controls…</p>,
});

const CodeGenStation = dynamic(() => import("./CodeGenStation"), {
  loading: () => <p role="status">Loading Code Generation controls…</p>,
});

const PdfStation = dynamic(() => import("./PdfStation"), {
  loading: () => <p role="status">Loading PDF controls…</p>,
});

const QrBarcodeStation = dynamic(() => import("./QrBarcodeStation"), {
  loading: () => <p role="status">Loading QR &amp; Barcode controls…</p>,
});

const AudioStation = dynamic(() => import("./AudioStation"), {
  loading: () => <p role="status">Loading Audio controls…</p>,
});

const ExtendedStation = dynamic(() => import("./ExtendedStation"), {
  loading: () => <p role="status">Loading tool controls…</p>,
});

const DateTimeStation = dynamic(() => import("./DateTimeStation"), {
  loading: () => <p role="status">Loading Date &amp; Time controls…</p>,
});
const ToolWorkbench = dynamic(() => import("./ToolWorkbench"), {
  loading: () => <p role="status">Loading tool controls…</p>,
});
const JsonDataStation = dynamic(() => import("./JsonDataStation"), {
  loading: () => <p role="status">Loading JSON &amp; Data controls…</p>,
});
const EncodingStation = dynamic(() => import("./EncodingStation"), {
  loading: () => <p role="status">Loading Encoding controls…</p>,
});
const SecurityStation = dynamic(() => import("./SecurityStation"), {
  loading: () => <p role="status">Loading Security &amp; Crypto controls…</p>,
});
const RegexStation = dynamic(() => import("./RegexWorkspace"), {
  loading: () => <p role="status">Loading JavaScript Regex controls…</p>,
});
const TextWorkspace = dynamic(() => import("./TextWorkspace"), {
  loading: () => <p role="status">Loading Text controls…</p>,
});
const CronStation = dynamic(() => import("./CronStation"), {
  loading: () => <p role="status">Loading Cron controls…</p>,
});
const SqlDatabaseStation = dynamic(() => import("./SqlDatabaseStation"), {
  loading: () => <p role="status">Loading SQL &amp; Database controls…</p>,
});
const WebStation = dynamic(() => import("./WebStation"), {
  loading: () => <p role="status">Loading Web controls…</p>,
});

/** Lazy client boundaries keep the existing all-station workbench off new date tools. */
const ApiStation = dynamic(() => import("./ApiStation"), {
  loading: () => <p role="status">Loading API controls…</p>,
});
const NumericStation = dynamic(() => import("./NumericStation"), {
  loading: () => <p role="status">Loading numeric converter controls…</p>,
});
import WebMcpBridge from "./WebMcpBridge";
import ToolEngineErrorBoundary from "./ToolEngineErrorBoundary";

function renderStation(toolId: RegisteredToolId) {
  if (toolId === "data-redactor") return <DataRedactorTool />;
  if (toolId === "har-analyzer") return <HarAnalyzerTool />;
  if (isProductivityToolId(toolId)) {
    if (toolId === "invoice-generator") return <InvoiceGeneratorTool key={toolId} />;
    return <PomodoroTimer key={toolId} />;
  }
  if (isFinanceToolId(toolId)) return <FinanceStation key={toolId} toolId={toolId} />;
  if (isGitToolId(toolId)) return <GitStation key={toolId} toolId={toolId} />;
  if (isVideoToolId(toolId)) return <VideoStation key={toolId} toolId={toolId} />;
  if (isPolicyToolId(toolId)) return <PolicyGeneratorsStation key={toolId} toolId={toolId} />;
  if (isCryptoPkiToolId(toolId)) return <CryptoPkiStation key={toolId} toolId={toolId} />;
  if (isAiPromptsToolId(toolId)) return <AiPromptsStation key={toolId} toolId={toolId} />;
  if (isCompressionToolId(toolId)) return <CompressionStation key={toolId} toolId={toolId} />;
  if (isDevMathToolId(toolId)) return <DevMathStation key={toolId} toolId={toolId} />;
  if (isCssPlaygroundToolId(toolId)) return <CssPlaygroundStation key={toolId} toolId={toolId} />;
  if (isNetworkToolId(toolId)) return <NetworkStation key={toolId} toolId={toolId} />;
  if (isCodeToolId(toolId)) return <CodeGenStation key={toolId} toolId={toolId} />;
  if (isPdfToolId(toolId)) return <PdfStation key={toolId} toolId={toolId} />;
  if (isQrBarcodeToolId(toolId)) return <QrBarcodeStation key={toolId} toolId={toolId} />;
  if (isAudioToolId(toolId)) return <AudioStation key={toolId} toolId={toolId} />;
  if (isExtendedToolId(toolId)) return <ExtendedStation key={toolId} toolId={toolId} />;
  if (isNumericToolId(toolId)) return <NumericStation key={toolId} toolId={toolId} />;
  if (isSpreadsheetToolId(toolId)) return <SpreadsheetStation key={toolId} toolId={toolId} />;
  if (isMarkdownToolId(toolId)) return <MarkdownStation key={toolId} toolId={toolId} />;
  if (isColorToolId(toolId)) return <ColorCssStation key={toolId} toolId={toolId} />;
  if (isImageToolId(toolId)) return <ImageStation key={toolId} toolId={toolId} />;
  if (isApiToolId(toolId)) return <ApiStation key={toolId} toolId={toolId} />;
  if (isWebToolId(toolId)) return <WebStation key={toolId} toolId={toolId} />;
  if (isSqlToolId(toolId)) return <SqlDatabaseStation key={toolId} toolId={toolId} />;
  if (isCronToolId(toolId)) return <CronStation key={toolId} toolId={toolId} />;
  if (isTextToolId(toolId)) return <TextWorkspace key={toolId} toolId={toolId} />;
  if (isRegexToolId(toolId)) return <RegexStation key={toolId} toolId={toolId} />;
  if (isSecurityToolId(toolId)) return <SecurityStation key={toolId} toolId={toolId} />;
  if (isEncodingToolId(toolId)) return <EncodingStation key={toolId} toolId={toolId} />;
  if (isJsonDataToolId(toolId)) return <JsonDataStation key={toolId} toolId={toolId} />;
  return isDateTimeToolId(toolId)
    ? <DateTimeStation key={toolId} toolId={toolId} />
    : <ToolWorkbench key={toolId} toolId={toolId as any} />;
}

export default function ToolWorkspace({ toolId }: { toolId: RegisteredToolId }) {
  return (
    <>
      <WebMcpBridge toolId={toolId} />
      <ToolEngineErrorBoundary toolSlug={toolId}>
        {renderStation(toolId)}
      </ToolEngineErrorBoundary>
    </>
  );
}
const ImageStation = dynamic(() => import("./ImageStation"), { loading: () => <p role="status">Loading Image controls…</p> });
const SpreadsheetStation = dynamic(() => import("./SpreadsheetStation"), { loading: () => <p role="status">Loading Spreadsheet controls…</p> });
const MarkdownStation = dynamic(() => import("./MarkdownStation"), { loading: () => <p role="status">Loading Markdown controls…</p> });
const ColorCssStation = dynamic(() => import("./ColorCssStation"), { loading: () => <p role="status">Loading Color &amp; CSS controls…</p> });
