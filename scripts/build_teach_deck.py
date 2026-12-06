"""PulseTape teach deck — dark slides, embed kit."""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Emu, Inches, Pt

W, H = Inches(13.333), Inches(7.5)
BG = RGBColor(0x00, 0x00, 0x00)
TEXT = RGBColor(0xF5, 0xF6, 0xF8)
MUTED = RGBColor(0xB4, 0xB8, 0xC0)
ACCENT = RGBColor(0x9E, 0xC1, 0xFF)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "teach" / "pulsetape.pptx"

prs = Presentation()
prs.slide_width = W
prs.slide_height = H
prs.core_properties.title = "PulseTape — markets board + HEX lineage"
prs.core_properties.subject = "Unofficial. Not financial advice."
BLANK = prs.slide_layouts[6]


def set_run(run, text, size, color, bold=False):
    run.text = text
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.name = "Calibri"


def add_text(slide, l, t, w, h, text, size=22, color=TEXT, bold=False, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(l, t, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = Emu(0)
    tf.margin_right = Emu(0)
    tf.margin_top = Emu(0)
    tf.margin_bottom = Emu(0)
    p = tf.paragraphs[0]
    p.alignment = align
    set_run(p.add_run(), text, size, color, bold)
    return box


def rect(slide, l, t, w, h, fill):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, l, t, w, h)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    return sh


def slide_bg():
    s = prs.slides.add_slide(BLANK)
    rect(s, 0, 0, W, H, BG)
    return s


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)

    s = slide_bg()
    add_text(s, Inches(0.7), Inches(2.2), Inches(12), Inches(1), "PulseTape", 44, ACCENT, True)
    add_text(s, Inches(0.7), Inches(3.3), Inches(12), Inches(1), "Markets board + HEX lineage · embed kit", 24, TEXT)
    add_text(s, Inches(0.7), Inches(6.4), Inches(12), Inches(0.5), "Unofficial. Not financial advice.", 16, MUTED)

    s = slide_bg()
    add_text(s, Inches(0.7), Inches(0.6), Inches(12), Inches(0.6), "Why it exists", 32, ACCENT, True)
    add_text(
        s,
        Inches(0.7),
        Inches(1.6),
        Inches(12),
        Inches(4),
        "One public chart matrix for Pulse sites.\n"
        "Builders embed it instead of rebuilding boards until they burn out.\n"
        "Live: https://ihelpmaybe.github.io/pulsetape/",
        22,
        TEXT,
    )

    s = slide_bg()
    add_text(s, Inches(0.7), Inches(0.6), Inches(12), Inches(0.6), "What ships", 32, ACCENT, True)
    add_text(
        s,
        Inches(0.7),
        Inches(1.6),
        Inches(12),
        Inches(4.5),
        "• Markets grid — range, line/candle, USD/PLS, sort, filter, watchlist\n"
        "• Spots from DexScreener · sparks from PulseX / CoinTrader\n"
        "• HEX lineage — eHEX then pHEX with a real fork gap\n"
        "• Embed mode ?embed=1 (+ view=board|lineage)",
        22,
        TEXT,
    )

    s = slide_bg()
    add_text(s, Inches(0.7), Inches(0.6), Inches(12), Inches(0.6), "Embed", 32, ACCENT, True)
    add_text(
        s,
        Inches(0.7),
        Inches(1.6),
        Inches(12),
        Inches(4.5),
        "Paste an iframe from the README.\n"
        "Board: /?embed=1&view=board\n"
        "Lineage: /lineage.html?embed=1\n"
        "Host sites consume PulseTape — do not fork a second matrix.",
        22,
        TEXT,
    )

    s = slide_bg()
    add_text(s, Inches(0.7), Inches(0.6), Inches(12), Inches(0.6), "Teach rule", 32, ACCENT, True)
    add_text(
        s,
        Inches(0.7),
        Inches(1.6),
        Inches(12),
        Inches(4.5),
        "Stay honest: unofficial · no seeds · Trade opens PulseX or DexScreener.\n"
        "Lab: student pastes the board iframe into a blank HTML page.\n"
        "See TEACH-OTHERS.md.",
        22,
        TEXT,
    )

    prs.save(OUT)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
