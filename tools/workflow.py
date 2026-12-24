"""Fresh synthetic acceptance, runnable with no private matter or model."""

import csv, io, json, os, sys, resource, time, re, shutil
from pathlib import Path
from email.message import EmailMessage
from PIL import Image, ImageDraw, ImageFont
from lex_4i.intake import *
from lex_4i.publication import compose, pleading, verify, overlay, sanitize, assemble
from reportlab.pdfgen.canvas import Canvas
from docx import Document
from difflib import SequenceMatcher

start = time.monotonic()
data, out = map(Path, sys.argv[1:3])
out.mkdir(mode=0o700)
vault = out / ".vault"
catalog = json.loads(Path("forms/catalog.json").read_text())
receipts = {}


def publish(name, **kwargs):
    receipts[name] = verify(out / (name + ".pdf"), **kwargs)
    print(name, receipts[name]["pages"], round(time.monotonic() - start, 2), flush=True)


def add(f):
    return ingest(vault, f.name, f.read_bytes())


term = (data / "unknown.txt").read_text().strip()
source = add(data / "unknown.pdf")
check(term in source["pages"][0]["text"] and source["pages"][1]["nativeWords"])
check(add(data / "unknown.pdf")["duplicate"])
searchable(data / "unknown.pdf", out / "searchable.pdf")
check(term in run("pdftotext", out / "searchable.pdf", "-").decode())
mail = EmailMessage()
mail["Subject"] = "Reply"
mail.set_content("2025-08-07\nAmount: 3700\nEmail: example@example.invalid")
mail.add_attachment(
    (data / "scan.png").read_bytes(),
    maintype="image",
    subtype="png",
    filename="copy.png",
)
# Freeze the synthetic MIME delimiter so repeated builds preserve the source digest.
mail.set_boundary("===============7612921687561642853==")
(out / "reply.eml").write_bytes(mail.as_bytes())
reply = ingest(vault, "reply.eml", mail.as_bytes())
check(reply["attachments"] and reply["pages"][0]["sensitivity"])
doc = Document()
doc.add_paragraph("Revised response")
doc.save(out / "reply.docx")
check("Revised response" in add(out / "reply.docx")["pages"][0]["text"])
for ext, s in [
    ("csv", "item,amount\nA,2700"),
    ("psv", "item|amount\nA|2700"),
    ("md", "### Response"),
    ("json", '{"claim":false}'),
]:
    ingest(vault, "source." + ext, s.encode())
from lex_4i.workstation import index

registry = index(vault)
check(registry["conflicts"] and len(registry["events"]) >= 2)
(out / "evidence.json").write_text(json.dumps(registry, indent=2))
original = "Amount: 2700"
response = "Amount: 3700"
check(original in source["pages"][0]["text"] and response in reply["pages"][0]["text"])
job = dict(
    title="Evidence review memorandum",
    matter="EXAMPLE 014",
    revision="R2",
    sections=[
        dict(
            title="Scope and method",
            lines=[
                "This synthetic review compares a scanned hearing record with a later response. The figures below are transcriptions. Confirm them against the original records before relying on the comparison."
            ],
        ),
        dict(
            title="Evidence comparison",
            lines=[
                f"{term} records “{original}” [Exhibit A, page 1]. The reply states “{response}” [Exhibit B, page 1]. The records differ by 1,000."
            ],
        ),
        dict(
            title="Alternative explanation",
            lines=[
                "The reply could reflect a revised period or an adjustment. Neither record identifies the accounting period. A change in amount alone does not establish the reason for it."
            ],
        ),
        dict(
            title="Request for corroboration",
            lines=[
                "Please provide the original register, the period covered by each entry and any dated adjustment. Retain the conflict as unresolved until those records have been reconciled."
            ],
        ),
    ],
    rows=[
        [
            "Exhibit A   /   p. 1",
            "Original hearing record    ·    " + source["sha256"][:18],
        ],
        ["Exhibit B   /   p. 1", "Reply    ·    " + reply["sha256"][:18]],
    ],
)
(out / "review.json").write_text(json.dumps(job, indent=2))
compose(job, out / "review.pdf")
publish(
    "review",
    required=[
        job["title"],
        job["revision"],
        *[line for item in job["sections"] for line in item["lines"]],
    ],
)
compose(job, out / "repeat.pdf")
check((out / "repeat.pdf").read_bytes() == (out / "review.pdf").read_bytes())
pleading(
    [
        "1.   The supplied record contains two different reported amounts.",
        "2.   The underlying register remains outstanding.",
        "3.   See Exhibit A, page 1 and Exhibit B, page 1.",
    ],
    out / "pleading.pdf",
)
publish("pleading", required=["Page 1 of 1", "not a filed pleading"])
for id, fields in [
    (
        "MC-025",
        dict(
            FillText6="SYNTHETIC SAMPLE",
            FillText4="Training example only. See attached review.",
        ),
    ),
    ("RCI-1", {"8 Your FIRST NAME": "SYNTHETIC", "9 Your LAST NAME": "EXAMPLE"}),
]:
    f = next(x for x in catalog if x["id"] == id)
    overlay(
        data / (id + ".pdf"),
        fields,
        out / (id + ".pdf"),
        f["sha256"],
        out / "review.pdf",
    )
    publish(id, required=["SYNTHETIC"], embedded=False)
