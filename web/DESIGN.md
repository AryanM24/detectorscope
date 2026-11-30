# Loupe — design spec

Loupe is a web reader for DetectorScope: paste or drop text, get an AI-likelihood
verdict, and see the named, validated features (and where in the text they fire)
that produced it. A static site (GitHub Pages) with no login and no database;
the model runs on a free Hugging Face Space (see API.md). History stays in the
browser.

## Direction (unslop)

- **Product.** Tells you whether a text reads as AI-written, and shows the reasons: every point of the score is a named feature you can find in the text.
- **Character.** Exact, candid, a little bookish.
- **World.** A proofreader's desk: paper, ink, red-pencil marks, a jeweler's loupe held over one word.
- **Moments.** (1) The document itself, set in a serif, marked up like a proof, the evidence drawn on the words. (2) The verdict meter: one big figure and a bar showing the score against the head's threshold.
- **Signature.** Proof marks: a 2px underline tick under each marked token, vermilion toward AI and teal toward human. It appears only in the document, never as decoration elsewhere.

Tagline: **Read the reasons**

## Brand

- Name: **Loupe**. Wordmark is "Loupe" in Geist 500, tracking -0.01em at display sizes.
- Mark (24×24 viewBox): a lens ring `circle cx=12 cy=12 r=8.25 stroke-width=1.75 fill=none stroke=currentColor`, with one highlighted token inside, `rect x=7.5 y=10.75 width=9 height=2.5 rx=1.25` filled with the AI colour. The ring is ink, the bar is vermilion. No gradients, no glow.

## Tokens

Neutrals are an ink ramp with a slight warm tint (paper). Surfaces stay near-neutral.

| Role | Light | Dark |
|---|---|---|
| `--bg` page | `oklch(0.985 0.004 85)` | `oklch(0.17 0.004 85)` |
| `--surface` raised | `oklch(1 0 0)` | `oklch(0.205 0.004 85)` |
| `--sunken` wells, editor | `oklch(0.965 0.005 85)` | `oklch(0.15 0.004 85)` |
| `--fg` primary text | `oklch(0.22 0.01 70)` | `oklch(0.94 0.005 85)` |
| `--fg-2` secondary | `oklch(0.45 0.01 70)` | `oklch(0.72 0.006 85)` |
| `--fg-3` muted | `oklch(0.6 0.008 70)` | `oklch(0.56 0.006 85)` |
| `--line` hairline | `--fg` at 9% | `--fg` at 10% |
| `--ai` vermilion (marks, verdict) | `oklch(0.58 0.19 35)` | `oklch(0.68 0.17 35)` |
| `--ai-ink` (AI as text, ≥4.5:1) | `oklch(0.5 0.18 35)` | `oklch(0.75 0.14 35)` |
| `--hu` teal | `oklch(0.52 0.09 200)` | `oklch(0.7 0.09 200)` |
| `--hu-ink` | `oklch(0.45 0.09 200)` | `oklch(0.78 0.08 200)` |

- The only colours in the chrome are the ink ramp. `--ai` / `--hu` carry meaning only (verdict, marks, evidence bars). The primary button is ink: `--fg` background, `--bg` text.
- Token highlight fills: side colour at alpha `0.08–0.38` scaled by strength. Underline tick: side colour, 2px.

Type
- UI: **Geist** (variable), 400 and 500, 600 only for the verdict figure. Sizes 12 / 13 / 14 / 16 / 20 / 28 / 44.
- Figures, meta, feature ids: **Geist Mono**, `tabular-nums`.
- Document text: **Newsreader** (variable), 17px / 1.65, max 68ch.
- Sentence case everywhere, no uppercase tracked labels, no italics for emphasis, no exclamation marks.
- Fonts are bundled through `@fontsource-variable/*`, never loaded from a CDN (the app is offline-capable).

Spacing and shape
- 4px grid. Panels pad 20, compact rows 32–36 tall, page edges 24.
- Radii: controls 8, cards 12, panels 16; nested radii concentric (outer = inner + padding).
- Hairline borders for structure; elevation by small neutral layered shadows on light, surface steps on dark.

