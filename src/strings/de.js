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

  offlineLinkCheck: {
    expected: "Jede DOI sollte zur zitierten Quelle führen. Jede URL sollte erreichbar sein und zur zitierten Seite führen.",
    foundText: "Keine Internetverbindung – die Links im Literaturverzeichnis wurden nicht geprüft. Die übrigen Ergebnisse sind vollständig.",
    found: "Nicht geprüft (offline)",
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

// An old-form DOI ("doi:10.1026/…", "http://dx.doi.org/10.1026/…", "10.1026/…")
// as an APA 7 link.
function doiAsLink(text) {
  return `https://doi.org/${text.replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, "")}`;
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
        "Sortiere die Literaturangaben alphabetisch nach dem Nachnamen der Erstautorin oder des Erstautors.",
        "Umlaute zählen wie ihr Grundbuchstabe: ä = a, ö = o, ü = u (nicht ae, oe, ue). „Ärzte“ steht also bei A, „Özdemir“ bei O.",
        "Namenszusätze wie „von“ zählen mit, wenn sie zum Nachnamen gehören, wie er in der Angabe steht: „von Goethe, J. W.“ steht bei V.",
        "Bei gleicher Erstautorin oder gleichem Erstautor: Werke allein vor Werken mit weiteren Personen; danach entscheiden die weiteren Namen.",
        "Bei gleichen Namen kommt das ältere Werk zuerst.",
        "Körperschaften (z. B. „American Psychological Association“) werden nach dem ersten Wort ihres Namens einsortiert.",
    ],
    example: {
      label: "Umlaute zählen wie ihr Grundbuchstabe (ö = o):",
      wrong: { tag: "✗ Falsch", lines: [
        { kind: "ref", text: "Özdemir, A. (2019). *Ein Buch.* Hogrefe." },
        { kind: "ref", highlighted: true, text: "Ohm, B. (2018). *Titel.* Hogrefe." },
      ] },
      right: { tag: "✓ Richtig", lines: [
        { kind: "ref", text: "Ohm, B. (2018). *Titel.* Hogrefe." },
        { kind: "ref", text: "Özdemir, A. (2019). *Ein Buch.* Hogrefe." },
      ] },
    },
    card: {
      expected: "Die Literaturangaben stehen alphabetisch nach dem Nachnamen der Erstautorin oder des Erstautors, mit ä = a, ö = o, ü = u.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundOne: "Nur eine Literaturangabe gefunden – die Reihenfolge lässt sich nicht prüfen.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe steht nicht in alphabetischer Reihenfolge."
        : `${count} Literaturangaben stehen nicht in alphabetischer Reihenfolge.`,
      foundUnknown: "Die Reihenfolge stimmt; bei einigen Literaturangaben ließ sich der Name nicht erkennen – bitte selbst prüfen.",
      foundPass: "Die Literaturangaben stehen in alphabetischer Reihenfolge.",
      itemsLabel: "Literaturangaben außer der Reihe:",
    },
    findings: {
      "out-of-order": {
        message: (text, { before }) => `„${text}“ gehört alphabetisch vor „${before}“. Umlaute zählen wie ihr Grundbuchstabe (ä = a, ö = o, ü = u).`,
        howToFix: "Verschiebe diese Literaturangabe an ihre alphabetische Stelle.",
        example: (text, { before }) => `${text} … steht vor ${before} …`,
      },
    },
  },
  "reference-authors": {
    name: "Autorennamen",
    category: "references",
    howToFix: [
        "Schreibe jeden Namen als „Nachname, Initialen“: zuerst der Nachname, dann die Anfangsbuchstaben der Vornamen, jeweils mit Punkt.",
        "Nur Initialen, keine ausgeschriebenen Vornamen: „Müller, J. A.“, nicht „Müller, Jürgen Andreas“.",
        "Nach jeder Initiale folgen ein Punkt und ein Leerzeichen: „J. A.“, nicht „JA“, „J A“ oder „J.A.“.",
        "Nachnamen normal schreiben, nicht in Großbuchstaben: „Müller“, nicht „MÜLLER“.",
        "Vor dem letzten Namen stehen ein Komma und „&“, auch bei nur zwei Namen: „Müller, A., & Özdemir, B.“ – nicht „und“ und nicht „&“ ohne Komma.",
        "Bis zu 20 Namen werden alle aufgeführt. Bei 21 und mehr: die ersten 19, dann „…“, dann der letzte Name (ohne „&“).",
        "„et al.“ gehört nur in Zitationen im Text, nie ins Literaturverzeichnis.",
    ],
    example: {
      label: "Komma und „&“ vor dem letzten Namen, Vornamen als Initialen:",
      wrong: { tag: "✗ Falsch", lines: [{ kind: "ref", text: "Klicpera, Christian, Gasteiger-Klicpera, B. ==&== Besic, E. (2019). *Psychische Störungen im Kindes- und Jugendalter* (2. Aufl.). Facultas." }] },
      right: { tag: "✓ Richtig", lines: [{ kind: "ref", text: "Klicpera, C., Gasteiger-Klicpera, B., & Besic, E. (2019). *Psychische Störungen im Kindes- und Jugendalter* (2. Aufl.). Facultas." }] },
    },
    card: {
      expected: "Autorinnen und Autoren stehen als „Nachname, Initialen“; vor dem letzten Namen stehen ein Komma und „&“: „Müller, A., & Özdemir, B.“",
      foundNone: "Keine Literaturangaben gefunden, deren Autorennamen geprüft werden könnten.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe hat ein Problem bei den Autorennamen."
        : `${count} Literaturangaben haben Probleme bei den Autorennamen.`,
      foundUnknown: "Bei einigen Literaturangaben konnten die Autorennamen nicht erkannt werden – bitte selbst prüfen.",
      foundPass: "Die Autorennamen sind korrekt angegeben.",
      itemsLabel: "Probleme bei Autorennamen:",
    },
    findings: {
      "and-instead-of-ampersand": {
        message: (text) => `Zwischen den letzten beiden Namen steht im Literaturverzeichnis „&“, nicht „${text}“.`,
        howToFix: "Ersetze das Wort durch „&“ und setze davor ein Komma.",
        example: "Müller, A., & Özdemir, B.",
      },
      "missing-comma-before-ampersand": {
        message: "Vor „&“ fehlt das Komma. Nach APA 7 steht vor dem letzten Namen immer „, &“ – auch bei nur zwei Namen.",
        howToFix: "Setze direkt nach der letzten Initiale ein Komma vor das „&“.",
        example: (text) => text.replace(/\.\s*&$/, "., &"),
      },
      "et-al": {
        message: "„et al.“ steht nur in Zitationen im Text. Im Literaturverzeichnis werden alle Namen aufgeführt (bis zu 20).",
        howToFix: "Ersetze „et al.“ durch die übrigen Namen, mit „, &“ vor dem letzten.",
        example: "Müller, A., Schäfer, B., & Özdemir, C.",
      },
      "first-name-first": {
        message: "Hier scheint der Vorname vor dem Nachnamen zu stehen. Im Literaturverzeichnis steht zuerst der Nachname.",
        howToFix: "Schreibe den Namen als „Nachname, Initialen“.",
        example: "Müller, J.",
      },
      "all-caps-surname": {
        message: "Der Nachname ist ganz in Großbuchstaben geschrieben.",
        howToFix: "Schreibe nur den ersten Buchstaben groß.",
        example: (text) => text[0] + text.slice(1).toLocaleLowerCase("de"),
      },
      "lowercase-surname": {
        message: "Der Nachname beginnt mit einem Kleinbuchstaben.",
        howToFix: "Schreibe den Nachnamen groß. Kleingeschrieben bleiben nur Namenszusätze wie „von“ oder „van“.",
        example: (text) => text[0].toLocaleUpperCase("de") + text.slice(1),
      },
      "full-first-name": {
        message: (text) => `Der Vorname „${text}“ ist ausgeschrieben. Im Literaturverzeichnis stehen nur Initialen.`,
        howToFix: "Kürze den Vornamen auf seinen Anfangsbuchstaben mit Punkt.",
        example: (text) => `${text[0]}.`,
      },
      "missing-initial-period": {
        message: "Nach der Initiale fehlt der Punkt.",
        howToFix: "Setze nach jeder Initiale einen Punkt.",
        example: (text) => `${text}.`,
      },
      "missing-initial-space": {
        message: "Zwischen den Initialen fehlt das Leerzeichen.",
        howToFix: "Trenne die Initialen durch ein Leerzeichen.",
        example: (text) => text.replace(/\.(?=\p{Lu})/gu, ". "),
      },
    },
  },
  "reference-year-format": {
    name: "Jahresangabe",
    category: "references",
    howToFix: [
        "Das Erscheinungsjahr steht in runden Klammern direkt nach den Namen: „Müller, A. (2020).“",
        "Nach der schließenden Klammer folgt ein Punkt: „(2020). Titel …“",
        "Bei Zeitungsartikeln folgt das Datum in deutscher Reihenfolge: „(2020, 8. Oktober).“",
        "Ohne Datum schreibst du „(n. d.).“",
    ],
    example: {
      label: "Jahr in Klammern, danach ein Punkt:",
      wrong: { tag: "✗ Falsch", lines: [{ kind: "ref", text: "Brockett, O. P. ==1987.== *History of the theatre.* Allyn and Bacon." }] },
      right: { tag: "✓ Richtig", lines: [{ kind: "ref", text: "Brockett, O. P. (1987). *History of the theatre.* Allyn and Bacon." }] },
    },
    card: {
      expected: "Das Jahr steht in Klammern nach den Namen, gefolgt von einem Punkt: „(2020).“",
      foundNone: "Keine Literaturangaben gefunden.",
      foundFail: (count) => count === 1
        ? "Bei 1 Literaturangabe ist das Jahr falsch geschrieben."
        : `Bei ${count} Literaturangaben ist das Jahr falsch geschrieben.`,
      foundUnknown: "Bei einigen Literaturangaben wurde kein Jahr gefunden – bitte selbst prüfen.",
      foundPass: "Das Jahr ist überall korrekt angegeben.",
    },
    findings: {
      "missing-parentheses": {
        message: "Das Jahr steht nicht in Klammern.",
        howToFix: "Setze das Jahr in runde Klammern und danach einen Punkt.",
        example: (text) => `(${text.replace(/\.$/, "").trim()}).`,
      },
      "missing-period": {
        message: "Nach der Jahresangabe fehlt der Punkt.",
        howToFix: "Setze direkt nach der schließenden Klammer einen Punkt.",
        example: (text) => `${text}.`,
      },
    },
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
        "Schreibe die DOI als Link: „https://doi.org/10.1026/0012-1924/a000153“.",
        "Ersetze das alte „doi:“ oder „DOI:“ durch „https://doi.org/“.",
        "Ersetze „http://dx.doi.org/“ durch „https://doi.org/“.",
        "Setze vor eine DOI ohne Vorspann („10.1026/…“) „https://doi.org/“.",
    ],
    example: {
      label: "Die DOI steht als Link am Ende (APA 7):",
      wrong: { tag: "✗ APA 6", lines: [{ kind: "ref", text: "Lohbeck, A., Schultheiß, J., Petermann, F., & Petermann, U. (2015). Die deutsche Selbstbeurteilungsversion des SDQ. *Diagnostica, 61*(4), 222–235. ==doi:10.1026/0012-1924/a000153==" }] },
      right: { tag: "✓ APA 7", lines: [{ kind: "ref", text: "Lohbeck, A., Schultheiß, J., Petermann, F., & Petermann, U. (2015). Die deutsche Selbstbeurteilungsversion des SDQ. *Diagnostica, 61*(4), 222–235. https://doi.org/10.1026/0012-1924/a000153" }] },
    },
    card: {
      expected: "DOIs stehen als Link: https://doi.org/10.xxxx/… – nicht „doi:“ und nicht „http://dx.doi.org/“.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe schreibt die DOI in einer veralteten Form."
        : `${count} Literaturangaben schreiben die DOI in einer veralteten Form.`,
      foundPass: "Alle DOIs stehen in der Form https://doi.org/….",
    },
    findings: {
      "doi-prefix": {
        message: "„doi:“ ist die alte Schreibweise (APA 6). In APA 7 steht die DOI als Link.",
        howToFix: "Ersetze „doi:“ durch „https://doi.org/“.",
        example: (text) => doiAsLink(text),
      },
      "old-doi-url": {
        message: "Diese DOI-Adresse ist veraltet. APA 7 verwendet „https://doi.org/“.",
        howToFix: "Ersetze den Anfang der Adresse durch „https://doi.org/“.",
        example: (text) => doiAsLink(text),
      },
      "bare-doi": {
        message: "Die DOI steht ohne Link. In APA 7 steht davor „https://doi.org/“.",
        howToFix: "Setze „https://doi.org/“ vor die DOI.",
        example: (text) => doiAsLink(text),
      },
    },
  },
  "reference-forbidden-phrases": {
    name: "Veraltete Formulierungen („Abgerufen von“, „Available at“)",
    category: "references",
    howToFix: [
        "In APA 7 steht die URL ohne Vorspann am Ende der Literaturangabe: kein „Abgerufen von“, „Retrieved from“ oder „Available at“.",
        "Ein Abrufdatum brauchst du nur bei Seiten, die sich laufend ändern. Dann schreibst du: „Abgerufen am 20. November 2020, von https://…“.",
        "Lösche „accessed“ samt Datum.",
    ],
    example: {
      label: "Die URL steht ohne Vorspann am Ende:",
      wrong: { tag: "✗ Veraltet", lines: [{ kind: "ref", text: "Streefkerk, R. (2019). *APA 7th edition: The most notable changes.* Scribbr. ==Abgerufen von== https://www.scribbr.com/apa-style/apa-seventh-edition-changes/" }] },
      right: { tag: "✓ APA 7", lines: [{ kind: "ref", text: "Streefkerk, R. (2019). *APA 7th edition: The most notable changes.* Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/" }] },
    },
    card: {
      expected: "Die URL steht ohne Vorspann am Ende. Ein Abrufdatum („Abgerufen am …, von“) nur bei Seiten, die sich ändern.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe verwendet eine veraltete Formulierung vor der URL."
        : `${count} Literaturangaben verwenden veraltete Formulierungen vor der URL.`,
      foundPass: "Keine veralteten Formulierungen vor URLs gefunden.",
    },
    findings: {
      "abgerufen-von": {
        message: "„Abgerufen von“ wird in APA 7 nicht mehr vor die URL gesetzt.",
        howToFix: "Lösche „Abgerufen von“. Nur bei Seiten, die sich ändern: „Abgerufen am 20. November 2020, von https://…“.",
        example: "Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/",
      },
      "retrieved-from": {
        message: "„Retrieved from“ wird in APA 7 nicht mehr vor die URL gesetzt.",
        howToFix: "Lösche „Retrieved from“ und lass nur die URL stehen.",
        example: "Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/",
      },
      "available-at": {
        message: "„Available at“ ist keine APA-Formulierung. Die URL steht ohne Vorspann am Ende.",
        howToFix: "Lösche „Available at“ und lass nur die URL stehen.",
        example: "Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/",
      },
      "accessed": {
        message: "Ein Zugriffsdatum mit „accessed“ ist keine APA-Formulierung.",
        howToFix: "Lösche „accessed“ samt Datum. Nur bei Seiten, die sich ändern: „Abgerufen am 10. Juli 2024, von https://…“.",
        example: "Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/",
      },
    },
  },
  "reference-short-link": {
    name: "Unvollständige URLs",
    category: "references",
    howToFix: [
        "Öffne die Website und gehe zu genau der Seite oder dem Artikel, den du verwendet hast.",
        "Kopiere die vollständige Adresse aus der Adresszeile des Browsers – nach der Domain folgt ein Pfad.",
        "Ersetze die kurze Adresse in der Literaturangabe durch die vollständige URL.",
    ],
    example: {
      label: "Die URL muss auf den konkreten Artikel führen, nicht auf die Startseite:",
      wrong: { tag: "✗ Nur die Domain", lines: [{ kind: "ref", text: "Streefkerk, R. (2019). *APA 7th edition: The most notable changes.* Scribbr. ==https://www.scribbr.com/==" }] },
      right: { tag: "✓ Vollständige URL", lines: [{ kind: "ref", text: "Streefkerk, R. (2019). *APA 7th edition: The most notable changes.* Scribbr. https://www.scribbr.com/apa-style/apa-seventh-edition-changes/" }] },
    },
    card: {
      expected: "Jede URL führt direkt auf die zitierte Seite, nicht nur auf die Startseite der Website.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe verweist nur auf die Startseite einer Website."
        : `${count} Literaturangaben verweisen nur auf die Startseite einer Website.`,
      foundPass: "Alle URLs führen auf eine bestimmte Seite.",
    },
    findings: {
      "domain-only": {
        message: "Diese URL führt nur auf die Startseite der Website, nicht auf die zitierte Seite.",
        howToFix: "Ersetze sie durch die vollständige Adresse der Seite, die du verwendet hast.",
        example: (text) => `${text.replace(/\/$/, "")}/pfad/zur-seite`,
      },
    },
  },
  "unapproved-source": {
    name: "Nicht zitierfähige Websites",
    category: "references",
    howToFix: [
        "Diese Website gilt nicht als zitierfähige wissenschaftliche Quelle (z. B. Wikipedia, Hausarbeits- und Hausaufgabenportale, Frage-Antwort-Seiten).",
        "Ersetze sie durch einen begutachteten Zeitschriftenartikel, ein Lehrbuch oder eine seriöse institutionelle Quelle.",
        "Suche in einer Fachdatenbank (z. B. PsycINFO, PSYNDEX) oder im Katalog deiner Bibliothek nach einer zitierfähigen Quelle zum selben Thema.",
    ],
    card: {
      expected: "Literaturangaben verweisen auf zitierfähige wissenschaftliche Quellen, nicht auf Wikipedia, Hausarbeitsportale oder Frage-Antwort-Seiten.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundFail: (count) => count === 1
        ? "1 Literaturangabe verweist auf eine nicht zitierfähige Website."
        : `${count} Literaturangaben verweisen auf nicht zitierfähige Websites.`,
      foundPass: "Keine nicht zitierfähigen Websites gefunden.",
    },
    findings: {
      "unapproved-domain": {
        message: "Diese Website ist keine zitierfähige wissenschaftliche Quelle.",
        howToFix: "Ersetze die Quelle durch einen Fachartikel, ein Lehrbuch oder eine seriöse institutionelle Quelle.",
        example: "Ausubel, D. P. (1960). The use of advance organizers in the learning and retention of meaningful verbal material. Journal of Educational Psychology, 51(5), 267–272. https://doi.org/10.1037/h0046669",
      },
    },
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
    howToFix: [],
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
