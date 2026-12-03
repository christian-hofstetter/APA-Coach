// „Links prüfen“ (ticket #14): which DOIs and URLs go to the Rust lookup, and
// how its verdicts become Findings on the Reference entries. The lookup itself
// (network, Crossref, the verdict function) is Rust and tested with cargo test;
// here its results are given as plain data.
const test = require("node:test");
const assert = require("node:assert/strict");
const { linkTargets, checkLinks } = require("../src/check");

const DOI_ENTRY = "Müller, A., & Schäfer, B. (2020). Schlaf und Gedächtnis im Studium. Zeitschrift für Psychologie, 228(3), 1–12. https://doi.org/10.1026/2151-2604/a000400";
const URL_ENTRY = "Statistisches Bundesamt. (2021). Bildung in Zahlen. https://www.destatis.de/DE/Themen/bildung.html";
const PRINT_ENTRY = "Zimbardo, P. G., & Gerrig, R. J. (2008). Psychologie (18. Aufl.). Pearson Studium.";

const TEXT = [
  "Schlaf hilft beim Lernen (Müller & Schäfer, 2020), siehe auch https://example.org/blog.",
  "",
  "Literaturverzeichnis",
  DOI_ENTRY,
  URL_ENTRY,
  PRINT_ENTRY,
].join("\n");

const DOI = "10.1026/2151-2604/a000400";
const URL = "https://www.destatis.de/DE/Themen/bildung.html";
const MATCHING_WORK = { title: "Schlaf und Gedächtnis im Studium", authorFamily: "Müller", year: "2020" };

const lookup = (results, online = true) => ({ online, results });
const doiResult = (verdict, crossref = null) => ({ kind: "doi", value: DOI, verdict, crossref });
const urlResult = (verdict) => ({ kind: "url", value: URL, verdict, crossref: null });
const spans = (text, rule) => rule.findings.map(({ start, end }) => text.slice(start, end));

test("only the DOIs and URLs of the Reference list are sent, never the Body text", () => {
  assert.deepEqual(linkTargets(TEXT), [
    { kind: "doi", value: DOI },
    { kind: "url", value: URL },
  ]);
});

test("Pasted text marked as Fließtext sends nothing", () => {
  assert.deepEqual(linkTargets("Siehe https://doi.org/10.1000/xyz123 (Müller, 2020).", "body"), []);
});

test("a DOI whose Crossref record matches and a live URL pass without Findings", () => {
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("ok", MATCHING_WORK), urlResult("ok")]));
  assert.equal(rule.id, "reference-link-verification");
  assert.equal(rule.status, "pass");
  assert.deepEqual(rule.findings, []);
});

test("a Crossref title mismatch is a review Finding on that entry's DOI", () => {
  const work = { title: "Attention and effort in visual search", authorFamily: "Müller", year: "2020" };
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("ok", work), urlResult("ok")]));
  assert.equal(rule.status, "review");
  assert.deepEqual(spans(TEXT, rule), ["https://doi.org/10.1026/2151-2604/a000400"]);
  const [finding] = rule.findings;
  assert.equal(finding.kind, "doi-mismatch");
  assert.match(finding.message, /Crossref/);
  assert.match(finding.message, /Attention and effort in visual search/);
  assert.match(finding.message, /Titel/);
});

test("a Crossref year or author mismatch names what differs", () => {
  const work = { title: MATCHING_WORK.title, authorFamily: "Schmidt", year: "2018" };
  const [finding] = checkLinks(TEXT, undefined, lookup([doiResult("ok", work), urlResult("ok")])).findings;
  assert.match(finding.message, /Autor/);
  assert.match(finding.message, /Jahr/);
  assert.doesNotMatch(finding.message, /Titel/);
});

test("a DOI that Crossref does not know is a Finding", () => {
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("dead"), urlResult("ok")]));
  assert.equal(rule.status, "fail");
  assert.deepEqual(rule.findings.map((f) => f.kind), ["doi-not-found"]);
  assert.deepEqual(spans(TEXT, rule), ["https://doi.org/10.1026/2151-2604/a000400"]);
});

test("a dead URL is a Finding at the URL", () => {
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("ok", MATCHING_WORK), urlResult("dead")]));
  assert.equal(rule.status, "fail");
  assert.deepEqual(rule.findings.map((f) => f.kind), ["url-dead"]);
  assert.deepEqual(spans(TEXT, rule), [URL]);
  assert.match(rule.findings[0].message, /nicht erreichbar|existiert nicht/);
});

test("a URL that could not be verified is reported but is not a Finding", () => {
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("ok", MATCHING_WORK), urlResult("unverifiable")]));
  assert.deepEqual(rule.findings, []);
  assert.match(rule.foundText, /konnte nicht geprüft werden/);
  assert.equal(rule.missingItems.length, 1);
});

test("offline, the Rule reports that nothing could be verified instead of failing", () => {
  const rule = checkLinks(TEXT, undefined, lookup([doiResult("unverifiable"), urlResult("unverifiable")], false));
  assert.equal(rule.status, "skipped");
  assert.deepEqual(rule.findings, []);
  assert.match(rule.foundText, /Internetverbindung/);
});

test("a Reference list without DOIs or URLs reports that there was nothing to check", () => {
  const text = `Literaturverzeichnis\n${PRINT_ENTRY}`;
  assert.deepEqual(linkTargets(text), []);
  const rule = checkLinks(text, undefined, lookup([]));
  assert.equal(rule.status, "skipped");
  assert.deepEqual(rule.findings, []);
});
