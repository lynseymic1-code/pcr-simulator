"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HelixArt from "./HelixArt";

export const TUTO_KEY = "pcr-sim-tuto-v1";

const STEPS = [
  {
    title: "Bienvenue dans le simulateur de PCR",
    text: "La PCR est une photocopieuse d'ADN : elle recopie un petit fragment choisi, des milliards de fois, pour pouvoir le détecter. Ici, vous le voyez se produire — sans laboratoire.",
    art: "helix",
  },
  {
    title: "1 · Collez une séquence d'ADN",
    text: "Tapez ou collez des lettres A, T, G, C (le format FASTA marche aussi). Pas d'idée ? Le bouton « Exemple » charge un gène réel.",
    art: "seq",
  },
  {
    title: "2 · Les amorces, ce sont les marque-pages",
    text: "Deux petits morceaux d'ADN choisissent où commence et où finit la copie. L'application les calcule pour vous, avec leur Tm — la température à laquelle elles se fixent.",
    art: "primers",
  },
  {
    title: "3 · Trois étapes, répétées en boucle",
    text: "À 95 °C la double hélice s'ouvre. Vers 55–60 °C les amorces s'accrochent. À 72 °C la polymérase recopie. Appuyez sur ▶ et tournez l'hélice en 3D avec le doigt.",
    art: "temps",
  },
  {
    title: "4 · Chaque cycle double le nombre de copies",
    text: "10 cycles ≈ 1 000 copies, 30 cycles ≈ 1 milliard. Changez le nombre de cycles et l'efficacité pour voir la courbe évoluer. Vous êtes prêt !",
    art: "count",
  },
];

function Art({ kind }) {
  if (kind === "helix") return <HelixArt count={16} className="mini" />;
  if (kind === "seq")
    return (
      <div className="art-seq">
        {"ATGGTGAGCAAGGGCGAG".split("").map((c, i) => (
          <span key={i} className={`nt nt-${c}`} style={{ "--i": i }}>{c}</span>
        ))}
        <em className="caret" />
      </div>
    );
  if (kind === "primers")
    return (
      <div className="art-primers">
        <div className="bar tpl" />
        <div className="bar f" />
        <div className="bar r" />
        <span className="lbl f">amorce directe</span>
        <span className="lbl r">amorce inverse</span>
      </div>
    );
  if (kind === "temps")
    return (
      <div className="art-temps">
        <div><b>95°</b><span>Dénaturation</span></div>
        <div><b>58°</b><span>Hybridation</span></div>
        <div><b>72°</b><span>Élongation</span></div>
      </div>
    );
  return (
    <div className="art-count">
      {[1, 2, 4, 8, 16, 32].map((v, i) => (
        <span key={v} style={{ "--h": `${12 + i * 17}%`, "--i": i }}>{v}</span>
      ))}
    </div>
  );
}

export default function Tutorial({ open, onClose }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const primaryRef = useRef(null);
  const touchX = useRef(null);
  const last = STEPS.length - 1;

  const go = useCallback(
    (n) => {
      setDir(n > step ? 1 : -1);
      setStep(Math.max(0, Math.min(last, n)));
    },
    [step, last],
  );

  const close = useCallback(() => {
    try { localStorage.setItem(TUTO_KEY, "1"); } catch {}
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => primaryRef.current?.focus(), 50);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, go, close]);

  if (!open) return null;
  const s = STEPS[step];

  return (
    <div className="tuto-backdrop" onClick={close}>
      <div
        className="tuto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tuto-title"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go(step + (dx < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <div className="tuto-grab" aria-hidden="true" />
        <button className="tuto-skip" onClick={close}>Passer</button>

        <div className={`tuto-body ${dir > 0 ? "from-r" : "from-l"}`} key={step}>
          <div className="tuto-art"><Art kind={s.art} /></div>
          <h2 id="tuto-title">{s.title}</h2>
          <p>{s.text}</p>
        </div>

        <div className="dots" role="tablist" aria-label="Progression du tutoriel">
          {STEPS.map((_, i) => (
            <button
              key={i}
              className={`dot-btn ${i === step ? "on" : ""}`}
              aria-label={`Étape ${i + 1}`}
              aria-selected={i === step}
              onClick={() => go(i)}
            />
          ))}
        </div>

        <div className="tuto-actions">
          <button className="btn ghost" onClick={() => go(step - 1)} disabled={step === 0}>
            Retour
          </button>
          <button
            ref={primaryRef}
            className="btn primary"
            onClick={() => (step === last ? close() : go(step + 1))}
          >
            {step === last ? "Commencer" : "Suivant"}
          </button>
        </div>
      </div>
    </div>
  );
}
