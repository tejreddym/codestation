import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { ConverterSessionProvider } from "@/components/ConverterSession";
import { WorkbenchProvider } from "@/components/WorkbenchProvider";
import AdsterraGlobalScripts from "@/components/AdsterraGlobalScripts";
import CloudflareWebAnalytics from "@/components/CloudflareWebAnalytics";
import PwaRegistrar from "@/components/PwaRegistrar";
import WebMcpBridge from "@/components/WebMcpBridge";
import GlobalSmartPaste from "@/components/GlobalSmartPaste";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ChromeGate from "@/components/ChromeGate";
import BannerAd from "@/components/BannerAd";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-light.ico", media: "(prefers-color-scheme: light)" },
      { url: "/favicon-dark.ico", media: "(prefers-color-scheme: dark)" },
      { url: "/icon-light-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [
      { url: "/brand/platform/apple-touch-icon-light-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  ...(siteConfig.origin ? { metadataBase: new URL(siteConfig.origin), openGraph: { title: siteConfig.name, description: siteConfig.description, url: siteConfig.origin, siteName: siteConfig.name, type: "website" as const } } : {}),
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  robots: siteConfig.indexing ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Only the root theme attribute intentionally differs after the prepaint script.
  return <html lang="en" suppressHydrationWarning><head><link rel="icon" href="/favicon-light.ico" media="(prefers-color-scheme: light)" /><link rel="icon" href="/favicon-dark.ico" media="(prefers-color-scheme: dark)" /><script dangerouslySetInnerHTML={{ __html: `(() => { let saved; try { const q = window.location.pathname.startsWith('/embed') ? new URLSearchParams(window.location.search).get('theme') : null; if (q === 'light' || q === 'dark') { document.documentElement.dataset.theme = q; return; } saved = window.localStorage.getItem('code-station-theme'); } catch {} const dark = saved === 'dark' || (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; })()` }} /></head><body><ChromeGate><AdsterraGlobalScripts /><CloudflareWebAnalytics /><PwaRegistrar /></ChromeGate><ConverterSessionProvider><WorkbenchProvider><WebMcpBridge /><ChromeGate><SiteHeader /><GlobalSmartPaste /></ChromeGate>
    {children}
  <ChromeGate><SiteFooter /></ChromeGate></WorkbenchProvider></ConverterSessionProvider></body></html>;
}
