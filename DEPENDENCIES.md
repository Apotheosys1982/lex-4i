# Component ownership

Original Lex code retains its MIT license. Separately owned software retains its terms. This repository references authorized BARROS packages through pinned source locations. It does not relicense them. Source inspection and use of the published evaluation site do not convey deployment or reuse rights for restricted dependencies. Obtain the owner's authorization before installing those components. Distribution of the evaluation build was authorized for this project. See [runtime terms](https://github.com/Apotheosys1982/barros-cognitionforge/blob/v0.1.0-rc.10/LICENSE) and [Gateway terms](https://github.com/Apotheosys1982/barros-remote-gateway/blob/v0.1.0-rc.4/LICENSE).

| Component | Authority and version | Integration |
|---|---|---|
| DocumentReader | ClaimsForge 0.5.0, package 1.0.0 | Exact archive from Gateway 83a49ee. Acceptance compares installed sources to the ClaimsForge owner. No order registry is imported. |
| Cooperative runtime | CognitionForge 0.1.0-rc.10 | Pinned Fieldnote distribution at 9647939. Browser executive only. |
| Public workspace state | Remote Gateway 58fcf9d | Owner-supplied disabled component. No deployment pin. |
| Authorization and delivery | Remote Gateway rc.4 | Installation contract 1, independent of public sandbox. |
| Acceptance | Engineering Intervention Ledger 8f14cab | Pinned reviewer interface. No changes made upstream. |

[Exact package digests](tools/dependencies.mjs) · [npm integrity lock](package-lock.json) · [Python stack](requirements.lock) · [Browser notices](https://barros-lex-4i.netlify.app/notices.txt)

Python packages and system commands are installed independently. ReportLab produces native PDFs. Pillow handles pixel operations. pypdf, pdfplumber and external Poppler commands support structure, extraction and verification. PyMuPDF is not bundled. Typst and WeasyPrint are secondary test paths. No third-party binary, official blank PDF, OCR model or font file is relicensed by the Lex MIT grant. The renderer embeds subsets of separately installed Liberation fonts. Official form data is a locator and geometry inventory. Retrieve originals directly from their publishers. Review component terms before derivative redistribution. See the installed [metadata inventory](docs/proof/stack.json).
