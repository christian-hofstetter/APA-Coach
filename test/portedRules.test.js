// The last upstream Rules ported to German with positioned Findings (code
// review 2026-12-03): Reference list heading, completeness, in-text citations,
// DOI or URL for journal articles, and volume/issue/page punctuation.
const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

function rule(text, id, listMode) {
  const result = check(text, listMode).rules.find((r) => r.id === id);
  assert.ok(result, `Rule ${id} missing from the CheckResult`);
  return result;
}

function spanOf(text, part, occurrence = 0) {
  let index = -1;
  for (let i = 0; i <= occurrence; i++) index = text.indexOf(part, index + 1);
  assert.ok(index >= 0, `"${part}" not in the test text`);
  return [index, index + part.length];
}

// The Rule's Findings as [kind, flagged text], each checked against its offsets.
function findingsOf(text, id, listMode) {
  const result = rule(text, id, listMode);
  for (const finding of result.findings) {
    assert.equal(text.slice(finding.start, finding.end), finding.text);
    assert.ok(finding.message && finding.howToFix && finding.example, JSON.stringify(finding));
  }
  return result.findings.map((finding) => [finding.kind, finding.text]);
}

const BODY = "Schlaf festigt Gedächtnisinhalte (Müller & Özdemir, 2020). Das gilt auch für Kinder (Schäfer, 2018).";
const MUELLER = "Müller, A., & Özdemir, B. (2020). Schlaf und Gedächtnis. Zeitschrift für Psychologie, 12(3), 45–67. https://doi.org/10.1026/0044-3409/a000123";
const SCHAEFER = "Schäfer, C. (2018). Lernen im Schlaf. Hogrefe.";

function paper(references, heading = "Literaturverzeichnis") {
  return [BODY, heading, ...references].join("\n");
}

// ─── reference-list-heading ────────────────────────────────────────────────

test("a Reference list under „Literaturverzeichnis“ passes the heading Rule", () => {
  const result = rule(paper([MUELLER, SCHAEFER]), "reference-list-heading");
  assert.equal(result.status, "pass");
  assert.deepEqual(result.findings, []);
});

test("Reference entries without a heading are a review Finding on the first entry", () => {
  const text = [BODY, "", "Zweiter Absatz ohne Quelle.", "Dritter Absatz.", MUELLER, SCHAEFER].join("\n");
  const result = rule(text, "reference-list-heading");
  assert.equal(result.status, "review");
  assert.equal(result.findings.length, 1);
  assert.deepEqual([result.findings[0].start, result.findings[0].end], spanOf(text, MUELLER));
  assert.equal(result.findings[0].kind, "missing-heading");
  assert.match(result.findings[0].message, /Literaturverzeichnis/);
});

test("Body text with no Reference list at all fails the heading Rule", () => {
  const result = rule([BODY, "Noch ein Absatz.", "Und noch einer."].join("\n"), "reference-list-heading");
  assert.equal(result.status, "fail");
  assert.match(result.foundText, /Literaturverzeichnis/);
});

test("the heading Rule says nothing about formatting the heading", () => {
  const result = rule([BODY, "Noch ein Absatz.", "Und noch einer."].join("\n"), "reference-list-heading");
  assert.ok(result.howToFix.length > 0);
  for (const step of result.howToFix) assert.doesNotMatch(step, /zentr|center|fett|Einzug|indent/i);
});

// ─── reference-completeness ────────────────────────────────────────────────

test("complete Reference entries pass the completeness Rule", () => {
  assert.deepEqual(findingsOf(paper([MUELLER, SCHAEFER]), "reference-completeness"), []);
  assert.equal(rule(paper([MUELLER, SCHAEFER]), "reference-completeness").status, "pass");
});

test("a URL on its own line is a Finding on that line", () => {
  const url = "https://www.schlafforschung.de/artikel/kinder";
  const text = paper([MUELLER, url, SCHAEFER]);
  assert.deepEqual(findingsOf(text, "reference-completeness"), [["bare-url", url]]);
  assert.equal(rule(text, "reference-completeness").status, "fail");
});

test("an entry broken over two lines is a Finding on the continued line", () => {
  const text = paper(["Müller, A., & Özdemir, B. (2020). Schlaf und Gedächtnis. Zeitschrift für", "psychologie, 12(3), 45–67.", SCHAEFER]);
  assert.deepEqual(findingsOf(text, "reference-completeness"), [["split-entry", "psychologie, 12(3), 45–67."]]);
});

