import type { Detection, Feature, View } from "./types"
import { isSpecial } from "./format"

/** A stretch of text drawn as one node. Marked runs carry a class; unmarked tokens merge into plain text. */
export interface Run { i: number; text: string; cls: string }

const level = (v: number) => {
  const r = Math.min(1, v)
  return r < 0.08 ? 0 : Math.min(8, 1 + Math.floor(Math.pow(r, 0.8) * 8))
}
const CLS = (side: "ai" | "hu", l: number, u: boolean) => `mk ${side === "hu" ? "hu " : ""}l${l}${u ? " u" : ""}`
const tokText = (t: string) => (isSpecial(t) ? "" : t)

function finish(runs: Run[], i: number, buf: string) {
  if (buf) runs.push({ i, text: buf, cls: "" })
}

/** Per-token (or per-sentence) classes, computed once per (result, view, focus). */
export function buildRuns(det: Detection, view: View, focus: Feature | null): Run[] {
  const toks = det.tokens
  const runs: Run[] = []
  let buf = ""
  let bufStart = 0
  const push = (i: number, text: string, cls: string) => {
    if (!cls) {
      if (!buf) bufStart = i
      buf += text
      return
    }
    // Leading whitespace stays unmarked so a mark starts on its first letter.
    const lead = text.length - text.trimStart().length
    if (lead) {
      if (!buf) bufStart = i
      buf += text.slice(0, lead)
      text = text.slice(lead)
      if (!text) return
    }
    finish(runs, bufStart, buf)
    buf = ""
    runs.push({ i, text, cls })
  }

  if (focus) {
    const act = new Map<number, number>()
    let max = 0
    for (const [i, a] of focus.highlights) { act.set(i, a); max = Math.max(max, a) }
    const side = focus.importance > 0 ? "ai" : "hu"
    toks.forEach((t, i) => {
      const a = act.get(i)
      const l = a ? Math.max(1, level(a / (max || 1))) : 0
      push(i, tokText(t), l ? CLS(side, l, true) : "")
    })
  } else if (view === "sentences") {
    const max = Math.max(1e-9, ...det.sentences.map((s) => Math.abs(s.score)))
    let i = 0
    for (const s of det.sentences) {
      for (; i < s.start && i < toks.length; i++) push(i, tokText(toks[i]), "")
      const l = level(Math.abs(s.score) / max)
      let text = ""
      for (; i < s.end && i < toks.length; i++) text += tokText(toks[i])
      push(s.start, text, l ? CLS(s.score >= 0 ? "ai" : "hu", l, false) : "")
    }
    for (; i < toks.length; i++) push(i, tokText(toks[i]), "")
  } else {
    const max = Math.max(1e-9, ...det.token_scores.map(Math.abs))
    toks.forEach((t, i) => {
      const s = det.token_scores[i] ?? 0
      const l = level(Math.abs(s) / max)
      push(i, tokText(t), l ? CLS(s >= 0 ? "ai" : "hu", l, true) : "")
    })
  }
  finish(runs, bufStart, buf)
  return runs
}

export interface TokenFeature { fi: number; act: number }

/** token index -> features that fire on it, strongest first. */
export function featuresByToken(det: Detection) {
  const m = new Map<number, TokenFeature[]>()
  det.features.forEach((f, fi) => {
    for (const [i, act] of f.highlights) {
      const l = m.get(i)
      l ? l.push({ fi, act }) : m.set(i, [{ fi, act }])
    }
  })
  for (const l of m.values()) l.sort((a, b) => Math.abs(det.features[b.fi].importance) * b.act - Math.abs(det.features[a.fi].importance) * a.act)
  return m
}

export function sentenceIndexAt(det: Detection, tokenIndex: number) {
  return det.sentences.findIndex((s) => tokenIndex >= s.start && tokenIndex < s.end)
}
