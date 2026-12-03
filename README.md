<p align="center"><img src="apa-coach-logo.svg" alt="APA Coach" width="399"></p>

# APA Coach

A client-side tool for checking APA 7 formatting in Word documents. Upload a `.docx` file and get an instant report. Runs entirely within the browser — your paper never leaves your device. Report can be printed to a PDF.

> **Note:** APA Coach is in active development. Always review your paper manually before submitting.

**Version 1.4.3** — Last updated September 29, 2026

Contact pfrank@aiuniv.edu with questions, comments, or bug reports.

Licensed under the [GNU General Public License v3.0](LICENSE). You are free to use, modify, and distribute this software, but any distributed version — including modified versions — must also be released under the GPL v3.0 with source code available. It may not be used as the basis for proprietary closed-source software.

---

## What it does

APA Coach reads the formatting metadata inside a `.docx` file and checks it against APA 7th edition requirements. It produces a report organized into three categories:

- **Failed** — formatting errors that should be corrected before submission
- **Review** — items that may be correct but couldn't be fully verified from the file alone (e.g., a DOI that resolves to a different source, or a page break that couldn't be confirmed)
- **Passed** — items that meet APA expectations

Each result card explains what was found, what APA expects, and (for failures) step-by-step instructions for fixing the issue in Microsoft Word.

The report can be printed or saved as a PDF directly from the browser using the Print / Save as PDF button in the Report Summary card.

---

## Checks

