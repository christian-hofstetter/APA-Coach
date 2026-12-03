# Adding or changing a Rule

A Rule is one deterministic APA check. It lives in `src/checks/checkApaFormatting.js`, has a stable kebab-case Rule id (never changes once released), and takes all its user-facing text from `src/strings/de.js`. Code and tests refer to a Rule only by its id, never by its display name.

## 1. Write the Rule function

Add a function to `src/checks/checkApaFormatting.js`. It receives `extracted` (and usually `referencesHeading`) and returns a Rule result. Return `null` when the Rule does not apply to this text (e.g. Citation alphabetical order without a multi-source citation); `checkApaFormatting` drops it.

Prefer reporting each mistake as a Finding and building the result with an existing helper rather than writing the result object by hand:

```js
// Works not yet published are cited „in Druck" (ADR 0004).
function checkCitationInPress(extracted, referencesHeading) {
  const id = "citation-in-press";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const match of p.text.matchAll(IN_PRESS_RE)) {
      applicable += 1;
      if (match[0] === "in Druck") continue;
      findings.push(findingInParagraph(id, "wrong-form", p, match.index, match[0].length));
    }
  }

  return citationRuleResult(id, findings, applicable);
}
```

Helpers:

- `citationRuleResult(id, findings, applicable, failStatus?)`: status from the Findings (`"fail"`, or `failStatus` such as `"review"`), German card text from `rules[id].card` (`expected`, `foundPass`, `foundFail(count)`), how-to-fix steps from the string table. The usual choice; the worked examples are `checkCitationInPress` and `checkUnconvertedMarkup`.
- `finishEntryRule(id, entries, flaggedEntries, findings, uncheckedEntries?)`: for Reference entry Rules over `getReferenceEntryLines(extracted, referencesHeading)`. Status is `"fail"` if any entry is flagged, otherwise `"review"` if any could not be read. Card text comes from `rules[id].card` (`expected`, `foundPass`, `foundFail(count)`, `foundUnknown`). The worked example is `checkReferenceYear`.
- `cardResult(id, status, foundText, { applicable?, failed?, unknown?, findings?, details? })`: for Rules whose status doesn't follow from a list of Findings (e.g. `checkReferencesPage`, `checkInlineCitations`, or `checkReferenceDOIs`, which reports `"review"`). `expected` comes from `rules[id].card`.
- `noReferenceEntriesResult(id, foundText?)`: the `"review"` result of a Reference entry Rule with no entries (`card.foundNone`).
- `finishCheck(id, expectedText, foundText, applicableParagraphs, failures, unknowns, details, howToFix?)`: the low-level paragraph-counting form behind `finishEntryRule`. It computes `status`, `matched` etc. from the `failures`/`unknowns` arrays.
- `getBodyParagraphs(extracted, referencesHeading)` (body text before the Reference list), `getParagraphsByRole(extracted, role)` (roles `"body"`, `"heading"`, `"blank"`), `getHowToFix(id)`.

Rule result fields the interface reads: `id`, `status` (`"pass"`, `"fail"`, `"warn"`, or `"review"` when it could not be verified), `expectedText`, `foundText`, `details`, `howToFix` (shown only on fail), `findings`. Rules carry no help links: the app makes no external links (ADR 0002). All of these texts are German and come from `src/strings/de.js`; never write English or other inline text in a Rule result.

## 2. Report Findings with positions

A failing Rule says *where* the problem is, so the Annotated view can highlight it. Build each Finding with `findingInParagraph(ruleId, kind, paragraph, index, length, data?)` from `src/checks/findings.js`. `index`/`length` locate the span inside `paragraph.text`; the helper adds `paragraph.start`, so the Finding's `start`/`end` are offsets into the Pasted text (end exclusive). Use the original paragraphs from `extracted.paragraphs`, not merged Reference entries (their joined text no longer maps onto the Pasted text).

For a Reference entry spread over several lines, use `findingInEntry(ruleId, kind, entry, index, length, data?)`, also from `src/checks/findings.js`. Its `entry` comes from `getReferenceEntryLines`: `{ lines, text }`, where `text` is the lines joined with `"\n"` and `index` is an offset into that `text`. A span that crosses a line break is cut at the end of its first line.

A Finding is `{ ruleId, kind, start, end, text, message, howToFix, example }`. `check()` returns each Rule's Findings on the Rule and all Findings in text order as `CheckResult.findings`. Rules without Findings get `[]`.

## 3. Add the Rule's German text

Add an entry under `rules` in `src/strings/de.js`, keyed by the Rule id: `name` (card title), `category` (`"citations"`, `"references"` or `"other"`), `howToFix`, optional `example`, `card`, and `findings: { <kind>: { message, howToFix, example } }` for every Finding kind the Rule creates. The comment at the top of that file documents each field. `findingInParagraph` throws if a kind has no text. `test/ruleStrings.test.js` fails if a Rule has no entry or an entry has no Rule.

## 4. Register the Rule

Add the call to the `checks` array in `checkApaFormatting`. Reference list Rules go inside the `referencesHeading ? [...]` block (and inside `hasCitations ? [...]` when they match citations against entries). Add the function to `module.exports` at the bottom of the file if a test or `src/check.js` needs it.

If you add a new CommonJS module under `src/`, nothing else is needed: the Vite bridge in `vite.config.js` converts every `src/**/*.js` with a top-level `module.exports = { ... }` to an ES module (`test/viteBridge.test.js` guards this). Keep its imports in the form `const { a, b } = require("./x");`.

## 5. Test through `check()`

Tests go through `check(text, listMode?)` (and `checkLinks` for „Links prüfen“) only, and assert on the returned CheckResult, never on internal parsers. Assert exact `start`/`end` of Findings (see `test/findings.test.js`). If the Rule always runs, add its id to the list in `test/check.test.js`; if it is conditional, make sure the sample in `test/ruleStrings.test.js` triggers it. `test/portedRules.test.js` runs every Rule over German samples and fails on English words in card text, how-to-fix steps or Finding texts (quotations, asides in parentheses and URLs are ignored). It also fails on any `resources` links. If your Rule's failing case isn't covered by a sample there, add one.

## 6. Document it

Add a row to the checks table in `README.md`.

## What `extracted` contains

`check()` in `src/check.js` builds `extracted` from the Pasted text with `splitPastedText` (`src/checks/splitPastedText.js`). The Pasted text is plain (ADR 0005), so there is no formatting data.

| Field | Description |
|---|---|
| `extracted.paragraphs` | One entry per line of the Pasted text. Each has `.index` (1-based), `.start` (character offset into the Pasted text), `.text` and `.role` (`"body"`, `"heading"` or `"blank"`). `.runs` and `.hyperlinkUrls` are always empty. |
