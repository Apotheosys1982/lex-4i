"""Trusted local operator entry. Untrusted derivatives stay in a private vault."""

from pathlib import Path
import csv, email, hashlib, io, json, os, re, subprocess, tempfile, time, uuid, zipfile
from datetime import datetime, timezone
from email import policy
from PIL import Image, ImageOps, ImageFilter, ImageStat
from defusedxml import ElementTree
import pdfplumber
from pypdf import PdfReader, PdfWriter

Image.MAX_IMAGE_PIXELS = 24000000


def check(ok, reason="Processing limit or invalid source"):
    if not ok:
        raise ValueError(reason)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def now():
    return datetime.now(timezone.utc).isoformat()


def run(*args, timeout=60):
    return subprocess.run(
        [str(x) for x in args],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        timeout=timeout,
        env={**os.environ, "OMP_THREAD_LIMIT": "1"},
    ).stdout


def render(path, n, scale=200, hide=False):
    return Image.open(
        io.BytesIO(
            run(
                "pdftoppm",
                "-png",
                "-singlefile",
                "-scale-to",
                int(scale * 11),
                "-f",
                n,
                "-l",
                n,
                *(["-hide-annotations"] if hide else []),
                Path(path).resolve(),
            )
        )
    ).convert("RGB")


def normalize(im, rotate=0, deskew=False):
    check(im.width * im.height <= 24000000)
    im = ImageOps.exif_transpose(im)
    if "A" in im.getbands():
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.getchannel("A"))
        im = bg
    im = ImageOps.autocontrast(im.convert("L"))
    if max(im.size) < 600:
        im = im.resize((im.width * 4, im.height * 4), Image.Resampling.LANCZOS)
    if rotate:
        im = im.rotate(rotate, expand=True, fillcolor=255)
    if deskew:
        tiny = im.copy()
        tiny.thumbnail((700, 700))

        def score(a):
            t = tiny.rotate(a, fillcolor=255).resize(
                (1, tiny.height), Image.Resampling.BOX
            )
            return ImageStat.Stat(t).var[0]

        im = im.rotate(max([0, -1, 1, -2, 2, -3, 3], key=score), fillcolor=255)
    return im


def ocr(image, region=None):
    if region:
        image = image.crop(region)
    buf = io.BytesIO()
    image.save(buf, "PNG")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "page.png"
        path.write_bytes(buf.getvalue())
        raw = run(
            "tesseract", path, "stdout", "-l", "eng", "--psm", "3", "tsv"
        ).decode()
    words = []
    lines = {}
    for row in csv.DictReader(io.StringIO(raw), delimiter="\t", quoting=csv.QUOTE_NONE):
        if not row["text"] or float(row["conf"]) < 0:
            continue
        words.append(
            [
                row["text"],
                *[int(row[k]) for k in ("left", "top", "width", "height")],
                float(row["conf"]),
            ]
        )
        key = tuple(row[k] for k in ("block_num", "par_num", "line_num"))
        lines.setdefault(key, []).append(row["text"])
    return dict(
        engine=run("tesseract", "--version").decode().splitlines()[0],
        text="\n".join(" ".join(line) for line in lines.values()),
        words=words,
        pixels=image.size,
        region=region,
        confidence=round(sum(w[-1] for w in words) / len(words), 2) if words else None,
    )


PATTERNS = {
    "email": r"\b[\w.+-]+@[\w.-]+\.\w+",
    "identifier": r"\b\d{3}[- ]\d\d[- ]\d{4}\b",
    "phone": r"\b\d{3}[-. ]?\d{3}[-. ]?\d{4}\b",
    "personal": r"(?i)\b(?:name|address|dob|date of birth|employee id|account|routing|salary|bank)\s*[:#].{1,90}",
    "financial": r"\b(?:\d[ -]?){13,19}\b",
}


def flags(s, terms=()):
    return [key for key, p in PATTERNS.items() if re.search(p, s)] + (
        ["custom"] if any(t.casefold() in s.casefold() for t in terms) else []
    )


