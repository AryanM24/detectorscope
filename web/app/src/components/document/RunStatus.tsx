import { useEffect, useState } from "react"
import type { Run } from "@/hooks/useLoupe"

/** Real status from the Space with elapsed seconds. Nothing here is a progress estimate. */
export function RunStatus({ run, awake }: { run: Run; awake: boolean }) {
  const startedAt = run.phase === "idle" || run.phase === "error" ? 0 : run.startedAt
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!startedAt) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [startedAt])
  if (!startedAt) return null
  const s = Math.max(0, Math.round((now - startedAt) / 1000))

  let label: React.ReactNode
  if (run.phase === "queued") {
    label = <>In line{run.position != null ? `, position ${run.position + 1}` : ""}{run.eta ? `, about ${Math.round(run.eta)} s` : ""}</>
  } else if (run.phase === "connecting" && !awake && s >= 4) {
    label = "Waking the detector, the free host sleeps when idle, this can take a minute or two"
  } else if (run.phase === "connecting") {
    label = "Connecting"
  } else {
    label = <span className="t-shimmer" data-text="Analyzing">Analyzing</span>
  }
  return (
    <p className="flex items-baseline gap-2 text-13 text-fg-2" role="status">
      <span>{label}</span>
      <span className="num text-fg-3">{s} s</span>
    </p>
  )
}
