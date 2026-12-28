import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { SITE_URL, SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION } from "@/lib/site";
import JsonLd from "@/components/seo/JsonLd";

// Tema Instrument (design.md): Inter variavel em tudo, titulo em 510 (por
// isso variavel, sem lista de pesos); Geist Mono so pro dado e pra marcacao
// de figura.
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  // metadataBase e obrigatorio pra OG/canonical resolverem em URL absoluta —
  // sem isso o Next emite caminho relativo e o crawler/scraper social ignora.
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | ${SITE_TAGLINE}`,
    // Paginas internas viram "<algo> | CodeReviewBench" sem repetir a tagline.
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: {
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  verification: {
    google: "CoUvZZvMnZ5EXhHagUpNrsK-ARNNT3Lshr0uW_YN_8A",
  },
};

const GA_ID = "G-XWCNNFQE8E";
const GA_LOADER = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');
(function(){var d=0;function l(){if(d)return;d=1;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${GA_ID}';document.head.appendChild(s)}
['pointerdown','keydown','scroll','touchstart'].forEach(function(e){addEventListener(e,l,{once:true,passive:true})});
addEventListener('load',function(){setTimeout(l,4000)})})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased">
      <head>
        <link rel="alternate" type="application/rss+xml" title={`${SITE_NAME} blog`} href="/blog/rss.xml" />
        {/* Google Analytics without blocking the page: a tiny inline stub
            queues events, and gtag.js (about 75 KB of mostly unused JS on
            first paint) loads on the first interaction or 4 s after load,
            whichever comes first. Queued events are sent when it arrives. */}
        <script dangerouslySetInnerHTML={{ __html: GA_LOADER }} />
      </head>
      <body className={cn(
        sans.variable,
        mono.variable,
        "font-sans bg-[var(--background)] text-[color:var(--foreground)] min-h-dvh flex flex-col relative"
      )}>
        <JsonLd />
        <Navbar />
        <main className="flex-1 flex flex-col relative">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
