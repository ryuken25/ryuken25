import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { site, SITE_URL } from "@/data/content";
import Loader from "@/components/Loader";

// One family does everything: condensed and heavy for titles, normal width for
// reading. The mono is only for timecodes in the two timelines.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-display",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: site.metaTitle,
  description: site.metaDescription,
  applicationName: "wyna.dev",
  authors: [{ name: site.fullName, url: SITE_URL }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "wyna.dev",
    title: site.metaTitle,
    description: site.metaDescription,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: site.metaTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: site.metaTitle,
    description: site.metaDescription,
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#191815",
  viewportFit: "cover",
};

// Runs before paint: settles the theme so nothing flashes, and marks that
// scripts work (without them the page lays itself out as plain sections). The
// opening screen lifts after six seconds even if the rest never arrives.
const themeScript = `(function(d){d.classList.add("js");var t;try{t=localStorage.getItem("wyna-theme")}catch(e){}d.dataset.theme=t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";setTimeout(function(){d.classList.add("ready")},6000)})(document.documentElement)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Loader />
        {children}
      </body>
    </html>
  );
}
