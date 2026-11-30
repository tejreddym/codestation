"use client";

import SearchExamples from "./SearchExamples";
import LocalFileDiscovery from "./LocalFileDiscovery";
import { useMemo, useState, Fragment } from "react";
import type { ToolDefinition } from "@/config/tools";
import { useToolDiscovery } from "./useToolDiscovery";
import ToolCard from "./ToolCard";
import BannerAd from "./BannerAd";
import ui from "./ui/ui.module.css";

export type ToolCategoryFilter = { id: string; name: string; toolIds: readonly string[] };

type ToolCatalogProps = {
  name: string;
  heading?: string;
  searchName?: string;
  tools: readonly ToolDefinition[];
  description?: string;
  categoryFilters?: readonly ToolCategoryFilter[];
  categoryLabels?: Readonly<Record<string, string>>;
  emptyMessage?: string;
  searchOnly?: boolean;
};

export default function ToolCatalog({ name, heading, searchName, tools, description, categoryFilters, categoryLabels, emptyMessage, searchOnly = false }: ToolCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const scoped = useMemo(() => {
    const categoryIds = categoryFilters?.find(filter => filter.id === category)?.toolIds;
    return categoryIds ? tools.filter(tool => categoryIds.includes(String(tool.id))) : tools;
  }, [category, categoryFilters, tools]);
  const discovery = useToolDiscovery(scoped, query, setQuery);
  const filtered = discovery.tools;
  const hasFilters = Boolean(query || category !== "all");
  const visibleName = searchName ?? name;
  const searchId = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-tool-search`;

  function resetFilters() {
    setQuery("");
    setCategory("all");
  }

  return <section className="section" aria-labelledby={`${searchId}-heading`}>
    <div className="section-head"><div>
      <h2 id={`${searchId}-heading`}>{heading ?? `${name} tools`}</h2>
      {description && <p className="muted">{description}</p>}
    </div></div>
    <div className="catalog-toolbar">
      <label className="search" htmlFor={searchId}><span aria-hidden="true">⌕</span><span>Search</span><input id={searchId} aria-label={`Search ${visibleName} tools`} placeholder="Search tools or paste content" value={query} autoComplete="off" spellCheck={false} onChange={event => setQuery(event.target.value)} onPaste={discovery.onPaste} onKeyDown={discovery.onKeyDown} /></label>
      <button type="button" className={ui.button} onClick={() => setQuery("")} disabled={!query}>Clear search</button>
      {categoryFilters && <label className="station-category-filter" htmlFor={`${searchId}-category`}>Category<select id={`${searchId}-category`} aria-label="Category" value={category} onChange={event => setCategory(event.target.value)}><option value="all">All categories</option>{categoryFilters.map(filter => <option value={filter.id} key={filter.id}>{filter.name}</option>)}</select></label>}
      {categoryFilters && <button type="button" className={ui.button} onClick={resetFilters} disabled={!hasFilters}>Reset filters</button>}
    </div>
    <SearchExamples onSelect={setQuery} inputId={searchId} />
    <LocalFileDiscovery slugs={scoped.map(tool => tool.slug)} />
    {discovery.message && <p className="muted">{discovery.message}</p>}
    {(!searchOnly || query.trim()) && <>
    <p className="muted" role="status" aria-live="off">{filtered.length} of {tools.length} tools</p>
    {filtered.length ? <div className="tool-grid">{filtered.map((tool, i) => {
      const showAd = i > 0 && i % 6 === 0;
      return (
        <Fragment key={tool.id}>
          {showAd && <div style={{ display: 'flex', justifyContent: 'center', gridColumn: '1 / -1', margin: '20px 0' }}><BannerAd size="leaderboard" /></div>}
          <ToolCard tool={tool} category={categoryLabels?.[String(tool.id)]} suggested={discovery.isSuggested(tool.slug)} onSelect={discovery.onSelect(tool.slug)} />
        </Fragment>
      );
    })}</div> : <div className="empty-state"><p className="muted">{emptyMessage ?? `No ${name} tools match that search.`}</p>{hasFilters && <button type="button" className={ui.button} onClick={resetFilters}>Reset filters</button>}</div>}
    </>}
  </section>;
}
