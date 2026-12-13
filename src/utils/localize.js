/**
 * Bilingual localization helper for KaamKhojo.
 * Extracts the strictly selected language (Hindi or English) from mixed strings like:
 * - "Tomorrow (कल से)" -> English: "Tomorrow", Hindi: "कल से"
 * - "राजमिस्त्री (Mason)" -> English: "Mason", Hindi: "राजमिस्त्री"
 * - "Daily Cash (रोजाना नकद)" -> English: "Daily Cash", Hindi: "रोजाना नकद"
 */
const HAS_DEVANAGARI = /[\u0900-\u097F]/;
const HAS_LATIN = /[A-Za-z]/;

export function localizeText(value, isHi) {
  if (!value || typeof value !== 'string') return value || '';
  const trimmed = value.trim();

  // Match "MainPart (ParenPart)"
  const parenMatch = trimmed.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const main = parenMatch[1].trim();
    const paren = parenMatch[2].trim();
    const mainIsHi = HAS_DEVANAGARI.test(main);
    const parenIsHi = HAS_DEVANAGARI.test(paren);
    const mainIsEn = HAS_LATIN.test(main) && !mainIsHi;
    const parenIsEn = HAS_LATIN.test(paren) && !parenIsHi;

    if (mainIsHi && parenIsEn) {
      return isHi ? main : paren;
    }
    if (mainIsEn && parenIsHi) {
      return isHi ? paren : main;
    }
  }

  // Handle inline Devanagari parentheticals inside longer titles:
  // e.g. "Rajmistri Required (राजमिस्त्री)" in English -> "Rajmistri Required"
  if (!isHi && HAS_DEVANAGARI.test(trimmed) && HAS_LATIN.test(trimmed)) {
    const withoutHiParens = trimmed
      .replace(/\s*\([^)]*[\u0900-\u097F][^)]*\)/g, '')
      .replace(/\s*\/\s*[\u0900-\u097F\s]+/g, '')
      .trim();
    if (withoutHiParens) return withoutHiParens;
  }

  // Handle slash-separated bilingual values like "मजदूर / बेलदार (Labour)"
  if (isHi && HAS_DEVANAGARI.test(trimmed) && HAS_LATIN.test(trimmed)) {
    const withoutEnParens = trimmed
      .replace(/\s*\([A-Za-z0-9\s/+-]+\)/g, '')
      .trim();
    if (withoutEnParens) return withoutEnParens;
  }

  return trimmed;
}

export function localizeDescription(job, isHi) {
  if (!job) return '';
  if (isHi) {
    return job.workDescriptionHi || job.workDescription || '';
  }
  return job.workDescription || job.workDescriptionHi || '';
}

/**
 * Formats a job's posted date cleanly in Hindi or English (e.g. "Posted Today", "2 days ago", "13 Dec 2026").
 */
export function formatPostedDate(dateValue, isHi = false) {
  if (!dateValue) {
    return isHi ? 'आज पोस्ट किया गया' : 'Posted Today';
  }
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    return isHi ? 'आज पोस्ट किया गया' : 'Posted Today';
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / (1000 * 60 * 60 * 24));

  const formattedDate = date.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  if (diffDays === 0) {
    return isHi ? `आज पोस्ट (${formattedDate})` : `Posted Today (${formattedDate})`;
  }
  if (diffDays === 1) {
    return isHi ? `कल पोस्ट (${formattedDate})` : `Posted Yesterday (${formattedDate})`;
  }
  if (diffDays > 1 && diffDays <= 7) {
    return isHi ? `${diffDays} दिन पहले (${formattedDate})` : `${diffDays} days ago (${formattedDate})`;
  }
  return isHi ? `पोस्ट: ${formattedDate}` : `Posted ${formattedDate}`;
}
