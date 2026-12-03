// German names and tokens: umlauts, name particles and German citation tokens
// must be parsed like any other name (ticket #7). Rule verdicts stay the
// upstream ones; these tests only pin that such inputs are no longer missed or
// mis-flagged.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

function ruleResult(text, id) {
  const result = check(text).rules.find((rule) => rule.id === id);
  assert.ok(result, `Rule ${id} missing from the CheckResult`);
  return result;
}

function pasted(body, references) {
  return ["Titel", body, "Literaturverzeichnis", ...references].join("\n");
}

const UNRELATED_REFERENCE = "Smith, A. (2001). Unrelated work. Journal of Things, 1(2), 3-4. https://doi.org/10.1000/abc";

const GERMAN_REFERENCES = [
  "Müller, J., & Schäfer, Ü. (2020). Titel der Studie. Zeitschrift für Psychologie, 12(3), 45-67. https://doi.org/10.1000/xyz123",
  "Özdemir, A. (2019). Ein Buch. Hogrefe. https://doi.org/10.1000/abc456",
  "von Goethe, J. W. (1810). Zur Farbenlehre. Cotta. https://doi.org/10.1000/def789",
];

const NARRATIVE_CITATIONS = [
  ["Wie Müller & Schäfer (2020) zeigen.", "Müller & Schäfer (2020)"],
  ["Özdemir (2019) zeigt das.", "Özdemir (2019)"],
  ["Laut von Goethe (1810) ist das so.", "von Goethe (1810)"],
];

test("narrative citations of umlaut and particle names are recognised as citations", () => {
  for (const [body, name] of NARRATIVE_CITATIONS) {
    const unmatched = ruleResult(pasted(body, [UNRELATED_REFERENCE]), "unmatched-citations");
    assert.equal(unmatched.status, "fail", body);
    assert.deepEqual(unmatched.findings.map((finding) => finding.text), [name], body);
  }
});

test("„von“ used as a preposition before a name is not part of the narrative citation", () => {
  const unmatched = ruleResult(pasted("Eine Studie von Müller (2021) zeigt das.", [UNRELATED_REFERENCE]), "unmatched-citations");
  assert.deepEqual(unmatched.findings.map((finding) => finding.text), ["Müller (2021)"]);
});

test("a particle the Reference list confirms is part of the narrative citation even after a noun", () => {
  const unmatched = ruleResult(pasted("Die Farbenlehre von Goethe (1811) gilt als überholt.", GERMAN_REFERENCES), "unmatched-citations");
  assert.deepEqual(unmatched.findings.map((finding) => finding.text), ["von Goethe (1811)"]);
});

test("narrative citations of umlaut and particle names match their Reference entries", () => {
  const body = NARRATIVE_CITATIONS.map(([sentence]) => sentence).join(" ");
  const text = pasted(body, GERMAN_REFERENCES);
  assert.deepEqual(ruleResult(text, "unmatched-citations").details, []);
  assert.deepEqual(ruleResult(text, "uncited-references").details, []);
});

test("parenthetical citations with „und“ and particles match their Reference entries", () => {
  const text = pasted("Das ist belegt (Müller und Schäfer, 2020; Özdemir, 2019; von Goethe, 1810).", GERMAN_REFERENCES);
  assert.deepEqual(ruleResult(text, "unmatched-citations").details, []);
  assert.deepEqual(ruleResult(text, "uncited-references").details, []);
});

test("a narrative citation joined with „und“ is recognised as a citation", () => {
  const unmatched = ruleResult(pasted("Müller und Schäfer (2020) zeigen das.", [UNRELATED_REFERENCE]), "unmatched-citations");
  assert.deepEqual(unmatched.findings.map((finding) => finding.text), ["Müller und Schäfer (2020)"]);
});

test("a page given with „S.“ is not mistaken for a second source", () => {
  const text = pasted("Das ist belegt (Müller & Schäfer, 2020, S. 12).", GERMAN_REFERENCES.slice(0, 1));
  assert.deepEqual(ruleResult(text, "citation-multiple-sources").details, []);
});

test("„n. d.“ citations match a Reference entry without a date", () => {
  const reference = "Özdemir, A. (n. d.). Eine Webseite. Hogrefe. https://example.org/seite";
  const text = pasted("Das ist belegt (Özdemir, n. d.).", [reference]);
  assert.deepEqual(ruleResult(text, "unmatched-citations").details, []);
  assert.deepEqual(ruleResult(text, "uncited-references").details, []);
});

test("„&“ between umlaut names in a narrative citation is caught like any other", () => {
  const text = pasted("Wie Müller & Schäfer (2020) zeigen.", GERMAN_REFERENCES.slice(0, 1));
  const english = pasted("As Smith & Jones (2020) show.", [
    "Smith, A., & Jones, B. (2020). Title. Journal, 12(3), 45-67. https://doi.org/10.1000/xyz123",
  ]);
  assert.equal(ruleResult(english, "citation-ampersand").status, "fail");
  assert.equal(ruleResult(text, "citation-ampersand").status, "fail");
});

test("a surname starting with an umlaut sorts by its base letter", () => {
  const references = [
    "Ohm, B. (2018). Titel. Hogrefe. https://doi.org/10.1000/a",
    "Özdemir, A. (2019). Ein Buch. Hogrefe. https://doi.org/10.1000/abc456",
    "Schäfer, Ü. (2020). Titel. Hogrefe. https://doi.org/10.1000/b",
  ];
  assert.deepEqual(ruleResult(pasted("Text.", references), "reference-list-alphabetical-order").details, []);
});

test("Markdown emphasis around a word starting with an umlaut is caught", () => {
  const text = pasted("Das ist *Überzeugung* pur.", [UNRELATED_REFERENCE]);
  assert.equal(ruleResult(text, "unconverted-markup").status, "fail");
});

test("authors with umlauts and particles pass the Reference authors Rule", () => {
  const authors = ruleResult(pasted("Text.", GERMAN_REFERENCES), "reference-authors");
  assert.deepEqual(authors.details, []);
  assert.equal(authors.status, "pass");
});

test("a full first name with an umlaut is shortened to its first letter", () => {
  const reference = "Müller, Jürgen (2020). Titel der Studie. Hogrefe. https://doi.org/10.1000/xyz123";
  const authors = ruleResult(pasted("Text.", [reference]), "reference-authors");
  assert.equal(authors.status, "fail");
  assert.deepEqual(authors.findings.map((f) => [f.text, f.example]), [["Jürgen", "J."]]);
});

test("a second author with a particle is split off as its own author", () => {
  const reference = "Müller, J., & von Goethe, J. W. (2020). Titel der Studie. Hogrefe. https://doi.org/10.1000/xyz123";
  assert.deepEqual(ruleResult(pasted("Text.", [reference]), "reference-authors").details, []);
});
