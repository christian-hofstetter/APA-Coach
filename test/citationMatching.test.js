// Matching in-text citations to the Reference list (ticket #13): citations with
// no Reference entry, Reference entries never cited, and the quotation marks
// around a title that stands in for a missing author. Mixed German/English
// papers, umlaut names, „n. d.“ and „in Druck“ years.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

function rule(text, id) {
  const result = check(text).rules.find((r) => r.id === id);
  assert.ok(result, `Rule ${id} missing from the CheckResult`);
  return result;
}

function pasted(body, references) {
  return [body, "Literaturverzeichnis", ...references].join("\n");
}

function spanOf(text, part) {
  const index = text.indexOf(part);
  assert.ok(index >= 0, `"${part}" not in the test text`);
  return [index, index + part.length];
}

function noFindings(text, id) {
  const result = rule(text, id);
  assert.deepEqual(result.findings.map((f) => f.text), [], id);
  assert.equal(result.status, "pass");
}

function onlyFinding(text, id, kind, part) {
  const result = rule(text, id);
  assert.equal(result.findings.length, 1, `${id}: ${JSON.stringify(result.findings.map((f) => f.text))}`);
  const [finding] = result.findings;
  assert.equal(finding.kind, kind);
  assert.deepEqual([finding.start, finding.end], spanOf(text, part));
  assert.equal(finding.text, part);
  assert.ok(finding.message.length > 0 && finding.howToFix.length > 0 && finding.example.length > 0);
  assert.equal(result.status, "fail");
  return finding;
}

const MUELLER = "Müller, A., & Özdemir, B. (2020). Schlaf und Gedächtnis. Zeitschrift für Psychologie, 12(3), 45–67.";
const SCHAEFER = "Schäfer, C. (in Druck). Lernen im Schlaf. Hogrefe.";
const WEBER = "Weber, D. (n. d.). Gedächtnistraining. https://example.org/gedaechtnis";
const SMITH = "Smith, J. (2019). Sleep and memory consolidation. Journal of Sleep Research, 28(2), 1–9.";

const BODY = [
  "Schlaf festigt Gedächtnisinhalte (Müller & Özdemir, 2020, S. 4).",
  "Schäfer (in Druck) bestätigt das, ebenso frühere Arbeiten (Weber, n. d.; vgl. Smith, 2019).",
].join("\n");

const CORRECT = pasted(BODY, [MUELLER, SCHAEFER, SMITH, WEBER]);

test("every citation of a mixed German/English paper matches its Reference entry and vice versa", () => {
  noFindings(CORRECT, "unmatched-citations");
  noFindings(CORRECT, "uncited-references");
});

test("„(Müller & Özdemir, 2020, S. 4)“ matches „Müller, A., & Özdemir, B. (2020).“", () => {
  const text = pasted("Schlaf festigt Gedächtnisinhalte (Müller & Özdemir, 2020, S. 4).", [MUELLER]);
  noFindings(text, "unmatched-citations");
  noFindings(text, "uncited-references");
});

test("a citation with no Reference entry is one Finding on that citation", () => {
  const text = CORRECT.replace("(Weber, n. d.; vgl. Smith, 2019)", "(Weber, n. d.; vgl. Smith, 2019; Krause, 2018)");
  const finding = onlyFinding(text, "unmatched-citations", "no-reference", "Krause, 2018");
  assert.match(finding.message, /Literaturverzeichnis/);
});

test("a narrative citation with no Reference entry is one Finding on the name and year", () => {
  const text = pasted(BODY, [MUELLER, SMITH, WEBER]);
  onlyFinding(text, "unmatched-citations", "no-reference", "Schäfer (in Druck)");
});

test("a citation whose author is listed with another year is a year-mismatch Finding", () => {
  const text = CORRECT.replace("(Müller & Özdemir, 2020, S. 4)", "(Müller & Özdemir, 2021, S. 4)");
  const finding = onlyFinding(text, "unmatched-citations", "year-mismatch", "Müller & Özdemir, 2021, S. 4");
  assert.match(finding.message, /2020/);
});

test("an uncited Reference entry is one Finding on its authors and year", () => {
  const krause = "Krause, E. (2018). Ein nie zitiertes Buch. Springer.";
  const text = pasted(BODY, [krause, MUELLER, SCHAEFER, SMITH, WEBER]);
  onlyFinding(text, "uncited-references", "not-cited", "Krause, E. (2018)");
});

test("a Reference entry „(in Druck)“ is its own entry, not part of the one before", () => {
  const text = pasted("Schlaf festigt Gedächtnisinhalte (Müller & Özdemir, 2020, S. 4).", [MUELLER, SCHAEFER]);
  const result = check(text);
  assert.equal(result.referenceGroups.length, 2);
  onlyFinding(text, "uncited-references", "not-cited", "Schäfer, C. (in Druck)");
});

