import type { Metadata, Viewport } from "next";
import { pageMetadata, site } from "./metadata";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import "./map-ui.css";
import "./pickers.css";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  applicationName: "US-SEER",
  ...pageMetadata("map"),
  manifest: "/manifest.json",
  icons: {
    icon: [
      {
        url: "/favicon.ico?v=2",
        sizes: "16x16 32x32 48x48",
        type: "image/x-icon",
      },
      { url: "/favicon-96x96.png?v=2", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg?v=2", sizes: "any", type: "image/svg+xml" },
    ],
    apple: {
      url: "/apple-touch-icon.png?v=2",
      sizes: "180x180",
      type: "image/png",
    },
  },
};

export const viewport: Viewport = { themeColor: "#151514" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark'}catch{}",
          }}
        />
        <a className="skip" href="#content">
          Skip to research
        </a>
        {children}
      </body>
    </html>
  );
}
