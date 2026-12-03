// The Check entry point: one run of every Rule over the Pasted text.
//
// check(text, listMode?) → CheckResult
//   text      the Pasted text, plain (ADR 0005)
//   listMode  optional "body" | "referenceList", for Pasted text without a
//             reference list heading (honoured from ticket #6 on)
//
// Pure and synchronous: no DOM, no network. Runs identically in Node and in the
// webview.

const { splitPastedText } = require("./checks/splitPastedText");
const { checkApaFormatting } = require("./checks/checkApaFormatting");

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

function check(text, listMode) { // eslint-disable-line no-unused-vars
  const paragraphs = splitPastedText(String(text ?? ""));
  const { checks: rules, referenceGroups } = checkApaFormatting({ paragraphs });
  return { rules, summary: summarize(rules), referenceGroups };
}

module.exports = { check };
