import { useEffect, useRef, useState } from "react"
import { FileUp, Info, TriangleAlert, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { SegTabs } from "@/components/common/SegTabs"
import { busy, type Loupe } from "@/hooks/useLoupe"
import { ACCEPT, readFile } from "@/lib/files"
import { MAX_CHARS, MIN_WORDS, wordCount } from "@/lib/format"
import type { View } from "@/lib/types"
import { DocText } from "./DocText"
import { Examples } from "./Examples"
import { RunStatus } from "./RunStatus"
import { TokenTooltip, type TipHandle } from "./TokenTooltip"

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? "⌘" : "Ctrl+"

export function DocumentPane({ L }: { L: Loupe }) {
  const { text, setText, view, setView, result, stale, focus, run, awake } = L
  const tip = useRef<TipHandle>(null)
  const body = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const depth = useRef(0)
  const [fileErr, setFileErr] = useState<{ message: string; raw: string } | null>(null)
  const [reading, setReading] = useState(false)

  const words = wordCount(text)
  const running = busy(run)
  const over = text.length > MAX_CHARS

  // Focusing a feature scrolls the document to where it fires hardest.
  useEffect(() => {
    if (focus == null || !result) return
    const hl = result.det.features[focus]?.highlights
    if (!hl?.length) return
    const top = hl.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
    const id = requestAnimationFrame(() => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
      body.current?.querySelector(`[data-i="${top}"]`)?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
    })
    return () => cancelAnimationFrame(id)
  }, [focus, result])

  const load = async (f: File) => {
    setFileErr(null)
    setReading(true)
    try {
      setText(await readFile(f))
      setView("edit")
    } catch (e) {
      setFileErr({ message: `Could not read ${f.name}. Try a .txt, .md, .pdf or .docx file.`, raw: e instanceof Error ? e.message : String(e) })
    } finally {
      setReading(false)
    }
  }

  const drop = (e: React.DragEvent) => {
    e.preventDefault()
    depth.current = 0
    setDrag(false)
    const f = e.dataTransfer.files[0]
    if (f) void load(f)
  }

  return (
    <section
      aria-label="Document"
      className="panel relative flex min-h-[32rem] min-w-0 flex-col overflow-hidden min-[900px]:min-h-0"
      onDragEnter={(e) => { if (e.dataTransfer.types.includes("Files")) { depth.current++; setDrag(true) } }}
      onDragLeave={() => { if (--depth.current <= 0) { depth.current = 0; setDrag(false) } }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={drop}
    >
      <Tabs value={view} onValueChange={(v) => setView(v as View)} className="min-h-0 flex-1 gap-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-3">
          <h2 className="sr-only">Document</h2>
          <SegTabs
            label="Document view"
            value={view}
            items={[
              { value: "edit", label: "Edit" },
              { value: "sentences", label: "Sentences", disabled: !result },
              { value: "tokens", label: "Tokens", disabled: !result },
            ]}
          />
          <span className="num text-13 text-fg-3" aria-live="off">
            {words.toLocaleString()} {words === 1 ? "word" : "words"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <input ref={picker} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f); e.target.value = "" }} />
            <Button variant="ghost" size="sm" onClick={() => picker.current?.click()} disabled={reading}>
              <FileUp />{reading ? "Reading" : "Open file"}
            </Button>
            {text && !running && (
              <Button variant="ghost" size="icon-sm" aria-label="Clear text" onClick={() => { setText(""); setView("edit") }}><X /></Button>
            )}
            {running && <Button variant="outline" size="sm" onClick={L.cancel}>Cancel</Button>}
            <Button size="sm" onClick={() => void L.analyze()} disabled={!text.trim() || running}>
              Analyze
              <kbd className="num ml-0.5 text-xs opacity-60">{MOD}↵</kbd>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 empty:hidden px-5 pt-3 [&:not(:empty)]:pb-1">
          {running && <RunStatus run={run} awake={awake} />}
          {run.phase === "error" && (
            <Alert variant="destructive" className="rounded-xl">
              <TriangleAlert />
              <AlertTitle>{run.message}</AlertTitle>
              <AlertDescription><code className="num break-words text-xs">{run.raw}</code></AlertDescription>
            </Alert>
          )}
          {fileErr && (
            <Alert variant="destructive" className="rounded-xl">
              <TriangleAlert />
              <AlertTitle>{fileErr.message}</AlertTitle>
              <AlertDescription><code className="num break-words text-xs">{fileErr.raw}</code></AlertDescription>
            </Alert>
          )}
          {over && (
            <Alert className="rounded-xl">
              <Info />
              <AlertTitle>This text is {text.length.toLocaleString()} characters; the limit is 60,000.</AlertTitle>
              <AlertDescription>
                <Button variant="outline" size="sm" className="mt-1" onClick={L.analyzeFirst} disabled={running}>Analyze the first 60,000</Button>
              </AlertDescription>
            </Alert>
          )}
          {stale && !running && (
            <p className="flex items-center gap-1.5 text-13 text-fg-2" role="status"><Info className="size-3.5" />Text changed, analyze again.</p>
          )}
          {words > 0 && words < MIN_WORDS && !stale && (
            <p className="text-13 text-fg-3">Under 100 words. Scores on short texts are unreliable.</p>
          )}
        </div>

        <div ref={body} className="min-h-0 flex-1 overflow-y-auto">
          <TabsContent value="edit" className="flex min-h-full flex-col">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type text here, or drop a .txt, .md, .pdf or .docx"
              aria-label="Text to analyze"
              spellCheck={false}
              className="editor min-h-[18rem] flex-1 resize-none rounded-none border-0 bg-sunken px-5 py-4 shadow-none [field-sizing:fixed] focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-inset md:text-[17px]"
            />
            {!text && <div className="border-t border-line p-5"><Examples onPick={(t) => { setText(t); setFileErr(null) }} /></div>}
          </TabsContent>
          {(["sentences", "tokens"] as const).map((v) => (
            <TabsContent key={v} value={v} className="px-5 py-5">
              {result && <DocText det={result.det} view={v} focusIdx={focus} stale={stale} tip={tip} />}
            </TabsContent>
          ))}
        </div>
      </Tabs>

      {drag && (
        <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-xl border border-dashed border-fg-3 bg-surface/90 text-sm text-fg-2">
          Drop a .txt, .md, .pdf or .docx
        </div>
      )}
      <TokenTooltip ref={tip} />
    </section>
  )
}
