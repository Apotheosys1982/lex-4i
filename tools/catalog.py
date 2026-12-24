"""Inventory downloaded, publisher-controlled forms. No source documents are shipped."""

from pathlib import Path
import hashlib, json, re, sys, datetime
from pypdf import PdfReader

root = Path(sys.argv[1])
data = []
for id in [
    "MC-025",
    "RCI-1",
    "SUM-100",
    "SUM-200(A)",
    "CM-010",
    "CM-015",
    "CM-110",
    "FW-001",
]:
    path = root / (id + ".pdf")
    d = PdfReader(path)
    fields = []
    for i, p in enumerate(d.pages, 1):
        for ref in p.get("/Annots", []):
            a = ref.get_object()
            if a.get("/Subtype") != "/Widget":
                continue
            ancestor = a
            while "/Parent" in ancestor and not ancestor.get("/T"):
                ancestor = ancestor["/Parent"]
            fields.append(
                [
                    i,
                    str(ancestor.get("/T", "")),
                    str(ancestor.get("/FT", "")),
                    list(map(float, a["/Rect"])),
                    bool(ancestor.get("/Ff", 0) & 2),
                ]
            )
    rev = (
        "07/2024"
        if id == "RCI-1"
        else re.search(r"Effective:\s*([^<]+)", path.with_suffix(".html").read_text())[
            1
        ]
    )
    data.append(
        dict(
            id=id,
            url=path.with_suffix(".url").read_text().strip(),
            effective=rev,
            authority="California DIR"
            if id == "RCI-1"
            else "Judicial Council of California",
            retrieved=datetime.date.today().isoformat(),
            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            pages=len(d.pages),
            widgets=len(fields),
        )
    )
    Path("forms/" + id + ".json").write_text(
        json.dumps(fields, separators=(",", ":")) + "\n"
    )
Path("forms/catalog.json").write_text(json.dumps(data, indent=2) + "\n")
