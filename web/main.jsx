import Proof from "./Proof";
import React, { useState as state, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  House,
  Files,
  GitBranch,
  ChartNoAxesColumnIncreasing,
  FilePenLine,
  ClipboardList,
  Upload,
  Plus,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Maximize,
  Minimize,
  FileText,
  Download,
  LockKeyhole,
  X,
  Search,
  ChevronDown,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import WorkspaceLink from "../vendor/WorkspaceLink.jsx";
import { sample, memo } from "./sample";
import {
  acquire,
  digest,
  compose,
  analyze,
  citation,
  investigate,
  removeText,
} from "./evidence";
import forms from "../forms/catalog.json";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./style.css";
const names = [
    "Overview",
    "Sources",
    "Timeline",
    "Analysis",
    "Draft",
    "Forms",
    "Privacy",
    "Exports",
  ],
  icons = [
    House,
    Files,
    GitBranch,
    ChartNoAxesColumnIncreasing,
    FilePenLine,
    ClipboardList,
    ShieldCheck,
    Upload,
  ];
const templates = [
  "Review memorandum",
  "Executive correspondence",
  "Pleading draft",
  "Declaration",
  "Administrative notice",
  "Exhibit index",
];
function download(data, name, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function App() {
  const [demo, setDemo] = state(true),
    [docs, save] = state(sample),
    [tab, go] = state(0),
    [id, select] = state(""),
    [page, num] = state(0),
    [draft, edit] = state(""),
    [kind, style] = state(templates[0]),
    [versions, record] = state([]),
    [history, log] = state([]),
    [busy, wait] = state(""),
    [msg, tell] = state(""),
    [q, query] = state(""),
    [filter, search] = state(""),
    [large, expand] = state(false),
    [zoom, magnify] = state(false),
    [view, switchText] = state(false),
    [rev, review] = state(false),
    modal = useRef(),
    cancel = useRef();
  const d = docs.find((x) => x.id === id),
    p = d?.pages[page],
    loc = id + "#" + (page + 1);
  const { events, issues, risks } = useMemo(() => analyze(docs), [docs]);
  const pending = useMemo(() => citation(docs, draft), [docs, draft]);
  function focus(ref = "") {
    const [key, n] = ref.split("#");
    select(key);
    num(Number(n || 1) - 1);
    switchText(false);
    tell("");
    query("");
    magnify(false);
  }
  function nav(i) {
    go(i);
    tell("");
    query("");
    search("");
    if (!d && i !== 0) focus(docs[0]?.id);
    if (i === 0 && demo) focus();
  }
  function reset(next) {
    setDemo(next);
    save(next ? sample : []);
    go(0);
    focus();
    edit("");
    record([]);
    log([]);
    review(false);
    search("");
    style(templates[0]);
  }
  async function add(list) {
    cancel.current = new AbortController();
    wait("Checking documents…");
    try {
      const copy = demo ? [] : [...docs];
      if (
        list.length > 8 ||
        list.reduce((s, f) => s + f.size, 0) > 20e6 ||
        list.some((f) => f.size > 15e6) ||
        copy.length + list.length > 24
      )
        throw Error(
          "Use up to eight files per batch, 15 MB each, 20 MB total and 24 per matter.",
        );
      const start = copy.length;
      for (const f of list) {
        const x = await acquire(f, wait, cancel.current.signal);
        if (copy.some((y) => y.sha === x.sha))
          throw Error("Duplicate content. The batch was not added.");
        copy.push(x);
        if (copy.reduce((s, y) => s + y.pages.length, 0) > 40)
          throw Error("The sandbox holds 40 pages. Use a smaller batch.");
      }
      cancel.current.signal.throwIfAborted();
      if (demo) reset(false);
      save(copy);
      focus(copy[start].id);
      go(1);
      modal.current.close();
    } catch (e) {
      tell(e.message);
    } finally {
      wait("");
    }
  }
  async function action(fn) {
    tell("");
    try {
      await fn();
    } catch (e) {
      tell(e.message);
    }
  }
  async function output(bytes, name, type) {
    const sha = await digest(bytes);
    download(bytes, name, type);
    log([{ sha, name, size: bytes.length }, ...history]);
    tell("Download prepared. Check the saved file before use.");
  }
  function change(v) {
    edit(v);
    review(false);
  }
  function insert(line, ref) {
    if (line.length + draft.length > 15900) {
      tell("Draft size limit reached.");
      return;
    }
    change((draft ? draft + "\n" : "") + line + " [" + ref + "]");
    go(4);
  }
  const items = (list, empty) =>
    list.length ? (
      list.map(({ ref, line, old }, i) => (
        <section key={i}>
          {old && (
            <button
              className="row"
              onClick={() => {
                focus(old.ref);
                go(1);
              }}
            >
              {old.line} <small>{old.ref}</small>
            </button>
          )}
          <button
            className="row"
            onClick={() => {
              focus(ref);
              go(1);
            }}
          >
            {line}
            <small>{ref}</small>
          </button>
        </section>
      ))
    ) : (
      <p>{empty}</p>
    );
  const table = (
    <div className="list">
      <div>
        <b>Source</b>
        <b>Pages</b>
        <b>Method</b>
      </div>
      {docs
        .filter(
          (x) =>
            !filter ||
            [x.name, ...x.pages.map((p) => p.text)]
              .join(" ")
              .toLowerCase()
              .includes(filter.toLowerCase()),
        )
        .map((x) => (
          <button
            className="row"
            key={x.id}
            aria-pressed={x === d}
            onClick={() => {
              focus(x.id);
              go(1);
            }}
          >
            <span>
              <FileText />
              {x.name}
            </span>
            <span>{x.pages.length}</span>
            <span>
              {x.sha ? (x.pages[0].url ? "OCR" : "Text") : "Synthetic"}{" "}
              <ChevronRight />
            </span>
          </button>
        ))}
      {!docs.length && <p>Add evidence to begin.</p>}
    </div>
  );
  const invite = () => {
    tell("");
    modal.current.showModal();
  };
  return (
    <>
      <header>
        <Layers size={38} />
        <strong>Lex 4i</strong>
        <b>by Barros</b>
        <span>Legal evidence workstation</span>
        <input type="checkbox" role="switch" class="sf-mode" title="Toggle color theme" aria-label="Alternate color theme" />
        <WorkspaceLink />
      </header>
      <div className="bar">
        <select
          aria-label="Choose matter"
          value={demo ? "sample" : "own"}
          onChange={(e) => {
            if (
              (demo && !draft) ||
              confirm("Clear temporary documents and drafts?")
            )
              reset(e.target.value === "sample");
          }}
        >
          <option value="sample">Sample matter</option>
          <option value="own">My sandbox</option>
        </select>
        <span>
          {demo ? "Employment and operations dispute" : "Temporary matter"}
        </span>
        <button className="fill" onClick={invite}>
          <Plus />
          Add evidence
        </button>
        <button onClick={() => nav(7)}>
          <Upload />
          Export
        </button>
      </div>
      <main>
        <nav>
          {names.map((n, i) => {
            const Icon = icons[i];
            return (
              <button
                key={n}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => nav(i)}
              >
                <Icon />
                {n}
              </button>
            );
          })}
        </nav>
        <article>
          <small>
            Public sandbox · {demo ? "Synthetic example" : "This tab only"}
          </small>
          <h1>{tab === 0 ? "Matter overview" : names[tab]}</h1>
          {tab === 0 ? (
            <>
              <p>
                Inspect source records, compare accounts and prepare a draft for
                human review.
              </p>
              <div className="stats">
                {[
                  [docs.length, "Sources", 1, "Documents and evidence"],
                  [issues.length, "Conflicts", 3, "Differences to review"],
                  [versions.length, "Revisions", 4, "Saved draft versions"],
                ].map(([v, l, i, s]) => (
                  <button key={l} onClick={() => nav(i)}>
                    <strong>{v}</strong>
                    <b>{l}</b>
                    <p>{s}</p>
                  </button>
                ))}
              </div>
              <div className="heading">
                <h2>Source register</h2>
                <button className="link" onClick={() => nav(1)}>
                  All sources <ArrowRight />
                </button>
              </div>
              {table}
            </>
          ) : tab === 1 ? (
            <>
              <input
                value={filter}
                placeholder="Search files and transcriptions"
                onChange={(e) => search(e.target.value)}
              />
              {table}
              {p && (
                <>
                  <h2>Check a quotation</h2>
                  <p>
                    Match exact text in the selected transcription. Confirm OCR
                    against the image.
                  </p>
                  <textarea
                    rows="3"
                    value={q}
                    onChange={(e) => {
                      query(e.target.value);
                      tell("");
                    }}
                  />
                  <button
                    disabled={!q}
                    onClick={() =>
                      action(async () => {
                        const r = await investigate(
                          async () => ({
                            text: p.text,
                            authority: d.name,
                            revision: 1,
                            provenance: [loc],
                            boundary: p.url ? "partial" : "verified",
                            freshness: "current",
                          }),
                          q,
                        );
                        tell(
                          (r.results.check.found ? "Exact match" : "No match") +
                            " · " +
                            loc +
                            " · " +
                            r.results.check.status +
                            " · " +
                            r.trace.calls +
                            " model calls",
                        );
                      })
                    }
                  >
                    Verify quote
                  </button>{" "}
                  <button
                    disabled={!q || !p.text.includes(q)}
                    onClick={() => insert(q, loc)}
                  >
                    Cite in draft
                  </button>
                  <details>
                    <summary>Source identity</summary>
                    {d.sha || "Synthetic example"} {d.at}
                  </details>
                </>
              )}
            </>
          ) : tab === 2 ? (
            <>
              <p>
                Lines containing ISO dates, sorted by the first date on each
                line.
              </p>
              {items(events, "No YYYY-MM-DD entries found.")}
            </>
          ) : tab === 3 ? (
            <>
              <p>
                Different answers to the same labeled field warrant review.
                Check the date and speaker before treating them as
                contradictions.
              </p>
              {items(
                issues,
                "No differing label and value pairs detected. Other conflicts may exist.",
              )}
              {docs.length > 1 && (
                <details>
                  <summary>Compare source transcriptions</summary>
                  <div className="compare">
                    {docs.map((x) => (
                      <section key={x.id}>
                        <b>{x.name}</b>
                        {x.pages.map((p, n) => (
                          <pre key={n}>{p.text}</pre>
                        ))}
                      </section>
                    ))}
                  </div>
                </details>
              )}
              <h2>Challenge the record</h2>
              {issues.map(({ ref, old }, i) => (
                <p key={i}>
                  Could {ref} and {old.ref} describe different events? Request
                  the underlying record for “{old.line.split(":")[0]}” before
                  relying on either account.
                </p>
              ))}
              <button onClick={() => nav(5)}>
                Inspect form sources <ArrowRight />
              </button>
            </>
          ) : tab === 4 ? (
            <>
              <select
                value={kind}
                onChange={(e) => {
                  style(e.target.value);
                  review(false);
                }}
              >
                {templates.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <p>
                Use Sources to insert exact citations. Other prose requires
                independent review.
              </p>
              <textarea
                rows="10"
                maxLength={16000}
                value={draft}
                placeholder="Write a working draft…"
                onChange={(e) => change(e.target.value)}
              />
              <p>{pending.length} lines without an exact source match</p>
              <button
                disabled={!draft.trim()}
                onClick={() => {
                  record([...versions, { draft, kind }]);
                  tell("Revision saved in this tab.");
                }}
              >
                Save revision
              </button>{" "}
              <button onClick={() => nav(7)}>Review export</button>
              {versions.map((v, i) => (
                <details key={i}>
                  <summary>
                    Revision {i + 1} · {v.kind}
                  </summary>
                  <pre>{v.draft}</pre>
                  <button
                    onClick={() => {
                      change(v.draft);
                      style(v.kind);
                    }}
                  >
                    Restore
                  </button>
                </details>
              ))}
            </>
          ) : tab === 5 ? (
            <>
              <p>
                California forms open at the issuing agency. Check current
                instructions. Field preparation runs on the private host.
              </p>
              {forms.map((f) => (
                <a
                  key={f.id}
                  className="row"
                  href={f.url}
                  referrerPolicy="no-referrer"
                  rel="noreferrer"
                  target="_blank"
                >
                  {f.id} · {f.effective}
                  <small>{f.widgets} widgets ↗</small>
                </a>
              ))}
            </>
          ) : tab === 6 ? (
            <>
              <p>
                Pattern flags and OCR warnings are incomplete. Use only
                synthetic or already redacted material here.
              </p>
              {items(risks, "No common risk patterns found.")}
              {p && (
                <>
                  <h2>Remove exact text</h2>
                  <p>
                    Download a new plain text file for {loc}. The original,
                    image and other pages are excluded. Review every disclosure.
                  </p>
                  <input
                    placeholder="Exact string"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                  <button
                    onClick={() =>
                      action(async () =>
                        output(
                          await removeText(p.text, q),
                          "derivative.txt",
                          "text/plain",
                        ),
                      )
                    }
                  >
                    Download cleaned text
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <p>
                Review copy only. Browser PDF uses standard fonts. Host
                production uses ReportLab. Nothing is sent or filed.
              </p>
              <button onClick={() => nav(4)}>Edit draft</button>{" "}
              <button
                onClick={() =>
                  action(() =>
                    output(
                      new TextEncoder().encode(
                        JSON.stringify(
                          {
                            sources: docs.map(
                              ({ id, name, at, sha, pages }) => ({
                                id,
                                name,
                                at,
                                sha,
                                pages: pages.length,
                              }),
                            ),
                            draft,
                            kind,
                            versions,
                          },
                          null,
                          2,
                        ),
                      ),
                      "matter.json",
                      "application/json",
                    ),
                  )
                }
              >
                Save draft & manifest
              </button>
              {draft.trim() && (
                <>
                  <Proof draft={draft} title={kind} />
                  <details>
                    <summary>Unmatched lines ({pending.length})</summary>
                    <pre>{pending.join("\n")}</pre>
                  </details>
                  <label>
                    <input
                      type="checkbox"
                      checked={rev}
                      onChange={(e) => review(e.target.checked)}
                    />{" "}
                    I reviewed the draft and {pending.length} unmatched lines.
                  </label>
                  <button
                    className="fill"
                    disabled={!rev}
                    onClick={() =>
                      action(async () =>
                        output(
                          await compose(kind, draft),
                          "review.pdf",
                          "application/pdf",
                        ),
                      )
                    }
                  >
                    <Download />
                    Download draft PDF
                  </button>
                </>
              )}
              <h2>Export receipts</h2>
              {history.length ? (
                history.map((x, i) => (
                  <section key={i}>
                    {x.name} · {x.size} bytes<small>SHA-256 {x.sha}</small>
                  </section>
                ))
              ) : (
                <p>No artifacts prepared in this session.</p>
              )}
              <button
                onClick={() => {
                  if (confirm("Discard all temporary work?")) reset(false);
                }}
              >
                Clear session
              </button>
            </>
          )}
          <p role="status">{msg}</p>
        </article>
        <aside className={large ? "large" : ""}>
          <div className="heading">
            <h2>Source preview</h2>
            {p && (
              <>
                <button
                  aria-label="Previous page"
                  disabled={!page}
                  onClick={() => focus(id + "#" + page)}
                >
                  <ChevronLeft />
                </button>
                {page + 1} of {d.pages.length}
                <button
                  aria-label="Next page"
                  disabled={page + 1 >= d.pages.length}
                  onClick={() => focus(id + "#" + (page + 2))}
                >
                  <ChevronRight />
                </button>
              </>
            )}
            <button aria-label="Zoom" onClick={() => magnify(!zoom)}>
              {zoom ? <ZoomOut /> : <ZoomIn />}
            </button>
            <button aria-label="Expand preview" onClick={() => expand(!large)}>
              {large ? <X /> : <Maximize />}
            </button>
          </div>
          {p?.url && (
            <div>
              <button onClick={() => switchText(!view)}>
                {view ? "Page image" : "OCR text"}
              </button>{" "}
              {p.confidence}% OCR · verify manually
            </div>
          )}
          <div className="scroll">
            <div className={"paper " + (zoom ? "zoom" : "")}>
              {p ? (
                <>
                  <small>{loc}</small>
                  <h2>{d.name}</h2>
                  {!view && p.url ? (
                    <img alt="Source page" src={p.url} />
                  ) : (
                    <>
                      <pre>{p.text || "No text recognized."}</pre>
                      {p.native && (
                        <details>
                          <summary>
                            Native text {p.disagreement ? "differs" : ""}
                          </summary>
                          <pre>{p.native}</pre>
                        </details>
                      )}
                    </>
                  )}
                </>
              ) : demo ? (
                <>
                  <h2>Review memorandum</h2>
                  <dl>
                    <dt>Matter</dt>
                    <dd>Employment and operations dispute</dd>
                    <dt>Status</dt>
                    <dd>Synthetic review example</dd>
                    <dt>Sources</dt>
                    <dd>EX-01 through EX-03</dd>
                  </dl>
                  {memo.map(([t, v], i) => (
                    <section key={i}>
                      <h3>
                        {i + 1}. {t}
                      </h3>
                      {v}
                    </section>
                  ))}
                </>
              ) : (
                <p>Select a source to inspect the page.</p>
              )}
            </div>
          </div>
        </aside>
      </main>
      <footer>
        Private workspace access is temporarily disabled on this public site.
        <br />
        Lex 4i · 0.2.0 RC1 · By John P. Barros III · Human review required · No
        legal advice or filing · CognitionForge quotation check · Inference off
        · <a href="/notices.txt">Licenses</a>
      </footer>
      <dialog
        ref={modal}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2>Add evidence</h2>
        <p>
          Public sandbox. Use synthetic or redacted test documents only.
          Processing runs in this tab. Refresh to discard the matter. Downloads
          remain on your device. No private records, cloud analysis or filing.
        </p>
        {demo && (
          <p>
            Adding your own files starts an empty matter and replaces the sample
            and its drafts.
          </p>
        )}
        <p>
          English OCR · PDF up to 20 pages, JPG, PNG or plain text. Up to 15 MB
          per file. Verify readings against the original.
        </p>
        {busy ? (
          <button onClick={() => cancel.current.abort()}>
            Cancel recognition
          </button>
        ) : (
          <>
            <label className="pick">
              Choose documents
              <input
                type="file"
                multiple
                accept=".txt,.csv,.psv,.json,.md,.pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  if (e.target.files.length) add([...e.target.files]);
                  e.target.value = "";
                }}
              />
            </label>{" "}
            <button onClick={() => modal.current.close()}>Back</button>
          </>
        )}
        <p role="status">{busy || msg}</p>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
