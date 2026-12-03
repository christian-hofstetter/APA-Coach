// The language of a Reference entry: German ("de"), English ("en") or null
// when the entry gives too little to tell (a one-word title, a bare URL).
//
// The language of the work decides which abbreviations are valid in the entry
// (ADR 0004): „Hrsg.", „Aufl." and „S." in German entries, „Eds.", „ed." and
// „pp." in English ones. Those abbreviations are removed before counting, so an
// English entry written with German abbreviations still reads as English.
//
// Deterministic word counting: the title, source and publisher after the
// year are scored by German and English function words (and a few words
// typical of psychology titles and journal names); umlauts and „ß" count for
// German. Author names are skipped because they say nothing about the work.

const GERMAN_WORDS = new Set([
  "der", "die", "das", "den", "dem", "des", "und", "oder", "für", "mit", "zur", "zum",
  "bei", "über", "auf", "aus", "ein", "eine", "einer", "eines", "einem", "einen", "ist",
  "sind", "nicht", "als", "wie", "sich", "durch", "unter", "nach", "vom", "im", "zu",
  "zwischen", "gegen", "ohne", "wird", "werden", "was", "wer", "bei", "sowie",
  "zeitschrift", "psychologie", "handbuch", "lehrbuch", "einführung", "grundlagen",
  "forschung", "verlag", "klinische", "studium",
]);

const ENGLISH_WORDS = new Set([
  "the", "of", "and", "for", "with", "on", "to", "from", "by", "is", "are", "among",
  "between", "toward", "towards", "into", "using", "its", "their", "how", "what", "why",
  "journal", "psychology", "handbook", "review", "press", "university", "research",
]);

// Abbreviations of both conventions, removed before scoring.
const ABBREVIATION_RE = /\((?:Hrsg|Eds?)\.\)|\d+\.\s*Aufl\.|\d+(?:st|nd|rd|th)\s+ed\.|(?<!\p{L})(?:S|pp?)\.\s*\d+(?:[–-]\d+)?/gu;

// Everything up to and including the „(Jahr)." after the authors.
const AUTHOR_YEAR_RE = /^[^(]*\((?:\d{4}[^)]*|n\.\s?d\.|in Druck|in press)\)\.?/iu;

function detectEntryLanguage(entryText) {
  const work = String(entryText)
    .replace(AUTHOR_YEAR_RE, " ")
    .replace(/https?:\/\/\S+/giu, " ")
    .replace(ABBREVIATION_RE, " ")
    // Editors' names after „In": "In H.-U. Wittchen & J. Hoyer (Hrsg.)".
    .replace(/\bIn\s+(?:\p{Lu}\.[\s-]*)+[^,(]*/gu, " ");

  let german = (work.match(/[äöüß]/giu) ?? []).length;
  let english = 0;
  for (const word of work.toLowerCase().match(/\p{L}+/gu) ?? []) {
    if (GERMAN_WORDS.has(word)) german += 1;
    if (ENGLISH_WORDS.has(word)) english += 1;
  }

  if (german === english) return null;
  return german > english ? "de" : "en";
}

module.exports = { detectEntryLanguage };
