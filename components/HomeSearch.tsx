"use client";

import SearchExamples from "./SearchExamples";
import LocalFileDiscovery from "./LocalFileDiscovery";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { type ToolSearchMetadata } from "@/lib/tool-search";
import { useToolDiscovery } from "./useToolDiscovery";
import StationMark from "@/components/StationMark";
import { StationAssembly } from "@/components/HomeGraphics";
import styles from "@/app/Home.module.css";

export type ToolCardMetadata = ToolSearchMetadata & {
  slug: string;
  category: string;
  featured?: boolean;
};

interface HomeSearchProps {
  tools: readonly ToolCardMetadata[];
  children?: React.ReactNode;
}

export default function HomeSearch({ tools, children }: HomeSearchProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const discovery = useToolDiscovery(tools, query, value => { setQuery(value); setActiveIndex(-1); });

  const quickAccess = useMemo(
    () => tools.filter(tool => tool.featured).slice(0, 6),
    [tools]
  );

  const searchActive = Boolean(query.trim());
  const searchResults = searchActive ? discovery.tools : [];

  const resultsId = "home-search-results";
  const optionId = (index: number) => `home-search-option-${index}`;
  const selectedIndex = activeIndex >= 0 && activeIndex < searchResults.length ? activeIndex : -1;

  useEffect(() => {
    if (selectedIndex < 0) return;
    const option = document.getElementById(`home-search-option-${selectedIndex}`);
    option?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex]);

  const clearSearch = useCallback(() => {
    setQuery("");
    setActiveIndex(-1);
    searchInputRef.current?.focus();
  }, []);

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!searchActive) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex(current => searchResults.length ? (current + 1) % searchResults.length : -1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(current => searchResults.length ? (current <= 0 ? searchResults.length - 1 : current - 1) : -1);
    } else if (event.key === "Enter") {
      const target = searchResults[selectedIndex] ?? searchResults[0];
      if (target) {
        event.preventDefault();
        discovery.openTool(target.slug);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      clearSearch();
    }
  }

  return (
    <>
      <section className={styles.hero} data-searching={Boolean(query.trim())} aria-labelledby="home-title">
        <div className={styles.eyebrow}><span aria-hidden="true">[</span> 370+ PRIVATE TOOLS · WEBMCP BROWSER AI PROTOCOL · 30 STATIONS <span aria-hidden="true">]</span></div>
        <h1 id="home-title">Less friction.<br /><span>More building.</span></h1>
        <p className={styles.intro}>
          Code Station is a free browser-based toolbox for developers, designers, and technical teams: 384 focused utilities across 30 stations for formatting, converting, generating, and inspecting data. Native <strong>WebMCP (<code>document.modelContext</code>)</strong> lets AI agents run supported tools in the page, and everything stays client-side with zero server uploads.
        </p>
        <label className={styles.search} htmlFor="global-tool-search">
          <Search size={21} aria-hidden="true" />
          <span className="sr-only">Search all tools</span>
          <input
            id="global-tool-search"
            ref={searchInputRef}
            value={query}
            onChange={event => { setQuery(event.target.value); setActiveIndex(-1); }}
            onKeyDown={handleSearchKeyDown}
            onPaste={discovery.onPaste}
            placeholder="Search tools or paste content…"
            aria-label="Search all tools"
            spellCheck={false}
            role="combobox"
            aria-expanded={searchActive}
            aria-controls={searchActive ? resultsId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={searchActive && selectedIndex >= 0 ? optionId(selectedIndex) : undefined}
            autoComplete="off"
          />
        </label>
        {searchActive ? (
          <div className={styles.searchResults} id={resultsId} role="listbox" aria-label="Matching tools">
            <div className={styles.searchResultsHeader}>
              <p className={styles.searchHint} role="status" aria-live="polite">
                {searchResults.length} matching {searchResults.length === 1 ? "tool" : "tools"}
              </p>
              <button type="button" className={styles.searchClear} onClick={clearSearch}>Clear search</button>
            </div>
            {searchResults.length ? (
              <div className={styles.searchResultsList}>
                {searchResults.map((tool, index) => (
                  <Link
                    key={tool.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={selectedIndex === index}
                    tabIndex={-1}
                    className={styles.searchResult}
                    href={`/tools/${tool.slug}`}
                    prefetch={false}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={discovery.onSelect(tool.slug)}
                  >
                    <StationMark large label={tool.category} />
                    <span className={styles.searchResultBody}>
                      <h3>{tool.name}</h3>
                      <p>{discovery.isSuggested(tool.slug) ? "Open and fill input · " : ""}{tool.description}</p>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className={styles.searchResultsEmpty}>No available tools match that search.</p>
            )}
          </div>
        ) : (
          <p className={styles.searchHint}>Search the registry or browse a station below.</p>
        )}
        <SearchExamples onSelect={value => { setQuery(value); setActiveIndex(-1); }} inputId="global-tool-search" />
    <LocalFileDiscovery />
        <p className={styles.searchDetectHint} role="status">{discovery.message || "Search by name, or paste JSON, a URL, a token, or other structured text."}</p>
        <div className={styles.stage}><StationAssembly /><div className={styles.stageCaption} aria-hidden="true"><span>DIFFERENT PARTS. ONE WORKSPACE.</span><span>ASSEMBLED FOR THE EVERYDAY.</span></div></div>
      </section>

      {!searchActive && children}

      {!searchActive && (
      <section className={styles.quick} aria-labelledby="quick-access-title">
        <div className={styles.quickHeading}>
          <h2 id="quick-access-title">Quick access</h2>
          <Link href="/tools">Browse all tools <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className={styles.quickList}>
          {quickAccess.map(tool => (
            <Link className={styles.quickLink} href={`/tools/${tool.slug}`} key={tool.id} prefetch={false}>
              <StationMark large label={tool.category} />
              <span>
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      )}
    </>
  );
}
