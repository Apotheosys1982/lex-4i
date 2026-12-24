# Publisher registry · 1

The [catalog](catalog.json) links to eight California source PDFs. Each companion array lists page number, exposed widget key, type, native PDF rectangle in bottom-left coordinates and PDF required flag. Widget flags do not establish required legal inputs. Publisher pages and the displayed revision are authoritative for the reviewed copy. Recheck the current instructions before use.

[Judicial Council finder](https://selfhelp.courts.ca.gov/find-forms) · [MC-025](https://courts.ca.gov/sites/default/files/courts/default/2024-11/mc025.pdf) · [DIR RCI 1](https://www.dir.ca.gov/dlse/DLSEFormRCI-1.pdf)

Use python tools/forms.py with an output directory and optional IDs. This checks SHA-256 before accepting a PDF. Refreshes require publisher review. tools/catalog.py is a maintainer tool that expects matching .url, .pdf and self-help .html snapshots. Originals stay outside Git.

The locally exercised forms are MC-025 and RCI-1. See tools/workflow.py for synthetic text fields. Always provide an explicit source digest and inspect the placements. The editable field update is verified in memory. The print copy is produced separately on the original page geometry with text placed at the validated widget rectangles, annotations removed and an optional source-generated continuation. Blank text and excessive widths fail. This is a selected-field review fixture. Cross-page grouped fields, complex buttons, hidden values, signatures, full required-field mapping, nonfillable templates and official filing are not qualified. Do not use this process for PDF sanitization.
