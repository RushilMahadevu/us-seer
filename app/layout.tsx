import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import "./globals.css";

export const metadata: Metadata = {
  title: "US-SEER · County air quality research",
  description:
    "Explore modeled daily PM₂.₅, compare counties and reproduce a five-year study of exposure rankings.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'light'}catch{}",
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
