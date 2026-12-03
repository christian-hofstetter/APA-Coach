// Shared, Unicode-aware building blocks for parsing author names and citation
// tokens. JavaScript's \b, \w and [A-Za-z] are ASCII-only, so "Özdemir" has no
// word boundary before the "Ö" and "Jürgen" splits at the "ü". Every pattern
// here is a source string meant for a RegExp with the "u" flag.

// Lowercase name particles that may precede a surname: "von Goethe", "van der Berg".
// Only the lowercase forms: capitalised „Da", „Von" or „Do" start ordinary
// German sentences.
const PARTICLE = "(?:van\\s+de[nr]|van|von\\s+der|von|de\\s+la|della|del|dos|da|de|di|do|du|le|la|l'|al|binti|bin|bt)";

// A word character in the Unicode sense: letter, mark (combining accent) or digit.
const WORD_CHAR = "[\\p{L}\\p{M}\\p{N}_]";
// Start-of-word assertion, the Unicode replacement for a leading \b.
const WORD_START = `(?<!${WORD_CHAR})`;

// One capitalised surname, possibly hyphenated or with an apostrophe: "Müller",
// "Schäfer-Bauer", "O'Brien".
const SURNAME = "\\p{Lu}[\\p{L}\\p{M}'’-]+";
// A surname with an optional particle in front: "von Goethe".
const PARTICLE_SURNAME = `(?:${PARTICLE}\\s+)?${SURNAME}`;

// Author connectors in running text and inside parentheses: English "and" and
// "&" plus German „und".
const AUTHOR_AND = "(?:and|und|&)";

// The no-date token, both "n.d." and German „n. d.".
const NO_DATE = "n\\.\\s?d\\.";

// The not-yet-published token: „in Druck" and its wrong forms „im Druck",
// "in press", „In Druck" (citation-in-press flags those in the Body text).
const IN_PRESS = "[iI][nm]\\s+(?:[Dd]ruck|[Pp]ress)";

// Starts with a particle followed by a capitalised surname: "von Goethe".
const STARTS_WITH_PARTICLE_RE = new RegExp(`^${PARTICLE}\\s+\\p{Lu}`, "u");

// Normalises German „n. d." to "n.d." so citation and reference keys compare equal.
function normalizeNoDate(year) {
  return /^n\.\s?d\.$/.test(year) ? "n.d." : year;
}

// The date of a citation or Reference entry as a matching key: „n. d." becomes
// "n.d.", every form of „in Druck" becomes "in Druck", a year stays as it is.
function normalizeYear(year) {
  if (new RegExp(`^${IN_PRESS}$`, "u").test(year)) return "in Druck";
  return normalizeNoDate(year);
}

// Folds diacritics away (ä → a, Ö → O) for sort keys.
function stripDiacritics(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

module.exports = {
  PARTICLE,
  WORD_START,
  SURNAME,
  PARTICLE_SURNAME,
  AUTHOR_AND,
  NO_DATE,
  IN_PRESS,
  STARTS_WITH_PARTICLE_RE,
  normalizeNoDate,
  normalizeYear,
  stripDiacritics,
};
