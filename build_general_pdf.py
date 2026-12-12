#!/usr/bin/env python3
"""build_general_pdf.py — general B1/B2 lesson PDF builder (Phase 2 Lane 5).
Generalized copy of build_c1_pdf.py: level dir b1g/b2g (not Kingdom b1/b2).

The repo builder (build_de_pdf.py) drops C1-only sections (reading,
pronunciation, speaking, writing, review_check) because the C1 schema has
no dialogue/exercises. This builder reuses its reportlab/Noto pattern:
every table cell is a Paragraph, no arrow char, answer key on LAST page.
Usage: python3 build_general_pdf.py <b1g|b2g-lesson.json> ... [--out DIR]
Output: <out>/b1g/<slug>.pdf or <out>/b2g/<slug>.pdf (default out: ./tai-lieu)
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
        "quizq": ParagraphStyle("quizq", fontName="Noto", fontSize=10.5, leading=15,
                                spaceBefore=3 * mm, spaceAfter=1 * mm),
        "quizo": ParagraphStyle("quizo", fontName="Noto", fontSize=10.5, leading=14.5,
                                leftIndent=8 * mm),
        "key": ParagraphStyle("key", fontName="Noto", fontSize=10.5, leading=16,
                              spaceAfter=2 * mm),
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


def quiz_block(questions, st):
    out = []
    for i, q in enumerate(questions, 1):
        out.append(Paragraph(f"<b>Câu {i}.</b> {esc(q['q'])}", st["quizq"]))
        for j, opt in enumerate(q["options"]):
            out.append(Paragraph(f"{'ABCD'[j]}. {esc(opt)}", st["quizo"]))
    return out


def key_block(title, questions, st):
    out = [Paragraph(f"<b>{esc(title)}:</b> " + "  ".join(
        f"{i + 1}{'ABCD'[q['answer']]}" for i, q in enumerate(questions)), st["key"])]
    for i, q in enumerate(questions, 1):
        if q.get("explain"):
            out.append(Paragraph(
                f"{i}. <b>{'ABCD'[q['answer']]}</b> — {esc(q['explain'])}", st["key"]))
    return out


def build(data, outpath):
    st = styles()
    level = data.get("level", "C1")
    title = data["title"]
    doc = SimpleDocTemplate(
        outpath, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=15 * mm, bottomMargin=18 * mm,
        title=f"{title} — David English ({level})", author="David English",
        subject=f"Bài học tiếng Anh {level}: {data.get('title_en', '')}",
        creator="David English — build_general_pdf.py")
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
    s.append(Paragraph(f"Trình độ {level} · David English — Học tiếng Anh miễn phí",
                       st["badge"]))

    s.append(Paragraph("Mục tiêu bài học", st["h1"]))
    for o in data.get("objectives", []):
        s.append(Paragraph(f"• {esc(o)}", st["body"]))

    s.append(Paragraph("I. Từ vựng (collocations)", st["h1"]))
    s.append(vocab_table(data.get("vocabulary", []), st))

    s.append(Paragraph("II. Ngữ pháp", st["h1"]))
    for g in data.get("grammar", []):
        s.append(Paragraph(esc(g["title"]), st["h2"]))
        s.append(Paragraph(esc(g["explain"]), st["body"]))
        for ex in g.get("examples", []):
            s.append(Paragraph(f"• {esc(ex)}", st["example"]))

    rd = data.get("reading") or {}
    s.append(Paragraph("III. Bài đọc", st["h1"]))
    if rd.get("title"):
        s.append(Paragraph(esc(rd["title"]), st["h2"]))
    for p in rd.get("paragraphs", []):
        s.append(Paragraph(esc(p), st["body"]))
    if rd.get("questions"):
        s.append(Paragraph("Câu hỏi đọc hiểu", st["h2"]))
        for i, q in enumerate(rd["questions"], 1):
            s.append(Paragraph(f"{i}. {esc(q)}", st["body"]))

    pr = data.get("pronunciation") or {}
    if pr:
        s.append(Paragraph("IV. Phát âm", st["h1"]))
        if pr.get("explain"):
            s.append(Paragraph(esc(pr["explain"]), st["body"]))
        for ex in pr.get("examples", []):
            s.append(Paragraph(f"• {esc(ex)}", st["example"]))

    sp = data.get("speaking") or {}
    if sp:
        s.append(Paragraph("V. Luyện nói", st["h1"]))
        if sp.get("title"):
            s.append(Paragraph(esc(sp["title"]), st["h2"]))
        if sp.get("scenario"):
            s.append(Paragraph(esc(sp["scenario"]), st["body"]))
        for i, step in enumerate(sp.get("steps", []), 1):
            s.append(Paragraph(f"{i}. {esc(step)}", st["body"]))

    wr = data.get("writing") or {}
    if wr:
        s.append(Paragraph("VI. Luyện viết", st["h1"]))
        if wr.get("task"):
            s.append(Paragraph(esc(wr["task"]), st["body"]))
        if wr.get("starter"):
            s.append(Paragraph("Câu mở đầu gợi ý:", st["h2"]))
            s.append(Paragraph(esc(wr["starter"]), st["example"]))

    quiz = data.get("quiz", [])
    s.append(Paragraph("VII. Trắc nghiệm", st["h1"]))
    s.append(Paragraph("Chọn một đáp án đúng cho mỗi câu. Đáp án ở trang cuối.",
                       st["body"]))
    s += quiz_block(quiz, st)

    rc = data.get("review_check")
    if rc:
        s.append(Paragraph("VIII. Ôn tập kiểm tra (review check)", st["h1"]))
        if rc.get("intro"):
            s.append(Paragraph(esc(rc["intro"]), st["body"]))
        s += quiz_block(rc.get("questions", []), st)

    if data.get("common_mistakes"):
        s.append(Paragraph("Lỗi thường gặp", st["h1"]))
        for m in data["common_mistakes"]:
            s.append(Paragraph(f"• {esc(m)}", st["body"]))

    # Answer key — LAST page only.
    s.append(PageBreak())
    s.append(Paragraph("Đáp án", st["h1"]))
    s += key_block("Trắc nghiệm", quiz, st)
    if rc:
        s.append(Spacer(1, 4 * mm))
        s += key_block("Ôn tập kiểm tra", rc.get("questions", []), st)
    s.append(Spacer(1, 6 * mm))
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
        print("usage: build_general_pdf.py <b1g|b2g-lesson.json> ... [--out DIR]")
        sys.exit(1)
    for path in args:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        sub = os.path.join(out_dir, data.get("level", "B1").lower() + "g")
        os.makedirs(sub, exist_ok=True)
        outpath = os.path.join(sub, f"{data['slug']}.pdf")
        build(data, outpath)
        print(f"  {outpath}: {os.path.getsize(outpath)} B")


if __name__ == "__main__":
    main()
