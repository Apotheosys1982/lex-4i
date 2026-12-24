"""Private, operator-directed production. Never files or signs documents."""

import io, json, os, re, tempfile, unicodedata
from pathlib import Path
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw, ImageChops
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader, PdfWriter
import pdfplumber
from .intake import check, sha, ocr, render, run, now


def fonts():
    for label, name in [
        ("LexBody", "Serif-Regular"),
        ("LexHeading", "Serif-Bold"),
        ("LexSans", "Sans-Regular"),
        ("LexBold", "Sans-Bold"),
    ]:
        pm.registerFont(
            TTFont(
                label,
                str(Path(os.environ["LIBERATION"]) / ("Liberation" + name + ".ttf")),
            )
        )


def start(target):
    fonts()
    c = Canvas(
        str(target),
        pagesize=(612, 792),
        invariant=1,
        pageCompression=1,
        initialFontName="LexBody",
    )
    c.setAuthor("Lex 4i")
    c.setTitle("Human review copy")
    return c


def draw(c, x, y, text, font="LexSans", size=9, width=500):
    check(pm.stringWidth(text, font, size) <= width, "Line overflow")
    check(
        all(ord(t) in pm.getFont(font).face.charWidths for t in text),
        "Unsupported glyph",
    )
    c.setFont(font, size)
    c.drawString(x, y, text)


def compose(data, out):
    check(not Path(out).exists(), "Use a new revision")
    buf = io.BytesIO()
    c = startbuf(buf)
    title = data["title"]
    identity = data["matter"] + "    /    " + data["revision"]
    n = 0

    def new():
        nonlocal n
        if n:
            c.showPage()
        n += 1
        c.setFillColorRGB(0.055, 0.16, 0.24)
        draw(c, 54, 744, "B A R R O S     /     " + identity, "LexBold", 9, 376)
        draw(c, 455, 744, "REVIEW  ONLY", "LexBold", 9, 105)
        c.setStrokeColorRGB(0.48, 0.53, 0.55)
        c.line(54, 731, 558, 731)
        c.line(54, 57, 558, 57)
        draw(c, 54, 38, title, "LexSans", 9, 407)
        draw(c, 500, 38, f"Page {n}")
        if n == 1:
            draw(c, 54, 684, title, "LexHeading", 24.4, 504)
        return 648 if n == 1 else 704

    y = new()
    for i, s in enumerate(data["sections"], 1):
        if y < 162:
            y = new()
        key = "section" + str(i)
        c.bookmarkPage(key)
        c.addOutlineEntry(s["title"], key)
        draw(c, 54, y, str(i) + ".   " + s["title"], "LexBold", 12, 504)
        y -= 14
        for text in s["lines"]:
            check(
                all(
                    t in "\n" or ord(t) in pm.getFont("LexBody").face.charWidths
                    for t in text
                ),
                "Unsupported glyph",
            )
            p = Paragraph(
                escape(text),
                ParagraphStyle(
                    "prose", fontName="LexBody", fontSize=11.4, leading=15.3
                ),
            )
            while True:
                if y < 118:
                    y = new()
                w, h = p.wrap(504, y - 76)
                if h <= y - 76:
                    p.drawOn(c, 54, y - h)
                    y -= h + 9
                    break
                parts = p.split(504, y - 76)
                if not parts:
                    y = new()
                    continue
                first, p = parts
                _, h = first.wrap(504, y - 76)
                first.drawOn(c, 54, y - h)
                y = new()
        y -= 14
    if data.get("rows"):
        for row in data["rows"]:
            if y < 114:
                y = new()
            check(
                len(row) == 2
                and all(
                    pm.stringWidth(t, "LexSans", 10) < w - 14
                    for t, w in zip(row, [132, 372])
                )
            )
            t = Table([row], colWidths=[132, 372], rowHeights=[21])
            t.setStyle(
                TableStyle(
                    [
                        ("FONT", (0, 0), (-1, -1), "LexSans", 10),
                        ("LINEBELOW", (0, 0), (-1, -1), 0.3, "#adb5bd"),
                    ]
                )
            )
            t.wrapOn(c, 504, 21)
            y -= 21
            t.drawOn(c, 54, y)
    if y < 155:
        y = new()
    c.line(54, y - 36, 269, y - 36)
    draw(c, 54, y - 52, "Reserved for authorized review   /   Unsigned")
    c.save()
    with Path(out).open("xb") as f:
        f.write(buf.getvalue())


