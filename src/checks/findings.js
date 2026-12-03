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

function resolve(value, text, context) {
  return typeof value === "function" ? value(text, context) : value;
}

// paragraph: one entry of extracted.paragraphs (it carries `.start`).
// index/length: the flagged span's position inside paragraph.text.
// context: optional Rule-specific detail, passed to the string table's text
// functions as their second argument (e.g. the sources in corrected order).
function findingInParagraph(ruleId, kind, paragraph, index, length, context) {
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
    message: resolve(texts.message, text, context),
    howToFix: resolve(texts.howToFix, text, context),
    example: resolve(texts.example, text, context),
  };
}

// All Findings of a CheckResult's Rules in text order, for the Annotated view.
function sortFindings(findings) {
  return [...findings].sort((a, b) => a.start - b.start || a.end - b.end || a.ruleId.localeCompare(b.ruleId));
}

module.exports = { findingInParagraph, sortFindings };
