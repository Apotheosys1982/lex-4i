import importlib.util, os
import pytest

if not importlib.util.find_spec("pdfplumber"):
    pytest.skip("optional host environment", allow_module_level=True)
from lex_4i.intake import ingest, flags, sha
from lex_4i.workstation import index


def test_sources(tmp_path):
    v = tmp_path / "vault"
    r = ingest(v, "a.txt", b"2026-02-03\nAmount: 215\nA@a.invalid")
    assert r["pages"][0]["sensitivity"] == ["email"]
    assert ingest(v, "b.txt", b"2026-02-03\nAmount: 215\nA@a.invalid")["duplicate"]
    ingest(v, "c.txt", b"2026-02-01\nAmount: 250")
    x = index(v)
    assert len(x["conflicts"]) == 1
    assert x["events"][0]["date"] == "2026-02-01"
    assert len(list(v.glob("*.json"))) == 3
    assert (v / r["sha256"]).stat().st_mode & 0o222 == 0
    assert flags("record: CUSTOM", ["custom"]) == ["custom"]


def test_bounds(tmp_path):
    for f in ["x.pdf", "x.exe", "x.json", "x.txt"]:
        with pytest.raises(ValueError):
            ingest(tmp_path / "v", f, b"\0")
