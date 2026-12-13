"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HelixArt from "./HelixArt";
import { useI18n } from "./I18nProvider";

export const TUTO_KEY = "pcr-sim-tuto-v1";

const ART = ["helix", "seq", "primers", "temps", "count"];

function Art({ kind, t }) {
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
        <span className="lbl f">{t.fwd}</span>
        <span className="lbl r">{t.rev}</span>
      </div>
    );
  if (kind === "temps")
    return (
      <div className="art-temps">
        <div><b>95°</b><span>{t.denat}</span></div>
        <div><b>58°</b><span>{t.anneal}</span></div>
        <div><b>72°</b><span>{t.ext}</span></div>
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
  const { t: dict, f } = useI18n();
  const t = dict.tuto;
  const STEPS = t.steps;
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
  const s = { ...STEPS[step], art: ART[step] };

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
        <button className="tuto-skip" onClick={close}>{t.skip}</button>

        <div className={`tuto-body ${dir > 0 ? "from-r" : "from-l"}`} key={step}>
          <div className="tuto-art"><Art kind={s.art} t={t} /></div>
          <h2 id="tuto-title">{s.title}</h2>
          <p>{s.text}</p>
        </div>

        <div className="dots" role="tablist" aria-label={t.progressAria}>
          {STEPS.map((_, i) => (
            <button
              key={i}
              className={`dot-btn ${i === step ? "on" : ""}`}
              aria-label={f(t.stepAria, { n: i + 1 })}
              aria-selected={i === step}
              onClick={() => go(i)}
            />
          ))}
        </div>

        <div className="tuto-actions">
          <button className="btn ghost" onClick={() => go(step - 1)} disabled={step === 0}>
            {t.back}
          </button>
          <button
            ref={primaryRef}
            className="btn primary"
            onClick={() => (step === last ? close() : go(step + 1))}
          >
            {step === last ? t.start : t.next}
          </button>
        </div>
      </div>
    </div>
  );
}
