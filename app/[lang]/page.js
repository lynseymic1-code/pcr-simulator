import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import Simulator from "@/components/Simulator";
import HelixArt from "@/components/HelixArt";
import { getDictionary, hasLocale } from "@/lib/i18n";

export default async function Home({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const { hero, footer } = getDictionary(lang);

  return (
    <AppShell>
      <main className="container" id="top">
        <header className="hero">
          <div className="hero-text">
            <span className="pill"><i /> {hero.pill}</span>
            <h1>
              {hero.h1a}<span className="grad">{hero.h1b}</span>{hero.h1c}
            </h1>
            <p>{hero.lead}</p>
            <a className="btn primary lg" href="#simulateur">{hero.cta}</a>
          </div>
          <HelixArt count={26} className="hero-helix" />
        </header>

        <div id="simulateur">
          <Simulator />
        </div>

        <footer className="footer">{footer}</footer>
      </main>
    </AppShell>
  );
}
