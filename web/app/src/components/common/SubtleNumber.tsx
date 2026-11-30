import { useState, type CSSProperties } from "react"

/** transitions-dev "number subtle change": only the digits that changed cross-fade, rising or falling with the value. */
export function SubtleNumber({ value, className }: { value: string; className?: string }) {
  const [s, setS] = useState({ cur: value, prev: value, n: 0 })
  if (s.cur !== value) setS({ cur: value, prev: s.cur, n: s.n + 1 })
  const { cur, prev, n } = s
  const same = prev.length === cur.length
  const dir = parseFloat(cur) >= parseFloat(prev) ? 1 : -1
  return (
    <span className={className}>
      <span key={n} aria-hidden="true" className={`t-subtle-number${prev !== cur ? " is-animating" : ""}`} style={{ "--subtle-dir": dir } as CSSProperties}>
        {[...cur].map((ch, i) =>
          same && prev[i] === ch ? (
            ch
          ) : (
            <span key={i} className="t-subtle-slot">
              {same && <span className="t-subtle-old" aria-hidden="true">{prev[i]}</span>}
              <span className="t-subtle-new">{ch}</span>
            </span>
          ),
        )}
      </span>
      <span className="sr-only">{cur}</span>
    </span>
  )
}
