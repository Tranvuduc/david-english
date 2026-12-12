#!/usr/bin/env python3
"""build_kc1_pdf.py — Kingdom English C1 lesson PDF builder.

Usage: PYTHONPATH=~/workspace/.pylibs python3 build_kc1_pdf.py [--all | lesson.json ...]
Reads tai-lieu/src/kc1-lesson-*.json, writes tai-lieu/kc1/<slug>.pdf.
Kingdom sections, answer key on the LAST page only, ESV attribution.
Every table cell is a Paragraph (Noto Sans: Vietnamese + IPA).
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

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "tai-lieu", "src")
OUT = os.path.join(ROOT, "tai-lieu", "kc1")
FONT_DIR = "/usr/share/fonts/truetype/noto"
pdfmetrics.registerFont(TTFont("Noto", f"{FONT_DIR}/NotoSans-Regular.ttf"))
pdfmetrics.registerFont(TTFont("NotoB", f"{FONT_DIR}/NotoSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("NotoI", f"{FONT_DIR}/NotoSans-Italic.ttf"))
pdfmetrics.registerFont(TTFont("NotoBI", f"{FONT_DIR}/NotoSans-BoldItalic.ttf"))

NAVY = HexColor("#123a6d")
TEAL = HexColor("#0e7c6b")
TEAL_LT = HexColor("#e6f4f1")
GOLD = HexColor("#7a5200")
GRAY = HexColor("#6b7280")
LINE = HexColor("#d1d5db")

ESV_NOTE = ("Scripture quotations are from the ESV Bible (The Holy Bible, "
            "English Standard Version), copyright 2001 by Crossway, a "
            "publishing ministry of Good News Publishers. Used by permission. "
            "All rights reserved.")


def esc(t):
    return html.escape(str(t or ""))


def paras(text, style):
    return [Paragraph(esc(p).replace("\n", "<br/>"), style)
            for p in str(text or "").split("\n\n") if p.strip()]


def styles():
    return {
        "title": ParagraphStyle("title", fontName="NotoB", fontSize=21,
                                leading=27, textColor=NAVY,
                                spaceAfter=2 * mm, alignment=TA_CENTER),
        "subtitle": ParagraphStyle("subtitle", fontName="Noto", fontSize=10.5,
                                   leading=14.5, textColor=GRAY,
                                   spaceAfter=3 * mm, alignment=TA_CENTER),
        "badge": ParagraphStyle("badge", fontName="Noto", fontSize=9,
                                leading=12, textColor=GOLD,
                                spaceAfter=6 * mm, alignment=TA_CENTER),
        "h1": ParagraphStyle("h1", fontName="NotoB", fontSize=15,
                             leading=19, textColor=NAVY,
                             spaceBefore=7 * mm, spaceAfter=3 * mm),
        "h2": ParagraphStyle("h2", fontName="NotoB", fontSize=12,
                             leading=16, textColor=TEAL,
                             spaceBefore=5 * mm, spaceAfter=2 * mm),
        "body": ParagraphStyle("body", fontName="Noto", fontSize=10.5,
                               leading=15.5, spaceAfter=2 * mm),
        "cell": ParagraphStyle("cell", fontName="Noto", fontSize=9,
                               leading=12.5),
        "cellb": ParagraphStyle("cellb", fontName="NotoB", fontSize=9,
                                leading=12.5),
        "example": ParagraphStyle("example", fontName="NotoI", fontSize=10,
                                  leading=14.5, leftIndent=8 * mm,
                                  spaceAfter=2 * mm),
        "verse": ParagraphStyle("verse", fontName="NotoI", fontSize=11,
                                leading=16, leftIndent=8 * mm,
                                rightIndent=8 * mm, spaceAfter=3 * mm),
        "small": ParagraphStyle("small", fontName="Noto", fontSize=8.5,
                                leading=12, textColor=GRAY,
                                spaceAfter=2 * mm),
    }


def vocab_table(vocab, st):
    data = [[Paragraph("<b>Từ</b>", st["cellb"]),
             Paragraph("<b>Loại</b>", st["cellb"]),
             Paragraph("<b>IPA</b>", st["cellb"]),
             Paragraph("<b>Nghĩa</b>", st["cellb"]),
             Paragraph("<b>Ví dụ</b>", st["cellb"])]]
    for v in vocab:
        data.append([
            Paragraph(f"<b>{esc(v['word'])}</b>", st["cell"]),
            Paragraph(esc(v.get("pos", "")), st["cell"]),
            Paragraph(f"/{esc(v.get('ipa', ''))}/", st["cell"]),
            Paragraph(esc(v.get("vi", "")), st["cell"]),
            Paragraph(f"<i>{esc(v.get('ex', ''))}</i>", st["cell"]),
        ])
    t = Table(data, colWidths=[30 * mm, 16 * mm, 28 * mm, 36 * mm, 70 * mm],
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
    title = data["title"]
    doc = SimpleDocTemplate(
        outpath, pagesize=A4,
        leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=15 * mm, bottomMargin=18 * mm,
        title=f"{title} — Kingdom English C1",
        author="David English",
        subject=f"Kingdom English C1: {data.get('title_en', '')}",
        creator="David English — build_kc1_pdf.py",
    )
    doc.lesson_title = title

    def footer(canvas, doc):
        canvas.saveState()
        canvas.setFont("Noto", 8)
        canvas.setFillColor(GRAY)
        canvas.drawCentredString(A4[0] / 2, 12 * mm,
                                 f"{doc.lesson_title} — Kingdom English C1")
        canvas.drawRightString(A4[0] - 15 * mm, 12 * mm, str(doc.page))
        canvas.drawCentredString(A4[0] / 2, 7 * mm,
                                 "AI, chưa duyệt — nội dung do AI soạn, "
                                 "chưa được giáo viên duyệt.")
        canvas.restoreState()

    story = []
    story.append(Paragraph(esc(title), st["title"]))
    story.append(Paragraph(esc(data.get("subtitle", "")), st["subtitle"]))
    story.append(Paragraph(
        f"Kingdom English C1 · Kinh Thánh: {esc(data.get('scripture', ''))} "
        "· David English", st["badge"]))

    story.append(Paragraph("Mục tiêu bài học", st["h1"]))
    for o in data.get("objectives", []):
        story.append(Paragraph(f"• {esc(o)}", st["body"]))

    story.append(Paragraph("1. Phát âm (Pronunciation)", st["h1"]))
    story.append(Paragraph(esc(data.get("pronunciation", "")), st["h2"]))
    story.extend(paras(data.get("pronunciation_detail", ""), st["body"]))

    story.append(Paragraph("2. Từ vựng (Vocabulary)", st["h1"]))
    story.append(vocab_table(data.get("vocabulary", []), st))

    story.append(Paragraph("3. Ngữ pháp (Grammar)", st["h1"]))
    for g in data.get("grammar", []):
        story.append(Paragraph(esc(g["title"]), st["h2"]))
        story.extend(paras(g.get("explain", ""), st["body"]))
        for ex in g.get("examples", []):
            story.append(Paragraph(f"• {esc(ex)}", st["example"]))

    story.append(Paragraph("4. Nghe (Listening)", st["h1"]))
    lis = data.get("listening", {})
    story.append(Paragraph(
        f"Audio: {esc(os.path.basename(lis.get('audio', '')))}"
        f" ({lis.get('duration_secs', 0)} giây, {lis.get('words', 0)} từ). "
        "Nghe hai lần, rồi trả lời các câu hỏi sau. Đáp án ở trang cuối.",
        st["body"]))
    for q in data.get("listening_questions", []):
        story.append(Paragraph(esc(q["q"]), st["body"]))

    story.append(Paragraph("5. Đọc hiểu (Reading)", st["h1"]))
    story.extend(paras(data.get("reading_passage", ""), st["body"]))
    story.append(Paragraph("Câu hỏi đọc hiểu", st["h2"]))
    for q in data.get("reading_comprehension", []):
        story.append(Paragraph(esc(q["q"]), st["body"]))

    story.append(Paragraph("6. Bài tập (Exercises)", st["h1"]))
    for ex in data.get("exercises", []):
        story.append(Paragraph(
            f"<b>{esc(ex['title'])}</b> ({ex.get('items', 0)} câu)",
            st["h2"]))
        story.append(Paragraph(esc(ex.get("instruction", "")), st["body"]))

    story.append(Paragraph("7. Nói và viết (Speaking and Writing)", st["h1"]))
    story.append(Paragraph("Nói (Speaking)", st["h2"]))
    story.append(Paragraph(esc(data.get("speaking_task", "")), st["body"]))
    story.append(Paragraph("Viết (Writing)", st["h2"]))
    story.append(Paragraph(esc(data.get("writing_task", "")), st["body"]))

    story.append(Paragraph("8. Bài tập về nhà (Homework)", st["h1"]))
    hw = data.get("homework", {})
    for w in hw.get("written", []):
        story.append(Paragraph(esc(w), st["body"]))
    story.append(Paragraph(f"<b>Nghe:</b> {esc(hw.get('listening', ''))}",
                           st["body"]))
    story.append(Paragraph("Câu gốc học thuộc (Memory Verse)", st["h2"]))
    story.append(Paragraph(esc(hw.get("memory_verse", "")), st["verse"]))
    if hw.get("memory_verse_vi"):
        story.append(Paragraph(esc(hw["memory_verse_vi"]), st["verse"]))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(esc(ESV_NOTE), st["small"]))

    # Answer key — LAST page only.
    story.append(PageBreak())
    story.append(Paragraph("Đáp án (Answer Key)", st["h1"]))
    story.append(Paragraph("Đọc hiểu (Reading Comprehension)", st["h2"]))
    for q in data.get("reading_comprehension", []):
        story.append(Paragraph(
            f"<b>{esc(q['q'])}</b><br/>{esc(q['a'])}", st["body"]))
    story.append(Paragraph("Nghe (Listening)", st["h2"]))
    for q in data.get("listening_questions", []):
        story.append(Paragraph(
            f"<b>{esc(q['q'])}</b><br/>{esc(q['a'])}", st["body"]))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(esc(ESV_NOTE), st["small"]))
    story.append(Paragraph(
        "Học thêm tại david-english-5w4.pages.dev — miễn phí, "
        "giải thích bằng tiếng Việt.", st["body"]))

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return outpath


def main():
    args = sys.argv[1:]
    if not args or args == ["--all"]:
        files = sorted(glob.glob(os.path.join(SRC, "kc1-lesson-*.json")))
    else:
        files = args
    os.makedirs(OUT, exist_ok=True)
    for path in files:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        outpath = os.path.join(OUT, f"{data['slug']}.pdf")
        build(data, outpath)
        print(f"  {data['slug']}.pdf: {os.path.getsize(outpath)} B")


if __name__ == "__main__":
    main()
