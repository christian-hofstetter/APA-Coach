// German in-text citation Rules (ticket #9): APA 7 with German terms (ADR 0004,
// docs/research/german-apa.md). Correct texts follow the examples of the
// Heidelberg (2020, HD) and Graz (2021, GZ) APA 7 guides; each Rule also gets a
// text with one planted error, asserted as exactly one Finding at its span.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

function ruleResult(text, id, listMode = "body") {
  const rule = check(text, listMode).rules.find((r) => r.id === id);
  assert.ok(rule, `Rule ${id} missing from the CheckResult`);
  return rule;
}

// The [start, end] span of `part` in `text` (the nth occurrence, default first).
function spanOf(text, part, nth = 1) {
  let index = -1;
  for (let i = 0; i < nth; i += 1) index = text.indexOf(part, index + 1);
  assert.ok(index >= 0, `"${part}" not in the test text`);
  return [index, index + part.length];
}

function assertNoFindings(text, id, listMode) {
  const rule = ruleResult(text, id, listMode);
  assert.deepEqual(rule.findings, [], `${id}: ${JSON.stringify(rule.findings.map((f) => f.text))}`);
  assert.equal(rule.status, "pass");
}

// Exactly one Finding of `kind`, on `part` of the text; returns it.
function assertOneFinding(text, id, kind, part, listMode) {
  const rule = ruleResult(text, id, listMode);
  assert.equal(rule.findings.length, 1, `${id}: ${JSON.stringify(rule.findings.map((f) => f.text))}`);
  const [finding] = rule.findings;
  assert.equal(finding.kind, kind);
  assert.deepEqual([finding.start, finding.end], spanOf(text, part));
  assert.equal(finding.text, part);
  assert.ok(finding.message.length > 0 && finding.howToFix.length > 0 && finding.example.length > 0);
  assert.equal(rule.status, "fail");
  return finding;
}

// ─── „&“ in parentheses, „und“ in running text ──────────────────────────────

const AMPERSAND_CORRECT = [
  "Schreiner und Tischler (2006) haben dem widersprochen.",
  "Dem ist widersprochen worden (Schreiner & Tischler, 2006).",
  "Konkrete Wörter werden besser behalten (vgl. Savin & Perchonock, 1965).",
].join("\n");

test("„&“ inside parentheses and „und“ in running text give no Findings (HD Fall 2a/2b)", () => {
  assertNoFindings(AMPERSAND_CORRECT, "citation-ampersand");
});

test("„und“ inside a parenthetical citation is a Finding on that citation, corrected to „&“", () => {
  const text = AMPERSAND_CORRECT.replace("(Schreiner & Tischler, 2006)", "(Schreiner und Tischler, 2006)");
  const finding = assertOneFinding(text, "citation-ampersand", "und-in-parentheses", "(Schreiner und Tischler, 2006)");
  assert.equal(finding.example, "(Schreiner & Tischler, 2006)");
});

test("English „and“ inside a parenthetical citation is flagged with „&“ as the correction", () => {
  const text = "Dem ist widersprochen worden (Schreiner and Tischler, 2006).";
  const finding = assertOneFinding(text, "citation-ampersand", "und-in-parentheses", "(Schreiner and Tischler, 2006)");
  assert.equal(finding.example, "(Schreiner & Tischler, 2006)");
});

test("„&“ in running text is a Finding on the author names, corrected to „und“", () => {
  const text = AMPERSAND_CORRECT.replace("Schreiner und Tischler (2006)", "Schreiner & Tischler (2006)");
  const finding = assertOneFinding(text, "citation-ampersand", "ampersand-in-running-text", "Schreiner & Tischler");
  assert.equal(finding.example, "Schreiner und Tischler");
});

test("„und“ between umlaut names inside parentheses is found at the right offset", () => {
  const text = "Erste Zeile.\nSchlaf hilft (Müller und Özdemir, 2020).";
  const finding = assertOneFinding(text, "citation-ampersand", "und-in-parentheses", "(Müller und Özdemir, 2020)");
  assert.equal(finding.example, "(Müller & Özdemir, 2020)");
});

// ─── et al. from three authors ──────────────────────────────────────────────

const ET_AL_CORRECT = [
  "Auch andere Autoren vertraten diese Auffassung (Wanek et al., 2009).",
  "Funke et al. (2013) haben die Richtlinien formuliert.",
  "Bei gleichen Erstautoren werden mehr Namen genannt (Rubin, Bowker et al., 2011; Rubin, Coplan et al., 2011).",
  "Zwei Autoren werden immer genannt (Schreiner & Tischler, 2006).",
].join("\n");

