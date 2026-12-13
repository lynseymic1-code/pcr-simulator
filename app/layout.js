import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata = {
  title: "PCR Simulator — comprendre la PCR sans laboratoire",
  description:
    "Saisissez une séquence d'ADN, obtenez les amorces et leur Tm, puis visualisez en 3D les cycles d'amplification de la PCR.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#080c18" },
  ],
};

// Applique le thème enregistré avant le premier rendu (évite le flash) et active les animations d'apparition.
const initScript = `try{var t=localStorage.getItem('pcr-theme');if(t)document.documentElement.dataset.theme=t;document.documentElement.classList.add('js')}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Script id="init-theme" strategy="beforeInteractive">{initScript}</Script>
        {children}
      </body>
    </html>
  );
}
