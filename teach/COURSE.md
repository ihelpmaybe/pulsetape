# PulseTape — course

Short class for embedding the unofficial PulseChain markets board and HEX lineage chart.

Not financial advice. Not the PulseChain team. Read-only charts — no wallet signing.

**Mascot:** none yet — stay on the board mascot **need** roster until real art ships.

| Artifact | What |
|----------|------|
| [pulsetape.pptx](./pulsetape.pptx) | Slideshow (also opens in Google Slides) |
| [SPEECH.md](./SPEECH.md) | Spoken walkthrough — advance on each slide |
| [TEACH-OTHERS.md](./TEACH-OTHERS.md) | How to teach this class |
| [GOOGLE-SLIDES.md](./GOOGLE-SLIDES.md) | Import the deck into Google Slides |
| [../README.md](../README.md) | Product · local run · embed snippets |
| [../SECURITY.md](../SECURITY.md) | What the face fetches |

## Class length

~10–15 minutes + optional embed lab.

## Outcomes

Learner can:

1. Open the live board and name spots vs sparks vs lineage.  
2. Paste an iframe embed (`?embed=1`) onto a host page.  
3. Explain the eHEX → pHEX fork gap (two markets, not one blended trail).  
4. Point strangers at README + SECURITY without inventing a second chart stack.

## Session plan

| # | Block | Material |
|---|--------|----------|
| 1 | What it is · live face | Slides 1–2 |
| 2 | Board controls · lineage | Slide 3 |
| 3 | Embed kit | Slide 4 · README |
| 4 | Teach rule · lab | Slide 5 · TEACH-OTHERS |

## Rebuild the PPTX (maintainers)

```powershell
python scripts/build_teach_deck.py
```
