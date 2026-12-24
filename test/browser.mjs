import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const path = process.env.OUT,
  url = process.env.URL || "http://127.0.0.1:4516/";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 970 } });
page.setDefaultTimeout(20000);
const errors = [],
  network = [];
page.on("pageerror", (x) => {
  console.log(x.message);
  errors.push(x.message);
});
page.on("request", (r) => {
  if (!r.url().startsWith(url) || r.method() !== "GET")
    network.push(r.url().slice(0, 80));
});
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const shot = (name) =>
  page.screenshot({ path: path + "/" + name + ".png", fullPage: true });
try {
  const start = performance.now();
  await page.goto(url);
  await page.locator("h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
  console.log("Ready ms", Math.round(performance.now() - start));
  await shot("desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Analysis");
  assert.match(await page.innerText("article"), /08:00/);
  await click("Timeline");
  assert.match(await page.innerText("article"), /2026-05-14/);
  await click("Add evidence");
  let then = performance.now();
  await page.locator("[type=file]").setInputFiles(path + "/unknown.pdf");
  await page.getByText("OCR text", { exact: true }).waitFor({ timeout: 90000 });
  await click("OCR text");
  const term = readFileSync(path + "/unknown.txt", "utf8").trim();
  assert((await page.innerText("aside")).includes(term));
  await click("Next page");
  assert.match(await page.innerText("aside"), /2 of 2/);
  await click("Previous page");
  console.log(
    "Unknown scan + native PDF ms",
    Math.round(performance.now() - then),
  );
  await page.locator("textarea").fill(term);
  await click("Verify quote");
  await page
    .locator("article")
    .getByText(/Exact match ·/)
    .waitFor();
  await click("Cite in draft");
  await click("Save revision");
  await click("Review export");
  await page.getByAltText("Draft PDF page 1").waitFor();
  await page.getByRole("checkbox").check();
  const dl = page.waitForEvent("download");
  await click("Download draft PDF");
  const pdf = path + "/browser.pdf";
  await (await dl).saveAs(pdf);
  assert(
    execFileSync("pdftotext", [pdf, "-"], { encoding: "utf8" }).includes(term),
  );
  assert(
    (await page.innerText("article")).includes(
      createHash("sha256").update(readFileSync(pdf)).digest("hex"),
    ),
  );
  await click("Privacy");
  await page.getByPlaceholder("Exact string").fill(term);
  const clean = page.waitForEvent("download");
  await click("Download cleaned text");
  assert(!readFileSync(await (await clean).path(), "utf8").includes(term));
  const disabled = page.locator(".workspace-link button");
  assert(await disabled.isDisabled());
  await disabled.evaluate((b) => b.click());
  assert.equal(
    await page
      .locator(
        ".workspace-link a,.workspace-link input,meta[name=workspace-pin]",
      )
      .count(),
    0,
  );
  assert(
    await page.evaluate(() => !localStorage.length && !sessionStorage.length),
  );
  await page.reload();
  await page.locator("h1").waitFor();
  assert(!(await page.innerText("body")).includes(term));
  console.log("Network exceptions", network);
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser workspace, real OCR, quote, chronology, review, downloads, session clearance, public control disabled",
  );
} finally {
  await browser.close();
}
