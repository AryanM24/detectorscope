import { memo, useCallback, useMemo, useRef, type RefObject } from "react"
import type { Detection, View } from "@/lib/types"
import { buildRuns, featuresByToken, sentenceIndexAt, type Run } from "@/lib/marks"
import { sentenceCase, signed } from "@/lib/format"
import type { TipContent, TipHandle } from "./TokenTooltip"

const RunEl = memo(function RunEl({ run }: { run: Run }) {
  return run.cls ? <span data-i={run.i} className={run.cls}>{run.text}</span> : <>{run.text}</>
})

interface Props {
  det: Detection
  view: Exclude<View, "edit">
  focusIdx: number | null
  stale: boolean
  tip: RefObject<TipHandle | null>
}

const name = (d: string | null, id: number) => (d ? sentenceCase(d) : `Unnamed feature #${id}`)

export function DocText({ det, view, focusIdx, stale, tip }: Props) {
  const focus = focusIdx == null ? null : det.features[focusIdx]
  const runs = useMemo(() => buildRuns(det, view, focus), [det, view, focus])
  const byToken = useMemo(() => featuresByToken(det), [det])
  const last = useRef(-1)

  const content = useCallback(
    (i: number): TipContent => {
      if (view === "sentences" && !focus) {
        const si = sentenceIndexAt(det, i)
        const s = det.sentences[si]
        const w = new Map<number, number>()
        det.features.forEach((f, fi) => { for (const [ti, a] of f.highlights) if (ti >= s.start && ti < s.end) w.set(fi, (w.get(fi) ?? 0) + a * f.importance) })
        const top = [...w].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)
        return {
          title: `Sentence ${si + 1}`, score: signed(s.score), tone: s.score >= 0 ? "ai" : "hu",
          lines: top.map(([fi, v]) => ({ text: name(det.features[fi].description, det.features[fi].id), value: signed(v), tone: v >= 0 ? "ai" : "hu" })),
        }
      }
      const sc = det.token_scores[i] ?? 0
      const list = (byToken.get(i) ?? []).slice(0, 3)
      return {
        title: det.tokens[i].trim() || "Whitespace", score: signed(sc), tone: sc >= 0 ? "ai" : "hu",
        lines: list.map(({ fi, act }) => ({ text: name(det.features[fi].description, det.features[fi].id), value: act.toFixed(2), tone: det.features[fi].importance >= 0 ? "ai" : "hu" })),
      }
    },
    [det, view, focus, byToken],
  )

  // One delegated listener for the whole document, no per-token handlers.
  const onOver = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")
    if (!t) { last.current = -1; tip.current?.hide(); return }
    const i = Number(t.dataset.i)
    if (i === last.current) return
    last.current = i
    tip.current?.show(content(i), t.getBoundingClientRect())
  }
  const onLeave = () => { last.current = -1; tip.current?.hide() }

  return (
    <div
      className={`doc${stale ? " is-stale" : ""}${focus ? " has-focus" : ""}`}
      onPointerOver={onOver}
      onPointerLeave={onLeave}
      data-view={view}
    >
      {runs.map((r, k) => <RunEl key={k} run={r} />)}
    </div>
  )
}
