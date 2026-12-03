import { check } from "../check.js";
export { hasReferenceListHeading } from "../check.js";
import { verifyReferenceLinks } from "../checks/verifyReferenceLinks.js";

function makeOfflineSkippedCheck() {
  return {
    rule: "Reference link verification",
    status: "skipped",
    passed: false,
    expected: "Each DOI should resolve to the source it claims to cite. Each URL should load and lead to the cited page.",
    expectedText: "Each DOI should resolve to the source it claims to cite. Each URL should load and lead to the cited page.",
    foundText: "No internet connection — reference links were not checked. Your formatting results above are complete.",
    found: "Skipped (offline)",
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
  const { rules, referenceGroups } = check(text, listMode);
  const checks = [...rules];

  if (!navigator.onLine) {
    checks.push(makeOfflineSkippedCheck());
  } else {
    onProgress?.("Verifying references…");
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
