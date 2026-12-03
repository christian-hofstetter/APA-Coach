const { ruleText } = require("../strings/de");
const { findingInParagraph } = require("./findings");
const {
  PARTICLE,
  WORD_START,
  SURNAME,
  PARTICLE_SURNAME,
  AUTHOR_AND,
  STARTS_WITH_PARTICLE_RE,
  NO_DATE,
  IN_PRESS,
  normalizeYear,
  stripDiacritics,
} = require("./nameTokens");

// The date of a Reference entry: a year (with letter), „n. d." or „in Druck"
// (also "in press"), in parentheses and followed by a comma or the closing
// parenthesis: "(2020)", "(2020, 8. Oktober)", "(n. d.)", "(in Druck)".
const REFERENCE_DATE = `\\d{4}[a-z]?|${NO_DATE}|${IN_PRESS}`;
const REFERENCE_DATE_START_RE = new RegExp(`\\((${REFERENCE_DATE})[,)]`, "iu");
const REFERENCE_DATE_PAREN_RE = new RegExp(`\\((${REFERENCE_DATE})(?:,\\s*[^)]+)?\\)`, "u");
const { detectEntryLanguage } = require("./entryLanguage");
const { hasTitleCase, hasLowercaseSubtitle } = require("./sentenceCase");

const BARE_URL_ISSUE = "One or more entries appear to be bare URLs with no author, title, or year. APA references must include the author, publication year, title, and source — a URL alone is not a complete reference.";
const APA_DOIS_URLS_RESOURCE = {
  label: "APA Style DOIs and URLs",
  url: "https://apastyle.apa.org/style-grammar-guidelines/references/dois-urls",
};
const APA_REFERENCES_PAGE_SCRIBBR_RESOURCE = {
  label: "Scribbr Guide to APA Reference Pages",
  url: "https://www.scribbr.com/apa-style/apa-reference-page/",
};
const INLINE_CITATIONS_APA_RESOURCE = {
  label: "APA Style: In-text citations",
  url: "https://apastyle.apa.org/style-grammar-guidelines/citations",
};
const INLINE_CITATIONS_OWL_RESOURCE = {
  label: "Purdue OWL: In-Text Citations — The Basics",
  url: "https://owl.purdue.edu/owl/research_and_citation/apa_style/apa_formatting_and_style_guide/in_text_citations_the_basics.html",
};

const APA_REFERENCE_FORMAT_RESOURCE = {
  label: "APA Style: Reference Examples",
  url: "https://apastyle.apa.org/style-grammar-guidelines/references/examples",
};
const UNAPPROVED_DOMAINS = [
  "123helpme.com","a1-termpaper.com","academic-papers.blogspot.com","academized.com",
  "activant.in","advancedwriters.com","affordablepapers.com","algebra.com",
  "allessayhelp.net","allinterview.com","answerbag.com","answers.com",
  "antiessays.com","antistudy.com","articlesbase.com","articlesfactory.com",
  "ask.com","askanewquestion.com","askmehelpdesk.com","assignmenthelppro.co",
  "bartleby.com","bestessays.com","besttermpaper.com","blurtit.com",
  "bookrags.com","brainly.com","brainmass.com","buenastareas.com",
  "bukisa.com","business-bliss.com","business-plan.com","cheathouse.com",
  "chegg.com","chuckiii.com","cliffsnotes.com","collegetermpapers.com",
  "copy.ai","coursehero.com","cram.com","customessaymeister.com",
  "customwriting.com","customwritings.com","cyberessays.com","docshare.com",
  "domypapers.com","dreamessays.com","eddusaver.com","eduessays.com",
  "edugenie.net","effectivepapers.com","ehow.com","eliteacademicessays.com",
  "enotes.com","essay24.com","essayailab.com","essaycapital.com",
  "essayexperts.com","essayhub.com","essaykitchen.com","essayok.net",
  "essaypro.com","essaysforstudent.com","essaytown.com","examcollection.com",
  "exampleessays.com","exclusivepapers.com","fastpapers.com","foxessays.com",
  "freeadvice.com","freeessay.com","freeonlineresearchpapers.com","gotessays.com",
  "homework.ecrater.com","homework.study.com","how2pass.com","hubpages.com",
  "indiacelebrating.com","informationheadquarter.com","investopedia.com","ipl.org",
  "ivythesis.typepad.com","javacodee.blogspot.com","justanswer.com","keenessays.com",
  "lawbirdie.com","lawteacher.net","lotsofessays.com","majortests.com",
  "markedbyteachers.com","mastersthesiswriting.com","megaessays.com","midterm.us",
  "myassignmenthelp.com","myspace.com","mysupergeek.com","netmba.com",
  "otherpapers.com","papercamp.com","paperhelp.org","paperial.com",
  "paperlap.com","papersowl.com","phd-dissertations.com","premium-papers.com",
  "prepmypaper.com","prowritershub.com","quickessayrelief.com","quizlet.com",
  "quora.com","radessays.com","rentacoder.com","researchpaper.com",
  "researchpapers247.com","reviewessays.com","rushtermpapers.com","scienceline.ucsb.edu",
  "slickpapers.com","smodin.io","stackoverflow.co","statisticsbrain.com",
  "studentshare.org","studocu.com","studybay.com","studybounty.com",
  "studymode.com","studymoose.com","superiorpapers.com","sweetstudy.com",
  "termpaperaccess.com","termpaperwarehouse.com","thebalance.com","thekumachan.com",
  "transtutors.com","tutorsonspot.com","ukessays.com","wedoyouressay.com",
  "wikibooks.org","wikipedia.org","wikiversity.org","wisegeek.com",
  "wordpress.com","writeessaytoday.com","writemyessays.net","writework.com",
  "zeepedia.com",
];

function finishCheck(id, expectedText, foundText, applicableParagraphs, failures, unknowns, details, howToFix = [], resources = []) {
  const checked = applicableParagraphs.length - unknowns.length;
  const matched = checked - failures.length;
  let status = "pass";
  if (applicableParagraphs.length === 0) {
    status = "review";
  } else if (failures.length > 0) {
    status = "fail";
  } else if (unknowns.length > 0) {
    status = "review";
  }

  return {
    id,
    status,
    passed: status === "pass",
    expected: expectedText,
    expectedText,
    foundText,
    applicable: applicableParagraphs.length,
    checked,
    matched,
    failed: failures.length,
    unknown: unknowns.length,
    found:
      applicableParagraphs.length === 0
        ? "No applicable paragraphs found"
        : `Applicable: ${applicableParagraphs.length}, checked: ${checked}, matched: ${matched}, unknown: ${unknowns.length}`,
    applicableParagraphs: applicableParagraphs.length,
    details: applicableParagraphs.length === 0 ? ["No applicable paragraphs were found for this check."] : details,
    howToFix: status === "fail" ? howToFix : [],
    resources: status === "fail" ? resources : [],
  };
}

function getParagraphsByRole(extracted, role) {
  return extracted.paragraphs.filter((paragraph) => paragraph.role === role);
}

// How-to-fix steps live in the string table, keyed by Rule id.
function getHowToFix(id) {
  return ruleText(id).howToFix;
}

// The Reference list heading: a line that reads „Literaturverzeichnis", „Literatur"
// or „Referenzen", ignoring case, surrounding whitespace and section numbering.
const REFERENCE_LIST_HEADINGS = ["literaturverzeichnis", "literatur", "referenzen"];

function isReferencesHeading(paragraph) {
  const text = paragraph.text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLocaleLowerCase("de");
  return REFERENCE_LIST_HEADINGS.includes(text);
}

function findReferenceListHeading(paragraphs) {
  return paragraphs.filter(isReferencesHeading).pop() ?? null;
}

// Where the Reference list starts: at its heading if there is one; otherwise as
// the student's listMode says ("referenceList": the whole Pasted text, "body":
// nowhere); otherwise guessed from reference-entry-shaped lines near the end.
function findReferencesHeadingNearEnd(paragraphs, listMode) {
  const heading = findReferenceListHeading(paragraphs);
  if (heading) return heading;
  if (listMode === "referenceList") return { index: 0, text: "", synthetic: true, fromListMode: true };
  if (listMode === "body") return null;

  // Use last non-blank paragraph as ceiling to ignore trailing blank pages
  const nonBlank = paragraphs.filter((p) => p.text.trim().length > 0);
  if (nonBlank.length === 0) return null;
  const lastNonBlankIndex = nonBlank[nonBlank.length - 1].index;
  const threshold = Math.floor(lastNonBlankIndex * 0.6);

  // Fallback: find first run of reference-entry-style paragraphs after the threshold
  // (handles documents where the References heading is missing)
  const firstEntry = paragraphs.find((p) => p.index > threshold && looksLikeReferenceEntryStart(p));
  if (!firstEntry) return null;

  // Synthesize a virtual heading one index before the first entry so that
  // getReferenceEntryParagraphs (index > heading.index) captures all entries
  return { index: firstEntry.index - 1, text: "", synthetic: true };
}

function getReferenceEntryParagraphs(paragraphs, referencesHeading) {
  return paragraphs
    .filter((paragraph) => paragraph.index > referencesHeading.index)
    .filter((paragraph) => paragraph.text.trim().length > 0);
}

// Matches a bare (non-parenthesized) year 1900–2099 only when it is immediately
// followed by a period and then whitespace or end-of-entry — the shape of a student
// typo like "Heaven, W. D. 2022. Title…" with the parentheses omitted entirely.
// Deliberately narrow: this must never fire as a general scan for any 4-digit
// number, or it will start matching volume numbers, page numbers, and article IDs.
const BARE_YEAR_FALLBACK_RE = /\b((?:19|20)\d{2})\b(?=\s*\.(?:\s|$))/;

function looksLikeReferenceEntryStart(paragraph) {
  return REFERENCE_DATE_START_RE.test(paragraph.text) || BARE_YEAR_FALLBACK_RE.test(paragraph.text);
}

function extractReferenceKey(text) {
  // Try the standard parenthesized year first; only fall back to a bare year when
  // that fails — never as a general scan (see BARE_YEAR_FALLBACK_RE above). This
  // recovers a match key for entries missing the required parentheses, while the
  // separate "Reference year format" check still flags the missing parentheses.
  const yearMatch = text.match(REFERENCE_DATE_START_RE) || text.match(BARE_YEAR_FALLBACK_RE);
  if (!yearMatch) return null;
  const year = normalizeYear(yearMatch[1]);
  const rawBefore = text.substring(0, yearMatch.index).trim(); // keep periods for glued match
  const beforeYear = rawBefore.replace(/\.\s*$/, "").trim();
  const commaIdx = beforeYear.indexOf(",");
  // Strip trailing initials glued without comma (e.g., "Laudon K.C." → "Laudon")
  let lastName = (commaIdx > 0 ? beforeYear.substring(0, commaIdx) : beforeYear)
    .trim()
    .replace(/\s+\p{Lu}\.(?:\p{Lu}\.)*$/u, "")
    .trim();
  // Recover a surname glued directly to initials with no comma, e.g.
  // "Cambra-FierroJ. J.BlascoM. F. …" → "Cambra-Fierro", "LiM." → "Li", "YangW." → "Yang".
  // The first initial is the first capital-then-period that follows a lowercase letter
  // (optionally with a space, to also handle "Smith J.").
  if (commaIdx <= 0) {
    const glued = rawBefore.match(/^(.*?\p{Ll})(?=\s?\p{Lu}\.)/u);
    if (glued && glued[1].length >= 2) lastName = glued[1].trim();
  }
  if (!lastName || lastName.length < 2) return null;
  const preview = text.length > 80 ? text.substring(0, 80) + "…" : text;
  return { lastName, year, preview };
}

// Parses a reference paragraph into structural segments. Heuristic and deterministic —
// when confidence is low, kindGuess is "unknown" so downstream checks return "review".
function parseReferenceEntry(paragraph) {
  const text = (paragraph && paragraph.text ? paragraph.text : "").trim();
  const result = {
    raw: text,
    authorsRaw: null,
    year: null,
    title: null,
    sourcePart: null,
    doiOrUrl: null,
    kindGuess: "unknown",
  };

  if (!text) return result;

  const yearMatch = text.match(REFERENCE_DATE_PAREN_RE);
  if (!yearMatch) return result;

  result.year = normalizeYear(yearMatch[1]);

  const beforeYear = text.slice(0, yearMatch.index).trim().replace(/[,;\s]+$/, "").trim();
  if (beforeYear) result.authorsRaw = beforeYear;

  let afterYear = text.slice(yearMatch.index + yearMatch[0].length).trim();
  afterYear = afterYear.replace(/^[.\s]+/, "");

  // Match doi: prefix before bare https:// so "doi:https://..." is captured whole.
  // Bare DOIs (10.xxxx/…) are captured last so a full doi.org URL wins when present.
  const urlMatch = afterYear.match(/\bdoi:\s*\S+/i)
    || afterYear.match(/\bhttps?:\/\/\S+/i)
    || afterYear.match(/\b10\.\d{4,}\/\S+/i);
  if (urlMatch) {
    result.doiOrUrl = urlMatch[0].replace(/[.,;)]+$/, "");
    afterYear = (afterYear.slice(0, urlMatch.index) + afterYear.slice(urlMatch.index + urlMatch[0].length))
      .trim()
      .replace(/[.,;\s]+$/, "");
  }

  // Split title from source on period+space (normal) or space+period (student typo).
  // \s matches a non-breaking space ( ), which some converted documents place
  // between the title and the journal name — without it the split lands inside the
  // journal abbreviation (e.g. "Educ. Inf. Technol.") and over-captures into the title.
  const splitMatch = afterYear.match(/\.\s|\s\./);
  if (splitMatch) {
    result.title = afterYear.slice(0, splitMatch.index).trim();
    result.sourcePart = afterYear.slice(splitMatch.index + splitMatch[0].length).trim().replace(/\.\s*$/, "");
  } else {
    result.title = afterYear.replace(/\.\s*$/, "").trim();
  }

  if (!result.title) result.title = null;
  if (!result.sourcePart) result.sourcePart = null;

  result.kindGuess = classifyReferenceKind(result);
  return result;
}

