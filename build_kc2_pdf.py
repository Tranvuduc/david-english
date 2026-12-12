#!/usr/bin/env python3
"""build_kc2_pdf.py — Kingdom English C2 lesson PDF builder (Phase 2 Lane KC2).
Usage: PYTHONPATH=~/workspace/.pylibs python3 build_kc2_pdf.py [kc2-lesson.json ...]
Default: all tai-lieu/src/kc2-lesson-*.json -> tai-lieu/kc2/<slug>.pdf
Kingdom sections; answer key on the LAST page; ESV attribution included.
"""
import glob
import html
import json
import os
import sys

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, PageBreak)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FONT_DIR = "/usr/share/fonts/truetype/noto"
for name, fn in [("Noto", "NotoSans-Regular.ttf"), ("NotoB", "NotoSans-Bold.ttf"),
                 ("NotoI", "NotoSans-Italic.ttf"),
                 ("NotoBI", "NotoSans-BoldItalic.ttf")]:
    pdfmetrics.registerFont(TTFont(name, f"{FONT_DIR}/{fn}"))
pdfmetrics.registerFontFamily("Noto", normal="Noto", bold="NotoB",
                              italic="NotoI", boldItalic="NotoBI")

NAVY = HexColor("#123a6d"); TEAL = HexColor("#0e7c6b")
TEAL_LT = HexColor("#e6f4f1"); GOLD = HexColor("#7a5200")
GRAY_DK = HexColor("#1f2937"); GRAY = HexColor("#6b7280")
LINE = HexColor("#d1d5db")

ESV_NOTE = ("Scripture quotations are from the ESV Bible (The Holy Bible, "
            "English Standard Version), copyright (c) 2001 by Crossway, a "
            "publishing ministry of Good News Publishers. Used by permission. "
            "All rights reserved.")


def esc(t):
    return html.escape(str(t), quote=False)


def styles():
    return {
        "title": ParagraphStyle("title", fontName="NotoB", fontSize=22, leading=28,
                                textColor=NAVY, spaceAfter=2 * mm, alignment=TA_CENTER),
        "subtitle": ParagraphStyle("subtitle", fontName="Noto", fontSize=11, leading=15,
                                   textColor=GRAY, spaceAfter=3 * mm, alignment=TA_CENTER),
        "badge": ParagraphStyle("badge", fontName="Noto", fontSize=9, leading=12,
                                textColor=GOLD, spaceAfter=6 * mm, alignment=TA_CENTER),
        "h1": ParagraphStyle("h1", fontName="NotoB", fontSize=15, leading=19,
                             textColor=NAVY, spaceBefore=7 * mm, spaceAfter=3 * mm),
        "h2": ParagraphStyle("h2", fontName="NotoB", fontSize=12, leading=16,
                             textColor=TEAL, spaceBefore=5 * mm, spaceAfter=2 * mm),
        "body": ParagraphStyle("body", fontName="Noto", fontSize=10.5, leading=15.5,
                               spaceAfter=2 * mm),
        "cell": ParagraphStyle("cell", fontName="Noto", fontSize=9, leading=12.5),
        "cellb": ParagraphStyle("cellb", fontName="NotoB", fontSize=9, leading=12.5),
        "example": ParagraphStyle("example", fontName="NotoI", fontSize=10, leading=14.5,
                                  textColor=GRAY_DK, leftIndent=8 * mm, spaceAfter=2 * mm),
        "key": ParagraphStyle("key", fontName="Noto", fontSize=10.5, leading=16,
                              spaceAfter=2 * mm),
        "note": ParagraphStyle("note", fontName="NotoI", fontSize=8.5, leading=12,
                               textColor=GRAY, spaceBefore=6 * mm),
    }


def paras(text, st, style="body"):
    return [Paragraph(esc(p).replace("\n", "<br/>"), st[style])
            for p in str(text).split("\n\n") if p.strip()]


