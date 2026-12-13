"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { displaySequence } from "@/lib/display";

const Scene3D = dynamic(() => import("./Scene3D"), {
  ssr: false,
  loading: () => <div className="scene-loading">Chargement de la 3D…</div>,
});

const PHASES = [
  { key: "denat", label: "Dénaturation", temp: () => 95, text: "À 95 °C, les liaisons hydrogène se rompent : la double hélice s'ouvre en deux brins simples." },
  { key: "anneal", label: "Hybridation", temp: (ta) => ta, text: "La température baisse : chaque amorce se fixe sur sa séquence complémentaire, aux deux extrémités de la cible." },
  { key: "ext", label: "Élongation", temp: () => 72, text: "À 72 °C, la Taq polymérase allonge les amorces dans le sens 5' → 3' et synthétise les brins complémentaires." },
];

const X0 = 50;
const X1 = 750;
const L = X1 - X0;
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function Icon({ d, fill = false }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"
      fill={fill ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export default function PcrAnimation({ cycles, primers, seqLength, seq, onCompleted }) {
  const [view, setView] = useState("3d");
  const shown = useMemo(() => displaySequence(seq), [seq]);
  const [pos, setPos] = useState(0); // 0 .. cycles*3
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const total = cycles * 3;
  const posRef = useRef(0);
  const lastRef = useRef(0);

  useEffect(() => {
    posRef.current = clamp(pos, 0, total);
  }, [pos, total]);

  // Réinitialise si les paramètres changent
  useEffect(() => {
    setPos(0);
    setPlaying(false);
  }, [cycles, primers]);

  useEffect(() => {
    if (!playing) return;
    let raf;
    lastRef.current = performance.now();
    const tick = (now) => {
      const dt = now - lastRef.current;
      lastRef.current = now;
      const next = Math.min(total, posRef.current + (dt / 2400) * speed);
      posRef.current = next;
      setPos(next);
      if (next >= total) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  const completed = Math.floor(pos + 1e-9) >= total ? cycles : Math.floor(pos / 3);
  useEffect(() => {
    onCompleted?.(completed);
  }, [completed, onCompleted]);

  const finished = pos >= total;
  const idx = Math.min(Math.floor(pos), total - 1);
  const cycle = Math.floor(idx / 3) + 1;
  const phaseIdx = idx % 3;
  const t = finished ? 1 : pos - Math.floor(pos);
  const phase = PHASES[phaseIdx];
  const ta = primers.annealingTemp;

  // --- Géométrie ---
  const s = phaseIdx === 0 ? ease(t) : 1; // séparation des brins
  const yTop = lerp(112, 62, s);
  const yBot = lerp(148, 198, s);
  const yRevRow = 92;
  const yFwdRow = 168;
  const pw = clamp((primers.forward.length / seqLength) * L, 70, 110);
  const pwR = clamp((primers.reverse.length / seqLength) * L, 70, 110);
  const showPrimers = phaseIdx >= 1;
  const a = phaseIdx === 1 ? ease(t) : 1;
  const e = phaseIdx === 2 ? t : 0;
  const rungs = [];
  if (s < 0.95) {
    for (let x = X0 + 6; x < X1; x += 14) rungs.push(x);
  }

  // --- Profil thermique ---
  const levels = [];
  for (let c = 0; c < cycles; c++) levels.push(95, ta, 72);
  const PW = 700;
  const PH = 80;
  const tmin = Math.min(ta, 72) - 8;
  const ty = (v) => PH - ((v - tmin) / (100 - tmin)) * (PH - 8) - 4;
  const seg = PW / total;
  let path = "";
  levels.forEach((v, i) => {
    const x = 50 + i * seg;
    path += `${i === 0 ? "M" : "L"}${x},${ty(v)} L${x + seg},${ty(v)} `;
  });
  const markerX = 50 + clamp(pos, 0, total) * seg;
  const curTemp = finished ? 72 : phase.temp(ta);

  const goto = (p) => {
    setPlaying(false);
    setPos(clamp(p, 0, total));
  };

  return (
    <div className="card card-anim">
      <h2><span className="step-no">3</span>Animation des cycles</h2>

      <div className="phase-tabs">
        {PHASES.map((p, i) => (
          <div
            key={p.key}
            className={`phase-tab ${!finished && i === phaseIdx ? "active" : ""} p${i}`}
          >
            <strong>{p.label}</strong>
            <span>{Math.round(p.temp(ta))} °C</span>
            <i className="fill" style={{ width: `${finished || i < phaseIdx ? 100 : i === phaseIdx ? t * 100 : 0}%` }} />
          </div>
        ))}
      </div>

      <div className="status">
        <span className="badge">
          Cycle {finished ? cycles : cycle} / {cycles}
        </span>
        <span className="badge temp">{Math.round(curTemp)} °C</span>
        <span className="caption">
          {finished ? "Amplification terminée." : phase.text}
        </span>
      </div>

      <div className="view-toggle" role="tablist" aria-label="Mode d'affichage">
        <button role="tab" aria-selected={view === "3d"} className={view === "3d" ? "on" : ""} onClick={() => setView("3d")}>3D</button>
        <button role="tab" aria-selected={view === "2d"} className={view === "2d" ? "on" : ""} onClick={() => setView("2d")}>2D</button>
      </div>

      {view === "3d" && (
        <>
          <div className="scene">
            <Scene3D
              shown={shown}
              phaseIdx={phaseIdx}
              s={s}
              a={a}
              e={e}
              fwdN={Math.min(primers.forward.length, shown.length >> 1)}
              revN={Math.min(primers.reverse.length, shown.length >> 1)}
            />
          </div>
          <div className="legend">
            <span><i style={{ background: "#8b95ff" }} />Brins matrices</span>
            <span><i style={{ background: "#19d494" }} />Amorce directe + brin copié</span>
            <span><i style={{ background: "#ff7a5c" }} />Amorce inverse + brin copié</span>
            <span><i style={{ background: "#3a6bff" }} />Taq polymérase</span>
            <span><i style={{ background: "#ef5b5b" }} />A</span>
            <span><i style={{ background: "#4f8cff" }} />T</span>
            <span><i style={{ background: "#f2c230" }} />G</span>
            <span><i style={{ background: "#a070ff" }} />C</span>
          </div>
          <p className="hint">
            Faites glisser pour tourner la vue. Seules les 22 premières et 22 dernières bases sont
            dessinées : ce sont les extrémités où se fixent les amorces.
          </p>
        </>
      )}

      {view === "2d" && (
      <svg viewBox="0 0 800 250" className="anim" role="img" aria-label="Animation de la PCR">
        {/* badge duplex */}
        <text x={X0} y={22} className="svg-note">
          Duplex matrice représentatif — ×{Math.pow(2, cycle - 1).toLocaleString("fr-FR")} dans le tube
        </text>

        {rungs.map((x) => (
          <line
            key={x}
            x1={x}
            x2={x}
            y1={yTop + 4}
            y2={yBot - 4}
            className="rung"
            style={{ opacity: 1 - s }}
          />
        ))}

        {/* brins matrices */}
        <rect x={X0} y={yTop - 5} width={L} height={10} rx={5} className="strand old" />
        <rect x={X0} y={yBot - 5} width={L} height={10} rx={5} className="strand old" />
        <text x={X0 - 8} y={yTop + 4} textAnchor="end" className="end">5&apos;</text>
        <text x={X1 + 8} y={yTop + 4} className="end">3&apos;</text>
        <text x={X0 - 8} y={yBot + 4} textAnchor="end" className="end">3&apos;</text>
        <text x={X1 + 8} y={yBot + 4} className="end">5&apos;</text>

        {showPrimers && (
          <g style={{ opacity: a }}>
            {/* amorce inverse sur le brin du haut */}
            <rect x={X1 - pwR} y={yRevRow - 5 - (1 - a) * 25} width={pwR} height={10} rx={5} className="strand rev" />
            <text x={X1 - pwR / 2} y={yRevRow - 12 - (1 - a) * 25} textAnchor="middle" className="svg-label rev-t">
              amorce inverse
            </text>
            {/* amorce directe sur le brin du bas */}
            <rect x={X0} y={yFwdRow - 5 + (1 - a) * 25} width={pw} height={10} rx={5} className="strand fwd" />
            <text x={X0 + pw / 2} y={yFwdRow + 22 + (1 - a) * 25} textAnchor="middle" className="svg-label fwd-t">
              amorce directe
            </text>
          </g>
        )}

        {phaseIdx === 2 && (
          <>
            <rect
              x={X0 + pw}
              y={yFwdRow - 5}
              width={Math.max(0, (L - pw) * e)}
              height={10}
              rx={5}
              className="strand fwd new"
            />
            <rect
              x={X1 - pwR - Math.max(0, (L - pwR) * e)}
              y={yRevRow - 5}
              width={Math.max(0, (L - pwR) * e)}
              height={10}
              rx={5}
              className="strand rev new"
            />
            {e > 0 && e < 1 && (
              <>
                <circle cx={X0 + pw + (L - pw) * e} cy={yFwdRow} r={9} className="pol" />
                <circle cx={X1 - pwR - (L - pwR) * e} cy={yRevRow} r={9} className="pol" />
                <text x={X0 + pw + (L - pw) * e} y={yFwdRow + 3} textAnchor="middle" className="pol-t">Taq</text>
                <text x={X1 - pwR - (L - pwR) * e} y={yRevRow + 3} textAnchor="middle" className="pol-t">Taq</text>
              </>
            )}
          </>
        )}

        {finished && (
          <text x={400} y={240} textAnchor="middle" className="svg-note">
            Chaque brin matrice porte maintenant un brin complémentaire : 1 duplex → 2 duplex.
          </text>
        )}
      </svg>
      )}

      <svg viewBox="0 0 800 100" className="profile" role="img" aria-label="Profil thermique">
        <text x={4} y={14} className="svg-note">°C</text>
        <path d={path} className="profile-line" />
        <line x1={markerX} x2={markerX} y1={0} y2={PH} className="marker" />
        <text x={50} y={96} className="svg-note">Profil thermique ({cycles} cycles)</text>
      </svg>

      <div className="controls">
        <button onClick={() => goto(Number.isInteger(pos) ? pos - 1 : Math.floor(pos))} aria-label="Étape précédente" title="Précédent">
          <Icon d="M19 20L9 12l10-8v16zM5 4v16" fill />
          <span className="lbl">Précédent</span>
        </button>
        <button
          className="btn primary"
          aria-label={playing ? "Pause" : finished ? "Rejouer" : "Lecture"}
          onClick={() => {
            if (finished) setPos(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? (
            <Icon d="M7 4h3v16H7zM14 4h3v16h-3z" fill />
          ) : finished ? (
            <Icon d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
          ) : (
            <Icon d="M7 4l13 8-13 8z" fill />
          )}
          <span className="lbl">{playing ? "Pause" : finished ? "Rejouer" : "Lecture"}</span>
        </button>
        <button onClick={() => goto(Math.floor(pos + 1e-9) + 1)} aria-label="Étape suivante" title="Suivant">
          <span className="lbl">Suivant</span>
          <Icon d="M5 4l10 8-10 8V4zM19 4v16" fill />
        </button>
        <button onClick={() => goto(0)} aria-label="Réinitialiser" title="Réinitialiser">
          <Icon d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
          <span className="lbl">Réinitialiser</span>
        </button>
        <label className="speed">
          <span className="lbl">Vitesse</span>
          <select value={speed} onChange={(ev) => setSpeed(Number(ev.target.value))} aria-label="Vitesse">
            <option value={0.5}>×0,5</option>
            <option value={1}>×1</option>
            <option value={2}>×2</option>
            <option value={4}>×4</option>
          </select>
        </label>
      </div>
    </div>
  );
}