function classifyReferenceKind(parsed) {
  const source = parsed.sourcePart || "";
  const title = parsed.title || "";

  // Journal article: "Volume(Issue)" or "Volume, page-range" pattern in source
  if (/\b\d+\s*\(\s*\d+\s*\)/.test(source) || /,\s*\d+\s*(?:[–—-]\s*\d+)\b/.test(source)) {
    return "journal-article";
  }

  // Journal article: Frontiers/PLoS-style "Volume:ArticleID" (e.g., "Front. Educ.8:1206936", "PLoS ONE19:e0306639")
  // No \b before the digit — the number is often concatenated directly to the journal name abbreviation.
  if (/\d+:[0-9a-zA-Z]+/.test(source)) {
    return "journal-article";
  }

  // Journal article: "Journal, Volume, ArticleNumber" where article number is 5+ digits
  // (used by some journals instead of a page range, e.g., "Sustainable Futures, 10, 101408")
  if (/,\s*\d+,\s*\d{5,}\b/.test(source)) {
    return "journal-article";
  }

  // Book chapter: "In Editor (Ed.), Book Title" or bare "In Book Title. Publisher."
  if (/\bIn\s+[^.]*\(Eds?\.\)/i.test(source) || /\bIn\s+[^.]*\(Eds?\.\)/i.test(title)) {
    return "book-chapter";
  }
  if (/^\s*In\s+\p{Lu}/u.test(source)) {
    return "book-chapter";
  }

  // Webpage: URL present with no source, or with "Available at:" in source (reports, white papers)
  if (parsed.doiOrUrl) {
    const isDoi = /\bdoi\.org\/10\./i.test(parsed.doiOrUrl);
    if (!source || /\bavailable\s+at\b/i.test(source)) {
      return isDoi ? "journal-article" : "webpage";
    }
  }

  // Book: has a publisher-like tail and no journal numbers
  if (source && !/\d/.test(source)) {
    return "book";
  }

  // Standalone number only = page count for a report/book
  if (/^\d+$/.test(source.trim())) {
    return "book";
  }

  return "unknown";
}

// Parses a single semicolon-separated segment of a parenthetical citation (e.g.
// "Smith et al., 2020") into { lastName, year, source }, or null if it doesn't
// contain a usable year. Used by the citation alphabetical-order and
// year-suffix Rules; matching uses findCitations below.
function parseCitationSegment(segTrimmed) {
  const yearM = segTrimmed.match(CITATION_YEAR_RE);
  if (!yearM) return null;
  const year = normalizeYear(yearM[1]);
  // Extract everything before the year as the author/title portion
  const beforeYear = segTrimmed.slice(0, yearM.index).replace(/[,\s]+$/, "").trim();
  if (!beforeYear) return null;
  // Strip "et al." and its malformed variants ("et. al.", "et al", "etal") so a
  // typo in the citation doesn't leak into the match key — the typo itself is
  // flagged separately by the "Citation et al. format" check.
  const withoutEtAl = beforeYear.replace(/\s*(?:et\.?\s+al\.?|etal)\.?\s*$/i, "").trim();
  // For multi-author paren citations, take only the first author.
  // Split on "&"/"and" first (handles 2-author), then on the first comma
  // (handles 3+ authors like "A, B, & C" emitted by Word's references feature).
  const firstAuthorChunk = withoutEtAl.split(/\s*&\s*|\s+(?:and|und)\s+/i)[0].trim();
  const lastName = firstAuthorChunk.split(",")[0].trim() || firstAuthorChunk || withoutEtAl;
  return { lastName, year, source: segTrimmed };
}

// ─── In-text citations, positioned (#13) ─────────────────────────────────────

// The date of one citation: a year (with letter), „n. d." or any form of „in Druck".
const CITATION_YEAR_RE = new RegExp(`(?<!\\d)(\\d{4}[a-z]?)(?!\\d)|(${NO_DATE})|${WORD_START}(${IN_PRESS})`, "u");
// Opening and closing quotation marks, German and English.
const QUOTE_CHARS = "„“”\"‚‘’«»";
const LEADING_QUOTE_RE = new RegExp(`^[${QUOTE_CHARS}]`, "u");
const SURROUNDING_QUOTES_RE = new RegExp(`^[${QUOTE_CHARS}]+|[${QUOTE_CHARS},]+$`, "gu");

// "Müller & Schäfer (2020)", "Özdemir et al. (2019, S. 4)", "Goethe (1810)",
// "Schäfer (in Druck)". Captures the first surname (without a particle, which
// narrativeStart() decides on), the date and what else is in the parentheses.
const NARRATIVE_CITATION_RE = new RegExp(
  `${WORD_START}(${SURNAME})(?:\\s+${AUTHOR_AND}\\s+${PARTICLE_SURNAME})*(?:\\s+et\\s+al\\.?)?\\s+\\((\\d{4}[a-z]?|${NO_DATE}|${IN_PRESS})((?:,[^()]*)?)\\)`,
  "gu",
);

// The names a citation's author part may be listed under: its first author,
// and the whole author part for a group author or a title („Bundesministerium
// für Bildung und Forschung" must not be split at „und"). Quotation marks
// around a title and "et al." are left out.
function citationNames(authors) {
  const unquoted = authors.replace(SURROUNDING_QUOTES_RE, "").trim();
  const whole = unquoted.replace(/\s*(?:et\.?\s+al\.?|etal|u\.\s?a\.)\s*$/iu, "").trim();
  const first = whole.split(/\s*&\s*|\s+(?:and|und)\s+/iu)[0].split(",")[0].trim();
  return [...new Set([first, whole].filter(Boolean))];
}

// A particle right before a narrative citation's surname: "von" in "Laut von
// Goethe (1810)".
const PARTICLE_BEFORE_RE = new RegExp(`${WORD_START}(${PARTICLE})\\s+$`, "u");
// Particles that are also German words: „von" (preposition), „da", „du".
const AMBIGUOUS_PARTICLE_RE = /^(?:von(?:\s+der)?|da|du)$/u;
// Where a name starts and „von" cannot be a preposition: at the start of a
// sentence or clause, or after „laut", „nach", „wie", „dass" and the like.
const NAME_INTRO_RE = new RegExp(`(?:^|[.,;:!?(]|${WORD_START}(?:laut|nach|bei|wie|dass|und|oder|auch|als|so))\\s*$`, "iu");

// Where a narrative citation whose surname starts at `index` really starts:
// at a particle before it when that particle belongs to the name. „von" is
// often a preposition („eine Studie von Müller (2020)"), so it counts only when
// the Reference list has the name with it, or the word before it could not
// take a preposition („Laut von Goethe (1810)"). Other particles always count.
function narrativeStart(text, index, surname, particleNames) {
  const before = text.slice(0, index);
  const particle = before.match(PARTICLE_BEFORE_RE);
  if (!particle) return index;
  const belongs =
    !AMBIGUOUS_PARTICLE_RE.test(particle[1]) ||
    particleNames.has(normalizeName(`${particle[1]} ${surname}`)) ||
    NAME_INTRO_RE.test(before.slice(0, particle.index));
  return belongs ? particle.index : index;
}

// The Reference list's surnames with a particle („von Goethe"), normalized.
function referenceParticleNames(extracted, referencesHeading) {
  if (!referencesHeading) return new Set();
  return new Set(
    keyedReferenceEntries(extracted, referencesHeading)
      .map(({ key }) => key.lastName)
      .filter((name) => STARTS_WITH_PARTICLE_RE.test(name))
      .map(normalizeName),
  );
}

// The in-text citations of the Body text.
function bodyCitations(extracted, referencesHeading) {
  return findCitations(getBodyParagraphs(extracted, referencesHeading), referenceParticleNames(extracted, referencesHeading));
}

// Every in-text citation of the lines, one per source:
//   { paragraph, index, length, authorsIndex, authors, names, year, quoted, parenthetical }
// index/length locate the source in paragraph.text (the whole „Name (Jahr)" of
// a narrative citation); authorsIndex/authors its author or title part.
// Personal communications are never citations of a Reference entry; in a
// secondary citation only the source after „zitiert nach" is.
// particleNames: the Reference list's surnames with a particle (see narrativeStart).
function findCitations(paragraphs, particleNames = new Set()) {
  const citations = [];
  for (const p of paragraphs) {
    for (const paren of parentheticalCitations(p)) {
      for (const segment of citationSegments(paren)) {
        let index = segment.start;
        let source = p.text.slice(segment.start, segment.end);
        let authors = segment.authors;
        if (PERSONAL_COMMUNICATION_RE.test(source)) continue;
        const secondary = source.match(SECONDARY_CITATION_RE);
        if (secondary) {
          const rest = source.slice(secondary.index + secondary[0].length);
          const skipped = secondary.index + secondary[0].length + (rest.length - rest.trimStart().length);
          index += skipped;
          source = source.slice(skipped);
          const date = source.match(SEGMENT_DATE_RE);
          authors = (date ? source.slice(0, date.index) : source).trimEnd();
        }
        const year = source.slice(authors.length).match(CITATION_YEAR_RE);
        if (!year || !authors) continue;
        citations.push({
          paragraph: p, index, length: source.length, authorsIndex: index, authors,
          names: citationNames(authors), year: normalizeYear(year[0]),
          quoted: LEADING_QUOTE_RE.test(authors), parenthetical: true,
        });
      }
    }
    for (const m of p.text.matchAll(NARRATIVE_CITATION_RE)) {
      if (SECONDARY_CITATION_RE.test(m[3])) continue;
      const index = narrativeStart(p.text, m.index, m[1], particleNames);
      const authors = p.text.slice(index, m.index + m[1].length);
      citations.push({
        paragraph: p, index, length: m.index + m[0].length - index, authorsIndex: index, authors,
        names: [authors], year: normalizeYear(m[2]), quoted: false, parenthetical: false,
      });
    }
  }
  return citations.sort((a, b) => a.paragraph.index - b.paragraph.index || a.index - b.index);
}

// Years compare without their letter: (Müller, 2020a) cites Müller (2020a),
// which the year-suffix Rule checks separately.
function yearBase(year) {
  return year.replace(/^(\d{4})[a-z]$/, "$1");
}

function citationMatchesKey(citation, key) {
  return yearBase(citation.year) === yearBase(key.year) && citation.names.some((name) => namesMatch(name, key.lastName));
}

// Fallback for citations the parser misses: the entry's name and year close
// together anywhere in the Body text (catches typos like "toGrandNode(2020)").
function isMentionedInText(key, bodyText) {
  const { lastName, year } = key;
  const escaped = lastName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const yearPat = year === "n.d." ? NO_DATE : year === "in Druck" ? IN_PRESS : `${yearBase(year)}[a-z]?`;
  const strict = new RegExp(`(?<!\\p{L})${escaped}(?:\\s+et\\s+al\\.?)?[^\\n.]{0,40}${yearPat}`, "iu");
  if (strict.test(bodyText)) return true;
  const nameIdx = bodyText.search(new RegExp(escaped, "iu"));
  if (nameIdx === -1) return false;
  const window = bodyText.substring(Math.max(0, nameIdx - 10), nameIdx + lastName.length + 100);
  return new RegExp(yearPat, "u").test(window);
}

const TITLE_KEY_WORD_COUNT = 4;

