import type { Result } from "./types"
import { formatPct, headLabel, repoLabel, signed, verdict, sentenceCase, wordCount } from "./format"

export function evidenceTotals(det: Result["det"]) {
  let ai = 0, hu = 0
  for (const f of det.features) f.importance > 0 ? (ai += f.importance) : (hu -= f.importance)
  return { ai, hu }
}

export function toMarkdown(r: Result) {
  const d = r.det
  const t = evidenceTotals(d)
  const row = (f: Result["det"]["features"][number], i: number) =>
    `${i + 1}. ${sentenceCase(f.description ?? `Unnamed feature #${f.id}`)} (${signed(f.importance)}; validation ρ ${f.correlation.toFixed(2)}, layer ${f.layer})`
  const top = (sign: 1 | -1) => d.features.filter((f) => Math.sign(f.importance) === sign).slice(0, 10).map(row).join("\n") || "None."
  return [
    `# Loupe report`,
    ``,
    `**${verdict(d.p_ai)}** — ${formatPct(d.p_ai)}% probability of AI authorship (${wordCount(r.text)} words).`,
    ``,
    `- Detector: ${repoLabel(r.settings.repo)}, setting ${r.settings.revision}, ${headLabel(d.head.kind)}, τ ${d.head.tau}`,
    `- Evidence toward AI ${t.ai.toFixed(2)}, toward human ${t.hu.toFixed(2)}, prior ${signed(d.bias)}${d.residual ? `, interactions ${signed(d.residual)}` : ""}`,
    `- Analyzed ${new Date(r.at).toISOString()}`,
    ``,
    `## Top features toward AI`,
    top(1),
    ``,
    `## Top features toward human`,
    top(-1),
    ``,
    `Scores are evidence, not proof. Short texts (under about 100 words) are unreliable.`,
    ``,
  ].join("\n")
}

export async function copyText(s: string) {
  try {
    await navigator.clipboard.writeText(s)
  } catch {
    const ta = document.createElement("textarea")
    ta.value = s
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    document.execCommand("copy")
    ta.remove()
  }
}

export function downloadJson(r: Result) {
  const blob = new Blob([JSON.stringify({ text: r.text, settings: r.settings, detection: r.det }, null, 2)], { type: "application/json" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = `loupe-${new Date(r.at).toISOString().slice(0, 16).replace(/[:T]/g, "")}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
