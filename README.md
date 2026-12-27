# Lex 4i

[![Lex 4i v0.2.0-rc.2](docs/surface/release.svg)](https://github.com/Apotheosys1982/lex-4i/releases/tag/v0.2.0-rc.2) · [**Open the live workspace**](https://barros-lex-4i.netlify.app/) · [Mobile view](docs/surface/mobile.webp) · [Verification](docs/surface/BLACKBOX.json)

Move from a source record to its timeline and compare it with a draft. Surface navigation and theme controls keep the document typography intact.

![Lex 4i public view](docs/surface/desktop.webp)

Use synthetic or redacted material. Private access stays disabled in the public workspace. No legal submissions.

<a href="https://barros-lex-4i.netlify.app/"><img alt="Open sandbox" src="docs/badges/start.svg"></a> <a href="ARCHITECTURE.md"><img alt="Read architecture" src="docs/badges/design.svg"></a> <a href="RECOVERY.md"><img alt="Verify recovery" src="docs/badges/restore.svg"></a>

[**Try the live workstation**](https://barros-lex-4i.netlify.app/) · [v0.2.0-rc.2](https://github.com/Apotheosys1982/lex-4i/releases/tag/v0.2.0-rc.2) · [Evaluation guide](docs/REVIEW.md) · [Verification](BLACKBOX.md) · [Changes](CHANGELOG.md)

Lex 4i helps a reviewer trace a draft back to the records it cites. The name draws on *lex fori*. The workflow keeps the forum, source and human decision visible at each step.

**Intake → Index → Interpret → Instrument**

![Lex 4i synthetic matter overview](docs/proof/desktop.png)

## Check a record yourself

Use a redacted or synthetic document. Try the [scanned hearing record](examples/synthetic/unknown.pdf) or supply your own. Choose **Add evidence**, inspect the image alongside the transcription, verify a quotation and cite it in a draft. Review unmatched lines before downloading a PDF. Compare the receipt with the saved file.

| Environment | What runs | Boundary |
|---|---|---|
| [Public workstation](https://barros-lex-4i.netlify.app/) | Local PDF.js and Tesseract.js processing, labeled-field comparison, chronology, quotation checks, temporary drafts, PDF preview and download | No private access. Refresh clears the working matter. Downloads remain on your device. |
| [Private extension](GATEWAY.md) | Authorized shared evidence, versioned review notes and controlled original retrieval | Separate network, identity and matter grants. Fresh uploads required. |
| [Operator CLI](INSTALLATION.md) | Structured Markdown analysis, native OCR, private index, review copies, controlled forms and page verification | Separate local storage. Use a trusted, isolated host. |

**Access Private Workspace** is temporarily disabled on public sites. Use the organization's independent entry point. Never paste an access key into the sandbox.

## Inspect the outputs

[ReportLab memorandum](examples/synthetic/review.pdf) · [Editable source](examples/synthetic/review.json) · [Pleading format example](examples/synthetic/pleading.pdf) · [Browser PDF](examples/synthetic/browser.pdf) · [Mobile viewport](docs/proof/mobile.png) · [Form inventory](forms/README.md)

The original Markdown harness is available without the browser or host production dependencies.

```sh
python3 -m lex_4i.cli run sample_matter --out outputs/sample_run
```

[Original workflow](docs/WORKFLOW.md) · [Template presets](docs/TEMPLATES.md) · [Security](SECURITY.md) · [Agent contract](CONTRACT.md) · [Outstanding requirements](docs/requirements.json)

This candidate supports human review. It provides document tools, not legal advice. It cannot sign, send, file or decide a matter. Only deterministic coordination has been exercised. Physical-device acceptance and production clearance are outstanding.

John P. Barros III · BARROS. The [MIT grant](LICENSE) for Lex does not extend to [separately owned components](DEPENDENCIES.md).

## Public presentation

[Open Lex 4i](https://barros-lex-4i.netlify.app/) · [Install identity and release notes](presentation/RELEASE.md)

[![Public preview for Lex 4i](presentation/files/barros-card-e4db3fcde2.jpg)](https://barros-lex-4i.netlify.app/)
