const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

const PASTED_TEXT = [
  "Sleep and Memory",
  "1 Introduction",
  "Sleep supports memory consolidation (Smith & Jones, 2020).",
  "Literaturverzeichnis",
  "Smith, A., & Jones, B. (2020). Sleep and memory. Journal of Sleep Research, 12(3), 45-67. https://doi.org/10.1000/xyz123",
].join("\n");

test("checking Pasted text produces Rule results", () => {
  const { rules } = check(PASTED_TEXT);
  assert.ok(rules.length > 0);
  for (const rule of rules) {
    assert.ok(["pass", "fail", "review", "warn"].includes(rule.status), `${rule.rule}: ${rule.status}`);
  }
});

test("a citation with „and“ inside parentheses fails the ampersand Rule", () => {
  const ampersandStatus = (text) => check(text).rules.find((rule) => rule.rule === "Citation ampersand").status;
  assert.equal(ampersandStatus(PASTED_TEXT), "pass");
  assert.equal(ampersandStatus(PASTED_TEXT.replace("(Smith & Jones, 2020)", "(Smith and Jones, 2020)")), "fail");
});

test("Pasted text with a reference list heading runs every citation and reference Rule", () => {
  const names = check(PASTED_TEXT).rules.map((rule) => rule.rule).sort();
  assert.deepEqual(names, [
    "Citation ampersand",
    "Citation comma",
    "Citation et al. format",
    "Citation multiple sources",
    "Citation no-date format",
    "Citation page format",
    "Citation year suffix",
    "In-text citations",
    "Personal communication",
    "Reference DOI format",
    "Reference DOI/URL",
    "Reference authors",
    "Reference completeness",
    "Reference forbidden phrases",
    "Reference italics",
    "Reference punctuation",
    "Reference short link",
    "Reference title capitalization",
    "Reference year format",
    "References alphabetical order",
    "References page",
    "Secondary citations",
    "Unapproved source",
    "Uncited references",
    "Unconverted markup symbols",
    "Unmatched citations",
  ]);
});

test("the same Pasted text always gives an identical CheckResult", () => {
  const first = JSON.stringify(check(PASTED_TEXT));
  for (let i = 0; i < 5; i += 1) {
    assert.equal(JSON.stringify(check(PASTED_TEXT)), first);
  }
});

test("Windows line endings give the same Rule results as plain newlines", () => {
  const statuses = (text) => check(text).rules.map((rule) => [rule.rule, rule.status]);
  assert.deepEqual(statuses(PASTED_TEXT.replace(/\n/g, "\r\n")), statuses(PASTED_TEXT));
});
