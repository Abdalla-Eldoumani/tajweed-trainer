import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Spectral, JetBrains_Mono, Amiri, Amiri_Quran } from "next/font/google";
import localFont from "next/font/local";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { AppProvider } from "@/components/layout/AppProvider";
import "./globals.css";

// Humanist sans for body text. Its calligraphic stroke sits with Spectral and
// Amiri, where a neutral grotesque would read as a different document.
const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
  display: "swap",
});

// Display serif for headings. Spectral's moderate stroke contrast sits well
// beside Amiri's Naskh and stays legible at card-heading sizes, which is what
// retired the previous geometric sans here.
const spectral = Spectral({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

// Arabic fonts, self-hosted via next/font (build-time download) so there is no
// render-blocking <link> to Google Fonts and no runtime font origin in the CSP.
const amiri = Amiri({
  // Arabic-only: every font-arabic consumer renders pure Arabic (rule and
  // letter names, the bilingual title's Arabic line), so the Latin subset was
  // dead weight.
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-quran",
  display: "swap",
});

// Amiri Quran has no U+0672, the small alif in Quran.com's coloured text, and
// the fallback fonts draw it as a full alif with a hamza.
const smallAlif = localFont({
  src: "../fonts/small-alif.woff2",
  variable: "--font-small-alif",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0672, U+0653-0654" }],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F1E8" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0F1C" },
  ],
};

export const metadata: Metadata = {
  title: "Tajweed Trainer | تجويد القرآن",
  description:
    "Learn Tajweed rules for proper Quran recitation through interactive lessons, color-coded text, and audio examples.",
  applicationName: "Tajweed Trainer",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Tajweed" },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('tajweed-trainer-progress'));var c=s&&s.settings||{};var v=['vellum','pearl','night','sepia','mihrab'];var t=v.indexOf(c.theme)>=0?c.theme:(c.darkMode===true?'night':'vellum');document.documentElement.setAttribute('data-theme',t);if(c.language==='ar'){document.documentElement.lang='ar';document.documentElement.dir='rtl'}}catch(e){}})()`,
          }}
        />
      </head>
      <body
        className={`${alegreyaSans.variable} ${spectral.variable} ${jetbrainsMono.variable} ${amiri.variable} ${amiriQuran.variable} ${smallAlif.variable} font-body bg-bg text-text dark:bg-bg-dark dark:text-text-dark antialiased`}
      >
        <AppProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 min-w-0 md:ms-[260px]">
              <Header />
              <main className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6 safe-bottom">
                <RouteTransition>{children}</RouteTransition>
              </main>
            </div>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
