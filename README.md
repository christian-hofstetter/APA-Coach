<p align="center"><img src="apa-coach-logo.svg" alt="APA Coach" width="399"></p>

# APA Coach

A Windows desktop app that checks the in-text citations and the Reference list of text a psychology student pastes in, following APA 7 with German terms, and highlights where the problems are. The interface is German only. The Pasted text never leaves the PC: the only network access is „Links prüfen“, on click, and it sends only the DOIs and URLs of the Reference list (ADR 0002).

This is a fork of [APA Coach by Patrick Frank](https://github.com/PatrickFrankAIU/APA-Coach), ported to German and wrapped in a Tauri shell. Its version numbering restarts at **0.1.0**.

Licensed under the [GNU General Public License v3.0](LICENSE). You are free to use, modify, and distribute this software, but any distributed version — including modified versions — must also be released under the GPL v3.0 with source code available.

Terms used in code and docs are defined in [GLOSSARY.md](GLOSSARY.md); decisions are in [docs/adr/](docs/adr/).

---

## What it does

The student pastes plain text (a section, a whole paper or only the Reference list) and clicks „Prüfen“. One Check runs every Rule over the Pasted text and shows:

- **Markierter Text** (Annotated view): the Pasted text with every Finding highlighted; clicking a highlight explains it.
- **Rule cards**, grouped by status: „Nicht erfüllt“ (fail), „Überprüfen“ (review), „Erfüllt“ (pass).
- **„Als PDF speichern“**: the Annotated view and the Rule cards as an A4 PDF, with numbered notes for each Finding.

Formatting (margins, fonts, spacing, italics) is not checked: the input is plain text (ADR 0003, ADR 0005).

---

## Checks

| Check | What it verifies |
|---|---|
| References page | Detects the Reference list heading („Literaturverzeichnis", „Literatur" or „Referenzen"); without one, the student says whether the Pasted text is Fließtext or Literaturverzeichnis |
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
| Reference link verification | Only on „Links prüfen“: DOIs are looked up at Crossref (and, if Crossref doesn't know them, at the doi.org handle API) and URLs are requested from the desktop app. Flags dead links and Crossref records whose title, first author or year don't match the entry; links that couldn't be reached are reported as „konnte nicht geprüft werden“, not as errors |
| Unconverted markup symbols | Flags markdown asterisks (`*word*`, `**word**`) left in the Pasted text from AI-generated or copied content |

---

## How it works

APA Coach has four layers:

1. **Check entry point** (`src/check.js`) — `check(text, listMode?)` takes the pasted plain text, splits it into paragraphs (`src/checks/splitPastedText.js`, one paragraph per line) and runs every Rule. It is pure and synchronous: no DOM, no network, so it runs the same in Node (`npm test`) and in the webview.

2. **Rules** (`src/checks/checkApaFormatting.js`) — Each APA Rule is a separate deterministic function. It returns a structured result with a status (`fail`, `warn`, `review`, `pass` or `skipped`), its Findings with character positions in the Pasted text, and how-to-fix steps. All German text comes from `src/strings/de.js`. No AI or heuristic guessing — anything that can't be decided from the text is reported for review rather than assumed.

3. **Reference link verification** („Links prüfen“) — Runs only when the student clicks the button. `linkTargets(text, listMode?)` in `src/check.js` picks each Reference entry's DOI (or else its URL); only these go to the Rust command `verify_links` (`src-tauri/src/link_lookup.rs`), never the text. DOIs are looked up at the [Crossref API](https://api.crossref.org), identified as `APA-Coach-Desktop (+https://github.com/christian-hofstetter/APA-Coach)` with no email address (ADR 0002); URLs get a real request. The pure functions in `src-tauri/src/link_verdict.rs` (tested with `cargo test`) decide the verdict: for a URL, 404, 410 or a missing domain is dead, blocks and timeouts are „konnte nicht geprüft werden“, and 2xx/3xx is OK. A DOI that Crossref doesn't know may be registered with another agency (DataCite, mEDRA …), so it is then looked up at the [doi.org handle API](https://doi.org/api/handles/10.1000/182); it is dead only if the handle is not found there either. `checkLinks(text, listMode?, lookup)` turns dead links and Crossref title/author/year mismatches into Findings on the Reference entry. Up to 5 lookups run at once, bounded by a 13-second overall deadline.

4. **UI** (`src/browser/main.jsx`) — A React interface renders the CheckResult: the Annotated view, and the Rules grouped by status with expandable fix instructions. A print stylesheet produces the A4 PDF for „Als PDF speichern“.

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

The Pasted text is checked locally and never stored or transmitted (ADR 0002). There is no analytics. The webview runs incognito, so nothing is kept on disk between sessions, and its Content Security Policy allows no remote origins: the only network access is the Rust command behind „Links prüfen“, which sends the Reference list's DOIs and URLs and no email address.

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
- [Tauri v2](https://v2.tauri.app/) + Rust — desktop shell and the link lookup
- [Node.js](https://nodejs.org/) — runtime for local development and tests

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

This fork starts at 0.1.0. Upstream's history (v0.1.0–v1.4.3, the web app) is in [CHANGELOG.md](CHANGELOG.md).
