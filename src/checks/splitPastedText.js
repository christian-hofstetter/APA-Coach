// Splits Pasted text into the paragraph list the Rules read.
//
// Pasted text is plain (ADR 0005): there are no Word styles, runs or hyperlinks,
// so a paragraph's role is inferred from its text alone. Only the paragraph-role
// logic that still applies to plain text is kept from the old .docx extraction.

function isTitleCaseWord(word) {
  if (!/[A-Za-z]/.test(word)) {
    return true;
  }

  return /^[A-Z][a-z0-9'’-]*$/.test(word) || /^[A-Z0-9]+$/.test(word);
}

function isLikelyHeadingText(text) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 80 || /[.!?;:]$/.test(trimmed)) {
    return false;
  }

  const words = trimmed.split(/\s+/);
  if (words.length > 10) {
    return false;
  }

  const titleCaseWords = words.filter(isTitleCaseWord).length;
  return titleCaseWords / words.length >= 0.8;
}

// Parses a leading section number such as "1", "3.1", or "3.1.1" off a heading.
function parseHeadingNumber(text) {
  const m = (text || "").trim().match(/^(\d+(?:\.\d+)*)\s+([A-ZÀ-Ÿ].*)$/);
  if (!m) return null;
  return { numbering: m[1], level: m[1].split(".").length, headingText: m[2].trim() };
}

// A numbered heading is a short, capitalized line beginning with a section number
// and lacking terminal sentence punctuation.
function isNumberedHeadingText(text) {
  const info = parseHeadingNumber(text);
  if (!info) return false;
  const rest = info.headingText;
  if (rest.length === 0 || rest.length > 100) return false;
  if (/[.!?;]$/.test(rest)) return false;
  if (rest.split(/\s+/).length > 16) return false;
  return true;
}

function classifyParagraph(text) {
  if (text.trim().length === 0) return "blank";
  if (isLikelyHeadingText(text) || isNumberedHeadingText(text)) return "heading";
  return "body";
}

// Each line of the Pasted text is one paragraph (Word puts one paragraph per line
// on the plain-text clipboard). `start` is the paragraph's character offset into
// the Pasted text, for later Finding positions.
function splitPastedText(text) {
  const paragraphs = [];
  const lineRe = /[^\r\n]*(?:\r\n|\r|\n|$)/g;
  let match;
  let index = 0;
  while ((match = lineRe.exec(text)) !== null && match.index < text.length) {
    const line = match[0].replace(/(?:\r\n|\r|\n)$/, "");
    index += 1;
    const paragraph = {
      index,
      start: match.index,
      text: line,
      role: classifyParagraph(line),
      runs: [],
      hyperlinkUrls: [],
    };
    if (paragraph.role === "heading") {
      const headingNumber = parseHeadingNumber(line);
      if (headingNumber) {
        paragraph.headingNumber = headingNumber.numbering;
        paragraph.headingLevel = headingNumber.level;
        paragraph.headingTextOnly = headingNumber.headingText;
      }
    }
    paragraphs.push(paragraph);
  }
  return paragraphs;
}

module.exports = { splitPastedText };
