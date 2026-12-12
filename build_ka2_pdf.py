#!/usr/bin/env python3
"""build_ka2_pdf.py — Kingdom English A2 lesson PDF builder (Phase 2, Lane KA2).
Pattern follows build_c1_pdf.py (reportlab + Noto, every table cell a
Paragraph, answer key on LAST page). Kingdom sections: objectives,
vocabulary, grammar, pronunciation, reading + comprehension, listening
questions, exercises, speaking, writing, homework + memory verse.
Usage: PYTHONPATH=~/workspace/.pylibs python3 build_ka2_pdf.py <ka2-lesson.json> ... [--out DIR]
Output: <out>/ka2/<slug>.pdf (default out: ./tai-lieu next to this file)
"""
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
ESV_NOTE = ("Memory verse quoted from the ESV Bible (The Holy Bible, English "
            "Standard Version), copyright 2001 by Crossway, a publishing "
            "ministry of Good News Publishers. Used by permission. All "
            "rights reserved.")


def esc(t):
    return html.escape(str(t), quote=False)


def para_text(t):
    """Escape, then turn blank lines into paragraph breaks."""
    return esc(t).replace("\n\n", "<br/><br/>").replace("\n", "<br/>")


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
        "small": ParagraphStyle("small", fontName="NotoI", fontSize=8.5, leading=12,
                                textColor=GRAY, spaceBefore=4 * mm),
    }


def vocab_table(vocab, st):
    data = [[Paragraph(f"<b>{h}</b>", st["cellb"])
             for h in ("Từ / cụm từ", "Loại", "IPA", "Nghĩa", "Ví dụ")]]
    for v in vocab:
        data.append([
            Paragraph(f"<b>{esc(v['word'])}</b>", st["cell"]),
            Paragraph(esc(v.get("pos", "")), st["cell"]),
            Paragraph(f"/{esc(v.get('ipa', ''))}/", st["cell"]),
            Paragraph(esc(v.get("vi", "")), st["cell"]),
            Paragraph(f"<i>{esc(v.get('ex', ''))}</i>", st["cell"]),
        ])
    t = Table(data, colWidths=[32 * mm, 16 * mm, 30 * mm, 40 * mm, 62 * mm],
              repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, TEAL_LT]),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    return t


