// Sentence case of English titles (APA 7): only the first word, the first word
// after a colon and proper nouns are capitalised. Used by the Rule
// "reference-title-capitalization" and by its Finding examples in
// src/strings/de.js.

// Strips quotes, brackets and trailing punctuation around a title word.
function bareWord(word) {
  return word.replace(/^["“„'‘([\-–—]+|["“”'’)\].,!?;:]+$/gu, "");
}

// A word that may stay capitalised in sentence case wherever it stands:
// acronyms („IBM“, „SPSS“, „COVID-19“) and words with a capital inside
// („ChatGPT“, „McDonald“).
function keepsOwnCapitals(bare) {
  return (bare.length > 1 && bare === bare.toUpperCase()) || /^\p{L}+\p{Lu}/u.test(bare);
}

// The title's words, each marked as a position where sentence case
// capitalises: the first word, the first word after a colon or dash, and a
// word after the end of a sentence („? “, „. “ inside the title).
function titleWords(title) {
  const words = [];
  let capitalisedPosition = true;
  for (const match of title.matchAll(/\S+/gu)) {
    words.push({ word: match[0], index: match.index, capitalisedPosition });
    capitalisedPosition = /[:—?!.]["”’)\]]*$/u.test(match[0]);
  }
  return words;
}

// Title Case capitalises every major word, giving runs of capitalised words;
// sentence case capitalises only scattered words (proper nouns), so two
// capitalised words in a row outside a capitalised position are the signal.
function hasTitleCase(title) {
  let run = 0;
  for (const { word, capitalisedPosition } of titleWords(title)) {
    const bare = bareWord(word);
    if (capitalisedPosition || keepsOwnCapitals(bare) || !/^\p{Lu}/u.test(bare)) {
      run = 0;
      continue;
    }
    run += 1;
    if (run >= 2) return true;
  }
  return false;
}

// The first word of a subtitle (after a colon) starts lowercase.
function hasLowercaseSubtitle(title) {
  return titleWords(title).some(({ word, capitalisedPosition }, i) => i > 0 && capitalisedPosition && /^\p{Ll}/u.test(bareWord(word)));
}

// The title in sentence case, for a Finding's corrected example. Proper nouns
// are lowercased too; the Finding's how-to-fix note says they stay capitalised.
function toSentenceCase(title) {
  let result = title;
  for (const { word, index, capitalisedPosition } of titleWords(title)) {
    const bare = bareWord(word);
    if (!bare || keepsOwnCapitals(bare)) continue;
    const letterIndex = index + word.indexOf(bare);
    const letter = result[letterIndex];
    const fixed = capitalisedPosition ? letter.toUpperCase() : letter.toLowerCase();
    result = result.slice(0, letterIndex) + fixed + result.slice(letterIndex + 1);
  }
  return result;
}

module.exports = { hasTitleCase, hasLowercaseSubtitle, toSentenceCase };
