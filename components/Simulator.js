"use client";

import { useMemo, useState } from "react";
import PcrAnimation from "./PcrAnimation";
import { Reveal, CountUp, useTween } from "./ui";
import {
  parseSequence,
  gcContent,
  designPrimers,
  copiesAfter,
  formatNumber,
  reverseComplement,
} from "@/lib/pcr";

const EXAMPLE =
  "ATGGTGAGCAAGGGCGAGGAGCTGTTCACCGGGGTGGTGCCCATCCTGGTCGAGCTGGACGGCGACGTAAACGGCCACAAGTTCAGCGTGTCCGGCGAGGGCGAGGGCGATGCCACCTACGGCAAGCTGACCCTGAAGTTCATCTGCACCACCGGCAAGCTGCCCGTGCCCTGGCCCACCCTCGTGACCACCCTGACCTACGGCGTGCAGTGCTTCAGCCGCTACCCCGACCACATGAAG";

export default function Simulator() {
  const [raw, setRaw] = useState(EXAMPLE);
  const [cycles, setCycles] = useState(10);
  const [n0, setN0] = useState(1);
  const [effPct, setEffPct] = useState(100);
  const [done, setDone] = useState(0);

  const parsed = useMemo(() => parseSequence(raw), [raw]);
  const analysis = useMemo(() => {
    if (!parsed.ok) return null;
    return {
      seq: parsed.seq,
      length: parsed.seq.length,
      gc: gcContent(parsed.seq),
      primers: designPrimers(parsed.seq),
    };
  }, [parsed]);

  const eff = effPct / 100;
  const result = copiesAfter(done, n0, eff);
  const shownTotal = useTween(result.total, 700);

  return (
    <>
      <Reveal className="card">
        <h2><span className="step-no">1</span>Séquence d&apos;ADN</h2>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          spellCheck={false}
          rows={5}
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          aria-label="Séquence d'ADN"
          aria-invalid={!parsed.ok}
          placeholder="Collez une séquence (A, T, G, C) — le format FASTA est accepté"
        />
        <div className="row">
          <button className="btn soft" onClick={() => setRaw(EXAMPLE)}>Exemple (GFP)</button>
          <button className="btn ghost" onClick={() => setRaw("")}>Effacer</button>
        </div>
        {!parsed.ok && raw.trim() !== "" && <p className="error">⚠ {parsed.error}</p>}
        {!parsed.ok && raw.trim() === "" && <p className="hint">{parsed.error}</p>}
        {parsed.ok && <p className="ok" aria-live="polite"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="tick" d="M5 12.5l4.5 4.5L19 7" /></svg> Séquence valide · {parsed.seq.length} pb</p>}
      </Reveal>

      {analysis && (
        <>
          <Reveal className="card">
            <h2><span className="step-no">2</span>Analyse et amorces</h2>
            <div className="stats">
              <div className="stat">
                <span>Longueur</span>
                <strong><CountUp value={analysis.length} suffix=" pb" /></strong>
              </div>
              <div className="stat">
                <span>%GC</span>
                <strong><CountUp value={analysis.gc} decimals={1} suffix=" %" /></strong>
              </div>
              <div className="stat">
                <span>Tm du produit</span>
                <strong>
                  <CountUp value={81.5 + 0.41 * analysis.gc - 675 / analysis.length} decimals={1} suffix=" °C" />
                </strong>
              </div>
              <div className="stat">
                <span>T° d&apos;hybridation</span>
                <strong><CountUp value={analysis.primers.annealingTemp} decimals={1} suffix=" °C" /></strong>
              </div>
            </div>

            <div className="primer-cards">
              {[["Directe", "fwd", analysis.primers.forward], ["Inverse", "rev", analysis.primers.reverse]].map(([name, k, p]) => (
                <div key={k} className={`primer-card ${k}`}>
                  <div className="pc-head"><span className={`dot ${k}`} /> Amorce {name.toLowerCase()}<em>5&apos; → 3&apos;</em></div>
                  <div className="mono pc-seq">{p.seq}</div>
                  <div className="pc-meta"><span>{p.length} nt</span><span>{p.gc.toFixed(0)} % GC</span><span>Tm {p.tm.toFixed(1)} °C</span></div>
                </div>
              ))}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Amorce</th>
                    <th>Séquence (5&apos; → 3&apos;)</th>
                    <th>Lg</th>
                    <th>%GC</th>
                    <th>Tm</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><span className="dot fwd" /> Directe</td>
                    <td className="mono">{analysis.primers.forward.seq}</td>
                    <td>{analysis.primers.forward.length}</td>
                    <td>{analysis.primers.forward.gc.toFixed(0)} %</td>
                    <td>{analysis.primers.forward.tm.toFixed(1)} °C</td>
                  </tr>
                  <tr>
                    <td><span className="dot rev" /> Inverse</td>
                    <td className="mono">{analysis.primers.reverse.seq}</td>
                    <td>{analysis.primers.reverse.length}</td>
                    <td>{analysis.primers.reverse.gc.toFixed(0)} %</td>
                    <td>{analysis.primers.reverse.tm.toFixed(1)} °C</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {analysis.primers.warnings.map((w) => (
              <p key={w} className="warn">⚠ {w}</p>
            ))}

            <details>
              <summary>Voir la séquence annotée</summary>
              <p className="mono seq">
                <span className="hl-fwd">{analysis.seq.slice(0, analysis.primers.forward.length)}</span>
                {analysis.seq.slice(
                  analysis.primers.forward.length,
                  analysis.length - analysis.primers.reverse.length,
                )}
                <span className="hl-rev">
                  {analysis.seq.slice(analysis.length - analysis.primers.reverse.length)}
                </span>
              </p>
              <p className="hint">
                L&apos;amorce inverse est le complémentaire inverse de l&apos;extrémité 3&apos; :{" "}
                <span className="mono">{reverseComplement(analysis.seq.slice(-analysis.primers.reverse.length))}</span>
              </p>
            </details>

            <div className="params">
              <label>
                Nombre de cycles : <strong>{cycles}</strong>
                <input
                  type="range"
                  min={1}
                  max={35}
                  value={cycles}
                  onChange={(e) => setCycles(Number(e.target.value))}
                />
              </label>
              <label>
                Copies initiales
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={n0}
                  onChange={(e) => setN0(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <label>
                Efficacité : <strong>{effPct} %</strong>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={effPct}
                  onChange={(e) => setEffPct(Number(e.target.value))}
                />
              </label>
            </div>
          </Reveal>

          <PcrAnimation
            cycles={cycles}
            primers={analysis.primers}
            seqLength={analysis.length}
            seq={analysis.seq}
            onCompleted={setDone}
          />

          <Reveal className="card">
            <h2><span className="step-no">4</span>Nombre théorique de copies</h2>
            <div className="stats">
              <div className="stat big">
                <span>Après {done} cycle{done > 1 ? "s" : ""}</span>
                <strong className="num">{formatNumber(shownTotal)}</strong>
              </div>
              <div className="stat">
                <span>Formule</span>
                <strong className="formula">
                  N₀ × (1 + E)<sup>n</sup>
                </strong>
              </div>
              {result.exact !== null && done > 0 && (
                <div className="stat">
                  <span>Produits de taille exacte</span>
                  <strong>{formatNumber(result.exact)}</strong>
                </div>
              )}
            </div>
            <GrowthChart cycles={cycles} n0={n0} eff={eff} done={done} />
            {result.exact !== null && (
              <p className="hint">
                Les produits de taille exacte (limités par les deux amorces) n&apos;apparaissent
                qu&apos;au 3<sup>e</sup> cycle : 2<sup>n</sup> − 2n copies par molécule initiale.
              </p>
            )}
          </Reveal>
        </>
      )}
    </>
  );
}

function GrowthChart({ cycles, n0, eff, done }) {
  const W = 700;
  const H = 150;
  const max = Math.log10(copiesAfter(cycles, n0, eff).total) || 1;
  const bw = W / cycles;
  return (
    <svg viewBox={`0 0 ${W + 60} ${H + 30}`} className="growth" role="img" aria-label="Croissance du nombre de copies (échelle logarithmique)">
      {Array.from({ length: cycles }, (_, i) => {
        const n = i + 1;
        const v = Math.max(0.02, Math.log10(copiesAfter(n, n0, eff).total) / max);
        const h = v * H;
        return (
          <g key={n}>
            <rect
              x={50 + i * bw + 1}
              y={H - h}
              width={Math.max(1, bw - 2)}
              height={h}
              className={n <= done ? "bar on" : "bar"}
            />
            {(cycles <= 15 || n % 5 === 0) && (
              <text x={50 + i * bw + bw / 2} y={H + 16} textAnchor="middle" className="svg-note">
                {n}
              </text>
            )}
          </g>
        );
      })}
      <text x={0} y={12} className="svg-note">log₁₀</text>
      <text x={50 + W / 2} y={H + 28} textAnchor="middle" className="svg-note">cycles (échelle log)</text>
    </svg>
  );
}
