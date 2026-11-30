"use client";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getTool } from '@/config/tools';
import { PANE_CHANNEL, MAX_PANE_TEXT, parsePaneInputs, validPaneOutput, type PaneInputs, type PaneOutput } from '@/lib/workbench/panes';
import { useWorkbench } from './WorkbenchProvider';
import { PaneRuntimeContext } from './PaneRuntime';
import GlobalSmartPaste from './GlobalSmartPaste';
export default function PaneSession({ slug, children }: { slug: string; children: ReactNode }) {
  const router = useRouter(); const { queueInput, queueFile } = useWorkbench();
  const currentSlug = useRef(slug); currentSlug.current = slug;
  const connection = useRef<string | null>(null), output = useRef<PaneOutput | null>(null);
  const receiver = useRef({ text: 0, file: 0 });
  const adapter = useRef<{ slug: string; capture: () => PaneInputs; restore: (value: PaneInputs) => void } | null>(null);
  const queuedRestore = useRef<PaneInputs | null>(null);
  const send = useCallback((type: string, data: Record<string, unknown> = {}) => {
    if (connection.current && window.parent !== window) window.parent.postMessage({ channel: PANE_CHANNEL, token: connection.current, slug: currentSlug.current, type, ...data }, window.location.origin);
  }, []);
  const ready = useCallback(() => send('ready', { acceptsText: receiver.current.text > 0, acceptsFile: receiver.current.file > 0, canSnapshot: adapter.current?.slug === currentSlug.current }), [send]);
  const navigate = useCallback((href: string, replace = false) => {
    const match = href.match(/^\/tools\/([a-z0-9-]+)(?:[?#].*)?$/);
    if (!match || !getTool(match[1])) { send('notice', { message: 'Open site navigation in the main tab; this pane keeps its current tool.' }); return; }
    const url = `/embed/${match[1]}?workbench=1`;
    if (replace) router.replace(url); else router.push(url);
  }, [router, send]);
  useEffect(() => {
    const message = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== window.location.origin || !event.data || event.data.channel !== PANE_CHANNEL || typeof event.data.token !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(event.data.token)) return;
      const data = event.data;
      if (data.type === 'connect') { connection.current = data.token; ready(); send('output', { output: output.current }); return; }
      if (data.token !== connection.current || data.slug !== currentSlug.current) return;
      if (data.type === 'input' && typeof data.text === 'string' && data.text.length <= MAX_PANE_TEXT && receiver.current.text) queueInput(currentSlug.current, data.text);
      else if (data.type === 'file' && data.file instanceof File && data.file.size <= 16 * 1024 * 1024 && receiver.current.file) queueFile(currentSlug.current, data.file);
      else if (data.type === 'capture') {
        try { if (!adapter.current || adapter.current.slug !== currentSlug.current) throw new Error('Text snapshots are not supported for this pane.'); send('snapshot', { request: data.request, inputs: parsePaneInputs(adapter.current.capture()) }); }
        catch (cause) { send('snapshot', { request: data.request, error: cause instanceof Error ? cause.message : 'Snapshot failed.' }); }
      } else if (data.type === 'restore') {
        try { const inputs = parsePaneInputs(data.inputs); if (adapter.current?.slug === currentSlug.current) adapter.current.restore(inputs); else queuedRestore.current = inputs; }
        catch { send('notice', { message: 'The saved input snapshot does not match this tool; its current controls were kept.' }); }
      } else if (data.type === 'theme' && ['light', 'dark'].includes(data.theme)) document.documentElement.dataset.theme = data.theme;
    };
    const click = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(link.getAttribute('href')!, location.href);
      if (url.origin === location.origin && url.pathname.startsWith('/tools/')) { event.preventDefault(); navigate(url.pathname); }
    };
    window.addEventListener('message', message); document.addEventListener('click', click, true);
    window.parent.postMessage({ channel: PANE_CHANNEL, type: 'hello', slug: currentSlug.current }, location.origin);
    return () => { window.removeEventListener('message', message); document.removeEventListener('click', click, true); };
  }, [ready, send, navigate, queueInput, queueFile]);
  useEffect(() => { output.current = null; queuedRestore.current = null; send('output', { output: null }); ready(); }, [slug, ready, send]);
  const runtime = useMemo(() => ({ slug, navigate,
    publish: (source: string, value: PaneOutput | null) => { if (source !== currentSlug.current || (value !== null && !validPaneOutput(value))) return; output.current = value; send('output', { output: value }); },
    receiver: (source: string, file: boolean) => { if (source !== currentSlug.current) return () => {}; const key = file ? 'file' : 'text'; receiver.current[key]++; ready(); return () => { receiver.current[key] = Math.max(0, receiver.current[key] - 1); ready(); }; },
    snapshot: (source: string, capture: () => PaneInputs, restore: (value: PaneInputs) => void) => { const entry = { slug: source, capture, restore }; adapter.current = entry; if (queuedRestore.current) { const value = queuedRestore.current; queuedRestore.current = null; restore(value); } ready(); return () => { if (adapter.current === entry) adapter.current = null; ready(); }; },
  }), [slug, navigate, send, ready]);
  return <PaneRuntimeContext.Provider value={runtime}><GlobalSmartPaste />{children}</PaneRuntimeContext.Provider>;
}