def startbuf(buf):
    fonts()
    return Canvas(
        buf,
        pagesize=(612, 792),
        invariant=1,
        pageCompression=1,
        initialFontName="LexBody",
    )


def pleading(lines, out):
    check(not Path(out).exists())
    c = start(out)
    count = 1 + (max(0, len(lines) - 19) + 27) // 28
    for n in range(1, count + 1):
        c.setStrokeColorRGB(0.17, 0.2, 0.22)
        c.line(66, 66, 66, 749)
        c.line(69, 66, 69, 749)
        c.line(561, 66, 561, 749)
        for i in range(28):
            draw(c, 42, 731 - 24 * i, str(i + 1), "LexSans", 9)
        if n == 1:
            draw(c, 80, 731, "SYNTHETIC MATTER     /     FORMAT REVIEW", "LexBold", 11)
            draw(c, 80, 683, "Example claimant", "LexHeading", 12)
            draw(c, 80, 635, "and Example organization", "LexBody", 12)
            draw(c, 316, 683, "No case number assigned", "LexBody", 12)
            draw(c, 316, 635, "DRAFT DECLARATION", "LexBold", 12)
            c.line(304, 700, 304, 562)
            c.line(70, 562, 561, 562)
            draw(
                c,
                80,
                539,
                "This is a format demonstration and is not a filed pleading.",
                "LexBody",
                11,
            )
        for i in range(9 if n == 1 else 0, 28):
            if lines:
                draw(c, 80, 731 - 24 * i, lines[0], "LexBody", 11.4, 473)
                lines = lines[1:]
        c.line(70, 58, 561, 58)
        draw(c, 80, 39, "Example matter    /    Draft declaration")
        draw(c, 480, 39, f"Page {n} of {count}")
        c.showPage()
    c.save()


def verify(path, required=(), dpi=80, preview=None, embedded=True):
    path = Path(path).resolve()
    txt = run("pdftotext", "-layout", path, "-").decode()
    check(
        all(" ".join(s.split()) in " ".join(txt.split()) for s in required),
        "Missing substantive source",
    )
    fonts = run("pdffonts", path).decode().splitlines()[2:]
    if embedded:
        check(
            fonts
            and all(
                re.search(r"\byes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$", f)
                for f in fonts
            ),
            "Unembedded font",
        )
    info = run("pdfinfo", path).decode()
    count = int(re.search(r"Pages:\s*(\d+)", info)[1])
    check(count == len(PdfReader(path).pages))
    images = []
    with pdfplumber.open(path) as pdf:
        for n, p in enumerate(pdf.pages, 1):
            check(abs(p.width - 612) < 1 and abs(p.height - 792) < 1, "Geometry")
            check(
                all(
                    -1 <= w["x0"]
                    and w["x1"] <= 613
                    and w["top"] >= -1
                    and w["bottom"] <= 793
                    for w in p.chars
                ),
                "Clipping",
            )
            im = render(path, n, dpi)
            check(im.convert("L").getextrema()[0] < 230, "Blank page")
            if preview:
                im.save(Path(preview) / f"{path.stem}-{n}.png")
            images.append(sha(im.tobytes()))
            p.close()
    return dict(
        sha256=sha(path.read_bytes()),
        pages=count,
        fonts=fonts,
        textDigest=sha(txt.encode()),
        renders=images,
        visual="human acceptance outstanding",
        at=now(),
    )


