// Logique de calcul de la PCR (pure, sans dépendance React)

const COMP = { A: "T", T: "A", G: "C", C: "G" };

export const MIN_LENGTH = 40;
export const MAX_LENGTH = 10000;

export function reverseComplement(seq) {
  let out = "";
  for (let i = seq.length - 1; i >= 0; i--) out += COMP[seq[i]];
  return out;
}

/** Nettoie et valide la saisie (FASTA toléré). */
export function parseSequence(raw) {
  const text = (raw || "")
    .split("\n")
    .filter((l) => !l.trim().startsWith(">"))
    .join("")
    .toUpperCase()
    .replace(/[\s\d]/g, "");

  if (!text) return { ok: false, error: "Saisissez une séquence d'ADN." };

  const invalid = [...new Set(text.replace(/[ATGC]/g, ""))];
  if (invalid.length) {
    return {
      ok: false,
      error: `Caractères non valides : ${invalid.join(", ")}. Seuls A, T, G et C sont acceptés.`,
    };
  }
  if (text.length < MIN_LENGTH) {
    return {
      ok: false,
      error: `Séquence trop courte (${text.length} pb). Minimum : ${MIN_LENGTH} pb.`,
    };
  }
  if (text.length > MAX_LENGTH) {
    return {
      ok: false,
      error: `Séquence trop longue (${text.length} pb). Maximum : ${MAX_LENGTH} pb.`,
    };
  }
  return { ok: true, seq: text };
}

export function gcContent(seq) {
  let gc = 0;
  for (const c of seq) if (c === "G" || c === "C") gc++;
  return (gc / seq.length) * 100;
}

/** Tm : règle de Wallace (< 14 nt), sinon formule basée sur le %GC. */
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
  if (!/[GC]$/.test(p)) score += 2; // agrafe GC en 3'
  if (/(.)\1{3,}/.test(p)) score += 2; // répétitions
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
    warnings.push("Les Tm des deux amorces diffèrent de plus de 5 °C.");
  for (const [name, p] of [["directe", f], ["inverse", r]]) {
    if (p.gc < 40 || p.gc > 60)
      warnings.push(`Amorce ${name} : %GC hors de la plage idéale 40–60 %.`);
  }
  return {
    forward: f,
    reverse: r,
    annealingTemp: Math.min(f.tm, r.tm) - 5,
    warnings,
  };
}

/**
 * Nombre théorique de copies après n cycles.
 * total = N0 · (1+E)^n  (E = efficacité, 1 = 100 %)
 * Produits de longueur exacte (cible) : apparaissent à partir du cycle 3,
 * dans le cas idéal : N0 · (2^n − 2n) pour E = 1 et n ≥ 1.
 */
export function copiesAfter(n, n0 = 1, efficiency = 1) {
  const total = n0 * Math.pow(1 + efficiency, n);
  const exact = efficiency === 1 ? Math.max(0, n0 * (Math.pow(2, n) - 2 * n)) : null;
  return { total, exact };
}

export function formatNumber(x) {
  if (x < 1e6) return Math.round(x).toLocaleString("fr-FR");
  const exp = Math.floor(Math.log10(x));
  const mant = x / Math.pow(10, exp);
  return `${mant.toFixed(2).replace(".", ",")} × 10^${exp}`;
}
