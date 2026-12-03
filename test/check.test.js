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
    assert.ok(["pass", "fail", "review", "warn"].includes(rule.status), `${rule.id}: ${rule.status}`);
  }
});

test("the summary counts every Rule once, by status", () => {
  const { rules, summary } = check(PASTED_TEXT);
  const count = (status) => rules.filter((rule) => rule.status === status).length;
  assert.deepEqual(summary, {
    totalRules: rules.length,
    passed: count("pass"),
    failed: count("fail"),
    warn: count("warn"),
    review: count("review"),
    skipped: count("skipped"),
  });
});

test("a citation with „and“ inside parentheses fails the ampersand Rule", () => {
  const ampersandStatus = (text) => check(text).rules.find((rule) => rule.id === "citation-ampersand").status;
  assert.equal(ampersandStatus(PASTED_TEXT), "pass");
  assert.equal(ampersandStatus(PASTED_TEXT.replace("(Smith & Jones, 2020)", "(Smith and Jones, 2020)")), "fail");
});

test("Pasted text with a reference list heading runs every citation and reference Rule, identified by stable ids", () => {
  const ids = check(PASTED_TEXT).rules.map((rule) => rule.id).sort();
  assert.deepEqual(ids, [
    "citation-ampersand",
    "citation-comma",
    "citation-et-al",
    "citation-in-press",
    "citation-multiple-sources",
    "citation-no-date",
    "citation-page-format",
    "citation-year-suffix",
    "in-text-citations",
    "personal-communication",
    "reference-abbreviation-convention",
    "reference-access-phrase",
    "reference-authors",
    "reference-completeness",
    "reference-doi-format",
    "reference-doi-or-url",
    "reference-forbidden-phrases",
    "reference-list-alphabetical-order",
    "reference-list-heading",
    "reference-publisher-location",
    "reference-punctuation",
    "reference-short-link",
    "reference-title-capitalization",
    "reference-year-format",
    "secondary-citations",
    "unapproved-source",
    "uncited-references",
    "unconverted-markup",
    "unmatched-citations",
  ]);
});

test("the same Pasted text always gives an identical CheckResult", () => {
  const first = JSON.stringify(check(PASTED_TEXT));
  for (let i = 0; i < 5; i += 1) {
    assert.equal(JSON.stringify(check(PASTED_TEXT)), first);
  }
});

test("Windows line endings give the same Rule results as plain newlines", () => {
  const statuses = (text) => check(text).rules.map((rule) => [rule.id, rule.status]);
  assert.deepEqual(statuses(PASTED_TEXT.replace(/\n/g, "\r\n")), statuses(PASTED_TEXT));
});

test("every Rule in a CheckResult has German display text in the string table", () => {
  const { rules: ruleTexts } = require("../src/strings/de");
  const withoutHeading = "Schlaf fördert das Gedächtnis (Müller & Schäfer, 2020).";
  for (const text of [PASTED_TEXT, withoutHeading]) {
    for (const rule of check(text).rules) {
      assert.ok(ruleTexts[rule.id], `no string table entry for ${rule.id}`);
      assert.ok(ruleTexts[rule.id].name.length > 0, `no name for ${rule.id}`);
    }
  }
});
