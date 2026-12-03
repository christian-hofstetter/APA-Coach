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
//   card      the Rule card's German text: `expected` plus the Rule's own
//             found sentences (foundPass, foundFail, …; see "unconverted-markup")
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
  findingNotesHeading: "Hinweise zu den Markierungen",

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
        "Belege jede Stelle, an der du Inhalte aus einer Quelle verwendest, mit einer Zitation im Text.",
        "In Klammern: (Nachname, Jahr) am Satzende vor dem Punkt, z. B. (Walker, 2017).",
        "Im Satz: Nachname (Jahr), z. B. „Walker (2017) zeigt, dass …“.",
    ],
    card: {
      expected: "Jede Quelle, die du verwendest, ist im Text zitiert: (Nachname, Jahr) oder Nachname (Jahr).",
      foundPass: (count) => (count === 1 ? "1 Zitation im Text gefunden." : `${count} Zitationen im Text gefunden.`),
      foundFail: "Im Fließtext wurde keine Zitation gefunden. Wenn du Quellen verwendet hast, belege sie mit (Nachname, Jahr).",
      foundTooShort: "Der Fließtext ist zu wenig, um Zitationen zu prüfen.",
    },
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
  "citation-title-format": {
    name: "Titel in Zitationen",
    category: "citations",
    howToFix: [
        "Hat ein Werk keine Autorin und keinen Autor, steht in der Zitation der Titel (gekürzt auf die ersten Wörter) statt des Namens.",
        "Ist das Werk Teil eines größeren Werks (Zeitschriftenartikel, Buchkapitel, Webseite), setzt du den Titel in Anführungszeichen: („Schlafmangel bei Studierenden“, 2021).",
        "Hinweis: Buch- und Berichtstitel stehen kursiv. Kursivschrift kann APA Coach im eingefügten Text nicht sehen, deshalb prüft es nur die Anführungszeichen.",
    ],
    card: {
      expected: "Titel von Artikeln, Kapiteln und Webseiten ohne Autor*in stehen in Zitationen in Anführungszeichen: („Titel“, 2021).",
      foundPass: "Titel in Zitationen stehen in Anführungszeichen.",
      foundFail: (count) =>
        count === 1
          ? "1 Titel in einer Zitation steht nicht in Anführungszeichen."
          : `${count} Titel in Zitationen stehen nicht in Anführungszeichen.`,
    },
    findings: {
      "missing-quotes": {
        message: "Dieses Werk hat keine Autorin und keinen Autor und ist Teil eines größeren Werks. Sein Titel steht in der Zitation deshalb in Anführungszeichen.",
        howToFix: "Setze den Titel in Anführungszeichen.",
        example: (text, data) => (data?.language === "en" ? `“${text}”` : `„${text}“`),
      },
    },
  },
  "uncited-references": {
    name: "Nicht zitierte Literaturangaben",
    category: "citations",
    howToFix: [
        "Suche zu jeder markierten Literaturangabe die Stelle, an der du die Quelle verwendest, und setze dort eine Zitation.",
        "In Klammern: (Müller & Özdemir, 2020) vor dem Satzpunkt. Im Satz: Müller und Özdemir (2020).",
        "Hast du die Quelle gar nicht verwendet, lösche die Literaturangabe.",
        "Hinweis: Persönliche Mitteilungen gehören nie ins Literaturverzeichnis. Abgekürzte Gruppenautor*innen (z. B. APA) erkennt APA Coach nicht immer – prüfe sie selbst.",
    ],
    card: {
      expected: "Jede Literaturangabe wird im Text mindestens einmal zitiert.",
      foundPass: "Alle Literaturangaben werden im Text zitiert.",
      foundFail: (count) =>
        count === 1
          ? "1 Literaturangabe wird im Text nicht zitiert."
          : `${count} Literaturangaben werden im Text nicht zitiert.`,
      foundUnknown: "APA Coach konnte die Literaturangaben nicht lesen, um sie mit den Zitationen zu vergleichen.",
    },
    findings: {
      "not-cited": {
        message: "Diese Quelle steht im Literaturverzeichnis, wird im Text aber nirgends zitiert.",
        howToFix: "Zitiere die Quelle im Text oder lösche die Literaturangabe.",
        example: (text) => {
          const [, name, year] = text.match(/^([^,(]+?)[,.]?\s.*\(([^,)]+)/u) ?? [];
          return name ? `(${name.trim()}, ${year}) – im Text` : "(Nachname, Jahr) – im Text";
        },
      },
    },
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
        "Ergänze zu jeder markierten Zitation eine Literaturangabe im Literaturverzeichnis.",
        "Die Literaturangabe beginnt mit dem Nachnamen der ersten Autorin oder des ersten Autors und dem Jahr der Zitation: (Müller & Özdemir, 2020) gehört zu „Müller, A., & Özdemir, B. (2020).“",
        "Stimmt nur das Jahr nicht überein, korrigiere es in der Zitation oder in der Literaturangabe.",
        "Hinweis: Persönliche Mitteilungen brauchen keine Literaturangabe. Bei „zitiert nach“ gehört nur die Quelle ins Literaturverzeichnis, die du gelesen hast.",
    ],
    card: {
      expected: "Zu jeder Zitation im Text gibt es eine Literaturangabe mit demselben Namen und Jahr.",
      foundPass: "Alle Zitationen haben eine passende Literaturangabe.",
      foundFail: (count) =>
        count === 1
          ? "1 Zitation hat keine passende Literaturangabe."
          : `${count} Zitationen haben keine passende Literaturangabe.`,
      foundNone: "APA Coach hat im Text keine Zitationen gefunden, die es vergleichen könnte.",
      foundUnknown: "APA Coach konnte die Literaturangaben nicht lesen, um sie mit den Zitationen zu vergleichen.",
    },
    findings: {
      "no-reference": {
        message: "Zu dieser Zitation gibt es im Literaturverzeichnis keine Literaturangabe.",
        howToFix: "Ergänze die Literaturangabe oder korrigiere Name und Jahr in der Zitation.",
        example: "Müller, A., & Özdemir, B. (2020). Titel. Verlag. – im Literaturverzeichnis",
      },
      "year-mismatch": {
        message: (text, data) => `Im Literaturverzeichnis steht ${data.name} mit dem Jahr ${data.year}, nicht mit dem Jahr dieser Zitation.`,
        howToFix: "Prüfe das Jahr und gleiche Zitation und Literaturangabe an.",
        example: (text, data) => `(${data.name}, ${data.year})`,
      },
    },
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
        "Setze das Literaturverzeichnis ans Ende der Arbeit, unter die Überschrift „Literaturverzeichnis“ (auch „Literatur“ oder „Referenzen“).",
        "Führe darunter jede Quelle auf, die du im Text zitierst.",
        "Hinweis: Fügst du nur einen Abschnitt ohne Literaturverzeichnis ein, wähle beim Einfügen „Fließtext“.",
    ],
    card: {
      expected: "Am Ende der Arbeit steht das Literaturverzeichnis unter der Überschrift „Literaturverzeichnis“, „Literatur“ oder „Referenzen“.",
      foundPass: "Die Überschrift des Literaturverzeichnisses wurde gefunden.",
      foundMissingHeading: "Am Ende stehen Literaturangaben, aber ohne die Überschrift „Literaturverzeichnis“.",
      foundFail: "Kein Literaturverzeichnis gefunden.",
    },
    findings: {
      "missing-heading": {
        message: "Hier beginnen die Literaturangaben, aber darüber fehlt die Überschrift „Literaturverzeichnis“.",
        howToFix: "Setze in die Zeile darüber die Überschrift „Literaturverzeichnis“.",
        example: "Literaturverzeichnis",
      },
    },
  },
  "reference-completeness": {
    name: "Vollständigkeit der Literaturangaben",
    category: "references",
    howToFix: [
        "Jede Literaturangabe enthält Autorin oder Autor, Jahr, Titel und Quelle – eine URL allein genügt nicht.",
        "Ersetze eine URL ohne Angaben durch eine vollständige Literaturangabe: Weber, D. (2021). Titel der Seite. Name der Website. https://www.beispiel.de/seite",
        "Steht eine Literaturangabe auf mehreren Zeilen, entferne in Word den Zeilenumbruch, sodass sie ein Absatz ist.",
    ],
    card: {
      expected: "Jede Literaturangabe ist ein vollständiger Absatz mit Autorin oder Autor, Jahr, Titel und Quelle – keine URL allein und kein Bruchstück.",
      foundPass: "Die Literaturangaben scheinen vollständig zu sein.",
      foundFail: (count) =>
        count === 1
          ? "1 Stelle im Literaturverzeichnis scheint unvollständig zu sein."
          : `${count} Stellen im Literaturverzeichnis scheinen unvollständig zu sein.`,
    },
    findings: {
      "no-entries": {
        message: "Unter dieser Überschrift stehen keine Literaturangaben.",
        howToFix: "Füge das Literaturverzeichnis unter der Überschrift mit ein.",
        example: "Müller, A. (2020). Schlaf und Gedächtnis. Hogrefe.",
      },
      "bare-url": {
        message: "Hier steht nur eine URL. Eine Literaturangabe braucht auch Autorin oder Autor, Jahr und Titel.",
        howToFix: "Ergänze Autorin oder Autor, Jahr, Titel und Name der Website vor der URL – oder hänge die URL an die Literaturangabe darüber an, falls sie dazugehört.",
        example: (text) => `Weber, D. (2021). Titel der Seite. Name der Website. ${text}`,
      },
      "split-entry": {
        message: "Diese Zeile scheint die Fortsetzung der Literaturangabe darüber zu sein.",
        howToFix: "Entferne den Zeilenumbruch davor, sodass die Literaturangabe ein Absatz ist.",
        example: "Müller, A. (2020). Schlaf und Gedächtnis. Zeitschrift für Psychologie, 12(3), 45–67.",
      },
      fragment: {
        message: "Diese Literaturangabe ist sehr kurz und scheint unvollständig zu sein.",
        howToFix: "Ergänze die fehlenden Angaben: Autorin oder Autor, Jahr, Titel und Quelle.",
        example: "Müller, A. (2020). Schlaf und Gedächtnis. Hogrefe.",
      },
    },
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
        "Bei Zeitschriftenartikeln folgen auf den Namen der Zeitschrift Jahrgang, Heft und Seiten: Diagnostica, 61(4), 222–235.",
        "Ohne Heftnummer: Diagnostica, 61, 222–235.",
        "Mit Artikelnummer statt Seiten: PLOS ONE, 19(7), Artikel e0306639.",
        "Vor den Seiten eines Zeitschriftenartikels steht kein „S.“ oder „pp.“: 222–235, nicht S. 222–235.",
        "Zwischen Jahrgang und Heft steht kein Leerzeichen: 61(4), nicht 61 (4).",
        "Hinweis: Bei Buchkapiteln steht „S.“ vor den Seiten, in Klammern nach dem Buchtitel: (2. Aufl., S. 3–25).",
    ],
    card: {
      expected: "Zeitschriftenartikel geben Jahrgang, Heft und Seiten so an: Diagnostica, 61(4), 222–235 – ohne „S.“ und ohne Leerzeichen vor dem Heft.",
      foundNone: "Keine Literaturangaben gefunden.",
      foundNoArticles: "Kein Zeitschriftenartikel im Literaturverzeichnis erkannt.",
      foundFail: (count) =>
        count === 1
          ? "Bei 1 Zeitschriftenartikel sind Jahrgang, Heft oder Seiten falsch geschrieben."
          : `Bei ${count} Zeitschriftenartikeln sind Jahrgang, Heft oder Seiten falsch geschrieben.`,
      foundPass: "Jahrgang, Heft und Seiten der Zeitschriftenartikel sind richtig geschrieben.",
    },
    findings: {
      "page-prefix": {
        message: (text) => `Vor den Seiten eines Zeitschriftenartikels steht kein „${text}“.`,
        howToFix: "Lösche das Kürzel; die Seitenzahlen folgen direkt nach dem Komma.",
        example: "Diagnostica, 61(4), 222–235.",
      },
      "space-before-issue": {
        message: "Zwischen Jahrgang und Heft steht kein Leerzeichen.",
        howToFix: "Schreibe das Heft in Klammern direkt hinter den Jahrgang.",
        example: (text) => text.replace(/\s+/gu, ""),
      },
    },
  },
  "reference-doi-or-url": {
    name: "DOI oder URL vorhanden",
    category: "references",
    howToFix: [
        "Hat ein Zeitschriftenartikel eine DOI, steht sie am Ende der Literaturangabe als Link: https://doi.org/10.1026/0012-1924/a000153",
        "Die DOI findest du auf der ersten Seite des Artikels, auf der Seite der Zeitschrift oder unter https://search.crossref.org.",
        "Hinweis: Ältere Artikel haben oft keine DOI. Dann bleibt die Literaturangabe ohne DOI; Bücher und Buchkapitel brauchen keine.",
    ],
    card: {
      expected: "Zeitschriftenartikel mit DOI geben sie am Ende als https://doi.org/… an. Bücher und Buchkapitel brauchen keine DOI.",
      foundPass: "Alle Zeitschriftenartikel haben eine DOI oder URL.",
      foundNoArticles: "Kein Zeitschriftenartikel im Literaturverzeichnis erkannt – Bücher und Buchkapitel brauchen keine DOI.",
      foundReview: (count) =>
        count === 1
          ? "1 Zeitschriftenartikel hat keine DOI oder URL – prüfe, ob er eine DOI hat."
          : `${count} Zeitschriftenartikel haben keine DOI oder URL – prüfe, ob sie eine DOI haben.`,
    },
    findings: {
      "journal-without-doi": {
        message: "Dieser Zeitschriftenartikel hat keine DOI. Die meisten Artikel seit etwa 2000 haben eine.",
        howToFix: "Suche die DOI des Artikels und setze sie als https://doi.org/… ans Ende. Hat er keine, ist die Angabe so richtig.",
        example: (text) => `${text}. https://doi.org/10.1026/0012-1924/a000153`,
      },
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
