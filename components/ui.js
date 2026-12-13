"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

/** Apparition douce au défilement. */
export function Reveal({ children, as: Tag = "section", className = "", delay = 0, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`${className} reveal ${visible ? "in" : ""}`}
      style={{ "--delay": `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Valeur numérique qui glisse vers sa nouvelle valeur. */
export function useTween(target, duration = 650) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const valRef = useRef(target);

  useEffect(() => {
    if (reduced()) {
      valRef.current = target;
      setValue(target);
      return;
    }
    const from = valRef.current;
    fromRef.current = from;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * eased;
      valRef.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function CountUp({ value, decimals = 0, suffix = "" }) {
  const v = useTween(value);
  const { t } = useI18n();
  return (
    <span>
      {v.toLocaleString(t.numberLocale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}
