import { toNumber } from "./logic.js";

const LOCALE_BY_LANG = { es: "es-ES", en: "en-GB", ca: "ca-ES" };

/** BCP-47 locale used for numbers. */
export function localeTagFor(lang, hassLocale, override) {
  if ((!override || override === "auto") && typeof hassLocale === "string" && hassLocale) {
    return hassLocale;
  }
  return LOCALE_BY_LANG[lang] || "en-GB";
}

/** Format a number with a fixed number of decimals. */
export function formatNumber(value, localeTag, digits = 0) {
  const num = toNumber(value);
  if (num === null) return "—";
  const min = Math.max(0, digits);
  const max = Math.max(min, digits);
  try {
    return new Intl.NumberFormat(localeTag, {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    }).format(num);
  } catch {
    const factor = 10 ** max;
    return String(Math.round(num * factor) / factor);
  }
}