test("an English „(in press)“ Reference entry is its own entry and matches „(in press)“ citations", () => {
  const smithInPress = "Smith, J. (in press). Sleep spindles. Journal of Sleep Research.";
  const text = pasted("Spindles matter (Smith, in press). Memory too (Müller & Özdemir, 2020).", [MUELLER, smithInPress]);
  assert.equal(check(text).referenceGroups.length, 2);
  noFindings(text, "unmatched-citations");
  noFindings(text, "uncited-references");
});

test("personal communications are never reported as missing from the Reference list", () => {
  const body = [
    "Das bestätigte auch ein Gespräch (J. A. Krause, persönliche Mitteilung, 3. März 2024; Müller & Özdemir, 2020).",
    "J. A. Krause (persönliche Mitteilung, 4. März 2024) ergänzte das.",
    "So auch E. Lang (personal communication, 5. März 2024).",
  ].join("\n");
  const text = pasted(body, [MUELLER]);
  noFindings(text, "unmatched-citations");
  noFindings(text, "uncited-references");
});

test("a personal communication wrongly in the Reference list is not also reported as uncited", () => {
  const body = "Das bestätigte ein Gespräch (J. A. Krause, persönliche Mitteilung, 3. März 2024) und eine Studie (Müller & Özdemir, 2020).";
  const text = pasted(body, ["Krause, J. A. (2024). Gespräch über Schlaf.", MUELLER]);
  noFindings(text, "uncited-references");
  assert.equal(rule(text, "personal-communication").findings.length, 1);
});

test("in a secondary citation only the source that was read must be in the Reference list", () => {
  const brandl = "Brandl, K. (2014). Methoden der Psychologie. Springer.";
  const text = pasted("Das gilt seit langem (Reiner, 1957, zitiert nach Brandl, 2014, S. 3).", [brandl]);
  noFindings(text, "unmatched-citations");
  noFindings(text, "uncited-references");
  const missing = pasted("Das gilt seit langem (Reiner, 1957, zitiert nach Brandl, 2014, S. 3).", [MUELLER]);
  onlyFinding(missing, "unmatched-citations", "no-reference", "Brandl, 2014, S. 3");
});

// ─── Titles in citations of works with no author ────────────────────────────

const NO_AUTHOR_ARTICLE = "Schlafmangel bei Studierenden. (2021). Psychologie Heute, 48(3), 12–15.";
const NO_AUTHOR_BOOK = "Handbuch der Schlafforschung. (2018). Hogrefe.";
const GROUP_AUTHOR = "Bundesministerium für Bildung und Forschung. (2020). Bildungsbericht 2020. https://www.bmbf.de/bildungsbericht";

test("a quoted title of an article with no author gives no Finding, German or English quotes", () => {
  for (const quoted of ["„Schlafmangel bei Studierenden“", "\"Schlafmangel bei Studierenden\""]) {
    const text = pasted(`Viele schlafen zu wenig (${quoted}, 2021).`, [NO_AUTHOR_ARTICLE]);
    noFindings(text, "citation-title-format");
    noFindings(text, "unmatched-citations");
    noFindings(text, "uncited-references");
  }
});

test("an unquoted title of an article with no author is one Finding on the title", () => {
  const text = pasted("Viele schlafen zu wenig (Schlafmangel bei Studierenden, 2021).", [NO_AUTHOR_ARTICLE]);
  const finding = onlyFinding(text, "citation-title-format", "missing-quotes", "Schlafmangel bei Studierenden");
  assert.equal(finding.example, "„Schlafmangel bei Studierenden“");
});

test("an author with a single initial („Huber, K.“) is a personal author, not a missing one", () => {
  const huber = "Huber, K. (2021). Schlaftipps. https://www.schlaf.de/tipps";
  const text = pasted("Das hilft (Huber, 2021).", [huber]);
  const result = check(text).rules.find((r) => r.id === "citation-title-format");
  assert.ok(!result || result.findings.length === 0, JSON.stringify(result?.findings.map((f) => f.text)));
  noFindings(text, "unmatched-citations");
});

test("book titles and group authors are never flagged: italics cannot be seen in plain text", () => {
  const text = pasted(
    "Das ist bekannt (Handbuch der Schlafforschung, 2018; Bundesministerium für Bildung und Forschung, 2020).",
    [GROUP_AUTHOR, NO_AUTHOR_BOOK],
  );
  const result = check(text).rules.find((r) => r.id === "citation-title-format");
  assert.ok(!result || result.findings.length === 0);
  noFindings(text, "unmatched-citations");
});
