import AppShell from "@/components/AppShell";
import Simulator from "@/components/Simulator";
import HelixArt from "@/components/HelixArt";

export default function Home() {
  return (
    <AppShell>
      <main className="container" id="top">
        <header className="hero">
          <div className="hero-text">
            <span className="pill"><i /> Simulateur pédagogique</span>
            <h1>
              Voyez l&apos;ADN <span className="grad">se multiplier</span>, cycle après cycle.
            </h1>
            <p>
              Saisissez une séquence, obtenez les amorces et leur Tm, puis regardez la PCR
              s&apos;animer en 3D — sans équipement de laboratoire.
            </p>
            <a className="btn primary lg" href="#simulateur">Lancer le simulateur</a>
          </div>
          <HelixArt count={26} className="hero-helix" />
        </header>

        <div id="simulateur">
          <Simulator />
        </div>

        <footer className="footer">
          Outil pédagogique — valeurs théoriques (Tm approximative, sans correction de sels).
        </footer>
      </main>
    </AppShell>
  );
}
