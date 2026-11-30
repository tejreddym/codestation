"use client";
import { usePathname, useRouter } from "next/navigation";
import { useContext, useMemo } from "react";
import { PaneRuntimeContext } from "./PaneRuntime";
const fallback = { push: (_href: string) => {}, replace: (_href: string) => {}, back: () => {} };
/** Direct component tests and SSR snapshots do not mount Next's router context. */
function useOptionalRouter() { try { return useRouter(); } catch { return fallback; } }
function useOptionalPathname() { try { return usePathname() ?? ""; } catch { return ""; } }
export function useSafeRouter() {
  const router = useOptionalRouter(); const pane = useContext(PaneRuntimeContext);
  return useMemo(() => pane ? { ...router, push: (href: string) => pane.navigate(href), replace: (href: string) => pane.navigate(href, true) } : router, [router, pane]);
}
export function useSafePathname() { const pathname = useOptionalPathname(); const pane = useContext(PaneRuntimeContext); return pane ? `/tools/${pane.slug}` : pathname; }
