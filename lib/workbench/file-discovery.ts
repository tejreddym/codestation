import { rasterHeader } from "@/lib/tools/image/headers";
import { analyzeHar, HAR_MAX_BYTES } from "@/lib/tools/har/engine";
export const FILE_MAX_BYTES = 16 * 1024 * 1024;
export type FileDiscovery = { kind: string; detail: string; slugs: string[]; file?: File; text?: string };

/** Preflight allocations before any archive library reads local bytes. ZIP64/encryption are excluded. */
export function inspectZipBounds(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 65557); index--) {
    if (view.getUint32(index, true) === 0x06054b50 && index + 22 + view.getUint16(index + 20, true) === bytes.length) { end = index; break; }
  }
  if (end < 0) throw new Error("Incomplete or unsupported ZIP directory.");
  const count = view.getUint16(end + 10, true), size = view.getUint32(end + 12, true), start = view.getUint32(end + 16, true);
  if (view.getUint16(end + 4, true) || view.getUint16(end + 6, true) || view.getUint16(end + 8, true) !== count || count > 1000 || count === 65535 || start + size !== end) throw new Error("Only single-disk ZIP archives with up to 1,000 entries are supported.");
  let position = start, expanded = 0;
  const names: string[] = [];
  for (let index = 0; index < count; index++) {
    if (position + 46 > end || view.getUint32(position, true) !== 0x02014b50) throw new Error("Invalid ZIP entry directory.");
    const flags = view.getUint16(position + 8, true), method = view.getUint16(position + 10, true);
    const packed = view.getUint32(position + 20, true), unpacked = view.getUint32(position + 24, true);
    const nameLength = view.getUint16(position + 28, true), extra = view.getUint16(position + 30, true), comment = view.getUint16(position + 32, true), local = view.getUint32(position + 42, true);
    const next = position + 46 + nameLength + extra + comment;
    if (next > end || flags & 1 || ![0, 8].includes(method) || packed === 0xffffffff || unpacked === 0xffffffff || local + 30 > start || view.getUint32(local, true) !== 0x04034b50) throw new Error("Encrypted, ZIP64, truncated or unsupported ZIP entries cannot be opened here.");
    const localSize = 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (local + localSize + packed > start || view.getUint16(local + 6, true) !== flags || view.getUint16(local + 8, true) !== method) throw new Error("ZIP entry data does not match its directory.");
    expanded += unpacked;
    if (expanded > 64 * 1024 * 1024 || unpacked > Math.max(1, packed) * 200) throw new Error("Archive expansion exceeds the local 64 MiB / 200:1 safety bound.");
    const name = new TextDecoder().decode(bytes.subarray(position + 46, position + 46 + nameLength));
    if (!name || /(^[\\/]|^[a-z]:|(^|[\\/])\.\.([\\/]|$)|\u0000)/i.test(name) || names.includes(name)) throw new Error("ZIP entry names must be unique relative paths.");
    names.push(name); position = next;
  }
  if (position !== end) throw new Error("Unexpected ZIP directory data.");
  return names;
}

/** Content recognition uses signatures/parsers, never the extension alone. Nothing is uploaded or executed. */
export async function discoverFile(file: File, signal?: AbortSignal): Promise<FileDiscovery> {
  if (!file.size || file.size > FILE_MAX_BYTES) throw new Error("Choose a nonempty local file up to 16 MiB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const active = () => { if (signal?.aborted) throw new Error("File detection cancelled."); };
  active();
  if (bytes.length !== file.size) throw new Error("Could not read the complete local file.");
  const prefix = new TextDecoder().decode(bytes.subarray(0, 16));
  if (prefix.startsWith("%PDF-")) {
    const { PDFDocument } = await import("pdf-lib"); active();
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false }); active();
    if (pdf.isEncrypted || !pdf.getPageCount() || pdf.getPageCount() > 2000) throw new Error("Choose an unencrypted PDF with 1–2,000 pages.");
    return { kind: "PDF document", detail: `${pdf.getPageCount()} pages; opened locally.`, file: new File([bytes], "local-document.pdf", { type: "application/pdf" }), slugs: ["pdf-split", "pdf-rotate", "pdf-watermark"] };
  }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4) {
    const names = inspectZipBounds(bytes); active();
    if (names.includes("xl/workbook.xml") && names.includes("[Content_Types].xml")) {
      const workbook = new File([bytes], "local-workbook.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const { inspectSpreadsheet } = await import("@/lib/tools/spreadsheet/client");
      const info = await inspectSpreadsheet(workbook, signal); active();
      return { kind: "XLSX workbook", detail: `${info.sheets.length} readable sheets.`, file: workbook, slugs: ["spreadsheet-viewer", "excel-to-csv", "excel-to-json"] };
    }
    return { kind: "ZIP archive", detail: `${names.length} entries; directory and expansion bounds checked. Contents are inspected when opened.`, file: new File([bytes], "local-archive.zip", { type: "application/zip" }), slugs: ["zip-extractor"] };
  }
  let header;
  try { header = rasterHeader(bytes); } catch { /* Other formats may be text. */ }
  if (header) {
    const extension = header.mime.split("/")[1];
    const raster = new File([bytes], `local-image.${extension}`, { type: header.mime });
    const { inspectImage } = await import("@/lib/tools/image/engine");
    const image = await inspectImage(raster); active();
    return { kind: `${extension.toUpperCase()} image`, detail: `${image.width} × ${image.height} pixels; decoded locally.`, file: raster, slugs: ["image-dimension-inspector", "image-resizer", "image-compressor"] };
  }
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { throw new Error("This file is not a supported image, PDF, XLSX, ZIP or UTF-8 text file."); }
  if (text.includes("\0")) throw new Error("Binary content cannot be treated as a text file.");
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { /* Ambiguous text is deliberately not guessed as CSV/YAML. */ }
  if (parsed && typeof parsed === "object" && "log" in parsed && parsed.log && typeof parsed.log === "object" && "entries" in parsed.log) {
    if (bytes.length > HAR_MAX_BYTES) throw new Error("HAR input must be no larger than 10 MiB.");
    const report = analyzeHar(text); active();
    return { kind: "HAR 1.2 capture", detail: `${report.requestCount} requests; contents remain local.`, file: new File([bytes], "local-capture.har", { type: "application/json" }), slugs: ["har-analyzer"] };
  }
  if (text.length > 1_000_000) throw new Error("Text file handoff supports up to 1,000,000 characters.");
  if (parsed !== undefined) return { kind: "JSON text", detail: "Valid JSON syntax. Choose a tool to load it without running.", text, slugs: ["json-formatter", "json-validator", "json-to-yaml"] };
  return { kind: "UTF-8 text", detail: "Text is readable; ambiguous CSV, YAML, XML and Markdown are left for you to choose in their stations.", text, slugs: ["text-counter", "case-converter", "ai-token-counter"] };
}
