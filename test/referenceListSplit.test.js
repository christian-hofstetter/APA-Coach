const test = require("node:test");
const assert = require("node:assert/strict");
const { check, hasReferenceListHeading } = require("../src/check");

const BODY = "Schlaf festigt Gedächtnisinhalte (Müller & Schäfer, 2020).";
const ENTRY = "Müller, A., & Schäfer, B. (2020). Schlaf und Gedächtnis. Zeitschrift für Psychologie, 12(3), 45–67. https://doi.org/10.1000/xyz123";

const ruleNames = (result) => result.rules.map((rule) => rule.rule);
const statusOf = (result, name) => result.rules.find((rule) => rule.rule === name)?.status;

for (const heading of ["Literaturverzeichnis", "Literatur", "Referenzen"]) {
  test(`the heading „${heading}“ splits Body text from the Reference list`, () => {
    const result = check([BODY, heading, ENTRY].join("\n"));
    assert.equal(result.hasReferenceListHeading, true);
    assert.equal(statusOf(result, "Uncited references"), "pass");
    assert.equal(statusOf(result, "Unmatched citations"), "pass");
  });
}

test("the heading is found regardless of case and surrounding whitespace", () => {
  for (const heading of ["  LITERATURVERZEICHNIS  ", "\tliteratur", "Referenzen \t", "5 Literaturverzeichnis"]) {
    const result = check([BODY, heading, ENTRY].join("\n"));
    assert.equal(result.hasReferenceListHeading, true, JSON.stringify(heading));
    assert.equal(statusOf(result, "Uncited references"), "pass", JSON.stringify(heading));
  }
});

test("a Reference list heading at the very top of the Pasted text is found", () => {
  const result = check(["Literaturverzeichnis", ENTRY].join("\n"));
  assert.equal(result.hasReferenceListHeading, true);
  assert.ok(ruleNames(result).includes("Reference DOI format"));
});

const SECOND_ENTRY = "Özdemir, C. (2019). Gedächtnis im Alter. Hogrefe.";

test("without a heading, listMode „referenceList“ checks the Pasted text as Reference entries", () => {
  const result = check([SECOND_ENTRY, ENTRY].join("\n"), "referenceList");
  assert.equal(result.hasReferenceListHeading, false);
  assert.equal(statusOf(result, "References alphabetical order"), "fail");
  assert.equal(statusOf(result, "Reference DOI format"), "pass");
  assert.ok(!ruleNames(result).includes("References page"));
  assert.ok(!ruleNames(result).includes("In-text citations"));
});

test("without a heading, listMode „body“ checks only Body text, with no missing Reference list noise", () => {
  const result = check(BODY, "body");
  assert.equal(result.hasReferenceListHeading, false);
  assert.equal(statusOf(result, "In-text citations"), "pass");
  assert.equal(statusOf(result, "Citation ampersand"), "pass");
  assert.ok(!ruleNames(result).includes("References page"));
  assert.ok(!ruleNames(result).includes("Unmatched citations"));
  assert.ok(result.rules.every((rule) => rule.status !== "fail"), JSON.stringify(result.summary));
});

test("listMode „body“ keeps reference-shaped lines out of the Reference list", () => {
  const result = check([BODY, ENTRY].join("\n"), "body");
  assert.ok(!ruleNames(result).includes("Reference DOI format"));
});

test("a heading wins over listMode", () => {
  const text = [BODY, "Literatur", ENTRY].join("\n");
  for (const listMode of ["body", "referenceList"]) {
    const result = check(text, listMode);
    assert.equal(statusOf(result, "Uncited references"), "pass", listMode);
    assert.equal(statusOf(result, "References page"), "pass", listMode);
  }
});

test("hasReferenceListHeading tells the paste screen whether to offer the choice", () => {
  assert.equal(hasReferenceListHeading([BODY, "Referenzen", ENTRY].join("\n")), true);
  assert.equal(hasReferenceListHeading([SECOND_ENTRY, ENTRY].join("\n")), false);
  assert.equal(hasReferenceListHeading(""), false);
});

test("a line merely containing „Literatur“ is not a heading", () => {
  const result = check([BODY, "Die Literatur zum Schlaf ist umfangreich.", ENTRY].join("\n"));
  assert.equal(result.hasReferenceListHeading, false);
});