// Canonical normalizer used by every citation/reference name comparison (namesMatch,
// and transitively isCitationMatched / isReferenceCited's fuzzy fallback). Strips
// diacritics, quotes, and punctuation, then folds case and whitespace. When a name
// spans more than TITLE_KEY_WORD_COUNT words — i.e. it's a title-based key with no
// discernible surname (a no-author citation like "Tools Such as ChatGPT, 2023") —
// truncate to a fixed-length word prefix so both sides of the match collapse onto
// the same key regardless of how much of the title each side happened to capture.
function normalizeName(name) {
  let n = (name || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[""''"]/g, "")
    .replace(/[-‑‐]/g, "")
    .replace(/[.,;:!?()]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const words = n.split(" ").filter(Boolean);
  if (words.length > TITLE_KEY_WORD_COUNT) {
    n = words.slice(0, TITLE_KEY_WORD_COUNT).join(" ");
  }
  return n;
}

function editDistance(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

// A leading particle doesn't decide a match: "Goethe (1810)" in the text cites
// "von Goethe, J. W. (1810)".
const LEADING_PARTICLE_RE = new RegExp(`^${PARTICLE}\\s+(?=\\p{L})`, "u");

function namesMatch(a, b) {
  const na = normalizeName(a).replace(LEADING_PARTICLE_RE, "");
  const nb = normalizeName(b).replace(LEADING_PARTICLE_RE, "");
  if (na === nb) return true;
  // Allow 1-edit difference for names of 5+ chars (catches single-letter typos and all-caps mismatches)
  return na.length >= 5 && nb.length >= 5 && editDistance(na, nb) <= 1;
}

function hasDOIOrURL(text) {
  return /https?:\/\/|doi\.org|\bdoi:\s*10\.|\b10\.\d{4,}\//i.test(text);
}

function groupHasVisibleDOIOrURL(group) {
  return group.some((p) => hasDOIOrURL(p.text));
}

function groupHasHiddenHyperlinkURL(group) {
  return group.some(
    (p) =>
      p.hyperlinkUrls &&
      p.hyperlinkUrls.some((url) => /https?:\/\//i.test(url)) &&
      !hasDOIOrURL(p.text),
  );
}

function isDomainOnlyUrl(url) {
  try {
    const parsed = new URL(url.trim());
    return parsed.pathname === "/" || parsed.pathname === "";
  } catch {
    return false;
  }
}

function groupReferenceEntries(referenceParagraphs) {
  const groups = [];
  for (const paragraph of referenceParagraphs) {
    if (looksLikeReferenceEntryStart(paragraph)) {
      groups.push([paragraph]);
    } else if (groups.length > 0) {
      groups[groups.length - 1].push(paragraph);
    }
  }
  return groups;
}

function mergeReferenceGroup(group) {
  if (group.length === 1) return group[0];
  let text = group[0].text;
  const runs = [...(group[0].runs || [])];
  for (let i = 1; i < group.length; i++) {
    const cont = group[i].text;
    // Preserve hyphenated word breaks (e.g. "E-" + "Commerce" → "E-Commerce")
    // otherwise join with a space
    if (/\-$/.test(text.trimEnd()) && /^\p{L}/u.test(cont.trimStart())) {
      text = text.trimEnd() + cont.trimStart();
    } else {
      text = text.trimEnd() + " " + cont.trimStart();
    }
    for (const run of (group[i].runs || [])) runs.push(run);
  }
  return { ...group[0], text, runs, isMerged: true, mergedFrom: group };
}

function getMergedReferenceEntries(referenceParagraphs) {
  return groupReferenceEntries(referenceParagraphs).map(mergeReferenceGroup);
}

function looksLikeIncompleteEnd(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return /[,;]$/.test(trimmed) || !/[.!?]$/.test(trimmed);
}

function looksLikeContinuationStart(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return /^\p{Ll}/u.test(trimmed) || /^(https?:\/\/|www\.|doi:)/.test(trimmed);
}

function hasBrokenReferenceEntries(referenceParagraphs) {
  for (let i = 0; i < referenceParagraphs.length - 1; i++) {
    const current = referenceParagraphs[i];
    const next = referenceParagraphs[i + 1];
    if (
      looksLikeReferenceEntryStart(current) &&
      looksLikeIncompleteEnd(current.text) &&
      !looksLikeReferenceEntryStart(next) &&
      looksLikeContinuationStart(next.text)
    ) {
      return true;
    }
  }
  return false;
}

function looksLikeBareUrl(paragraph) {
  return /^https?:\/\//i.test(paragraph.text.trim());
}

// Completeness: does each entry contain the substance of a reference (author, year,
// title, source) rather than a bare URL or a fragment split across paragraphs?
function findReferenceCompletenessIssues(referencesHeading, referenceParagraphs) {
  const issues = [];
  const bareUrlParagraphs = referenceParagraphs.filter(looksLikeBareUrl);
  const properEntries = referenceParagraphs.filter((p) => !looksLikeBareUrl(p));
  const shortParagraphs = properEntries.filter((paragraph) => paragraph.text.trim().length < 40);

  if (referenceParagraphs.length === 0) {
    issues.push("No reference entries were detected after the References heading.");
  }

  if (bareUrlParagraphs.length > 0) {
    issues.push(BARE_URL_ISSUE);
  }

  if (shortParagraphs.length >= 2) {
    issues.push("Some reference entries appear incomplete or separated incorrectly.");
  }

  if (hasBrokenReferenceEntries(properEntries)) {
    issues.push("Some reference entries appear to be broken across separate paragraphs.");
  }

  return issues;
}

// Hanging indent + double spacing formatting, independent of whether the entry's
// content is complete.
function checkReferencesPage(extracted, referencesHeading = findReferencesHeadingNearEnd(extracted.paragraphs)) {
  const status = referencesHeading ? "pass" : "fail";
  const isSynthetic = referencesHeading && referencesHeading.synthetic;

  return {
    id: "reference-list-heading",
    status,
    passed: status === "pass",
    expected: "APA requires a References section at the end of the document with the heading 'References'.",
    expectedText: "APA requires a References section at the end of the document with the heading 'References'.",
    foundText:
      status === "fail"
        ? "APA Coach did not detect a References page at the end of the document."
        : isSynthetic
          ? "Reference entries were detected, but APA Coach did not find a 'References' heading above them."
          : "A References page was detected at the end of the document.",
    applicable: 1,
    checked: 1,
    matched: status === "pass" ? 1 : 0,
    failed: status === "fail" ? 1 : 0,
    unknown: 0,
    found: status === "pass" ? "References page detected" : "References page not detected",
    applicableParagraphs: referencesHeading ? 1 : 0,
    details:
      status === "pass"
        ? [`Detected References heading at paragraph ${referencesHeading.index}.`]
        : ["No References heading was detected near the end of the document."],
    howToFix: status === "fail" ? getHowToFix("reference-list-heading") : [],
    resources: status === "fail" ? [APA_REFERENCES_PAGE_SCRIBBR_RESOURCE] : [],
  };
}

function checkReferenceCompleteness(extracted, referencesHeading) {
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const issues = findReferenceCompletenessIssues(referencesHeading, referenceParagraphs);
  const status = issues.length > 0 ? "fail" : "pass";

  return {
    id: "reference-completeness",
    status,
    passed: status === "pass",
    expected: "APA requires each reference entry to include the author, publication year, title, and source — not a bare URL or a fragment split across paragraphs.",
    expectedText: "APA requires each reference entry to include the author, publication year, title, and source — not a bare URL or a fragment split across paragraphs.",
    foundText:
      status === "fail"
        ? issues.join(" ")
        : "Reference entries appear complete.",
    applicable: referenceParagraphs.length,
    checked: referenceParagraphs.length,
    matched: status === "pass" ? referenceParagraphs.length : Math.max(referenceParagraphs.length - issues.length, 0),
    failed: issues.length,
    unknown: 0,
    found:
      status === "pass"
        ? "Reference entries appear complete"
        : `Completeness issues detected: ${issues.length}`,
    applicableParagraphs: referenceParagraphs.length,
    details: issues,
    howToFix: status === "fail" ? getHowToFix("reference-completeness") : [],
    resources: [],
  };
}

function checkInlineCitations(extracted, referencesHeading) {
  const id = "in-text-citations";
  const expected = "Each source used in the paper should have an in-text citation.";

  const citationKeys = bodyCitations(extracted, referencesHeading);

  if (citationKeys.length > 0) {
    return {
      id, status: "pass", passed: true,
      expected, expectedText: expected,
      foundText: `APA Coach found ${citationKeys.length} in-text citation(s) in the document.`,
      applicable: citationKeys.length, checked: citationKeys.length, matched: citationKeys.length,
      failed: 0, unknown: 0, found: `${citationKeys.length} in-text citation(s) found`,
      applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  const substantiveCount = extracted.paragraphs.filter(
    (p) => p.role !== "blank" && p.role !== "titlePage" && (!referencesHeading || p.index < referencesHeading.index),
  ).length;

  if (substantiveCount <= 2) {
    return {
      id, status: "review", passed: false,
      expected, expectedText: expected,
      foundText: "APA Coach did not find enough content to check for in-text citations.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "Not enough content", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false,
    expected, expectedText: expected,
    foundText: "APA Coach did not find any in-text citations. If you used sources, add (Author, Year) citations throughout the body.",
    applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
    found: "No in-text citations found", applicableParagraphs: 0,
    details: [], howToFix: getHowToFix(id), resources: [INLINE_CITATIONS_APA_RESOURCE, INLINE_CITATIONS_OWL_RESOURCE],
  };
}

function checkReferenceDOIs(extracted, referencesHeading) {
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);

  if (entryParagraphs.length === 0) {
    return {
      id: "reference-doi-or-url",
      status: "review",
      passed: false,
      expected: "APA 7th edition requires a DOI or URL for most sources.",
      expectedText: "APA 7th edition requires a DOI or URL for most sources.",
      foundText: "APA Coach could not find any reference entries to check for DOIs.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references found",
      applicableParagraphs: 0,
      details: [], howToFix: [], resources: [],
    };
  }

  const groups = groupReferenceEntries(referenceParagraphs);
  const total = groups.length;

  const missingGroups = groups.filter((g) => !groupHasVisibleDOIOrURL(g));
  const hiddenLinkGroups = missingGroups.filter((g) => groupHasHiddenHyperlinkURL(g));
  const trulyMissingGroups = missingGroups.filter((g) => !groupHasHiddenHyperlinkURL(g));
  const status = missingGroups.length === 0 ? "pass" : "fail";

  const missingItems = [
    ...hiddenLinkGroups.map((g) => {
      const preview = g[0].text.length > 70 ? g[0].text.substring(0, 70) + "…" : g[0].text;
      return `${preview} — URL is hidden in a hyperlink; paste it as visible text`;
    }),
    ...trulyMissingGroups.map((g) => (g[0].text.length > 80 ? g[0].text.substring(0, 80) + "…" : g[0].text)),
  ];

  return {
    id: "reference-doi-or-url",
    status,
    passed: status === "pass",
    expected: "APA 7th edition requires a DOI or URL for most sources.",
    expectedText: "APA 7th edition requires a DOI or URL for most sources.",
    foundText:
      status === "pass"
        ? `All ${total} references include a DOI or URL.`
        : `${missingGroups.length} of ${total} reference${total === 1 ? "" : "s"} appear to be missing a visible DOI or URL.`,
    applicable: total,
    checked: total,
    matched: total - missingGroups.length,
    failed: missingGroups.length,
    unknown: 0,
    found: status === "pass" ? "All references have DOI/URL" : `${missingGroups.length} reference(s) missing DOI/URL`,
    applicableParagraphs: entryParagraphs.length,
    details: missingItems.map((item) => `Issue: "${item}"`),
    howToFix: status === "fail" ? getHowToFix("reference-doi-or-url") : [],
    resources: status === "fail" ? [APA_DOIS_URLS_RESOURCE] : [],
    missingItems: status === "fail" ? missingItems : [],
    missingItemsLabel: "References missing a visible DOI or URL:",
  };
}

// Paired asterisks or double asterisks around text that starts with a letter.
// The letter right after the opening marker keeps a lone * used as a bullet
// from matching.
const MARKDOWN_EMPHASIS_RE = /\*\*\p{L}[^*\n]*\*\*|\*\p{L}[^*\n]*\*/gu;

function checkUnconvertedMarkup(extracted) {
  const id = "unconverted-markup";
  const card = ruleText(id).card;
  const expected = card.expected;

  // Every non-blank line, Body text and Reference list alike. Lines rather than
  // merged Reference entries, so each Finding's offset maps onto the Pasted text.
  const applicableParagraphs = extracted.paragraphs.filter((p) => p.text.trim().length > 0);

  const failures = [];
  const details = [];
  const missingItems = [];
  const findings = [];

  for (const p of applicableParagraphs) {
    const matches = [...p.text.matchAll(MARKDOWN_EMPHASIS_RE)];
    if (matches.length === 0) continue;
    for (const match of matches) {
      findings.push(findingInParagraph(id, "emphasis", p, match.index, match[0].length));
    }
    const text = p.text;
    failures.push(p);
    const preview = text.trim().length > 70 ? text.trim().slice(0, 70) + "…" : text.trim();
    details.push(`„${preview}“`);
    missingItems.push(`„${preview}“`);
  }

  const foundText = failures.length > 0 ? card.foundFail(failures.length) : card.foundPass;

  return {
    ...finishCheck(id, expected, foundText, applicableParagraphs, failures, [], details,
      getHowToFix(id), []),
    findings,
    missingItems: missingItems.length > 0 ? missingItems : [],
    missingItemsLabel: missingItems.length > 0 ? card.itemsLabel : "",
  };
}

// Every visible URL in a Reference entry, without trailing sentence punctuation.
function findEntryUrls(entry) {
  return [...entry.text.matchAll(/https?:\/\/[^\s,)<>]+/giu)].map((match) => {
    const url = match[0].replace(/[.;:]+$/, "");
    return { url, index: match.index, length: url.length };
  });
}

// A Rule that flags single URLs of the Reference entries: those for which
// `isFlagged(url)` holds are Findings of `kind`.
function checkEntryUrls(id, kind, extracted, referencesHeading, isFlagged) {
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length === 0) return noReferenceEntriesResult(id);
  const findings = [];
  const flaggedEntries = [];
  for (const entry of entries) {
    const flagged = findEntryUrls(entry).filter(({ url }) => isFlagged(url));
    for (const { index, length } of flagged) findings.push(findingInEntry(id, kind, entry, index, length));
    if (flagged.length > 0) flaggedEntries.push(entry);
  }
  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// A URL that only names the website ("https://www.scribbr.com/") rather than
// the page that was cited.
function checkReferenceShortLinks(extracted, referencesHeading) {
  return checkEntryUrls("reference-short-link", "domain-only", extracted, referencesHeading, isDomainOnlyUrl);
}

function urlMatchesUnapproved(url) {
  try {
    const hostname = new URL(url.trim()).hostname.toLowerCase();
    return UNAPPROVED_DOMAINS.some((d) => hostname === d || hostname.endsWith("." + d));
  } catch {
    return false;
  }
}

// Websites that are not citable academic sources (upstream's list: essay
// mills, homework-help and Q&A sites, wikis).
function checkUnapprovedSources(extracted, referencesHeading) {
  return checkEntryUrls("unapproved-source", "unapproved-domain", extracted, referencesHeading, urlMatchesUnapproved);
}


// ─── Phase 2: Reference facet checks ────────────────────────────────────────

// APA separates authors with ", " (and ", & " before the last), so the boundary
// between two authors always looks like: <initial>., <LastName>... or
// <initial>. & <LastName>..., where the next surname may start with an umlaut
// ("Özdemir") or a particle ("von Goethe").
const AUTHOR_BOUNDARY_RE = new RegExp(`(?<=\\.)(?:,\\s*(?:&\\s*)?|\\s*&\\s*)(?=\\p{Lu}|${PARTICLE}\\s+\\p{Lu})`, "u");
// A word of 2+ letters in the initials ("Jürgen" rather than "J.").
const FULL_NAME_RE = new RegExp(`${WORD_START}\\p{L}{2,}(?!\\.)`, "u");
// A single capital initial without its period ("J" rather than "J.").
const MISSING_INITIAL_PERIOD_RE = new RegExp(`${WORD_START}\\p{Lu}(?!\\.)`, "u");

// The result of a Reference entry Rule when there are no entries to check.
function noReferenceEntriesResult(id, foundText) {
  const card = ruleText(id).card;
  return {
    id, status: "review", passed: false, expected: card.expected, expectedText: card.expected,
    foundText: foundText ?? card.foundNone,
    applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
    found: foundText ?? card.foundNone, applicableParagraphs: 0,
    details: [], howToFix: [], resources: [], missingItems: [], missingItemsLabel: "", findings: [],
  };
}

// Splits `text` at every match of the global regex `boundaryRe`, keeping each
// piece's offset in `text`.
function splitWithOffsets(text, boundaryRe) {
  const pieces = [];
  let start = 0;
  for (const match of text.matchAll(boundaryRe)) {
    pieces.push({ text: text.slice(start, match.index), index: start });
    start = match.index + match[0].length;
  }
  pieces.push({ text: text.slice(start), index: start });
  return pieces;
}

// Where one author ends and the next begins, including a wrong „und“/„and“
// before the last author (flagged separately), so each author is checked alone.
const AUTHOR_TOKEN_SPLIT_RE = new RegExp(
  `${AUTHOR_BOUNDARY_RE.source}|(?<=\\p{Lu}\\.),?\\s+(?:and|und)\\s+(?=\\p{Lu}|${PARTICLE}\\s+\\p{Lu})`,
  "gu",
);
// „and“ or „und“ between two authors, right after an initial: "Müller, A., und Schäfer".
const AUTHOR_AND_WORD_RE = new RegExp(`(?<=\\p{Lu}\\.,?\\s+)(?:and|und)(?=\\s+(?:\\p{Lu}|${PARTICLE}\\s+\\p{Lu}))`, "gu");
// „&“ right after an initial with no comma in between: "Müller, A. & Schäfer".
const AMPERSAND_WITHOUT_COMMA_RE = /(?<!\p{L})\p{Lu}\.\s*&/gu;
const ET_AL_RE = new RegExp(`${WORD_START}et\\.?\\s*al\\.?`, "gu");
const NAME_SUFFIX_RE = /(?<!\p{L})(?:Jr|Sr|II|III|IV)(?!\p{L})\.?/gu;
const MISSING_INITIAL_SPACE_RE = /\p{Lu}\.(?:\p{Lu}\.?)+/u;
// The editor mark after the editors of an edited book: „(Hrsg.)“, "(Ed.)", "(Eds.)".
const EDITOR_MARK_RE = /\((?:Hrsg|Eds?)\.\)/gu;

// The first problem in one author ("Müller, J." is right), as [kind, index,
// length] relative to the author token, or null.
function findAuthorTokenProblem(token) {
  const commaIdx = token.indexOf(",");
  if (commaIdx === -1) return null; // a group author or unparseable: nothing to check
  const lastName = token.slice(0, commaIdx).trim();
  const lastNameIdx = token.indexOf(lastName);
  const initialsIdx = commaIdx + 1;
  // The initials end at the next comma: "Schultheiß, J, Petermann, F." was not
  // split into two authors (no period after "J"), and "Petermann" is not an initial.
  const nextComma = token.indexOf(",", initialsIdx);
  const initialsRaw = token.slice(initialsIdx, nextComma === -1 ? undefined : nextComma);

  if (/\s/.test(lastName) && !STARTS_WITH_PARTICLE_RE.test(lastName)) {
    return ["first-name-first", lastNameIdx, lastName.length];
  }
  // All capitals ("SCHULTHEIß": ß has no capital in common use, so it is ignored).
  if (/^\p{Lu}{2}/u.test(lastName) && !/\p{Ll}/u.test(lastName.replace(/ß/g, ""))) {
    return ["all-caps-surname", lastNameIdx, lastName.length];
  }
  if (lastName.length > 0 && !/^\p{Lu}/u.test(lastName) && !STARTS_WITH_PARTICLE_RE.test(lastName)) {
    return ["lowercase-surname", lastNameIdx, lastName.length];
  }
  // Full first name instead of an initial ("Jürgen" rather than "J."); name
  // suffixes like "Jr." are allowed.
  const withoutSuffix = initialsRaw.replace(NAME_SUFFIX_RE, (m) => " ".repeat(m.length));
  const fullName = withoutSuffix.match(FULL_NAME_RE);
  if (fullName) return ["full-first-name", initialsIdx + fullName.index, fullName[0].length];
  const noPeriod = withoutSuffix.match(MISSING_INITIAL_PERIOD_RE);
  if (noPeriod) return ["missing-initial-period", initialsIdx + noPeriod.index, noPeriod[0].length];
  const noSpace = initialsRaw.match(MISSING_INITIAL_SPACE_RE);
  if (noSpace) return ["missing-initial-space", initialsIdx + noSpace.index, noSpace[0].length];
  return null;
}

function checkReferenceAuthors(extracted, referencesHeading) {
  const id = "reference-authors";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length === 0) return noReferenceEntriesResult(id);

  const unknowns = [];
  const findings = [];
  const flaggedEntries = [];

  for (const entry of entries) {
    const parsed = parseReferenceEntry(entry);
    if (!parsed.authorsRaw) { unknowns.push(entry); continue; }
    // „(Hrsg.)“ or "(Eds.)" after the editors is not part of a name; blanked
    // out (not removed) so offsets into the authors stay valid.
    const authors = parsed.authorsRaw.replace(EDITOR_MARK_RE, (m) => " ".repeat(m.length));
    // parseReferenceEntry trims the entry, so the authors start after its indent.
    const authorsStart = entry.text.length - entry.text.trimStart().length;
    const entryFindings = [];
    const flag = (kind, index, length) =>
      entryFindings.push(findingInEntry(id, kind, entry, authorsStart + index, length));

    for (const m of authors.matchAll(AUTHOR_AND_WORD_RE)) flag("and-instead-of-ampersand", m.index, m[0].length);
    for (const m of authors.matchAll(AMPERSAND_WITHOUT_COMMA_RE)) flag("missing-comma-before-ampersand", m.index, m[0].length);
    for (const m of authors.matchAll(ET_AL_RE)) flag("et-al", m.index, m[0].length);

    for (const token of splitWithOffsets(authors, AUTHOR_TOKEN_SPLIT_RE)) {
      const problem = findAuthorTokenProblem(token.text);
      if (problem) {
        const [kind, index, length] = problem;
        flag(kind, token.index + index, length);
      }
    }
    entryFindings.sort((a, b) => a.start - b.start);
    findings.push(...entryFindings);
    if (entryFindings.length > 0) flaggedEntries.push(entry);
  }

  return finishEntryRule(id, entries, flaggedEntries, findings, unknowns);
}


// The year in parentheses after the authors: "(2019)", "(1983a)",
// "(2020, 8. Oktober)", "(n. d.)", "(in Druck)".
const REFERENCE_YEAR_RE = REFERENCE_DATE_PAREN_RE;

function checkReferenceYear(extracted, referencesHeading) {
  const id = "reference-year-format";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length === 0) return noReferenceEntriesResult(id);

  const findings = [];
  const flaggedEntries = [];
  const unknowns = [];

  for (const entry of entries) {
    const year = entry.text.match(REFERENCE_YEAR_RE);
    if (!year) {
      // "Brockett, O. P. 1987. History …": flag the year with its period.
      const bareYear = entry.text.match(BARE_YEAR_FALLBACK_RE);
      if (!bareYear) { unknowns.push(entry); continue; }
      const periodIdx = entry.text.indexOf(".", bareYear.index + bareYear[1].length);
      findings.push(findingInEntry(id, "missing-parentheses", entry, bareYear.index, periodIdx + 1 - bareYear.index));
      flaggedEntries.push(entry);
      continue;
    }
    const afterYear = entry.text.slice(year.index + year[0].length);
    if (afterYear.trim().length > 0 && !/^\s*\./.test(afterYear)) {
      findings.push(findingInEntry(id, "missing-period", entry, year.index, year[0].length));
      flaggedEntries.push(entry);
    }
  }

  return finishEntryRule(id, entries, flaggedEntries, findings, unknowns);
}

// Sort key of a Reference entry's authors, following the Heidelberg (2020)
// guide: umlauts sort as their base letter (ä = a, ö = o, ü = u, ß = ss);
// all authors count, letter by letter with "nothing before something", so a
// single author comes before the same author with co-authors; a particle
// written as part of the surname ("von Goethe, J. W.") counts like any other
// letter of it ("Artikel und Präpositionen werden berücksichtigt, sofern sie
// zum Nachnamen gehören").
function authorSortKey(authorsRaw) {
  return stripDiacritics(authorsRaw.replace(/\((?:Hrsg|Eds?)\.\)/g, " "))
    .replace(/ß/g, "ss")
    .toLowerCase()
    .replace(new RegExp(`${WORD_START}(?:and|und)(?!\\p{L})`, "gu"), " ")
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
}

// Older works first; entries without a date („n. d.“) before dated ones,
// works „in Druck“ after them.
function yearSortKey(year) {
  if (year === "in Druck") return "9999";
  return !year || year === "n.d." ? "0000" : year;
}

// The first author's surname as it stands at the start of the entry: the text
// before the first comma, or the whole author part for a group author.
function firstAuthorSpan(entry, authorsRaw) {
  const start = entry.text.length - entry.text.trimStart().length;
  const commaIdx = authorsRaw.indexOf(",");
  const surname = (commaIdx > 0 ? authorsRaw.slice(0, commaIdx) : authorsRaw).replace(/\.$/, "").trim();
  return { index: start, length: surname.length, surname };
}

function checkReferencesAlphabeticalOrder(extracted, referencesHeading) {
  const id = "reference-list-alphabetical-order";
  const card = ruleText(id).card;
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length < 2) return noReferenceEntriesResult(id, entries.length === 0 ? card.foundNone : card.foundOne);

  const keyed = entries.map((entry) => {
    const parsed = parseReferenceEntry(entry);
    const authorsRaw = (parsed.authorsRaw || "").trim();
    return {
      entry,
      authorsKey: authorSortKey(authorsRaw),
      yearKey: yearSortKey(parsed.year),
      span: firstAuthorSpan(entry, authorsRaw),
    };
  });
  const checkable = keyed.filter((e) => e.authorsKey.length > 0);
  const unknowns = keyed.filter((e) => e.authorsKey.length === 0).map((e) => e.entry);
  const compare = (a, b) =>
    a.authorsKey < b.authorsKey ? -1 : a.authorsKey > b.authorsKey ? 1 : a.yearKey < b.yearKey ? -1 : a.yearKey > b.yearKey ? 1 : 0;

  const findings = [];
  const flaggedEntries = [];
  for (let i = 1; i < checkable.length; i++) {
    const prev = checkable[i - 1];
    const curr = checkable[i];
    if (compare(curr, prev) < 0) {
      findings.push(findingInEntry(id, "out-of-order", curr.entry, curr.span.index, curr.span.length, { before: prev.span.surname }));
      flaggedEntries.push(curr.entry);
    }
  }

  return finishEntryRule(id, entries, flaggedEntries, findings, unknowns);
}


function checkReferencePunctuation(extracted, referencesHeading) {
  const id = "reference-punctuation";
  const expected = "For journal articles, APA formats the volume, issue, and page range as follows — the issue number in parentheses is only included when present:";
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);

  if (entryParagraphs.length === 0) {
    return {
      id, status: "review", passed: false, expected, expectedText: expected,
      foundText: "No reference entries found.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  const failures = [];
  const unknowns = [];
  const details = [];

  for (const p of entryParagraphs) {
    const parsed = parseReferenceEntry(p);
    if (parsed.kindGuess === "unknown") { unknowns.push(p); continue; }

    if (parsed.kindGuess === "journal-article" && parsed.sourcePart) {
      // No p./pp. in journal page ranges
      if (/\bpp?\.\s*\d/i.test(parsed.sourcePart)) {
        failures.push(p);
        const src = parsed.sourcePart.length > 60 ? parsed.sourcePart.slice(0, 60) + "…" : parsed.sourcePart;
        details.push(`Journal page ranges should not use "p." or "pp.": "${src}"`);
        continue;
      }
      // No space between volume and issue: 15(3) not 15 (3)
      if (/\d\s+\(\s*\d/.test(parsed.sourcePart)) {
        failures.push(p);
        const src = parsed.sourcePart.length > 60 ? parsed.sourcePart.slice(0, 60) + "…" : parsed.sourcePart;
        details.push(`Write volume and issue with no space: "15(3)" not "15 (3)": "${src}"`);
      }
    }
  }

  const foundText =
    failures.length > 0
      ? `${failures.length} reference${failures.length === 1 ? "" : "s"} appear to have punctuation issues.`
      : unknowns.length > 0
        ? "APA Coach could not verify punctuation for some entries — please review manually."
        : "Reference punctuation appears correct.";

  const expectedItems = [
    "With volume, issue, and pages: Journal Title, *11*(1), 99–110.",
    "Without an issue number: Journal Title, *11*, 99–110.",
    "With an article number instead of pages: Journal Title, *11*(1), Article e0306639.",
    "Do not add \"p.\" or \"pp.\" before the page range.",
  ];

  return {
    ...finishCheck(id, expected, foundText, entryParagraphs, failures, unknowns, details,
      getHowToFix(id), [APA_REFERENCE_FORMAT_RESOURCE]),
    expectedItems,
  };
}

// Outdated ways of writing a DOI, each flagged with its https://doi.org/ form.
// Earlier patterns win where two overlap. The DOI itself ends at whitespace;
// trailing sentence punctuation is not part of it.
const OLD_DOI_FORMS = [
  { kind: "doi-prefix", re: /(?<!\p{L})doi:\s*10\.\d{4,}\/\S+/giu },
  { kind: "old-doi-url", re: /https?:\/\/dx\.doi\.org\/\S+|http:\/\/doi\.org\/\S+/giu },
  { kind: "bare-doi", re: /(?<![\p{L}\p{N}/:.])10\.\d{4,}\/\S+/gu },
];

function checkReferenceDOIFormat(extracted, referencesHeading) {
  const id = "reference-doi-format";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length === 0) return noReferenceEntriesResult(id);

  const findings = [];
  const flaggedEntries = [];
  for (const entry of entries) {
    const spans = [];
    for (const { kind, re } of OLD_DOI_FORMS) {
      for (const match of entry.text.matchAll(re)) {
        const length = match[0].replace(/[.,;)]+$/, "").length;
        const overlaps = spans.some((s) => match.index < s.index + s.length && s.index < match.index + length);
        if (!overlaps) spans.push({ kind, index: match.index, length });
      }
    }
    spans.sort((a, b) => a.index - b.index);
    for (const { kind, index, length } of spans) findings.push(findingInEntry(id, kind, entry, index, length));
    if (spans.length > 0) flaggedEntries.push(entry);
  }

  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// APA 6 and English-language wording before a URL or around an access date.
// „Zugriff am …“ and „Verfügbar unter“ belong to reference-access-phrase.
// „Abgerufen am …, von“ and "Retrieved Month Day, Year, from" stay allowed for
// pages that change (Graz 2021, APA 7).
const OUTDATED_PHRASES = [
  { kind: "abgerufen-von", re: /(?<!\p{L})Abgerufen\s+von(?!\p{L})/gu },
  { kind: "retrieved-from", re: /(?<!\p{L})Retrieved\s+from(?!\p{L})/giu },
  { kind: "available-at", re: /(?<!\p{L})Available\s+(?:at|from)(?!\p{L}):?/giu },
  { kind: "accessed", re: /(?<!\p{L})accessed(?!\p{L})/giu },
];

function checkReferenceForbiddenPhrases(extracted, referencesHeading) {
  const id = "reference-forbidden-phrases";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  if (entries.length === 0) return noReferenceEntriesResult(id);

  const findings = [];
  const flaggedEntries = [];
  for (const entry of entries) {
    const found = OUTDATED_PHRASES.flatMap(({ kind, re }) =>
      [...entry.text.matchAll(re)].map((match) => ({ kind, index: match.index, length: match[0].length })));
    found.sort((a, b) => a.index - b.index);
    for (const { kind, index, length } of found) findings.push(findingInEntry(id, kind, entry, index, length));
    if (found.length > 0) flaggedEntries.push(entry);
  }

  return finishEntryRule(id, entries, flaggedEntries, findings);
}


// ─── Phase 2.5: Citation facet checks ───────────────────────────────────────

// The in-text citation Rules read the Body text line by line, so every Finding
// they report maps onto the Pasted text.

// „persönliche Mitteilung" and its English form.
const PERSONAL_COMMUNICATION_RE = new RegExp(`${WORD_START}(?:persönliche\\s+Mitteilung|personal\\s+communication)`, "iu");
// „zitiert nach", „zit. nach" and the English "as cited in".
const SECONDARY_CITATION_RE = new RegExp(`${WORD_START}(?:zitiert\\s+nach|zit\\.\\s*nach|as\\s+cited\\s+in)`, "iu");
// What makes a parenthesis a citation: a year, „n. d." or „in Druck" (any form).
const CITATION_DATE_RE = new RegExp(`\\d{4}|${NO_DATE}|${WORD_START}i[nm]\\s+(?:Druck|press)`, "iu");

// The Body text lines: every non-blank paragraph before the Reference list.
function getBodyParagraphs(extracted, referencesHeading) {
  return extracted.paragraphs.filter(
    (p) => p.role !== "blank" && (!referencesHeading || p.index < referencesHeading.index),
  );
}

// The parentheses in one line that hold a citation. `index` is the position of
// the opening parenthesis in paragraph.text; `inner` is the text inside.
function parentheticalCitations(paragraph) {
  return [...paragraph.text.matchAll(/\(([^()]{2,300})\)/g)]
    .filter((m) => CITATION_DATE_RE.test(m[1]))
    .map((m) => ({ index: m.index, raw: m[0], inner: m[1] }));
}

// The Rule result of an in-text citation Rule: German card text from the string
// table (rules[id].card) and one Finding per mistake. `applicable` counts the
// citations the Rule looked at.
function citationRuleResult(id, findings, applicable, failStatus = "fail") {
  const { card } = ruleText(id);
  const status = findings.length > 0 ? failStatus : "pass";
  const foundText = findings.length > 0 ? card.foundFail(findings.length) : card.foundPass;
  return {
    id,
    status,
    passed: status === "pass",
    expected: card.expected,
    expectedText: card.expected,
    foundText,
    applicable,
    checked: applicable,
    matched: Math.max(0, applicable - findings.length),
    failed: status === "fail" ? findings.length : 0,
    unknown: status === "review" ? findings.length : 0,
    found: foundText,
    applicableParagraphs: 0,
    details: findings.map((finding) => `„${finding.text}“: ${finding.message}`),
    howToFix: status === "fail" ? getHowToFix(id) : [],
    resources: [],
    findings,
  };
}

// A German date: „3. März 2024", „15. Jänner 2023".
const GERMAN_DATE_RE = /\d{1,2}\.\s*(?:Januar|Jänner|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(\d{4})/u;
// Initials, then the surname: „J. A. Müller", „S. Weber".
const INITIALS_NAME_RE = new RegExp(`^(?:\\p{Lu}\\.\\s?(?:-\\p{Lu}\\.\\s?)?)+\\s*(${PARTICLE_SURNAME})$`, "u");
// The same name in running text right before the parenthesis.
const NAME_BEFORE_PAREN_RE = new RegExp(`((?:\\p{Lu}\\.\\s?)*\\s*${PARTICLE_SURNAME})\\s*$`, "u");

// Personal communications: „(J. A. Müller, persönliche Mitteilung, 3. März
// 2024)" with initials and a German date, and never in the Reference list (GÖ).
// The personal communications in the Body text, parenthetical „(J. A. Müller,
// persönliche Mitteilung, …)" or narrative „J. A. Müller (persönliche
// Mitteilung, …)": { paragraph, paren, phrase, withInitials, date, surname, year }.
function findPersonalCommunications(extracted, referencesHeading) {
  const communications = [];
  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const paren of p.text.matchAll(/\(([^()]{2,300})\)/g)) {
      const inner = paren[1];
      const phrase = inner.match(PERSONAL_COMMUNICATION_RE);
      if (!phrase) continue;
      const namePart = inner.slice(0, phrase.index).trim().replace(/,$/, "").trim();
      const name = namePart || (p.text.slice(0, paren.index).match(NAME_BEFORE_PAREN_RE)?.[1].trim() ?? "");
      const withInitials = name.match(INITIALS_NAME_RE);
      const date = inner.slice(phrase.index + phrase[0].length).match(GERMAN_DATE_RE);
      const surname = withInitials ? withInitials[1] : name.split(/\s+/).pop();
      const year = date ? date[1] : inner.match(/\d{4}/)?.[0];
      communications.push({ paragraph: p, paren, phrase, withInitials, date, surname, year });
    }
  }
  return communications;
}

// Whether a Reference entry is a personal communication: it says so, or it is
// by the person of a personal communication in the text, in the same year.
function isPersonalCommunicationEntry(text, communications) {
  if (PERSONAL_COMMUNICATION_RE.test(text)) return true;
  const key = extractReferenceKey(text);
  return Boolean(key) && communications.some((c) => c.surname && namesMatch(c.surname, key.lastName) && c.year === key.year);
}

function checkPersonalCommunications(extracted, referencesHeading) {
  const id = "personal-communication";
  const findings = [];
  const communications = findPersonalCommunications(extracted, referencesHeading);

  for (const { paragraph: p, paren, phrase, withInitials, date } of communications) {
    const parenFinding = (kind) => findingInParagraph(id, kind, p, paren.index, paren[0].length);
    if (/^personal/i.test(phrase[0])) {
      findings.push(findingInParagraph(id, "english-phrase", p, paren.index + 1 + phrase.index, phrase[0].length));
    }
    if (!withInitials) findings.push(parenFinding("initials"));
    if (!date) findings.push(parenFinding("date"));
  }

  // A personal communication in the Reference list.
  if (referencesHeading && communications.length > 0) {
    for (const p of getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading)) {
      if (!isPersonalCommunicationEntry(p.text, communications)) continue;
      const leading = p.text.match(/^\s*/)[0].length;
      findings.push(findingInParagraph(id, "in-reference-list", p, leading, p.text.trim().length));
    }
  }

  return citationRuleResult(id, findings, communications.length);
}

// „und" (or English "and") between two author names inside parentheses.
const AND_BETWEEN_AUTHORS_RE = new RegExp(`${SURNAME}\\s+(?:und|and)\\s+${PARTICLE_SURNAME}`, "u");
// „&" between author names in running text, right before the year in parentheses:
// "Schreiner & Tischler (2006)". The match is the names, without the year.
const AMPERSAND_IN_RUNNING_TEXT_RE = new RegExp(
  `${WORD_START}${SURNAME}(?:,\\s+${PARTICLE_SURNAME})*,?\\s+&\\s+${PARTICLE_SURNAME}(?=\\s+\\((?:\\d{4}|${NO_DATE}|in\\s+Druck))`,
  "gu",
);

// „&" inside parentheses, „und" in running text (HD, GZ; APA 7).
function checkCitationAmpersandUsage(extracted, referencesHeading) {
  const id = "citation-ampersand";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      if (PERSONAL_COMMUNICATION_RE.test(citation.inner)) continue;
      applicable += 1;
      if (AND_BETWEEN_AUTHORS_RE.test(citation.inner)) {
        findings.push(findingInParagraph(id, "und-in-parentheses", p, citation.index, citation.raw.length));
      }
    }
    for (const match of p.text.matchAll(AMPERSAND_IN_RUNNING_TEXT_RE)) {
      if (isInsideParentheses(p.text, match.index)) continue;
      applicable += 1;
      findings.push(findingInParagraph(id, "ampersand-in-running-text", p, match.index, match[0].length));
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// Whether position `index` of a line lies inside an open parenthesis.
function isInsideParentheses(text, index) {
  const before = text.slice(0, index);
  return before.lastIndexOf("(") > before.lastIndexOf(")");
}

// Words before the first author that are not part of the citation: „vgl.",
// „z. B.", „siehe (auch)", "e.g.", "see (also)".
const CITATION_PREFIX_RE = /^(?:(?:vgl\.|z\.\s?B\.|siehe(?:\s+auch)?|s\.\s?a\.|e\.\s?g\.,?|see(?:\s+also)?)\s+)+/iu;
// The year (or „n. d." / „in Druck") that ends the authors of a citation segment.
const SEGMENT_DATE_RE = new RegExp(`,?\\s*(?:\\d{4}|${NO_DATE}|i[nm]\\s+(?:Druck|press))`, "iu");
const ONE_AUTHOR_RE = new RegExp(`^${PARTICLE_SURNAME}$`, "u");
const AUTHOR_SEPARATOR_RE = new RegExp(`\\s*,\\s*(?:${AUTHOR_AND}\\s+)?|\\s+${AUTHOR_AND}\\s+`, "u");
// Three or more authors written out in running text, right before the year:
// "Funke, Baumann und Reuschenbach (2013)".
const ALL_AUTHORS_IN_RUNNING_TEXT_RE = new RegExp(
  `${WORD_START}${PARTICLE_SURNAME}(?:,\\s+${PARTICLE_SURNAME})+,?\\s+${AUTHOR_AND}\\s+${PARTICLE_SURNAME}(?=\\s+\\((?:\\d{4}|${NO_DATE}|in\\s+Druck))`,
  "gu",
);
const MALFORMED_ET_AL_RE = new RegExp(`${WORD_START}(?:et\\.\\s*al\\.?|etal\\.?|et\\s+al(?![\\p{L}.]))`, "gu");
const U_A_RE = new RegExp(`${WORD_START}u\\.\\s?a\\.`, "gu");
const FOLLOWED_BY_YEAR_RE = new RegExp(`^\\s*\\((?:\\d{4}|${NO_DATE}|in\\s+Druck)`, "u");

// The sources of one parenthetical citation, split at „;". Each is located in
// paragraph.text: `start`/`end` span the source without a leading „vgl." and
// without surrounding spaces; `authors` is its author part (before the year).
function citationSegments(citation) {
  const segments = [];
  let offset = citation.index + 1;
  for (const segment of citation.inner.split(";")) {
    const dateMatch = segment.match(SEGMENT_DATE_RE);
    const authorsPart = dateMatch ? segment.slice(0, dateMatch.index) : segment;
    const leading = authorsPart.match(/^\s*/)[0].length;
    const prefix = authorsPart.slice(leading).match(CITATION_PREFIX_RE)?.[0].length ?? 0;
    const authors = authorsPart.slice(leading + prefix).trimEnd();
    const start = offset + leading + prefix;
    const end = offset + segment.trimEnd().length;
    segments.push({ start, end, authors });
    offset += segment.length + 1;
  }
  return segments;
}

// Whether a span of a line is part of an in-text citation: inside a
// parenthetical citation, or right before a year in parentheses.
function isInCitation(paragraph, citations, index, length) {
  return (
    citations.some((c) => index > c.index && index < c.index + c.raw.length) ||
    FOLLOWED_BY_YEAR_RE.test(paragraph.text.slice(index + length))
  );
}

// et al. from three authors on (APA 7; GZ, HD), never „u. a.", and spelled
// "et al.".
function checkCitationEtAl(extracted, referencesHeading) {
  const id = "citation-et-al";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    const citations = parentheticalCitations(p).filter((c) => !PERSONAL_COMMUNICATION_RE.test(c.inner));

    for (const citation of citations) {
      for (const segment of citationSegments(citation)) {
        applicable += 1;
        const names = segment.authors.split(AUTHOR_SEPARATOR_RE);
        if (names.length >= 3 && names.every((name) => ONE_AUTHOR_RE.test(name))) {
          findings.push(findingInParagraph(id, "all-authors", p, segment.start, segment.authors.length));
        }
      }
    }
    for (const match of p.text.matchAll(ALL_AUTHORS_IN_RUNNING_TEXT_RE)) {
      if (isInsideParentheses(p.text, match.index)) continue;
      applicable += 1;
      findings.push(findingInParagraph(id, "all-authors", p, match.index, match[0].length));
    }
    for (const [re, kind] of [[U_A_RE, "u-a"], [MALFORMED_ET_AL_RE, "malformed"]]) {
      for (const match of p.text.matchAll(re)) {
        if (!isInCitation(p, citations, match.index, match[0].length)) continue;
        findings.push(findingInParagraph(id, kind, p, match.index, match[0].length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// A comma separates author and year: (Markos, 1999), never (Markos 1999); and
// no comma follows the last year: not (Markos, 1999,).
function checkCitationComma(extracted, referencesHeading) {
  const id = "citation-comma";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      const content = citation.inner.trim();
      if (PERSONAL_COMMUNICATION_RE.test(content) || SECONDARY_CITATION_RE.test(content)) continue;
      applicable += 1;
      // Author-like content starting with a capital letter, with a year right
      // after a name and a space.
      if (/^\p{Lu}/u.test(content) && /[^,\s]\s+(?:\d{4}[a-z]?|n\.\s?d\.)(?!\d)/u.test(content)) {
        findings.push(findingInParagraph(id, "missing-comma", p, citation.index, citation.raw.length));
      }
      if (/(?:\d{4}[a-z]?|n\.\s?d\.),\s*$/u.test(content)) {
        findings.push(findingInParagraph(id, "trailing-comma", p, citation.index, citation.raw.length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// Any spelling of "no date" inside parentheses: „n. d.", "n.d.", "N.D.", "n.d",
// „o. J.", "no date", „ohne Jahr". Initials such as „N. D. Huber" are excluded.
const NO_DATE_FORM_RE = /(?<![\p{L}.])(?:[nN]\.\s?[dD]\.?|o\.\s?J\.?|no\s+date|ohne\s+(?:Jahr|Datum))(?![\p{L}.])(?!\s*\p{Lu})/gu;

// No date is written „n. d." (ADR 0004).
function checkCitationNoDate(extracted, referencesHeading) {
  const id = "citation-no-date";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const paren of p.text.matchAll(/\(([^()]{1,300})\)/g)) {
      for (const match of paren[1].matchAll(NO_DATE_FORM_RE)) {
        applicable += 1;
        if (match[0] === "n. d.") continue;
        findings.push(findingInParagraph(id, "wrong-form", p, paren.index + 1 + match.index, match[0].length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// A page prefix other than „S." before a page number: "p.", "pp.", "pg.",
// "pgs.", „Seite(n)".
const WRONG_PAGE_PREFIX_RE = /(?<!\p{L})(?:pp?\.|pgs?\.|Seiten?)(?=\s*\d)/gu;

// Page references in citations use „S." (GZ, HD).
function checkCitationPageFormat(extracted, referencesHeading) {
  const id = "citation-page-format";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      applicable += 1;
      for (const match of citation.inner.matchAll(WRONG_PAGE_PREFIX_RE)) {
        findings.push(findingInParagraph(id, "page-prefix", p, citation.index + 1 + match.index, match[0].length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// "in press" in any spelling, at the start of a parenthesis or after a comma:
// „(Schäfer, in Druck)", „Özdemir (in Druck)".
const IN_PRESS_RE = /(?<=^\s*|,\s*)(?<![\p{L}])[iI][nm]\s+(?:Druck|druck|press|Press)(?!\p{L})/gu;

// Works not yet published are cited „in Druck" (ADR 0004; HD, BA).
function checkCitationInPress(extracted, referencesHeading) {
  const id = "citation-in-press";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const paren of p.text.matchAll(/\(([^()]{1,300})\)/g)) {
      for (const match of paren[1].matchAll(IN_PRESS_RE)) {
        applicable += 1;
        if (match[0] === "in Druck") continue;
        findings.push(findingInParagraph(id, "wrong-form", p, paren.index + 1 + match.index, match[0].length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// A year followed by a comma and a capitalised name: two sources separated by a
// comma instead of a semicolon. A page reference („2020, S. 12") is not a name.
const COMMA_BETWEEN_SOURCES_RE = /\d{4}[a-z]?,\s+(?!S\.\s*\d)\p{Lu}/u;

// Several sources in one parenthesis are separated by semicolons (APA 7; GZ).
function checkCitationMultipleSources(extracted, referencesHeading) {
  const id = "citation-multiple-sources";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      if (PERSONAL_COMMUNICATION_RE.test(citation.inner)) continue;
      applicable += 1;
      if (citation.inner.includes(";") || !COMMA_BETWEEN_SOURCES_RE.test(citation.inner)) continue;
      findings.push(findingInParagraph(id, "comma-separated", p, citation.index, citation.raw.length));
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// APA 8.12 (GZ): several sources in one parenthesis appear in alphabetical
// order, as in the Reference list, with umlauts sorted as their base letter
// (ä = a). Returns null (not a pass) when there is no citation with several
// sources: "nothing to check" and "checked and correct" are different results.
function checkCitationAlphabeticalOrder(extracted, referencesHeading) {
  const id = "citation-alphabetical-order";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      if (PERSONAL_COMMUNICATION_RE.test(citation.inner) || SECONDARY_CITATION_RE.test(citation.inner)) continue;
      const segments = citation.inner.split(";").map((s) => s.trim());
      if (segments.length < 2) continue;
      // A leading „vgl." belongs to the whole citation, not to its first source.
      const prefix = segments[0].match(CITATION_PREFIX_RE)?.[0] ?? "";
      segments[0] = segments[0].slice(prefix.length);
      const parsed = segments.map(parseCitationSegment);
      if (parsed.some((s) => !s)) continue; // can't parse every source: skip rather than guess

      applicable += 1;
      const sorted = parsed
        .map((s, i) => ({ ...s, i, sortKey: normalizeName(s.lastName), yearNum: parseInt(s.year, 10) || 0 }))
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey, "de") || a.yearNum - b.yearNum);
      if (sorted.every((s, idx) => s.i === idx)) continue;

      const corrected = `(${prefix}${sorted.map((s) => s.source).join("; ")})`;
      findings.push(findingInParagraph(id, "order", p, citation.index, citation.raw.length, corrected));
    }
  }

  if (applicable === 0) return null;
  return citationRuleResult(id, findings, applicable);
}

// Works by the same authors in the same year carry a letter suffix (2020a,
// 2020b; HD, GZ), and each suffix needs a Reference entry with the same one.
function checkCitationYearSuffixes(extracted, referencesHeading) {
  const id = "citation-year-suffix";
  const referenceKeys = referencesHeading
    ? getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading)
      .filter(looksLikeReferenceEntryStart)
      .map((p) => extractReferenceKey(p.text))
      .filter(Boolean)
    : [];
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const citation of parentheticalCitations(p)) {
      if (PERSONAL_COMMUNICATION_RE.test(citation.inner)) continue;
      for (const segment of citationSegments(citation)) {
        const sourceText = p.text.slice(segment.start, segment.end);
        const years = [...sourceText.matchAll(/(?<!\d)\d{4}[a-z](?!\p{L})/gu)].map((m) => m[0]);
        if (years.length === 0) continue;
        applicable += 1;
        const parsed = parseCitationSegment(sourceText);
        if (!parsed || referenceKeys.length === 0) continue;
        const listed = (year) => referenceKeys.some((key) => key.year === year && namesMatch(key.lastName, parsed.lastName));
        if (years.every(listed)) continue;
        findings.push(findingInParagraph(id, "no-matching-reference", p, segment.start, sourceText.length));
      }
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// Secondary citations are introduced with „zitiert nach" (GZ, GÖ) or „zit.
// nach" (HD); the English "as cited in" is flagged.
function checkSecondaryCitations(extracted, referencesHeading) {
  const id = "secondary-citations";
  const findings = [];
  let applicable = 0;

  for (const p of getBodyParagraphs(extracted, referencesHeading)) {
    for (const match of p.text.matchAll(new RegExp(SECONDARY_CITATION_RE.source, "giu"))) {
      applicable += 1;
      if (!/^as\s/i.test(match[0])) continue;
      findings.push(findingInParagraph(id, "english-phrase", p, match.index, match[0].length));
    }
  }

  return citationRuleResult(id, findings, applicable);
}

// ─── Matching citations to the Reference list (#13) ─────────────────────────

// The Reference entries with their match key: the first author's surname (or
// a group author, or the title standing in for a missing author) and the date.
function keyedReferenceEntries(extracted, referencesHeading) {
  return getReferenceEntryLines(extracted, referencesHeading)
    .map((entry) => ({ entry, key: extractReferenceKey(entry.text) }))
    .filter((keyed) => keyed.key);
}

// A matching Rule that has nothing to compare: status "review".
function matchingReviewResult(id, foundText) {
  const { card } = ruleText(id);
  return {
    id, status: "review", passed: false,
    expected: card.expected, expectedText: card.expected,
    foundText, found: foundText,
    applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
    applicableParagraphs: 0, details: [], howToFix: [], resources: [], findings: [],
  };
}

// Every Reference entry is cited at least once in the Body text. Personal
// communications are left to the personal-communication Rule.
function checkUncitedReferences(extracted, referencesHeading) {
  const id = "uncited-references";
  const keyed = keyedReferenceEntries(extracted, referencesHeading);
  if (keyed.length === 0) return matchingReviewResult(id, ruleText(id).card.foundUnknown);

  const body = getBodyParagraphs(extracted, referencesHeading);
  const citations = bodyCitations(extracted, referencesHeading);
  const bodyText = body.map((p) => p.text).join(" ");
  const communications = findPersonalCommunications(extracted, referencesHeading);
  const findings = [];
  let applicable = 0;

  for (const { entry, key } of keyed) {
    if (isPersonalCommunicationEntry(entry.text, communications)) continue;
    applicable += 1;
    if (citations.some((citation) => citationMatchesKey(citation, key)) || isMentionedInText(key, bodyText)) continue;
    // Flag the authors and the date: „Krause, E. (2018)".
    const leading = entry.text.length - entry.text.trimStart().length;
    const date = entry.text.match(REFERENCE_DATE_PAREN_RE);
    const end = date ? date.index + date[0].length : leading + key.lastName.length;
    findings.push(findingInEntry(id, "not-cited", entry, leading, end - leading));
  }

  return citationRuleResult(id, findings, applicable);
}

// Every in-text citation has a Reference entry with the same first author (or
// title) and year. One Finding per citation without one.
function checkUnmatchedCitations(extracted, referencesHeading) {
  const id = "unmatched-citations";
  const { card } = ruleText(id);
  const citations = bodyCitations(extracted, referencesHeading);
  const keys = keyedReferenceEntries(extracted, referencesHeading).map(({ key }) => key);
  if (citations.length === 0) return matchingReviewResult(id, card.foundNone);
  if (keys.length === 0) return matchingReviewResult(id, card.foundUnknown);

  const findings = [];
  for (const citation of citations) {
    if (keys.some((key) => citationMatchesKey(citation, key))) continue;
    const sameAuthor = keys.find((key) => citation.names.some((name) => namesMatch(name, key.lastName)));
    findings.push(sameAuthor
      ? findingInParagraph(id, "year-mismatch", citation.paragraph, citation.index, citation.length, { name: sameAuthor.lastName, year: sameAuthor.year })
      : findingInParagraph(id, "no-reference", citation.paragraph, citation.index, citation.length));
  }

  return citationRuleResult(id, findings, citations.length);
}

// Group authors look like titles in the author position; these words give
// them away („Bundesministerium", "Association", „Institut", …).
const GROUP_AUTHOR_RE = /ministeri|bundes|institut|associat|organi[sz]a|gesellschaft|verband|office|department|agency|societ|universit|zentrum|cent(?:er|re)\b|kommission|commission|council|behörde|stiftung|foundation|bureau|statisti|akademie|academy/iu;

// Whether a Reference entry is a work with no author that is part of a larger
// work: a journal article, a book chapter or a web page, with its title in
// the author position. Only then does the title in a citation take quotation
// marks; a book or report title would be in italics, which plain text cannot
// show (ADR 0005), so those are never checked.
function isUntitledPartOfLargerWork(text) {
  const date = text.match(REFERENCE_DATE_PAREN_RE);
  if (!date) return false;
  // Initials are tested before the final period is dropped: "Huber, K." ends in one.
  const authorPart = text.slice(0, date.index).trim();
  if (/,\s*\p{Lu}\./u.test(authorPart) || /\((?:Hrsg|Eds?)\.\)/u.test(authorPart)) return false; // personal authors
  const before = authorPart.replace(/\.$/, "");
  if (before.split(/\s+/).length < 2 || GROUP_AUTHOR_RE.test(before)) return false; // group author
  const after = text.slice(date.index + date[0].length).replace(/^[.\s]+/, "");
  if (/^In\s/u.test(after)) return true; // chapter: „In A. Weber (Hrsg.), …"
  const url = after.match(/https?:\/\/\S+|\bdoi:\s*\S+/iu);
  const textPart = (url ? after.slice(0, url.index) : after).trim().replace(/\.$/, "");
  const firstSentence = textPart.split(/\.\s/u)[0];
  // Journal right after the date, no title in between: „Psychologie Heute, 48(3), 12–15."
  if (/\d+\s*\(\s*[\d–-]+\s*\)|,\s*\d+\s*,\s*[\de]/u.test(firstSentence)) return true;
  // Web page: only the site name before the URL.
  return Boolean(url) && !/doi/iu.test(url[0]) && !/\.\s/u.test(textPart);
}

// The title of a work with no author stands in quotation marks in a
// parenthetical citation when the work is part of a larger one (APA 7, 8.14):
// („Schlafmangel bei Studierenden“, 2021). German „…“ or English "…" both pass.
function checkCitationTitleFormat(extracted, referencesHeading) {
  const id = "citation-title-format";
  const keyed = keyedReferenceEntries(extracted, referencesHeading)
    .filter(({ entry }) => isUntitledPartOfLargerWork(entry.text));
  if (keyed.length === 0) return null;

  const findings = [];
  let applicable = 0;
  for (const citation of bodyCitations(extracted, referencesHeading)) {
    if (!citation.parenthetical) continue;
    const match = keyed.find(({ key }) => citationMatchesKey(citation, key));
    if (!match) continue;
    applicable += 1;
    if (citation.quoted) continue;
    const language = detectEntryLanguage(match.entry.text);
    findings.push(findingInParagraph(id, "missing-quotes", citation.paragraph, citation.authorsIndex, citation.authors.length, { language }));
  }

  if (applicable === 0) return null;
  return citationRuleResult(id, findings, applicable);
}

// ─── Reference entry language and APA 6 leftovers (German, ADR 0004) ────────

// The Reference entries as line groups, with their text joined by "\n" so an
// offset into the joined text maps back onto one line of the Pasted text.
function getReferenceEntryLines(extracted, referencesHeading) {
  const groups = groupReferenceEntries(getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading));
  return groups.map((lines) => ({ lines, text: lines.map((p) => p.text).join("\n") }));
}

// A Finding at `index`/`length` in an entry's joined text. A span that runs
// over a line break is cut at the end of its first line. `data` is passed on to
// the string table functions (see findingInParagraph).
function findingInEntry(id, kind, entry, index, length, data) {
  let offset = 0;
  for (const line of entry.lines) {
    if (index <= offset + line.text.length) {
      const inLine = index - offset;
      return findingInParagraph(id, kind, line, inLine, Math.min(length, line.text.length - inLine), data);
    }
    offset += line.text.length + 1;
  }
  throw new Error(`Offset ${index} is outside the Reference entry`);
}

// Result of a Reference entry Rule that reads its card text from de.js.
// uncheckedEntries: entries the Rule could not read (status "review" unless
// another entry fails; card.foundUnknown says so).
function finishEntryRule(id, entries, flaggedEntries, findings, uncheckedEntries = []) {
  const card = ruleText(id).card;
  const firstLines = entries.map((entry) => entry.lines[0]);
  const failures = flaggedEntries.map((entry) => entry.lines[0]);
  const unknowns = uncheckedEntries.map((entry) => entry.lines[0]);
  const details = flaggedEntries.map((entry) => `„${entry.text.length > 80 ? entry.text.slice(0, 80) + "…" : entry.text}“`);
  const foundText = failures.length > 0
    ? card.foundFail(failures.length)
    : unknowns.length > 0 ? card.foundUnknown : card.foundPass;
  return {
    ...finishCheck(id, card.expected, foundText, firstLines, failures, unknowns, details, getHowToFix(id), []),
    findings,
  };
}

// Abbreviations of the German and the English convention. The flagged span is
// the abbreviation as it would be replaced: „Hrsg.", „2. Aufl.", „S. 3–25".
const ABBREVIATION_PATTERNS = [
  { convention: "de", re: /(?<=\()Hrsg\.(?=\))/gu },
  { convention: "de", re: /\d+\.\s*Aufl\./gu },
  { convention: "de", re: /(?<!\p{L})S\.\s*\d+(?:\s*[–-]\s*\d+)?/gu },
  { convention: "en", re: /(?<=\()Eds?\.(?=\))/gu },
  { convention: "en", re: /\d+(?:st|nd|rd|th)\s+ed\./gu },
  { convention: "en", re: /(?<!\p{L})pp?\.\s*\d+(?:\s*[–-]\s*\d+)?/gu },
];

function findAbbreviations(entry) {
  const found = [];
  for (const { convention, re } of ABBREVIATION_PATTERNS) {
    for (const match of entry.text.matchAll(re)) {
      found.push({ convention, index: match.index, length: match[0].length });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

// Each Reference entry may use the abbreviations of its own language, or the
// whole list may use the German ones (Graz). A Finding marks
//   - "mixed": English entries that split between the two conventions; the
//     less used convention is flagged (on a tie, the German abbreviations,
//     since language-matched is the default);
//   - "english-in-german-entry": English abbreviations in a German entry,
//     which neither convention allows.
// Entries whose language cannot be told are left alone.
function checkReferenceAbbreviationConvention(extracted, referencesHeading) {
  const id = "reference-abbreviation-convention";
  const entries = getReferenceEntryLines(extracted, referencesHeading).map((entry) => ({
    ...entry,
    language: detectEntryLanguage(entry.text),
    abbreviations: findAbbreviations(entry),
  }));

  const englishUses = entries
    .filter((entry) => entry.language === "en")
    .flatMap((entry) => entry.abbreviations.map((abbreviation) => ({ entry, ...abbreviation })));
  const germanCount = englishUses.filter((use) => use.convention === "de").length;
  const englishCount = englishUses.length - germanCount;
  const flaggedConvention = germanCount === 0 || englishCount === 0 ? null : germanCount <= englishCount ? "de" : "en";

  const flagged = [
    ...englishUses.filter((use) => use.convention === flaggedConvention).map((use) => ({ ...use, kind: "mixed" })),
    ...entries
      .filter((entry) => entry.language === "de")
      .flatMap((entry) => entry.abbreviations.filter((a) => a.convention === "en").map((a) => ({ entry, ...a, kind: "english-in-german-entry" }))),
  ];

  const findings = flagged.map((use) => findingInEntry(id, use.kind, use.entry, use.index, use.length));
  const flaggedEntries = entries.filter((entry) => flagged.some((use) => use.entry === entry));
  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// The „(Jahr).“ after the authors: "(2011).", "(2020, 8. Oktober).", "(n. d.)."
const ENTRY_YEAR_RE = /\((?:\d{4}[a-z]?(?:,[^)]*)?|n\.\s?d\.|in Druck|in press)\)\.?/u;

// APA 6 publisher location at the end of an entry, before an optional DOI or
// URL: "Göttingen: Hogrefe.", "Washington, DC: American Psychological
// Association.", "Frankfurt am Main: Suhrkamp.", "Weinheim/Basel: Beltz.".
const CITY = "\\p{Lu}[\\p{L}-]+(?:\\s+(?:am\\s+|an\\s+der\\s+|im\\s+)?\\p{Lu}[\\p{L}-]+){0,2}";
const PUBLISHER_LOCATION_RE = new RegExp(
  `(?<=\\.\\s+)${CITY}(?:\\s*[/;]\\s*${CITY})*(?:,\\s*\\p{Lu}{2})?:\\s+\\p{Lu}[^:]*?(?=\\.?\\s*(?:https?:\\/\\/\\S+\\s*)?$)`,
  "u",
);

// APA 7 drops the publisher location („Göttingen: Hogrefe“ → „Hogrefe“). The
// segment right after the year is the title, whose subtitle colon
// („Standards der Personaldiagnostik: …“) is never taken for a location.
function checkReferencePublisherLocation(extracted, referencesHeading) {
  const id = "reference-publisher-location";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  const findings = [];
  const flaggedEntries = [];

  for (const entry of entries) {
    const year = ENTRY_YEAR_RE.exec(entry.text);
    if (!year) continue;
    const afterYear = year.index + year[0].length;
    const match = PUBLISHER_LOCATION_RE.exec(entry.text.slice(afterYear));
    if (!match) continue;
    const titleBefore = entry.text.slice(afterYear, afterYear + match.index);
    if (!/\S/u.test(titleBefore)) continue;
    findings.push(findingInEntry(id, "location", entry, afterYear + match.index, match[0].length));
    flaggedEntries.push(entry);
  }

  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// APA 6 (DGPs 2019) wording for online sources: „Zugriff am 12.05.2022.“ or
// „[Zugriff am 3. März 2022]“, and „Verfügbar unter“ before the URL.
const ACCESS_PHRASES = [
  { kind: "access-date", re: /\[\s*Zugriff\s+am\s+[^\]\n]*\]|Zugriff\s+am\s+[\p{L}\d.\s]*?\d{4}\.?/gu },
  { kind: "available-under", re: /(?:[Oo]nline\s+)?[Vv]erfügbar\s+unter:?/gu },
];

// APA 7 puts the URL at the end without a prefix; „Abgerufen am …, von“ stays
// allowed for pages that change (ADR 0004, Heidelberg 2020).
function checkReferenceAccessPhrase(extracted, referencesHeading) {
  const id = "reference-access-phrase";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  const found = [];

  for (const entry of entries) {
    for (const { kind, re } of ACCESS_PHRASES) {
      for (const match of entry.text.matchAll(re)) found.push({ entry, kind, index: match.index, length: match[0].length });
    }
  }
  found.sort((a, b) => a.entry.lines[0].start - b.entry.lines[0].start || a.index - b.index);

  const findings = found.map((f) => findingInEntry(id, f.kind, f.entry, f.index, f.length));
  const flaggedEntries = entries.filter((entry) => found.some((f) => f.entry === entry));
  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// English titles in a Reference entry use sentence case (APA 7). German
// titles keep their capitalised nouns and are not checked (ADR 0004), nor are
// entries whose language cannot be told. Only the title right after the year
// is checked, so the journal name keeps its own capitalization. Webpage
// titles vary too much to check reliably.
function checkReferenceTitleCapitalization(extracted, referencesHeading) {
  const id = "reference-title-capitalization";
  const entries = getReferenceEntryLines(extracted, referencesHeading);
  const findings = [];
  const flaggedEntries = [];

  for (const entry of entries) {
    if (detectEntryLanguage(entry.text) !== "en") continue;
    const parsed = parseReferenceEntry({ text: entry.text });
    if (!parsed.title || parsed.kindGuess === "webpage") continue;

    // An edition or volume note after the title is not part of it: "(4th ed.)".
    const title = parsed.title.replace(/\s*\(.*$/su, "");
    const year = ENTRY_YEAR_RE.exec(entry.text);
    const index = entry.text.indexOf(title, year ? year.index + year[0].length : 0);
    if (!title || index === -1) continue;

    const kind = hasTitleCase(title) ? "title-case" : hasLowercaseSubtitle(title) ? "subtitle-lowercase" : null;
    if (!kind) continue;
    findings.push(findingInEntry(id, kind, entry, index, title.length));
    flaggedEntries.push(entry);
  }

  return finishEntryRule(id, entries, flaggedEntries, findings);
}

// ─── „Links prüfen“: DOI and URL lookups (ticket #14, ADR 0002) ──────────────
//
// The lookup itself runs in Rust (src-tauri/src/link_lookup.rs) and only when
// the student clicks „Links prüfen“. Here: which DOI or URL of each Reference
// entry is looked up, and how the Rust verdicts become Findings.

// A DOI, with an optional https://doi.org/ or doi: prefix in the flagged span.
const LINK_DOI_RE = /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,}\/[^\s,)<>"]+)/iu;
const LINK_URL_RE = /https?:\/\/[^\s,)<>"]+/giu;

// The one link of a Reference entry that gets looked up: its DOI if it has one,
// else its first URL. { kind, value, index, length } in the entry's joined text.
function findEntryLink(entry) {
  const doi = entry.text.match(LINK_DOI_RE);
  if (doi) {
    const span = doi[0].replace(/[.,;:]+$/u, "");
    const value = doi[1].replace(/[.,;:]+$/u, "");
    return { kind: "doi", value, index: doi.index, length: span.length };
  }
  for (const match of entry.text.matchAll(LINK_URL_RE)) {
    const url = match[0].replace(/[.,;]+$/u, "");
    if (/doi\.org/iu.test(url)) continue;
    return { kind: "url", value: url, index: match.index, length: url.length };
  }
  return null;
}

function linkKey(kind, value) {
  return `${kind}:${kind === "doi" ? value.toLowerCase() : value}`;
}

// The DOIs and URLs to send to the lookup, once each, in list order.
function referenceLinkTargets(extracted, referencesHeading) {
  if (!referencesHeading) return [];
  const seen = new Set();
  const targets = [];
  for (const entry of getReferenceEntryLines(extracted, referencesHeading)) {
    const link = findEntryLink(entry);
    if (!link || seen.has(linkKey(link.kind, link.value))) continue;
    seen.add(linkKey(link.kind, link.value));
    targets.push({ kind: link.kind, value: link.value });
  }
  return targets;
}

const LINK_STOPWORDS = new Set([
  "the", "a", "an", "of", "in", "on", "for", "and", "or", "to", "with",
  "der", "die", "das", "des", "dem", "den", "ein", "eine", "einer", "eines", "und", "oder", "im", "zu", "zur", "zum", "von", "vom", "mit", "für", "bei", "auf",
]);

function linkWords(text) {
  return stripDiacritics(text.toLocaleLowerCase("de"))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter((word) => word.length > 1 && !LINK_STOPWORDS.has(word));
}

// Share of the Crossref title's words that appear in the Reference entry.
function titleCoverage(crossrefTitle, entryText) {
  const titleWords = new Set(linkWords(crossrefTitle));
  if (titleWords.size === 0) return 1;
  const entryWords = new Set(linkWords(entryText));
  let hits = 0;
  for (const word of titleWords) if (entryWords.has(word)) hits++;
  return hits / titleWords.size;
}

// "Müller", "Mueller" and "Muller" are the same name.
function comparableName(name) {
  return stripDiacritics(name.toLocaleLowerCase("de"))
    .replace(/[^\p{L}]/gu, "")
    .replace(/ae/gu, "a").replace(/oe/gu, "o").replace(/ue/gu, "u");
}

// Which of title, author and year differ between Crossref and the entry.
function crossrefMismatches(work, entryText) {
  const mismatches = [];
  if (work.title && titleCoverage(work.title, entryText) < 0.75) mismatches.push("title");
  const entryAuthor = comparableName(entryText.split(/[,(]/u)[0] ?? "");
  const crossrefAuthor = comparableName(work.authorFamily ?? "");
  if (entryAuthor && crossrefAuthor && !entryAuthor.includes(crossrefAuthor) && !crossrefAuthor.includes(entryAuthor)) {
    mismatches.push("author");
  }
  const entryYear = entryText.match(/\((\d{4})[a-z]?[),]/u)?.[1];
  if (entryYear && work.year && entryYear !== work.year) mismatches.push("year");
  return mismatches;
}

// lookup: what the Rust command returned, { online, results: [{ kind, value,
// verdict: "ok" | "dead" | "unverifiable", crossref: { title, authorFamily, year } | null }] }.
// Dead DOIs and URLs are fail Findings; a Crossref record that doesn't match
// the entry is a review Finding; a link that couldn't be verified is listed on
// the card but is not a Finding.
function checkReferenceLinks(extracted, referencesHeading, lookup) {
  const id = "reference-link-verification";
  const card = ruleText(id).card;
  const entries = referencesHeading ? getReferenceEntryLines(extracted, referencesHeading) : [];
  const verdicts = new Map((lookup?.results ?? []).map((result) => [linkKey(result.kind, result.value), result]));
  const online = lookup?.online !== false;

  const findings = [];
  const unverifiable = [];
  let checkedCount = 0;
  let okCount = 0;
  for (const entry of entries) {
    const link = findEntryLink(entry);
    if (!link) continue;
    checkedCount++;
    const result = verdicts.get(linkKey(link.kind, link.value));
    const verdict = online ? result?.verdict ?? "unverifiable" : "unverifiable";
    if (verdict === "dead") {
      findings.push(findingInEntry(id, link.kind === "doi" ? "doi-not-found" : "url-dead", entry, link.index, link.length));
    } else if (verdict === "unverifiable") {
      unverifiable.push(link.value);
    } else {
      okCount++;
      const mismatches = result.crossref ? crossrefMismatches(result.crossref, entry.text) : [];
      if (mismatches.length > 0) {
        findings.push(findingInEntry(id, "doi-mismatch", entry, link.index, link.length, { crossref: result.crossref, mismatches }));
      }
    }
  }

  let status;
  let foundText;
  if (!online) {
    status = "skipped";
    foundText = card.foundOffline;
  } else if (checkedCount === 0) {
    status = "skipped";
    foundText = card.foundNothing;
  } else if (okCount === 0 && findings.length === 0) {
    status = "skipped";
    foundText = card.foundUnverifiable(unverifiable.length);
  } else {
    status = findings.some((f) => f.kind !== "doi-mismatch") ? "fail" : findings.length > 0 ? "review" : "pass";
    foundText = [card.foundChecked(checkedCount, findings.length), unverifiable.length > 0 ? card.foundUnverifiable(unverifiable.length) : null]
      .filter(Boolean).join(" ");
  }

  const missingItems = unverifiable.map((value) => card.unverifiableItem(value));
  return {
    id,
    status,
    passed: status === "pass",
    expected: card.expected,
    expectedText: card.expected,
    foundText,
    applicable: checkedCount,
    checked: checkedCount - unverifiable.length,
    matched: okCount,
    failed: findings.length,
    unknown: unverifiable.length,
    found: foundText,
    applicableParagraphs: checkedCount,
    details: missingItems,
    howToFix: findings.length > 0 || missingItems.length > 0 ? getHowToFix(id) : [],
    resources: [],
    missingItems,
    missingItemsLabel: card.itemsLabel,
    findings,
  };
}

// ─── Heading checks (numbered section headings) ──────────────────────────────

// Minor words that may stay lowercase in Title Case (except as the first word).
// True when every major word in the heading text starts with a capital letter.
// Numbered content headings (excludes the References heading and any heading after it).
// listMode ("body" | "referenceList") applies only when the Pasted text has no
// Reference list heading. When it does apply, the student has said what the
// Pasted text is, so the References page Rule (and, for a bare Reference list,
// the In-text citations Rule) would only be noise and is left out.
function resolveReferenceList(paragraphs, listMode) {
  const hasReferenceListHeading = findReferenceListHeading(paragraphs) !== null;
  const listModeApplies = !hasReferenceListHeading && (listMode === "body" || listMode === "referenceList");
  const referencesHeading = findReferencesHeadingNearEnd(paragraphs, listModeApplies ? listMode : undefined);
  return { hasReferenceListHeading, listModeApplies, referencesHeading };
}

function checkApaFormatting(extracted, { listMode } = {}) {
  const { hasReferenceListHeading, listModeApplies, referencesHeading } = resolveReferenceList(extracted.paragraphs, listMode);

  const hasCitations = bodyCitations(extracted, referencesHeading).length > 0;

  const checks = [
    listModeApplies ? null : checkReferencesPage(extracted, referencesHeading),
    listMode === "referenceList" && listModeApplies ? null : checkInlineCitations(extracted, referencesHeading),
    checkPersonalCommunications(extracted, referencesHeading),
    checkSecondaryCitations(extracted, referencesHeading),
    checkCitationAmpersandUsage(extracted, referencesHeading),
    checkCitationEtAl(extracted, referencesHeading),
    checkCitationComma(extracted, referencesHeading),
    checkCitationNoDate(extracted, referencesHeading),
    checkCitationPageFormat(extracted, referencesHeading),
    checkCitationInPress(extracted, referencesHeading),
    checkCitationMultipleSources(extracted, referencesHeading),
    checkCitationAlphabeticalOrder(extracted, referencesHeading),
    checkCitationYearSuffixes(extracted, referencesHeading),
    ...(referencesHeading ? [
      checkReferenceCompleteness(extracted, referencesHeading),
      ...(hasCitations ? [
        checkUncitedReferences(extracted, referencesHeading),
        checkUnmatchedCitations(extracted, referencesHeading),
        checkCitationTitleFormat(extracted, referencesHeading),
      ] : []),
      checkReferenceDOIs(extracted, referencesHeading),
      checkReferenceDOIFormat(extracted, referencesHeading),
      checkReferenceForbiddenPhrases(extracted, referencesHeading),
      checkReferenceShortLinks(extracted, referencesHeading),
      checkUnapprovedSources(extracted, referencesHeading),
      checkReferencesAlphabeticalOrder(extracted, referencesHeading),
      checkReferenceAuthors(extracted, referencesHeading),
      checkReferenceYear(extracted, referencesHeading),
      checkReferenceTitleCapitalization(extracted, referencesHeading),
      checkReferencePunctuation(extracted, referencesHeading),
      checkReferenceAbbreviationConvention(extracted, referencesHeading),
      checkReferencePublisherLocation(extracted, referencesHeading),
      checkReferenceAccessPhrase(extracted, referencesHeading),
    ] : []),
    checkUnconvertedMarkup(extracted),
  ].filter(Boolean); // some checks (e.g. Citation alphabetical order) return null when not applicable

  const referenceGroups = referencesHeading
    ? groupReferenceEntries(getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading))
    : [];

  return { checks, referenceGroups, hasReferenceListHeading };
}

module.exports = {
  checkApaFormatting,
  findReferenceListHeading,
  resolveReferenceList,
  referenceLinkTargets,
  checkReferenceLinks,
  checkReferencesPage,
  checkReferenceCompleteness,
  checkInlineCitations,
  checkUncitedReferences,
  checkUnmatchedCitations,
  checkCitationTitleFormat,
  checkReferenceDOIs,
  checkReferenceShortLinks,
  checkUnapprovedSources,
  checkUnconvertedMarkup,
  parseReferenceEntry,
  classifyReferenceKind,
  checkReferencesAlphabeticalOrder,
  checkReferenceAuthors,
  checkReferenceYear,
  checkReferenceTitleCapitalization,
  checkReferencePunctuation,
  checkReferenceDOIFormat,
  checkReferenceForbiddenPhrases,
  checkPersonalCommunications,
  checkSecondaryCitations,
  checkCitationAmpersandUsage,
  checkCitationEtAl,
  checkCitationComma,
  checkCitationNoDate,
  checkCitationPageFormat,
  checkCitationInPress,
  checkCitationMultipleSources,
  checkCitationYearSuffixes,
  checkReferenceAbbreviationConvention,
  checkReferencePublisherLocation,
  checkReferenceAccessPhrase,
};
