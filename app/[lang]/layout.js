import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { notFound } from "next/navigation";
import { I18nProvider } from "@/components/I18nProvider";
import { getDictionary, hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = getDictionary(lang);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: {
      canonical: lang === "en" ? "/" : `/${lang}`,
      languages: { en: "/", fr: "/fr", "x-default": "/" },
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#080c18" },
  ],
};

// Apply the saved theme before first paint (avoids a flash) and enable reveal animations.
const initScript = `try{var t=localStorage.getItem('pcr-theme');if(t)document.documentElement.dataset.theme=t;document.documentElement.classList.add('js')}catch(e){}`;

export default async function RootLayout({ children, params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    <html lang={lang} className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Script id="init-theme" strategy="beforeInteractive">{initScript}</Script>
        <I18nProvider locale={lang} dict={dict}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