test("et al. from three authors and both names for two authors give no Findings (GZ, HD Fall 3a/3b)", () => {
  assertNoFindings(ET_AL_CORRECT, "citation-et-al");
});

test("three authors written out in parentheses are a Finding on the names, corrected to et al.", () => {
  const text = ET_AL_CORRECT.replace("(Wanek et al., 2009)", "(Wanek, Huber & Moser, 2009)");
  const finding = assertOneFinding(text, "citation-et-al", "all-authors", "Wanek, Huber & Moser");
  assert.equal(finding.example, "Wanek et al.");
});

test("three authors written out in running text are a Finding on the names, corrected to et al.", () => {
  const text = ET_AL_CORRECT.replace("Funke et al. (2013)", "Funke, Baumann und Reuschenbach (2013)");
  const finding = assertOneFinding(text, "citation-et-al", "all-authors", "Funke, Baumann und Reuschenbach");
  assert.equal(finding.example, "Funke et al.");
});

test("„u. a.“ instead of et al. is a Finding, corrected to et al.", () => {
  const text = ET_AL_CORRECT.replace("(Wanek et al., 2009)", "(Wanek u. a., 2009)");
  const finding = assertOneFinding(text, "citation-et-al", "u-a", "u. a.");
  assert.equal(finding.example, "et al.");
});

test("a malformed „et. al.“ is a Finding at exactly that span", () => {
  const text = ET_AL_CORRECT.replace("Funke et al. (2013)", "Funke et. al. (2013)");
  const finding = assertOneFinding(text, "citation-et-al", "malformed", "et. al.");
  assert.equal(finding.example, "et al.");
});

// ─── Page references with „S.“ ──────────────────────────────────────────────

const PAGE_CORRECT = [
  "… wird als „höchst heterogene Gruppe bezeichnet“ (Markos, 1999, S. 149).",
  "Das Beispiel stammt aus dem Lehrbuch von Mietzel (1975, S. 251).",
  "Der Wortausdruck des Schmerzes ersetzt das Schreien (Wittgenstein, 1984, S. 357).",
].join("\n");

test("page references with „S.“ give no Findings (GZ, HD)", () => {
  assertNoFindings(PAGE_CORRECT, "citation-page-format");
});

test("English „p.“ is a Finding on the page prefix, corrected to „S.“", () => {
  const text = PAGE_CORRECT.replace("(Markos, 1999, S. 149)", "(Markos, 1999, p. 149)");
  const finding = assertOneFinding(text, "citation-page-format", "page-prefix", "p.");
  assert.equal(finding.example, "S.");
});

test("English „pp.“ for a page range is a Finding, corrected to „S.“", () => {
  const text = PAGE_CORRECT.replace("Mietzel (1975, S. 251)", "Mietzel (1975, pp. 251–252)");
  const finding = assertOneFinding(text, "citation-page-format", "page-prefix", "pp.");
  assert.equal(finding.example, "S.");
});

test("„Seite“ written out is a Finding, corrected to „S.“", () => {
  const text = PAGE_CORRECT.replace("(Wittgenstein, 1984, S. 357)", "(Wittgenstein, 1984, Seite 357)");
  assertOneFinding(text, "citation-page-format", "page-prefix", "Seite");
});

// ─── No date: „n. d.“ ───────────────────────────────────────────────────────

const NO_DATE_CORRECT = [
  "Information stellt die APA auch online zur Verfügung (American Psychological Association, n. d.).",
  "Laut Deutsches Jugendinstitut (n. d.) ist das so.",
].join("\n");

test("„n. d.“ with a space gives no Findings", () => {
  assertNoFindings(NO_DATE_CORRECT, "citation-no-date");
});

test("English „n.d.“ without a space is a Finding, corrected to „n. d.“", () => {
  const text = NO_DATE_CORRECT.replace("Association, n. d.)", "Association, n.d.)");
  const finding = assertOneFinding(text, "citation-no-date", "wrong-form", "n.d.");
  assert.equal(finding.example, "n. d.");
});

test("„o. J.“ is a Finding, corrected to „n. d.“", () => {
  const text = NO_DATE_CORRECT.replace("Jugendinstitut (n. d.)", "Jugendinstitut (o. J.)");
  const finding = assertOneFinding(text, "citation-no-date", "wrong-form", "o. J.");
  assert.equal(finding.example, "n. d.");
});

