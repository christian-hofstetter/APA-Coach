import React, { useId, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import apaCoachLogoUrl from "../../apa-coach-logo.svg";
import packageInfo from "../../package.json";
import { analyzePastedText, hasReferenceListHeading, verifyLinks } from "./apaBrowser.js";
import { ui, categories, categoryOrder, ruleText } from "../strings/de.js";
import { AboutBox } from "./AboutBox.jsx";
import "./styles.css";

const APP_INFO = {
  version: packageInfo.version,
  lastUpdated: ui.lastUpdated,
  supportEmail: "pfrank@aiuniv.edu",
  resources: [
    {
      label: "AIUS APA Guide",
      url: "https://careered.libguides.com/AIUS/APA",
    },
  ],
};

const STATUS_ORDER = {
  fail: 0,
  warn: 1,
  review: 2,
  pass: 3,
  skipped: 4,
};

// A Rule's category key ("citations", "references", "other"), from the string table.
function categoryOf(check) {
  return ruleText(check.id).category;
}

function sortChecks(checks) {
  return [...checks].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

function getCategoryLinksForStatuses(checks, statuses) {
  const groups = new Map();
  for (const check of checks) {
    if (!statuses.includes(check.status)) continue;
    const cat = categoryOf(check);
    if (!groups.has(cat)) groups.set(cat, { count: 0, primaryStatus: check.status });
    const g = groups.get(cat);
    g.count++;
    if (STATUS_ORDER[check.status] < STATUS_ORDER[g.primaryStatus]) g.primaryStatus = check.status;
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

// Assigns a stable per-category issue number to every fail/warn check, in the
// fixed order checkApaFormatting emits them — so "References · 10" always refers
// to the same check for a given document, regardless of run. Pass/review/skipped
// checks are not numbered; they aren't things a student needs to act on.
function computeIssueNumbers(allChecks) {
  const counters = new Map();
  const numbers = new Map();
  for (const check of allChecks) {
    if (check.status !== "fail" && check.status !== "warn") continue;
    const cat = categoryOf(check);
    const next = (counters.get(cat) ?? 0) + 1;
    counters.set(cat, next);
    numbers.set(check.id, { category: categories[cat], number: next });
  }
  return numbers;
}

function CheckList({ checks, status, issueNumbers }) {
  const grouped = useMemo(() => {
    const groups = new Map();
    for (const check of checks) {
      const cat = categoryOf(check);
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(check);
    }
    const ordered = [];
    for (const cat of categoryOrder) {
      if (groups.has(cat)) ordered.push({ key: cat, label: categories[cat], checks: groups.get(cat) });
    }
    return ordered;
  }, [checks]);

  return (
    <>
      {grouped.map(({ key, label, checks: catChecks }) => (
        <React.Fragment key={key}>
          <div id={`${status}-${key}`} className="check-category-label">
            <span>{label}</span>
            <a href="#top" className="check-category-top">{ui.backToTop}</a>
          </div>
          {catChecks.map((check) => (
            <CheckCard key={check.id} check={check} issueNumber={issueNumbers?.get(check.id)} />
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

function Summary({ report, checks }) {
  const { failed, warn = 0, review } = report.summary;
  const issueCount = failed + warn;
  const isReady = issueCount === 0;

  const failLinks = useMemo(() => getCategoryLinksForStatuses(checks, ["fail", "warn"]), [checks]);
  const reviewLinks = useMemo(() => getCategoryLinksForStatuses(checks, ["review"]), [checks]);
  const passLinks = useMemo(() => getCategoryLinksForStatuses(checks, ["pass"]), [checks]);

  return (
    <section className="summary" aria-labelledby="summary-heading">
      <div>
        <p className="eyebrow">{ui.summaryEyebrow}</p>
        <h2 id="summary-heading">
          {isReady ? ui.summaryReady : ui.summaryFailedRules(issueCount)}
        </h2>
        <p className="summary-copy">
          {isReady && review > 0
            ? ui.summaryToReview(review)
            : ui.summaryRulesChecked(report.summary.totalChecks)}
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

function CheckCard({ check, issueNumber }) {
  const fixId = useId();
  const itemsId = useId();
  const [open, setOpen] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const text = ruleText(check.id);
  const hasFixes = check.howToFix && check.howToFix.length > 0;
  const hasResources = check.resources && check.resources.length > 0;
  const allItems = check.missingItems || [];
  const hasMoreItems = allItems.length > ITEMS_PREVIEW_COUNT;
  const visibleItems = hasMoreItems && !itemsOpen ? allItems.slice(0, ITEMS_PREVIEW_COUNT) : allItems;

  return (
    <article className={`check-card ${check.status}`}>
      <div className="check-header">
        <span className="status-badge">{ui.statusLabel[check.status] ?? check.status}</span>
        {issueNumber ? (
          <span className="issue-number" title={ui.issueNumberTitle(issueNumber.category, issueNumber.number)}>
            {issueNumber.category} &middot; {issueNumber.number}
          </span>
        ) : null}
        <h3>{text.name}</h3>
      </div>
      <p className="found">{check.foundText || check.found}</p>
      <p className="expected">{check.expectedText || check.expected}</p>
      {check.expectedItems && check.expectedItems.length > 0 ? (
        <ul className="expected-items">
          {check.expectedItems.map((item, i) => {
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
              <p className="missing-items-label">{check.missingItemsLabel}</p>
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
              {check.howToFix.filter((s) => !isFixNote(s)).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {check.howToFix.filter(isFixNote).map((note) => (
              <p key={note} className="fix-note"><em>{note}</em></p>
            ))}
            {hasResources ? (
              <div className="check-resources">
                <h4>{ui.moreHelp}</h4>
                <ul>
                  {check.resources.map((resource) => (
                    <li key={resource.url}>
                      <a href={resource.url} target="_blank" rel="noreferrer">
                        {resource.label}
                      </a>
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

function FindingDetails({ findings, onClose }) {
  return (
    <div className="finding-details" role="region" aria-live="polite" aria-label={ui.annotatedViewHeading}>
      {findings.map((finding) => (
        <article key={`${finding.ruleId}-${finding.start}-${finding.end}`} className="finding-detail">
          <h3>{ruleText(finding.ruleId).name}</h3>
          <p className="finding-text"><mark>{finding.text}</mark></p>
          <p>{finding.message}</p>
          <p><strong>{ui.findingHowToFixLabel}</strong> {finding.howToFix}</p>
          {finding.example ? (
            <p><strong>{ui.findingExampleLabel}</strong> <span className="finding-example">{finding.example}</span></p>
          ) : null}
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
          <li key={`${finding.ruleId}-${finding.start}-${finding.end}`}>
            <strong>{ruleText(finding.ruleId).name}:</strong> <mark>{finding.text}</mark>
            <p>{finding.message}</p>
            <p><strong>{ui.findingHowToFixLabel}</strong> {finding.howToFix}</p>
            {finding.example ? (
              <p><strong>{ui.findingExampleLabel}</strong> <span className="finding-example">{finding.example}</span></p>
            ) : null}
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

function ResultsToolbar({ isAnalyzing, hasReport, isCheckingLinks, onEdit, onRecheck, onCheckLinks }) {
  return (
    <div className="results-toolbar">
      <button className="check-button" type="button" onClick={onEdit}>{ui.editText}</button>
      <button className="check-button" type="button" onClick={onRecheck} disabled={isAnalyzing}>{ui.recheck}</button>
      {onCheckLinks ? (
        <button
          className="check-button"
          type="button"
          onClick={onCheckLinks}
          disabled={isAnalyzing || isCheckingLinks}
          title={ui.checkLinksHint}
        >
          {isCheckingLinks ? ui.verifyingLinks : ui.checkLinks}
        </button>
      ) : null}
      <button className="check-button" type="button" onClick={saveAsPdf} disabled={isAnalyzing || !hasReport}>{ui.saveAsPdf}</button>
    </div>
  );
}

function Report({ report, toolbar }) {
  const issueNumbers = useMemo(() => computeIssueNumbers(report.checks), [report]);
  const sortedChecks = useMemo(() => sortChecks(report.checks), [report]);
  const failChecks = sortedChecks.filter((c) => c.status === "fail");
  const warnChecks = sortedChecks.filter((c) => c.status === "warn");
  const reviewChecks = sortedChecks.filter((c) => c.status === "review");
  const passChecks = sortedChecks.filter((c) => c.status === "pass");
  const skippedChecks = sortedChecks.filter((c) => c.status === "skipped");

  const printDate = new Date().toLocaleDateString(ui.dateLocale, { year: "numeric", month: "long", day: "numeric" });

  return (
    <main className="report" aria-live="polite">
      <div className="print-report-header" aria-hidden="true">
        <p className="print-report-title">{ui.reportTitle}</p>
        <p className="print-report-meta">{ui.reportMeta(printDate, APP_INFO.version)}</p>
      </div>
      <p className="formatting-note" role="note">{ui.formattingNotChecked}</p>
      {toolbar}
      <Summary report={report} checks={report.checks} />
      <div className="results-layout">
        <AnnotatedView text={report.text} findings={report.findings} />
        <section className="checks" aria-label={ui.rulesLabel}>
          {failChecks.length > 0 && (
            <section id="fail-section" className="check-group" aria-labelledby="fail-heading">
              <h3 id="fail-heading" className="check-group-heading">{ui.groups.fail.heading}</h3>
              <p className="fail-intro">{ui.groups.fail.intro}</p>
              <CheckList checks={failChecks} status="fail" issueNumbers={issueNumbers} />
            </section>
          )}
          {warnChecks.length > 0 && (
            <section id="warn-section" className="check-group" aria-labelledby="warn-heading">
              <h3 id="warn-heading" className="check-group-heading">{ui.groups.warn.heading}</h3>
              <p className="warn-intro">{ui.groups.warn.intro}</p>
              <CheckList checks={warnChecks} status="warn" issueNumbers={issueNumbers} />
            </section>
          )}
          {reviewChecks.length > 0 && (
            <section id="review-section" className="check-group" aria-labelledby="review-heading">
              <h3 id="review-heading" className="check-group-heading">{ui.groups.review.heading}</h3>
              <p className="review-intro">{ui.groups.review.intro}</p>
              <CheckList checks={reviewChecks} status="review" />
            </section>
          )}
          {passChecks.length > 0 && (
            <section id="pass-section" className="check-group" aria-labelledby="pass-heading">
              <h3 id="pass-heading" className="check-group-heading">{ui.groups.pass.heading}</h3>
              <p className="pass-intro">{ui.groups.pass.intro}</p>
              <CheckList checks={passChecks} status="pass" />
              <a href="#top" className="back-to-top">{ui.backToTopArrow}</a>
            </section>
          )}
          {skippedChecks.length > 0 && (
            <section id="skipped-section" className="check-group" aria-labelledby="skipped-heading">
              <h3 id="skipped-heading" className="check-group-heading">{ui.groups.skipped.heading}</h3>
              <CheckList checks={skippedChecks} status="skipped" />
              <a href="#top" className="back-to-top">{ui.backToTopArrow}</a>
            </section>
          )}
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

function PasteBox({ text, listMode, isAnalyzing, onTextChange, onListModeChange, onCheck }) {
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
      <button className="check-button" type="submit" disabled={isAnalyzing || text.trim().length === 0}>
        {ui.checkButton}
      </button>
    </form>
  );
}

function AppInfoCard() {
  return (
    <aside className="app-info-card" aria-label={ui.appInfoLabel}>
      <div className="beta-notice" role="note">
        {ui.betaNotice}
      </div>
      <dl className="app-info-list">
        <div>
          <dt>{ui.versionLabel}</dt>
          <dd>{APP_INFO.version}</dd>
        </div>
        <div>
          <dt>{ui.lastUpdatedLabel}</dt>
          <dd>{APP_INFO.lastUpdated}</dd>
        </div>
      </dl>
      <p>
        {ui.maintainedOnBefore}
        <a href="https://github.com/PatrickFrankAIU/APA-Coach" target="_blank" rel="noreferrer">{ui.maintainedOnLink}</a>
        {ui.maintainedOnAfter}
      </p>
      <p>
        {ui.reportProblemsTo}
        <a href={`mailto:${APP_INFO.supportEmail}`}>{APP_INFO.supportEmail}</a>
      </p>
      <p><em>{ui.reportProblemsHint}</em></p>
      <div className="app-resources">
        <h2>{ui.resourcesHeading}</h2>
        <ul>
          {APP_INFO.resources.map((resource) => (
            <li key={resource.url}>
              <a href={resource.url} target="_blank" rel="noreferrer">
                {resource.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function App() {
  const [text, setText] = useState("");
  const [listMode, setListMode] = useState(undefined);
  const [screen, setScreen] = useState("paste");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCheckingLinks, setIsCheckingLinks] = useState(false);
  const analysisToken = useRef(0);

  // Runs the Check on the current text and shows the results screen. Used by
  // „Prüfen“ on the paste screen and by „Erneut prüfen“ on the results screen.
  // Offline: no DOI or URL is looked up here (see checkLinks).
  function checkPastedText() {
    ++analysisToken.current;
    setScreen("results");
    setError("");
    setIsCheckingLinks(false);
    try {
      setReport(analyzePastedText(text, listMode));
    } catch (analysisError) {
      setError(analysisError.message || ui.checkFailed);
    }
  }

  // „Links prüfen“: the only thing that touches the network, and only on click.
  async function checkLinks() {
    if (!report) return;
    const token = analysisToken.current;
    setIsCheckingLinks(true);
    try {
      const withLinks = await verifyLinks(report);
      if (token === analysisToken.current) setReport(withLinks);
    } finally {
      if (token === analysisToken.current) setIsCheckingLinks(false);
    }
  }

  // „Text bearbeiten“: back to the paste box, with the text kept.
  function editText() {
    analysisToken.current += 1;
    setIsAnalyzing(false);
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
            isAnalyzing={isAnalyzing}
            onTextChange={setText}
            onListModeChange={setListMode}
            onCheck={checkPastedText}
          />
        )}
      </header>

      {!report ? <AppInfoCard /> : null}
      {isCheckingLinks ? <p className="notice" role="status" aria-live="polite">{ui.verifyingLinks}</p> : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {onResultsScreen && !report && !isAnalyzing ? (
        <ResultsToolbar isAnalyzing={isAnalyzing} onEdit={editText} onRecheck={checkPastedText} />
      ) : null}
      {onResultsScreen && report ? (
        <Report
          key={report.generatedAt}
          report={report}
          toolbar={
            <ResultsToolbar
              isAnalyzing={isAnalyzing}
              hasReport
              isCheckingLinks={isCheckingLinks}
              onEdit={editText}
              onRecheck={checkPastedText}
              onCheckLinks={checkLinks}
            />
          }
        />
      ) : null}
      {report ? <AppInfoCard /> : null}
      <footer className="app-footer">
        <p>{ui.footerCopyright}</p>
        <p>{ui.footerLicense}</p>
        <AboutBox version={APP_INFO.version} />
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
