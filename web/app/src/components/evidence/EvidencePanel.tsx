import { useEffect, useMemo, useState } from "react"
import { Copy, Download, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { SegTabs } from "@/components/common/SegTabs"
import { SubtleNumber } from "@/components/common/SubtleNumber"
import { busy, type Loupe } from "@/hooks/useLoupe"
import { MIN_WORDS, formatPct, sigmoid, signed, verdict, verdictTone, wordCount } from "@/lib/format"
import { copyText, downloadJson, evidenceTotals, toMarkdown } from "@/lib/report"
import { toast } from "@/lib/toast"
import type { Result } from "@/lib/types"
import { FeatureRow } from "./FeatureRow"

const TONE = { ai: "var(--ai-ink)", hu: "var(--hu-ink)", none: "var(--fg)" }

function Skeleton() {
  const bar = "rounded-md bg-sunken"
  return (
    <div className="t-skel-skeleton is-pulsing flex flex-col gap-5 p-5" aria-hidden="true">
      <div className={`${bar} h-12 w-40`} />
      <div className={`${bar} h-2 w-full`} />
      <div className={`${bar} h-4 w-2/3`} />
      <div className={`${bar} h-8 w-full`} />
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`${bar} h-10 w-full`} />)}
    </div>
  )
}

export function EvidencePanel({ L }: { L: Loupe }) {
  const { result, stale, run, focus, setFocus, view, setView } = L
  const running = busy(run)
  return (
    <aside aria-label="Evidence" className="panel flex min-h-[24rem] min-w-0 flex-col overflow-hidden min-[900px]:min-h-0">
      <h2 className="sr-only">Evidence</h2>
      <div className="sr-only" role="status" aria-live="polite">
        {result && !stale ? `${verdict(result.det.p_ai)}, ${formatPct(result.det.p_ai)} percent probability of AI authorship.` : ""}
      </div>
      {!result && running && <Skeleton />}
      {!result && !running && (
        <div className="flex flex-1 flex-col justify-center gap-2 p-8 text-center">
          <p className="text-sm font-medium text-fg">No analysis yet</p>
          <p className="mx-auto max-w-[28ch] text-13 text-fg-2">The verdict and the named features behind it appear here.</p>
        </div>
      )}
      {result && (
        <Content
          key={result.id}
          result={result}
          stale={stale}
          dim={stale || running}
          focus={focus}
          onToggle={(fi) => {
            if (focus === fi) return setFocus(null)
            setFocus(fi)
            if (view === "edit") setView("tokens")
          }}
          onClear={() => setFocus(null)}
        />
      )}
    </aside>
  )
}

