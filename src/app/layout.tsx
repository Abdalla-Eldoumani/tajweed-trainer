import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Amiri, Amiri_Quran } from "next/font/google";
import localFont from "next/font/local";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { AppProvider } from "@/components/layout/AppProvider";
import { Footer } from "@/components/layout/Footer";
import "./globals.css";

const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
  display: "swap",
});

const amiri = Amiri({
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
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0F1C" },
  ],
};

export const metadata: Metadata = {
  title: "Tajweed Trainer | تجويد القرآن",
  description:
    "Learn the rules of reciting the Quran, in English and Arabic: nine lessons with quizzes, and all 604 pages of the mushaf with the tajweed rules in colour.",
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
        className={`${alegreyaSans.variable} ${amiri.variable} ${amiriQuran.variable} ${smallAlif.variable} font-body bg-bg text-text dark:bg-bg-dark dark:text-text-dark antialiased`}
      >
        <AppProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 min-w-0 md:ms-[260px]">
              <Header />
              <main id="content" tabIndex={-1} className="max-w-4xl mx-auto px-4 pt-6 pb-16 focus:outline-none">
                <RouteTransition>{children}</RouteTransition>
              </main>
              <Footer />
            </div>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
