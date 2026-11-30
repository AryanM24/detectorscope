import { memo } from "react"
import type { Feature } from "@/lib/types"
import { sentenceCase, signed } from "@/lib/format"

interface Props { f: Feature; fi: number; maxAbs: number; totalAbs: number; open: boolean; onToggle: (fi: number) => void }

/** A feature row: description, signed contribution, bar, share. Opens as a transitions-dev accordion. */
export const FeatureRow = memo(function FeatureRow({ f, fi, maxAbs, totalAbs, open, onToggle }: Props) {
  const ai = f.importance > 0
  const share = Math.abs(f.importance) / (totalAbs || 1)
  const panel = `feature-${fi}`
  return (
    <li className="t-acc border-b border-line last:border-b-0" data-open={open}>
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => onToggle(fi)}
          className="flex w-full flex-col gap-1.5 rounded-lg px-2 py-2.5 text-left outline-none transition-colors hover:bg-sunken focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-sunken"
        >
          <span className="flex items-baseline gap-3">
            <span className="min-w-0 flex-1 text-13 leading-snug font-normal text-fg">{f.description ? sentenceCase(f.description) : `Unnamed feature #${f.id}`}</span>
            <span className="num shrink-0 text-13" style={{ color: ai ? "var(--ai-ink)" : "var(--hu-ink)" }}>{signed(f.importance)}</span>
            <span className="t-acc-chevron self-center text-fg-3">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6.5L8 10.5L12 6.5" /></svg>
            </span>
          </span>
          <span className="flex items-center gap-3">
            <span className="h-1 flex-1 rounded-full bg-sunken" aria-hidden="true">
              <span className="block h-full rounded-full" style={{ width: `${Math.max(2, (Math.abs(f.importance) / maxAbs) * 100)}%`, background: ai ? "var(--ai)" : "var(--hu)" }} />
            </span>
            <span className="num w-9 shrink-0 text-right text-xs text-fg-3">{share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`}</span>
          </span>
        </button>
      </h3>
      <div className="t-acc-panel" id={panel} role="region" aria-label="Feature detail" inert={!open}>
        <div className="t-acc-panel-inner">
          <div className="flex flex-col gap-2 px-2 pt-1 pb-3 text-13 leading-snug text-fg-2">
            <p>{f.long ?? "No longer description is available for this feature."}</p>
            {f.keywords && (
              <p><span className="text-fg-3">Keywords </span><span className="num text-xs">{f.keywords}</span></p>
            )}
            <p className="num text-xs text-fg-3">
              Validation ρ {f.correlation.toFixed(2)} · layer {f.layer} · fires on {f.highlights.length} {f.highlights.length === 1 ? "token" : "tokens"} · #{f.id}
            </p>
          </div>
        </div>
      </div>
    </li>
  )
})
