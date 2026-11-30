import type { HeadKind, Settings, Branch, Models } from "./types"

export const MAX_CHARS = 60000
export const MIN_WORDS = 100

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

export function wordCount(text: string) {
  const m = text.match(/\S+/g)
  return m ? m.length : 0
}

/** Exact percentage; one decimal near the ends so 99.6% never reads as 100%. */
export function formatPct(p: number) {
  const v = p * 100
  if ((v > 99.5 && v < 100) || (v > 0 && v < 0.5)) return v.toFixed(1)
  return String(Math.round(v))
}

export function verdict(p: number) {
  if (p >= 0.85) return "Very likely AI-written"
  if (p >= 0.65) return "Likely AI-written"
  if (p > 0.35) return "Uncertain"
  if (p > 0.15) return "Likely human-written"
  return "Very likely human-written"
}
export const verdictTone = (p: number, label: "ai" | "human"): "ai" | "hu" | "none" =>
  p > 0.35 && p < 0.65 ? "none" : label === "ai" ? "ai" : "hu"

export function signed(n: number, digits = 2) {
  const s = Math.abs(n).toFixed(digits)
  return `${n < 0 ? "−" : "+"}${s}`
}

export function sentenceCase(s: string) {
  const t = s.trim()
  return t ? t[0].toUpperCase() + t.slice(1) : t
}

export const isSpecial = (t: string) => /^<[^>]+>$/.test(t)

export function repoLabel(repo: string) {
  if (repo.endsWith("peer-review-gpt4o")) return "Peer reviews, GPT-4o"
  if (repo.endsWith("peer-review-llama")) return "Peer reviews, Llama"
  if (repo === "liamdugan/detector-scope") return "General (RAID)"
  return repo.split("/").pop() ?? repo
}

export function settingLabel(repo: string, b: Pick<Branch, "revision" | "caption">) {
  if (repo === "liamdugan/detector-scope" && b.revision === "main") return "ft-sae"
  const m = b.caption.match(/\(([^)]+)\)/)
  return m ? m[1] : b.revision
}

export const headLabel = (k: HeadKind) => (k === "xgboost" ? "XGBoost" : "Logistic regression")

export function settingsSummary(s: Settings, models: Models) {
  const r = models.find((m) => m.repo === s.repo)
  const b = r?.branches.find((x) => x.revision === s.revision)
  return `${repoLabel(s.repo)} · ${b ? settingLabel(s.repo, b) : s.revision} · ${s.head} τ${s.tau}`
}

export function defaultSettings(models: Models, repo?: string): Settings {
  const r = models.find((m) => m.repo === repo) ?? models.find((m) => m.repo === "liamdugan/detector-scope") ?? models[0]
  const b = r.branches.find((x) => x.revision === "main") ?? r.branches[0]
  return { repo: r.repo, revision: b.revision, head: b.default.kind, tau: b.default.tau }
}

export function formatDate(at: number) {
  return new Date(at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
}

export function excerpt(text: string, words = 9) {
  const w = text.trim().split(/\s+/).slice(0, words).join(" ")
  return w + (text.trim().split(/\s+/).length > words ? "…" : "")
}
