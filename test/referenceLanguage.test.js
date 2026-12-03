// Reference entry language and the German APA 6 leftovers (ticket #10, ADR 0004).
// Entries follow the APA 7 examples of the Heidelberg (2020) and Graz (2021)
// guides cited in docs/research/german-apa.md.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

const ruleOf = (text, id) => check(text, "referenceList").rules.find((rule) => rule.id === id);
const spans = (text, rule) => rule.findings.map(({ start, end }) => text.slice(start, end));

// German entries with German abbreviations.
const DE_CHAPTER = "Wittchen, H.-U., & Hoyer, J. (2011). Was ist Klinische Psychologie? Definitionen, Konzepte und Modelle. In H.-U. Wittchen & J. Hoyer (Hrsg.), Klinische Psychologie und Psychotherapie (2. Aufl., S. 3–25). Springer.";
const DE_BOOK = "Zimbardo, P. G., & Gerrig, R. J. (2008). Psychologie (18. Aufl.). Pearson Studium.";
// English entries with English abbreviations.
const EN_CHAPTER = "Baddeley, A. D. (2000). Short-term and working memory. In E. Tulving & F. I. M. Craik (Eds.), The Oxford handbook of memory (pp. 77–92). Oxford University Press.";
const EN_BOOK = "Field, A. (2013). Discovering statistics using IBM SPSS statistics (4th ed.). Sage.";
// The same English entries with German abbreviations (Graz: German everywhere).
const EN_CHAPTER_DE_ABBR = "Baddeley, A. D. (2000). Short-term and working memory. In E. Tulving & F. I. M. Craik (Hrsg.), The Oxford handbook of memory (S. 77–92). Oxford University Press.";
const EN_BOOK_DE_ABBR = "Field, A. (2013). Discovering statistics using IBM SPSS statistics (4. Aufl.). Sage.";

const ABBREVIATIONS = "reference-abbreviation-convention";

test("a mixed German/English list with language-matched abbreviations gives no Findings", () => {
  const text = [EN_CHAPTER, EN_BOOK, DE_CHAPTER, DE_BOOK].join("\n");
  const result = check(text, "referenceList");
  const rule = result.rules.find((r) => r.id === ABBREVIATIONS);
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
  assert.deepEqual(result.findings, []);
});

test("„Hrsg.“ in one English entry and „Eds.“ in another is the mixing Finding", () => {
  const text = [EN_CHAPTER_DE_ABBR, DE_BOOK, EN_CHAPTER.replace("Baddeley, A. D. (2000)", "Craik, F. I. M. (2002)")].join("\n");
  const rule = ruleOf(text, ABBREVIATIONS);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Hrsg.", "S. 77–92"]);
  assert.deepEqual(rule.findings.map((f) => f.kind), ["mixed", "mixed"]);
  assert.deepEqual(rule.findings.map((f) => f.example), ["Eds.", "pp. 77–92"]);
  assert.match(rule.findings[0].message, /mischt/);
});

