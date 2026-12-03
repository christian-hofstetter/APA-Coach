// The German string table: every user-facing string of the app lives here.
//
// `ui` holds the interface text (buttons, headings, summary, empty states).
// `rules` holds each Rule's display text, keyed by its stable Rule id. The id
// is what check() puts on every Rule result (`rule.id`); nothing in the app
// looks a Rule up by its display name.
//
// Adding or translating a Rule's messages: find the entry under the Rule's id
// below (or add one) and fill in its fields:
//   name      the Rule card title
//   category  "citations" | "references" | "other" (see `categories`)
//   howToFix  step-by-step fix notes, shown when the Rule fails; a step that
//             starts with "Hinweis:" is shown as a note below the steps
//   example   optional wrong/right illustration, shown when the Rule fails.
//             Line kinds: "body" (Fließtext), "ref" (Literaturangabe),
//             "divider", "missing". Inline marks: *kursiv*, [[Zitation]],
//             [[!markierte Zitation]], ==markierter Text==.
//   card      optional German card text the Rule reads instead of its old
//             English expected/found sentences (fields are Rule-specific until
//             every Rule is ported; see "unconverted-markup")
//   findings  the text of the Rule's Findings (the highlights in the Annotated
//             view), one entry per kind of mistake the Rule flags:
//               findings: { <kind>: { message, howToFix, example } }
//             message   what is wrong at the highlighted spot
//             howToFix  one short note on how to fix it
//             example   the corrected example
//             Each field is a string or a function of the flagged text, e.g.
//             example: (text) => text.replace(/\*/g, "").
//             The Rule creates a Finding with
//               findingInParagraph(ruleId, kind, paragraph, index, length)
//             from src/checks/findings.js, where index/length locate the span
//             inside paragraph.text; the Finding's start/end are offsets into
//             the Pasted text.
// Rule ids are kebab-case, language-neutral and never change once released.

const { toSentenceCase } = require("../checks/sentenceCase");

