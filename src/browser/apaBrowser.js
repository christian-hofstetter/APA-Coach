import { invoke, isTauri } from "@tauri-apps/api/core";
import { check, linkTargets, checkLinks } from "../check.js";
import { sortFindings } from "../checks/findings.js";
export { hasReferenceListHeading } from "../check.js";

function summarizeChecks(checks) {
  const count = (status) => checks.filter((item) => item.status === status).length;
  return {
    totalChecks: checks.length,
    passed: count("pass"),
    failed: count("fail"),
    warn: count("warn"),
    review: count("review"),
    skipped: count("skipped"),
  };
}

// Runs the Check on the Pasted text. Fully offline: DOIs and URLs are only
// looked up by verifyLinks, when the student clicks „Links prüfen“.
// listMode ("body" | "referenceList") is the student's choice for Pasted text
// without a Reference list heading.
export function analyzePastedText(text, listMode) {
  const { rules, findings } = check(text, listMode);
  return {
    generatedAt: new Date().toISOString(),
    text,
    listMode,
    findings,
    checks: rules,
    summary: summarizeChecks(rules),
  };
}

const OFFLINE = { online: false, results: [] };

// Sends only the Reference list's DOIs and URLs to the Rust command (ADR 0002).
// Offline, outside the desktop app, or if the command fails, every link counts
// as „konnte nicht geprüft werden“ rather than as an error.
async function lookUpLinks(targets) {
  if (targets.length === 0) return { online: true, results: [] };
  if (!navigator.onLine || !isTauri()) return OFFLINE;
  try {
    return await invoke("verify_links", { targets });
  } catch {
    return OFFLINE;
  }
}

// „Links prüfen“: looks up the links and returns the report with the
// link Rule and its Findings added (replacing those of an earlier run).
export async function verifyLinks(report) {
  const lookup = await lookUpLinks(linkTargets(report.text, report.listMode));
  const linkRule = checkLinks(report.text, report.listMode, lookup);
  const checks = [...report.checks.filter((rule) => rule.id !== linkRule.id), linkRule];
  const findings = sortFindings([...report.findings.filter((finding) => finding.ruleId !== linkRule.id), ...linkRule.findings]);
  return { ...report, checks, findings, summary: summarizeChecks(checks), linksChecked: true };
}