test("initials „N. D.“ in a personal communication are not a no-date form", () => {
  assertNoFindings("Das bestätigte sie (N. D. Huber, persönliche Mitteilung, 3. März 2024).", "citation-no-date");
});

// ─── In press: „in Druck“ ───────────────────────────────────────────────────

const IN_PRESS_CORRECT = [
  "Diese Befunde sind neu (Schäfer, in Druck).",
  "Özdemir (in Druck) bestätigt das.",
].join("\n");

test("„in Druck“ gives no Findings (HD, BA)", () => {
  assertNoFindings(IN_PRESS_CORRECT, "citation-in-press");
});

test("English „in press“ in a citation is a Finding, corrected to „in Druck“", () => {
  const text = IN_PRESS_CORRECT.replace("(Schäfer, in Druck)", "(Schäfer, in press)");
  const finding = assertOneFinding(text, "citation-in-press", "wrong-form", "in press");
  assert.equal(finding.example, "in Druck");
});

test("„im Druck“ is a Finding, corrected to „in Druck“", () => {
  const text = IN_PRESS_CORRECT.replace("Özdemir (in Druck)", "Özdemir (im Druck)");
  assertOneFinding(text, "citation-in-press", "wrong-form", "im Druck");
});

test("„im Druck“ in an ordinary parenthesis is not a citation", () => {
  assertNoFindings("Das Buch (es ist gerade im Druck) erscheint bald.", "citation-in-press");
});

// ─── Personal communication: „persönliche Mitteilung“ with a German date ────

const PERSONAL_BODY = [
  "Die Daten wurden noch nicht veröffentlicht (J. A. Müller, persönliche Mitteilung, 3. März 2024).",
  "S. Weber (persönliche Mitteilung, 15. Januar 2023) bestätigte den Befund (Gutmann, 2017).",
];
const PERSONAL_REFERENCES = ["Gutmann, P. (2017). Ein Buch. Hogrefe."];
const withReferences = (body, references) => [...body, "Literaturverzeichnis", ...references].join("\n");

test("personal communications with initials and a German date, not in the Reference list, give no Findings (GÖ)", () => {
  assertNoFindings(withReferences(PERSONAL_BODY, PERSONAL_REFERENCES), "personal-communication");
});

test("English „personal communication“ is a Finding on the phrase, corrected to „persönliche Mitteilung“", () => {
  const text = PERSONAL_BODY[0].replace("persönliche Mitteilung", "personal communication");
  const finding = assertOneFinding(text, "personal-communication", "english-phrase", "personal communication");
  assert.equal(finding.example, "persönliche Mitteilung");
});

test("an English date in a personal communication is a Finding on the citation", () => {
  const text = PERSONAL_BODY[0].replace("3. März 2024", "March 3, 2024");
  assertOneFinding(text, "personal-communication", "date",
    "(J. A. Müller, persönliche Mitteilung, March 3, 2024)");
});

test("a personal communication without initials is a Finding on the citation", () => {
  const text = PERSONAL_BODY[0].replace("J. A. Müller", "Müller");
  assertOneFinding(text, "personal-communication", "initials", "(Müller, persönliche Mitteilung, 3. März 2024)");
});

test("a personal communication that also appears in the Reference list is a Finding on that Reference entry", () => {
  const entry = "Müller, J. A. (2024). Persönliche Mitteilung per E-Mail.";
  const text = withReferences(PERSONAL_BODY, [...PERSONAL_REFERENCES, entry]);
  const finding = assertOneFinding(text, "personal-communication", "in-reference-list", entry, undefined);
  assert.match(finding.message, /Literaturverzeichnis/);
});

// ─── Secondary citations: „zitiert nach“ ────────────────────────────────────

const SECONDARY_CORRECT = [
  "Das Lernen wird so erklärt (Reiner, 1957, zitiert nach Brandl, 2014, S. 3).",
  "Ausubel (1960, zit. nach Mietzel, 1975, S. 251) beschreibt das.",
].join("\n");

test("„zitiert nach“ and „zit. nach“ give no Findings (GZ, HD)", () => {
  assertNoFindings(SECONDARY_CORRECT, "secondary-citations");
});

// ─── Multiple sources: semicolons, alphabetical order ───────────────────────

const MULTIPLE_CORRECT = [
  "Konkrete Wörter werden besser behalten (Jacoby, 1983a, 1983b; Paivio, 1971; Savin & Perchonock, 1965).",
  "Mehrere Befunde stützen das (vgl. Gutmann, 2017; Özdemir, 2019; Wanek et al., 2009).",
  "Auch hier gilt die Regel (Markos, 1999, S. 149; Traxel, 1974, S. 15).",
].join("\n");

