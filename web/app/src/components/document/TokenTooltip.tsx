import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react"

export interface TipContent {
  title: string
  score: string
  tone: "ai" | "hu" | "none"
  lines: { text: string; value: string; tone: "ai" | "hu" }[]
}
export interface TipHandle {
  show: (content: TipContent, anchor: DOMRect) => void
  hide: () => void
}

const INK = { ai: "var(--ai-ink)", hu: "var(--hu-ink)", none: "var(--fg-2)" }

/** One tooltip for the whole document (transitions-dev tooltip). It travels between marks and
    only this component re-renders on hover. */
export function TokenTooltip({ ref }: { ref: Ref<TipHandle> }) {
  const el = useRef<HTMLDivElement>(null)
  const [req, setReq] = useState<{ content: TipContent; anchor: DOMRect } | null>(null)

  useImperativeHandle(ref, () => ({
    show: (content, anchor) => setReq({ content, anchor }),
    hide: () => { if (el.current) el.current.dataset.show = "false" },
  }))

  useLayoutEffect(() => {
    const t = el.current
    if (!req || !t) return
    const { anchor } = req
    const w = t.offsetWidth
    const h = t.offsetHeight
    let x = anchor.left + anchor.width / 2 - w / 2
    x = Math.max(8, Math.min(x, innerWidth - w - 8))
    let y = anchor.top - h - 8
    if (y < 8) y = anchor.bottom + 8
    const hidden = t.dataset.show !== "true"
    if (hidden) t.style.transition = "none" // snap when appearing, tween when travelling
    t.style.setProperty("--tt-x", `${x}px`)
    t.style.setProperty("--tt-y", `${y}px`)
    if (hidden) {
      void t.offsetWidth
      t.style.transition = ""
    }
    t.dataset.show = "true"
  }, [req])

  const c = req?.content
  return (
    <div ref={el} className="t-tt" role="tooltip" aria-hidden="true" data-show="false">
      {c && (
        <div className="flex flex-col gap-1.5 text-xs leading-snug">
          <div className="flex items-baseline justify-between gap-4">
            <span className="truncate font-medium text-fg">{c.title}</span>
            <span className="num shrink-0" style={{ color: INK[c.tone] }}>{c.score}</span>
          </div>
          {c.lines.map((l, i) => (
            <div key={i} className="flex items-baseline justify-between gap-3 text-fg-2">
              <span>{l.text}</span>
              <span className="num shrink-0" style={{ color: INK[l.tone] }}>{l.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
