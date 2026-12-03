// Findings: the places in the Pasted text where a Rule fails or needs review.
//
// A Finding is
//   { ruleId, kind, start, end, text, message, howToFix, example }
//   ruleId    the stable id of the Rule that made it
//   kind      which of the Rule's Finding texts applies (a Rule may flag
//             several kinds of mistake; see `findings` in src/strings/de.js)
//   start/end character offsets into the Pasted text passed to check(),
//             end exclusive, so text === pastedText.slice(start, end)
//   text      the flagged span
//   message   German explanation of what is wrong at this spot
//   howToFix  German note on how to fix it
//   example   German corrected example
//
// Rules build Findings with findingInParagraph(), which turns an offset inside a
// paragraph into an offset into the Pasted text, and reads the German text from
// the string table entry rules[ruleId].findings[kind].

const { ruleText } = require("../strings/de");

function resolve(value, text, data) {
  return typeof value === "function" ? value(text, data) : value;
}

// paragraph: one entry of extracted.paragraphs (it carries `.start`).
// index/length: the flagged span's position inside paragraph.text.
// data: optional extra values the string table functions receive as their
// second argument, e.g. the entry an out-of-order entry belongs before.
function findingInParagraph(ruleId, kind, paragraph, index, length, data) {
  const texts = ruleText(ruleId).findings?.[kind];
  if (!texts) throw new Error(`No Finding text for ${ruleId}/${kind} in src/strings/de.js`);
  const start = paragraph.start + index;
  const text = paragraph.text.slice(index, index + length);
  return {
    ruleId,
    kind,
    start,
    end: start + length,
    text,
    message: resolve(texts.message, text, data),
    howToFix: resolve(texts.howToFix, text, data),
    example: resolve(texts.example, text, data),
  };
}

// A Finding in a Reference entry that may span several lines of the Pasted text.
// entry: a merged Reference entry (its `segments` say which part of entry.text
// came from which original paragraph). index/length locate the span inside
// entry.text; a span running past the end of a line is cut at that line's end,
// so the Finding still maps exactly onto the Pasted text.
function findingInEntry(ruleId, kind, entry, index, length, data) {
  const segments = entry.segments ?? [{ mergedStart: 0, paragraph: entry, paraStart: 0, length: entry.text.length }];
  const segment = segments.find((s) => index >= s.mergedStart && index < s.mergedStart + s.length) ?? segments[0];
  const offset = index - segment.mergedStart;
  const clamped = Math.max(0, Math.min(length, segment.length - offset));
  return findingInParagraph(ruleId, kind, segment.paragraph, segment.paraStart + offset, clamped, data);
}

// All Findings of a CheckResult's Rules in text order, for the Annotated view.
function sortFindings(findings) {
  return [...findings].sort((a, b) => a.start - b.start || a.end - b.end || a.ruleId.localeCompare(b.ruleId));
}

module.exports = { findingInParagraph, findingInEntry, sortFindings };
