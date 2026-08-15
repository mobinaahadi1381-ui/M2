/**
 * Normalizes Persian/Arabic text for robust, keyboard-layout-independent matching.
 * Handles the most common real-world causes of "search finds nothing" for Persian text:
 * - Arabic vs Persian Yeh/Kaf variants (ي/ك vs ی/ک) — very common when text is typed
 *   with an Arabic keyboard layout or copy-pasted from Arabic sources.
 * - Arabic diacritics (tashkeel) and the tatweel elongation character.
 * - Zero-width non-joiner (half-space) vs a regular space.
 * - Persian vs Latin digits.
 * - Extra/irregular whitespace and casing.
 */
export function normalizePersianText(input: unknown): string {
  if (input === null || input === undefined) return '';
  let s = String(input);

  s = s
    .replace(/\u064A/g, '\u06CC') // ي -> ی
    .replace(/\u0649/g, '\u06CC') // ى -> ی
    .replace(/\u0643/g, '\u06A9') // ك -> ک
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // diacritics + tatweel
    .replace(/[\u200C\u200F\u200E]/g, ' ') // ZWNJ / RTL / LTR marks -> space
    .replace(/[۰۱۲۳۴۵۶۷۸۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))) // Persian digits -> Latin
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}
