# Production presets · 1

[Editable example](../examples/synthetic/review.json) · [ReportLab review](../examples/synthetic/review.pdf) · [Pleading demonstration](../examples/synthetic/pleading.pdf) · [Browser review](../examples/synthetic/browser.pdf)

The operator specification supplies the numeric presets. No matching historical generation source was recovered in the inspected locations. No historical matter content is included. REG-008 uses Typst with US Letter, Liberation Serif 11.5 pt and margins of 54 pt horizontally, 53 pt above and 51 pt below. The REG-010-inspired renderer uses ReportLab 4.4.10 with embedded Liberation Serif body at 11.4/15.3 pt, a 24.4 pt title, Liberation Sans labels, folios, numbered sections, ruled rows, bookmarks and a reserved execution line. The pleading preset uses 28 numbered positions, caption dividers and a page count. REG-009 and full historical dossier fidelity remain unverified.

Use the compose JSON structure in the example. title, matter and revision identify the draft. Each section has a title and lines. Optional rows are two-cell text pairs. Every change should use a new destination and fresh verification. A pleading job supplies lines already broken for the grid. Assembly accepts entries containing ordered title and path pairs. For fill, supply path, fields, sha256 and optional supplement. Redact jobs specify path, regions grouped by one-based page as arrays of top-left point rectangles [left, top, right, bottom], and known secrets. Protect job files like the original. Use only reviewed, unrotated material with matching geometry.

The host review copy preserves the source. Raster sanitation instead creates a new derivative with no searchable layer. Inspect every region independently, verify the correct coordinate frame, and examine the result for missed content. A clean automated check cannot authorize disclosure.

Browser drafts use pdf-lib and standard Latin fonts. The preview renders the draft via PDF.js. It does not reproduce native host templates.
