// Every Rule has German text in src/strings/de.js, and every `rules` entry there
// belongs to a Rule that exists. The sample below is built so that every Rule
// runs (including the conditional ones: Citation alphabetical order needs a
// citation with several sources, Citation title format a Reference entry with
// no author); „reference-link-verification“ comes from checkLinks().

const test = require("node:test");
const assert = require("node:assert/strict");
const { check, checkLinks } = require("../src/check");
const { rules } = require("../src/strings/de");

const SAMPLE = [
  "Schlaf und Gedächtnis",
  "Schlaf festigt Erinnerungen (Weber, 2019; Müller & Schmidt, 2020).",
  "Viele schlafen zu wenig (Schlafmangel bei Studierenden, 2021).",
  "Literaturverzeichnis",
  "Müller, A., & Schmidt, B. (2020). Schlaf und Gedächtnis. Zeitschrift für Psychologie, 12(3), 45–67. https://doi.org/10.1000/xyz123",
  "Schlafmangel bei Studierenden. (2021). Psychologie Heute, 48(3), 12–15.",
  "Weber, C. (2019). Träume. Hogrefe.",
].join("\n");

function ruleIdsOf(text) {
  const ids = [
    ...check(text).rules.map((rule) => rule.id),
    ...check(text, "body").rules.map((rule) => rule.id),
    checkLinks(text, undefined, { online: true, results: [] }).id,
  ];
  return [...new Set(ids)].sort();
}

test("every Rule check() and checkLinks() return has an entry in the German string table", () => {
  const missing = ruleIdsOf(SAMPLE).filter((id) => !Object.hasOwn(rules, id));
  assert.deepEqual(missing, [], "Rule ids with no `rules` entry in src/strings/de.js");
});

test("every `rules` entry in the German string table belongs to a Rule that runs", () => {
  const ids = ruleIdsOf(SAMPLE);
  const orphans = Object.keys(rules).filter((id) => !ids.includes(id));
  assert.deepEqual(orphans, [], "`rules` entries in src/strings/de.js with no Rule (renamed or removed?)");
});

test("every `rules` entry has a German name and a known category", () => {
  for (const [id, entry] of Object.entries(rules)) {
    assert.equal(typeof entry.name, "string", `${id}: name`);
    assert.ok(["citations", "references", "other"].includes(entry.category), `${id}: category ${entry.category}`);
  }
});
