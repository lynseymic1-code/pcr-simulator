"use client";

import { useMemo, useState } from "react";
import PcrAnimation from "./PcrAnimation";
import { Reveal, CountUp, useTween } from "./ui";
import { useI18n } from "./I18nProvider";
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
  const { t, locale, f } = useI18n();
  const A = t.analysis;
  const C = t.copies;
  const errText = (p) => f(t.seq.errors[p.code], { chars: p.chars, n: p.n, min: p.min, max: p.max });
  const warnText = (w) => (w === "tm" ? A.warnTm : w === "gc-forward" ? A.warnGcForward : A.warnGcReverse);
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
        <h2><span className="step-no">1</span>{t.seq.title}</h2>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          spellCheck={false}
          rows={5}
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          aria-label={t.seq.aria}
          aria-invalid={!parsed.ok}
          placeholder={t.seq.placeholder}
        />
        <div className="row">
          <button className="btn soft" onClick={() => setRaw(EXAMPLE)}>{t.seq.example}</button>
          <button className="btn ghost" onClick={() => setRaw("")}>{t.seq.clear}</button>
        </div>
        {!parsed.ok && raw.trim() !== "" && <p className="error">⚠ {errText(parsed)}</p>}
        {!parsed.ok && raw.trim() === "" && <p className="hint">{errText(parsed)}</p>}
        {parsed.ok && <p className="ok" aria-live="polite"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="tick" d="M5 12.5l4.5 4.5L19 7" /></svg> {f(t.seq.valid, { n: parsed.seq.length })}</p>}
      </Reveal>

      {analysis && (
        <>
          <Reveal className="card">
            <h2><span className="step-no">2</span>{A.title}</h2>
            <div className="stats">
              <div className="stat">
                <span>{A.length}</span>
                <strong><CountUp value={analysis.length} suffix={` ${A.bp}`} /></strong>
              </div>
              <div className="stat">
                <span>%GC</span>
                <strong><CountUp value={analysis.gc} decimals={1} suffix=" %" /></strong>
              </div>
              <div className="stat">
                <span>{A.productTm}</span>
                <strong>
                  <CountUp value={81.5 + 0.41 * analysis.gc - 675 / analysis.length} decimals={1} suffix=" °C" />
                </strong>
              </div>
              <div className="stat">
                <span>{A.annealing}</span>
                <strong><CountUp value={analysis.primers.annealingTemp} decimals={1} suffix=" °C" /></strong>
              </div>
            </div>

            <div className="primer-cards">
              {[[A.forwardPrimer, "fwd", analysis.primers.forward], [A.reversePrimer, "rev", analysis.primers.reverse]].map(([name, k, p]) => (
                <div key={k} className={`primer-card ${k}`}>
                  <div className="pc-head"><span className={`dot ${k}`} /> {name}<em>5&apos; → 3&apos;</em></div>
                  <div className="mono pc-seq">{p.seq}</div>
                  <div className="pc-meta"><span>{p.length} nt</span><span>{p.gc.toFixed(0)} % GC</span><span>Tm {p.tm.toFixed(1)} °C</span></div>
                </div>
              ))}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{A.thPrimer}</th>
                    <th>{A.thSeq}</th>
                    <th>{A.thLen}</th>
                    <th>%GC</th>
                    <th>Tm</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><span className="dot fwd" /> {A.forwardPrimer}</td>
                    <td className="mono">{analysis.primers.forward.seq}</td>
                    <td>{analysis.primers.forward.length}</td>
                    <td>{analysis.primers.forward.gc.toFixed(0)} %</td>
                    <td>{analysis.primers.forward.tm.toFixed(1)} °C</td>
                  </tr>
                  <tr>
                    <td><span className="dot rev" /> {A.reversePrimer}</td>
                    <td className="mono">{analysis.primers.reverse.seq}</td>
                    <td>{analysis.primers.reverse.length}</td>
                    <td>{analysis.primers.reverse.gc.toFixed(0)} %</td>
                    <td>{analysis.primers.reverse.tm.toFixed(1)} °C</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {analysis.primers.warnings.map((w) => (
              <p key={w} className="warn">⚠ {warnText(w)}</p>
            ))}

            <details>
              <summary>{A.showSeq}</summary>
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
                {A.revNote}{" "}
                <span className="mono">{reverseComplement(analysis.seq.slice(-analysis.primers.reverse.length))}</span>
              </p>
            </details>

            <div className="params">
              <label>
                {A.cycles} <strong>{cycles}</strong>
                <input
                  type="range"
                  min={1}
                  max={35}
                  value={cycles}
                  onChange={(e) => setCycles(Number(e.target.value))}
                />
              </label>
              <label>
                {A.startCopies}
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={n0}
                  onChange={(e) => setN0(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <label>
                {A.efficiency} <strong>{effPct} %</strong>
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
            <h2><span className="step-no">4</span>{C.title}</h2>
            <div className="stats">
              <div className="stat big">
                <span>{f(done === 1 ? C.afterOne : C.afterMany, { n: done })}</span>
                <strong className="num">{formatNumber(shownTotal, locale)}</strong>
              </div>
              <div className="stat">
                <span>{C.formula}</span>
                <strong className="formula">
                  N₀ × (1 + E)<sup>n</sup>
                </strong>
              </div>
              {result.exact !== null && done > 0 && (
                <div className="stat">
                  <span>{C.exact}</span>
                  <strong>{formatNumber(result.exact, locale)}</strong>
                </div>
              )}
            </div>
            <GrowthChart cycles={cycles} n0={n0} eff={eff} done={done} />
            {result.exact !== null && (
              <p className="hint">
                {C.exactNote}
              </p>
            )}
          </Reveal>
        </>
      )}
    </>
  );
}

function GrowthChart({ cycles, n0, eff, done }) {
  const { t } = useI18n();
  const W = 700;
  const H = 150;
  const max = Math.log10(copiesAfter(cycles, n0, eff).total) || 1;
  const bw = W / cycles;
  return (
    <svg viewBox={`0 0 ${W + 60} ${H + 30}`} className="growth" role="img" aria-label={t.copies.chartAria}>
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
      <text x={50 + W / 2} y={H + 28} textAnchor="middle" className="svg-note">{t.copies.chartAxis}</text>
    </svg>
  );
}
