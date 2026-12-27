import { build } from "vite";
import { installReader } from "@barros/document-reader/assets";
import fs from "node:fs";
import { Resvg } from "@resvg/resvg-js";
await build({
  publicDir: false,
  define: { DEMO: "true" },
  build: { emptyOutDir: true },
});
function put(name, bytes) {
  fs.writeFileSync("dist/" + name, bytes);
}
let licenses =
  fs.readFileSync("LICENSE", "utf8") +
  "\nGateway workspace link · © John P. Barros III, all rights reserved.\n";
for (const key of Object.keys(
  JSON.parse(fs.readFileSync("package-lock.json")).packages,
)) {
  if (
    !key ||
    !fs.existsSync(key) ||
    JSON.parse(fs.readFileSync("package-lock.json")).packages[key].dev
  )
    continue;
  for (const file of fs
    .readdirSync(key)
    .filter((x) => /^(license|notice|ofl)(\.\w+)?$/i.test(x)))
    licenses += "\n" + key + "\n" + fs.readFileSync(key + "/" + file, "utf8");
}
put("notices.txt", licenses);
installReader("dist");
const icons = [];
for (const [name, size] of [
  ["icon", 192],
  ["apple", 180],
  ["large", 512],
  ["share", 1200],
]) {
  const wide = size === 1200;
  put(
    name + ".png",
    new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        size +
        '" height="' +
        (wide ? 630 : size) +
        '" viewBox="' +
        (wide ? "0 0 1200 630" : "0 0 512 512") +
        '"><rect width="100%" height="100%" fill="#0d2234"/><g fill="white" transform="' +
        (wide ? "translate(40 120) scale(.75)" : "scale(1)") +
        '"><path d="M70 181L256 92 442 181 256 270Z M70 250L113 230 256 298 399 230 442 250 256 340Z M70 320L113 300 256 368 399 300 442 320 256 410Z"/></g>' +
        (wide
          ? '<g font-family="Georgia" fill="white"><text x="425" y="320" font-size="144">Lex 4i</text><text x="425" y="397" font-size="43">Legal evidence workstation</text></g>'
          : "") +
        "</svg>",
    )
      .render()
      .asPng(),
  );
  if (name !== "apple" && !wide)
    icons.push({
      src: "/" + name + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    });
}
put(
  "app.webmanifest",
  JSON.stringify({
    name: "Lex 4i sandbox",
    display: "standalone",
    start_url: "/",
    icons,
  }),
);
put(
  "_headers",
  `/*
  Content-Security-Policy: default-src 'none'; script-src https://barros-lex-4i.netlify.app/assets/ 'wasm-unsafe-eval'; connect-src 'self'; font-src 'self' data:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
/assets/*
  Cache-Control: public, max-age=3600
`,
);
import presentPublicIdentity from "../presentation/install.mjs";
presentPublicIdentity("dist");
