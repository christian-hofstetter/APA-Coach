const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("../src/check");

const markdownRule = (text, listMode) => check(text, listMode).rules.find((rule) => rule.id === "unconverted-markup");

test("a Markdown leftover in the Body text is a Finding at exactly that span", () => {
  const text = "Schlaf ist *wichtig* für das Gedächtnis (Müller, 2020).";
  const rule = markdownRule(text, "body");
  assert.equal(rule.status, "fail");
  assert.equal(rule.findings.length, 1);
  const [finding] = rule.findings;
  assert.equal(finding.ruleId, "unconverted-markup");
  assert.equal(finding.start, 11);
  assert.equal(finding.end, 20);
  assert.equal(text.slice(finding.start, finding.end), "*wichtig*");
});

test("a Finding carries a German message, a how-to-fix note and a corrected example", () => {
  const [finding] = markdownRule("Das ist *kursiv* gemeint.", "body").findings;
  assert.match(finding.message, /Markdown-Sternchen/);
  assert.match(finding.howToFix, /Strg\+I/);
  assert.equal(finding.example, "kursiv");
});

test("Findings in the Reference list are positioned in the whole Pasted text, one per Markdown span", () => {
  const text = [
    "Schlaf fördert das Gedächtnis (Müller & Schäfer, 2020).",
    "",
    "Literaturverzeichnis",
    "Müller, A., & Schäfer, B. (2020). *Schlaf und Gedächtnis*. **Zeitschrift für Psychologie**, 12(3), 45–67.",
  ].join("\r\n");
  const findings = markdownRule(text).findings;
  assert.deepEqual(
    findings.map(({ start, end }) => [start, end]),
    [[115, 138], [140, 171]],
  );
  assert.deepEqual(
    findings.map(({ start, end }) => text.slice(start, end)),
    ["*Schlaf und Gedächtnis*", "**Zeitschrift für Psychologie**"],
  );
  assert.deepEqual(findings.map((finding) => finding.example), ["Schlaf und Gedächtnis", "Zeitschrift für Psychologie"]);
});

test("a Markdown span starting with an umlaut is a Finding at exactly that span", () => {
  const [finding] = markdownRule("Siehe *Übungsaufgaben* unten.", "body").findings;
  assert.deepEqual([finding.start, finding.end], [6, 22]);
  assert.equal(finding.example, "Übungsaufgaben");
});

test("a Pasted text without Markdown leftovers has no Findings for that Rule", () => {
  const rule = markdownRule("Schlaf fördert das Gedächtnis (Müller & Schäfer, 2020). 3 * 4 = 12.", "body");
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("every Rule has a findings list, and the CheckResult lists all Findings in text order", () => {
  const text = "Erstens *eins*, dann **zwei**.";
  const result = check(text, "body");
  for (const rule of result.rules) assert.ok(Array.isArray(rule.findings), `${rule.id} has no findings list`);
  assert.deepEqual(result.findings.map(({ start, end }) => [start, end]), [[8, 14], [21, 29]]);
});
