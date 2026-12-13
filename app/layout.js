import "./globals.css";

export const metadata = {
  title: "PCR Simulator — comprendre la PCR sans laboratoire",
  description:
    "Saisissez une séquence d'ADN, obtenez les amorces et leur Tm, puis visualisez les cycles d'amplification de la PCR.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