def analyze(raw, ext, rotate=0, deskew=False, force=False):
    if ext == "pdf":
        check(raw.startswith(b"%PDF-"))
        doc = PdfReader(io.BytesIO(raw))
        check(not doc.is_encrypted and 0 < len(doc.pages) <= 250)
        with (
            tempfile.TemporaryDirectory() as t,
            pdfplumber.open(io.BytesIO(raw)) as pdf,
        ):
            path = Path(t) / "source.pdf"
            path.write_bytes(raw)
            for n, p in enumerate(pdf.pages, 1):
                check(max(p.width, p.height) < 5000 and len(p.chars) < 100000)
                text = p.extract_text() or ""
                page = dict(
                    text=text,
                    engine="pdfplumber",
                    points=[p.width, p.height],
                    tables=p.extract_tables() if 3 < len(p.edges) < 500 else [],
                    nativeWords=[
                        [w[k] for k in ("text", "x0", "top", "x1", "bottom")]
                        for w in p.extract_words()
                    ],
                )
                if force or len(text.strip()) < 20 or p.images:
                    layer = ocr(normalize(render(path, n), rotate, deskew))
                    page.update(
                        native=text,
                        ocr=layer,
                        disagreement=bool(
                            text and text.split() != layer["text"].split()
                        ),
                    )
                    if not text.strip():
                        page.update(text=layer["text"], engine=layer["engine"])
                yield page
                p.close()
    elif ext in ("jpg", "jpeg", "png"):
        im = Image.open(io.BytesIO(raw))
        check(im.format in ("JPEG", "PNG"))
        yield ocr(normalize(im, rotate, deskew))
    elif ext == "docx":
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            check(
                len(z.infolist()) <= 800
                and sum(m.file_size for m in z.infolist()) < 30000000
                and not any("vbaproject" in x.lower() for x in z.namelist())
            )
            tree = ElementTree.fromstring(z.read("word/document.xml"))
            yield dict(
                text="\n".join(
                    "".join(t.text or "" for t in p.findall(".//{*}t"))
                    for p in tree.findall(".//{*}p")
                ),
                engine="DOCX body",
            )
    elif ext == "eml":
        msg = email.message_from_bytes(raw, policy=policy.default)
        check(len(msg.keys()) and msg.get("Subject") is not None)
        part = msg.get_body(preferencelist=("plain",))
        yield dict(
            text=msg["Subject"] + "\n" + (part.get_content() if part else ""),
            engine="MIME plain text",
        )
    else:
        check(ext in ("txt", "md", "psv", "csv", "json"))
        s = raw.decode("utf-8-sig")
        check("\x00" not in s)
        if ext == "json":
            json.loads(s)
        yield dict(
            text=s,
            engine="UTF-8",
            tables=[
                list(csv.reader(io.StringIO(s), delimiter="|" if ext == "psv" else ","))
            ]
            if ext in ("csv", "psv")
            else [],
        )


def ingest(vault, name, data, terms=(), parent=None, **options):
    vault = Path(vault)
    vault.mkdir(parents=True, exist_ok=True, mode=0o700)
    check(
        not vault.is_symlink() and not vault.stat().st_mode & 0o077,
        "Use a mode 0700 vault",
    )
    check(0 < len(data) <= 25000000)
    source = sha(data)
    ext = Path(name).suffix.lower()[1:]
    path = vault / source
    duplicate = path.exists()
    if not duplicate:
        with path.open("xb") as f:
            f.write(data)
        path.chmod(0o400)
    check(sha(path.read_bytes()) == source)
    pages = []
    for i, p in enumerate(analyze(data, ext, **options), 1):
        p.update(
            page=i,
            review="unreviewed",
            sensitivity=flags(
                p["text"] + "\n" + p.get("ocr", {}).get("text", ""), terms
            ),
        )
        pages.append(p)
    receipt = dict(
        sha256=source,
        filename=Path(name).name,
        location="vault/" + source,
        acquired=now(),
        revision=1,
        parent=parent,
        duplicate=duplicate,
        type=ext,
        pages=pages,
        count=len(pages),
        attachments=[],
    )
    if ext == "pdf":
        d = PdfReader(io.BytesIO(data))
        receipt["fields"] = d.get_form_text_fields() or {}
    if ext == "eml" and not parent:
        parts = list(
            email.message_from_bytes(data, policy=policy.default).iter_attachments()
        )
        check(len(parts) <= 12)
        for part in parts:
            filename = part.get_filename() or "unknown"
            if Path(filename).suffix.lower() not in {
                ".txt",
                ".pdf",
                ".png",
                ".jpg",
                ".csv",
                ".docx",
                ".md",
            }:
                receipt["attachments"].append(dict(status="unsupported"))
                continue
            child = ingest(
                vault, filename, part.get_payload(decode=True), terms, source, **options
            )
            receipt["attachments"].append(child["sha256"])
    (vault / (source + "-" + uuid.uuid4().hex + ".json")).write_text(
        json.dumps(receipt, ensure_ascii=False)
    )
    return receipt


def searchable(path, target):
    writer = PdfWriter()
    for n in range(1, len(PdfReader(path).pages) + 1):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.png"
            render(path, n).save(p)
            writer.append(PdfReader(io.BytesIO(run("tesseract", p, "stdout", "pdf"))))
    with Path(target).open("xb") as out:
        writer.write(out)
