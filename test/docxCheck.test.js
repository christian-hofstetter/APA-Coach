const test = require("node:test");
const assert = require("node:assert/strict");
const { extractDocxFormattingFromXml } = require("../src/docx/extractDocxFormatting");
const { checkApaFormatting } = require("../src/checks/checkApaFormatting");

function paragraph(text) {
  const heading = text.match(/^# (.*)$/);
  if (heading) {
    return `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t xml:space="preserve">${heading[1]}</w:t></w:r></w:p>`;
  }
  return `<w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
}

function documentXml(paragraphs) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphs.map(paragraph).join("")}</w:body>
</w:document>`;
}

function runCheck(paragraphs) {
  const extracted = extractDocxFormattingFromXml(documentXml(paragraphs));
  return checkApaFormatting(extracted).checks;
}

// "# " marks a paragraph styled as a Word heading.
const PAPER = [
  "Sleep and Memory",
  "# 1 Introduction",
  "Sleep supports memory consolidation (Smith &amp; Jones, 2020).",
  "References",
  "Smith, A., &amp; Jones, B. (2020). Sleep and memory. Journal of Sleep Research, 12(3), 45-67. https://doi.org/10.1000/xyz123",
];

test("a .docx paper still produces Rule cards", () => {
  const checks = runCheck(PAPER);
  assert.ok(checks.length > 0);
  for (const check of checks) {
    assert.ok(["pass", "fail", "review", "warn"].includes(check.status), `${check.rule}: ${check.status}`);
  }
});

test("only citation, reference and Markdown-leftover Rules remain in the run", () => {
  const rules = runCheck(PAPER).map((check) => check.rule).sort();
  assert.deepEqual(rules, [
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
