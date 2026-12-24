"""Operator initiated fetch of public registry entries. Only approved HTTPS hosts."""

import json, sys, hashlib
from pathlib import Path
from urllib.parse import urlparse
import urllib.request as web


def validate(url):
    p = urlparse(url)
    if p.scheme != "https" or p.netloc not in (
        "courts.ca.gov",
        "www.courts.ca.gov",
        "www.dir.ca.gov",
    ):
        raise ValueError("Unexpected authority")


class Locked(web.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, hdrs, newurl):
        validate(newurl)
        return super().redirect_request(req, fp, code, msg, hdrs, newurl)


out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for entry in json.loads(Path("forms/catalog.json").read_text()):
    if sys.argv[2:] and entry["id"] not in sys.argv[2:]:
        continue
    url = entry["url"]
    validate(url)
    file = out / (entry["id"] + ".pdf")
    if file.exists():
        content = file.read_bytes()
    else:
        with web.build_opener(Locked).open(url, timeout=22) as res:
            content = res.read(15_000_001)
    if (
        not content.startswith(b"%PDF-")
        or len(content) > 15e6
        or hashlib.sha256(content).hexdigest() != entry["sha256"]
    ):
        raise ValueError("Unverified revision " + entry["id"])
    if not file.exists():
        with file.open("xb") as f:
            f.write(content)
    print("Verified", entry["id"])
