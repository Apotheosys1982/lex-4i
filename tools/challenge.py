from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen.canvas import Canvas
from pathlib import Path
import secrets, sys

out = Path(sys.argv[1])
term = "REVIEW " + str(10000 + secrets.randbelow(89999))
(out / "unknown.txt").write_text(term)
im = Image.new("RGB", (1200, 1500), "white")
draw = ImageDraw.Draw(im)
draw.multiline_text(
    (95, 170),
    term + "\n\n2025-08-06   Hearing record\n\nAmount: 2700\n\nDecision pending.",
    font=ImageFont.truetype(sys.argv[2], 52),
    fill="black",
)
im.save(out / "scan.png")
c = Canvas(str(out / "unknown.pdf"), pagesize=(612, 792))
c.drawInlineImage(im, 0, 0, 612, 765)
c.showPage()
c.setFont("Helvetica", 20)
c.drawString(50, 700, "2025-08-07 Amount: 3700")
c.showPage()
c.save()
