import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource-variable/archivo/index.css";
import "./globals.css";
export const metadata: Metadata = { title: { default: "INTELLIGENCE OS", template: "%s | INTELLIGENCE OS" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#0a0b0a", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default async function Root({ children }: { children: React.ReactNode }) { await headers(); return <html lang="pt-BR"><body>{children}</body></html>; }