test("several very short entries are each a Finding", () => {
  const text = paper([MUELLER, "Schäfer, C. (2018).", "Weber, D. (2019)."]);
  assert.deepEqual(findingsOf(text, "reference-completeness"), [["fragment", "Schäfer, C. (2018)."], ["fragment", "Weber, D. (2019)."]]);
});

test("a heading with no entries under it is a Finding on the heading", () => {
  const text = [BODY, "Literaturverzeichnis"].join("\n");
  assert.deepEqual(findingsOf(text, "reference-completeness"), [["no-entries", "Literaturverzeichnis"]]);
  assert.equal(rule(text, "reference-completeness").status, "fail");
});

// ─── reference-doi-or-url ──────────────────────────────────────────────────

test("books and chapters without a DOI pass the DOI Rule (APA 7 needs none for them)", () => {
  const chapter = "Wittchen, H.-U., & Hoyer, J. (2011). Was ist Klinische Psychologie? In H.-U. Wittchen & J. Hoyer (Hrsg.), Klinische Psychologie und Psychotherapie (2. Aufl., S. 3–25). Springer.";
  const text = paper([MUELLER, SCHAEFER, chapter]);
  assert.deepEqual(findingsOf(text, "reference-doi-or-url"), []);
  assert.equal(rule(text, "reference-doi-or-url").status, "pass");
});

test("a journal article without a DOI or URL is a review Finding on its journal part", () => {
  const article = "Weber, D. (2019). Schlaf im Jugendalter. Zeitschrift für Entwicklungspsychologie, 51(2), 80–92.";
  const text = paper([MUELLER, SCHAEFER, article]);
  assert.deepEqual(findingsOf(text, "reference-doi-or-url"), [["journal-without-doi", "Zeitschrift für Entwicklungspsychologie, 51(2), 80–92"]]);
  const result = rule(text, "reference-doi-or-url");
  assert.equal(result.status, "review");
  assert.match(result.foundText, /Zeitschriftenartikel/);
});

test("a journal article with a URL instead of a DOI passes", () => {
  const article = "Weber, D. (2019). Schlaf im Jugendalter. Zeitschrift für Entwicklungspsychologie, 51(2), 80–92. https://www.zfe.de/artikel/51-2";
  assert.deepEqual(findingsOf(paper([article]), "reference-doi-or-url"), []);
});

// ─── reference-punctuation ─────────────────────────────────────────────────

test("volume, issue and pages written as „12(3), 45–67“ pass", () => {
  const text = paper([MUELLER, SCHAEFER]);
  assert.deepEqual(findingsOf(text, "reference-punctuation"), []);
  assert.equal(rule(text, "reference-punctuation").status, "pass");
});

test("„S.“ or „pp.“ before the pages of a journal article is a Finding on the prefix", () => {
  for (const prefix of ["S.", "pp."]) {
    const text = paper([MUELLER.replace("45–67", `${prefix} 45–67`), SCHAEFER]);
    assert.deepEqual(findingsOf(text, "reference-punctuation"), [["page-prefix", prefix]], prefix);
    assert.equal(rule(text, "reference-punctuation").status, "fail");
  }
});

test("a space between volume and issue is a Finding on both", () => {
  const text = paper([MUELLER.replace("12(3)", "12 (3)"), SCHAEFER]);
  const [finding] = rule(text, "reference-punctuation").findings;
  assert.deepEqual(findingsOf(text, "reference-punctuation"), [["space-before-issue", "12 (3)"]]);
  assert.equal(finding.example, "12(3)");
});

test("„S.“ in a book chapter is right and not a Finding", () => {
  const chapter = "Wittchen, H.-U., & Hoyer, J. (2011). Was ist Klinische Psychologie? In H.-U. Wittchen & J. Hoyer (Hrsg.), Klinische Psychologie und Psychotherapie (2. Aufl., S. 3–25). Springer.";
  assert.deepEqual(findingsOf(paper([chapter]), "reference-punctuation"), []);
});

// ─── German only, no external links ────────────────────────────────────────

// English words that never occur in the German texts outside quotation marks.
const ENGLISH_RE = /\b(?:the|and|of|is|are|was|were|not|found|detected|appears?|should|must|your|each|with|reference|references|entries|paragraphs?|issues?|missing)\b/i;

// Text with quotations, parenthesized asides and URLs removed: those may quote
// the student's English entries or the English form being flagged.
function ownWords(text) {
  return String(text)
    .replace(/„[^“]*“|“[^”]*”|"[^"]*"|‚[^‘]*‘/gu, " ")
    .replace(/\([^)]*\)/gu, " ")
    .replace(/https?:\/\/\S+/gu, " ");
}

