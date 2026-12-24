import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync, mkdtempSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { OUT, CLAIMS, EIL, GATEWAY, POLICY_SHA256 } = process.env;
const read = (p) => readFileSync(p);
const json = (p) => JSON.parse(read(p));
const sha = (data) => createHash("sha256").update(data).digest("hex");
const policy = read("test/policy.json");
assert.equal(sha(policy), POLICY_SHA256, "Reviewer policy mismatch");
const entry = join(EIL, "tools/acceptance.mjs");
assert.equal(
  sha(read(entry)),
  "a1a0e20020f46c6cbe9337e3b9920e860e10c2df23d3b415585ed59857591e96",
);
const { qualify } = await import(pathToFileURL(entry));
const roots = {
  Lex: process.cwd(),
  Gateway: GATEWAY,
  ClaimsForge: CLAIMS,
  CognitionForge: resolve("node_modules/@barros/cooperative-runtime"),
  Ledger: EIL,
};
const rules = JSON.parse(policy),
  requirements = json("docs/requirements.json");
const out = mkdtempSync(join(OUT, "case-"));
const exec =
  (cmd, markers, cwd = roots.Lex, env = {}) =>
  () => {
    const t = Date.now(),
      r = spawnSync(cmd[0], cmd.slice(1), {
        cwd,
        encoding: "utf8",
        timeout: 260000,
        env: { ...process.env, ...env },
      });
    const output = r.stdout + "\n" + r.stderr;
    if (r.status !== 0 || !markers.every((x) => output.includes(x)))
      throw Error(cmd[0] + " " + cmd[1] + " failed " + output.slice(-860));
    console.error("PASS", cmd[1], markers[0]);
    return { passed: true, sha256: sha(output), ms: Date.now() - t, markers };
  };
const tests = {
  legacy: exec(["python", "-m", "pytest", "-q"], ["10 passed"]),
  browser: exec(
    ["node", "test/browser.mjs"],
    ["PASS browser workspace", "Unknown scan"],
  ),
  host: () => {
    const r = exec(
      ["python", "tools/workflow.py", OUT, join(out, "release"), "--large"],
      ["PASS synthetic publication", "dossier 160", "MC-025 2", "RCI-1 9"],
    )();
    const x = json(join(out, "release/proof.json"));
    assert.equal(x.dossier.renders.length, 160);
    return { ...r, artifacts: x };
  },
  benchmark: exec(
    ["python", "tools/benchmark.py", join(out, "bench")],
    ['"cer"', '"degraded"'],
  ),
  authority: exec(
    ["node", "--test", "test/authority.test.mjs"],
    ["bounded investigator"],
  ),
  gateway: exec(
    ["node", "test/browser.mjs"],
    [
      "PASS Lex 4i authenticated",
      "PASS independent private re-upload",
      "PASS two authenticated editors",
      "PASS VoiceForge bridge",
      "PASS active permission withdrawal",
      "PASS rollback",
    ],
    GATEWAY,
    {
      LEX: roots.Lex,
      LEX_SCAN: join(OUT, "unknown.pdf"),
      LEX_EXPECT: String(read(join(OUT, "unknown.txt"))).trim(),
    },
  ),
  negatives: exec(
    ["python", "tools/defects.py", OUT],
    [
      "PASS negative exports",
      "Rejected fixed OCR",
      "Rejected cosmetic overlay",
      "Rejected unverified form",
    ],
  ),
  contract: exec(
    ["node", "test/browser-contract.mjs"],
    ["PASS six boundaries"],
  ),
  disabled: exec(
    ["node", join(GATEWAY, "test/navigation.mjs")],
    ["PASS isolated navigation disabled"],
    roots.Lex,
    { DEMO_URL: process.env.URL || "http://127.0.0.1:4516/" },
  ),
  packages: exec(
    ["node", "tools/dependencies.mjs"],
    ["reader.tgz", "runtime.tgz"],
  ),
};
function ownerCheck(s) {
  assert.doesNotMatch(
    s,
    /worker\.recognize\(|import.*from\s*["']tesseract\.js/,
  );
}
function dependencies() {
  for (const f of readdirSync("node_modules/@barros/document-reader"))
    assert.deepEqual(
      read("node_modules/@barros/document-reader/" + f),
      read(join(CLAIMS, "05_Packages/DocumentReader", f)),
    );
  for (const dir of ["web", "gateway"])
    for (const f of readdirSync(dir)) ownerCheck(String(read(join(dir, f))));
  assert.deepEqual(
    read("vendor/WorkspaceLink.jsx"),
    read(join(GATEWAY, "ui/WorkspaceLink.jsx")),
  );
  assert.equal(
    sha(read("vendor/runtime.tgz")),
    "80d533007499c367922096d81ab5a9788cf3869e12efadbdb77c06506b56bfa2",
  );
  assert.match(String(read("web/evidence.js")), /@barros\/document-reader/);
  return true;
}
const current = (stamp, source) => {
  assert.equal(stamp.source, source);
  assert(Date.now() - stamp.at < 3600000 && stamp.at <= Date.now());
};
const stamp = () =>
  sha(
    JSON.stringify(
      rules.map((r) => r.files.map((f) => sha(read(join(roots[r.owner], f))))),
    ),
  );
const inputs = { source: stamp(), at: Date.now() };
const options = {
  rules,
  requirements,
  roots,
  tests,
  dependencyCheck: dependencies,
};
const wrong = structuredClone(requirements);
wrong[0].owner = "Gateway";
await assert.rejects(qualify({ ...options, requirements: wrong }), /Ownership/);
await assert.rejects(
  qualify({ ...options, requirements: requirements.slice(1) }),
  /Incomplete coverage/,
);
assert.throws(() =>
  ownerCheck(
    String(read("node_modules/@barros/document-reader/read-document.js")),
  ),
);
assert.throws(() => current({ ...inputs, at: 0 }, inputs.source));
assert.throws(() => current(inputs, "changed"));
const result = await qualify(options);
current(inputs, stamp());
console.log(
  JSON.stringify(
    {
      ...result,
      inputs,
      policy: POLICY_SHA256,
      negativeControls: [
        "wrong owner",
        "missing obligation",
        "reader copy",
        "stale time",
        "changed source",
        "see negatives and contract for behavioral controls",
      ],
    },
    null,
    2,
  ),
);