function Content({ result, stale, dim, focus, onToggle, onClear }: { result: Result; stale: boolean; dim: boolean; focus: number | null; onToggle: (fi: number) => void; onClear: () => void }) {
  const d = result.det
  const [side, setSide] = useState<"ai" | "hu">("ai")
  const totals = useMemo(() => evidenceTotals(d), [d])
  const { ai, hu, maxAbs, totalAbs } = useMemo(() => {
    const ai: number[] = [], hu: number[] = []
    d.features.forEach((f, i) => (f.importance > 0 ? ai : f.importance < 0 ? hu : []).push(i))
    return { ai, hu, maxAbs: Math.max(1e-9, ...d.features.map((f) => Math.abs(f.importance))), totalAbs: totals.ai + totals.hu }
  }, [d, totals])

  useEffect(() => {
    if (focus == null) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClear()
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [focus, onClear])

  // A focused feature on the other side switches the tab.
  useEffect(() => {
    if (focus != null) setSide(d.features[focus].importance > 0 ? "ai" : "hu")
  }, [focus, d])

  const thr = sigmoid(d.threshold)
  const tone = verdictTone(d.p_ai, d.label)
  const words = wordCount(result.text)
  const labelLeft = Math.min(88, Math.max(12, thr * 100))
  const list = (idx: number[]) => (
    <ul className="-mx-2 flex flex-col">
      {idx.map((fi) => (
        <FeatureRow key={d.features[fi].id + ":" + fi} f={d.features[fi]} fi={fi} maxAbs={maxAbs} totalAbs={totalAbs} open={focus === fi} onToggle={onToggle} />
      ))}
      {!idx.length && <li className="px-2 py-6 text-center text-13 text-fg-3">No features on this side.</li>}
    </ul>
  )

  return (
    <div className={`t-skel-content flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5 transition-opacity duration-[var(--duration-fast)] ${dim ? "opacity-55" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-0.5 leading-none" style={{ color: TONE[tone] }}>
            <SubtleNumber value={formatPct(d.p_ai)} className="num text-44 font-semibold tracking-[-0.02em]" />
            <span className="num text-xl font-semibold">%</span>
          </div>
          <p className="text-xl leading-tight font-medium tracking-[-0.01em]" style={{ color: TONE[tone] }}>{verdict(d.p_ai)}</p>
        </div>
        <div className="-mr-2 flex shrink-0 flex-col items-end gap-0.5">
          <Button variant="ghost" size="xs" onClick={() => { void copyText(toMarkdown(result)); toast("Report copied") }}><Copy />Copy report</Button>
          <Button variant="ghost" size="xs" onClick={() => { downloadJson(result); toast("JSON downloaded") }}><Download />Download JSON</Button>
        </div>
      </div>

      <div>
        <div role="meter" aria-label="Probability of AI authorship" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d.p_ai * 100)} className="relative h-2 rounded-full bg-sunken">
          <div className="meter-fill h-full rounded-full" style={{ width: `${d.p_ai * 100}%`, background: d.label === "ai" ? "var(--ai)" : "var(--hu)" }} />
          <div className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-fg" style={{ left: `${thr * 100}%` }} aria-hidden="true" />
        </div>
        <div className="relative mt-1.5 h-4 text-xs text-fg-3">
          <span className="absolute left-0">Human</span>
          <span className="num absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${labelLeft}%` }}>Threshold {formatPct(thr)}%</span>
          <span className="absolute right-0">AI</span>
        </div>
      </div>

      <p className="flex gap-2 text-13 leading-snug text-fg-2">
        <Info className="mt-0.5 size-3.5 shrink-0 text-fg-3" aria-hidden="true" />
        <span>
          Scores are evidence, not proof. Short texts (under ~100 words) are unreliable.
          {words < MIN_WORDS && <> This text has {words}, so treat the score with extra care.</>}
        </span>
      </p>
      {stale && <p className="text-13 font-medium text-fg">Text changed, analyze again.</p>}

      {d.chunks.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-13 text-fg-2">Scored in {d.chunks.length} parts</p>
          <ul className="flex gap-0.5" aria-label="Score per part">
            {d.chunks.map((c, i) => (
              <li key={i} className="min-w-0" style={{ flex: Math.max(1, c.end - c.start) }}>
                <div className="h-1.5 rounded-full" style={{ background: c.logit >= d.threshold ? "var(--ai)" : "var(--hu)", opacity: 0.35 + 0.65 * Math.abs(c.p_ai - 0.5) * 2 }} />
                <p className="num mt-1 truncate text-center text-xs text-fg-3">{formatPct(c.p_ai)}%</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-13">
        <dt className="text-fg-2">Evidence toward AI</dt>
        <dd className="num m-0 text-right" style={{ color: "var(--ai-ink)" }}>{totals.ai.toFixed(2)}</dd>
        <dt className="text-fg-2">Evidence toward human</dt>
        <dd className="num m-0 text-right" style={{ color: "var(--hu-ink)" }}>{totals.hu.toFixed(2)}</dd>
        <dt className="text-xs text-fg-3">Prior</dt>
        <dd className="num m-0 text-right text-xs text-fg-3">{signed(d.bias)}</dd>
        {(d.head.kind === "xgboost" || d.residual !== 0) && (
          <>
            <dt className="text-xs text-fg-3">Interactions</dt>
            <dd className="num m-0 text-right text-xs text-fg-3">{signed(d.residual)}</dd>
          </>
        )}
      </dl>

      <Tabs value={side} onValueChange={(v) => setSide(v as "ai" | "hu")} className="gap-2">
        <SegTabs
          label="Feature direction"
          value={side}
          className="w-full"
          items={[
            { value: "ai", label: <>Toward AI <span className="num text-xs text-fg-3">{ai.length}</span></> },
            { value: "hu", label: <>Toward human <span className="num text-xs text-fg-3">{hu.length}</span></> },
          ]}
        />
        {focus != null && (
          <p className="flex items-center justify-between gap-2 px-1 text-xs text-fg-3">
            <span>Marking only this feature in the document.</span>
            <button className="rounded px-1 text-fg-2 underline underline-offset-2 outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring" onClick={onClear}>Clear (Esc)</button>
          </p>
        )}
        <TabsContent value="ai">{list(ai)}</TabsContent>
        <TabsContent value="hu">{list(hu)}</TabsContent>
      </Tabs>
    </div>
  )
}