test("German abbreviations in every entry, English ones included, give no Findings (Graz)", () => {
  const text = [EN_CHAPTER_DE_ABBR, EN_BOOK_DE_ABBR, DE_CHAPTER, DE_BOOK].join("\n");
  const rule = ruleOf(text, ABBREVIATIONS);
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("the less used convention among English entries is flagged, with the matching correction", () => {
  const text = [EN_CHAPTER, EN_BOOK_DE_ABBR, "Hasselhorn, M., & Gold, A. (2017). Pädagogische Psychologie (4. Aufl.). Kohlhammer."].join("\n");
  const rule = ruleOf(text, ABBREVIATIONS);
  assert.deepEqual(spans(text, rule), ["4. Aufl."]);
  assert.equal(rule.findings[0].example, "4th ed.");
});

test("an English abbreviation in a German entry is a Finding even without any mixing", () => {
  const text = DE_CHAPTER.replace("(Hrsg.)", "(Eds.)");
  const rule = ruleOf(text, ABBREVIATIONS);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Eds."]);
  assert.equal(rule.findings[0].kind, "english-in-german-entry");
  assert.equal(rule.findings[0].example, "Hrsg.");
  assert.match(rule.findings[0].message, /deutsch/);
});

test("a Finding in an entry wrapped over two lines is positioned on its line", () => {
  const second = "Baddeley, A. D. (2000). Short-term and working memory. In E. Tulving & F. I. M. Craik";
  const text = ["Literaturverzeichnis", EN_BOOK, second, "(Hrsg.), The Oxford handbook of memory (pp. 77–92). Oxford University Press."].join("\n");
  const rule = check(text).rules.find((r) => r.id === ABBREVIATIONS);
  const [finding] = rule.findings;
  const start = text.indexOf("Hrsg.");
  assert.deepEqual([finding.start, finding.end], [start, start + 5]);
  assert.equal(rule.findings.length, 1);
});

const LOCATION = "reference-publisher-location";

test("APA 7 entries without a publisher location pass, titles with a subtitle colon included", () => {
  const text = [
    EN_CHAPTER,
    DE_CHAPTER,
    "Kanning, U. P. (2019). Standards der Personaldiagnostik: Personalauswahl professionell gestalten (2. Aufl.). Hogrefe.",
    "Margraf, J. (2009). Lehrbuch der Verhaltenstherapie: Band 1. Springer. https://doi.org/10.1007/978-3-540-79541-4",
    "Müller, A., & Schäfer, B. (2020). Schlaf und Gedächtnis: Eine Übersicht. Zeitschrift für Psychologie, 12(3), 45–67.",
  ].join("\n");
  const rule = ruleOf(text, LOCATION);
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("a publisher location in APA 6 style is a Finding at „Ort: Verlag“", () => {
  const text = [
    "Kanning, U. P. (2019). Standards der Personaldiagnostik (2. Aufl.). Göttingen: Hogrefe.",
    "Wittchen, H.-U., & Hoyer, J. (Hrsg.). (2011). Klinische Psychologie und Psychotherapie. Berlin: Springer. https://doi.org/10.1007/978-3-642-13018-2",
    "American Psychological Association. (2020). Publication manual of the American Psychological Association (7th ed.). Washington, DC: American Psychological Association.",
  ].join("\n");
  const rule = ruleOf(text, LOCATION);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Göttingen: Hogrefe", "Berlin: Springer", "Washington, DC: American Psychological Association"]);
  assert.deepEqual(rule.findings.map((f) => f.example), ["Hogrefe", "Springer", "American Psychological Association"]);
  assert.match(rule.findings[0].message, /Verlagsort/);
});

const ACCESS = "reference-access-phrase";

test("online sources in APA 7 form, with or without „Abgerufen am … von“, pass", () => {
  const text = [
    "Statistisches Bundesamt. (2020). Bevölkerung nach Altersgruppen. https://www.destatis.de/DE/Themen/bevoelkerung.html",
    "Weltgesundheitsorganisation. (2021, 8. Oktober). Depression. Abgerufen am 12. Mai 2022, von https://www.who.int/news-room/fact-sheets/detail/depression",
  ].join("\n");
  const rule = ruleOf(text, ACCESS);
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("„Zugriff am …“ and „Verfügbar unter“ are Findings at exactly those phrases", () => {
  const text = [
    "Statistisches Bundesamt. (2020). Bevölkerung nach Altersgruppen. Zugriff am 12.05.2022. Verfügbar unter https://www.destatis.de/DE/Themen/bevoelkerung.html",
    "Weltgesundheitsorganisation. (2021). Depression. Verfügbar unter: https://www.who.int/news-room/fact-sheets/detail/depression [Zugriff am 3. März 2022]",
  ].join("\n");
  const rule = ruleOf(text, ACCESS);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Zugriff am 12.05.2022.", "Verfügbar unter", "Verfügbar unter:", "[Zugriff am 3. März 2022]"]);
  assert.deepEqual(rule.findings.map((f) => f.kind), ["access-date", "available-under", "available-under", "access-date"]);
  assert.match(rule.findings[0].message, /APA-6-Stil/);
});
