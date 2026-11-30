"use client";
import { createContext, useContext, useEffect, useRef } from 'react';
import type { PaneInputs, PaneOutput } from '@/lib/workbench/panes';
import { parsePaneInputs } from '@/lib/workbench/panes';
export type PaneRuntime = {
  slug: string;
  publish: (slug: string, output: PaneOutput | null) => void;
  receiver: (slug: string, file: boolean) => () => void;
  snapshot: (slug: string, capture: () => PaneInputs, restore: (value: PaneInputs) => void) => () => void;
  navigate: (href: string, replace?: boolean) => void;
};
export const PaneRuntimeContext = createContext<PaneRuntime | null>(null);
export function usePaneOutput(slug: string, value: string | undefined) {
  const pane = useContext(PaneRuntimeContext);
  useEffect(() => {
    if (!pane) return;
    pane.publish(slug, value === undefined ? null : { kind: 'text', value, label: 'Text result' });
    return () => pane.publish(slug, null);
  }, [pane, slug, value]);
}
export function usePaneFileOutput(slug: string, blob: Blob, filename: string) {
  const pane = useContext(PaneRuntimeContext);
  useEffect(() => { if (!pane) return; pane.publish(slug, { kind: 'file', blob, filename, label: 'Processed file' }); return () => pane.publish(slug, null); }, [pane, slug, blob, filename]);
}
export function usePaneSnapshot(slug: string, inputs: object, restore: (value: PaneInputs) => void) {
  const pane = useContext(PaneRuntimeContext), current = useRef({ inputs, restore }); current.current = { inputs, restore };
  useEffect(() => pane?.snapshot(slug, () => parsePaneInputs(current.current.inputs), value => {
    const known = parsePaneInputs(current.current.inputs);
    for (const [key, item] of Object.entries(value)) if (!Object.hasOwn(known, key) || typeof known[key] !== typeof item) throw new Error('Snapshot does not match this tool’s text controls.');
    current.current.restore(value);
  }), [pane, slug]);
}