def overlay(path, values, out, expected, supplement=None):
    check(
        sha(Path(path).read_bytes()) == expected and not Path(out).exists(),
        "Source revision or destination mismatch",
    )
    reader = PdfReader(path)
    writer = PdfWriter()
    seen = set()
    # Test the authoring layer independently before flattening known text boxes.
    editable = PdfWriter(clone_from=reader)
    editable.update_page_form_field_values(None, values, auto_regenerate=False)
    buf = io.BytesIO()
    editable.write(buf)
    found = PdfReader(buf).get_form_text_fields()
    check(
        all(found.get(k) == v for k, v in values.items()), "Field value failed readback"
    )
    for n, page in enumerate(reader.pages, 1):
        buf = io.BytesIO()
        c = startbuf(buf)
        for obj in page.get("/Annots", []):
            w = obj.get_object()
            key = w.get("/T")
            if key not in values:
                continue
            check(w.get("/FT") == "/Tx" and key not in seen)
            seen.add(key)
            x, y, r, b = map(float, w["/Rect"])
            size = min(10, b - y - 3)
            check(size >= 7 and values[key].strip() and "\n" not in values[key])
            draw(c, x + 2, b - size - 1.6, values[key], "LexSans", size, r - x - 4)
        c.showPage()
        c.save()
        if "/Annots" in page:
            del page["/Annots"]
        page.merge_page(PdfReader(buf).pages[0])
        writer.add_page(page)
    check(seen == set(values) and seen, "Unverified or missing field")
    if supplement:
        writer.append(str(supplement))
    with tempfile.TemporaryDirectory() as tmp:
        test = Path(tmp) / "proof.pdf"
        writer.write(test)
        text = run("pdftotext", "-layout", test, "-").decode()
        for value in values.values():
            check(value in text, "Unprintable field")
        for n in range(1, len(reader.pages) + 1):
            check(
                not ImageChops.difference(
                    render(test, n, 110), render(test, n, 110, True)
                ).getbbox(),
                "Annotation difference",
            )
        with Path(out).open("xb") as f:
            f.write(test.read_bytes())


def sanitize(path, out, rects, secrets):
    """Approved rectangles in PDF points from top-left. Export pixels only."""
    check(
        secrets and all(t.strip() for t in secrets) and rects and not Path(out).exists()
    )
    src = PdfReader(path)
    check(
        0 < len(src.pages) <= 60
        and all(
            str(k) in {str(i + 1) for i in range(len(src.pages))} and boxes
            for k, boxes in rects.items()
        )
    )
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp) / "clean.pdf"
        c = start(tmp)
        for n, page in enumerate(PdfReader(path).pages, 1):
            im = render(path, n, 216)
            w, h = map(float, (page.mediabox.width, page.mediabox.height))
            check(page.rotation == 0 and abs(w / h - im.width / im.height) < 0.002)
            c.setPageSize((w, h))
            for x, y, r, b in rects.get(str(n), []):
                check(0 <= x < r <= w and 0 <= y < b <= h)
                ImageDraw.Draw(im).rectangle(
                    (
                        int(x * im.width / w),
                        int(y * im.height / h),
                        int(r * im.width / w) + 1,
                        int(b * im.height / h) + 1,
                    ),
                    fill="black",
                )
            c.drawImage(ImageReader(im), 0, 0, w, h)
            c.showPage()
        c.save()
        d = PdfReader(tmp)
        check(
            "/Names" not in d.root_object
            and "/OpenAction" not in d.root_object
            and "/Metadata" not in d.root_object
        )
        check(
            not d.attachments
            and not d.get_fields()
            and not run("pdftotext", tmp, "-").strip()
        )
        for n, p in enumerate(d.pages, 1):
            check("/Annots" not in p and len(p.images) == 1)
            text = ocr(render(tmp, n, 200))["text"]
            check(
                not any(
                    s.casefold() in text.casefold() or s.encode() in tmp.read_bytes()
                    for s in secrets
                ),
                "Residual disclosure",
            )
        with Path(out).open("xb") as f:
            f.write(tmp.read_bytes())
    return dict(
        sha256=sha(Path(out).read_bytes()),
        pages=len(d.pages),
        review="compare all approved regions visually",
    )


def assemble(entries, out):
    check(not Path(out).exists())
    w = PdfWriter()
    mapping = []
    for title, path in entries:
        offset = len(w.pages)
        w.append(str(path), outline_item=title)
        mapping.extend(
            [
                dict(source=title, original=n - offset + 1, assembled=n + 1)
                for n in range(offset, len(w.pages))
            ]
        )
    with Path(out).open("xb") as f:
        w.write(f)
    return mapping
