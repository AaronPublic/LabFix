import { Figtree, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no request to Google from the browser.
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata = {
  title: "LabFix · Computer Lab Issue Reporting",
  description: "Report broken computers in the university computer labs.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff", // matches the white navbar
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${figtree.variable} ${plexMono.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