test("sources separated by semicolons in alphabetical order give no Findings (GZ, HD Fall 4b)", () => {
  assertNoFindings(MULTIPLE_CORRECT, "citation-multiple-sources");
  assertNoFindings(MULTIPLE_CORRECT, "citation-alphabetical-order");
});

test("sources separated by a comma are a Finding on the citation, corrected to semicolons", () => {
  const text = MULTIPLE_CORRECT.replace("(Markos, 1999, S. 149; Traxel, 1974, S. 15)", "(Markos, 1999, Traxel, 1974)");
  const finding = assertOneFinding(text, "citation-multiple-sources", "comma-separated", "(Markos, 1999, Traxel, 1974)");
  assert.equal(finding.example, "(Markos, 1999; Traxel, 1974)");
});

test("sources out of alphabetical order are a Finding on the citation, with the sorted order as the example", () => {
  const text = MULTIPLE_CORRECT.replace("(vgl. Gutmann, 2017; Özdemir, 2019; Wanek et al., 2009)", "(vgl. Özdemir, 2019; Gutmann, 2017; Wanek et al., 2009)");
  const finding = assertOneFinding(text, "citation-alphabetical-order", "order", "(vgl. Özdemir, 2019; Gutmann, 2017; Wanek et al., 2009)");
  assert.equal(finding.example, "(vgl. Gutmann, 2017; Özdemir, 2019; Wanek et al., 2009)");
});

test("umlauts sort as their base letter: Özdemir before Paivio", () => {
  assertNoFindings("Das ist bekannt (Özdemir, 2019; Paivio, 1971).", "citation-alphabetical-order");
});

// ─── Year suffixes (2020a, 2020b) ───────────────────────────────────────────

const SUFFIX_BODY = ["Jacoby hat das gezeigt (Jacoby, 1983a, 1983b).", "Später bestätigt (Müller et al., 2020b)."];
const SUFFIX_REFERENCES = [
  "Jacoby, L. L. (1983a). Remembering the data. Journal of Verbal Learning and Verbal Behavior, 22(5), 485–508.",
  "Jacoby, L. L. (1983b). Perceptual enhancement. Journal of Experimental Psychology, 9(1), 21–38.",
  "Müller, J., Schäfer, B., & Weber, S. (2020a). Erster Titel. Hogrefe.",
  "Müller, J., Schäfer, B., & Weber, S. (2020b). Zweiter Titel. Hogrefe.",
];

test("year suffixes that match the Reference list give no Findings (HD Fall 4a)", () => {
  assertNoFindings(withReferences(SUFFIX_BODY, SUFFIX_REFERENCES), "citation-year-suffix");
});

test("a year suffix with no matching Reference entry is a Finding on that citation", () => {
  const text = withReferences(SUFFIX_BODY, SUFFIX_REFERENCES.filter((entry) => !entry.includes("2020b")));
  assertOneFinding(text, "citation-year-suffix", "no-matching-reference", "Müller et al., 2020b");
});

// ─── Comma between author and year ──────────────────────────────────────────

test("citations with a comma between author and year give no Findings", () => {
  assertNoFindings(PAGE_CORRECT, "citation-comma");
});

test("a missing comma between author and year is a Finding on the citation", () => {
  const text = PAGE_CORRECT.replace("(Markos, 1999, S. 149)", "(Markos 1999, S. 149)");
  const finding = assertOneFinding(text, "citation-comma", "missing-comma", "(Markos 1999, S. 149)");
  assert.equal(finding.example, "(Markos, 1999, S. 149)");
});

test("all correct guide examples together give no Finding from any in-text citation Rule", () => {
  const text = [AMPERSAND_CORRECT, ET_AL_CORRECT, PAGE_CORRECT, NO_DATE_CORRECT, IN_PRESS_CORRECT,
    ...PERSONAL_BODY, MULTIPLE_CORRECT, ...SUFFIX_BODY, SECONDARY_CORRECT].join("\n");
  // With listMode "body" only the in-text citation Rules (and the Markdown Rule) run.
  assert.deepEqual(check(text, "body").findings.map((f) => `${f.ruleId}: ${f.text}`), []);
});

test("English „as cited in“ is a Finding on the phrase, corrected to „zitiert nach“", () => {
  const text = SECONDARY_CORRECT.replace("zitiert nach", "as cited in");
  const finding = assertOneFinding(text, "secondary-citations", "english-phrase", "as cited in");
  assert.equal(finding.example, "zitiert nach");
});
