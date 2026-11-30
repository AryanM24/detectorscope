# Loupe brand

Source of truth for tokens and geometry is `web/DESIGN.md`. This file is the brand layer on top of it.

## Strategy

**Why "Loupe".** A loupe is the lens a jeweler or proofreader holds over one spot to inspect it. Loupe, the app, does the same to a text: it does not hand down a verdict and stop, it shows the exact words behind it. The detector's score is a sum of named, validated features, and each one points at tokens you can read.

**Metaphor.** A lens over one highlighted token. The ring is the lens, in ink. The bar inside is a single token, in vermilion, the colour that means "evidence toward AI".

**Position.** Local-first, open source, candid. It is an instrument, not an oracle. Character: exact, candid, a little bookish. World: a proofreader's desk with paper, ink and red-pencil marks.

**Tagline.** Read the reasons.

## Logo

Mark: 24x24 viewBox, ring `r=8.25`, stroke 1.75, bar `9 x 2.5` at `(7.5, 10.75)`, `rx=1.25`. Ring is ink, bar is `--ai`. No gradients, no glow.

| File | Use |
|---|---|
| `mark.svg` | Light surfaces, fixed colours |
| `mark-dark.svg` | Dark surfaces, fixed colours |
| `mark-mono.svg` | One-colour print, stamps, `currentColor` |
| `favicon.svg` | Browser tab. Adapts to `prefers-color-scheme`. Heavier build: ring stroke 2.2 (r 8.1), bar 9.5 x 3 |
| `wordmark.svg` | Mark plus "Loupe". Geist 500, -0.01em, converted to paths |
| `app-icon.svg` | 1024 rounded square, paper ground, mark at 56% |
| `social.html` / `social.png` | 1280x640 social preview (GitHub, link unfurls; copied to `web/app/public/og.png`). Needs `npm ci` in `web/app` for the fonts; render with headless Chrome: `--headless=new --allow-file-access-from-files --window-size=1280,640 --screenshot=social.png file://…/social.html` |

**Clear space** equals the ring radius (8.25 units, about a third of the mark's width) on every side.
**Minimum size** 16px for the mark, 16px mark height for the wordmark. Below 24px use `favicon.svg` geometry.

Don't:
- recolour the ring or put the bar in teal, or any colour other than the AI vermilion (mono excepted)
- add gradients, glows, shadows or outlines
- stretch, rotate, or put the mark on a busy image
- add a handle to the ring or turn it into a magnifying glass
- set the wordmark in another typeface or in all caps
- use vermilion or teal as decoration anywhere else

## Palette

| Role | Light | Dark | Hex (light / dark) |
|---|---|---|---|
| `--bg` page | `oklch(0.985 0.004 85)` | `oklch(0.17 0.004 85)` | #fbfaf7 / #100f0d |
| `--surface` raised | `oklch(1 0 0)` | `oklch(0.205 0.004 85)` | #ffffff / #181715 |
| `--sunken` wells, editor | `oklch(0.965 0.005 85)` | `oklch(0.15 0.004 85)` | #f5f3f0 / #0c0b09 |
| `--fg` primary text | `oklch(0.22 0.01 70)` | `oklch(0.94 0.005 85)` | #1e1a16 / #edebe7 |
| `--fg-2` secondary | `oklch(0.45 0.01 70)` | `oklch(0.72 0.006 85)` | #59544f / #a6a4a0 |
| `--fg-3` muted | `oklch(0.6 0.008 70)` | `oklch(0.56 0.006 85)` | #837f7b / #767471 |
| `--line` hairline | `--fg` at 9% | `--fg` at 10% | |
| `--ai` vermilion | `oklch(0.58 0.19 35)` | `oklch(0.68 0.17 35)` | #d23f18 / #ee6a4a |
| `--ai-ink` AI as text | `oklch(0.5 0.18 35)` | `oklch(0.75 0.14 35)` | #b22800 / #f98b6f |
| `--hu` teal | `oklch(0.52 0.09 200)` | `oklch(0.7 0.09 200)` | #00787d / #50afb4 |
| `--hu-ink` human as text | `oklch(0.45 0.09 200)` | `oklch(0.78 0.08 200)` | #006469 / #76c7cc |

Hex values are sRGB conversions for tools that lack oklch; the app uses the oklch tokens.

Rules:
- Vermilion means evidence toward AI. Teal means evidence toward human. They are never decoration, never a brand wash, never a button colour.
- Everything else is the ink ramp. The primary button is ink on paper.
- Coloured text uses the `-ink` tokens (4.5:1 or better).

## Type

| Face | Role |
|---|---|
| Geist (400, 500; 600 for the verdict figure only) | UI, wordmark, headings |
| Geist Mono, tabular figures | Numbers, meta, feature ids, commands |
| Newsreader | The document: any text being analysed, and long-form reading |

Sentence case everywhere. No uppercase tracked labels, no italics for emphasis.

## Voice

Plain, candid, specific. Say what the tool did and how sure it is.
- Use: "Likely AI-written, 87%". "Scores are evidence, not proof."
- Admit limits: short texts are unreliable, no detector is perfect.
- Avoid: hype, "powerful", "AI-powered", exclamation marks, emoji, "catch cheaters", certainty words.
- Never state a verdict without a number and the reasons beside it.

## Signature: the proof mark

A 2px underline tick under each marked token, with a faint fill of the same colour. Vermilion toward AI, teal toward human. It appears only on words in the document, never as chrome. It is the one thing that should make a screenshot recognisable as Loupe.
