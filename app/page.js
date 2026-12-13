import Simulator from "@/components/Simulator";

export default function Home() {
  return (
    <main className="container">
      <header className="hero">
        <h1>PCR Simulator</h1>
        <p>
          Comprendre la réaction en chaîne par polymérase sans équipement de
          laboratoire : saisissez une séquence, obtenez les amorces et leur Tm,
          puis observez les cycles d&apos;amplification.
        </p>
      </header>
      <Simulator />
      <footer className="footer">
        Outil pédagogique — les valeurs sont théoriques (Tm approximative, sans
        correction de sels).
      </footer>
    </main>
  );
}
