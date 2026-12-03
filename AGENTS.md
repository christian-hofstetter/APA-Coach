# APA Coach Rules

- Do NOT use LLMs in application logic
- All APA checks must be deterministic
- Prefer simple, readable code for teaching purposes
- Each APA rule must be implemented as a separate function
- Output must be structured JSON before rendering

---

## How to add a new check

### 1. Write the check function in `src/checks/checkApaFormatting.js`

Every check is a plain function that receives the `extracted` object (see below) and returns a result object. The simplest checks look like this:

```js
function checkMyNewRule(extracted) {
  const id = "my-new-rule";  // stable Rule id: kebab-case, never changes once released
  const expected = "APA expects ...";

  // Your logic here. Use extracted.paragraphs.
  const failed = false;
  const status = failed ? "fail" : "pass";

  return {
    id,
    status,                       // "pass" | "fail" | "review"
    passed: status === "pass",
    expected,
    expectedText: expected,       // human-readable version of the expectation
    foundText: failed             // one sentence summarizing what was found
      ? "What was wrong."
      : "What looked correct.",
    applicable: 1,
    checked: 1,
    matched: failed ? 0 : 1,
    failed: failed ? 1 : 0,
    unknown: 0,
    found: status === "pass" ? "Detected OK" : "Issue detected",
    applicableParagraphs: 0,
    details: ["One or more diagnostic sentences shown in the expanded card."],
    howToFix: status === "fail" ? ["Step 1.", "Step 2."] : [],
    resources: status === "fail" ? [{ label: "Link text", url: "https://..." }] : [],
  };
}
```

**Key fields:**
- `status` — `"pass"` (green), `"fail"` (red), or `"review"` (orange/unverifiable)
- `howToFix` — step-by-step fix instructions; only shown when `status === "fail"`
- `resources` — help links; only shown when `status === "fail"`
- `applicableParagraphs` — number of paragraphs the check applied to (0 for document-level checks)

For checks that iterate over paragraphs, use the helper `getParagraphsByRole(extracted, role)` (roles: `"body"`, `"heading"`, `"blank"`). Use `finishCheck(...)` to build the return value — it computes `status`, `matched`, etc. automatically from your `failures` and `unknowns` arrays. Look at `checkReferenceYear` or `checkReferenceDOIFormat` for a worked example.

### 2. Add the Rule's text to the German string table

All user-facing text lives in `src/strings/de.js`. Add an entry under `rules` keyed by the Rule id from step 1, with its German `name` (the card title), its `category` (`"citations"`, `"references"` or `"other"`), its `howToFix` steps and, optionally, a wrong/right `example`. The comment at the top of that file explains each field. `getHowToFix(id)` reads the steps from there. Never compare against a Rule's display name: code and tests use the id.

### 2a. Report Findings with positions

A failing Rule should say *where* in the Pasted text the problem is, so the Annotated view can highlight it. Return a `findings` array on the Rule result (Rules without one get `[]`). Build each Finding with `findingInParagraph` from `src/checks/findings.js`:

```js
const { findingInParagraph } = require("./findings");

for (const match of paragraph.text.matchAll(MY_RE)) {
  findings.push(findingInParagraph(id, "my-kind", paragraph, match.index, match[0].length));
}
return { ...finishCheck(/* ... */), findings };
```

`index`/`length` locate the span inside `paragraph.text`; the helper adds `paragraph.start`, so the Finding's `start`/`end` are offsets into the Pasted text (end exclusive). Use the original paragraphs from `extracted.paragraphs` (not merged Reference entries, whose text is joined and no longer maps onto the Pasted text). A Finding is `{ ruleId, kind, start, end, text, message, howToFix, example }`. Its German `message`, `howToFix` and corrected `example` come from the string table entry `rules[id].findings[kind]` (see the comment at the top of `src/strings/de.js`); each may be a function of the flagged text. `check()` also returns all Findings in text order as `CheckResult.findings`. Tests assert exact `start`/`end` through `check()` (see `test/findings.test.js`). `unconverted-markup` is the worked example.

### 3. Register the check in `checkApaFormatting`

Add your function call to the `checks` array inside `checkApaFormatting`:

```js
const checks = [
  // ... existing checks ...
  checkMyNewRule(extracted),   // ← add here
];
```

If your check only applies when a References page exists, add it inside the `referencesHeading ? [...]` block.

### 4. Export the function

Add it to the `module.exports` at the bottom of the file:

```js
module.exports = {
  // ... existing exports ...
  checkMyNewRule,
};
```

### 5. Add a case to the README checks table

Update the table in `README.md` with a row for your new check so users know what it covers.

---

### What `extracted` contains

The `extracted` object is built by `check(text, listMode?)` in `src/check.js` from the Pasted text, via `splitPastedText` in `src/checks/splitPastedText.js`. The Pasted text is plain (ADR 0005), so there is no formatting data.

| Field | Description |
|---|---|
| `extracted.paragraphs` | One entry per line of the Pasted text. Each has `.index` (1-based), `.start` (character offset into the Pasted text), `.text` and `.role` (`"body"`, `"heading"` or `"blank"`). `.runs` and `.hyperlinkUrls` are always empty. |

Tests go through `check()` only (see `test/check.test.js`) and assert on the returned CheckResult, never on internal parsers.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on the fork `christian-hofstetter/APA-Coach` (not upstream). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
