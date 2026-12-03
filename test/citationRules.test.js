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
