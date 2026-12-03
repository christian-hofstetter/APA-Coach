// Reference entry Rules ported to APA 7 with German terms (ticket #11): author
// format, year, alphabetical order, DOI format, outdated phrases, short links
// and unapproved domains. Correct entries are taken from the Heidelberg (2020)
// and Graz (2021) APA 7 guides (docs/research/german-apa.md); each planted
// error must give exactly one Finding at exactly the flagged span.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

// Correct Reference entries from the guides' examples.
const GUIDE_ENTRIES = {
  // Graz (2021), Bücher mit 2+ Autor*innen
  klicpera: "Klicpera, C., Gasteiger-Klicpera, B., & Besic, E. (2019). Psychische Störungen im Kindes- und Jugendalter (2. Aufl.). Facultas.",
  // Graz (2021), Zeitschriftenartikel
  lohbeck: "Lohbeck, A., Schultheiß, J., Petermann, F., & Petermann, U. (2015). Die deutsche Selbstbeurteilungsversion des Strengths and Difficulties Questionnaire (SDQ-Deu-S). Diagnostica, 61(4), 222–235. https://doi.org/10.1026/0012-1924/a000153",
  // Heidelberg (2020), Referenzen
  ausubel: "Ausubel, D. P. (1960). The use of advance organizers in the learning and retention of meaningful verbal material. Journal of Educational Psychology, 51(5), 267–272. https://doi.org/10.1037/h0046669",
  // Heidelberg (2020), Referenzen
  funke: "Funke, J., Baumann, C., & Reuschenbach, B. (2013). Richtlinien zur Manuskriptgestaltung. https://www.psychologie.uni-heidelberg.de/ae/allg/lehre/richt_ms.html",
  // Graz (2021), Beitrag auf einer Website
  streefkerk: "Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/",
};

function referenceList(entries) {
  return ["Literaturverzeichnis", ...entries].join("\n");
}

function rule(text, id) {
  const result = check(text).rules.find((r) => r.id === id);
  assert.ok(result, `Rule ${id} missing from the CheckResult`);
  return result;
}

// The one Finding of the Rule, which must sit exactly on `span` (the n-th
// occurrence of it in the Pasted text, counting from 0).
function onlyFinding(text, id, span, occurrence = 0) {
  const result = rule(text, id);
  assert.equal(result.findings.length, 1, `${id}: ${JSON.stringify(result.findings.map((f) => f.text))}`);
  const [finding] = result.findings;
  let start = -1;
  for (let i = 0; i <= occurrence; i++) start = text.indexOf(span, start + 1);
  assert.ok(start >= 0, `span ${span} not in text`);
  assert.deepEqual([finding.start, finding.end], [start, start + span.length]);
  assert.equal(finding.text, span);
  assert.equal(result.status, "fail");
  return finding;
}

function noFindings(text, id) {
  const result = rule(text, id);
  assert.deepEqual(result.findings, [], `${id}: ${JSON.stringify(result.findings.map((f) => f.message))}`);
  assert.equal(result.status, "pass", `${id}: ${result.status}`);
}

// ─── Author format ─────────────────────────────────────────────────────────

test("authors from the guides' examples pass the author format Rule", () => {
  noFindings(referenceList(Object.values(GUIDE_ENTRIES)), "reference-authors");
});

test("a missing comma before „&“ in an author list is a Finding", () => {
  const entry = "Klicpera, C., Gasteiger-Klicpera, B. & Besic, E. (2019). Psychische Störungen im Kindes- und Jugendalter (2. Aufl.). Facultas.";
  const finding = onlyFinding(referenceList([entry]), "reference-authors", "B. &");
  assert.match(finding.message, /Komma/);
  assert.equal(finding.example, "B., &");
});

test("a missing comma before „&“ between two authors is a Finding", () => {
  const entry = "Müller, A. & Özdemir, B. (2020). Titel der Studie. Hogrefe.";
  onlyFinding(referenceList([entry]), "reference-authors", "A. &");
});

test("„und“ or „and“ before the last author is a Finding on that word", () => {
  const german = "Funke, J., Baumann, C., und Reuschenbach, B. (2013). Richtlinien zur Manuskriptgestaltung. https://www.psychologie.uni-heidelberg.de/ae/allg/lehre/richt_ms.html";
  const finding = onlyFinding(referenceList([german]), "reference-authors", "und");
  assert.match(finding.message, /„&“/);
  const english = "Smith, A., and Jones, B. (2020). Sleep and memory. Journal of Sleep Research, 12(3), 45–67. https://doi.org/10.1000/xyz123";
  onlyFinding(referenceList([english]), "reference-authors", "and");
});

test("„und“ inside a group author's name is not a Finding", () => {
  noFindings(referenceList(["Bundesministerium für Bildung und Forschung. (2020). Bildung in Deutschland. https://www.bmbf.de/bildung/bericht.html"]), "reference-authors");
});

test("each malformed author is a Finding with its corrected form", () => {
  const cases = [
    ["Lohbeck, A., SCHULTHEIß, J., Petermann, F., & Petermann, U. (2015). Titel. Diagnostica, 61(4), 222–235.", "SCHULTHEIß", "Schultheiß"],
    ["Lohbeck, A., Schultheiß, Jana, Petermann, F., & Petermann, U. (2015). Titel. Diagnostica, 61(4), 222–235.", "Jana", "J."],
    ["Lohbeck, A., Schultheiß, J, Petermann, F., & Petermann, U. (2015). Titel. Diagnostica, 61(4), 222–235.", "J", "J."],
    ["Ausubel, D.P. (1960). The use of advance organizers. Journal of Educational Psychology, 51(5), 267–272.", "D.P.", "D. P."],
    ["Özdemir, A., Müller, B., et al. (2020). Titel. Hogrefe.", "et al.", "Müller, A., Schäfer, B., & Özdemir, C."],
  ];
  for (const [entry, span, example] of cases) {
    const finding = onlyFinding(referenceList([entry]), "reference-authors", span);
    assert.equal(finding.example, example, entry);
  }
});

test("an author Finding in an entry after other lines is positioned in the whole Pasted text", () => {
  const text = ["Schlaf ist wichtig (Klicpera et al., 2019).", "", referenceList([GUIDE_ENTRIES.ausubel, "Klicpera, C., Gasteiger-Klicpera, B. & Besic, E. (2019). Psychische Störungen. Facultas."])].join("\r\n");
  onlyFinding(text, "reference-authors", "B. &");
});
