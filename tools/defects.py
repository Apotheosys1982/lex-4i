import sys, tempfile, json
from pathlib import Path
from lex_4i.publication import *
from lex_4i.intake import *

root = Path(sys.argv[1])


def reject(name, fn):
    try:
        fn()
    except ValueError:
        print("Rejected", name)
        return
    raise AssertionError(name)


def observe(recognized):
    check((root / "unknown.txt").read_text().strip() in recognized)


observe(ocr(Image.open(root / "scan.png"))["text"])
reject("fixed OCR", lambda: observe("SIMULATED"))
reject("predetermined fields", lambda: observe("Example review 0000"))
with tempfile.TemporaryDirectory() as temp:
    d = Path(temp)
    path = d / "cosmetic.pdf"
    c = start(path)
    draw(c, 60, 600, "HIDDEN421")
    c.rect(50, 560, 270, 70, stroke=0, fill=1)
    c.save()
    reject("cosmetic overlay", lambda: check(not run("pdftotext", path, "-").strip()))
    reject("unwritten export", lambda: check((d / "never.pdf").exists()))
    reject("incorrect source", lambda: verify(path, ["expected text"]))
    reject(
        "unverified form",
        lambda: overlay(
            root / "MC-025.pdf", {"FillText6": "x"}, d / "form.pdf", "0000"
        ),
    )
    reject("overflow", lambda: draw(start(d / "invalid.pdf"), 50, 500, "A" * 200))
print("PASS negative exports, OCR, source and field controls")
