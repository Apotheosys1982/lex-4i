import fs from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const gateway =
  "barros-remote-gateway/83a49eeef7630719b4a8ce85831641050f04b4c2/";
fs.mkdirSync("vendor", { recursive: true });
for (const [source, file, sha] of [
  [
    gateway + "vendor/barros-document-reader-1.0.0.tgz",
    "reader.tgz",
    "d7430923f3196facdd0aba03e68085085530906205393ff88959495bc9f45325",
  ],
  [
    "barros-remote-gateway/58fcf9dcdbf47ba0c52ff44958ad9f081f0d1acb/ui/WorkspaceLink.jsx",
    "WorkspaceLink.jsx",
    "215eca8c95aba5db7f99fcc7d6bcfd7dcf3f213ccb6e99c528cfe1c0aaeeb8c4",
  ],
  [
    "barros-fieldnote/9647939851cfebfcbb6fac9b7ac0165e146857a2/vendor/barros-cooperative-runtime-0.1.0-rc.10.tgz",
    "runtime.tgz",
    "80d533007499c367922096d81ab5a9788cf3869e12efadbdb77c06506b56bfa2",
  ],
]) {
  const path = "vendor/" + file;
  const data = fs.existsSync(path)
    ? fs.readFileSync(path)
    : execFileSync(
        "curl",
        [
          "-fsSL",
          "--retry",
          "2",
          "https://raw.githubusercontent.com/Apotheosys1982/" + source,
        ],
        { maxBuffer: 2e6 },
      );
  if (createHash("sha256").update(data).digest("hex") !== sha)
    throw Error(file + " integrity mismatch");
  if (!fs.existsSync(path)) fs.writeFileSync(path, data);
  console.log(file, sha);
}
