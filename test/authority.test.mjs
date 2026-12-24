import test from "node:test";
import assert from "node:assert/strict";
import { run, seed } from "../gateway/adapter.mjs";
test("bounded investigator, immutable source and restricted records", () => {
  const s = seed(),
    matter = "example",
    owner = {
      user: "a",
      records: "all",
      scopes: ["legal.read", "legal.write", "legal.manage", "legal.export"],
    };
  const call = (op, b = {}, ctx = owner) => run(s, ctx, op, { matter, ...b });
  call("create", { title: "Training" });
  const restricted = { user: "b", records: [matter], scopes: ["legal.read"] };
  const body = {
    operation: crypto.randomUUID(),
    name: "original.txt",
    original: Buffer.from("unseen").toString("base64"),
    pages: ["unseen"],
    restricted: true,
  };
  const r = call("ingest", body);
  assert.deepEqual(call("read", {}, restricted), []);
  assert.throws(() => call("investigate", r, restricted));
  assert.throws(() => call("shell", r));
  assert.throws(() =>
    call("ingest", {
      ...body,
      name: "wrong.pdf",
      operation: crypto.randomUUID(),
    }),
  );
  assert.equal(call("original", r).original, body.original);
  restricted.records.push(r.id);
  assert.equal(call("investigate", r, restricted).text, "unseen");
  assert.throws(() => call("revise", { ...r, note: "edit" }, restricted));
  assert.throws(() => call("original", r, restricted));
  assert.throws(() =>
    call("ingest", { ...body, operation: crypto.randomUUID() }),
  );
  assert.throws(() => call("investigate", { ...r, page: 9 }));
  assert.equal(call("investigate", r).boundary, "partial");
});