| Check | What it verifies |
|---|---|
| References page | Detects a References page near the end of the document |
| In-text citations | At least one (Author, Year) citation found in the body |
| Personal communication | „persönliche Mitteilung" with initials and a German date (3. März 2024); flags English "personal communication" and any personal communication that also appears in the Literaturverzeichnis |
| Secondary citations | Secondary citations use „zitiert nach" (or „zit. nach"); flags English "as cited in" |
| Citation ampersand | „&" inside parenthetical citations, „und" in running text |
| Citation et al. format | „et al." from three authors on (APA 7), never „u. a.", spelled with a period after "al" only |
| Citation comma | Commas are present between author and year: (Author, Year); no trailing commas after year |
| Citation no-date format | No date is written „n. d."; flags "n.d.", "N.D.", „o. J." and similar |
| Citation page format | Page references use „S."; flags "p.", "pp.", "pg." and „Seite" |
| Citation in press | Unpublished works are cited „in Druck"; flags "in press" and „im Druck" |
| Citation multiple sources | Multiple sources in one parenthetical are separated by semicolons: (Markos, 1999; Traxel, 1974) |
| Citation alphabetical order | Multiple sources in one parenthetical are in alphabetical order, umlauts sorted as their base letter |
| Citation year suffix | When two works by the same author share a year, both citation and reference entry carry the same letter suffix (2020a, 2020b) |
| Reference completeness | Flags broken reference entries split across paragraphs and bare-URL entries |
| Uncited references | Every reference entry has a matching in-text citation, including „(in Druck)" and „(n. d.)" entries; personal communications are left out |
| Unmatched citations | Every in-text citation has a matching reference entry (first author or group author/title, and year); flags a year that differs from the entry's; never personal communications, and in „zitiert nach" only the source that was read |
| Citation title format | A work with no author that is part of a larger work (article, chapter, web page) has its title in quotation marks in the citation: („Titel", 2021); book titles would need italics, which plain text can't show, so they are not checked |
| Reference DOI/URL | Each reference includes a visible DOI or URL |
| Reference DOI format | DOIs use the full https://doi.org/ URL format; flags „doi:", „DOI:", dx.doi.org, http://doi.org and bare DOIs (10.xxxx/...), each with the corrected link |
| Reference forbidden phrases | Flags „Abgerufen von", "Retrieved from", "Available at" and "accessed" before or after URLs; „Abgerufen am …, von" stays allowed |
| Reference short link | Reference URLs link to a specific page, not just a domain homepage |
| Unapproved source | References do not use websites that are not citable academic sources (upstream's list of 145+ domains, from [AIU](https://careered.libguides.com/AIUS/unacceptablewebsites): Wikipedia, essay mills, Q&A sites) |
| Reference authors | Author names use „Nachname, Initialen" with correct initials and spacing; „, &" (with the comma, APA 7) before the last author, never „und"/"and" or "et al." |
| Reference year format | Publication year (or German date, or „n. d.") is in parentheses immediately after the author(s), followed by a period |
| References alphabetical order | Entries are sorted by all authors, then year, with ä = a, ö = o, ü = u, ß = ss; a particle written as part of the surname („von Goethe, J. W.") counts (Heidelberg 2020) |
| Reference title capitalization | English titles (the entry language is detected) use sentence case; flags runs of capitalised words (Title Case) and a lowercase subtitle after a colon. German titles keep their capitalised nouns and are not checked; journal names keep their own capitalization. Italics are not checked (plain-text input) |
| Reference punctuation | Flags incorrect page-range prefixes ("pp." not used in journal references), missing volume/issue spacing, and hyphen vs. en dash in page ranges |
| Reference abbreviation convention | Each Reference entry's language (German or English) is detected; German entries use „Hrsg.", „Aufl." and „S.", English entries may use „Eds.", „ed." and „pp."; flags English entries that mix the two conventions within the list |
| Reference publisher location | Flags APA 6 publisher locations („Göttingen: Hogrefe"); APA 7 names only the publisher |
| Reference access phrase | Flags APA 6 „Zugriff am …" and „Verfügbar unter" before URLs; „Abgerufen am …, von" stays allowed |
| Reference link verification | DOIs are verified against CrossRef — flags mismatches where the DOI resolves to a different source than the reference claims; URLs cannot be verified from the browser (status codes are inaccessible via cross-origin fetch) and are noted for manual review |
| Unconverted markup symbols | Flags markdown asterisks (`*word*`, `**word**`) left in the document from AI-generated or pasted content that should be converted to Word formatting |

---

## How it works

APA Coach runs entirely in the browser using three layers:

1. **Check entry point** (`src/check.js`) — `check(text, listMode?)` takes the pasted plain text, splits it into paragraphs (`src/checks/splitPastedText.js`, one paragraph per line) and runs every Rule. It is pure and synchronous: no DOM, no network, so it runs the same in Node (`npm test`) and in the browser.

2. **Checking** (`src/checks/checkApaFormatting.js`) — Each APA rule is implemented as a separate deterministic function. Checks produce a structured result object with a status (`fail`, `review`, or `pass`), human-readable found/expected text, diagnostic details, and how-to-fix steps. No AI or heuristic guessing — only values that can be read from the file are evaluated; anything else is flagged as unverifiable rather than assumed.

3. **Reference link verification** („Links prüfen“) — Runs only when the student clicks the button. `linkTargets(text, listMode?)` in `src/check.js` picks each Reference entry's DOI (or else its URL); only these go to the Rust command `verify_links` (`src-tauri/src/link_lookup.rs`), never the text. DOIs are looked up at the [Crossref API](https://api.crossref.org), identified as `APA-Coach-Desktop (+https://github.com/christian-hofstetter/APA-Coach)` with no email address (ADR 0002); URLs get a real request. The pure function `link_verdict` (`src-tauri/src/link_verdict.rs`, tested with `cargo test`) maps 404, 410 or a missing domain to dead, blocks and timeouts to „konnte nicht geprüft werden“, and 2xx/3xx to OK. `checkLinks(text, listMode?, lookup)` turns dead links and Crossref title/author/year mismatches into Findings on the Reference entry. Up to 5 lookups run at once, bounded by a 13-second overall deadline.

4. **UI** (`src/browser/main.jsx`) — A React interface renders the structured report. Results are grouped by status, with color-coded badges and expandable fix instructions. A print stylesheet produces a clean paginated PDF when the student uses the Print / Save as PDF button.

---

## Desktop app (Tauri)

The app ships as a Tauri v2 shell (ADR 0001): `src-tauri/` holds the Rust side, and the Vite build in `dist/` runs inside the webview.

### Windows release

Pushing a tag that starts with `v` runs `.github/workflows/release.yml` on a `windows-latest` runner. It builds the portable, unsigned `APA-Coach.exe` (no installer, no auto-update) and attaches it to a GitHub Release whose notes come from `.github/release-notes.md`. A tag with a suffix, such as `v1.0.0-rc.1`, creates a prerelease.

### Local Linux dev build

Linux builds are for development only.

1. Install Rust with [rustup](https://rustup.rs/) and Node.js 22.
2. Install Tauri's system libraries. On Debian/Ubuntu:
   ```sh
   sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
   ```
   Other distributions: see [Tauri's prerequisites](https://v2.tauri.app/start/prerequisites/).
3. Install the JavaScript dependencies: `npm install`.
4. Start the app with hot reload: `npm run tauri dev`.
5. Build a release binary without packaging: `npm run tauri -- build --no-bundle`. The binary lands in `src-tauri/target/release/APA-Coach`.

`npm run dev` still serves the interface alone in a browser, and `npm test` runs the Check tests from Node.

---

## Privacy

Files are processed locally in your browser using the [File API](https://developer.mozilla.org/en-US/docs/Web/API/File_API). Nothing is uploaded, stored, or transmitted. Closing the tab clears everything.

---

## Running locally

```bash
npm install
npm test
npm run dev
```

Then open `http://localhost:5173/APA-Coach/`, paste text and click „Prüfen“.

To build for production:

```bash
npm run build
```

---

## Tech stack

- [Vite](https://vitejs.dev/) + [React](https://react.dev/) — build tooling and UI
- [Node.js](https://nodejs.org/) — runtime for local development

---

## Project rules

See [AGENTS.md](AGENTS.md). The short version: no LLMs in application logic, all checks are deterministic, each APA rule is a separate function, output is structured JSON before rendering.

---

## License

Copyright (C) 2026 Patrick Frank

APA Coach is licensed under the GNU General Public License v3.0 (GPL-3.0).

See the [LICENSE](LICENSE) file for details.

---

## Changelog

**v1.4.3** — July 24, 2026
Added two new checks: Citation alphabetical order (APA 8.12 — flags multi-source parentheticals not sorted alphabetically by author, and shows the corrected order) and Citation title format (APA 8.14 — flags a no-author citation whose italics/quotation-mark formatting doesn't match its reference entry). Both are only emitted when the paper contains an applicable case. Extended the regression fixture to also cover `testingperfect.docx`, confirming neither new check produces a false positive on a clean paper. Updated "Citation multiple sources" to note that sources must also be alphabetical, and fixed its example, which was itself out of order.

**v1.4.2** — July 24, 2026
Fixed citation/reference matching false positives: canonicalized name matching (diacritics, quotes, title-based keys, "et al." variants) so a malformed citation or a no-author title citation no longer produces a spurious unmatched/uncited result. Added an anchored fallback for references missing parentheses around the year, and fixed a reference-segmentation bug where such entries were silently merged into the previous entry. Added a year-mismatch message to Unmatched citations. Split Reference hanging indent into that check plus a new Reference completeness check. Added stable per-category issue numbering to the report. Added a regression fixture (wired into `npm test`) that locks in exact check counts for a sample paper and re-runs the pipeline 10x to guard determinism.

**v1.4.1** — July 3, 2026
Beta tester feedback round: improved reference parser to correctly classify Frontiers/PLoS-style journal articles (volume:article format) and "Available at:" entries, resolving spurious "review" status on the Reference italics check. Added new References alphabetical order check. Reordered report categories to Paper formatting → Citations → References. Updated instructions for Reference title capitalization, Reference italics, Reference punctuation, and References page checks for clarity. Fixed dead link in Reference authors help resources.

**v1.4.0** — June 27, 2026
Added 9 new checks based on library reviewer testing: heading numbering, heading capitalization, heading bold, heading level alignment, references start on new page, references numbered, citation comma, reference DOI format, and reference forbidden phrases. Fixed false positives in citation matching, reference italics, and title-case detection. Renamed "Inline citations" to "In-text citations". Full details in [edgecases.md](edgecases.md) and [CHANGELOG.md](CHANGELOG.md).

**v1.3.0–1.3.2** — May 23, 2026
Report Summary navigation index with per-category counts and clickable links. Color-coded summary cards. Category headings with Back to top links. Fixed paragraph spacing false positive when only one spacing side is explicitly set.

**v1.2.0** — May 23, 2026
Reference author checks expanded: detects missing space between initials, first-name-first order, lowercase name particles, all-caps last names, and full first names instead of initials. Per-reference callouts in author, year, and title capitalization cards. Fixed run boundary spaces and book-chapter classification.

**v1.1.0** — May 22, 2026
Added reference author format checks, reference title capitalization, unconverted markup symbols detection, and broken reference merging. Renamed "References formatting" to "Reference hanging indent."

**v1.0.0** — May 21, 2026
First stable release. Added CITATION.cff. Removed Beta label.

**v0.9.x** — May 11–20, 2026
PWA support and offline mode, print/save as PDF, reference link verification via CrossRef API, GoatCounter analytics, and session restore.

**v0.8.x** — May 10–11, 2026
Reference link verification (DOI via CrossRef, URL liveness). Fixed URL verification false positive for CORP-blocked sites.

**v0.1.0–0.7.x** — May 1–9, 2026
Initial release through PWA launch. Core APA checks, visual examples on fail cards, page numbering check, unapproved source check, compact header, and session restore.