private = out / "seeded.pdf"
c = Canvas(str(private), pagesize=(612, 792))
c.setTitle("SEED48921")
c.setFont("Helvetica", 20)
c.drawString(70, 714, "SEED48921")
c.drawString(70, 560, "Approved information")
c.showPage()
c.save()
receipts["sanitation"] = sanitize(
    private, out / "clean.pdf", {"1": [[50, 42, 280, 105]]}, ["SEED48921"]
)
check("Approved" in ocr(render(out / "clean.pdf", 1))["text"])
try:
    sanitize(private, out / "invalid.pdf", {"1": [[50, 200, 120, 260]]}, ["SEED48921"])
except ValueError:
    pass
else:
    raise RuntimeError("leak accepted")
import typst, weasyprint

(out / "sample.typ").write_text(
    '#set page(paper: "us-letter",margin:(x:54pt,top:53pt,bottom:51pt))\n#set text(font:"Liberation Serif",size:11.5pt)\n= Evidence review\nSynthetic correspondence for review.'
)
typst.compile(
    str(out / "sample.typ"),
    output=str(out / "secondary.pdf"),
    font_paths=[os.environ["LIBERATION"]],
)
publish("secondary", required=["Synthetic correspondence"])
weasyprint.HTML(
    string="<style>@page {size:letter}body{font:12pt serif}</style>Review copy"
).write_pdf(str(out / "print.pdf"))
publish("print", required=["Review copy"])
dot = b'digraph Evidence { "Hearing record" -> "Amount conflict"; "Reply" -> "Amount conflict"; }'
(out / "record.dot").write_bytes(dot)
for ext in ["svg", "pdf"]:
    (out / ("record." + ext)).write_bytes(run("dot", "-T" + ext, out / "record.dot"))
if "--large" in sys.argv:
    then = time.monotonic()
    entries = [("Review", out / "review.pdf")]
    for n in range(1, 160):
        f = out / f"entry-{n}.pdf"
        compose(
            dict(
                job,
                title=f"Exhibit {n:03d}",
                sections=[
                    dict(
                        title="Synthetic register",
                        lines=[
                            f"Entry {n:03d} is a synthetic pagination and indexing fixture."
                        ],
                    )
                ],
            ),
            f,
        )
        entries.append((f"Entry {n:03d}", f))
    index = assemble(entries, out / "dossier.pdf")
    (out / "map.json").write_text(json.dumps(index))
    check(len(index) == 160)
    elapsed = time.monotonic() - then
    publish("dossier", dpi=50, required=[f"Entry {i:03d}" for i in range(1, 160)])
    receipts["dossier"]["assemblySeconds"] = elapsed
receipts["resources"] = dict(
    seconds=time.monotonic() - start,
    macPeakBytes=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
)
(out / "proof.json").write_text(json.dumps(receipts, indent=2))
print("PASS synthetic publication", receipts["resources"])
