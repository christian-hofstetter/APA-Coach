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
const {
  checkApaFormatting,
  findReferenceListHeading,
  resolveReferenceList,
  referenceLinkTargets,
  checkReferenceLinks,
} = require("./checks/checkApaFormatting");
const { sortFindings } = require("./checks/findings");

// CheckResult.summary: how many Rules have each status. Also recomputed after
// „Links prüfen“ adds the link Rule.
function summarize(rules) {
  const count = (status) => rules.filter((rule) => rule.status === status).length;
  return {
    totalRules: rules.length,
    passed: count("pass"),
    failed: count("fail"),
    warn: count("warn"),
    review: count("review"),
    skipped: count("skipped"),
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

// „Links prüfen“ (ADR 0002). The network lookup is the Rust command
// `verify_links`; these two pure functions sit on either side of it.
//
// linkTargets(text, listMode?) → [{ kind: "doi" | "url", value }]
//   The DOIs and URLs of the Reference list, once each: exactly what is sent
//   to the lookup. Never the Pasted text itself.
//
// checkLinks(text, listMode?, lookup) → the „reference-link-verification“ Rule
//   lookup is what `verify_links` returned: { online, results: [{ kind, value,
//   verdict: "ok" | "dead" | "unverifiable", crossref }] }. Dead links and
//   Crossref records that don't match their entry become Findings on that
//   Reference entry; links that couldn't be verified don't.
function referenceListOf(text, listMode) {
  const paragraphs = splitPastedText(String(text ?? ""));
  return { extracted: { paragraphs }, referencesHeading: resolveReferenceList(paragraphs, listMode).referencesHeading };
}

function linkTargets(text, listMode) {
  const { extracted, referencesHeading } = referenceListOf(text, listMode);
  return referenceLinkTargets(extracted, referencesHeading);
}

function checkLinks(text, listMode, lookup) {
  const { extracted, referencesHeading } = referenceListOf(text, listMode);
  const rule = checkReferenceLinks(extracted, referencesHeading, lookup);
  return { ...rule, findings: sortFindings(rule.findings) };
}

// Whether the Pasted text has a Reference list heading, so the paste screen
// knows whether to offer the „Fließtext" / „Literaturverzeichnis" choice.
function hasReferenceListHeading(text) {
  return findReferenceListHeading(splitPastedText(String(text ?? ""))) !== null;
}

module.exports = { check, summarize, hasReferenceListHeading, linkTargets, checkLinks };
