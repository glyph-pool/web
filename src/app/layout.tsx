import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import "sileo/styles.css";
import "./sileo-theme.css";
import { CommandMenu } from "@/components/command-menu";
import { Toaster } from "sileo";

export const metadata: Metadata = {
  metadataBase: new URL("https://pool.glyphq.org"),
  title: "Glyph Pool",
  description: "A community mining pool for Qubic L1.",
  applicationName: "Glyph Pool",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "Glyph Pool",
    title: "Glyph Pool",
    description: "A community mining pool for Qubic L1.",
    url: "https://pool.glyphq.org",
  },
  twitter: {
    card: "summary",
    title: "Glyph Pool",
    description: "A community mining pool for Qubic L1.",
  },
};

export const viewport: Viewport = {
  themeColor: "#101214",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only rounded-md bg-card px-4 py-2 text-sm text-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
        >
          Skip to content
        </a>
        {children}
        <CommandMenu />
        <Toaster
          position="bottom-right"
          theme="dark"
          options={{
            roundness: 10,
            duration: 4200,
            fill: "#14181b",
            styles: { title: "font-sans", description: "font-sans" },
          }}
        />
      </body>
    </html>
  );
}
