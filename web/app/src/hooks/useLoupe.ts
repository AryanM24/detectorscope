import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { HistoryItem, Models, Result, Settings, View } from "@/lib/types"
import { FIXTURE, bundledModels, detect, explainError, models as fetchModels } from "@/lib/space"
import { MAX_CHARS, defaultSettings, excerpt } from "@/lib/format"
import { loadHistory, saveHistory, clearHistory } from "@/lib/history"

export type Run =
  | { phase: "idle" }
  | { phase: "connecting" | "running"; startedAt: number }
  | { phase: "queued"; startedAt: number; position?: number; eta?: number }
  | { phase: "error"; message: string; raw: string }

export const busy = (r: Run) => r.phase === "connecting" || r.phase === "queued" || r.phase === "running"

const SKEY = "loupe.settings"
function loadSettings(): Settings {
  const d = defaultSettings(bundledModels)
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) ?? "null") as Settings | null
    if (s && bundledModels.some((m) => m.repo === s.repo) && (s.head === "logreg" || s.head === "xgboost") && typeof s.tau === "number") return s
  } catch { /* ignore */ }
  return d
}

export function useLoupe() {
  const [text, setText] = useState("")
  const [view, setView] = useState<View>("edit")
  const [settings, setSettingsState] = useState<Settings>(loadSettings)
  const [models, setModels] = useState<Models>(bundledModels)
  const [awake, setAwake] = useState(false)
  const [run, setRun] = useState<Run>({ phase: "idle" })
  const [result, setResult] = useState<Result | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory)
  const ctl = useRef<AbortController | null>(null)

  const setSettings = useCallback((s: Settings) => {
    setSettingsState(s)
    try { localStorage.setItem(SKEY, JSON.stringify(s)) } catch { /* storage unavailable */ }
  }, [])

  // Ask the Space for the model list; the bundled copy is used until it answers.
  useEffect(() => {
    if (FIXTURE) return  // the sample needs no model; don't wake the Space
    let live = true
    fetchModels().then((m) => {
      if (!live) return
      setModels(m)
      setAwake(true)
      setSettingsState((s) => (m.some((r) => r.repo === s.repo && r.branches.some((b) => b.revision === s.revision)) ? s : defaultSettings(m)))
    }).catch(() => {})
    return () => { live = false }
  }, [])

  // ?fixture loads the bundled sample result instead of calling the Space.
  useEffect(() => {
    if (!FIXTURE) return
    import("@/fixtures/sample.json").then((m) => {
      const det = m.default as unknown as Result["det"]
      const t = det.tokens.filter((x) => !/^<[^>]+>$/.test(x)).join("")
      setText(t)
      setResult({ id: "fixture", det, text: t, settings: defaultSettings(bundledModels), at: Date.now() })
      setView("sentences")
    })
  }, [])

  const analyze = useCallback(async (override?: string) => {
    const t = override ?? text
    if (!t.trim()) return
    if (override !== undefined) setText(override)
    ctl.current?.abort()
    const ac = new AbortController()
    ctl.current = ac
    const startedAt = Date.now()
    setRun({ phase: "connecting", startedAt })
    setFocus(null)
    try {
      for await (const ev of detect({ text: t, repo: settings.repo, revision: settings.revision, head: settings.head, tau: settings.tau }, ac.signal)) {
        if (ac.signal.aborted) return
        if (ev.type === "status") {
          if (ev.stage !== "connecting") setAwake(true)
          setRun(ev.stage === "queued" ? { phase: "queued", startedAt, position: ev.position, eta: ev.eta } : { phase: ev.stage, startedAt })
        } else {
          const r: Result = { id: crypto.randomUUID(), det: ev.detection, text: t, settings, at: Date.now() }
          setResult(r)
          setAwake(true)
          setRun({ phase: "idle" })
          setView((v) => (v === "edit" ? "sentences" : v))
          setHistory((h) => saveHistory([{ ...r, excerpt: excerpt(t) }, ...h]))
        }
      }
    } catch (e) {
      if (ac.signal.aborted) return
      setRun({ phase: "error", ...explainError(e) })
    }
  }, [text, settings])

  const cancel = useCallback(() => {
    ctl.current?.abort()
    setRun({ phase: "idle" })
  }, [])

  const restore = useCallback((h: HistoryItem) => {
    setText(h.text)
    setResult({ id: h.id, det: h.det, text: h.text, settings: h.settings, at: h.at })
    setView("sentences")
    setFocus(null)
    setRun({ phase: "idle" })
  }, [])

  const clearAllHistory = useCallback(() => { clearHistory(); setHistory([]) }, [])
  const analyzeFirst = useCallback(() => void analyze(text.slice(0, MAX_CHARS)), [analyze, text])
  const stale = useMemo(() => !!result && result.text !== text, [result, text])

  return {
    text, setText, view, setView, settings, setSettings, models, awake, run, result, stale, focus, setFocus,
    history, analyze, analyzeFirst, cancel, restore, clearHistory: clearAllHistory, dismissError: () => setRun({ phase: "idle" }),
  }
}

export type Loupe = ReturnType<typeof useLoupe>
