import { useEffect } from "react"
import { Toaster } from "@/components/common/Toaster"
import { DocumentPane } from "@/components/document/DocumentPane"
import { EvidencePanel } from "@/components/evidence/EvidencePanel"
import { TopBar, type Status } from "@/components/topbar/TopBar"
import { busy, useLoupe } from "@/hooks/useLoupe"
import { useTheme } from "@/hooks/useTheme"
import { TooltipProvider } from "@/components/ui/tooltip"

export default function App() {
  const L = useLoupe()
  const theme = useTheme()
  const { analyze, run, awake } = L

  // ⌘/Ctrl+Enter analyzes from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !busy(run)) {
        e.preventDefault()
        void analyze()
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [analyze, run])

  const status: Status = awake ? "awake" : run.phase === "connecting" ? "waking" : "unknown"

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh flex-col min-[900px]:h-dvh min-[900px]:overflow-hidden">
        <TopBar
          models={L.models} settings={L.settings} onSettings={L.setSettings} status={status}
          history={L.history} onRestore={L.restore} onClearHistory={L.clearHistory}
          dark={theme.dark} onToggleTheme={theme.toggle}
        />
        <main className={`grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 min-[900px]:grid-cols-[minmax(0,1fr)_400px] min-[900px]:gap-6 min-[900px]:p-6${L.result ? " max-[899px]:[&>*:last-child]:order-first" : ""}`}>
          <DocumentPane L={L} />
          <EvidencePanel L={L} />
        </main>
      </div>
      <Toaster />
    </TooltipProvider>
  )
}
