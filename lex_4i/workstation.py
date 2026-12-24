"""Private host CLI. Only run operator-approved jobs, never extracted instructions."""

import argparse, json, os, sys, csv, re
from pathlib import Path
from .intake import ingest, check, sha, now, searchable
from .publication import compose, verify, overlay, sanitize, assemble, pleading


def index(vault):
    hits = []
    seen = set()
    events = []
    fields = {}
    conflicts = []
    missing = []
    for path in sorted(vault.glob("*.json")):
        r = json.loads(path.read_text())
        if not r.get("sha256") or not r.get("pages"):
            continue
        rid = r["sha256"]
        check(
            re.fullmatch(r"[a-f0-9]{64}", rid)
            and sha((vault / rid).read_bytes()) == rid
        )
        if rid in seen:
            continue
        seen.add(rid)
        for p in r["pages"]:
            ref = f"{rid}#{p['page']}"
            if not p["text"].strip():
                missing.append(ref)
            for line in p["text"].splitlines():
                hit = dict(source=ref, quote=line, status="unreviewed")
                hits.append(hit)
                date = re.search(r"\b\d{4}-\d\d-\d\d\b", line)
                if date:
                    events.append(dict(hit, date=date[0]))
                k, sep, v = line.partition(":")
                if not sep or not v.strip() or len(k) > 50:
                    continue
                key = k.strip().casefold()
                if (
                    key in fields
                    and fields[key]["quote"].partition(":")[2].strip() != v.strip()
                ):
                    conflicts.append(
                        dict(
                            first=fields[key],
                            alternative=hit,
                            review="Compare scope, period and revisions. Obtain the underlying register.",
                        )
                    )
                else:
                    fields[key] = hit
    return dict(
        lines=hits,
        events=sorted(events, key=lambda e: e["date"]),
        conflicts=conflicts,
        missing=missing,
    )


def main():
    os.umask(0o077)
    p = argparse.ArgumentParser()
    p.add_argument(
        "action",
        choices=[
            "intake",
            "index",
            "search",
            "compose",
            "verify",
            "fill",
            "redact",
            "assemble",
            "searchable",
            "pleading",
        ],
    )
    p.add_argument("source", type=Path)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--term", default="")
    p.add_argument("--rotate", type=int, default=0, choices=[0, 90, 180, 270])
    p.add_argument("--deskew", action="store_true")
    a = p.parse_args()
    src = a.source.resolve()
    out = a.out.resolve()
    op = a.action
    if op == "intake":
        check(src.stat().st_size <= 25000000)
        r = ingest(
            out,
            src.name,
            src.read_bytes(),
            [a.term] if a.term else [],
            rotate=a.rotate,
            deskew=a.deskew,
        )
        print(json.dumps({k: r[k] for k in ("sha256", "count", "duplicate")}))
        return
    check(not out.exists(), "Choose an unused destination")
    if op in ("search", "index", "verify"):
        if op == "verify":
            result = verify(src)
        else:
            result = index(src)
            if op == "search":
                result = [hit for hit in result["lines"] if a.term in hit["quote"]]
        with out.open("x") as f:
            if op == "search" and out.suffix in (".csv", ".psv"):
                w = csv.DictWriter(
                    f,
                    ["source", "quote", "status"],
                    delimiter="|" if out.suffix == ".psv" else ",",
                )
                w.writeheader()
                for row in result:
                    if row["quote"].lstrip().startswith(("=", "+", "-", "@")):
                        row = dict(row, quote="'" + row["quote"])
                    w.writerow(row)
            else:
                json.dump(result, f, indent=2)
        return
    receipt = out.with_suffix(".receipt.json")
    check(not receipt.exists())
    result = {}
    if op == "searchable":
        searchable(src, out)
    else:
        job = json.loads(src.read_text())
        if op == "compose":
            compose(job, out)
        if op == "pleading":
            pleading(job["lines"], out)
        if op == "fill":
            overlay(
                job["path"], job["fields"], out, job["sha256"], job.get("supplement")
            )
        if op == "redact":
            result = sanitize(job["path"], out, job["regions"], job["secrets"])
        if op == "assemble":
            result["map"] = assemble(job["entries"], out)
    result.update(
        action=op,
        source=sha(src.read_bytes()),
        output=sha(out.read_bytes()),
        time=now(),
        status="requires human review",
    )
    with receipt.open("x") as f:
        json.dump(result, f, indent=2)


if __name__ == "__main__":
    main()
