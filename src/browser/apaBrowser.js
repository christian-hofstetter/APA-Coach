import { check } from "../check.js";
export { hasReferenceListHeading } from "../check.js";
import { verifyReferenceLinks } from "../checks/verifyReferenceLinks.js";
import { ui } from "../strings/de.js";

function makeOfflineSkippedCheck() {
  const text = ui.offlineLinkCheck;
  return {
    id: "reference-link-verification",
    status: "skipped",
    passed: false,
    expected: text.expected,
    expectedText: text.expected,
    foundText: text.foundText,
    found: text.found,
    applicable: 0,
    checked: 0,
    matched: 0,
    failed: 0,
    unknown: 0,
    details: [],
    howToFix: [],
    resources: [],
    missingItems: [],
  };
}

// Runs the Check on the Pasted text, then (until ticket #14 moves link lookups
// behind their own button) verifies reference links in the browser.
// listMode ("body" | "referenceList") is the student's choice for Pasted text
// without a Reference list heading.
export async function analyzePastedText(text, listMode, onProgress) {
  const { rules, findings, referenceGroups } = check(text, listMode);
  const checks = [...rules];

  if (!navigator.onLine) {
    checks.push(makeOfflineSkippedCheck());
  } else {
    onProgress?.(ui.verifyingLinks);
    const offlineController = new AbortController();
    const handleOffline = () => offlineController.abort();
    window.addEventListener("offline", handleOffline, { once: true });
    let verifyCheck;
    try {
      verifyCheck = await verifyReferenceLinks(referenceGroups, offlineController.signal);
    } finally {
      window.removeEventListener("offline", handleOffline);
    }
    if (!navigator.onLine) {
      checks.push(makeOfflineSkippedCheck());
    } else if (verifyCheck) {
      checks.push(verifyCheck);
    }
  }

  const count = (status) => checks.filter((item) => item.status === status).length;

  return {
    generatedAt: new Date().toISOString(),
    text,
    findings,
    checks,
    summary: {
      totalChecks: checks.length,
      passed: count("pass"),
      failed: count("fail"),
      warn: count("warn"),
      review: count("review"),
      skipped: count("skipped"),
    },
  };
}