def vocab_table(vocab, st):
    data = [[Paragraph(f"<b>{h}</b>", st["cellb"])
             for h in ("Từ / cụm từ", "Loại", "IPA", "Nghĩa", "Ví dụ")]]
    for v in vocab:
        data.append([
            Paragraph(f"<b>{esc(v['word'])}</b>", st["cell"]),
            Paragraph(esc(v.get("pos", "")), st["cell"]),
            Paragraph(f"/{esc(v.get('ipa', ''))}/", st["cell"]),
            Paragraph(esc(v.get("vi", "")), st["cell"]),
            Paragraph(esc(v.get("ex", "")), st["cell"]),
        ])
    t = Table(data, colWidths=[32 * mm, 12 * mm, 30 * mm, 42 * mm, 64 * mm],
              repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), TEAL_LT),
        ("GRID", (0, 0), (-1, -1), 0.4, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    return t


def build(path, out_dir):
    d = json.load(open(path, encoding="utf-8"))
    st = styles()
    out = os.path.join(out_dir, d["slug"] + ".pdf")
    doc = SimpleDocTemplate(out, pagesize=A4, leftMargin=15 * mm,
                            rightMargin=15 * mm, topMargin=16 * mm,
                            bottomMargin=16 * mm,
                            title=f"{d['title']} — Kingdom English C2",
                            author="David English")
    s = []
    s.append(Paragraph(esc(d["title"]), st["title"]))
    s.append(Paragraph(esc(d["title_en"]), st["subtitle"]))
    s.append(Paragraph(esc(d["subtitle"]), st["subtitle"]))
    s.append(Paragraph(
        f"Kingdom English C2 · Bài {d['lesson_no']} · {esc(d['scripture'])} (ESV)",
        st["badge"]))

    s.append(Paragraph("Mục tiêu bài học (Objectives)", st["h1"]))
    for o in d["objectives"]:
        s.append(Paragraph(f"• {esc(o)}", st["body"]))

    s.append(Paragraph(f"1. Pronunciation Clinic: {esc(d['pronunciation'])}", st["h1"]))
    s += paras(d["pronunciation_detail"], st)

    s.append(Paragraph(f"2. Scripture Focus: {esc(d['scripture'])} (ESV)", st["h1"]))
    s.append(Paragraph(
        "Read the passage in the ESV before the lesson. The memory verse for "
        "this lesson is printed in the Homework section.", st["body"]))

    s.append(Paragraph("3. Vocabulary — 24 Core Terms", st["h1"]))
    s.append(vocab_table(d["vocabulary"], st))

    s.append(Paragraph("4. Grammar Blueprint", st["h1"]))
    for g in d["grammar"]:
        s.append(Paragraph(esc(g["title"]), st["h2"]))
        s += paras(g["explain"], st)
        for e in g.get("examples", []):
            s.append(Paragraph(esc(e), st["example"]))

    s.append(Paragraph("5. Reading Passage", st["h1"]))
    s += paras(d["reading_passage"], st)
    s.append(Paragraph("Reading Comprehension", st["h2"]))
    for q in d["reading_comprehension"]:
        s.append(Paragraph(esc(q["q"]), st["body"]))

    s.append(Paragraph("6. Dialogue: Listening Script", st["h1"]))
    s.append(Paragraph(
        f"Audio: {esc(d['listening']['audio'])} "
        f"({d['listening']['duration_secs']} seconds, "
        f"{d['listening']['words']} words). Listen twice before reading "
        "the script.", st["body"]))
    script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                               d["listening"]["script"].lstrip("/"))
    if os.path.exists(script_path):
        for line in open(script_path, encoding="utf-8"):
            if line.strip():
                s.append(Paragraph(esc(line.strip()), st["body"]))
    s.append(Paragraph("Listening Questions", st["h2"]))
    for q in d["listening_questions"]:
        s.append(Paragraph(esc(q["q"]), st["body"]))

    s.append(Paragraph("7. Exercises", st["h1"]))
    for ex in d["exercises"]:
        s.append(Paragraph(esc(ex["title"]), st["h2"]))
        s.append(Paragraph(esc(ex["instruction"]), st["body"]))
        s.append(Paragraph(f"({ex['items']} items)", st["body"]))

    s.append(Paragraph("8. Four-Skills Tasks", st["h1"]))
    s.append(Paragraph("Speaking", st["h2"]))
    s += paras(d["speaking_task"], st)
    s.append(Paragraph("Writing", st["h2"]))
    s += paras(d["writing_task"], st)

    s.append(Paragraph("9. Homework", st["h1"]))
    for w in d["homework"]["written"]:
        s.append(Paragraph(esc(w), st["body"]))
    s.append(Paragraph(f"Listening: {esc(d['homework']['listening'])}", st["body"]))
    s.append(Paragraph("Memory Verse", st["h2"]))
    s.append(Paragraph(esc(d["homework"]["memory_verse"]), st["example"]))
    if d["homework"].get("memory_verse_vi"):
        s.append(Paragraph(esc(d["homework"]["memory_verse_vi"]), st["body"]))

    # Answer key — always the last page.
    s.append(PageBreak())
    s.append(Paragraph("Answer Key (Đáp án)", st["h1"]))
    s.append(Paragraph("Reading Comprehension", st["h2"]))
    for q in d["reading_comprehension"]:
        s.append(Paragraph(f"<b>{esc(q['q'])}</b><br/>{esc(q['a'])}", st["key"]))
    s.append(Paragraph("Listening Questions", st["h2"]))
    for q in d["listening_questions"]:
        s.append(Paragraph(f"<b>{esc(q['q'])}</b><br/>{esc(q['a'])}", st["key"]))
    s.append(Paragraph(esc(ESV_NOTE), st["note"]))

    doc.build(s)
    print("built", out)
    return out


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    files = sys.argv[1:] or sorted(
        glob.glob(os.path.join(here, "tai-lieu/src/kc2-lesson-*.json")))
    out_dir = os.path.join(here, "tai-lieu/kc2")
    os.makedirs(out_dir, exist_ok=True)
    for f in files:
        build(f, out_dir)
