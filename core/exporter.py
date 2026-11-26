"""Export a Viora meeting report as plain text or PDF."""
from datetime import datetime

SECTIONS = [
    ("Summary", "summary"),
    ("Action Items", "action_items"),
    ("Key Decisions", "key_decisions"),
    ("Open Questions", "open_questions"),
]

# Characters LLM output often contains that the PDF core fonts (Latin-1) cannot encode.
_REPLACEMENTS = {
    "•": "-", "–": "-", "—": "-", "‘": "'", "’": "'",
    "“": '"', "”": '"', "…": "...", " ": " ", "→": "->",
    "✓": "v", "✅": "v", "❌": "x", "−": "-",
}


def _latin1(text: str) -> str:
    for a, b in _REPLACEMENTS.items():
        text = text.replace(a, b)
    return text.encode("latin-1", "replace").decode("latin-1")


def to_txt(result: dict, include_transcript: bool = True) -> str:
    lines = [
        "VIORA - MEETING REPORT",
        "=" * 60,
        f"Title: {result.get('title', '').strip()}",
        f"Generated: {datetime.now():%d %b %Y, %H:%M}",
        "",
    ]
    for heading, key in SECTIONS:
        lines += [heading.upper(), "-" * len(heading), (result.get(key) or "").strip(), ""]
    if include_transcript:
        lines += ["FULL TRANSCRIPT", "-" * 15, (result.get("transcript") or "").strip(), ""]
    return "\n".join(lines)


def to_pdf(result: dict, include_transcript: bool = True) -> bytes:
    from fpdf import FPDF

    pdf = FPDF(format="A4")
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.set_margins(18, 18, 18)
    pdf.add_page()

    # Header band
    pdf.set_fill_color(30, 27, 75)
    pdf.rect(0, 0, 210, 30, style="F")
    pdf.set_xy(18, 9)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 18)
    pdf.cell(0, 8, "Viora  |  Meeting Report")
    pdf.set_xy(18, 18)
    pdf.set_font("Helvetica", "", 9)
    pdf.cell(0, 6, f"Generated {datetime.now():%d %b %Y, %H:%M}")

    pdf.set_xy(18, 38)
    pdf.set_text_color(20, 20, 20)
    pdf.set_font("Helvetica", "B", 15)
    pdf.multi_cell(0, 8, _latin1(result.get("title", "").strip() or "Untitled meeting"), new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)

    def section(heading, body):
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_text_color(91, 33, 182)
        pdf.cell(0, 8, heading, new_x="LMARGIN", new_y="NEXT")
        pdf.set_draw_color(196, 181, 253)
        pdf.line(18, pdf.get_y(), 192, pdf.get_y())
        pdf.ln(2)
        pdf.set_font("Helvetica", "", 10.5)
        pdf.set_text_color(30, 30, 30)
        pdf.multi_cell(0, 5.6, _latin1(body.strip() or "-"), new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    for heading, key in SECTIONS:
        section(heading, result.get(key) or "")
    if include_transcript:
        pdf.add_page()
        section("Full Transcript", result.get("transcript") or "")

    return bytes(pdf.output())