function assertGerman(text, where) {
  assert.doesNotMatch(ownWords(text), ENGLISH_RE, `${where}: ${text}`);
}

const SAMPLES = [
  [paper([MUELLER, SCHAEFER])],
  [paper([MUELLER.replace("12(3), 45–67", "12 (3), pp. 45–67"), "https://www.schlaf.de/artikel", "Weber, D. (2019). Schlaf im Jugendalter. Zeitschrift für Entwicklungspsychologie, 51(2), 80–92."])],
  [paper(["Müller, A., & Özdemir, B. (2020). Schlaf und Gedächtnis. Zeitschrift für", "psychologie, 12(3), 45–67.", "Kurz, A. (2020).", "Knapp, B. (2021)."])],
  [[BODY, "Literaturverzeichnis"].join("\n")],
  [[BODY, "Zweiter Absatz.", "Dritter Absatz.", MUELLER, SCHAEFER].join("\n")],
  [["Schlaf ist wichtig.", "Kinder schlafen mehr.", "Erwachsene schlafen weniger."].join("\n")],
  ["Schlaf ist wichtig.", "body"],
  [[MUELLER, SCHAEFER].join("\n"), "referenceList"],
  [""],
  // Planted mistakes for the other Rules, so their failing texts are swept too.
  [[
    "Das zeigt sich (Müller und Özdemir 2020, p. 4; Huber, Wanek, Moser, 2019,). Laut Smith et. al (2019) und (Weber, o. J.) sowie (Krause, im Druck).",
    "Das gilt (Z, 2001, Y, 2002) und (J. Müller, personal communication, 2024) (Reiner, 1957, as cited in Brandl, 2014). *Wichtig*",
    "Literaturverzeichnis",
    "Smith, John, & JONES, k. (2019) Sleep And Memory Consolidation. Journal of Sleep Research, 28(2), 1–9. doi:10.1111/jsr.12345",
    "Brockett, O. P. 1987. History of the theatre (2. Aufl.). Göttingen: Hogrefe. Retrieved from https://www.wikipedia.org/",
    "Abel, A. (2020). Titel. Zugriff am 3. März 2022. Verfügbar unter https://www.beispiel.de/",
  ].join("\n")],
];

test("every Rule's card, how-to-fix steps and Findings are German on German samples", () => {
  for (const [text, listMode] of SAMPLES) {
    for (const r of check(text, listMode).rules) {
      const where = `${r.id} (${r.status})`;
      for (const field of ["foundText", "found", "expected", "expectedText", "missingItemsLabel"]) {
        if (r[field]) assertGerman(r[field], `${where}.${field}`);
      }
      for (const field of ["details", "howToFix", "expectedItems"]) {
        for (const item of r[field] ?? []) assertGerman(typeof item === "string" ? item : item.text, `${where}.${field}`);
      }
      for (const finding of r.findings) {
        for (const field of ["message", "howToFix"]) assertGerman(finding[field], `${where} Finding ${finding.kind}.${field}`);
      }
    }
  }
});

test("every Rule's how-to-fix steps in the string table are German", () => {
  const { rules } = require("../src/strings/de");
  for (const [id, entry] of Object.entries(rules)) {
    for (const step of entry.howToFix) assertGerman(step, `${id}.howToFix`);
  }
});

test("no Rule result carries external help links", () => {
  for (const [text, listMode] of SAMPLES) {
    for (const r of check(text, listMode).rules) {
      assert.ok(!r.resources || r.resources.length === 0, `${r.id}: ${JSON.stringify(r.resources)}`);
    }
  }
});

// ─── in-text-citations ─────────────────────────────────────────────────────

test("Body text with citations passes the in-text citation Rule, counting them in German", () => {
  const result = rule(paper([MUELLER, SCHAEFER]), "in-text-citations");
  assert.equal(result.status, "pass");
  assert.equal(result.foundText, "2 Zitationen im Text gefunden.");
});

test("Body text without any citation fails the in-text citation Rule", () => {
  const text = ["Schlaf ist wichtig.", "Kinder schlafen mehr.", "Erwachsene schlafen weniger."].join("\n");
  const result = rule(text, "in-text-citations", "body");
  assert.equal(result.status, "fail");
  assert.match(result.foundText, /keine Zitation/);
});

test("too little Body text to judge is a review", () => {
  const result = rule("Schlaf ist wichtig.", "in-text-citations", "body");
  assert.equal(result.status, "review");
  assert.match(result.foundText, /zu wenig/);
});
