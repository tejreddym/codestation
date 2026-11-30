"use client";

import Link from "next/link";
import { useState } from "react";
import CommandPalette from "./CommandPalette";
import PwaInstallPrompt from "./PwaInstallPrompt";
import ThemeToggle from "./ThemeToggle";
import StationMark from "./StationMark";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  return <header className="header"><div className="shell nav">
    <Link className="brand" href="/" onClick={() => setOpen(false)}><StationMark />Code Station</Link>
    <button className="mobile-nav-toggle" type="button" aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(value => !value)}>{open ? "Close" : "Menu"}</button>
    <nav id="site-navigation" className={`nav-links ${open ? "is-open" : ""}`} aria-label="Primary">
      <Link href="/tools" onClick={() => setOpen(false)}>Tools</Link>
      <Link href="/#categories" onClick={() => setOpen(false)}>Stations</Link>
      <Link href="/workbench" onClick={() => setOpen(false)}>Workbench</Link>
      <Link href="/docs" onClick={() => setOpen(false)}>Docs</Link>
      <Link href="/pro" onClick={() => setOpen(false)} style={{ color: "var(--yellow)", fontWeight: 700 }}>Pro</Link>
      <Link href="/settings" onClick={() => setOpen(false)}>Settings</Link>
      <Link href="/about" onClick={() => setOpen(false)}>About</Link>
    </nav>
    <div className="header-actions" role="group" aria-label="Tool shortcuts and appearance">
      <CommandPalette />
      <div className={`header-preferences ${open ? "is-open" : ""}`}>
        <PwaInstallPrompt />
        <ThemeToggle />
      </div>
    </div>
  </div></header>;
}