Motion (transitions-dev tokens, `web/app/src/styles/motion.css` copies `_root.css` tokens)
- Durations: 150 quick, 250 fast, 400 slow. Easing `cubic-bezier(0.22, 1, 0.36, 1)` for surfaces.
- Verdict figure: number subtle change. View switcher: tabs sliding. Feature detail: accordion. Model menu: menu dropdown. Analyzing label: shimmer text. Result arrival: skeleton reveal on the evidence panel. Toasts for copy/export.
- Never `transition: all`. Buttons `scale(0.96)` on press. Every snippet keeps its `prefers-reduced-motion` guard.

## Layout

```
┌ top bar 52 ───────────────────────────────────────────────────────────────┐
│ ◎ Loupe   [Detector ▾ General · ft-sae · logreg τ0.85]   ● Model awake  History  ◐ │
├──────────────────────────────────────────────┬────────────────────────────┤
│ Document                                      │ Evidence (400px)           │
│ [Edit | Sentences | Tokens]  412 words  ⌘↵ Analyze │ 87%  Likely AI-written │
│                                               │ ▬▬▬▬▬▬▬▬▬▬▬|▬▬▬ meter        │
│  serif document, proof-marked                 │ toward AI 4.1 · human 1.3  │
│                                               │ [Toward AI 23 | Human 11]  │
│                                               │  feature rows…             │
└───────────────────────────────────────────────┴────────────────────────────┘
```

- Mobile (<900px): evidence stacks below the document.
- Empty state: the editor with a placeholder, "Drop a .txt, .md, .pdf or .docx", and the example list (title + source).

## Behaviour

- Analyze with the button or ⌘/Ctrl+Enter. While running: shimmer "Analyzing" plus elapsed seconds. While the Space wakes or queues (see API.md status messages): "Waking the detector, the free host sleeps when idle, this can take a minute or two" / "In line, position N". Status dot in the top bar: unknown (grey) until the first call, then awake. Never fake progress.
- Verdict wording from `p_ai`: ≥0.85 "Very likely AI-written", ≥0.65 "Likely AI-written", >0.35 "Uncertain", >0.15 "Likely human-written", else "Very likely human-written". Always show the exact percentage. The meter shows a tick at the head threshold (`threshold` is a logit; convert with the sigmoid).
- Breakdown line: total evidence toward AI vs toward human (sum of positive / negative importances), plus prior (`bias`) and interactions (`residual`, XGBoost only) as quiet rows.
- Feature list: two tabs, toward AI / toward human. A row shows the description (sentence case), a signed contribution in mono (`+0.23`), a thin bar sized by |importance| relative to the largest, and the share of total evidence. Clicking a row focuses it: the document re-marks only that feature's tokens (intensity by activation), the row expands with the long description, keywords, validation ρ (`correlation`), layer, and "fires on N tokens". Esc or clicking again clears focus. Hovering a marked token shows a tooltip with its top features.
- Document views: **Sentences** (default after analysis, GPTZero-like: each sentence shaded by its summed `score`, symmetric scale, sides coloured), **Tokens** (per-token `token_scores` heatmap with the proof-mark underline), **Edit** (the textarea). Editing the text after a result marks the result stale (dimmed, "Text changed, analyze again").
- Files: .txt/.md read with File.text(); .pdf with pdfjs-dist; .docx with mammoth — both dynamically imported so they stay out of the main bundle. Max 60,000 characters (say so, offer to analyze the first 60,000).
- Long documents: if `chunks.length > 1`, show "Scored in N parts" with a thin rail of per-part percentages.
- History: last 25 analyses in localStorage (first words, %, label, date, model). Opening one restores text and result. Clearable.
- Export: "Copy report" (Markdown: verdict, model, top 10 features each side) and "Download JSON".
- Settings in the detector menu: model repo, setting (branch), head (Logistic regression / XGBoost), τ (interpretability threshold; explain in one line: "Only features whose descriptions scored at least τ in validation are used"). Defaults from `/models`; until it answers (or if the Space is asleep) use a bundled copy of the three repos with `main` and the default head, so the menu never blocks.
- Dark mode: follows the system, with a toggle.
- Errors: inline, plain language, with the server message in mono below.
- Honest copy: no detector is perfect; a one-line note under the verdict: "Scores are evidence, not proof. Short texts (under ~100 words) are unreliable." Flag texts under 100 words.
