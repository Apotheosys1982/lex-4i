## Recover the Surface edition v0.2.0-rc.2

Check out tag `v0.2.0-rc.2` in a separate clone of [the repository](https://github.com/Apotheosys1982/lex-4i). Compare the tracked file hashes with the release inventory before following the installation guide. The release delta bundle needs public parent `c1eeda7c08a6113e8812f4bb0c82709bf8510bcf`. Verify with `git bundle verify` inside a clone containing the parent. Keep previous releases and personal state separate. Use synthetic or redacted material. Private access stays disabled in the public workspace. No legal submissions.

# Independent reconstruction

Verify the release checksums against an independent release record, run git bundle verify from a repository and clone the bundle with git clone -b main lex-4i.bundle fresh. Check the tag, git fsck --full and [installation](INSTALLATION.md). Keep a copy of the prior editable inputs and approved template. Restore a vault from its own separately protected backup. Never substitute public fixtures for missing business records. No credentials are part of the source bundle.

The Python wheel covers the CLI. Use the repository or bundle for the complete system. For offline rehydration retain reviewed, licensed archives from tools/dependencies.mjs, the npm and uv caches, wheels, system tools and fonts. The script checks archive bytes before installation. No model cache is needed. Offline success using populated caches is not a first-install guarantee.

## Reproduction for authorized reviewers

Use isolated approved checkouts and test identities. Set CLAIMS, VOICE, GATEWAY and EIL to absolute owner roots. Use the original private VoiceForge platform for the bridge test. Build Gateway rc.4 with LEX pointing at this checkout. Its Chromium tests use isolated state. Do not run build or lifecycle tests on an active installation. Run the Lex preview on port 4516 as described in INSTALLATION. In a second terminal activate the same Python environment.

```sh
export PYTHONPATH="$PWD" LEX="$PWD"
export OUT="$(mktemp -d)"
python tools/forms.py "$OUT" MC-025 RCI-1
python tools/challenge.py "$OUT" "$LIBERATION/LiberationSans-Regular.ttf"
python tools/workflow.py "$OUT" "$OUT/independent" --large
node test/browser.mjs
node test/browser-contract.mjs
python tools/defects.py "$OUT"
node tools/verify-deploy.mjs
```

For a formal review, export POLICY_SHA256 from the externally approved, read-only policy, verify the runner and test sources from that same checkout, then run node tools/acceptance.mjs and redirect stdout to a fresh JSON file. The candidate policy digest was 2cac50aee855068e048d4b63d9845be5b21c9b23c309d8d485da1d87e7ab78f7. The runner checks the pinned EIL implementation, exact requirement coverage, implementation identities, duplicate reader imports and dispositions. Its checks are necessary and incomplete. A separate person must review policy changes, extracted material, test meaning, license treatment, visual quality and production suitability. This run used a frozen copy, without independent human sign-off.

If publisher bytes change, preserve the prior locally approved form and review the new version before changing the registry. Never silently override digest failure. Keep disabled public access intact during recovery.
