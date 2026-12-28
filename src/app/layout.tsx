import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Markazi_Text } from "next/font/google";
import localFont from "next/font/local";
import { Head } from "@/components/layout/Head";
import { AppProvider } from "@/components/layout/AppProvider";
import { Footer } from "@/components/layout/Footer";
import { OfflineNotice } from "@/components/layout/OfflineNotice";
import { PAPERS, papersCss } from "@/lib/inks";
import { textInksCss } from "@/lib/text-inks";
import "./globals.css";

// "block", because another font would break the lines elsewhere and the page would jump when this one comes. It's small
// and preloaded.
const markazi = Markazi_Text({
  subsets: ["latin", "arabic"],
  weight: "variable",
  variable: "--font-markazi",
  display: "block",
});

// The text version of a verse, while the mushaf's own font is on its way or can't be had. "block", because no verse
// should be drawn in whatever Arabic font a phone has, not even for a moment.
const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-quran",
  display: "block",
  preload: false,
});

// Amiri Quran has no U+0672, the small alif in Quran.com's coloured text, and
// the fallback fonts draw it as a full alif with a hamza.
const smallAlif = localFont({
  src: "../fonts/small-alif.woff2",
  variable: "--font-small-alif",
  display: "block",
  adjustFontFallback: false,
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0672, U+0653-0654" }],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: PAPERS.vellum.paper,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://tajweedtrainer.vercel.app"),
  title: "Tajweed Trainer | تجويد القرآن",
  description:
    "Learn to recite the Qur'an properly, in English and Arabic. Under each coloured letter it says what to do with it. Nine lessons with quizzes, and all 604 pages of the mushaf.",
  applicationName: "Tajweed Trainer",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Tajweed" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: papersCss() + textInksCss() }} />
        <link rel="preconnect" href="https://verses.quran.foundation" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement,t='vellum';try{var s=JSON.parse(localStorage.getItem('tajweed-trainer-progress'));var c=s&&s.settings||{};var v=['vellum','pearl','night','sepia','mihrab'];t=v.indexOf(c.theme)>=0?c.theme:(c.darkMode===true?'night':'vellum');if(c.language==='ar'){d.lang='ar';d.dir='rtl'}d.setAttribute('data-letters',c.fontSize||'normal');d.toggleAttribute('data-notes',c.mushafNotes===true);d.toggleAttribute('data-printed',c.mushafPrinted===true)}catch(e){}d.setAttribute('data-theme',t)})()`,
          }}
        />
      </head>
      <body className={`${markazi.variable} ${amiriQuran.variable} ${smallAlif.variable} antialiased`}>
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <Head />
            <OfflineNotice />
            <main id="content" tabIndex={-1} className="mx-auto w-full max-w-page flex-1 px-4 focus:outline-none sm:px-8">
              {children}
            </main>
            <Footer />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
