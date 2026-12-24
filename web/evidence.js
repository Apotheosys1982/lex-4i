import { scan } from "@barros/document-reader";
import { executive } from "@barros/cooperative-runtime";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
export async function digest(bytes) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function acquire(file, set, signal) {
  const bytes = await file.arrayBuffer(),
    sha = await digest(bytes),
    head = new TextDecoder("latin1").decode(bytes.slice(0, 10)),
    ext = file.name.split(".").pop().toLowerCase();
  let pages;
  if (["pdf", "jpg", "jpeg", "png"].includes(ext)) {
    if (
      !(ext === "pdf"
        ? head.startsWith("%PDF-")
        : ext === "png"
          ? head.startsWith("\x89PNG")
          : head.startsWith("ÿØ"))
    )
      throw Error("Unexpected file signature.");
    pages = await scan(file, set, signal);
    if (ext === "pdf") {
      const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const task = pdf.getDocument({
        data: new Uint8Array(bytes.slice(0)),
        isEvalSupported: false,
        enableXfa: false,
        useWasm: false,
      });
      const doc = await task.promise;
      try {
        for (const [i, p] of pages.entries()) {
          const page = await doc.getPage(i + 1);
          const native = (await page.getTextContent()).items
            .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
            .join("")
            .trim();
          if (native)
            Object.assign(p, {
              native,
              disagreement:
                native.replace(/\s/g, "") !== p.text.replace(/\s/g, ""),
            });
        }
      } finally {
        await task.destroy();
      }
    }
  } else {
    if (
      !["txt", "md", "csv", "psv", "json"].includes(ext) ||
      bytes.byteLength > 150000
    )
      throw Error("Use PDF, JPG, PNG or UTF-8 text up to 150 KB.");
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.includes("\0") || !text.trim()) throw Error("Unreadable text.");
    pages = [{ text }];
  }
  return {
    id: sha.slice(0, 12),
    sha,
    name: file.name,
    at: new Date().toISOString(),
    pages,
    file,
  };
}
export function analyze(docs) {
  const events = [],
    claims = new Map(),
    issues = [],
    risks = [];
  for (const d of docs)
    for (const [n, p] of d.pages.entries()) {
      const ref = d.id + "#" + (n + 1);
      if (p.disagreement || p.confidence < 85 || !p.text.trim())
        risks.push({
          ref,
          line: "Check the transcription against the page image.",
        });
      for (const line of p.text.split(/\n/).slice(0, 3000)) {
        const date = line.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
        if (date) events.push({ ref, date, line });
        const m = line.match(/^\s*([^:\n]{2,55}):\s*(.{1,200})$/);
        if (m) {
          const key = m[1].trim().toLowerCase(),
            value = m[2].trim(),
            old = claims.get(key);
          if (old && old.value !== value) issues.push({ ref, line, old });
          else claims.set(key, { ref, line, value });
        }
        if (
          /@|\d{3}[- ]\d{2}[- ]\d{4}|\d{3}[-. ]\d{3}[-. ]\d{4}|address|account|employee id|date of birth/i.test(
            line,
          )
        )
          risks.push({ line, ref });
      }
    }
  return {
    events: events.sort((a, b) => a.date.localeCompare(b.date)),
    issues,
    risks,
  };
}
export async function investigate(read, q, propose) {
  const tools = {
    source: {
      description: "Read selected page under active authority",
      run: read,
    },
    check: {
      description: "Check literal quotation and boundaries",
      run: async ({ deps }) => {
        const r = deps.source;
        if (!r?.provenance?.length || !r.revision || !r.authority)
          throw Error("No source locator");
        let quote = q.trim();
        if (propose) {
          const result = await propose({ quote, locator: r.provenance[0] });
          if (!quote || result !== quote || !r.text.includes(result))
            throw Error("Unsupported proposal");
        }
        return {
          status:
            r.freshness !== "current"
              ? "stale"
              : r.boundary !== "verified"
                ? r.boundary
                : !quote
                  ? "unsupported"
                  : r.text.includes(quote)
                    ? "verified"
                    : "unavailable",
          locator: r.provenance[0],
          found: !!quote && r.text.includes(quote),
        };
      },
    },
  };
  return executive(tools, { budget: 0 })({ q }, [
    { id: "source" },
    { id: "check", needs: ["source"] },
  ]);
}
export function citation(docs, text) {
  return text
    .split("\n")
    .filter(
      (x) =>
        x.trim() &&
        !docs.some((d) =>
          d.pages.some(
            (p, i) =>
              x.includes("[" + d.id + "#" + (i + 1) + "]") &&
              p.text.includes(
                x.replace("[" + d.id + "#" + (i + 1) + "]", "").trim(),
              ) &&
              x.replace("[" + d.id + "#" + (i + 1) + "]", "").trim(),
          ),
        ),
    );
}
export async function compose(title, text) {
  const pdf = await PDFDocument.create({ updateMetadata: false }),
    body = await pdf.embedFont(StandardFonts.TimesRoman),
    face = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(title);
  let page, y;
  function next() {
    page = pdf.addPage([612, 792]);
    page.drawText(
      "LEX 4i    /    REVIEW COPY                                   BROWSER DRAFT     " +
        pdf.getPageCount(),
      { font: face, size: 9, x: 55, y: 744 },
    );
    page.drawLine({
      start: { x: 55, y: 730 },
      end: { x: 557, y: 730 },
      thickness: 0.7,
    });
    page.drawText(title, {
      font: body,
      size: 25,
      x: 55,
      y: 686,
      color: rgb(0.06, 0.18, 0.22),
    });
    y = 643;
  }
  function line(s) {
    if (y < 60) next();
    page.drawText(s, { x: 55, y, font: body, size: 12 });
    y -= 17;
  }
  next();
  for (const paragraph of text.split("\n")) {
    let s = "";
    for (const word of paragraph.split(/\s+/)) {
      if (body.widthOfTextAtSize(word, 12) > 497)
        throw Error("Split very long words before export.");
      if (body.widthOfTextAtSize(s + " " + word, 12) > 498) {
        line(s);
        s = "";
      }
      s += (s ? " " : "") + word;
    }
    line(s);
    y -= 6;
  }
  return pdf.save();
}
export async function removeText(value, term) {
  if (!term?.trim() || !value.includes(term))
    throw Error("Enter an exact string on this page.");
  const cleaned = value.replaceAll(term, "[removed]");
  if (cleaned.includes(term)) throw Error("Review the replacement.");
  return new TextEncoder().encode(cleaned);
}
