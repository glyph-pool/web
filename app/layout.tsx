import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://pool.glyphq.org"),
  title: {
    default: "Glyph Pool — Qubic mining, replayed before it settles",
    template: "%s · Glyph Pool",
  },
  description:
    "Qubic mining with per-epoch leases, independent candidate replay, on-chain commits, and one pool-wide PPLNS ledger. Pool fee 1.2%.",
  applicationName: "Glyph Pool",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "Glyph Pool",
    title: "Glyph Pool — Qubic mining, replayed before it settles",
    description:
      "Per-epoch leases, verifier-replayed candidates, on-chain commits, and one pool-wide PPLNS ledger. Pool fee 1.2%.",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "Glyph Pool — Qubic mining, replayed before it settles",
    description:
      "Per-epoch leases, verifier-replayed candidates, on-chain commits, and one pool-wide PPLNS ledger. Pool fee 1.2%.",
  },
};

export const viewport: Viewport = {
  themeColor: "#f1f2ef",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
