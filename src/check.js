// The Check entry point: one run of every Rule over the Pasted text.
//
// check(text, listMode?) → CheckResult
//   text      the Pasted text, plain (ADR 0005)
//   listMode  optional "body" | "referenceList": what the Pasted text is when it
//             has no Reference list heading („Literaturverzeichnis", „Literatur",
//             „Referenzen"). Ignored when the heading is present.
//
// CheckResult.rules lists every Rule with its status and its `findings`;
// CheckResult.findings lists all Findings of all Rules in text order. A Finding's
// start/end are character offsets into `text` (shape: src/checks/findings.js).
//
// CheckResult.hasReferenceListHeading tells the interface whether to offer the
// „Fließtext" / „Literaturverzeichnis" choice.
//
// Pure and synchronous: no DOM, no network. Runs identically in Node and in the
// webview.

const { splitPastedText } = require("./checks/splitPastedText");
const { checkApaFormatting, findReferenceListHeading } = require("./checks/checkApaFormatting");
const { sortFindings } = require("./checks/findings");

function summarize(rules) {
  const count = (status) => rules.filter((rule) => rule.status === status).length;
  return {
    totalRules: rules.length,
    passed: count("pass"),
    failed: count("fail"),
    warn: count("warn"),
    review: count("review"),
  };
}

function check(text, listMode) {
  const paragraphs = splitPastedText(String(text ?? ""));
  const { checks, referenceGroups, hasReferenceListHeading } = checkApaFormatting({ paragraphs }, { listMode });
  // Rules that do not report positions yet get an empty findings list.
  const rules = checks.map((rule) => ({ ...rule, findings: rule.findings ?? [] }));
  const findings = sortFindings(rules.flatMap((rule) => rule.findings));
  return { rules, findings, summary: summarize(rules), referenceGroups, hasReferenceListHeading };
}

// Whether the Pasted text has a Reference list heading, so the paste screen
// knows whether to offer the „Fließtext" / „Literaturverzeichnis" choice.
function hasReferenceListHeading(text) {
  return findReferenceListHeading(splitPastedText(String(text ?? ""))) !== null;
}

module.exports = { check, hasReferenceListHeading };
