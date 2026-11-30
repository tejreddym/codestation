"use client";
import { useEffect, useRef, useState } from 'react';
import { tools } from '@/config/tools';
import { discoverTools } from '@/lib/tool-discovery';
import { detectionLimit } from '@/lib/workbench/detection';
import { trapModalTabFocus } from '@/lib/a11y/focusTrap';
import { useWorkbench } from './WorkbenchProvider';
import { useSafeRouter } from './useSafeNavigation';
import { Button } from './ui/Button';
import ui from './ui/ui.module.css';
import styles from './GlobalSmartPaste.module.css';
/** Preserve native paste in every editor; react only to an explicit paste on noneditable page space. */
export function editablePasteTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return !!target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],.cm-editor,.monaco-editor');
}
export default function GlobalSmartPaste() {
  const [source, setSource] = useState(''), [notice, setNotice] = useState('');
  const dialog = useRef<HTMLDivElement>(null), previousFocus = useRef<HTMLElement | null>(null);
  const { queueInput, clearInput } = useWorkbench(); const router = useSafeRouter();
  const discovery = source ? discoverTools(tools, source) : null;
  function close() { setSource(''); setNotice(''); }
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || editablePasteTarget(event.target) || document.querySelector('[role="dialog"][aria-modal="true"],dialog[open]')) return;
      const text = event.clipboardData?.getData('text/plain') ?? ''; if (!text.trim()) return;
      if (text.length > detectionLimit) { setNotice('Paste suggestions support up to 200,000 characters. Open a specific tool for larger input.'); return; }
      const found = discoverTools(tools, text); if (!found.detections.length) return;
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setNotice(''); setSource(text);
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, []);
  useEffect(() => {
    if (!source) return;
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const timeout = setTimeout(() => { setSource(''); setNotice('Paste suggestions expired. Paste again to choose a tool.'); }, 60000);
    return () => { clearTimeout(timeout); previousFocus.current?.focus(); };
  }, [source]);
  if (!source) return notice ? <div className={styles.notice} role="status">{notice}<Button size="sm" onClick={close}>Dismiss</Button></div> : null;
  return <div className={styles.overlay} onMouseDown={event => { if (event.target === event.currentTarget) close(); }}><div ref={dialog} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="smart-paste-title" aria-describedby="smart-paste-description" tabIndex={-1} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); close(); } else trapModalTabFocus(event, dialog.current); }}>
    <div className={styles.heading}><h2 id="smart-paste-title">Choose a tool for this paste</h2><Button size="sm" onClick={close}>Close paste suggestions</Button></div>
    <p id="smart-paste-description">{discovery?.message} The pasted content stays in memory and expires after a minute. Nothing runs until you choose and use a tool.</p>
    <ul className={styles.options}>{discovery?.detections.map(match => { const tool = tools.find(tool => tool.slug === match.slug)!; return <li key={match.slug}><Button onClick={() => { clearInput(); queueInput(match.slug, source); close(); router.push(`/tools/${match.slug}`); }}>{tool.name}</Button><p className={ui.hint}>{match.reason}</p></li>; })}</ul>
    <p className={ui.hint}>Paste normally inside search fields and editors. Paste on empty page space to get these suggestions; no background clipboard reads.</p>
  </div></div>;
}
