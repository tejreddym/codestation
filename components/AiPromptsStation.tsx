"use client";

import { useToolHandoff } from "./WorkbenchProvider";
import TextResultActions from "./TextResultActions";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  aiPromptsToolIds,
  type AiPromptsToolId,
  getAiPromptsDefinition,
} from "@/config/ai-prompts-tools";
import {
  countTokens,
  countTokensForModel,
  type TokenCountResult,
  repairJson,
  interpolatePrompt,
  computeVectorSimilarity,
  buildSystemPrompt,
  MODEL_PRESETS,
  GUARDRAIL_PRESETS,
  SYSTEM_PROMPT_PRESETS,
  type AiModelId,
  type SystemPromptConfig,
} from "@/lib/tools/ai-prompts/engine";
import { StatusLine } from "./ui/StatusLine";
import { useCopy } from "./ui/useCopy";
import { downloadBlob } from "./ui/useDownload";
import { cx } from "./ui/cx";
import ui from "./ui/ui.module.css";
import styles from "./AiPromptsStation.module.css";

interface AiPromptsStationProps {
  toolId?: AiPromptsToolId;
}

export default function AiPromptsStation({ toolId }: AiPromptsStationProps) {
  const [activeTool, setActiveTool] = useState<AiPromptsToolId>(toolId ?? "ai-token-counter");
  const { copy, message: copyMessage } = useCopy({
    success: "Copied to clipboard",
    failure: "Copy failed — select the text and copy it manually",
  });

  // ==========================================
  // STATE: Tool 1 - AI Token Counter
  // ==========================================
  const sampleTokenText = `You are a Senior TypeScript Architect at Code Station.
Please review the following Next.js 15 App Router component:

\`\`\`tsx
export default async function DashboardPage() {
  const data = await fetchUserData();
  return <UserMetrics data={data} />;
}
\`\`\`

Ensure it supports 100% in-browser WebMCP execution with zero telemetry.
What are the performance implications? Don't forget edge cases! 🚀`;

  const [tokenInput, setTokenInput] = useState(sampleTokenText);
  useToolHandoff(activeTool === "ai-token-counter" ? "ai-token-counter" : "", setTokenInput);
  const [selectedModel, setSelectedModel] = useState<AiModelId>("gpt-4o");
  const activeModelPreset = MODEL_PRESETS.find((p) => p.id === selectedModel) || MODEL_PRESETS[0];
  const [inputPrice, setInputPrice] = useState<number>(activeModelPreset.defaultInputPer1M);
  const [outputPrice, setOutputPrice] = useState<number>(activeModelPreset.defaultOutputPer1M);
  const [tokenViewMode, setTokenViewMode] = useState<"visual" | "table">("visual");

  const tokenWorker = useRef<Worker | null>(null);
  const tokenRequest = useRef(0);
  const [tokenAttempt, setTokenAttempt] = useState(0);
  const [tokenState, setTokenState] = useState<{ result: TokenCountResult; key: string }>({ result: countTokens(""), key: "" });
  const [tokenFailure, setTokenFailure] = useState<{ key: string; message: string } | null>(null);
  const tokenKey = JSON.stringify([tokenInput, selectedModel, inputPrice, outputPrice]);
  const tokenResults = tokenState.result;
  const tokenError = tokenFailure?.key === tokenKey ? tokenFailure.message : "";
  const tokenPending = tokenState.key !== tokenKey && !tokenError;
  useEffect(() => () => { tokenWorker.current?.terminate(); }, []);
  useEffect(() => {
    if (activeTool !== "ai-token-counter") return;
    const id = ++tokenRequest.current;
    let active = true;
    setTokenFailure(null);
    const resolve = (result: TokenCountResult) => { if (active && id === tokenRequest.current) setTokenState({ result, key: tokenKey }); };
    const reject = (message: string) => { if (active && id === tokenRequest.current) setTokenFailure({ key: tokenKey, message }); };
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      if (tokenInput.length > 100000) { reject("Token counting supports up to 100,000 characters. Split larger prompts into smaller parts."); return; }
      if (typeof Worker === "undefined") {
        void countTokensForModel(tokenInput, selectedModel, { inputPricePer1M: inputPrice, outputPricePer1M: outputPrice }).then(resolve, cause => reject(cause instanceof Error ? cause.message : "Tokenization failed."));
        return;
      }
      try {
      const worker = tokenWorker.current ?? new Worker(new URL("../workers/tokenizer.worker.ts", import.meta.url));
      tokenWorker.current = worker;
      deadline = setTimeout(() => { worker.terminate(); tokenWorker.current = null; reject("Local tokenization timed out. Retry with a smaller prompt."); }, 30000);
      worker.onmessage = event => { if (event.data.id !== id) return; clearTimeout(deadline); if (event.data.error) reject(event.data.error); else resolve(event.data.result); };
      worker.onerror = () => { clearTimeout(deadline); worker.terminate(); tokenWorker.current = null; reject("Could not load the local tokenizer. Retry or choose an estimated model."); };
      worker.postMessage({ id, text: tokenInput, model: selectedModel, inputPrice, outputPrice });
      } catch { clearTimeout(deadline); tokenWorker.current?.terminate(); tokenWorker.current = null; reject("Could not start the local tokenizer. Retry in a browser that permits workers."); }
    }, 150);
    return () => { clearTimeout(timer); clearTimeout(deadline); active = false; };
  }, [tokenKey, tokenInput, selectedModel, inputPrice, outputPrice, tokenAttempt, activeTool]);

  // ==========================================
  // STATE: Tool 2 - LLM JSON Repair
  // ==========================================
  const sampleBrokenJson1 = `\`\`\`json
// Server configuration payload
{
  name: 'code-station-agent',
  active: True,
  retryCount: 3,
  debug: None,
  tags: [
    'nextjs',
    'typescript',
    'in-browser',
  ],
}
\`\`\``;

  const sampleBrokenJson2 = `Here is the user record:
{
  id: 1042,
  user: {
    first_name: "Alice",
    last_name: "Smith",
    roles: ["admin", "developer"`;

  const [jsonInput, setJsonInput] = useState(sampleBrokenJson1);
  const [jsonIndent, setJsonIndent] = useState<number | "compact">(2);

  const jsonRepairResult = useMemo(() => {
    return repairJson(jsonInput, { indent: jsonIndent });
  }, [jsonInput, jsonIndent]);

  // ==========================================
  // STATE: Tool 3 - Prompt Interpolator
  // ==========================================
  const defaultSysTemplate = "You are a {{role}} at {{company}}. Tone: {{tone}}.";
  const defaultUserTemplate = "Write a {{type}} explaining {topic} to a {audience} in {word_count} words.";
  const defaultRecords: Record<string, string>[] = [
    {
      role: "Lead Systems Architect",
      company: "Code Station",
      tone: "Concise & Technical",
      type: "technical brief",
      topic: "Web Crypto AES-GCM",
      audience: "senior engineers",
      word_count: "150",
    },
    {
      role: "Developer Advocate",
      company: "Next.js Labs",
      tone: "Friendly & Engaging",
      type: "tutorial intro",
      topic: "React 19 Server Actions",
      audience: "frontend developers",
      word_count: "200",
    },
    {
      role: "Security Researcher",
      company: "Zero Trust Org",
      tone: "Strict & Analytical",
      type: "advisory",
      topic: "Client-side JWT validation",
      audience: "DevOps leads",
      word_count: "100",
    },
  ];

  const [promptSysTemplate, setPromptSysTemplate] = useState(defaultSysTemplate);
  const [promptUserTemplate, setPromptUserTemplate] = useState(defaultUserTemplate);
  const [records, setRecords] = useState<Record<string, string>[]>(defaultRecords);
  const [selectedRecordIndex, setSelectedRecordIndex] = useState(0);
  const [exportFormat, setExportFormat] = useState<"preview" | "openai" | "anthropic" | "markdown">("preview");

  const interpolationResults = useMemo(() => {
    return interpolatePrompt({
      template: promptUserTemplate,
      systemTemplate: promptSysTemplate,
      records,
    });
  }, [promptUserTemplate, promptSysTemplate, records]);

  // ==========================================
  // STATE: Tool 4 - Vector Similarity
  // ==========================================
  const [vecAInput, setVecAInput] = useState("[0.35, 0.72, -0.41, 0.88, 0.12, -0.65]");
  const [vecBInput, setVecBInput] = useState("[0.31, 0.69, -0.45, 0.82, 0.19, -0.58]");

  const vectorResult = useMemo(() => {
    try {
      const res = computeVectorSimilarity(vecAInput, vecBInput);
      return { data: res, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : String(err) };
    }
  }, [vecAInput, vecBInput]);

  // ==========================================
  // STATE: Tool 5 - System Prompt Builder
  // ==========================================
  const [systemConfig, setSystemConfig] = useState<SystemPromptConfig>(SYSTEM_PROMPT_PRESETS[0].config);

  const builtSystemPrompt = useMemo(() => {
    return buildSystemPrompt(systemConfig);
  }, [systemConfig]);

  return (
    <div className={styles.container} data-webmcp-station="ai-prompts">
      {/* Tool Selector */}
      <nav className={styles.toolTabs} aria-label="AI & Prompt Engineering Tools">
        {aiPromptsToolIds.map((id) => {
          const def = getAiPromptsDefinition(id);
          const isActive = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              className={`${styles.toolTab} ${isActive ? styles.activeTab : ""}`}
              onClick={() => setActiveTool(id)}
              aria-pressed={isActive}
            >
              {id === "ai-token-counter" && "🔢"}
              {id === "json-repair" && "🔧"}
              {id === "prompt-interpolator" && "📋"}
              {id === "vector-similarity" && "📐"}
              {id === "system-prompt-builder" && "✨"}
              <span>{def?.name.split("&")[0].trim() || id}</span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================ */}
      {/* 1. AI TOKEN COUNTER WORKSPACE                                     */}
      {/* ================================================================ */}
      {activeTool === "ai-token-counter" && (
        <section
          className={cx(ui.panel, styles.workspace)}
          data-webmcp-tool="ai-token-counter"
          data-webmcp-category="AI & Prompt Engineering"
          data-webmcp-slug="ai-token-counter"
        >
          <div className={cx(ui.panelHeader, styles.workspaceHeader)}>
            <div>
              <h2 className={ui.panelTitle}>AI Token Counter &amp; Visual Boundaries</h2>
              <span className={cx(ui.hint, styles.subtitle)}>
                Exact local BPE text tokens for o200k_base and cl100k_base. Other model families remain estimates. Costs use the prices you enter; message/tool/multimodal overhead is excluded.
              </span>
            </div>
            <div className={styles.controlsBar}>
              <button
                type="button"
                className={ui.button}
                onClick={() => setTokenInput(sampleTokenText)}
              >
                Sample Prompt
              </button>
              <button
                type="button"
                className={`${ui.button} ${ui.danger}`}
                onClick={() => setTokenInput("")}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Model & Pricing Configuration Row */}
          <div className={styles.formRow}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="token-model-select">
                Target Model Family
              </label>
              <select
                id="token-model-select"
                className={styles.select}
                value={selectedModel}
                onChange={(e) => {
                  const m = e.target.value as AiModelId;
                  setSelectedModel(m);
                  const p = MODEL_PRESETS.find((preset) => preset.id === m);
                  if (p) {
                    setInputPrice(p.defaultInputPer1M);
                    setOutputPrice(p.defaultOutputPer1M);
                  }
                }}
              >
                {MODEL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.family}){p.id !== "gpt-4o" && p.id !== "gpt-4" ? " — estimate" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="token-input-price">
                Input Price ($/1M tokens)
              </label>
              <input
                id="token-input-price"
                type="number"
                step="0.01"
                min="0"
                className={styles.input}
                value={inputPrice}
                onChange={(e) => setInputPrice(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="token-output-price">
                Output Price ($/1M tokens)
              </label>
              <input
                id="token-output-price"
                type="number"
                step="0.01"
                min="0"
                className={styles.input}
                value={outputPrice}
                onChange={(e) => setOutputPrice(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          {/* Prompt / Text Input */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="token-text-input">
              <span>Text / Prompt to Tokenize</span>
              <span>{tokenInput.length} characters</span>
            </label>
            <textarea
              id="token-text-input"
              className={styles.textarea}
              placeholder="Paste prompt, markdown, or code here to inspect tokens..."
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
            />
          </div>

          {tokenPending && <p role="status" className={ui.hint}>Loading local tokenizer / counting text…</p>}
          {tokenError && <div role="alert"><p>{tokenError}</p><button type="button" className={ui.button} onClick={() => { setTokenFailure(null); setTokenAttempt(value => value + 1); }}>Retry tokenization</button></div>}
          <div hidden={tokenPending || Boolean(tokenError)}>
          <p className={ui.hint}>{tokenResults.accuracy === "exact" ? `Exact text-token count · ${tokenResults.encoding}. UTF-8 pieces may be grouped into decoded segments.` : "Estimated tokens and approximate segment boundaries; not the model’s actual vocabulary."} Pricing presets are examples, not current provider quotes.</p>
          <TextResultActions sourceSlug="ai-token-counter" value={JSON.stringify(tokenResults, null, 2)} filename="token-report.json" mime="application/json" />
          {/* Metric Stats Cards */}
          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Total Tokens</span>
              <span className={styles.metricValue}>{tokenResults.tokenCount.toLocaleString()}</span>
              <span className={styles.metricSubtext}>~{tokenResults.charsPerToken} chars/token</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Characters</span>
              <span className={styles.metricValue}>{tokenResults.charCount.toLocaleString()}</span>
              <span className={styles.metricSubtext}>{tokenResults.wordCount} words</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Lines</span>
              <span className={styles.metricValue}>{tokenResults.lineCount}</span>
              <span className={styles.metricSubtext}>paragraphs &amp; code</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Est. Input Cost</span>
              <span className={styles.metricValue}>${tokenResults.estimatedInputCost.toFixed(5)}</span>
              <span className={styles.metricSubtext}>at ${inputPrice}/1M</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Est. Output Cost</span>
              <span className={styles.metricValue}>${tokenResults.estimatedOutputCost.toFixed(5)}</span>
              <span className={styles.metricSubtext}>at ${outputPrice}/1M</span>
            </div>
          </div>

          {/* Visual Token Boundaries Viewer */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
                Decoded Segments ({tokenResults.fragments.length} total; visual view shows up to 1,000)
              </span>
              <div className={styles.controlsBar}>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small} ${tokenViewMode === "visual" ? ui.primary : ""}`}
                  onClick={() => setTokenViewMode("visual")}
                >
                  Visual Tints
                </button>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small} ${tokenViewMode === "table" ? ui.primary : ""}`}
                  onClick={() => setTokenViewMode("table")}
                >
                  Segment Table
                </button>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small}`}
                  onClick={() => void copy(tokenInput)}
                >
                  Copy Text
                </button>
              </div>
            </div>

            {tokenViewMode === "visual" ? (
              <div className={styles.tokenViewerContainer} aria-label="Visual token fragments">
                {tokenResults.fragments.length === 0 ? (
                  <span style={{ color: "var(--muted)" }}>Enter text above to see decoded segments...</span>
                ) : (
                  tokenResults.fragments.slice(0, 1000).map((fragment) => {
                    const tintClass = styles[`tokenTint${fragment.index % 5}` as keyof typeof styles];
                    return (
                      <span
                        key={fragment.index}
                        className={`${styles.tokenFragment} ${tintClass}`}
                        title={`Decoded segment #${fragment.index + 1}: "${fragment.text}" (Chars ${fragment.charStart}..${fragment.charEnd})`}
                      >
                        {fragment.text}
                      </span>
                    );
                  })
                )}
              </div>
            ) : (
              <div className={styles.recordsTableWrapper} style={{ maxHeight: 300 }}>
                <table className={styles.recordsTable}>
                  <thead>
                    <tr>
                      <th style={{ width: 60 }}>#</th>
                      <th>Segment Text</th>
                      <th style={{ width: 80 }}>Length</th>
                      <th style={{ width: 100 }}>Offset</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tokenResults.fragments.slice(0, 200).map((f) => (
                      <tr key={f.index}>
                        <td>{f.index + 1}</td>
                        <td style={{ fontFamily: "monospace", whiteSpace: "pre-wrap" }}>{JSON.stringify(f.text)}</td>
                        <td>{f.text.length}</td>
                        <td>{f.charStart}..{f.charEnd}</td>
                      </tr>
                    ))}
                    {tokenResults.fragments.length > 200 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", color: "var(--muted)" }}>
                          Showing first 200 of {tokenResults.fragments.length} decoded segments.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* 2. LLM JSON REPAIR WORKSPACE                                      */}
      {/* ================================================================ */}
      {activeTool === "json-repair" && (
        <section
          className={cx(ui.panel, styles.workspace)}
          data-webmcp-tool="json-repair"
          data-webmcp-category="AI & Prompt Engineering"
          data-webmcp-slug="json-repair"
        >
          <div className={cx(ui.panelHeader, styles.workspaceHeader)}>
            <div>
              <h2 className={ui.panelTitle}>LLM JSON Repair &amp; Syntax Fixer</h2>
              <span className={cx(ui.hint, styles.subtitle)}>
                Automatically strips markdown fences, fixes Python literals, repairs comments, quotes keys, and balances truncated braces.
              </span>
            </div>
            <div className={styles.controlsBar}>
              <button
                type="button"
                className={ui.button}
                onClick={() => setJsonInput(sampleBrokenJson1)}
              >
                Sample: Fences &amp; Literals
              </button>
              <button
                type="button"
                className={ui.button}
                onClick={() => setJsonInput(sampleBrokenJson2)}
              >
                Sample: Truncated Cutoff
              </button>
              <button
                type="button"
                className={`${ui.button} ${ui.danger}`}
                onClick={() => setJsonInput("")}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Indentation Option */}
          <div className={styles.formRow}>
            <div className={styles.fieldGroup} style={{ maxWidth: 220 }}>
              <label className={styles.fieldLabel} htmlFor="json-indent-select">
                Output Indentation
              </label>
              <select
                id="json-indent-select"
                className={styles.select}
                value={String(jsonIndent)}
                onChange={(e) => {
                  const val = e.target.value;
                  setJsonIndent(val === "compact" ? "compact" : parseInt(val, 10));
                }}
              >
                <option value="2">2 spaces (Standard)</option>
                <option value="4">4 spaces</option>
                <option value="compact">Compact (Minified)</option>
              </select>
            </div>
          </div>

          {/* Status & Applied Repairs Summary */}
          {jsonRepairResult.success ? (
            <div className={styles.bannerSuccess}>
              <span>✓</span>
              <div>
                <strong>Valid RFC-8259 JSON Repaired Successfully</strong>
                <div className={styles.repairPills}>
                  {jsonRepairResult.repairsApplied.map((rep, idx) => (
                    <span key={idx} className={styles.repairPill}>
                      {rep}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.bannerError}>
              <span>⚠</span>
              <div>
                <strong>Could not completely parse JSON</strong>
                <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.78rem" }}>{jsonRepairResult.error}</p>
              </div>
            </div>
          )}

          {/* Side-by-Side Original vs Repaired View */}
          <div className={styles.sideBySide}>
            <div className={styles.diffColumn}>
              <div className={styles.diffColumnHeader}>
                <span>Original Malformed Input ({jsonInput.length} chars)</span>
              </div>
              <textarea
                className={styles.textarea}
                style={{ height: 320 }}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder="Paste malformed LLM JSON output here..."
              />
            </div>

            <div className={styles.diffColumn}>
              <div className={styles.diffColumnHeader}>
                <span>Repaired Clean Output ({jsonRepairResult.repaired.length} chars)</span>
                <div className={styles.controlsBar}>
                  <button
                    type="button"
                    className={`${ui.button} ${ui.small}`}
                    onClick={() => void copy(jsonRepairResult.repaired)}
                  >
                    Copy JSON
                  </button>
                  <button
                    type="button"
                    className={`${ui.button} ${ui.small}`}
                    onClick={() => downloadBlob(jsonRepairResult.repaired, "repaired.json", "application/json")}
                  >
                    Download
                  </button>
                </div>
              </div>
              <textarea
                className={styles.textarea}
                style={{ height: 320 }}
                readOnly
                value={jsonRepairResult.repaired}
              />
            </div>
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* 3. PROMPT INTERPOLATOR WORKSPACE                                  */}
      {/* ================================================================ */}
      {activeTool === "prompt-interpolator" && (
        <section
          className={cx(ui.panel, styles.workspace)}
          data-webmcp-tool="prompt-interpolator"
          data-webmcp-category="AI & Prompt Engineering"
          data-webmcp-slug="prompt-interpolator"
        >
          <div className={cx(ui.panelHeader, styles.workspaceHeader)}>
            <div>
              <h2 className={ui.panelTitle}>Prompt Template Interpolator &amp; Test Matrix</h2>
              <span className={cx(ui.hint, styles.subtitle)}>
                Interpolate Mustache <code>{"{{variable}}"}</code> and single-brace <code>{"{variable}"}</code> across test records. Formats OpenAI &amp; Anthropic API messages.
              </span>
            </div>
            <div className={styles.controlsBar}>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  setPromptSysTemplate(defaultSysTemplate);
                  setPromptUserTemplate(defaultUserTemplate);
                  setRecords(defaultRecords);
                }}
              >
                Reset Defaults
              </button>
            </div>
          </div>

          {/* Detected Variables Pills */}
          <div>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, marginRight: "0.5rem" }}>
              Detected Variables ({interpolationResults.variables.length}):
            </span>
            <div style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {interpolationResults.variables.map((v) => (
                <span key={v} className={styles.varBadge}>
                  {`{{${v}}}`}
                </span>
              ))}
            </div>
          </div>

          {/* Template Role Editors */}
          <div className={styles.sideBySide}>
            <div className={styles.diffColumn}>
              <label className={styles.fieldLabel} htmlFor="prompt-sys-input">
                System Message Template (Optional)
              </label>
              <textarea
                id="prompt-sys-input"
                className={styles.textarea}
                style={{ minHeight: 90 }}
                value={promptSysTemplate}
                onChange={(e) => setPromptSysTemplate(e.target.value)}
              />
            </div>

            <div className={styles.diffColumn}>
              <label className={styles.fieldLabel} htmlFor="prompt-user-input">
                User Message Template (Main)
              </label>
              <textarea
                id="prompt-user-input"
                className={styles.textarea}
                style={{ minHeight: 90 }}
                value={promptUserTemplate}
                onChange={(e) => setPromptUserTemplate(e.target.value)}
              />
            </div>
          </div>

          {/* Test Records Dataset Table */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
                Test Records Matrix ({records.length} records)
              </span>
              <button
                type="button"
                className={`${ui.button} ${ui.small} ${ui.primary}`}
                onClick={() => {
                  const newRec: Record<string, string> = {};
                  interpolationResults.variables.forEach((v) => {
                    newRec[v] = `test_${v}`;
                  });
                  setRecords([...records, newRec]);
                  setSelectedRecordIndex(records.length);
                }}
              >
                + Add Record
              </button>
            </div>

            <div className={styles.recordsTableWrapper}>
              <table className={styles.recordsTable}>
                <thead>
                  <tr>
                    <th style={{ width: 45 }}>#</th>
                    {interpolationResults.variables.map((v) => (
                      <th key={v}>{v}</th>
                    ))}
                    <th style={{ width: 70 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        background: rIdx === selectedRecordIndex ? "color-mix(in srgb, var(--accent) 10%, transparent)" : undefined,
                      }}
                    >
                      <td>
                        <button
                          type="button"
                          style={{
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            fontWeight: rIdx === selectedRecordIndex ? "800" : "500",
                          }}
                          onClick={() => setSelectedRecordIndex(rIdx)}
                        >
                          {rIdx + 1}
                        </button>
                      </td>
                      {interpolationResults.variables.map((v) => (
                        <td key={v}>
                          <input
                            type="text"
                            value={rec[v] || ""}
                            onChange={(e) => {
                              const updated = [...records];
                              updated[rIdx] = { ...updated[rIdx], [v]: e.target.value };
                              setRecords(updated);
                            }}
                          />
                        </td>
                      ))}
                      <td>
                        {records.length > 1 && (
                          <button
                            type="button"
                            className={`${ui.button} ${ui.small} ${ui.danger}`}
                            onClick={() => {
                              const filtered = records.filter((_, i) => i !== rIdx);
                              setRecords(filtered);
                              if (selectedRecordIndex >= filtered.length) {
                                setSelectedRecordIndex(Math.max(0, filtered.length - 1));
                              }
                            }}
                          >
                            Del
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interpolated Preview & API Export Section */}
          <div style={{ marginTop: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>Export &amp; Preview:</span>
                <select
                  className={styles.select}
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as any)}
                >
                  <option value="preview">Live Bubble Preview</option>
                  <option value="openai">OpenAI Chat API JSON</option>
                  <option value="anthropic">Anthropic Messages API JSON</option>
                  <option value="markdown">Markdown Transcript</option>
                </select>
              </div>

              {exportFormat === "preview" && (
                <div className={styles.controlsBar}>
                  <button
                    type="button"
                    className={`${ui.button} ${ui.small}`}
                    disabled={selectedRecordIndex <= 0}
                    onClick={() => setSelectedRecordIndex((i) => Math.max(0, i - 1))}
                  >
                    ← Prev
                  </button>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                    Record {selectedRecordIndex + 1} of {records.length}
                  </span>
                  <button
                    type="button"
                    className={`${ui.button} ${ui.small}`}
                    disabled={selectedRecordIndex >= records.length - 1}
                    onClick={() => setSelectedRecordIndex((i) => Math.min(records.length - 1, i + 1))}
                  >
                    Next →
                  </button>
                </div>
              )}

              <div className={styles.controlsBar}>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small}`}
                  onClick={() => {
                    const text =
                      exportFormat === "openai"
                        ? interpolationResults.openAiExport
                        : exportFormat === "anthropic"
                        ? interpolationResults.anthropicExport
                        : exportFormat === "markdown"
                        ? interpolationResults.markdownExport
                        : JSON.stringify(interpolationResults.results[selectedRecordIndex]?.messages, null, 2);
                    void copy(text);
                  }}
                >
                  Copy Output
                </button>
              </div>
            </div>

            {exportFormat === "preview" ? (
              <div className={styles.previewBox}>
                {interpolationResults.results[selectedRecordIndex]?.messages.map((msg, i) => (
                  <div key={i} style={{ marginBottom: "0.5rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--muted)" }}>
                      {msg.role}
                    </div>
                    <div
                      style={{
                        padding: "0.6rem 0.85rem",
                        borderRadius: "6px",
                        background: msg.role === "system" ? "var(--canvas)" : "var(--surface)",
                        border: "1px solid var(--line)",
                        fontSize: "0.85rem",
                        lineHeight: 1.5,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                className={styles.textarea}
                style={{ height: 260 }}
                readOnly
                value={
                  exportFormat === "openai"
                    ? interpolationResults.openAiExport
                    : exportFormat === "anthropic"
                    ? interpolationResults.anthropicExport
                    : interpolationResults.markdownExport
                }
              />
            )}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* 4. VECTOR SIMILARITY & DISTANCE WORKSPACE                         */}
      {/* ================================================================ */}
      {activeTool === "vector-similarity" && (
        <section
          className={cx(ui.panel, styles.workspace)}
          data-webmcp-tool="vector-similarity"
          data-webmcp-category="AI & Prompt Engineering"
          data-webmcp-slug="vector-similarity"
        >
          <div className={cx(ui.panelHeader, styles.workspaceHeader)}>
            <div>
              <h2 className={ui.panelTitle}>Vector Similarity &amp; Geometry Calculator</h2>
              <span className={cx(ui.hint, styles.subtitle)}>
                Compare embedding vectors using Cosine similarity, Euclidean distance (L2), Dot product, Manhattan distance (L1), angles, and dimensional breakdown.
              </span>
            </div>
            <div className={styles.controlsBar}>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  setVecAInput("[0.92, 0.45, -0.15, 0.77, 0.33]");
                  setVecBInput("[0.88, 0.42, -0.12, 0.81, 0.30]");
                }}
              >
                High Match (~99%)
              </button>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  setVecAInput("[1, 0, 0, 0]");
                  setVecBInput("[0, 1, 0, 0]");
                }}
              >
                Orthogonal (90°)
              </button>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  setVecAInput("[0.5, 0.5, 0.5]");
                  setVecBInput("[-0.5, -0.5, -0.5]");
                }}
              >
                Opposite (180°)
              </button>
            </div>
          </div>

          {/* Vector Inputs Row */}
          <div className={styles.sideBySide}>
            <div className={styles.diffColumn}>
              <label className={styles.fieldLabel} htmlFor="vec-a-input">
                Vector A (JSON array, comma or space-separated)
              </label>
              <textarea
                id="vec-a-input"
                className={styles.textarea}
                style={{ height: 100 }}
                value={vecAInput}
                onChange={(e) => setVecAInput(e.target.value)}
              />
            </div>

            <div className={styles.diffColumn}>
              <label className={styles.fieldLabel} htmlFor="vec-b-input">
                Vector B (JSON array, comma or space-separated)
              </label>
              <textarea
                id="vec-b-input"
                className={styles.textarea}
                style={{ height: 100 }}
                value={vecBInput}
                onChange={(e) => setVecBInput(e.target.value)}
              />
            </div>
          </div>

          {/* Error Banner */}
          {vectorResult.error && (
            <div className={styles.bannerError}>
              <span>⚠</span>
              <span>{vectorResult.error}</span>
            </div>
          )}

          {/* Results Overview */}
          {vectorResult.data && (
            <>
              {/* Main Metric Highlight */}
              <div style={{ background: "var(--surface-alt)", padding: "1rem", borderRadius: "8px", border: "1px solid var(--line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontSize: "0.8rem", color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>
                      Cosine Similarity
                    </span>
                    <div style={{ fontSize: "2rem", fontWeight: 900, color: "var(--ink)", fontFamily: "monospace" }}>
                      {vectorResult.data.cosineSimilarity.toFixed(4)}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--green)" }}>
                      {vectorResult.data.similarityPercentage}% Match
                    </span>
                    <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                      Angle: {vectorResult.data.angleDegrees}° ({vectorResult.data.angleRadians.toFixed(3)} rad)
                    </div>
                  </div>
                </div>

                <div className={styles.similarityBarContainer}>
                  <div
                    className={styles.similarityBarFill}
                    style={{ width: `${Math.max(0, Math.min(100, vectorResult.data.similarityPercentage))}%` }}
                  />
                </div>
              </div>

              {/* Geometric Metrics Grid */}
              <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Dimensions</span>
                  <span className={styles.metricValue}>{vectorResult.data.dimensions}</span>
                  <span className={styles.metricSubtext}>Vector Length</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Euclidean (L2)</span>
                  <span className={styles.metricValue}>{vectorResult.data.euclideanDistance.toFixed(4)}</span>
                  <span className={styles.metricSubtext}>Straight-line distance</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Dot Product</span>
                  <span className={styles.metricValue}>{vectorResult.data.dotProduct.toFixed(4)}</span>
                  <span className={styles.metricSubtext}>A · B</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Manhattan (L1)</span>
                  <span className={styles.metricValue}>{vectorResult.data.manhattanDistance.toFixed(4)}</span>
                  <span className={styles.metricSubtext}>Sum of abs deltas</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Chebyshev</span>
                  <span className={styles.metricValue}>{vectorResult.data.chebyshevDistance.toFixed(4)}</span>
                  <span className={styles.metricSubtext}>Max single delta</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Norms (||A||, ||B||)</span>
                  <span className={styles.metricValue} style={{ fontSize: "1rem" }}>
                    {vectorResult.data.normA.toFixed(2)}, {vectorResult.data.normB.toFixed(2)}
                  </span>
                  <span className={styles.metricSubtext}>Magnitudes</span>
                </div>
              </div>

              {/* Dimensional Contribution Breakdown */}
              <div>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.5rem", display: "block" }}>
                  Component Contribution Breakdown (Top Dimensions)
                </span>
                <div className={styles.recordsTableWrapper}>
                  <table className={styles.dimTable}>
                    <thead>
                      <tr>
                        <th>Dim #</th>
                        <th>A[i]</th>
                        <th>B[i]</th>
                        <th>Product (A[i] × B[i])</th>
                        <th>Delta |A[i] - B[i]|</th>
                        <th>Impact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vectorResult.data.dimensionBreakdown.slice(0, 10).map((d) => (
                        <tr key={d.index} className={d.product > 0 ? styles.positiveRow : d.product < 0 ? styles.negativeRow : undefined}>
                          <td>Dim {d.index}</td>
                          <td>{d.valA.toFixed(4)}</td>
                          <td>{d.valB.toFixed(4)}</td>
                          <td>{d.product > 0 ? `+${d.product.toFixed(4)}` : d.product.toFixed(4)}</td>
                          <td>{d.delta.toFixed(4)}</td>
                          <td>{d.product > 0 ? "Positive (aligned)" : d.product < 0 ? "Negative (divergent)" : "Neutral"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* ================================================================ */}
      {/* 5. SYSTEM PROMPT BUILDER WORKSPACE                                */}
      {/* ================================================================ */}
      {activeTool === "system-prompt-builder" && (
        <section
          className={cx(ui.panel, styles.workspace)}
          data-webmcp-tool="system-prompt-builder"
          data-webmcp-category="AI & Prompt Engineering"
          data-webmcp-slug="system-prompt-builder"
        >
          <div className={cx(ui.panelHeader, styles.workspaceHeader)}>
            <div>
              <h2 className={ui.panelTitle}>System Prompt Pattern Builder &amp; Optimizer</h2>
              <span className={cx(ui.hint, styles.subtitle)}>
                Construct modular system prompts with Anthropic XML tags, negative guardrails, chain-of-thought scratchpad, and few-shot examples.
              </span>
            </div>
            <div className={styles.controlsBar}>
              <select
                className={styles.select}
                onChange={(e) => {
                  const preset = SYSTEM_PROMPT_PRESETS.find((p) => p.name === e.target.value);
                  if (preset) setSystemConfig(preset.config);
                }}
              >
                <option value="">Load Preset Template...</option>
                {SYSTEM_PROMPT_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Configuration Form */}
          <div className={styles.formRow}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="builder-role-name">
                Agent Role / Title
              </label>
              <input
                id="builder-role-name"
                type="text"
                className={styles.input}
                value={systemConfig.roleName}
                onChange={(e) => setSystemConfig({ ...systemConfig, roleName: e.target.value })}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="builder-role-tone">
                Tone &amp; Style
              </label>
              <select
                id="builder-role-tone"
                className={styles.select}
                value={systemConfig.roleTone}
                onChange={(e) => setSystemConfig({ ...systemConfig, roleTone: e.target.value })}
              >
                <option value="Senior Technical & Direct">Senior Technical &amp; Direct</option>
                <option value="Concise & Minimal">Concise &amp; Minimal</option>
                <option value="Socratic & Inquisitive">Socratic &amp; Inquisitive</option>
                <option value="Strict & Analytical">Strict &amp; Analytical</option>
                <option value="Warm & Encouraging">Warm &amp; Encouraging</option>
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="builder-output-format">
                Output Format Specification
              </label>
              <select
                id="builder-output-format"
                className={styles.select}
                value={systemConfig.outputFormat}
                onChange={(e) => setSystemConfig({ ...systemConfig, outputFormat: e.target.value as any })}
              >
                <option value="json">JSON Object (RFC-8259)</option>
                <option value="markdown">Markdown Document</option>
                <option value="code">Code Only (No Explanations)</option>
                <option value="plain">Plain Text</option>
                <option value="custom">Custom Format / Schema</option>
              </select>
            </div>
          </div>

          {/* Background & Core Mission */}
          <div className={styles.formRow}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="builder-role-bg">
                Persona Background &amp; Expertise
              </label>
              <input
                id="builder-role-bg"
                type="text"
                className={styles.input}
                value={systemConfig.background || ""}
                onChange={(e) => setSystemConfig({ ...systemConfig, background: e.target.value })}
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="builder-core-task">
              Core Mission &amp; Instructions
            </label>
            <textarea
              id="builder-core-task"
              className={styles.textarea}
              style={{ minHeight: 90 }}
              value={systemConfig.coreTask}
              onChange={(e) => setSystemConfig({ ...systemConfig, coreTask: e.target.value })}
            />
          </div>

          {/* Pattern Toggles: XML Tag Wrapping & Chain of Thought */}
          <div className={styles.formRow}>
            <label className={styles.checkboxLabel} style={{ fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={systemConfig.xmlWrapping}
                onChange={(e) => setSystemConfig({ ...systemConfig, xmlWrapping: e.target.checked })}
              />
              <span>Wrap sections in Claude/Anthropic XML Tags (e.g. &lt;role&gt;, &lt;instructions&gt;)</span>
            </label>

            <label className={styles.checkboxLabel} style={{ fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={systemConfig.chainOfThought}
                onChange={(e) => setSystemConfig({ ...systemConfig, chainOfThought: e.target.checked })}
              />
              <span>Require step-by-step reasoning in &lt;thinking&gt; scratchpad</span>
            </label>
          </div>

          {/* Guardrails Checklist */}
          <div>
            <label className={styles.fieldLabel} style={{ marginBottom: "0.5rem" }}>
              Negative Constraints &amp; Guardrails Checklist
            </label>
            <div className={styles.checkboxGrid}>
              {GUARDRAIL_PRESETS.map((guardrail) => {
                const checked = systemConfig.guardrails.includes(guardrail);
                return (
                  <label key={guardrail} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const updated = e.target.checked
                          ? [...systemConfig.guardrails, guardrail]
                          : systemConfig.guardrails.filter((g) => g !== guardrail);
                        setSystemConfig({ ...systemConfig, guardrails: updated });
                      }}
                    />
                    <span>{guardrail}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Live Assembled Prompt Preview */}
          <div style={{ marginTop: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontSize: "0.9rem", fontWeight: 700 }}>Assembled System Prompt</span>
                <span className={styles.stationBadge}>~{builtSystemPrompt.tokenCount} tokens</span>
                <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  {builtSystemPrompt.charCount} chars · {builtSystemPrompt.wordCount} words
                </span>
              </div>
              <div className={styles.controlsBar}>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small} ${ui.primary}`}
                  onClick={() => void copy(builtSystemPrompt.assembledPrompt)}
                >
                  Copy System Prompt
                </button>
                <button
                  type="button"
                  className={`${ui.button} ${ui.small}`}
                  onClick={() => downloadBlob(builtSystemPrompt.assembledPrompt, "system-prompt.txt")}
                >
                  Download .txt
                </button>
              </div>
            </div>

            <textarea
              className={styles.textarea}
              style={{ minHeight: 280 }}
              readOnly
              value={builtSystemPrompt.assembledPrompt}
            />
          </div>
        </section>
      )}

      <StatusLine>{copyMessage}</StatusLine>
    </div>
  );
}
