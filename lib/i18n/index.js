import en from "./en";
import fr from "./fr";

export const locales = ["en", "fr"];
export const defaultLocale = "en";
export const localeLabels = { en: "EN", fr: "FR" };

const dictionaries = { en, fr };

export const hasLocale = (l) => Object.prototype.hasOwnProperty.call(dictionaries, l);
export const getDictionary = (l) => dictionaries[hasLocale(l) ? l : defaultLocale];

/** "{n} bp" + { n: 3 } -> "3 bp" */
export function fmt(str, vars = {}) {
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** URL of a locale (English is served at the root). */
export const localePath = (l) => (l === defaultLocale ? "/" : `/${l}`);
