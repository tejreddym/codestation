"use client";

import { useMemo, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { discoverTools, type DiscoveryTool } from "@/lib/tool-discovery";
import { useWorkbench } from "./WorkbenchProvider";
import { useSafeRouter } from "./useSafeNavigation";

export function useToolDiscovery<T extends DiscoveryTool>(tools: readonly T[], query: string, setQuery: (value: string) => void) {
  const discovery = useMemo(() => discoverTools(tools, query), [tools, query]);
  const { queueInput, clearInput } = useWorkbench();
  const router = useSafeRouter();
  const isSuggested = (slug: string) => discovery.detections.some(match => match.slug === slug);
  const openTool = (slug: string) => {
    clearInput();
    if (isSuggested(slug)) queueInput(slug, query);
    router.push(`/tools/${slug}`);
  };
  const onSelect = (slug: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isSuggested(slug) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openTool(slug);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing && query.trim() && discovery.tools[0]) {
      event.preventDefault();
      openTool(discovery.tools[0].slug);
    }
  };
  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text/plain");
    if (!/[\r\n]/.test(pasted)) return;
    // Native single-line inputs discard line breaks. Keep the pasted source intact in memory.
    event.preventDefault();
    const field = event.currentTarget;
    const start = field.selectionStart ?? 0;
    const end = field.selectionEnd ?? field.value.length;
    setQuery(field.value.slice(0, start) + pasted + field.value.slice(end));
  };
  return { ...discovery, isSuggested, openTool, onSelect, onKeyDown, onPaste };
}
