from lex_4i.intake import *
import sys, resource
from PIL import ImageDraw, ImageFont


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last = row
        row = [i]
        for j, y in enumerate(b, 1):
            row.append(min(row[-1] + 1, last[j] + 1, last[j - 1] + (x != y)))
    return row[-1] / len(a)


root = Path(sys.argv[1])
root.mkdir(exist_ok=True)
truth = "Notice of review\nRecord 48271\nItem 28\nTotal 950\nHearing pending"
im = Image.new("RGB", (1040, 700), "white")
font = ImageFont.truetype(os.environ["LIBERATION"] + "/LiberationSans-Regular.ttf", 50)
ImageDraw.Draw(im).multiline_text((80, 92), truth, fill="black", spacing=24, font=font)
results = []
for name, source, rotation in [
    ("clean", im, 0),
    ("rotated", im.rotate(90, expand=True), -90),
    ("degraded", im.resize((320, 210)).filter(ImageFilter.GaussianBlur(1)), 0),
    ("screen", im.resize((640, 440)), 0),
]:
    source.save(root / (name + ".png"))
    t = time.monotonic()
    r = ocr(normalize(source, rotation))
    s = " ".join(r["text"].split())
    a = " ".join(truth.split())
    results.append(
        dict(
            name=name,
            truth=truth,
            actual=r["text"],
            engine=r["engine"],
            cer=distance(a, s),
            wer=distance(a.split(), s.split()),
            critical="48271" in s,
            ordered=all(w in s for w in ["Notice", "Item", "Hearing"])
            and s.index("Notice") < s.index("Item") < s.index("Hearing"),
            seconds=time.monotonic() - t,
        )
    )
print(
    json.dumps(
        dict(
            cases=results,
            peakBytesMac=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        ),
        indent=2,
    )
)
