import React, { useId, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import apaCoachLogoUrl from "../../apa-coach-logo.svg";
import packageInfo from "../../package.json";
import { checkPastedText, hasReferenceListHeading, verifyLinks } from "./apaBrowser.js";
import { ui, categories, categoryOrder, ruleText } from "../strings/de.js";
import { AboutBox } from "./AboutBox.jsx";
import "./styles.css";

const VERSION = packageInfo.version;

// The Report's sections, one per Rule status, in display order. `numbered`:
// the Rules a student must act on get a per-category number. `backToTop`:
// the last sections end with a link back up.
const STATUS_GROUPS = [
  { status: "fail", numbered: true, backToTop: false },
  { status: "warn", numbered: true, backToTop: false },
  { status: "review", numbered: false, backToTop: false },
  { status: "pass", numbered: false, backToTop: true },
  { status: "skipped", numbered: false, backToTop: true },
];

const STATUS_ORDER = Object.fromEntries(STATUS_GROUPS.map(({ status }, i) => [status, i]));

// A Rule's category key ("citations", "references", "other"), from the string table.
function categoryOf(rule) {
  return ruleText(rule.id).category;
}

function getCategoryLinksForStatuses(rules, statuses) {
  const groups = new Map();
  for (const rule of rules) {
    if (!statuses.includes(rule.status)) continue;
    const cat = categoryOf(rule);
    if (!groups.has(cat)) groups.set(cat, { count: 0, primaryStatus: rule.status });
    const g = groups.get(cat);
    g.count++;
    if (STATUS_ORDER[rule.status] < STATUS_ORDER[g.primaryStatus]) g.primaryStatus = rule.status;
  }
  const links = [];
  for (const cat of categoryOrder) {
    if (groups.has(cat)) {
      const { count, primaryStatus } = groups.get(cat);
      links.push({ key: cat, label: categories[cat], count, href: `#${primaryStatus}-${cat}` });
    }
  }
  return links;
}

// Assigns a stable per-category number to every fail/warn Rule, in the fixed
// order checkApaFormatting emits them, so "Literaturverzeichnis · 10" always
// refers to the same Rule for a given Pasted text. Pass/review/skipped Rules
// are not numbered; they aren't things a student needs to act on.
function computeRuleNumbers(rules) {
  const counters = new Map();
  const numbers = new Map();
  for (const rule of rules) {
    if (!STATUS_GROUPS.some((group) => group.numbered && group.status === rule.status)) continue;
    const cat = categoryOf(rule);
    const next = (counters.get(cat) ?? 0) + 1;
    counters.set(cat, next);
    numbers.set(rule.id, { category: categories[cat], number: next });
  }
  return numbers;
}

function RuleList({ rules, status, ruleNumbers }) {
  const grouped = useMemo(() => {
    const groups = new Map();
    for (const rule of rules) {
      const cat = categoryOf(rule);
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(rule);
    }
    const ordered = [];
    for (const cat of categoryOrder) {
      if (groups.has(cat)) ordered.push({ key: cat, label: categories[cat], rules: groups.get(cat) });
    }
    return ordered;
  }, [rules]);

  return (
    <>
      {grouped.map(({ key, label, rules: catRules }) => (
        <React.Fragment key={key}>
          <div id={`${status}-${key}`} className="check-category-label">
            <span>{label}</span>
            <a href="#top" className="check-category-top">{ui.backToTop}</a>
          </div>
          {catRules.map((rule) => (
            <RuleCard key={rule.id} rule={rule} ruleNumber={ruleNumbers?.get(rule.id)} />
          ))}
        </React.Fragment>
      ))}
    </>
  );
}

function SummaryCell({ label, links, colorClass }) {
  return (
    <div className={`summary-cell summary-cell--${colorClass}`}>
      <dt>{label}</dt>
      <dd>
        {links.length === 0 ? (
          <span className="summary-cell-zero">—</span>
        ) : (
          <ul className="summary-cat-links" role="list">
            {links.map(({ key, label: catLabel, count, href }) => (
              <li key={key}>
                <a href={href} className="summary-cat-link">
                  <span className="summary-cat-name">{catLabel}</span>
                  <span className="summary-cat-count">{count}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </dd>
    </div>
  );
}

function Summary({ report }) {
  const { rules, summary } = report;
  const { failed, warn, review } = summary;
  const failedCount = failed + warn;
  const isReady = failedCount === 0;

  const failLinks = useMemo(() => getCategoryLinksForStatuses(rules, ["fail", "warn"]), [rules]);
  const reviewLinks = useMemo(() => getCategoryLinksForStatuses(rules, ["review"]), [rules]);
  const passLinks = useMemo(() => getCategoryLinksForStatuses(rules, ["pass"]), [rules]);

  return (
    <section className="summary" aria-labelledby="summary-heading">
      <div>
        <p className="eyebrow">{ui.summaryEyebrow}</p>
        <h2 id="summary-heading">
          {isReady ? ui.summaryReady : ui.summaryFailedRules(failedCount)}
        </h2>
        <p className="summary-copy">
          {isReady && review > 0
            ? ui.summaryToReview(review)
            : ui.summaryRulesChecked(summary.totalRules)}
        </p>
      </div>
      <dl className="summary-grid" aria-label={ui.summaryTotalsLabel}>
        <SummaryCell label={ui.groups.fail.heading} links={failLinks} colorClass="fail" />
        <SummaryCell label={ui.groups.review.heading} links={reviewLinks} colorClass="review" />
        <SummaryCell label={ui.groups.pass.heading} links={passLinks} colorClass="pass" />
      </dl>
    </section>
  );
}

const ITEMS_PREVIEW_COUNT = 5;

// A how-to-fix step shown as a note below the steps. "Note:" covers how-to-fix
// text that its Rule port ticket has not translated yet.
function isFixNote(step) {
  return /^(Hinweis|Note):/.test(step);
}

// Renders the inline marks of a string-table example line:
// *kursiv*, [[Zitation]], [[!markierte Zitation]], ==markierter Text==.
function renderExampleText(text) {
  const parts = text.split(/(\*[^*]+\*|\[\[!?[^\]]+\]\]|==[^=]+==)/);
  return parts.map((part, i) => {
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith("[[!")) return <span key={i} className="citation-inline citation-inline--highlighted">{part.slice(3, -2)}</span>;
    if (part.startsWith("[[")) return <span key={i} className="citation-inline">{part.slice(2, -2)}</span>;
    if (/^==[^=]+==$/.test(part)) return <span key={i} className="citation-ref-entry--highlighted">{part.slice(2, -2)}</span>;
    return part;
  });
}

const EXAMPLE_LINE_CLASS = {
  body: "citation-body-text",
  ref: "citation-ref-entry",
};

function ExampleLine({ line }) {
  if (line.kind === "divider") return <div className="citation-divider" />;
  if (line.kind === "missing") return <p className="citation-ref-missing">{line.text}</p>;
  const base = EXAMPLE_LINE_CLASS[line.kind];
  const className = line.highlighted ? `${base} ${base}--highlighted` : base;
  return <p className={className}>{renderExampleText(line.text)}</p>;
}

function ExampleColumn({ side, variant }) {
  return (
    <div className="citation-example-col">
      <span className={`citation-example-tag citation-example-tag--${variant}`}>{side.tag}</span>
      <div className="citation-example-page">
        {side.lines.map((line, i) => <ExampleLine key={i} line={line} />)}
      </div>
    </div>
  );
}

function RuleExample({ example }) {
  return (
    <div className="citation-example">
      <p className="citation-example-label">{example.label}</p>
      <div className="citation-example-demo">
        <ExampleColumn side={example.wrong} variant="wrong" />
        <ExampleColumn side={example.right} variant="right" />
      </div>
    </div>
  );
}

function RuleCard({ rule, ruleNumber }) {
  const fixId = useId();
  const itemsId = useId();
  const [open, setOpen] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const text = ruleText(rule.id);
  const hasFixes = rule.howToFix && rule.howToFix.length > 0;
  const hasResources = rule.resources && rule.resources.length > 0;
  const allItems = rule.missingItems || [];
  const hasMoreItems = allItems.length > ITEMS_PREVIEW_COUNT;
  const visibleItems = hasMoreItems && !itemsOpen ? allItems.slice(0, ITEMS_PREVIEW_COUNT) : allItems;

  return (
    <article className={`check-card ${rule.status}`}>
      <div className="check-header">
        <span className="status-badge">{ui.statusLabel[rule.status] ?? rule.status}</span>
        {ruleNumber ? (
          <span className="rule-number" title={ui.ruleNumberTitle(ruleNumber.category, ruleNumber.number)}>
            {ruleNumber.category} &middot; {ruleNumber.number}
          </span>
        ) : null}
        <h3>{text.name}</h3>
      </div>
      <p className="found">{rule.foundText || rule.found}</p>
      <p className="expected">{rule.expectedText || rule.expected}</p>
      {rule.expectedItems && rule.expectedItems.length > 0 ? (
        <ul className="expected-items">
          {rule.expectedItems.map((item, i) => {
            const text = typeof item === "string" ? item : item.text;
            const sub = typeof item === "object" && item.sub;
            const parts = text.split(/\*([^*]+)\*/);
            const content = parts.map((part, j) => j % 2 === 1 ? <em key={j}>{part}</em> : part);
            return <li key={i} className={sub ? "expected-item-sub" : undefined}>{content}</li>;
          })}
        </ul>
      ) : null}
      {hasFixes ? (
        <div className="fixes">
          {text.example ? <RuleExample example={text.example} /> : null}
          {allItems.length > 0 ? (
            <div className="missing-items">
              <p className="missing-items-label">{rule.missingItemsLabel}</p>
              <ul>
                {visibleItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
              {hasMoreItems ? (
                <button
                  className="fix-toggle"
                  type="button"
                  aria-expanded={itemsOpen}
                  aria-controls={itemsId}
                  onClick={() => setItemsOpen((v) => !v)}
                >
                  {itemsOpen ? ui.showFewerItems : ui.showAllItems(allItems.length)}
                </button>
              ) : null}
            </div>
          ) : null}
          <button
            className="fix-toggle"
            type="button"
            aria-expanded={open}
            aria-controls={fixId}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? ui.hideHowToFix : ui.showHowToFix}
          </button>
          <div id={fixId} hidden={!open}>
            <ol>
              {rule.howToFix.filter((s) => !isFixNote(s)).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {rule.howToFix.filter(isFixNote).map((note) => (
              <p key={note} className="fix-note"><em>{note}</em></p>
            ))}
            {hasResources ? (
              <div className="check-resources">
                <h4>{ui.moreHelp}</h4>
                {/* Text, not links: the desktop window opens no web pages (ADR 0002). */}
                <ul>
                  {rule.resources.map((resource) => (
                    <li key={resource.url}>
                      {resource.label}
                      <br />
                      <span className="about-url">{resource.url}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}

// Cuts the Pasted text at every Finding boundary. Each segment lists the
// Findings that cover it, so overlapping Findings of different Rules stay
// clickable.
function segmentText(text, findings) {
  const bounds = new Set([0, text.length]);
  for (const finding of findings) {
    bounds.add(finding.start);
    bounds.add(finding.end);
  }
  const sorted = [...bounds].filter((b) => b >= 0 && b <= text.length).sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    const covering = findings.filter((f) => f.start <= start && f.end >= end);
    segments.push({ start, end, findings: covering });
  }
  return segments;
}

const findingKey = (finding) => `${finding.ruleId}-${finding.start}-${finding.end}`;

// What a Finding says: the message, how to fix it and the corrected example.
// Shared by the clicked-Finding panel and the PDF notes.
function FindingBody({ finding }) {
  return (
    <>
      <p>{finding.message}</p>
      <p><strong>{ui.findingHowToFixLabel}</strong> {finding.howToFix}</p>
      {finding.example ? (
        <p><strong>{ui.findingExampleLabel}</strong> <span className="finding-example">{finding.example}</span></p>
      ) : null}
    </>
  );
}

function FindingDetails({ findings, onClose }) {
  return (
    <div className="finding-details" role="region" aria-live="polite" aria-label={ui.annotatedViewHeading}>
      {findings.map((finding) => (
        <article key={findingKey(finding)} className="finding-detail">
          <h3>{ruleText(finding.ruleId).name}</h3>
          <p className="finding-text"><mark>{finding.text}</mark></p>
          <FindingBody finding={finding} />
        </article>
      ))}
      <button className="fix-toggle" type="button" onClick={onClose}>{ui.closeFinding}</button>
    </div>
  );
}

// The numbered explanation of every Finding, shown only in the PDF, where
// highlights cannot be clicked. Numbers follow text order and match the
// superscript after each highlight.
function FindingNotes({ findings }) {
  if (findings.length === 0) return null;
  return (
    <section className="finding-notes print-only" aria-hidden="true">
      <h3>{ui.findingNotesHeading}</h3>
      <ol>
        {findings.map((finding) => (
          <li key={findingKey(finding)}>
            <strong>{ruleText(finding.ruleId).name}:</strong> <mark>{finding.text}</mark>
            <FindingBody finding={finding} />
          </li>
        ))}
      </ol>
    </section>
  );
}

// The Annotated view: the read-only Pasted text with every Finding highlighted.
function AnnotatedView({ text, findings }) {
  const [selected, setSelected] = useState([]);
  const segments = useMemo(() => segmentText(text, findings), [text, findings]);
  // Note number of each Finding in the PDF, placed after its last segment.
  const noteNumbersEndingAt = useMemo(() => {
    const byEnd = new Map();
    findings.forEach((finding, i) => {
      if (!byEnd.has(finding.end)) byEnd.set(finding.end, []);
      byEnd.get(finding.end).push(i + 1);
    });
    return byEnd;
  }, [findings]);

  return (
    <section className="annotated-view" aria-labelledby="annotated-heading">
      <h2 id="annotated-heading">{ui.annotatedViewHeading}</h2>
      <p className="annotated-hint">{ui.annotatedViewHint(findings.length)}</p>
      <div className="annotated-text">
        {segments.map((segment) => {
          const part = text.slice(segment.start, segment.end);
          if (segment.findings.length === 0) return <React.Fragment key={segment.start}>{part}</React.Fragment>;
          const isActive = segment.findings.some((f) => selected.includes(f));
          const noteNumbers = noteNumbersEndingAt.get(segment.end);
          return (
            <React.Fragment key={segment.start}>
              <mark
                className={isActive ? "finding-mark finding-mark--active" : "finding-mark"}
                role="button"
                tabIndex={0}
                aria-pressed={isActive}
                data-start={segment.start}
                data-end={segment.end}
                onClick={() => setSelected(segment.findings)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelected(segment.findings);
                  }
                }}
              >
                {part}
              </mark>
              {noteNumbers ? <sup className="finding-note-ref print-only" aria-hidden="true">{noteNumbers.join(",")}</sup> : null}
            </React.Fragment>
          );
        })}
      </div>
      {selected.length > 0 ? <FindingDetails findings={selected} onClose={() => setSelected([])} /> : null}
      <FindingNotes findings={findings} />
    </section>
  );
}

// „Als PDF speichern“: opens the print dialog, whose „Als PDF speichern“
// printer writes the PDF where the student chooses. The app itself writes
// nothing; the print layout lives in the @media print rules of styles.css.
// The document title becomes the suggested file name.
function saveAsPdf() {
  const originalTitle = document.title;
  document.title = ui.pdfFileName;
  window.addEventListener("afterprint", () => { document.title = originalTitle; }, { once: true });
  window.print();
}

function ResultsToolbar({ hasReport, isCheckingLinks, onEdit, onRecheck, onCheckLinks }) {
  return (
    <div className="results-toolbar">
      <button className="check-button" type="button" onClick={onEdit}>{ui.editText}</button>
      <button className="check-button" type="button" onClick={onRecheck}>{ui.recheck}</button>
      {onCheckLinks ? (
        <button
          className="check-button"
          type="button"
          onClick={onCheckLinks}
          disabled={isCheckingLinks}
          title={ui.checkLinksHint}
        >
          {isCheckingLinks ? ui.verifyingLinks : ui.checkLinks}
        </button>
      ) : null}
      <button className="check-button" type="button" onClick={saveAsPdf} disabled={!hasReport}>{ui.saveAsPdf}</button>
    </div>
  );
}

// One Report section: the Rules with one status, grouped by category.
function RuleGroup({ status, rules, ruleNumbers, backToTop }) {
  const text = ui.groups[status];
  return (
    <section id={`${status}-section`} className="check-group" aria-labelledby={`${status}-heading`}>
      <h3 id={`${status}-heading`} className="check-group-heading">{text.heading}</h3>
      {text.intro ? <p className={`${status}-intro`}>{text.intro}</p> : null}
      <RuleList rules={rules} status={status} ruleNumbers={ruleNumbers} />
      {backToTop ? <a href="#top" className="back-to-top">{ui.backToTopArrow}</a> : null}
    </section>
  );
}

function Report({ report, toolbar }) {
  const ruleNumbers = useMemo(() => computeRuleNumbers(report.rules), [report]);

  const printDate = new Date().toLocaleDateString(ui.dateLocale, { year: "numeric", month: "long", day: "numeric" });

  return (
    <main className="report" aria-live="polite">
      <div className="print-report-header" aria-hidden="true">
        <p className="print-report-title">{ui.reportTitle}</p>
        <p className="print-report-meta">{ui.reportMeta(printDate, VERSION)}</p>
      </div>
      <p className="formatting-note" role="note">{ui.formattingNotChecked}</p>
      {toolbar}
      <Summary report={report} />
      <div className="results-layout">
        <AnnotatedView text={report.text} findings={report.findings} />
        <section className="checks" aria-label={ui.rulesLabel}>
          {STATUS_GROUPS.map(({ status, numbered, backToTop }) => {
            const rules = report.rules.filter((rule) => rule.status === status);
            if (rules.length === 0) return null;
            return (
              <RuleGroup
                key={status}
                status={status}
                rules={rules}
                ruleNumbers={numbered ? ruleNumbers : undefined}
                backToTop={backToTop}
              />
            );
          })}
        </section>
      </div>
    </main>
  );
}

const LIST_MODE_OPTIONS = [
  { value: "body", label: ui.listModeBody },
  { value: "referenceList", label: ui.listModeReferenceList },
];

// Shown only when the Pasted text has no Reference list heading
// („Literaturverzeichnis", „Literatur" or „Referenzen").
function ListModeChoice({ listMode, onListModeChange }) {
  return (
    <fieldset className="list-mode-choice">
      <legend>{ui.listModeLegend}</legend>
      {LIST_MODE_OPTIONS.map((option) => (
        <label key={option.value} className="list-mode-option">
          <input
            type="radio"
            name="list-mode"
            value={option.value}
            checked={listMode === option.value}
            onChange={() => onListModeChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

function PasteBox({ text, listMode, onTextChange, onListModeChange, onCheck }) {
  const inputId = useId();
  const showListModeChoice = useMemo(
    () => text.trim().length > 0 && !hasReferenceListHeading(text),
    [text],
  );

  function handleSubmit(event) {
    event.preventDefault();
    onCheck();
  }

  return (
    <form className="paste-box" onSubmit={handleSubmit}>
      <label className="paste-label" htmlFor={inputId}>{ui.pasteLabel}</label>
      <textarea
        id={inputId}
        className="paste-input"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder={ui.pastePlaceholder}
        spellCheck={false}
      />
      {showListModeChoice ? <ListModeChoice listMode={listMode} onListModeChange={onListModeChange} /> : null}
      <button className="check-button" type="submit" disabled={text.trim().length === 0}>
        {ui.checkButton}
      </button>
    </form>
  );
}

function App() {
  const [text, setText] = useState("");
  const [listMode, setListMode] = useState(undefined);
  const [screen, setScreen] = useState("paste");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [isCheckingLinks, setIsCheckingLinks] = useState(false);
  // Bumped by every new Check, so a „Links prüfen“ answer that arrives after
  // the student moved on is dropped.
  const checkToken = useRef(0);

  // Runs the Check on the current text and shows the results screen. Used by
  // „Prüfen“ on the paste screen and by „Erneut prüfen“ on the results screen.
  // Offline: no DOI or URL is looked up here (see checkLinks).
  function runCheck() {
    ++checkToken.current;
    setScreen("results");
    setError("");
    setIsCheckingLinks(false);
    try {
      setReport(checkPastedText(text, listMode));
    } catch (checkError) {
      setReport(null);
      setError(checkError.message || ui.checkFailed);
    }
  }

  // „Links prüfen“: the only thing that touches the network, and only on click.
  async function checkLinks() {
    if (!report) return;
    const token = checkToken.current;
    setIsCheckingLinks(true);
    try {
      const withLinks = await verifyLinks(report);
      if (token === checkToken.current) setReport(withLinks);
    } finally {
      if (token === checkToken.current) setIsCheckingLinks(false);
    }
  }

  // „Text bearbeiten“: back to the paste box, with the text kept.
  function editText() {
    checkToken.current += 1;
    setIsCheckingLinks(false);
    setScreen("paste");
    setReport(null);
    setError("");
  }

  const onResultsScreen = screen === "results";

  return (
    <div id="top" className="app-shell">
      <header className="app-header">
        <div>
          <div className="brand-block">
            <img className="brand-logo" src={apaCoachLogoUrl} alt={ui.logoAlt} />
          </div>
          <h1>{ui.heading}</h1>
          <p>{ui.intro}</p>
        </div>
        {onResultsScreen ? null : (
          <PasteBox
            text={text}
            listMode={listMode}
            onTextChange={setText}
            onListModeChange={setListMode}
            onCheck={runCheck}
          />
        )}
      </header>

      {isCheckingLinks ? <p className="notice" role="status" aria-live="polite">{ui.verifyingLinks}</p> : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {onResultsScreen && !report ? (
        <ResultsToolbar onEdit={editText} onRecheck={runCheck} />
      ) : null}
      {onResultsScreen && report ? (
        <Report
          key={report.generatedAt}
          report={report}
          toolbar={
            <ResultsToolbar
              hasReport
              isCheckingLinks={isCheckingLinks}
              onEdit={editText}
              onRecheck={runCheck}
              onCheckLinks={checkLinks}
            />
          }
        />
      ) : null}
      <footer className="app-footer">
        <p>{ui.footerLicense}</p>
        <AboutBox version={VERSION} />
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
