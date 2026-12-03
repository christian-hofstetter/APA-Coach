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

test("„(Hrsg.)“ after the editors is not taken for a written-out first name", () => {
  const edited = "Wittchen, H.-U., & Hoyer, J. (Hrsg.). (2011). Klinische Psychologie und Psychotherapie (2. Aufl.). Springer.";
  noFindings(referenceList([edited]), "reference-authors");
  noFindings(referenceList([edited.replace("(Hrsg.)", "(Eds.)")]), "reference-authors");
  onlyFinding(referenceList([edited.replace("Hoyer, J.", "Hoyer, Jürgen")]), "reference-authors", "Jürgen");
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

// ─── Alphabetical order ────────────────────────────────────────────────────

const entryBy = (authors, year = "2020") => `${authors} (${year}). Titel der Arbeit. Hogrefe.`;

test("the guides' entries in alphabetical order pass", () => {
  noFindings(referenceList([
    GUIDE_ENTRIES.ausubel, GUIDE_ENTRIES.funke, GUIDE_ENTRIES.klicpera, GUIDE_ENTRIES.lohbeck, GUIDE_ENTRIES.streefkerk,
  ]), "reference-list-alphabetical-order");
});

test("„Ärzte“ sorts with A and „Özdemir“ with O (ä = a, ö = o, ü = u; not ae, oe, ue)", () => {
  noFindings(referenceList([
    entryBy("Aeschbach, C."), entryBy("Ärzte, B."), entryBy("Oexle, D."), entryBy("Özdemir, A."), entryBy("Übel, F."), entryBy("Uebel, E."),
  ]), "reference-list-alphabetical-order");
});

test("an entry sorted as if „Ä“ were „Ae“ is a Finding on its surname, naming the entry it belongs before", () => {
  const text = referenceList([entryBy("Ärzte, B."), entryBy("Aeschbach, C.")]);
  const finding = onlyFinding(text, "reference-list-alphabetical-order", "Aeschbach");
  assert.match(finding.message, /„Aeschbach“.*vor „Ärzte“/);
});

test("„Özdemir“ before „Ohm“ is a Finding", () => {
  onlyFinding(referenceList([entryBy("Özdemir, A."), entryBy("Ohm, B.")]), "reference-list-alphabetical-order", "Ohm");
});

test("a particle written as part of the surname counts for sorting: „von Goethe“ sorts under V (Heidelberg 2020)", () => {
  noFindings(referenceList([entryBy("Streefkerk, R."), entryBy("von Goethe, J. W.", "1810")]), "reference-list-alphabetical-order");
  onlyFinding(referenceList([entryBy("von Goethe, J. W.", "1810"), entryBy("Streefkerk, R.")]), "reference-list-alphabetical-order", "Streefkerk");
});

test("a single author comes before the same author with co-authors, and older works come first (Heidelberg 2020)", () => {
  const ordered = [
    "Jacoby, L. L. (1983a). Perceptual enhancement: Persistent effects of an experience. Journal of Experimental Psychology: Learning, Memory, and Cognition, 9(1), 21–38. https://doi.org/10.1037/0278-7393.9.1.21",
    "Jacoby, L. L. (1983b). Remembering the data: Analyzing interactive processes in reading. Journal of Verbal Learning and Verbal Behavior, 22(5), 485–508.",
    entryBy("Müller, A.", "2021"),
    entryBy("Müller, A., & Schäfer, B.", "2019"),
    entryBy("Müller, A., & Schäfer, B.", "2020"),
  ];
  noFindings(referenceList(ordered), "reference-list-alphabetical-order");
  const swapped = [ordered[0], ordered[1], ordered[2], ordered[4], ordered[3]];
  onlyFinding(referenceList(swapped), "reference-list-alphabetical-order", "Müller", 2);
});

test("an entry spread over several lines is positioned on the line that holds the flagged span", () => {
  // Graz (2021) prints this entry over three lines; pasted that way, each is its own line.
  const text = referenceList([
    "Lohbeck, A., Schultheiß, J., Petermann, F., & Petermann, U. (2015). Die deutsche",
    "Selbstbeurteilungsversion des Strengths and Difficulties Questionnaire (SDQ-Deu-S). Diagnostica, 61(4), 222–235.",
    "doi:10.1026/0012-1924/a000153",
  ]);
  onlyFinding(text, "reference-doi-format", "doi:10.1026/0012-1924/a000153");
});

// ─── Year ──────────────────────────────────────────────────────────────────

test("years from the guides' examples pass, including a German date and „n. d.“", () => {
  noFindings(referenceList([
    ...Object.values(GUIDE_ENTRIES),
    // Graz (2021), Zeitungsartikel
    "Menne, K. (2020, 8. Oktober). Superrechner ausgebremst. DIE ZEIT, S. 34.",
    // Heidelberg (2020), with the German no-date token
    "American Psychological Association. (n. d.). Style and grammar guidelines. https://apastyle.apa.org/style-grammar-guidelines",
  ]), "reference-year-format");
});

test("a year without parentheses is a Finding on the year", () => {
  const entry = "Brockett, O. P. 1987. History of the theatre. Allyn and Bacon.";
  const finding = onlyFinding(referenceList([entry]), "reference-year-format", "1987.");
  assert.equal(finding.example, "(1987).");
});

test("a missing period after the year is a Finding on the year", () => {
  const entry = "Brockett, O. P. (1987) History of the theatre. Allyn and Bacon.";
  const finding = onlyFinding(referenceList([entry]), "reference-year-format", "(1987)");
  assert.equal(finding.example, "(1987).");
});

// ─── DOI format ────────────────────────────────────────────────────────────

test("DOIs written as https://doi.org/… pass", () => {
  noFindings(referenceList([GUIDE_ENTRIES.ausubel, GUIDE_ENTRIES.lohbeck]), "reference-doi-format");
});

test("old DOI forms are Findings with the corrected https://doi.org/ form", () => {
  const base = "Lohbeck, A., Schultheiß, J., Petermann, F., & Petermann, U. (2015). Die deutsche Selbstbeurteilungsversion des SDQ. Diagnostica, 61(4), 222–235. ";
  const corrected = "https://doi.org/10.1026/0012-1924/a000153";
  for (const old of [
    "doi:10.1026/0012-1924/a000153",
    "DOI: 10.1026/0012-1924/a000153",
    "http://dx.doi.org/10.1026/0012-1924/a000153",
    "https://dx.doi.org/10.1026/0012-1924/a000153",
    "http://doi.org/10.1026/0012-1924/a000153",
    "10.1026/0012-1924/a000153",
  ]) {
    const finding = onlyFinding(referenceList([base + old]), "reference-doi-format", old);
    assert.equal(finding.example, corrected, old);
  }
});

// ─── Outdated phrases ──────────────────────────────────────────────────────

test("a URL at the end, and „Abgerufen am …, von“ for changing pages, pass (Graz 2021)", () => {
  noFindings(referenceList([
    GUIDE_ENTRIES.streefkerk,
    "Wirtz, M. A. (1995). Gesundheit, psychische. In Dorsch Lexikon der Psychologie. Abgerufen am 20.11.2020, von https://dorsch.hogrefe.com/stichwort/gesundheit-psychische",
  ]), "reference-forbidden-phrases");
});

test("„Abgerufen von“, „Retrieved from“, „Available at“ and „accessed“ are each a Finding on the phrase", () => {
  const cases = [
    ["Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. Abgerufen von https://www.scribbr.com/apa-style/apa-seventh-edition-changes/", "Abgerufen von"],
    ["Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. Retrieved from https://www.scribbr.com/apa-style/apa-seventh-edition-changes/", "Retrieved from"],
    ["Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. Available at: https://www.scribbr.com/apa-style/apa-seventh-edition-changes/", "Available at:"],
    ["Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/ (accessed 10 July 2024)", "accessed"],
  ];
  for (const [entry, span] of cases) {
    const finding = onlyFinding(referenceList([entry]), "reference-forbidden-phrases", span);
    assert.match(finding.message, /APA/);
  }
});

// ─── Short links ───────────────────────────────────────────────────────────

test("URLs that lead to the page itself pass", () => {
  noFindings(referenceList([GUIDE_ENTRIES.funke, GUIDE_ENTRIES.streefkerk]), "reference-short-link");
});

test("a URL that is only a domain is a Finding on the URL", () => {
  const entry = "Streefkerk, R. (2019). APA 7th edition: The most notable changes. Scribbr. https://www.scribbr.com/";
  const finding = onlyFinding(referenceList([entry]), "reference-short-link", "https://www.scribbr.com/");
  assert.match(finding.message, /Startseite/);
});

// ─── Unapproved domains ────────────────────────────────────────────────────

test("sources from the guides pass the unapproved-domains Rule", () => {
  noFindings(referenceList(Object.values(GUIDE_ENTRIES)), "unapproved-source");
});

test("a Wikipedia URL is a Finding on the URL", () => {
  const entry = "Gedächtnis. (2024, 3. März). In Wikipedia. https://de.wikipedia.org/wiki/Ged%C3%A4chtnis";
  const finding = onlyFinding(referenceList([entry]), "unapproved-source", "https://de.wikipedia.org/wiki/Ged%C3%A4chtnis");
  assert.match(finding.message, /wissenschaftlich/);
});
