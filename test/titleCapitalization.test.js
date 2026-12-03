// English title capitalization and the removed italics Rules (ticket #12, ADR 0004, ADR 0005).
// Entries follow the APA 7 examples of the Heidelberg (2020) and Graz (2021)
// guides cited in docs/research/german-apa.md.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

const CAPITALIZATION = "reference-title-capitalization";
const ruleOf = (text, id) => check(text, "referenceList").rules.find((rule) => rule.id === id);
const spans = (text, rule) => rule.findings.map(({ start, end }) => text.slice(start, end));

const EN_ARTICLE = "Gruber, H., & Mandl, H. (2000). Expertise and the development of professional competence. Journal of Educational Psychology, 92(3), 455–469. https://doi.org/10.1037/0022-0663.92.3.455";
const EN_BOOK = "Field, A. (2013). Discovering statistics using IBM SPSS statistics (4th ed.). Sage.";
const DE_CHAPTER = "Wittchen, H.-U., & Hoyer, J. (2011). Was ist Klinische Psychologie? Definitionen, Konzepte und Modelle. In H.-U. Wittchen & J. Hoyer (Hrsg.), Klinische Psychologie und Psychotherapie (2. Aufl., S. 3–25). Springer.";
const DE_BOOK = "Kanning, U. P. (2019). Standards der Personaldiagnostik (2. Aufl.). Hogrefe.";

test("English titles in sentence case and German titles with capitalised nouns give no Findings", () => {
  const text = [EN_ARTICLE, EN_BOOK, DE_CHAPTER, DE_BOOK].join("\n");
  const rule = ruleOf(text, CAPITALIZATION);
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("an English title in title case is a Finding at the title, with the sentence-case version as example", () => {
  const wrong = EN_ARTICLE.replace("Expertise and the development of professional competence", "Expertise and the Development of Professional Competence");
  const text = [wrong, DE_BOOK].join("\n");
  const rule = ruleOf(text, CAPITALIZATION);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Expertise and the Development of Professional Competence"]);
  assert.equal(rule.findings[0].kind, "title-case");
  assert.equal(rule.findings[0].example, "Expertise and the development of professional competence");
  assert.match(rule.findings[0].message, /Satzschreibung/);
});

test("the journal name keeps its own capitalization", () => {
  const rule = ruleOf(EN_ARTICLE, CAPITALIZATION);
  assert.equal(rule.status, "pass");
});

test("a lowercase first word after the colon of an English subtitle is a Finding", () => {
  const text = "Baddeley, A. D. (2007). Working memory, thought, and action: the multicomponent model revisited. Oxford University Press.";
  const rule = ruleOf(text, CAPITALIZATION);
  assert.equal(rule.status, "fail");
  assert.deepEqual(spans(text, rule), ["Working memory, thought, and action: the multicomponent model revisited"]);
  assert.equal(rule.findings[0].kind, "subtitle-lowercase");
  assert.equal(rule.findings[0].example, "Working memory, thought, and action: The multicomponent model revisited");
});

test("a German title in a list with planted English title case is not flagged", () => {
  const wrongBook = EN_BOOK.replace("Discovering statistics using IBM SPSS statistics", "Discovering Statistics Using IBM SPSS Statistics");
  const text = [DE_CHAPTER, wrongBook].join("\n");
  const result = check(text, "referenceList");
  const rule = result.rules.find((r) => r.id === CAPITALIZATION);
  assert.deepEqual(spans(text, rule), ["Discovering Statistics Using IBM SPSS Statistics"]);
  assert.equal(rule.findings[0].example, "Discovering statistics using IBM SPSS statistics");
  assert.ok(result.findings.some((f) => f.ruleId === CAPITALIZATION));
});

test("no italics Rule remains, and the fixed note says italics aren't checked", () => {
  const text = [EN_ARTICLE, DE_BOOK].join("\n");
  const ids = check(text, "referenceList").rules.map((rule) => rule.id);
  assert.ok(!ids.includes("reference-italics"));
  // citation-title-format came back in #13 checking quotation marks only
  // (test/citationMatching.test.js).
  const { rules, ui } = require("../src/strings/de");
  assert.equal(rules["reference-italics"], undefined);
  assert.match(ui.formattingNotChecked, /Kursivschrift wird nicht geprüft/);
});
