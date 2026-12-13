// PCR calculation logic (pure, no React dependency)

const COMP = { A: "T", T: "A", G: "C", C: "G" };

export const MIN_LENGTH = 40;
export const MAX_LENGTH = 10000;

export function reverseComplement(seq) {
  let out = "";
  for (let i = seq.length - 1; i >= 0; i--) out += COMP[seq[i]];
  return out;
}

/** Cleans and validates the input (FASTA tolerated). */
export function parseSequence(raw) {
  const text = (raw || "")
    .split("\n")
    .filter((l) => !l.trim().startsWith(">"))
    .join("")
    .toUpperCase()
    .replace(/[\s\d]/g, "");

  if (!text) return { ok: false, code: "empty" };

  const invalid = [...new Set(text.replace(/[ATGC]/g, ""))];
  if (invalid.length) {
    return {
      ok: false,
      code: "invalid",
      chars: invalid.join(", "),
    };
  }
  if (text.length < MIN_LENGTH) {
    return {
      ok: false,
      code: "short",
      n: text.length,
      min: MIN_LENGTH,
    };
  }
  if (text.length > MAX_LENGTH) {
    return {
      ok: false,
      code: "long",
      n: text.length,
      max: MAX_LENGTH,
    };
  }
  return { ok: true, seq: text };
}

export function gcContent(seq) {
  let gc = 0;
  for (const c of seq) if (c === "G" || c === "C") gc++;
  return (gc / seq.length) * 100;
}

/** Tm: Wallace rule (< 14 nt), otherwise a %GC-based formula. */
export function meltingTemp(seq) {
  const n = seq.length;
  let gc = 0;
  for (const c of seq) if (c === "G" || c === "C") gc++;
  if (n < 14) return 2 * (n - gc) + 4 * gc;
  return 64.9 + (41 * (gc - 16.4)) / n;
}

function scorePrimer(p, target) {
  let score = Math.abs(meltingTemp(p) - target);
  const gc = gcContent(p);
  if (gc < 40 || gc > 60) score += 3;
  if (!/[GC]$/.test(p)) score += 2; // GC clamp at the 3' end
  if (/(.)\1{3,}/.test(p)) score += 2; // repeats
  return score;
}

function bestPrimer(template, target) {
  let best = null;
  for (let len = 18; len <= 25; len++) {
    const p = template.slice(0, len);
    const s = scorePrimer(p, target);
    if (!best || s < best.score) best = { seq: p, score: s };
  }
  return best.seq;
}

export function designPrimers(seq, targetTm = 60) {
  const forward = bestPrimer(seq, targetTm);
  const reverse = bestPrimer(reverseComplement(seq), targetTm);
  const info = (s, start, end) => ({
    seq: s,
    length: s.length,
    gc: gcContent(s),
    tm: meltingTemp(s),
    start,
    end,
  });
  const f = info(forward, 1, forward.length);
  const r = info(reverse, seq.length - reverse.length + 1, seq.length);
  const warnings = [];
  if (Math.abs(f.tm - r.tm) > 5)
    warnings.push("tm");
  for (const [name, p] of [["forward", f], ["reverse", r]]) {
    if (p.gc < 40 || p.gc > 60)
      warnings.push(`gc-${name}`);
  }
  return {
    forward: f,
    reverse: r,
    annealingTemp: Math.min(f.tm, r.tm) - 5,
    warnings,
  };
}

/**
 * Theoretical number of copies after n cycles.
 * total = N0 · (1+E)^n  (E = efficiency, 1 = 100 %)
 * Exact-length products (target) first appear at cycle 3,
 * ideal case: N0 · (2^n − 2n) for E = 1 and n ≥ 1.
 */
export function copiesAfter(n, n0 = 1, efficiency = 1) {
  const total = n0 * Math.pow(1 + efficiency, n);
  const exact = efficiency === 1 ? Math.max(0, n0 * (Math.pow(2, n) - 2 * n)) : null;
  return { total, exact };
}

export function formatNumber(x, locale = "en-US") {
  if (x < 1e6) return Math.round(x).toLocaleString(locale);
  const exp = Math.floor(Math.log10(x));
  const mant = x / Math.pow(10, exp);
  return `${mant.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} × 10^${exp}`;
}
