import Link from "next/link";
import { converterCategories, converterEntries } from "@/config/converter-tools";
import { getStation } from "@/config/stations";
import { tools as registryTools, type ToolDefinition } from "@/config/tools";
import StationMark from "./StationMark";
import StationGlyph from "./StationGlyph";
import ToolCatalog, { type ToolCategoryFilter } from "./ToolCatalog";
import BannerAd from "./BannerAd";

const defaultNotices: Record<string, string> = {
  "json-data": "Data is parsed, transformed and reviewed locally. Redaction packs exclude original files and alias maps; review unselected data. Inputs are not uploaded or persisted.",
  encoding: "Encoding and decoding run locally in the browser. JWT decoding is structural only and never verifies signatures.",
  security: "Cryptographic operations use browser-local APIs. Secrets and generated values remain in this page and are not persisted.",
  regex: "Regular expressions run locally with bounded processing. No pattern or text is sent to a server.",
  "date-time": "Date and time calculations use the browser runtime and explicit IANA zones. Inputs remain local to this page.",
  text: "Text processing stays in this browser. Inputs are not uploaded, logged, or stored.",
  cron: "Schedules are parsed and calculated locally. No jobs, commands, timers, or schedules are executed.",
  "sql-database": "SQL is parsed and generated locally. No database connections, query execution, or credential testing is performed.",
  web: "URLs and metadata are treated as local data. No entered URL is fetched or crawled.",
  api: "Builders, converters and HAR analysis run locally. HAR requests are never replayed. Only the explicit request tester sends a browser request, with no backend proxy.",
  image: "Files stay in this browser. Outputs are bounded and validated locally; unsupported codecs are not exposed.",
  spreadsheet: "Workbook processing stays local. Macros never execute and formulas are not recalculated.",
  markdown: "Markdown is processed locally. Generated HTML is sanitized inert text; remote image URLs in previews may be requested by the browser.",
  "color-css": "Color calculations and CSS generation run locally using bounded, validated values.",
  converters: "Cards reuse canonical registered tool identities and show only format mappings present in the capability registry.",
  pdf: "PDF processing runs entirely within your browser memory. Documents are never uploaded, logged, or sent to a server. The signature pad exports a PNG image; it does not open, sign, or modify a PDF.",
  "qr-barcode": "Barcodes and QR codes are generated and rendered locally in your browser with zero server requests.",
  audio: "Audio decoding, trimming, compression, merging, playback and WAV rendering run 100% locally in your browser with zero file uploads. WebM/Opus conversion is recorded in real time only when the browser supports it; MP3 encoding is not available.",
  "code-generation": "Code generation, AST transformations, and schema inference execute entirely in your browser with zero server uploads.",
  "network-devops": "Network subnetting, certificate parsing, and cloud config generation run locally with zero server requests.",
  "frontend-css": "CSS Grid, Flexbox, keyframe animations, and visual styling tools render entirely in your browser with zero server uploads.",
  "developer-math": "Developer math, bitwise operations, IEEE-754 conversions, and matrix computations run locally on your device.",
  compression: "Compression, decompression, and archive inspection execute entirely within your browser memory. Files are never uploaded, logged, or sent to a server.",
  "crypto-pki": "Cryptographic key generation, AES-GCM operations, CSR inspection, and JWT signing run locally using Web Crypto API. Private keys and secrets never leave your device.",
  "ai-prompts": "AI prompt construction, token estimation, and vector calculations run entirely in your browser with zero server uploads or external LLM API calls.",
  "policy-generators": "Policy generation and legal document formatting run 100% locally in your browser memory. Your company details, contact information, and generated legal texts are never uploaded, logged, or stored.",
  git: "Git messages, commands, changelogs, attributes, and hook scripts are generated as inert text in your browser. No repository is read and no Git command is executed, uploaded, logged, or stored.",
  "finance-calculators": "EMI, prepayment, GST, and SIP calculations run entirely in your browser. Amounts, rates, and results are never uploaded, logged, or stored, and every projection is an estimate rather than financial or tax advice.",
  productivity: "Focus and break timers run only in this page. No timer state is saved, no notification permission is requested, and the page title is never changed.",
  video: "Video frames are decoded and captured locally in this browser. Videos are never uploaded, audio is not processed, and captured images are not persisted.",
};

function catalogData(stationId: string, stationToolList: readonly string[]) {
  if (stationId === "converters") {
    const tools = converterEntries.map(entry => entry.tool);
    const filters: ToolCategoryFilter[] = converterCategories.map(category => ({ id: category.id, name: category.name, toolIds: converterEntries.filter(entry => entry.category.id === category.id).map(entry => String(entry.tool.id)) }));
    return { tools, filters, labels: Object.fromEntries(converterEntries.map(entry => [String(entry.tool.id), entry.category.name])) };
  }
  return { tools: stationToolList.map(id => registryTools.find(tool => tool.id === id)).filter((tool): tool is ToolDefinition => Boolean(tool)), filters: undefined, labels: undefined };
}

import { JsonLd } from "./StructuredData";
import { siteConfig } from "@/config/site";

export default function StationLanding({ stationId, notice }: { stationId: string; notice?: string }) {
  const station = getStation(stationId);
  if (!station) return null;
  const catalog = catalogData(station.id, station.toolList);
  const related = station.relatedStations.map(getStation).filter((item): item is NonNullable<typeof item> => Boolean(item));
  return <main className="shell">
    <JsonLd schema={{
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${station.name} Station`,
      description: station.description,
      ...(siteConfig.origin ? { url: `${siteConfig.origin}${station.route}` } : {})
    } as any} />
    <section className="tool-page station-page">

    <nav className="crumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true"> / </span><Link href="/#categories">Stations</Link><span aria-hidden="true"> / </span><Link href={station.route} aria-current="page">{station.name}</Link></nav>
    <div className="station-intro">
      <div><div className="eyebrow station-eyebrow"><span className="bracket-label">THE STATIONS</span><span>{station.toolCount} tools</span></div>
      <div className="page-heading station-heading"><div><h1>{station.name}<span className="station-title-suffix"> Station</span></h1><p className="lead">{station.description}</p></div></div></div>
      <StationGlyph category={station.name} />
    </div>
    <div className="content"><p>{notice ?? defaultNotices[station.id]}</p></div>
    <ToolCatalog name={station.name} tools={catalog.tools} categoryFilters={catalog.filters} categoryLabels={catalog.labels} emptyMessage={station.id === "converters" ? "No converter tools match those filters." : undefined} />
    <div style={{ display: "flex", justifyContent: "center", margin: "40px 0 20px", width: "100%" }}>
      <BannerAd size="leaderboard" />
    </div>
    <section className="section related-section" aria-labelledby={`${station.id}-related`}><div className="section-head"><div><span className="section-kicker">KEEP EXPLORING</span><h2 id={`${station.id}-related`}>Related developer stations</h2></div></div><div className="category-grid">{related.map(item => <Link className="category station-card" href={item.route} key={item.id}><div className="station-card-header"><StationMark large label={item.name} /><strong>{item.name}</strong></div><p className="station-description">{item.description}</p><div className="station-card-footer"><span className="station-count">{item.toolCount} tools</span><span className="station-card-explore">Explore <span aria-hidden="true">→</span></span></div></Link>)}</div></section>
    <div style={{ display: "flex", justifyContent: "center", margin: "32px 0 16px", width: "100%" }}>
      <BannerAd size="leaderboard" />
    </div>
  </section></main>;
}