def build(data, outpath):
    st = styles()
    level = data.get("level", "A2")
    title = data["title"]
    doc = SimpleDocTemplate(
        outpath, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=15 * mm, bottomMargin=18 * mm,
        title=f"{title} — David English (Kingdom {level})", author="David English",
        subject=f"Bài học Kingdom English {level}: {data.get('title_en', '')}",
        creator="David English — build_ka2_pdf.py")
    doc.lesson_title = title

    def footer(canvas, doc):
        canvas.saveState()
        canvas.setFont("Noto", 8); canvas.setFillColor(GRAY)
        canvas.drawCentredString(A4[0] / 2, 12 * mm,
                                 f"{doc.lesson_title} — David English")
        canvas.drawRightString(A4[0] - 15 * mm, 12 * mm, str(doc.page))
        canvas.drawCentredString(
            A4[0] / 2, 7 * mm,
            "AI, chưa duyệt — nội dung do AI soạn, chưa được giáo viên duyệt.")
        canvas.restoreState()

    s = []
    s.append(Paragraph(esc(title), st["title"]))
    if data.get("title_en"):
        s.append(Paragraph(esc(data["title_en"]), st["subtitle"]))
    s.append(Paragraph(esc(data.get("subtitle", "")), st["subtitle"]))
    s.append(Paragraph(
        f"Kingdom English · Trình độ {level} · Kinh Thánh: {esc(data.get('scripture', ''))} "
        "· David English — Học tiếng Anh miễn phí", st["badge"]))

    s.append(Paragraph("Mục tiêu bài học", st["h1"]))
    for o in data.get("objectives", []):
        s.append(Paragraph(f"• {esc(o)}", st["body"]))

    s.append(Paragraph("I. Từ vựng", st["h1"]))
    s.append(vocab_table(data.get("vocabulary", []), st))

    s.append(Paragraph("II. Ngữ pháp", st["h1"]))
    for g in data.get("grammar", []):
        s.append(Paragraph(esc(g["title"]), st["h2"]))
        s.append(Paragraph(para_text(g["explain"]), st["body"]))
        for ex in g.get("examples", []):
            s.append(Paragraph(f"• {esc(ex)}", st["example"]))

    s.append(Paragraph("III. Phát âm", st["h1"]))
    if data.get("pronunciation"):
        s.append(Paragraph(esc(data["pronunciation"]), st["h2"]))
    if data.get("pronunciation_detail"):
        s.append(Paragraph(para_text(data["pronunciation_detail"]), st["body"]))

    s.append(Paragraph("IV. Bài đọc", st["h1"]))
    for p in data.get("reading_passage", "").split("\n\n"):
        if p.strip():
            s.append(Paragraph(esc(p.strip()), st["body"]))
    s.append(Paragraph("Câu hỏi đọc hiểu", st["h2"]))
    for item in data.get("reading_comprehension", []):
        s.append(Paragraph(esc(item["q"]), st["body"]))

    li = data.get("listening", {})
    s.append(Paragraph("V. Nghe hiểu", st["h1"]))
    s.append(Paragraph(
        f"Nghe audio: {esc(os.path.basename(li.get('audio', '')))} "
        f"({li.get('duration_secs', 0)} giây, {li.get('words', 0)} từ). "
        "Nghe hai lần, rồi trả lời các câu hỏi sau.", st["body"]))
    for item in data.get("listening_questions", []):
        s.append(Paragraph(esc(item["q"]), st["body"]))

    s.append(Paragraph("VI. Bài tập", st["h1"]))
    for ex in data.get("exercises", []):
        s.append(Paragraph(esc(ex["title"]), st["h2"]))
        s.append(Paragraph(esc(ex["instruction"]), st["body"]))

    s.append(Paragraph("VII. Luyện nói", st["h1"]))
    s.append(Paragraph(esc(data.get("speaking_task", "")), st["body"]))

    s.append(Paragraph("VIII. Luyện viết", st["h1"]))
    s.append(Paragraph(esc(data.get("writing_task", "")), st["body"]))

    hw = data.get("homework", {})
    s.append(Paragraph("IX. Bài tập về nhà", st["h1"]))
    for i, w in enumerate(hw.get("written", []), 1):
        s.append(Paragraph(f"{i}. {esc(w)}", st["body"]))
    if hw.get("listening"):
        s.append(Paragraph(f"Nghe: {esc(hw['listening'])}", st["body"]))
    if hw.get("memory_verse"):
        s.append(Paragraph("Câu gốc học thuộc lòng", st["h2"]))
        s.append(Paragraph(f"<i>{esc(hw['memory_verse'])}</i>", st["body"]))
        s.append(Paragraph(esc(ESV_NOTE), st["small"]))

    # Answer key — LAST page only.
    s.append(PageBreak())
    s.append(Paragraph("Đáp án", st["h1"]))
    s.append(Paragraph("Đọc hiểu", st["h2"]))
    for item in data.get("reading_comprehension", []):
        s.append(Paragraph(f"{esc(item['q'])}<br/><b>{esc(item['a'])}</b>", st["key"]))
    s.append(Paragraph("Nghe hiểu", st["h2"]))
    for item in data.get("listening_questions", []):
        s.append(Paragraph(f"{esc(item['q'])}<br/><b>{esc(item['a'])}</b>", st["key"]))
    s.append(Spacer(1, 6 * mm))
    s.append(Paragraph(esc(ESV_NOTE), st["small"]))
    s.append(Paragraph("Học thêm tại david-english-5w4.pages.dev — miễn phí, "
                       "giải thích bằng tiếng Việt.", st["body"]))

    doc.build(s, onFirstPage=footer, onLaterPages=footer)
    return outpath


def main():
    args = sys.argv[1:]
    here = os.path.dirname(os.path.abspath(__file__))
    out_dir = os.path.join(here, "tai-lieu")
    if "--out" in args:
        i = args.index("--out"); out_dir = args[i + 1]
        args = args[:i] + args[i + 2:]
    if not args:
        print("usage: build_ka2_pdf.py <ka2-lesson.json> ... [--out DIR]")
        sys.exit(1)
    for path in args:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        sub = os.path.join(out_dir, "ka2")
        os.makedirs(sub, exist_ok=True)
        outpath = os.path.join(sub, f"{data['slug']}.pdf")
        build(data, outpath)
        print(f"  {outpath}: {os.path.getsize(outpath)} B")


if __name__ == "__main__":
    main()