const ui = {
  documentTitle: "APA Coach",
  logoAlt: "APA Coach",
  heading: "APA-7-Zitationen und Literaturverzeichnis prüfen",
  intro: "Füge Text aus Word ein: einen Abschnitt, eine ganze Arbeit oder nur das Literaturverzeichnis. Dein Text bleibt auf diesem Computer.",
  formattingNotChecked: "Formatierung (Seitenränder, Schrift, Abstände, Einzüge) wird nicht geprüft – nur Zitationen und Literaturverzeichnis. Auch Kursivschrift wird nicht geprüft, weil der Text ohne Formatierung eingefügt wird.",

  pasteLabel: "Eingefügter Text",
  pastePlaceholder: "Text oder Literaturverzeichnis hier einfügen.",
  checkButton: "Prüfen",
  listModeLegend: "Keine Überschrift „Literaturverzeichnis“ gefunden. Der eingefügte Text ist:",
  listModeBody: "Fließtext",
  listModeReferenceList: "Literaturverzeichnis",
  checking: "Prüfung läuft …",
  checkLinks: "Links prüfen",
  checkLinksHint: "Fragt die DOIs und URLs aus dem Literaturverzeichnis online ab. Dabei wird nur der Link gesendet, nie dein Text.",
  verifyingLinks: "Links werden geprüft …",
  checkFailed: "Der Text konnte nicht geprüft werden.",

  editText: "Text bearbeiten",
  recheck: "Erneut prüfen",
  annotatedViewHeading: "Markierter Text",
  annotatedViewHint: (count) =>
    count === 0
      ? "Im Text ist keine Stelle markiert."
      : `${count === 1 ? "1 Stelle ist" : `${count} Stellen sind`} markiert. Klicke auf eine Markierung, um den Hinweis zu sehen.`,
  findingHowToFixLabel: "So behebst du es:",
  findingExampleLabel: "Richtig:",
  closeFinding: "Hinweis schließen",

  summaryEyebrow: "Zusammenfassung",
  summaryReady: "Alle geprüften Regeln erfüllt",
  summaryFailedRules: (count) => (count === 1 ? "1 Regel nicht erfüllt" : `${count} Regeln nicht erfüllt`),
  summaryToReview: (count) => (count === 1 ? "1 Regel solltest du noch überprüfen." : `${count} Regeln solltest du noch überprüfen.`),
  summaryRulesChecked: (count) => `APA Coach hat ${count} Regeln auf den eingefügten Text angewendet.`,
  summaryTotalsLabel: "Ergebnisse nach Status",
  saveAsPdf: "Als PDF speichern",
  pdfFileName: "APA-Coach-Bericht",

  statusLabel: {
    fail: "nicht erfüllt",
    warn: "Warnung",
    review: "überprüfen",
    pass: "erfüllt",
    skipped: "nicht geprüft",
  },
  issueNumberTitle: (category, number) => `${category}, Nr. ${number}`,
  backToTop: "Nach oben",
  backToTopArrow: "↑ Nach oben",

  showAllItems: (count) => `Alle ${count} anzeigen`,
  showFewerItems: "Weniger anzeigen",
  showHowToFix: "So behebst du es",
  hideHowToFix: "Ausblenden",
  moreHelp: "Weitere Hilfe",

  reportTitle: "APA-Prüfbericht",
  reportMeta: (date, version) => `Geprüft am ${date} – APA Coach v${version}`,
  dateLocale: "de-DE",
  rulesLabel: "APA-Regeln",
  groups: {
    fail: { heading: "Nicht erfüllt", intro: "Diese Punkte solltest du vor der Abgabe korrigieren." },
    warn: { heading: "Warnungen", intro: "Diese Punkte könnten ein Problem sein. Öffne jeden Link und prüfe, ob er zur gewünschten Quelle führt." },
    review: { heading: "Überprüfen", intro: "Diese Punkte sind nicht unbedingt falsch, sollten aber noch einmal geprüft werden." },
    pass: { heading: "Erfüllt", intro: "Diese Punkte entsprechen APA 7." },
    skipped: { heading: "Nicht geprüft (offline)", intro: "" },
  },

  appInfoLabel: "Informationen zur Anwendung",
  betaNotice: "APA Coach wird noch weiterentwickelt. Die Prüfung kann Probleme übersehen oder fälschlich melden. Prüfe deine Arbeit vor der Abgabe immer auch selbst.",
  versionLabel: "Version",
  lastUpdatedLabel: "Zuletzt aktualisiert",
  lastUpdated: "24. Juli 2026",
  maintainedOnBefore: "Dieses Projekt wird auf ",
  maintainedOnLink: "GitHub",
  maintainedOnAfter: " gepflegt.",
  reportProblemsTo: "Probleme bitte melden an ",
  reportProblemsHint: "Wenn du ein Problem meldest, hänge bitte eine Kopie deiner Arbeit an, damit ich es nachvollziehen kann. Danke!",
  resourcesHeading: "Nützliche Links",
  footerCopyright: "APA Coach © 2026 Patrick Frank",
  footerLicense: "Lizenz: GPL-3.0",

  // About box („Über APA Coach“). URLs are shown as text because the desktop
  // window does not open external links.
  about: {
    button: "Über APA Coach",
    title: "Über APA Coach",
    version: (version) => `Version ${version}`,
    license: "Lizenz: GNU General Public License, Version 3 (GPL-3.0). Du darfst dieses Programm nutzen, verändern und weitergeben, sofern jede weitergegebene Fassung ebenfalls unter der GPL-3.0 mit Quellcode veröffentlicht wird.",
    upstreamCredit: "Dieses Programm basiert auf APA Coach von Patrick Frank:",
    upstreamUrl: "https://github.com/PatrickFrankAIU/APA-Coach",
    sourceLabel: "Quellcode dieser Fassung:",
    sourceUrl: "https://github.com/christian-hofstetter/APA-Coach",
    close: "Schließen",
  },
};

// The same abbreviation in the other convention, for Finding examples:
// „Hrsg.“ ↔ „Eds.“, „2. Aufl.“ ↔ „2nd ed.“, „S. 3–25“ ↔ „pp. 3–25“.
function englishOrdinal(number) {
  const n = Number(number);
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
}

function swapAbbreviation(text) {
  let match;
  if (/^Hrsg\.$/u.test(text)) return "Eds.";
  if (/^Eds?\.$/u.test(text)) return "Hrsg.";
  if ((match = /^(\d+)\.\s*Aufl\.$/u.exec(text))) return `${englishOrdinal(match[1])} ed.`;
  if ((match = /^(\d+)(?:st|nd|rd|th)\s+ed\.$/u.exec(text))) return `${match[1]}. Aufl.`;
  if ((match = /^S\.\s*(.+)$/u.exec(text))) return `${/[–-]/u.test(match[1]) ? "pp." : "p."} ${match[1]}`;
  if ((match = /^pp?\.\s*(.+)$/u.exec(text))) return `S. ${match[1]}`;
  return text;
}

const categories = {
  citations: "Zitationen im Text",
  references: "Literaturverzeichnis",
  other: "Sonstiges",
};

const categoryOrder = ["other", "citations", "references"];

