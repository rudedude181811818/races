#!/usr/bin/env python3
"""python3 tools/chart-app-line.py : one line about the iPhone app on the nine printable charts in assets/ (job of Dec 29, 2026).
Run it once on charts made new (every December); it stops when a chart already has the line. Needs pymupdf and the Inter font.
The printed address is short (/races/coach), a tap in the file goes straight to the App Store (ct=chartpdf)."""
import pathlib, pymupdf
A = pathlib.Path(__file__).resolve().parent.parent / "assets"
F = pathlib.Path("/usr/share/fonts/opentype/inter")
REG, BOLD = pymupdf.Font(fontfile=str(F / "Inter-Regular.otf")), pymupdf.Font(fontfile=str(F / "Inter-Bold.otf"))
STORE = "https://apps.apple.com/us/app/100-mile-coach/id6773119878?pt=128939698&ct=chartpdf&mt=8"
SHORT, INK, SOFT, S = "100milesupply.com/races/coach", (.067,) * 3, (.2,) * 3, 8.6
YEAR = (733.5, [[("Which run on which day? ", 1), ("100 Mile Coach, our iPhone app, plans each week, 5K to 100 miles: ", 0), (SHORT, 1)]])
JAN = (712, [[("What comes after January? ", 1), ("100 Mile Coach, our iPhone app,", 0)], [("plans each week for you, 5K to 100 miles:", 0)], [(SHORT, 1)]])
for f in sorted(A.glob("*2027*-chart.pdf")):
    d = pymupdf.open(f); p = d[0]; assert len(d) == 1 and "races/coach" not in p.get_text(), f.name
    p.wrap_contents()  # Chrome leaves its own scale switched on: without this the line lands off the page
    y, lines = JAN if f.name.startswith("january") else YEAR
    end = 325 if lines is JAN[1] else 572; top, right = y - S, 0
    for line in lines:
        x = 40
        for text, b in line:
            font = BOLD if b else REG; w = pymupdf.TextWriter(p.rect, color=INK if b else SOFT)
            w.append((x, y), text, font=font, fontsize=S); w.write_text(p); x += font.text_length(text, S)
        assert x <= end, (f.name, x); right = max(right, x); y += 12
    p.insert_link({"kind": pymupdf.LINK_URI, "from": pymupdf.Rect(40, top - 2, right, y - 8), "uri": STORE})
    r = p.search_for(SHORT); assert any(abs(q.x1 - (right if lines is YEAR[1] else 40 + BOLD.text_length(SHORT, S))) < 2 and abs(q.y1 - y + 12) < 6 for q in r), (f.name, r)
    d.subset_fonts(); b = d.tobytes(garbage=3, deflate=True); d.close(); f.write_bytes(b); print(f.name, len(b), round(right))
