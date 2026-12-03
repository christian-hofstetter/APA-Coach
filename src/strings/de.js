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
        "Persönliche Mitteilungen (Gespräche, E-Mails, Interviews) zitierst du nur im Text – sie gehören nicht ins Literaturverzeichnis.",
        "Form: (Initialen Nachname, persönliche Mitteilung, Tag. Monat Jahr) – mit allen Initialen und einem deutschen Datum.",
        "Beispiel: (J. A. Müller, persönliche Mitteilung, 3. März 2024) oder J. A. Müller (persönliche Mitteilung, 3. März 2024).",
    ],
    card: {
      expected: "Persönliche Mitteilungen stehen nur im Text, mit Initialen und deutschem Datum: (J. A. Müller, persönliche Mitteilung, 3. März 2024).",
      foundPass: "Persönliche Mitteilungen sind richtig zitiert.",
      foundFail: (count) =>
        count === 1
          ? "1 Stelle bei den persönlichen Mitteilungen ist nicht richtig."
          : `${count} Stellen bei den persönlichen Mitteilungen sind nicht richtig.`,
    },
    findings: {
      "english-phrase": {
        message: "In einem deutschen Text heißt es „persönliche Mitteilung“, nicht „personal communication“.",
        howToFix: "Ersetze „personal communication“ durch „persönliche Mitteilung“.",
        example: "persönliche Mitteilung",
      },
      initials: {
        message: "Bei einer persönlichen Mitteilung nennst du die Initialen und den Nachnamen der Person.",
        howToFix: "Setze die Initialen vor den Nachnamen.",
        example: "(J. A. Müller, persönliche Mitteilung, 3. März 2024)",
      },
      date: {
        message: "Bei einer persönlichen Mitteilung steht das genaue Datum auf Deutsch: Tag, Monat, Jahr.",
        howToFix: "Gib das Datum in der Form „3. März 2024“ an.",
        example: "(J. A. Müller, persönliche Mitteilung, 3. März 2024)",
      },
      "in-reference-list": {
        message: "Persönliche Mitteilungen sind nicht nachprüfbar und gehören deshalb nicht ins Literaturverzeichnis.",
        howToFix: "Lösche diese Literaturangabe; die Zitation im Text genügt.",
        example: "(J. A. Müller, persönliche Mitteilung, 3. März 2024) – nur im Text",
      },
    },
  },
  "secondary-citations": {
    name: "Sekundärzitate („zitiert nach“)",
    category: "citations",
    howToFix: [
        "Zitierst du eine Quelle, die du nur aus einer anderen kennst, schreibst du „zitiert nach“: (Reiner, 1957, zitiert nach Brandl, 2014, S. 3).",
        "Nicht „as cited in“.",
        "Hinweis: Ins Literaturverzeichnis gehört nur die Quelle, die du gelesen hast (hier Brandl, 2014). Zitiere wenn möglich das Original.",
    ],
    card: {
      expected: "Sekundärzitate stehen mit „zitiert nach“: (Reiner, 1957, zitiert nach Brandl, 2014, S. 3).",
      foundPass: "Sekundärzitate stehen richtig mit „zitiert nach“ oder es gibt keine.",
      foundFail: (count) =>
        count === 1
          ? "1 Sekundärzitat verwendet „as cited in“."
          : `${count} Sekundärzitate verwenden „as cited in“.`,
    },
    findings: {
      "english-phrase": {
        message: "In einem deutschen Text heißt es „zitiert nach“, nicht „as cited in“.",
        howToFix: "Ersetze „as cited in“ durch „zitiert nach“.",
        example: "zitiert nach",
      },
    },
  },
  "citation-ampersand": {
    name: "„&“ und „und“ in Zitationen",
    category: "citations",
    howToFix: [
        "In der Klammer verbindest du die Namen mit „&“: (Schreiner & Tischler, 2006).",
        "Im Fließtext schreibst du „und“ aus: Schreiner und Tischler (2006) zeigen …",
    ],
    card: {
      expected: "In Klammern steht „&“ zwischen den Autorennamen, im Fließtext „und“.",
      foundPass: "„&“ und „und“ stehen in allen Zitationen richtig.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation verwendet „&“ oder „und“ an der falschen Stelle."
          : `${count} Zitationen verwenden „&“ oder „und“ an der falschen Stelle.`,
    },
    findings: {
      "und-in-parentheses": {
        message: "In einer Zitation in Klammern werden die Autorennamen mit „&“ verbunden, nicht mit „und“.",
        howToFix: "Ersetze „und“ in der Klammer durch „&“.",
        example: (text) => text.replace(/\s+(?:und|and)\s+(?=\p{Lu}|(?:von|van|de|der|di|du|da|le|la)\s)/gu, " & "),
      },
      "ampersand-in-running-text": {
        message: "Im Fließtext wird „und“ ausgeschrieben; „&“ steht nur in Klammern.",
        howToFix: "Ersetze „&“ durch „und“.",
        example: (text) => text.replace(/\s*&\s*/, " und "),
      },
    },
  },
  "citation-et-al": {
    name: "Schreibweise von „et al.“",
    category: "citations",
    howToFix: [
        "Ab drei Autorinnen oder Autoren nennst du nur den ersten Namen und „et al.“: (Wanek et al., 2009) oder Funke et al. (2013).",
        "Schreibe „et al.“ mit einem Punkt nur nach „al“ – nicht „et. al.“, „et al“ oder „etal“.",
        "Verwende „et al.“, nicht „u. a.“.",
        "Hinweis: Haben zwei Quellen denselben Erstautor, nennst du so viele Namen, bis die Zitation eindeutig ist: (Rubin, Bowker et al., 2011).",
    ],
    card: {
      expected: "Ab drei Autorinnen oder Autoren steht nur der erste Name mit „et al.“ (nicht „u. a.“).",
      foundPass: "„et al.“ steht in allen Zitationen richtig.",
      foundFail: (count) =>
        count === 1
          ? "1 Stelle verwendet „et al.“ nicht richtig."
          : `${count} Stellen verwenden „et al.“ nicht richtig.`,
    },
    findings: {
      "all-authors": {
        message: "Ab drei Autorinnen oder Autoren nennst du nach APA 7 nur den ersten Namen und „et al.“.",
        howToFix: "Kürze die Namen auf den ersten Namen und „et al.“.",
        example: (text) => `${text.split(/\s*,\s*|\s+(?:&|und|and)\s+/u)[0]} et al.`,
      },
      "u-a": {
        message: "Auch in deutschen Texten steht in Zitationen „et al.“, nicht „u. a.“.",
        howToFix: "Ersetze „u. a.“ durch „et al.“.",
        example: "et al.",
      },
      malformed: {
        message: "„et al.“ hat nur nach „al“ einen Punkt.",
        howToFix: "Schreibe „et al.“.",
        example: "et al.",
      },
    },
  },
  "citation-comma": {
    name: "Komma zwischen Autor und Jahr",
    category: "citations",
    howToFix: [
        "Zwischen Autorenname und Jahr steht ein Komma: (Markos, 1999), nicht (Markos 1999).",
        "Auch nach „et al.“: (Wanek et al., 2009).",
        "Nach dem Jahr steht kein Komma, wenn nichts mehr folgt: Funke et al. (2013), nicht (2013,).",
    ],
    card: {
      expected: "Zwischen Autorenname und Jahr steht ein Komma: (Markos, 1999).",
      foundPass: "Die Kommas in den Zitationen stehen richtig.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation hat ein fehlendes oder überzähliges Komma."
          : `${count} Zitationen haben ein fehlendes oder überzähliges Komma.`,
    },
    findings: {
      "missing-comma": {
        message: "Zwischen Autorenname und Jahr fehlt das Komma.",
        howToFix: "Setze ein Komma vor das Jahr.",
        example: (text) => text.replace(/([^,\s(])\s+(\d{4}[a-z]?|n\.\s?d\.)/gu, "$1, $2"),
      },
      "trailing-comma": {
        message: "Nach dem Jahr steht ein überzähliges Komma.",
        howToFix: "Lösche das Komma nach dem Jahr.",
        example: (text) => text.replace(/,\s*\)$/, ")"),
      },
    },
  },
  "citation-no-date": {
    name: "Zitationen ohne Datum („n. d.“)",
    category: "citations",
    howToFix: [
        "Hat eine Quelle kein Datum, schreibst du „n. d.“ – klein, mit Punkt nach jedem Buchstaben und einem Leerzeichen dazwischen.",
        "Nicht „n.d.“, „N.D.“, „o. J.“ oder „no date“.",
        "Beispiel: (American Psychological Association, n. d.) oder Deutsches Jugendinstitut (n. d.).",
    ],
    card: {
      expected: "Quellen ohne Datum werden mit „n. d.“ zitiert.",
      foundPass: "„n. d.“ steht in allen Zitationen richtig.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation schreibt „n. d.“ anders."
          : `${count} Zitationen schreiben „n. d.“ anders.`,
    },
    findings: {
      "wrong-form": {
        message: (text) => `Ohne Datum schreibst du „n. d.“, nicht „${text}“.`,
        howToFix: "Ersetze die Angabe durch „n. d.“ (mit Leerzeichen).",
        example: "n. d.",
      },
    },
  },
  "citation-page-format": {
    name: "Seitenangaben in Zitationen",
    category: "citations",
    howToFix: [
        "Seitenangaben in Zitationen beginnen mit „S.“ – für eine Seite und für einen Seitenbereich.",
        "Nicht „p.“, „pp.“, „pg.“ oder „Seite“.",
        "Beispiel: (Markos, 1999, S. 149) oder Mietzel (1975, S. 251–252).",
    ],
    card: {
      expected: "Seitenangaben in Zitationen stehen mit „S.“: (Markos, 1999, S. 149).",
      foundPass: "Alle Seitenangaben in Zitationen verwenden „S.“.",
      foundFail: (count) =>
        count === 1
          ? "1 Seitenangabe verwendet nicht „S.“."
          : `${count} Seitenangaben verwenden nicht „S.“.`,
    },
    findings: {
      "page-prefix": {
        message: (text) => `In deutschen Zitationen steht „S.“ vor der Seitenzahl, nicht „${text}“.`,
        howToFix: "Ersetze die Abkürzung durch „S.“.",
        example: "S.",
      },
    },
  },
  "citation-in-press": {
    name: "Noch nicht erschienene Quellen („in Druck“)",
    category: "citations",
    howToFix: [
        "Ist eine Arbeit angenommen, aber noch nicht erschienen, steht statt der Jahreszahl „in Druck“: (Schäfer, in Druck) oder Özdemir (in Druck).",
        "Nicht „in press“, „im Druck“ oder „In Druck“.",
    ],
    card: {
      expected: "Noch nicht erschienene Quellen werden mit „in Druck“ zitiert.",
      foundPass: "„in Druck“ steht in allen Zitationen richtig.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation schreibt „in Druck“ anders."
          : `${count} Zitationen schreiben „in Druck“ anders.`,
    },
    findings: {
      "wrong-form": {
        message: (text) => `Noch nicht erschienene Arbeiten zitierst du mit „in Druck“, nicht „${text}“.`,
        howToFix: "Ersetze die Angabe durch „in Druck“.",
        example: "in Druck",
      },
    },
  },
  "citation-multiple-sources": {
    name: "Mehrere Quellen in einer Zitation",
    category: "citations",
    howToFix: [
        "Mehrere Quellen in einer Klammer trennst du mit einem Semikolon: (Markos, 1999; Traxel, 1974).",
        "Sortiere die Quellen alphabetisch nach dem Nachnamen des ersten Autors.",
    ],
    card: {
      expected: "Mehrere Quellen in einer Klammer werden durch Semikolons getrennt: (Markos, 1999; Traxel, 1974).",
      foundPass: "Mehrere Quellen in einer Klammer sind richtig getrennt.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation trennt mehrere Quellen mit einem Komma statt einem Semikolon."
          : `${count} Zitationen trennen mehrere Quellen mit einem Komma statt einem Semikolon.`,
    },
    findings: {
      "comma-separated": {
        message: "Mehrere Quellen in einer Klammer werden durch ein Semikolon getrennt, nicht durch ein Komma.",
        howToFix: "Setze zwischen die Quellen ein Semikolon.",
        example: (text) => text.replace(/(\d{4}[a-z]?),\s+(?!S\.\s*\d)(?=\p{Lu})/gu, "$1; "),
      },
    },
  },
  "citation-alphabetical-order": {
    name: "Reihenfolge mehrerer Quellen in einer Zitation",
    category: "citations",
    howToFix: [
        "Sortiere die Quellen in einer Klammer alphabetisch nach dem Nachnamen des ersten Autors (bei Quellen ohne Autor nach dem Titel).",
        "Umlaute zählen wie der Grundbuchstabe: ä wie a, ö wie o, ü wie u.",
        "Mehrere Arbeiten derselben Person ordnest du nach dem Jahr: (Jacoby, 1983a, 1983b).",
    ],
    card: {
      expected: "Mehrere Quellen in einer Klammer stehen alphabetisch wie im Literaturverzeichnis (ä wie a).",
      foundPass: "Mehrere Quellen in einer Klammer stehen alphabetisch.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation nennt ihre Quellen nicht alphabetisch."
          : `${count} Zitationen nennen ihre Quellen nicht alphabetisch.`,
    },
    findings: {
      order: {
        message: "Die Quellen in dieser Klammer stehen nicht in alphabetischer Reihenfolge.",
        howToFix: "Sortiere die Quellen alphabetisch nach dem ersten Nachnamen.",
        example: (text, corrected) => corrected,
      },
    },
  },
  "citation-year-suffix": {
    name: "Jahreszusätze (2020a, 2020b)",
    category: "citations",
    howToFix: [
        "Zitierst du mehrere Arbeiten derselben Autoren aus demselben Jahr, hängst du an die Jahreszahl einen Kleinbuchstaben: (Jacoby, 1983a, 1983b).",
        "Derselbe Buchstabe muss auch in der Literaturangabe stehen: Jacoby, L. L. (1983a).",
    ],
    card: {
      expected: "Jahreszusätze (2020a, 2020b) stimmen zwischen Zitation und Literaturangabe überein.",
      foundPass: "Alle Jahreszusätze haben eine passende Literaturangabe.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation mit Jahreszusatz hat keine passende Literaturangabe."
          : `${count} Zitationen mit Jahreszusatz haben keine passende Literaturangabe.`,
    },
    findings: {
      "no-matching-reference": {
        message: "Zu diesem Jahreszusatz gibt es im Literaturverzeichnis keine Literaturangabe mit demselben Buchstaben.",
        howToFix: "Ergänze den Buchstaben in der Literaturangabe oder korrigiere ihn in der Zitation.",
        example: "Jacoby, L. L. (1983a). … – im Text: (Jacoby, 1983a)",
      },
    },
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