const rules = {
  "in-text-citations": {
    name: "Zitationen im Text",
    category: "citations",
    howToFix: [
        "Add an in-text citation every time you use information from a source.",
        "Parenthetical format: place (Author, Year) at the end of the sentence before the period.",
        "Narrative format: use Author (Year) at the start of the sentence.",
    ],
    example: {
      label: "Belege jede Quelle, die du verwendest, im Text:",
      wrong: { tag: "✗ Ohne Zitation", lines: [{ kind: "body", highlighted: true, text: "Schlafentzug beeinträchtigt die kognitive Leistung deutlich." }] },
      right: { tag: "✓ Mit Zitation", lines: [{ kind: "body", text: "Schlafentzug beeinträchtigt die kognitive Leistung deutlich [[(Walker, 2017)]]." }] },
    },
  },
  "personal-communication": {
    name: "Persönliche Mitteilungen",
    category: "citations",
    howToFix: [
        "Personal communications (interviews, emails, conversations) are cited in the text only — do not add them to the References list.",
        "Format: (F. M. Last, personal communication, Month Day, Year) — use the person's full initials and last name.",
        "Example: (J. A. Smith, personal communication, March 15, 2024).",
    ],
  },
  "secondary-citations": {
    name: "Sekundärzitate („zitiert nach“)",
    category: "citations",
    howToFix: [],
  },
  "citation-ampersand": {
    name: "„&“ und „und“ in Zitationen",
    category: "citations",
    howToFix: [
        "Inside parenthetical citations, use \"&\" between author names: (Smith & Jones, 2020).",
        "In narrative citations (outside parentheses), spell out \"and\": Smith and Jones (2020) found…",
    ],
  },
  "citation-et-al": {
    name: "Schreibweise von „et al.“",
    category: "citations",
    howToFix: [
        "Write \"et al.\" with a period after \"al\" and no period after \"et\": et al.",
        "Do not write \"et. al.\", \"et al\", \"etal\", or \"et. al\".",
        "\"et al.\" is used in citations when a work has 3 or more authors.",
    ],
  },
  "citation-comma": {
    name: "Komma zwischen Autor und Jahr",
    category: "citations",
    howToFix: [
        "APA citations require a comma between the author name and the year.",
        "Parenthetical: (Li, 2024) not (Li 2024); (Smith et al., 2022) not (Smith et al 2022).",
        "Narrative: Smith et al. (2023) not Smith et al. (2023,) — no comma after the year.",
    ],
  },
  "citation-no-date": {
    name: "Zitationen ohne Datum („n. d.“)",
    category: "citations",
    howToFix: [
        "When a source has no date, write \"n.d.\" — lowercase, with a period after each letter.",
        "Do not write \"N.D.\", \"n.d\", \"nd\", or \"no date\".",
        "Example: (Smith, n.d.) or Smith (n.d.).",
    ],
  },
  "citation-page-format": {
    name: "Seitenangaben in Zitationen",
    category: "citations",
    howToFix: [
        "Use \"p.\" for a single page and \"pp.\" for a page range in citations.",
        "Do not use \"pg.\" or \"pgs.\" — these are not APA format.",
        "Example: (Smith, 2020, p. 45) or (Smith, 2020, pp. 45–47).",
    ],
  },
  "citation-multiple-sources": {
    name: "Mehrere Quellen in einer Zitation",
    category: "citations",
    howToFix: [
        "When citing multiple sources in one parenthetical, separate them with a semicolon: (Jones, 2021; Smith, 2020).",
        "List multiple sources in alphabetical order by the first author's last name.",
    ],
  },
  "citation-alphabetical-order": {
    name: "Reihenfolge mehrerer Quellen in einer Zitation",
    category: "citations",
    howToFix: [
        "Within one parenthetical, sort the sources alphabetically by the first author's last name (or by title for a no-author source).",
        "If the same author appears more than once, list their works in order by year: (Smith, 2020, 2023).",
        "Use the corrected order shown for each citation listed below.",
    ],
  },
  "citation-year-suffix": {
    name: "Jahreszusätze (2020a, 2020b)",
    category: "citations",
    howToFix: [
        "When you cite two works by the same author(s) published in the same year, add a letter suffix: (Smith, 2020a) and (Smith, 2020b).",
        "Make sure the same suffix appears in both the in-text citation and the reference entry.",
    ],
  },
  "uncited-references": {
    name: "Nicht zitierte Literaturangaben",
    category: "citations",
    howToFix: [
        "For each reference listed, find where you used that source and add an in-text citation.",
        "Parenthetical format: place (Author, Year) at the end of the sentence before the period.",
        "Narrative format: use Author (Year) at the start of the sentence.",
        "Note: abbreviated organization names (e.g., APA) may not be detected automatically — check those manually.",
    ],
    example: {
      label: "Zu jeder Literaturangabe gehört eine Zitation im Text:",
      wrong: { tag: "✗ Zitation fehlt", lines: [
        { kind: "body", text: "Das Experiment zeigte deutliche Effekte auf das Behalten und Abrufen." },
        { kind: "divider" },
        { kind: "ref", highlighted: true, text: "Müller, J. A. (2023). *Gedächtnis und Kognition.* Hogrefe." },
      ] },
      right: { tag: "✓ Zitation vorhanden", lines: [
        { kind: "body", text: "Das Experiment zeigte deutliche Effekte auf das Behalten und Abrufen [[(Müller, 2023)]]." },
        { kind: "divider" },
        { kind: "ref", text: "Müller, J. A. (2023). *Gedächtnis und Kognition.* Hogrefe." },
      ] },
    },
  },
  "unmatched-citations": {
    name: "Zitationen ohne Literaturangabe",
    category: "citations",
    howToFix: [
        "For each citation listed, add a matching entry to your References page.",
        "Each APA reference starts with the author's last name and the publication year.",
        "Use a citation generator or your library database to format the full reference entry.",
        "Note: if your citation uses 'et al.' (e.g., Smith et al., 2022), make sure the reference entry starts with the same first author's last name.",
        "Note: abbreviated organization names (e.g., APA) may not be detected automatically — check those manually.",
    ],
    example: {
      label: "Zu jeder Zitation im Text gehört eine Literaturangabe:",
      wrong: { tag: "✗ Literaturangabe fehlt", lines: [
        { kind: "body", text: "Dieser Befund ist weit verbreitet [[!(Schäfer, 2022)]]." },
        { kind: "divider" },
        { kind: "ref", text: "Müller, J. A. (2023). *Gedächtnis und Kognition.* Hogrefe." },
        { kind: "missing", text: "Schäfer (2022) – nicht gefunden" },
      ] },
      right: { tag: "✓ Literaturangabe vorhanden", lines: [
        { kind: "body", text: "Dieser Befund ist weit verbreitet [[(Schäfer, 2022)]]." },
        { kind: "divider" },
        { kind: "ref", text: "Schäfer, B. C. (2022). Titel des Artikels. *Zeitschrift, 5*(1), 10–20." },
      ] },
    },
  },
  "reference-list-heading": {
    name: "Überschrift des Literaturverzeichnisses",
    category: "references",
    howToFix: [
        "Add a new page at the end of the document titled 'References'.",
        "Center the word 'References' at the top of the page.",
        "Use a hanging indent for each reference entry.",
    ],
  },
  "reference-completeness": {
    name: "Vollständigkeit der Literaturangaben",
    category: "references",
    howToFix: [
        "If any entries are bare URLs: replace each URL-only line with a full APA reference. A complete reference includes the author's last name and initials, publication year in parentheses, title of the work, and the URL or DOI.",
        "Example: Smith, J. A. (2023). Title of article. Site Name. https://www.example.com/article",
        "If an entry looks split across two paragraphs, merge it back into a single reference entry.",
    ],
  },
  "reference-list-alphabetical-order": {
    name: "Alphabetische Reihenfolge",
    category: "references",
    howToFix: [
        "Sort all references A–Z by the first author's last name.",
        "If two entries share the same first author, sort by the second author's last name, then by year.",
        "Group authors (e.g., organizations) sort by the first word of their name.",
    ],
  },
  "reference-authors": {
    name: "Autorennamen",
    category: "references",
    howToFix: [
        "List author names in Last, F. M. format — last name first, then initials with a period after each initial.",
        "Use only initials, not full first or middle names: write \"Smith, J. A.\" not \"Smith, Jane Ann\".",
        "Each initial must be followed by a period and a space: \"J. R.\" not \"JR\" or \"J R\".",
        "Last names use normal title case — capitalize only the first letter: \"Hallett\" not \"HALLETT\".",
        "Separate two authors with \", & \" — use \"&\" not \"and\".",
        "For 3–20 authors, list all of them separated by commas, with \"&\" before the last.",
        "For 21+ authors, list the first 19, then an ellipsis (…), then the last author.",
        "Do not use \"et al.\" in a reference entry — \"et al.\" is only for in-text citations.",
    ],
  },
  "reference-year-format": {
    name: "Jahresangabe",
    category: "references",
    howToFix: [
        "Place the publication year in parentheses immediately after the author(s): Smith, J. A. (2020).",
        "Follow the closing parenthesis with a period: (2020). Title…",
        "If there is no date, write (n.d.) — lowercase, with periods after each letter.",
    ],
  },
  "reference-title-capitalization": {
    name: "Groß- und Kleinschreibung englischer Titel",
    category: "references",
    howToFix: [
      "Schreibe englische Titel in Satzschreibung (sentence case): groß nur das erste Wort, das erste Wort nach einem Doppelpunkt und Eigennamen.",
      "Eigennamen und Abkürzungen bleiben groß: „Freud“, „United States“, „IBM SPSS“, „COVID-19“.",
      "Deutsche Titel behalten die Großschreibung der Substantive; sie werden hier nicht geprüft.",
      "Zeitschriftennamen behalten ihre eigene Schreibweise: „Journal of Educational Psychology“.",
      "Hinweis: Die Regel kann richtig geschriebene Eigennamen aus mehreren Wörtern („African American“) markieren. Prüfe solche Stellen selbst.",
    ],
    example: {
      label: "Englische Titel stehen in Satzschreibung, der Zeitschriftenname nicht:",
      wrong: { tag: "✗ Title Case", lines: [{ kind: "ref", text: "Gruber, H., & Mandl, H. (2000). ==Expertise and the Development of Professional Competence==. Journal of Educational Psychology, 92(3), 455–469." }] },
      right: { tag: "✓ Satzschreibung", lines: [{ kind: "ref", text: "Gruber, H., & Mandl, H. (2000). Expertise and the development of professional competence. Journal of Educational Psychology, 92(3), 455–469." }] },
    },
    card: {
      expected: "Englische Titel stehen in Satzschreibung: groß nur das erste Wort, das erste Wort nach einem Doppelpunkt und Eigennamen. Deutsche Titel und Zeitschriftennamen behalten ihre Großschreibung.",
      foundFail: (count) =>
        count === 1
          ? "1 englischer Titel steht nicht in Satzschreibung."
          : `${count} englische Titel stehen nicht in Satzschreibung.`,
      foundPass: "Alle englischen Titel stehen in Satzschreibung.",
    },
    findings: {
      "title-case": {
        message: "Dieser englische Titel ist in Title Case geschrieben. APA 7 verlangt Satzschreibung: Nur das erste Wort, das erste Wort nach einem Doppelpunkt und Eigennamen werden großgeschrieben.",
        howToFix: "Schreibe alle anderen Wörter klein. Eigennamen und Abkürzungen bleiben groß.",
        example: (text) => toSentenceCase(text),
      },
      "subtitle-lowercase": {
        message: "Nach dem Doppelpunkt beginnt ein Untertitel. In Satzschreibung wird sein erstes Wort großgeschrieben.",
        howToFix: "Schreibe das erste Wort nach dem Doppelpunkt groß.",
        example: (text) => toSentenceCase(text),
      },
    },
  },
  "reference-punctuation": {
    name: "Band, Heft und Seiten",
    category: "references",
    howToFix: [
        "Check for the volume, issue, and page numbers for each article.",
        "If an article has a volume, issue, and pages: Journal Title, 11(1), 99–110.",
        "If an article does not have an issue number: Journal Title, 11, 99–110.",
        "If an article has an article number instead of pages: Journal Title, 11(1), Article e0306639.",
        "Journal page ranges do not use \"p.\" or \"pp.\" — write the page range directly: 45–67, not pp. 45–67.",
        "If there is an issue number, write volume and issue with no space: 15(3) not 15 (3).",
        "Use an en dash (–) for page ranges, not a hyphen (-).",
    ],
  },
  "reference-doi-or-url": {
    name: "DOI oder URL vorhanden",
    category: "references",
    howToFix: [
        "For each reference listed, find and add its DOI or URL.",
        "DOI format: https://doi.org/10.xxxx/xxxxx — find it on the article's page or via doi.org.",
        "If no DOI exists, add the URL of the publisher's page or database where you accessed the source.",
        "Note: some older books and sources do not have a DOI or URL — those may be flagged incorrectly.",
    ],
    example: {
      label: "Jede Literaturangabe sollte eine DOI oder URL enthalten:",
      wrong: { tag: "✗ Ohne DOI/URL", lines: [{ kind: "ref", highlighted: true, text: "Müller, J. A. (2023). *Buchtitel.* Verlag." }] },
      right: { tag: "✓ Mit DOI", lines: [{ kind: "ref", text: "Müller, J. A. (2023). *Buchtitel.* Verlag. https://doi.org/10.xxxx/xxxxx" }] },
    },
  },
  "reference-doi-format": {
    name: "Schreibweise der DOI",
    category: "references",
    howToFix: [
        "DOIs must be formatted as full URLs: https://doi.org/10.xxxx/xxxxx",
        "A bare DOI (e.g., 10.1007/xxxxx) must be preceded by https://doi.org/ — write https://doi.org/10.1007/xxxxx",
        "Do not use the old \"doi:\" prefix — replace it with \"https://doi.org/\".",
        "Do not use \"http://dx.doi.org/\" — use \"https://doi.org/\" instead.",
    ],
  },
  "reference-forbidden-phrases": {
    name: "Veraltete Formulierungen („Available at“, „accessed“)",
    category: "references",
    howToFix: [
        "APA does not use \"Available at\" before a URL — write the URL directly without that phrase.",
        "APA does not require an access date for most sources — remove \"accessed\" and the date that follows.",
        "Example: instead of \"Available at: https://example.com (accessed July 10, 2024)\" write just \"https://example.com\"",
    ],
  },
  "reference-short-link": {
    name: "Unvollständige URLs",
    category: "references",
    howToFix: [
        "Go to the website and navigate to the specific article or page you used.",
        "Copy the full URL from your browser's address bar — it should include a path after the domain.",
        "Replace the short domain link in your reference with the full URL.",
        "If you can't find the original page, use a search engine to locate the article and copy its direct URL.",
    ],
    example: {
      label: "Die URL muss auf den konkreten Artikel führen, nicht auf die Startseite:",
      wrong: { tag: "✗ Nur die Domain", lines: [{ kind: "ref", text: "Intel. (2023). *Thermal design in modern processors.* ==https://www.intel.com==" }] },
      right: { tag: "✓ Vollständige URL", lines: [{ kind: "ref", text: "Intel. (2023). *Thermal design in modern processors.* https://www.intel.com/gaming/cpu-cooler.html" }] },
    },
  },
  "unapproved-source": {
    name: "Nicht zugelassene Quellen",
    category: "references",
    howToFix: [
        "This source is on AIU's list of websites not approved for academic use.",
        "Replace it with a peer-reviewed article, textbook, or credible institutional source.",
        "Search your library database (ProQuest, EBSCOhost) for a credible alternative on the same topic.",
    ],
  },
  "reference-abbreviation-convention": {
    name: "Abkürzungen („Hrsg.“ oder „Eds.“)",
    category: "references",
    howToFix: [
      "Deutsche Literaturangaben verwenden deutsche Abkürzungen: „(Hrsg.)“, „(2. Aufl.)“, „(S. 3–25)“.",
      "Englische Literaturangaben dürfen englische Abkürzungen verwenden: „(Ed.)“ bzw. „(Eds.)“, „(2nd ed.)“, „(pp. 77–92)“ – oder ebenfalls die deutschen.",
      "Entscheide dich für eine der beiden Konventionen und halte sie im ganzen Literaturverzeichnis durch.",
    ],
    example: {
      label: "Jede Literaturangabe in ihrer Sprache – einheitlich im ganzen Verzeichnis:",
      wrong: { tag: "✗ Gemischt", lines: [
        { kind: "ref", text: "Baddeley, A. D. (2000). Short-term and working memory. In E. Tulving & F. I. M. Craik (==Hrsg.==), *The Oxford handbook of memory* (S. 77–92). Oxford University Press." },
        { kind: "ref", text: "Field, A. (2013). *Discovering statistics using IBM SPSS statistics* (==4th ed.==). Sage." },
      ] },
      right: { tag: "✓ Passend zur Sprache", lines: [
        { kind: "ref", text: "Baddeley, A. D. (2000). Short-term and working memory. In E. Tulving & F. I. M. Craik (Eds.), *The Oxford handbook of memory* (pp. 77–92). Oxford University Press." },
        { kind: "ref", text: "Field, A. (2013). *Discovering statistics using IBM SPSS statistics* (4th ed.). Sage." },
      ] },
    },
    card: {
      expected: "Deutsche Literaturangaben verwenden „Hrsg.“, „Aufl.“ und „S.“. Englische dürfen „Eds.“, „ed.“ und „pp.“ verwenden – aber einheitlich im ganzen Literaturverzeichnis.",
      foundFail: (count) =>
        count === 1
          ? "1 Literaturangabe weicht von der Abkürzungskonvention des Literaturverzeichnisses ab."
          : `${count} Literaturangaben weichen von der Abkürzungskonvention des Literaturverzeichnisses ab.`,
      foundPass: "Die Abkürzungen passen zur Sprache der Literaturangaben und sind einheitlich.",
    },
    findings: {
      mixed: {
        message: "Dein Literaturverzeichnis mischt bei englischen Literaturangaben deutsche und englische Abkürzungen. Diese Abkürzung folgt der selteneren Konvention.",
        howToFix: "Verwende in allen englischen Literaturangaben dieselbe Konvention: entweder überall „Eds.“, „ed.“ und „pp.“ oder überall „Hrsg.“, „Aufl.“ und „S.“. Bei nur einer Herausgeberin oder einem Herausgeber heißt es „Ed.“.",
        example: (text) => swapAbbreviation(text),
      },
      "english-in-german-entry": {
        message: "Diese Literaturangabe ist deutsch, verwendet aber eine englische Abkürzung.",
        howToFix: "Deutsche Literaturangaben verwenden immer die deutschen Abkürzungen „Hrsg.“, „Aufl.“ und „S.“.",
        example: (text) => swapAbbreviation(text),
      },
    },
  },
  "reference-publisher-location": {
    name: "Verlagsort (APA 6)",
    category: "references",
    howToFix: [
      "APA 7 nennt nur den Verlag, nicht mehr den Verlagsort.",
      "Lösche den Ort und den Doppelpunkt vor dem Verlag: „Hogrefe.“ statt „Göttingen: Hogrefe.“",
    ],
    example: {
      label: "Nur der Verlag, ohne Ort:",
      wrong: { tag: "✗ APA 6", lines: [{ kind: "ref", text: "Kanning, U. P. (2019). *Standards der Personaldiagnostik* (2. Aufl.). ==Göttingen: Hogrefe==." }] },
      right: { tag: "✓ APA 7", lines: [{ kind: "ref", text: "Kanning, U. P. (2019). *Standards der Personaldiagnostik* (2. Aufl.). Hogrefe." }] },
    },
    card: {
      expected: "APA 7 nennt nur den Verlag, ohne Verlagsort: „Hogrefe.“ statt „Göttingen: Hogrefe.“",
      foundFail: (count) =>
        count === 1
          ? "1 Literaturangabe nennt noch den Verlagsort (APA 6)."
          : `${count} Literaturangaben nennen noch den Verlagsort (APA 6).`,
      foundPass: "Keine Literaturangabe nennt einen Verlagsort.",
    },
    findings: {
      location: {
        message: "Hier steht ein Verlagsort vor dem Verlag. Das ist APA-6-Stil; APA 7 nennt nur den Verlag.",
        howToFix: "Lösche den Ort und den Doppelpunkt, sodass nur der Verlag stehen bleibt.",
        example: (text) => text.replace(/^[^:]*:\s*/u, ""),
      },
    },
  },
  "reference-access-phrase": {
    name: "„Zugriff am … Verfügbar unter“ (APA 6)",
    category: "references",
    howToFix: [
      "APA 7 setzt die URL ohne Vorspann ans Ende der Literaturangabe.",
      "Lösche „Zugriff am …“ samt Datum und „Verfügbar unter“.",
      "Nur bei Seiten, die sich laufend ändern, gibst du ein Abrufdatum an: „Abgerufen am 12. Mai 2022, von https://…“.",
    ],
    example: {
      label: "Die URL steht ohne Vorspann am Ende:",
      wrong: { tag: "✗ APA 6", lines: [{ kind: "ref", text: "Statistisches Bundesamt. (2020). *Bevölkerung nach Altersgruppen.* ==Zugriff am 12.05.2022. Verfügbar unter== https://www.destatis.de/DE/Themen/bevoelkerung.html" }] },
      right: { tag: "✓ APA 7", lines: [{ kind: "ref", text: "Statistisches Bundesamt. (2020). *Bevölkerung nach Altersgruppen.* https://www.destatis.de/DE/Themen/bevoelkerung.html" }] },
    },
    card: {
      expected: "APA 7 setzt die URL ohne „Zugriff am …“ und „Verfügbar unter“ ans Ende. Ein Abrufdatum („Abgerufen am …, von“) nur bei Seiten, die sich ändern.",
      foundFail: (count) =>
        count === 1
          ? "1 Literaturangabe verwendet noch „Zugriff am …“ oder „Verfügbar unter“ (APA 6)."
          : `${count} Literaturangaben verwenden noch „Zugriff am …“ oder „Verfügbar unter“ (APA 6).`,
      foundPass: "Keine Literaturangabe verwendet „Zugriff am …“ oder „Verfügbar unter“.",
    },
    findings: {
      "access-date": {
        message: "„Zugriff am …“ ist APA-6-Stil. APA 7 braucht meist kein Zugriffsdatum.",
        howToFix: "Lösche das Zugriffsdatum. Nur bei Seiten, die sich laufend ändern: „Abgerufen am 12. Mai 2022, von https://…“.",
        example: "Statistisches Bundesamt. (2020). Bevölkerung nach Altersgruppen. https://www.destatis.de/…",
      },
      "available-under": {
        message: "„Verfügbar unter“ ist APA-6-Stil. In APA 7 steht die URL ohne Vorspann am Ende.",
        howToFix: "Lösche „Verfügbar unter“ und lass nur die URL stehen.",
        example: "Statistisches Bundesamt. (2020). Bevölkerung nach Altersgruppen. https://www.destatis.de/…",
      },
    },
  },
  "reference-link-verification": {
    name: "Erreichbarkeit von DOIs und URLs",
    category: "references",
    howToFix: [
      "Öffne jede markierte DOI oder URL im Browser.",
      "Falsche DOI: Suche die Quelle unter https://search.crossref.org oder in deiner Bibliotheksdatenbank und kopiere die DOI direkt von der Seite des Artikels.",
      "Tote URL: Suche die neue Adresse der Seite oder eine archivierte Fassung unter https://web.archive.org.",
      "Hinweis: Manche Verlage blockieren automatische Abfragen. Solche Links „konnten nicht geprüft werden“ – das heißt nicht, dass sie falsch sind. Prüfe sie selbst im Browser.",
    ],
    card: {
      expected: "Jede DOI sollte zur zitierten Quelle führen. Jede URL sollte erreichbar sein.",
      foundChecked: (count, findings) =>
        findings === 0
          ? `${count === 1 ? "1 Link" : `${count} Links`} im Literaturverzeichnis geprüft – keine Auffälligkeiten.`
          : `${count === 1 ? "1 Link" : `${count} Links`} im Literaturverzeichnis geprüft, ${findings === 1 ? "1 Hinweis" : `${findings} Hinweise`}.`,
      foundUnverifiable: (count) =>
        count === 1
          ? "1 Link konnte nicht geprüft werden (blockiert oder keine Antwort)."
          : `${count} Links konnten nicht geprüft werden (blockiert oder keine Antwort).`,
      foundOffline: "Keine Internetverbindung – die Links konnten nicht geprüft werden. Die übrigen Ergebnisse sind vollständig.",
      foundNothing: "Im Literaturverzeichnis gibt es keine DOI oder URL zu prüfen.",
      itemsLabel: "Konnte nicht geprüft werden:",
      unverifiableItem: (value) => `${value} – konnte nicht geprüft werden; öffne den Link selbst im Browser.`,
    },
    findings: {
      "doi-not-found": {
        message: "Diese DOI ist bei Crossref nicht registriert. Wahrscheinlich ist sie falsch abgeschrieben.",
        howToFix: "Kopiere die DOI direkt von der Seite des Artikels oder suche sie unter https://search.crossref.org.",
        example: "Die DOI genau so übernehmen, wie sie auf der Seite des Artikels steht: https://doi.org/10.…",
      },
      "doi-mismatch": {
        message: (text, { crossref, mismatches }) => {
          const fields = mismatches.map((field) => ({ title: "Titel", author: "Autor", year: "Jahr" })[field]);
          const record = [crossref.title && `„${crossref.title}“`, crossref.authorFamily, crossref.year].filter(Boolean).join(", ");
          return `Laut Crossref gehört diese DOI zu: ${record}. ${fields.join(", ")} ${fields.length === 1 ? "passt" : "passen"} nicht zu deiner Literaturangabe. Bitte prüfe, ob die DOI zur richtigen Quelle gehört.`;
        },
        howToFix: "Öffne die DOI im Browser und vergleiche Titel, Autor und Jahr. Ist es eine andere Quelle, suche die richtige DOI unter https://search.crossref.org.",
        example: (text, { crossref }) => crossref.title ? `Die DOI gehört zu „${crossref.title}“ – passt das zu deiner Quelle?` : text,
      },
      "url-dead": {
        message: "Diese URL ist nicht erreichbar: Die Seite existiert nicht mehr (404/410) oder die Domain gibt es nicht.",
        howToFix: "Suche die neue Adresse der Seite oder eine archivierte Fassung unter https://web.archive.org und ersetze die URL.",
        example: "https://web.archive.org/web/2021/https://www.beispiel.de/seite",
      },
    },
  },
  "unconverted-markup": {
    name: "Markdown-Reste (*Text*)",
    category: "other",
    howToFix: [
        "Sternchen sind Markdown-Formatierung: Sie wirken in Apps wie Notion oder ChatGPT, aber nicht in Word.",
        "Entferne die Sternchen und formatiere den Text direkt in Word.",
        "Kursiv: Lösche die umgebenden * und drücke Strg+I.",
        "Fett: Lösche die umgebenden ** und drücke Strg+B.",
    ],
    card: {
      expected: "Formatiere in Word, nicht mit Markdown-Zeichen wie *Sternchen* oder **doppelten Sternchen**.",
      foundFail: (count) =>
        count === 1
          ? "1 Zeile enthält Markdown-Sternchen, die nicht in Word-Formatierung umgewandelt wurden."
          : `${count} Zeilen enthalten Markdown-Sternchen, die nicht in Word-Formatierung umgewandelt wurden.`,
      foundPass: "Keine Markdown-Reste gefunden.",
      itemsLabel: "Zeilen mit Markdown-Sternchen:",
    },
    findings: {
      emphasis: {
        message: "Hier stehen Markdown-Sternchen. Word zeigt sie als Zeichen an, nicht als Kursiv- oder Fettschrift.",
        howToFix: "Lösche die Sternchen und formatiere den Text in Word mit Strg+I (kursiv) oder Strg+B (fett).",
        example: (text) => text.replace(/^\*+|\*+$/g, ""),
      },
    },
  },
};

// Display text for a Rule id. An id without an entry falls back to the id
// itself, so a missing translation is visible rather than crashing.
function ruleText(id) {
  return rules[id] ?? { name: id, category: "other", howToFix: [] };
}

module.exports = { ui, categories, categoryOrder, rules, ruleText };
