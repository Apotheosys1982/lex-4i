import { build } from "esbuild";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const file = await build({
  entryPoints: ["web/evidence.js"],
  write: false,
  format: "iife",
  globalName: "lex",
  bundle: true,
  platform: "browser",
});
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.addScriptTag({ content: file.outputFiles[0].text });
  const result = await p.evaluate(async () => {
    const r = {
      authority: "review",
      revision: 3,
      provenance: ["sample#1"],
      text: "exact match",
      freshness: "current",
    };
    const states = [];
    for (const boundary of [
      "verified",
      "partial",
      "conflicting",
      "stale",
      "unavailable",
      "unsupported",
    ]) {
      const x = await lex.investigate(
        async () => ({ ...r, boundary }),
        "exact",
      );
      states.push(x.results.check.status);
    }
    let denied = false;
    try {
      await lex.investigate(
        async () => ({ ...r, boundary: "verified" }),
        "exact",
        async () => "change records",
      );
    } catch {
      denied = true;
    }
    const docs = [{ id: "sample", pages: [r] }];
    return {
      states,
      denied,
      unlinked: lex.citation(docs, "exact").length,
      invalid: lex.citation(docs, "invented [sample#1]").length,
      linked: lex.citation(docs, "exact [sample#1]").length,
    };
  });
  assert.deepEqual(result, {
    states: [
      "verified",
      "partial",
      "conflicting",
      "stale",
      "unavailable",
      "unsupported",
    ],
    denied: true,
    unlinked: 1,
    invalid: 1,
    linked: 0,
  });
  console.log(
    "PASS six boundaries, unsupported proposal, invalid and missing source controls",
  );
} finally {
  await b.close();
}
