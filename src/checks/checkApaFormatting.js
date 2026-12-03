const { ruleText } = require("../strings/de");
const { findingInParagraph, findingInEntry } = require("./findings");
const {
  PARTICLE,
  WORD_START,
  SURNAME,
  PARTICLE_SURNAME,
  AUTHOR_AND,
  STARTS_WITH_PARTICLE_RE,
  NO_DATE,
  normalizeNoDate,
  stripDiacritics,
} = require("./nameTokens");
const { detectEntryLanguage } = require("./entryLanguage");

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
const APA_AUTHORS_RESOURCE = {
  label: "APA Style: Author Format",
  url: "https://apastyle.apa.org/style-grammar-guidelines/references/elements-list-entry",
};
const APA_DOI_FORMAT_RESOURCE = {
  label: "APA Style: DOIs and URLs",
  url: "https://apastyle.apa.org/style-grammar-guidelines/references/dois-urls",
};
const APA_IN_TEXT_FORMAT_RESOURCE = {
  label: "APA Style: In-Text Citation Format",
  url: "https://apastyle.apa.org/style-grammar-guidelines/citations/basic-principles",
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

// Returns 'italic' | 'not-italic' | 'mixed' | 'not-found'.
// Searches for searchText inside the paragraph's run array (attached by Phase 1).
function getSpanItalicState(runs, searchText) {
  if (!runs || runs.length === 0 || !searchText || searchText.trim().length === 0) return "not-found";
  const fullText = runs.map((r) => r.text).join("");
  const idx = fullText.indexOf(searchText);
  if (idx === -1) return "not-found";
  const end = idx + searchText.length;
  let pos = 0;
  const states = [];
  for (const run of runs) {
    const runEnd = pos + run.text.length;
    if (run.text.length > 0 && runEnd > idx && pos < end) {
      states.push(run.italic);
    }
    pos = runEnd;
  }
  if (states.length === 0) return "not-found";
  if (states.every((s) => s)) return "italic";
  if (states.every((s) => !s)) return "not-italic";
  return "mixed";
}

// Parses the source part of a journal reference into its components.
function parseJournalSourcePart(sourcePart) {
  if (!sourcePart) return null;
  const m = sourcePart.match(/^(.*?),\s*(\d+)\s*(\(\s*\d+\s*\))?\s*(?:,\s*(.+))?$/);
  if (!m) return null;
  return {
    journalName: m[1].trim(),
    volume: m[2],
    issueWithParens: m[3] ? m[3].trim() : null,
    issue: m[3] ? m[3].replace(/[()]/g, "").trim() : null,
    pages: m[4] ? m[4].replace(/\.\s*$/, "").trim() : null,
  };
}

function getBodyText(extracted, referencesHeading) {
  return extracted.paragraphs
    .filter((p) => p.role !== "blank" && (!referencesHeading || p.index < referencesHeading.index))
    .map((p) => p.text)
    .join("\n");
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
  return /\((\d{4}[a-z]?|n\.\s?d\.)[,)]/i.test(paragraph.text) || BARE_YEAR_FALLBACK_RE.test(paragraph.text);
}

function extractReferenceKey(text) {
  // Try the standard parenthesized year first; only fall back to a bare year when
  // that fails — never as a general scan (see BARE_YEAR_FALLBACK_RE above). This
  // recovers a match key for entries missing the required parentheses, while the
  // separate "Reference year format" check still flags the missing parentheses.
  const yearMatch = text.match(/\((\d{4}[a-z]?|n\.\s?d\.)[,)]/) || text.match(BARE_YEAR_FALLBACK_RE);
  if (!yearMatch) return null;
  const year = normalizeNoDate(yearMatch[1]);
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

  const yearMatch = text.match(/\((\d{4}[a-z]?|n\.\s?d\.)(?:,\s*[^)]+)?\)/);
  if (!yearMatch) return result;

  result.year = normalizeNoDate(yearMatch[1]);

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
// contain a usable year. Shared by extractInlineCitationKeys (cross-document,
// deduped) and the per-parenthetical / per-paragraph checks that need the
// segment's own text preserved (alphabetical order, title-format consistency).
function parseCitationSegment(segTrimmed) {
  const yearM = segTrimmed.match(/\b(\d{4}[a-z]?)\b/) || segTrimmed.match(/(n\.\s?d\.)/);
  if (!yearM) return null;
  const year = normalizeNoDate(yearM[1]);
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

// "Müller & Schäfer (2020)", "Özdemir et al. (2019)", "von Goethe (1810)". Captures
// the first surname (without a particle: „von" is also a German preposition) and
// the year.
const NARRATIVE_CITATION_RE = new RegExp(
  `${WORD_START}(${SURNAME})(?:\\s+${AUTHOR_AND}\\s+${PARTICLE_SURNAME})*(?:\\s+et\\s+al\\.?)?\\s+\\((\\d{4}[a-z]?)\\)`,
  "gu",
);

function extractInlineCitationKeys(bodyText) {
  const keys = [];
  const seen = new Set();

  const parenRe = /\(([^()]{2,300})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const content = m[1];
    if (!/\d{4}|n\.\s?d\./.test(content)) continue;
    if (/\bpersonal\s+communication\b/i.test(content)) continue;
    if (/\bas\s+cited\s+in\b/i.test(content)) continue;
    const segments = content.split(";");
    for (const seg of segments) {
      const parsed = parseCitationSegment(seg.trim());
      if (!parsed) continue;
      const key = `${parsed.lastName.toLowerCase()}|${parsed.year.replace(/[a-z]$/, "")}`;
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(parsed);
      }
    }
  }

  const narrativeRe = NARRATIVE_CITATION_RE;
  narrativeRe.lastIndex = 0;
  while ((m = narrativeRe.exec(bodyText)) !== null) {
    const lastName = m[1];
    const year = m[2];
    const key = `${lastName.toLowerCase()}|${year.replace(/[a-z]$/, "")}`;
    if (!seen.has(key)) {
      seen.add(key);
      keys.push({ lastName, year, source: `${lastName} (${year})` });
    }
  }

  return keys;
}

function isReferenceCited(key, bodyText, citationKeys) {
  const { lastName, year } = key;
  const escaped = lastName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const yearPat = year === "n.d." ? "n\\.\\s?d\\." : year.replace(/[a-z]$/, "") + "[a-z]?";
  const strict = new RegExp(`(?<!\\p{L})${escaped}(?:\\s+et\\s+al\\.?)?[^\\n.]{0,40}${yearPat}`, "iu");
  if (strict.test(bodyText)) return true;
  // Fallback: name and year appear within 100 chars (catches typos like "toGrandNode(2020)")
  const nameIdx = bodyText.search(new RegExp(escaped, "i"));
  if (nameIdx !== -1) {
    const window = bodyText.substring(Math.max(0, nameIdx - 10), nameIdx + lastName.length + 100);
    if (new RegExp(yearPat).test(window)) return true;
  }
  // Fuzzy fallback: check extracted citation keys for a near-match (catches "Hallet" vs "HALLETT")
  if (citationKeys) {
    const yearBase = year.replace(/[a-z]$/, "");
    return citationKeys.some(
      (ck) => namesMatch(ck.lastName, lastName) && ck.year.replace(/[a-z]$/, "") === yearBase,
    );
  }
  return false;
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

function isCitationMatched(citKey, referenceKeys) {
  const yearBase = citKey.year.replace(/[a-z]$/, "");
  return referenceKeys.some(
    (refKey) =>
      namesMatch(citKey.lastName, refKey.lastName) &&
      refKey.year.replace(/[a-z]$/, "") === yearBase,
  );
}

// Finds a reference whose name matches but whose year doesn't — distinguishes a
// likely typo (citation/reference year mismatch) from a citation with no
// corresponding reference at all.
function findYearMismatchedReference(citKey, referenceKeys) {
  return referenceKeys.find((refKey) => namesMatch(citKey.lastName, refKey.lastName));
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

function extractVisibleUrls(text) {
  return (text.match(/https?:\/\/[^\s,)<>]+/gi) || []);
}

function groupHasDomainOnlyUrl(group) {
  const combined = group.map((p) => p.text).join(" ");
  if (extractVisibleUrls(combined).some(isDomainOnlyUrl)) return true;
  return group.some((p) => p.hyperlinkUrls && p.hyperlinkUrls.some(isDomainOnlyUrl));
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

// Joins a Reference entry spread over several lines into one text. `segments`
// records which part of the joined text came from which line, so Findings can
// be positioned in the Pasted text (findingInEntry in ./findings).
function mergeReferenceGroup(group) {
  if (group.length === 1) return group[0];
  let text = group[0].text;
  const runs = [...(group[0].runs || [])];
  const segments = [{ mergedStart: 0, paragraph: group[0], paraStart: 0, length: text.length }];
  const trimJoinedEnd = () => {
    text = text.trimEnd();
    const last = segments[segments.length - 1];
    last.length = Math.min(last.length, text.length - last.mergedStart);
  };
  for (let i = 1; i < group.length; i++) {
    const cont = group[i].text;
    const contTrimmed = cont.trimStart();
    // Preserve hyphenated word breaks (e.g. "E-" + "Commerce" → "E-Commerce")
    // otherwise join with a space
    const keepHyphenBreak = /\-$/.test(text.trimEnd()) && /^\p{L}/u.test(contTrimmed);
    trimJoinedEnd();
    if (!keepHyphenBreak) text += " ";
    segments.push({ mergedStart: text.length, paragraph: group[i], paraStart: cont.length - contTrimmed.length, length: contTrimmed.length });
    text += contTrimmed;
    for (const run of (group[i].runs || [])) runs.push(run);
  }
  return { ...group[0], text, runs, isMerged: true, mergedFrom: group, segments };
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

  const allText = extracted.paragraphs
    .filter((p) => p.role !== "blank" && (!referencesHeading || p.index < referencesHeading.index))
    .map((p) => p.text)
    .join(" ");
  const citationKeys = extractInlineCitationKeys(allText);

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

function checkUncitedReferences(extracted, referencesHeading) {
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);
  const bodyParagraphs = getParagraphsByRole(extracted, "body").filter(
    (p) => p.index < referencesHeading.index,
  );
  const bodyText = bodyParagraphs.map((p) => p.text).join(" ");
  const referenceKeys = entryParagraphs.map((p) => extractReferenceKey(p.text)).filter(Boolean);

  if (referenceKeys.length === 0) {
    return {
      id: "uncited-references",
      status: "review",
      passed: false,
      expected: "Each reference should have at least one matching in-text citation.",
      expectedText: "Each reference should have at least one matching in-text citation.",
      foundText: "APA Coach could not parse the reference entries to check for in-text citations.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "Could not parse references",
      applicableParagraphs: 0,
      details: [], howToFix: [], resources: [],
    };
  }

  const citationKeys = extractInlineCitationKeys(bodyText);
  const bodyHasCitations = citationKeys.length > 0;
  const uncited = referenceKeys.filter((key) => !isReferenceCited(key, bodyText, citationKeys));
  const status = uncited.length === 0 ? "pass" : bodyHasCitations ? "fail" : "review";

  return {
    id: "uncited-references",
    status,
    passed: status === "pass",
    expected: "Each reference should have at least one matching in-text citation.",
    expectedText: "Each reference should have at least one matching in-text citation.",
    foundText:
      status === "pass"
        ? `All ${referenceKeys.length} references appear to have a matching in-text citation.`
        : !bodyHasCitations
          ? "APA Coach could not find any in-text citations in the body. If your paper uses citations, check that they follow APA format: (Author, Year)."
          : `${uncited.length} of ${referenceKeys.length} reference${referenceKeys.length === 1 ? "" : "s"} appear to have no matching in-text citation.`,
    applicable: referenceKeys.length,
    checked: referenceKeys.length,
    matched: referenceKeys.length - uncited.length,
    failed: uncited.length,
    unknown: 0,
    found: status === "pass" ? "All references cited" : `${uncited.length} reference(s) appear uncited`,
    applicableParagraphs: entryParagraphs.length,
    details: uncited.map((key) => `No citation found for: "${key.preview}"`),
    howToFix: status === "fail" ? getHowToFix("uncited-references") : [],
    resources: [],
    missingItems: status === "fail" ? uncited.map((key) => key.preview) : [],
    missingItemsLabel: "References that appear uncited:",
  };
}

function checkUnmatchedCitations(extracted, referencesHeading) {
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);
  const bodyParagraphs = getParagraphsByRole(extracted, "body").filter(
    (p) => p.index < referencesHeading.index,
  );
  const bodyText = bodyParagraphs.map((p) => p.text).join(" ");
  const citationKeys = extractInlineCitationKeys(bodyText);
  const referenceKeys = entryParagraphs.map((p) => extractReferenceKey(p.text)).filter(Boolean);

  if (citationKeys.length === 0) {
    return {
      id: "unmatched-citations",
      status: "review",
      passed: false,
      expected: "Each in-text citation should have a matching entry in the References list.",
      expectedText: "Each in-text citation should have a matching entry in the References list.",
      foundText: "APA Coach could not find any in-text citations in the body to check.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No in-text citations found",
      applicableParagraphs: 0,
      details: [], howToFix: [], resources: [],
    };
  }

  if (referenceKeys.length === 0) {
    return {
      id: "unmatched-citations",
      status: "review",
      passed: false,
      expected: "Each in-text citation should have a matching entry in the References list.",
      expectedText: "Each in-text citation should have a matching entry in the References list.",
      foundText: "APA Coach could not parse the References list to check against in-text citations.",
      applicable: citationKeys.length, checked: 0, matched: 0, failed: 0, unknown: citationKeys.length,
      found: "Could not parse references",
      applicableParagraphs: 0,
      details: [], howToFix: [], resources: [],
    };
  }

  const unmatched = citationKeys.filter((cit) => !isCitationMatched(cit, referenceKeys));
  const status = unmatched.length === 0 ? "pass" : "fail";

  const details = unmatched.map((cit) => {
    const yearMismatch = findYearMismatchedReference(cit, referenceKeys);
    return yearMismatch
      ? `Citation "${cit.source}" cites ${cit.year}, but the reference for ${yearMismatch.lastName} lists ${yearMismatch.year} — check for a typo in the year.`
      : `No reference found for: "${cit.source}"`;
  });

  return {
    id: "unmatched-citations",
    status,
    passed: status === "pass",
    expected: "Each in-text citation should have a matching entry in the References list.",
    expectedText: "Each in-text citation should have a matching entry in the References list.",
    foundText:
      status === "pass"
        ? `All ${citationKeys.length} in-text citations appear to have a matching reference.`
        : `${unmatched.length} of ${citationKeys.length} in-text citation${citationKeys.length === 1 ? "" : "s"} appear to have no matching reference entry.`,
    applicable: citationKeys.length,
    checked: citationKeys.length,
    matched: citationKeys.length - unmatched.length,
    failed: unmatched.length,
    unknown: 0,
    found: status === "pass" ? "All citations matched" : `${unmatched.length} citation(s) unmatched`,
    applicableParagraphs: entryParagraphs.length,
    details,
    howToFix: status === "fail" ? getHowToFix("unmatched-citations") : [],
    resources: [],
    missingItems: status === "fail" ? details : [],
    missingItemsLabel: "Citations with no matching reference:",
  };
}

// A citation counts as "no discernible author" (and therefore in scope for the
// title-format check below) when its extracted name spans at least this many
// words. Deliberately >= rather than normalizeName's own `>` truncation trigger:
// a 4-word title (e.g. "Tools Such as ChatGPT") is exactly at the boundary and
// must still be classified as title-based here. This is a proxy, not a precise
// author/title distinction — see notes/citation-checks-v1.4.3.md for its limits.
const NO_AUTHOR_MIN_WORDS = TITLE_KEY_WORD_COUNT;

function isQuotedSpan(text, startIdx, endIdx) {
  const QUOTE_CHARS = new Set(['"', "“", "”"]);
  const before = text[startIdx - 1];
  let afterPos = endIdx;
  if (text[afterPos] === ",") afterPos += 1; // APA wraps the trailing comma inside the quotes: "Title," 2023
  const after = text[afterPos];
  return QUOTE_CHARS.has(before) && QUOTE_CHARS.has(after);
}

// APA 8.14: a no-author citation's title is italicized when the reference title
// is italicized (book/report/standalone work), or in quotation marks when it
// isn't (article/chapter/webpage). This is a consistency check, not a
// correctness check — it never asserts which formatting is APA-correct, only
// that the citation and its reference entry agree. The independent
// "Reference italics" check is what flags a wrongly-italicized reference.
// Returns null (not a pass) when the paper has no no-author citations to check.
function checkCitationTitleFormat(extracted, referencesHeading) {
  const id = "citation-title-format";
  const expected = "A no-author citation's title formatting (italics or quotation marks) must be consistent with how the title is formatted in its reference entry.";
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);
  const referenceKeys = entryParagraphs
    .map((p) => ({ p, key: extractReferenceKey(p.text) }))
    .filter((x) => x.key);

  const bodyParagraphs = getParagraphsByRole(extracted, "body").filter(
    (p) => p.index < referencesHeading.index,
  );

  const issues = [];
  let applicable = 0;

  for (const para of bodyParagraphs) {
    const text = para.text;
    const parenRe = /\(([^()]{2,300})\)/g;
    let m;
    while ((m = parenRe.exec(text)) !== null) {
      const inner = m[1];
      if (!/\d{4}|n\.\s?d\./.test(inner)) continue;
      if (/\bpersonal\s+communication\b/i.test(inner)) continue;
      if (/\bas\s+cited\s+in\b/i.test(inner)) continue;

      let searchFrom = m.index;
      for (const rawSeg of inner.split(";")) {
        const parsed = parseCitationSegment(rawSeg.trim());
        if (!parsed) continue;

        const nameIdx = text.indexOf(parsed.lastName, searchFrom);
        if (nameIdx !== -1) searchFrom = nameIdx + parsed.lastName.length;

        const words = parsed.lastName.split(/\s+/).filter(Boolean);
        if (words.length < NO_AUTHOR_MIN_WORDS) continue; // has a discernible author — not in scope

        const match = referenceKeys.find(
          ({ key }) =>
            namesMatch(key.lastName, parsed.lastName) &&
            key.year.replace(/[a-z]$/, "") === parsed.year.replace(/[a-z]$/, ""),
        );
        if (!match) continue; // unmatched citation — already reported by "Unmatched citations"

        // parseReferenceEntry assumes the title follows the year ("Author. (Year).
        // Title."), which doesn't hold for a no-author reference correctly formatted
        // as "Title. Source. (Year)." — the title sits where the author would be.
        // Reuse extractReferenceKey's own pre-year text (same source as the match
        // above) and probe its first few words directly against the reference's runs.
        const refTitleWords = match.key.lastName.split(/\s+/).filter(Boolean).slice(0, NO_AUTHOR_MIN_WORDS);
        if (refTitleWords.length < NO_AUTHOR_MIN_WORDS) continue;
        const refTitleProbe = refTitleWords.join(" ");
        const refItalicState = getSpanItalicState(match.p.runs, refTitleProbe);
        // Ambiguous reference formatting — can't derive a confident expectation from it.
        if (refItalicState !== "italic" && refItalicState !== "not-italic") continue;

        applicable += 1;

        // Strict on the citation side: only a clean "italic" state counts as italicized.
        // A "mixed" state (e.g. Word left one run non-italic) is not a correctly
        // italicized title even though it may look italicized on screen.
        const citationItalicState = nameIdx === -1 ? "not-found" : getSpanItalicState(para.runs, parsed.lastName);
        const citationIsCleanlyItalic = citationItalicState === "italic";
        const quoted = nameIdx !== -1 && isQuotedSpan(text, nameIdx, nameIdx + parsed.lastName.length);

        const expectedFormat = refItalicState === "italic" ? "italic" : "quoted";
        const actualFormat = citationIsCleanlyItalic ? "italic" : quoted ? "quoted" : "plain";

        if (actualFormat !== expectedFormat) {
          const preview = rawSeg.trim().length > 80 ? rawSeg.trim().slice(0, 80) + "…" : rawSeg.trim();
          const expectationNote =
            expectedFormat === "italic"
              ? "its reference entry italicizes the title, so the citation should be too"
              : "its reference entry does not italicize the title, so the citation should use quotation marks, not italics";
          const partialNote =
            citationItalicState === "mixed"
              ? " — the title is not consistently italicized in the citation (select the whole title and reapply)"
              : "";
          issues.push(`Citation "${preview}" doesn't match its reference entry's title formatting — ${expectationNote}${partialNote}. Check both.`);
        }
      }
    }
  }

  if (applicable === 0) return null;

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "No-author citation title formatting matches the reference entries.",
      applicable, checked: applicable, matched: applicable, failed: 0, unknown: 0,
      found: "Citation title formatting consistent", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} of ${applicable} no-author citation${applicable === 1 ? "" : "s"} don't match their reference entry's title formatting.`,
    applicable, checked: applicable, matched: applicable - issues.length,
    failed: issues.length, unknown: 0, found: `${issues.length} citation title format issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [],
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

function checkReferenceShortLinks(extracted, referencesHeading) {
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const groups = groupReferenceEntries(referenceParagraphs);

  if (groups.length === 0) {
    return {
      id: "reference-short-link",
      status: "review", passed: false,
      expected: "Each reference URL should link directly to the specific article or page, not just the website homepage.",
      expectedText: "Each reference URL should link directly to the specific article or page, not just the website homepage.",
      foundText: "APA Coach could not find any reference entries to check for short links.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references found", applicableParagraphs: 0,
      details: [], howToFix: [], resources: [], missingItems: [], missingItemsLabel: "",
    };
  }

  const shortLinkGroups = groups.filter(groupHasDomainOnlyUrl);
  const status = shortLinkGroups.length === 0 ? "pass" : "fail";
  const total = groups.length;

  const missingItems = shortLinkGroups.map((g) =>
    g[0].text.length > 80 ? g[0].text.substring(0, 80) + "…" : g[0].text,
  );

  return {
    id: "reference-short-link",
    status, passed: status === "pass",
    expected: "Each reference URL should link directly to the specific article or page, not just the website homepage.",
    expectedText: "Each reference URL should link directly to the specific article or page, not just the website homepage.",
    foundText:
      status === "pass"
        ? `All ${total} references with URLs appear to link to a specific page.`
        : `${shortLinkGroups.length} of ${total} reference${total === 1 ? "" : "s"} appear to use a domain-only URL (e.g., https://www.example.com) instead of a direct link to the article.`,
    applicable: total, checked: total, matched: total - shortLinkGroups.length,
    failed: shortLinkGroups.length, unknown: 0,
    found: status === "pass" ? "No short links detected" : `${shortLinkGroups.length} reference(s) use a domain-only URL`,
    applicableParagraphs: referenceParagraphs.length,
    details: missingItems.map((item) => `Short link: "${item}"`),
    howToFix: status === "fail" ? getHowToFix("reference-short-link") : [],
    resources: [],
    missingItems: status === "fail" ? missingItems : [],
    missingItemsLabel: "References with domain-only URLs:",
  };
}

function urlMatchesUnapproved(url) {
  try {
    const hostname = new URL(url.trim()).hostname.toLowerCase();
    return UNAPPROVED_DOMAINS.some((d) => hostname === d || hostname.endsWith("." + d));
  } catch {
    return false;
  }
}

function groupHasUnapprovedSource(group) {
  const combined = group.map((p) => p.text).join(" ");
  if (extractVisibleUrls(combined).some(urlMatchesUnapproved)) return true;
  return group.some((p) => p.hyperlinkUrls && p.hyperlinkUrls.some(urlMatchesUnapproved));
}

function checkUnapprovedSources(extracted, referencesHeading) {
  const id = "unapproved-source";
  const expected = "References must use sources approved for academic use at AIU.";
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const groups = groupReferenceEntries(referenceParagraphs);

  if (groups.length === 0) {
    return {
      id, status: "review", passed: false,
      expected, expectedText: expected,
      foundText: "APA Coach could not find any reference entries to check.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references found", applicableParagraphs: 0,
      details: [], howToFix: [], resources: [], missingItems: [], missingItemsLabel: "",
    };
  }

  const badGroups = groups.filter(groupHasUnapprovedSource);
  const status = badGroups.length === 0 ? "pass" : "fail";
  const missingItems = badGroups.map((g) =>
    g[0].text.length > 80 ? g[0].text.substring(0, 80) + "…" : g[0].text,
  );

  return {
    id, status, passed: status === "pass",
    expected, expectedText: expected,
    foundText: status === "pass"
      ? `All ${groups.length} references appear to use approved sources.`
      : `${badGroups.length} of ${groups.length} reference${groups.length === 1 ? "" : "s"} use a source that is not approved for academic use at AIU.`,
    applicable: groups.length, checked: groups.length,
    matched: groups.length - badGroups.length, failed: badGroups.length, unknown: 0,
    found: status === "pass" ? "No unapproved sources detected" : `${badGroups.length} unapproved source(s) found`,
    applicableParagraphs: referenceParagraphs.length,
    details: missingItems.map((item) => `Unapproved source: "${item}"`),
    howToFix: status === "fail" ? getHowToFix(id) : [],
    resources: [],
    missingItems: status === "fail" ? missingItems : [],
    missingItemsLabel: "References using unapproved sources:",
  };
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

// Builds a Reference entry Rule's result from its Findings: an entry with at
// least one Finding fails the Rule.
function finishEntryCheck(id, entries, findingsByEntry, unknowns = []) {
  const card = ruleText(id).card;
  const failures = entries.filter((entry) => findingsByEntry.get(entry)?.length > 0);
  const findings = failures.flatMap((entry) => findingsByEntry.get(entry));
  const details = findings.map((finding) => `„${finding.text}“: ${finding.message}`);
  const foundText = failures.length > 0
    ? card.foundFail(failures.length)
    : unknowns.length > 0 ? card.foundUnknown : card.foundPass;
  return {
    ...finishCheck(id, card.expected, foundText, entries, failures, unknowns, details, getHowToFix(id), []),
    findings,
    missingItems: details,
    missingItemsLabel: details.length > 0 ? card.itemsLabel : "",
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
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entries = getMergedReferenceEntries(referenceParagraphs);
  if (entries.length === 0) return noReferenceEntriesResult(id);

  const unknowns = [];
  const findingsByEntry = new Map();

  for (const entry of entries) {
    const parsed = parseReferenceEntry(entry);
    if (!parsed.authorsRaw) { unknowns.push(entry); continue; }
    const authors = parsed.authorsRaw;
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
    findingsByEntry.set(entry, entryFindings);
  }

  return finishEntryCheck(id, entries, findingsByEntry, unknowns);
}


function checkReferenceYear(extracted, referencesHeading) {
  const id = "reference-year-format";
  const expected = "APA requires the year in parentheses followed by a period: (2020). Title…";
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
  const missingItems = [];
  let missingParensCount = 0;
  let missingPeriodCount = 0;

  for (const p of entryParagraphs) {
    const yearM = p.text.match(/\((\d{4}[a-z]?|n\.\s?d\.)(?:,\s*[^)]+)?\)/);
    if (!yearM) {
      const bareYearM = p.text.match(BARE_YEAR_FALLBACK_RE);
      if (bareYearM) {
        failures.push(p);
        missingParensCount += 1;
        const preview = p.text.length > 70 ? p.text.slice(0, 70) + "…" : p.text;
        details.push(`Year "${bareYearM[1]}" should be in parentheses: (${bareYearM[1]}). — found: "${preview}"`);
        const parsed = parseReferenceEntry(p);
        const authorLabel = parsed.authorsRaw ? `${parsed.authorsRaw.split(",")[0]}: ` : "";
        missingItems.push(`${authorLabel}"${preview}"`);
      } else {
        unknowns.push(p);
      }
      continue;
    }
    const afterParen = p.text.slice(yearM.index + yearM[0].length);
    if (afterParen.trim().length > 0 && !/^\s*\./.test(afterParen)) {
      failures.push(p);
      missingPeriodCount += 1;
      const preview = p.text.length > 70 ? p.text.slice(0, 70) + "…" : p.text;
      details.push(`Missing period after year "(${yearM[1]})": "${preview}"`);
      const parsed = parseReferenceEntry(p);
      const authorLabel = parsed.authorsRaw
        ? `${parsed.authorsRaw.split(",")[0]}${parsed.year ? ` (${parsed.year})` : ""}: `
        : "";
      missingItems.push(`${authorLabel}"${preview}"`);
    }
  }

  const foundText =
    failures.length > 0
      ? [
          missingParensCount > 0
            ? `${missingParensCount} reference${missingParensCount === 1 ? "" : "s"} ${missingParensCount === 1 ? "is" : "are"} missing parentheses around the year.`
            : null,
          missingPeriodCount > 0
            ? `${missingPeriodCount} reference${missingPeriodCount === 1 ? "" : "s"} appear to be missing a period after the year.`
            : null,
        ].filter(Boolean).join(" ")
      : unknowns.length > 0
        ? "APA Coach could not verify year format for some references."
        : "Reference year formatting appears correct.";

  return {
    ...finishCheck(id, expected, foundText, entryParagraphs, failures, unknowns, details,
      getHowToFix(id), [APA_REFERENCE_FORMAT_RESOURCE]),
    missingItems: missingItems.length > 0 ? missingItems : [],
    missingItemsLabel: missingItems.length > 0 ? "References with year format issues:" : "",
  };
}

function checkReferenceTitleCapitalization(extracted, referencesHeading) {
  const id = "reference-title-capitalization";
  const expected = "APA requires sentence case for reference titles — capitalize only the first word, the first word after a colon, and proper nouns.";
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);

  if (entryParagraphs.length === 0) {
    return {
      id, status: "review", passed: false, expected, expectedText: expected,
      foundText: "No reference entries found.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
      missingItems: [], missingItemsLabel: "",
    };
  }

  const failures = [];
  const unknowns = [];
  const details = [];
  const missingItems = [];

  for (const p of entryParagraphs) {
    const parsed = parseReferenceEntry(p);
    if (!parsed.title) { unknowns.push(p); continue; }
    // Webpage titles vary too much to check reliably; all other kinds use sentence case
    if (parsed.kindGuess === "webpage") continue;

    const title = parsed.title;
    const words = title.split(/\s+/);

    let afterColon = false;
    // Title Case capitalizes every major word, producing runs of consecutive
    // capitalized words. Sentence case only capitalizes scattered words (proper
    // nouns, post-colon, post-question-mark), so 2+ consecutive caps is the signal —
    // far fewer false positives than counting every capital (which trips on repeated
    // proper nouns like "ChatGPT … ChatGPT").
    let consecutiveCaps = 0;
    let maxConsecutiveCaps = 0;
    let subtitleLowercase = false;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      // Strip leading/trailing punctuation for the capital check
      const bare = word.replace(/^["""''([\-–—]+|["""'')\].,!?;:]+$/g, "");
      const wasAfterColon = afterColon;
      // A word that starts a new sentence (previous word ended in . ? !) is
      // legitimately capitalized in sentence case — treat it like the first word.
      const prevBare = i > 0 ? words[i - 1].replace(/["""'')\]]+$/g, "") : "";
      const startsNewSentence = /[.?!]$/.test(prevBare);
      const isSkipped = i === 0 || wasAfterColon || startsNewSentence;
      afterColon = word.endsWith(":") || word.endsWith("—");

      // First word after a colon should be capitalized (subtitle start).
      if (wasAfterColon && /^\p{Ll}/u.test(bare)) subtitleLowercase = true;

      if (isSkipped) { consecutiveCaps = 0; continue; }
      // Acronyms (all-caps, 2+ chars) are legitimate in any case style
      if (bare.length > 1 && bare === bare.toUpperCase()) { consecutiveCaps = 0; continue; }
      if (/^\p{Lu}/u.test(bare)) {
        consecutiveCaps++;
        if (consecutiveCaps > maxConsecutiveCaps) maxConsecutiveCaps = consecutiveCaps;
      } else {
        consecutiveCaps = 0;
      }
    }

    const isTitleCase = maxConsecutiveCaps >= 2;
    if (isTitleCase || subtitleLowercase) {
      failures.push(p);
      const preview = title.length > 60 ? title.slice(0, 60) + "…" : title;
      const authorLabel = parsed.authorsRaw
        ? `${parsed.authorsRaw.split(",")[0]}${parsed.year ? ` (${parsed.year})` : ""}: `
        : "";
      if (isTitleCase) {
        details.push(`Title appears to use Title Case instead of sentence case: "${preview}"`);
      }
      if (subtitleLowercase) {
        details.push(`First word after the colon should be capitalized: "${preview}"`);
      }
      missingItems.push(`${authorLabel}"${preview}"`);
    }
  }

  const foundText =
    failures.length > 0
      ? `${failures.length} reference title${failures.length === 1 ? " has" : "s have"} capitalization issues (Title Case, or a lowercase word after a colon).`
      : unknowns.length > 0
        ? "APA Coach could not verify title capitalization for some references — please review manually."
        : "Reference title capitalization appears correct.";

  return {
    ...finishCheck(id, expected, foundText, entryParagraphs, failures, unknowns, details,
      getHowToFix(id), [APA_REFERENCE_FORMAT_RESOURCE]),
    missingItems: missingItems.length > 0 ? missingItems : [],
    missingItemsLabel: missingItems.length > 0 ? "Titles to review:" : "",
  };
}

function checkReferenceItalics(extracted, referencesHeading) {
  const id = "reference-italics";
  const expected = "APA uses italics in references, but the rules depend on the source type:";
  const expectedItems = [
    "Books and reports: the title should be in italics.",
    { text: "Book *chapters*, if used: do not italicize the chapter title.", sub: true },
    "Journal articles: do not italicize the article title. Italicize the journal name and the volume number — but not the issue number (the number in parentheses).",
    "Write journal names in full — do not abbreviate: \"International Journal of Information and Learning Technology\", not \"Int. J. Inf. Learn. Technol.\"",
  ];
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entryParagraphs = getMergedReferenceEntries(referenceParagraphs);

  if (entryParagraphs.length === 0) {
    return {
      id, status: "review", passed: false, expected, expectedText: expected, expectedItems,
      foundText: "APA Coach could not find reference entries to check italic formatting.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No references found", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  const failures = [];
  const unknowns = [];
  const details = [];

  for (const p of entryParagraphs) {
    const parsed = parseReferenceEntry(p);
    const kind = parsed.kindGuess;
    let checkedAnything = false;

    // Title italics — applies to journal-article, book, book-chapter
    if (parsed.title && (kind === "journal-article" || kind === "book" || kind === "book-chapter")) {
      const titleState = getSpanItalicState(p.runs, parsed.title);
      if (titleState !== "not-found") {
        checkedAnything = true;
        const preview = parsed.title.length > 60 ? parsed.title.slice(0, 60) + "…" : parsed.title;
        if ((kind === "journal-article" || kind === "book-chapter") && (titleState === "italic" || titleState === "mixed")) {
          failures.push(p);
          details.push(`Article/chapter title should not be italicized: "${preview}"`);
        } else if (kind === "book" && (titleState === "not-italic" || titleState === "mixed")) {
          failures.push(p);
          details.push(`Book title should be italicized: "${preview}"`);
        }
      }
    }

    // Journal name + volume/issue italics — journal-article only
    if (kind === "journal-article") {
      const journalData = parseJournalSourcePart(parsed.sourcePart);
      if (journalData) {
        if (journalData.journalName) {
          const nameState = getSpanItalicState(p.runs, journalData.journalName);
          if (nameState !== "not-found") {
            checkedAnything = true;
            if (nameState === "not-italic" || nameState === "mixed") {
              failures.push(p);
              details.push(`Journal name should be italicized: "${journalData.journalName}"`);
            }
          }
        }
        if (journalData.volume) {
          // Include issue in search to avoid matching year digits (e.g. "21" in "(2021)")
          const volSearchText = journalData.volume + (journalData.issueWithParens || "");
          const volState = getSpanItalicState(p.runs, volSearchText);
          if (volState !== "not-found") {
            checkedAnything = true;
            if (volState === "not-italic") {
              failures.push(p);
              details.push(`Volume number "${journalData.volume}" should be italicized.`);
            }
          }
        }
        if (journalData.issueWithParens) {
          const issueState = getSpanItalicState(p.runs, journalData.issueWithParens);
          if (issueState !== "not-found") {
            checkedAnything = true;
            if (issueState === "italic") {
              failures.push(p);
              details.push(`Issue number "${journalData.issueWithParens}" should not be italicized — only the volume number is italic.`);
            }
          }
        }
      }
    }

    if (!checkedAnything && kind === "unknown") unknowns.push(p);
  }

  const failedParagraphs = [...new Set(failures)];
  const missingItems = failedParagraphs.map((p) => {
    const t = p.text.trim();
    return t.length > 80 ? t.slice(0, 80) + "…" : t;
  });

  const foundText =
    failures.length > 0
      ? `${failures.length} italic formatting issue${failures.length === 1 ? "" : "s"} found across reference entries.`
      : unknowns.length === entryParagraphs.length
        ? "APA Coach could not verify italic formatting — reference types could not be determined."
        : unknowns.length > 0
          ? `Italic formatting appears correct for ${entryParagraphs.length - unknowns.length} reference${entryParagraphs.length - unknowns.length === 1 ? "" : "s"}; ${unknowns.length} could not be verified.`
          : "Reference italic formatting appears correct.";

  return {
    ...finishCheck(id, expected, foundText, entryParagraphs, failures, unknowns, details,
      getHowToFix(id), [APA_REFERENCE_FORMAT_RESOURCE]),
    expectedItems,
    missingItems: missingItems.length > 0 ? missingItems : [],
    missingItemsLabel: missingItems.length > 0 ? "References with italic issues:" : "",
  };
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

// Older works first; entries without a date („n. d.“) before dated ones.
function yearSortKey(year) {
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
  const referenceParagraphs = getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading);
  const entries = getMergedReferenceEntries(referenceParagraphs);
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

  const findingsByEntry = new Map();
  for (let i = 1; i < checkable.length; i++) {
    const prev = checkable[i - 1];
    const curr = checkable[i];
    if (compare(curr, prev) < 0) {
      findingsByEntry.set(curr.entry, [
        findingInEntry(id, "out-of-order", curr.entry, curr.span.index, curr.span.length, { before: prev.span.surname }),
      ]);
    }
  }

  return finishEntryCheck(id, entries, findingsByEntry, unknowns);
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

function checkReferenceDOIFormat(extracted, referencesHeading) {
  const id = "reference-doi-format";
  const expected = 'APA requires DOIs as full URLs: https://doi.org/10.xxxx — not "doi:" or "http://dx.doi.org/".';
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
  const details = [];

  for (const p of entryParagraphs) {
    const text = p.text;
    if (/\bdoi:\s*10\./i.test(text)) {
      failures.push(p);
      details.push(`Use "https://doi.org/10.xxx" not "doi:10.xxx" — found in: "${text.slice(0, 70)}"`);
      continue;
    }
    if (/\bhttp:\/\/(?:dx\.)?doi\.org\//i.test(text)) {
      failures.push(p);
      details.push(`Use "https://doi.org/" not "http://dx.doi.org/" — found in: "${text.slice(0, 70)}"`);
      continue;
    }
    // Bare DOI: 10.xxxx/... not already preceded by https://doi.org/ or doi:
    const bareDoiMatch = text.match(/\b(10\.\d{4,}\/\S+)/);
    if (bareDoiMatch) {
      const before = text.slice(0, text.indexOf(bareDoiMatch[1]));
      if (!/https?:\/\/(?:dx\.)?doi\.org\/$/i.test(before) && !/doi:\s*$/i.test(before)) {
        const doi = bareDoiMatch[1].replace(/[.,;)]+$/, "");
        failures.push(p);
        details.push(`Bare DOI must be a full URL — replace "${doi}" with "https://doi.org/${doi}"`);
      }
    }
  }

  const foundText =
    failures.length > 0
      ? `${failures.length} reference${failures.length === 1 ? "" : "s"} use an outdated or incorrect DOI format.`
      : "Reference DOI formatting appears correct.";

  return finishCheck(id, expected, foundText, entryParagraphs, failures, [], details,
    getHowToFix(id), [APA_DOI_FORMAT_RESOURCE]);
}

function checkReferenceForbiddenPhrases(extracted, referencesHeading) {
  const id = "reference-forbidden-phrases";
  const expected = 'APA references do not use "Available at" or "accessed" — write the URL directly.';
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
  const details = [];

  for (const p of entryParagraphs) {
    const text = p.text;
    if (/\bavailable\s+at\b/i.test(text)) {
      failures.push(p);
      details.push(`Remove "Available at" — write the URL directly: "${text.slice(0, 80)}…"`);
    } else if (/\baccessed\b/i.test(text)) {
      failures.push(p);
      details.push(`Remove "accessed" and the access date — APA does not use this: "${text.slice(0, 80)}…"`);
    }
  }

  const foundText = failures.length === 0
    ? `All ${entryParagraphs.length} references use correct URL phrasing.`
    : `${failures.length} reference${failures.length === 1 ? "" : "s"} use non-APA phrases ("Available at" or "accessed").`;

  return finishCheck(id, expected, foundText, entryParagraphs, failures, [], details,
    getHowToFix(id), []);
}

// ─── Phase 2.5: Citation facet checks ───────────────────────────────────────

// Checks body text (before references) for personal communication citations and
// returns their raw strings so checkUnmatchedCitations can exempt them.
function extractPersonalCommunicationStrings(extracted, referencesHeading) {
  const bodyText = getBodyText(extracted, referencesHeading);
  const results = [];
  const re = /\(([^)]*\bpersonal\s+communication\b[^)]*)\)/gi;
  let m;
  while ((m = re.exec(bodyText)) !== null) results.push(m[1]);
  return results;
}

function checkPersonalCommunications(extracted, referencesHeading) {
  const id = "personal-communication";
  const expected = "Personal communications use the format: (F. M. Last, personal communication, Month Day, Year).";
  const bodyText = getBodyText(extracted, referencesHeading);

  const re = /\(([^)]*\bpersonal\s+communication\b[^)]*)\)/gi;
  const found = [];
  let m;
  while ((m = re.exec(bodyText)) !== null) found.push({ inner: m[1], raw: m[0] });

  if (found.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "No personal communication citations found.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No personal communications", applicableParagraphs: 0,
      details: [], howToFix: [], resources: [],
    };
  }

  const failures = [];
  const details = [];

  for (const { inner, raw } of found) {
    const issues = [];
    // Must have initials + last name before "personal communication"
    const beforePhrase = inner.replace(/\bpersonal\s+communication\b.*/i, "").trim().replace(/,\s*$/, "");
    if (!/^\p{Lu}\.\s/u.test(beforePhrase)) {
      issues.push("include the person's full initials and last name (e.g., J. A. Smith)");
    }
    // Must have a specific date (month + day or month alone + year) after the phrase
    const afterPhrase = inner.replace(/.*\bpersonal\s+communication\b,?\s*/i, "");
    if (!/\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d/i.test(afterPhrase)) {
      issues.push("include the specific date (e.g., March 15, 2024)");
    }
    if (issues.length > 0) {
      failures.push(raw);
      details.push(`Personal communication "${raw}" — please ${issues.join(" and ")}.`);
    }
  }

  const total = found.length;
  const passed = total - failures.length;
  const status = failures.length > 0 ? "fail" : "pass";

  return {
    id, status, passed: status === "pass", expected, expectedText: expected,
    foundText:
      status === "pass"
        ? `${total} personal communication citation${total === 1 ? "" : "s"} found and formatted correctly.`
        : `${failures.length} personal communication citation${failures.length === 1 ? "" : "s"} appear to have formatting issues.`,
    applicable: total, checked: total, matched: passed, failed: failures.length, unknown: 0,
    found: `${total} personal communication(s) found`,
    applicableParagraphs: 0, details,
    howToFix: status === "fail" ? getHowToFix(id) : [], resources: [],
  };
}

function checkCitationAmpersandUsage(extracted, referencesHeading) {
  const id = "citation-ampersand";
  const expected = 'Use "&" inside parenthetical citations; spell out "and" in narrative citations.';
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];

  // Wrong: "and" inside a parenthetical citation — (Smith and Jones, YYYY)
  const parenAndRe = /\(([^()]{2,200})\)/g;
  let m;
  while ((m = parenAndRe.exec(bodyText)) !== null) {
    const inner = m[1];
    if (!/\b\d{4}[a-z]?\b|n\.\s?d\./.test(inner)) continue;
    if (/\bpersonal\s+communication\b/i.test(inner)) continue;
    if (/\band\s+\p{L}/iu.test(inner)) {
      const preview = m[0].length > 60 ? m[0].slice(0, 60) + "…)" : m[0];
      issues.push({ type: "and-in-parens", preview });
    }
  }

  // Wrong: "&" in narrative before (Year) — Author & Author (YYYY)
  const narrativeAmpRe = new RegExp(`(${SURNAME})\\s+&\\s+(${PARTICLE_SURNAME})\\s+\\((?:\\d{4}[a-z]?|${NO_DATE})`, "gu");
  while ((m = narrativeAmpRe.exec(bodyText)) !== null) {
    const preview = bodyText.slice(m.index, m.index + 60) + (m[0].length > 60 ? "…" : "");
    issues.push({ type: "amp-in-narrative", preview });
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "Ampersand usage in citations appears correct.",
      applicable: issues.length, checked: issues.length, matched: issues.length,
      failed: 0, unknown: 0, found: "Ampersand usage OK",
      applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  const details = issues.map(({ type, preview }) =>
    type === "and-in-parens"
      ? `Use "&" not "and" inside parenthetical citation: "${preview}"`
      : `Use "and" not "&" in narrative citation: "${preview}"`,
  );

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} citation${issues.length === 1 ? "" : "s"} appear to use the wrong form of "and"/"&".`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0,
    found: `${issues.length} ampersand issue(s)`,
    applicableParagraphs: 0, details,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationEtAl(extracted, referencesHeading) {
  const id = "citation-et-al";
  const expected = 'Write "et al." with a period after "al" only — not "et. al.", "et al", or "etal".';
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];

  // Malformed variants near a year (to avoid flagging random prose)
  const badEtAlForms = [
    { re: /\bet\.\s+al\.?\b/g, label: 'Use "et al." not "et. al."' },
    { re: /\betal\b/g, label: 'Use "et al." not "etal"' },
    { re: /\bet\s+al\b(?!\.)/g, label: 'Write "et al." with a period: "et al."' },
  ];

  for (const { re, label } of badEtAlForms) {
    let m;
    while ((m = re.exec(bodyText)) !== null) {
      const context = bodyText.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20);
      if (/\d{4}|n\.\s?d\./.test(context)) {
        issues.push(`${label} — found near: "…${context.trim()}…"`);
      }
    }
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: '"et al." formatting appears correct.',
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "et al. OK", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} instance${issues.length === 1 ? "" : "s"} of malformed "et al." detected.`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0, found: `${issues.length} et al. issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationComma(extracted, referencesHeading) {
  const id = "citation-comma";
  const expected = "APA citations require a comma between the author name and the year: (Author, Year).";
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];
  const seen = new Set();

  const parenRe = /\(([^()]{2,200})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const content = m[1].trim();
    if (!/\d{4}|n\.\s?d\./.test(content)) continue;
    if (/\bpersonal\s+communication\b/i.test(content)) continue;
    if (/\bas\s+cited\s+in\b/i.test(content)) continue;

    // Missing comma: author-like content starts with a capital letter,
    // and a non-comma char is followed directly by a space and the year.
    if (/^\p{Lu}/u.test(content) && /[^,\s]\s+\d{4}[a-z]?/.test(content)) {
      const key = `comma:${m[0]}`;
      if (!seen.has(key)) {
        seen.add(key);
        issues.push(`Missing comma before year — found: "${m[0]}"`);
      }
    }

    // Stray trailing comma after year: (Author, 2023,) or (2023,)
    if (/\d{4}[a-z]?,\s*$/.test(content)) {
      const context = bodyText.slice(Math.max(0, m.index - 20), m.index + m[0].length + 5).trim();
      const key = `stray:${m[0]}`;
      if (!seen.has(key)) {
        seen.add(key);
        issues.push(`Trailing comma after year — remove the comma near: "…${context}…"`);
      }
    }
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "Citation comma formatting appears correct.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "Citation commas OK", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} citation${issues.length === 1 ? "" : "s"} appear to have a missing or extra comma.`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0, found: `${issues.length} citation comma issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationNoDate(extracted, referencesHeading) {
  const id = "citation-no-date";
  const expected = 'Write "n.d." — lowercase with periods after each letter — when a source has no date.';
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];

  // Wrong forms of n.d. near a citation context (inside parens)
  const badNdForms = [
    { re: /\bN\.D\.\b/g, label: 'Write "n.d." (lowercase) not "N.D."' },
    { re: /\bn\.d\b(?!\.)/g, label: 'Write "n.d." with a period after "d"' },
    { re: /\bno\s+date\b/gi, label: 'Write "n.d." not "no date" in a citation' },
    { re: /\bn\.?\s*d\b(?!\.)/g, label: 'Write "n.d." — both letters need periods' },
  ];

  for (const { re, label } of badNdForms) {
    let m;
    while ((m = re.exec(bodyText)) !== null) {
      // Only flag when inside or near a parenthetical citation context
      const surrounding = bodyText.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30);
      if (/[()]/.test(surrounding)) {
        const preview = surrounding.trim().replace(/\s+/g, " ");
        issues.push(`${label}: "…${preview}…"`);
      }
    }
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: '"n.d." formatting appears correct.',
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "n.d. OK", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} instance${issues.length === 1 ? "" : "s"} of incorrectly formatted "n.d." detected.`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0, found: `${issues.length} n.d. issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationPageFormat(extracted, referencesHeading) {
  const id = "citation-page-format";
  const expected = 'APA uses "p." for single page and "pp." for a page range in citations — not "pg.", "pgs.", etc.';
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];

  // Scan inside parenthetical citation context for wrong page prefix
  const parenRe = /\(([^()]{2,200})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const inner = m[1];
    if (!/\b\d{4}[a-z]?\b|n\.\s?d\./.test(inner)) continue;
    if (/\bpgs?\.\s*\d/i.test(inner)) {
      const preview = m[0].length > 70 ? m[0].slice(0, 70) + "…)" : m[0];
      issues.push(`Use "p." or "pp." not "pg."/"pgs.": "${preview}"`);
    }
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "Citation page number formatting appears correct.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "Citation page format OK", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} citation${issues.length === 1 ? "" : "s"} appear to use an incorrect page prefix.`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0, found: `${issues.length} page format issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationMultipleSources(extracted, referencesHeading) {
  const id = "citation-multiple-sources";
  const expected = "When citing multiple sources in one parenthetical, separate them with semicolons: (Jones, 2021; Smith, 2020). They should also appear in alphabetical order by author.";
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];

  // Look for (Author, YYYY, Author, YYYY) — two years separated by comma + author, not semicolon
  const parenRe = /\(([^()]{2,300})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const inner = m[1];
    if (!/\b\d{4}[a-z]?\b|n\.\s?d\./.test(inner)) continue;
    if (/\bpersonal\s+communication\b/i.test(inner)) continue;
    // If there's a year followed by comma+space+capital letter (suggests another author, not page/issue)
    // A German page reference („2020, S. 12") is not another author.
    if (/\d{4}[a-z]?,\s+(?!S\.\s*\d)\p{Lu}/u.test(inner) && !inner.includes(";")) {
      const preview = m[0].length > 80 ? m[0].slice(0, 80) + "…)" : m[0];
      issues.push(`Use ";" to separate multiple citations: "${preview}"`);
    }
  }

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "Multiple-source citation formatting appears correct.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "Multiple source citations OK", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} parenthetical citation${issues.length === 1 ? "" : "s"} appear to use a comma instead of a semicolon between sources.`,
    applicable: issues.length, checked: issues.length, matched: 0,
    failed: issues.length, unknown: 0, found: `${issues.length} multiple-source issue(s)`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

// APA 8.12: multiple works cited in one parenthetical must appear in
// alphabetical order by author, matching References list order. Returns null
// (not a pass) when the paper has no multi-source parentheticals at all —
// multi-source citations are uncommon, so "nothing to check" and "checked and
// correct" are different findings and shouldn't share one message.
function checkCitationAlphabeticalOrder(extracted, referencesHeading) {
  const id = "citation-alphabetical-order";
  const expected = "APA requires multiple sources within one parenthetical citation to appear in alphabetical order, matching the order they appear in the References list.";
  const bodyText = getBodyText(extracted, referencesHeading);
  const issues = [];
  let applicable = 0;

  const parenRe = /\(([^()]{2,300})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const inner = m[1];
    if (!/\d{4}|n\.\s?d\./.test(inner)) continue;
    if (/\bpersonal\s+communication\b/i.test(inner)) continue;
    if (/\bas\s+cited\s+in\b/i.test(inner)) continue;

    const segs = inner.split(";").map((s) => s.trim());
    if (segs.length < 2) continue; // only multi-source parentheticals are in scope

    const parsed = segs.map(parseCitationSegment);
    if (parsed.some((p) => !p)) continue; // can't confidently parse every segment — skip rather than guess

    applicable += 1;

    const withIndex = parsed.map((p, i) => ({
      ...p,
      i,
      sortKey: normalizeName(p.lastName),
      yearNum: parseInt(p.year, 10) || 0,
    }));
    const sorted = [...withIndex].sort(
      (a, b) => a.sortKey.localeCompare(b.sortKey) || a.yearNum - b.yearNum,
    );
    const inOrder = withIndex.every((p, idx) => p.i === sorted[idx].i);

    if (!inOrder) {
      const preview = m[0].length > 200 ? m[0].slice(0, 200) + "…)" : m[0];
      const correctOrder = sorted.map((p) => p.source).join("; ");
      issues.push(`Sources out of alphabetical order: "${preview}" — correct order: (${correctOrder})`);
    }
  }

  if (applicable === 0) return null;

  if (issues.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "Multi-source citations are in alphabetical order.",
      applicable, checked: applicable, matched: applicable, failed: 0, unknown: 0,
      found: "Multi-source citations in order", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "fail", passed: false, expected, expectedText: expected,
    foundText: `${issues.length} of ${applicable} multi-source citation${applicable === 1 ? "" : "s"} appear to be out of alphabetical order.`,
    applicable, checked: applicable, matched: applicable - issues.length,
    failed: issues.length, unknown: 0, found: `${issues.length} multi-source citation(s) out of order`,
    applicableParagraphs: 0, details: issues,
    howToFix: getHowToFix(id), resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

function checkCitationYearSuffixes(extracted, referencesHeading) {
  const id = "citation-year-suffix";
  const expected = 'When citing two works by the same author in the same year, add a letter suffix: (Smith, 2020a) and (Smith, 2020b). The suffix must also appear in the reference entry.';
  const bodyText = getBodyText(extracted, referencesHeading);

  // Find all citation year suffixes in body text
  const suffixRe = /\b(\d{4})([a-z])\b/g;
  const citationSuffixes = new Map(); // "Smith-2020" → ["a", "b"]
  const parenRe = /\(([^()]{2,300})\)/g;
  let m;
  while ((m = parenRe.exec(bodyText)) !== null) {
    const inner = m[1];
    if (/\bpersonal\s+communication\b/i.test(inner)) continue;
    for (const seg of inner.split(";")) {
      const yearSuffixM = seg.match(/\b(\d{4})([a-z])\b/);
      if (!yearSuffixM) continue;
      const year = yearSuffixM[1];
      const suffix = yearSuffixM[2];
      const beforeYear = seg.slice(0, seg.search(/\b\d{4}/)).replace(/[,\s]+$/, "").trim();
      if (!beforeYear) continue;
      const key = `${beforeYear}-${year}`;
      if (!citationSuffixes.has(key)) citationSuffixes.set(key, new Set());
      citationSuffixes.get(key).add(suffix);
    }
  }

  if (citationSuffixes.size === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "No year-suffix citations detected.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No year suffixes found", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  // Build reference key set for cross-checking
  const referenceParagraphs = referencesHeading
    ? getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading).filter(looksLikeReferenceEntryStart)
    : [];
  const refKeys = new Set(
    referenceParagraphs.map((p) => {
      const k = extractReferenceKey(p.text);
      return k ? `${k.lastName}-${k.year}` : null;
    }).filter(Boolean),
  );

  const failures = [];
  const details = [];

  for (const [key, suffixSet] of citationSuffixes) {
    for (const suffix of suffixSet) {
      const fullKey = `${key}${suffix}`;
      // Check if a reference entry with this year+suffix exists
      if (refKeys.size > 0 && !refKeys.has(fullKey)) {
        failures.push(key);
        details.push(`Citation suffix "${key}${suffix}" has no matching reference entry — add a reference with year "${key.split("-")[1]}${suffix}".`);
      }
    }
  }

  const total = citationSuffixes.size;
  const status = failures.length > 0 ? "fail" : "pass";

  return {
    id, status, passed: status === "pass", expected, expectedText: expected,
    foundText:
      status === "pass"
        ? `Year-suffix citations detected and reference entries appear to match.`
        : `${failures.length} year-suffix citation${failures.length === 1 ? "" : "s"} appear to have no matching reference entry.`,
    applicable: total, checked: total, matched: total - failures.length,
    failed: failures.length, unknown: 0,
    found: status === "pass" ? "Year suffixes matched" : `${failures.length} suffix(es) unmatched`,
    applicableParagraphs: 0, details,
    howToFix: status === "fail" ? getHowToFix(id) : [], resources: [],
  };
}

// Detects secondary citations ("as cited in") and returns them as "review" warnings.
function checkSecondaryCitations(extracted, referencesHeading) {
  const id = "secondary-citations";
  const expected = 'APA discourages secondary citations ("as cited in"). Locate the original source when possible.';
  const bodyText = getBodyText(extracted, referencesHeading);
  const re = /\bas\s+cited\s+in\b[^)]{0,100}/gi;
  const found = [];
  let m;
  while ((m = re.exec(bodyText)) !== null) {
    found.push(bodyText.slice(m.index, m.index + Math.min(80, m[0].length + 20)).trim());
  }

  if (found.length === 0) {
    return {
      id, status: "pass", passed: true, expected, expectedText: expected,
      foundText: "No secondary citations detected.",
      applicable: 0, checked: 0, matched: 0, failed: 0, unknown: 0,
      found: "No secondary citations", applicableParagraphs: 0, details: [], howToFix: [], resources: [],
    };
  }

  return {
    id, status: "review", passed: false, expected, expectedText: expected,
    foundText: `${found.length} secondary citation${found.length === 1 ? "" : "s"} ("as cited in") detected. APA discourages these — try to find and cite the original source.`,
    applicable: found.length, checked: found.length, matched: 0,
    failed: 0, unknown: found.length,
    found: `${found.length} secondary citation(s)`,
    applicableParagraphs: 0,
    details: found.map((s) => `Secondary citation: "…${s}…"`),
    howToFix: [], resources: [APA_IN_TEXT_FORMAT_RESOURCE],
  };
}

// ─── Reference entry language and APA 6 leftovers (German, ADR 0004) ────────

// The Reference entries as line groups, with their text joined by "\n" so an
// offset into the joined text maps back onto one line of the Pasted text.
function getReferenceEntryLines(extracted, referencesHeading) {
  const groups = groupReferenceEntries(getReferenceEntryParagraphs(extracted.paragraphs, referencesHeading));
  return groups.map((lines) => ({ lines, text: lines.map((p) => p.text).join("\n") }));
}

// A Finding at `index`/`length` in an entry's joined text. A span that runs
// over a line break is cut at the end of its first line.
function findingInEntry(id, kind, entry, index, length) {
  let offset = 0;
  for (const line of entry.lines) {
    if (index <= offset + line.text.length) {
      const inLine = index - offset;
      return findingInParagraph(id, kind, line, inLine, Math.min(length, line.text.length - inLine));
    }
    offset += line.text.length + 1;
  }
  throw new Error(`Offset ${index} is outside the Reference entry`);
}

// Result of a Reference entry Rule that reads its card text from de.js.
function finishEntryRule(id, entries, flaggedEntries, findings) {
  const card = ruleText(id).card;
  const firstLines = entries.map((entry) => entry.lines[0]);
  const failures = flaggedEntries.map((entry) => entry.lines[0]);
  const details = flaggedEntries.map((entry) => `„${entry.text.length > 80 ? entry.text.slice(0, 80) + "…" : entry.text}“`);
  const foundText = failures.length > 0 ? card.foundFail(failures.length) : card.foundPass;
  return {
    ...finishCheck(id, card.expected, foundText, firstLines, failures, [], details, getHowToFix(id), []),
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

// ─── Heading checks (numbered section headings) ──────────────────────────────

// Minor words that may stay lowercase in Title Case (except as the first word).
// True when every major word in the heading text starts with a capital letter.
// Numbered content headings (excludes the References heading and any heading after it).
// listMode ("body" | "referenceList") applies only when the Pasted text has no
// Reference list heading. When it does apply, the student has said what the
// Pasted text is, so the References page Rule (and, for a bare Reference list,
// the In-text citations Rule) would only be noise and is left out.
function checkApaFormatting(extracted, { listMode } = {}) {
  const hasReferenceListHeading = findReferenceListHeading(extracted.paragraphs) !== null;
  const listModeApplies = !hasReferenceListHeading && (listMode === "body" || listMode === "referenceList");
  const referencesHeading = findReferencesHeadingNearEnd(extracted.paragraphs, listModeApplies ? listMode : undefined);

  const bodyText = extracted.paragraphs
    .filter((p) => p.role !== "blank" && (!referencesHeading || p.index < referencesHeading.index))
    .map((p) => p.text)
    .join(" ");
  const hasCitations = extractInlineCitationKeys(bodyText).length > 0;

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
      checkReferenceItalics(extracted, referencesHeading),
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
  checkReferencesPage,
  checkReferenceCompleteness,
  checkInlineCitations,
  checkUncitedReferences,
  checkUnmatchedCitations,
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
  checkReferenceItalics,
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
  checkCitationMultipleSources,
  checkCitationYearSuffixes,
  checkReferenceAbbreviationConvention,
  checkReferencePublisherLocation,
  checkReferenceAccessPhrase,
};
