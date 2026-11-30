import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/common/Logo"
import { DetectorMenu } from "./DetectorMenu"
import { HistorySheet } from "./HistorySheet"
import type { HistoryItem, Models, Settings } from "@/lib/types"

export type Status = "unknown" | "waking" | "awake"

const STATUS_LABEL: Record<Status, string> = { unknown: "Not contacted yet", waking: "Waking", awake: "Model awake" }

interface Props {
  models: Models
  settings: Settings
  onSettings: (s: Settings) => void
  status: Status
  history: HistoryItem[]
  onRestore: (h: HistoryItem) => void
  onClearHistory: () => void
  dark: boolean
  onToggleTheme: () => void
}

export function TopBar(p: Props) {
  return (
    <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line px-4 min-[900px]:px-6">
      <a href="." className="flex items-center gap-2 rounded-lg text-fg outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Loupe, home">
        <Logo />
        <span className="text-[17px] font-medium tracking-[-0.01em]">Loupe</span>
      </a>
      <span className="hidden text-13 text-fg-3 min-[1100px]:inline">Read the reasons</span>
      <div className="mx-1 min-w-0 flex-1 min-[900px]:flex-none">
        <DetectorMenu models={p.models} settings={p.settings} onChange={p.onSettings} />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <span className="mr-2 hidden items-center gap-2 text-13 text-fg-2 min-[700px]:flex" role="status">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ background: p.status === "awake" ? "var(--hu)" : "var(--fg-3)", opacity: p.status === "waking" ? 0.6 : 1 }}
          />
          {STATUS_LABEL[p.status]}
        </span>
        <HistorySheet items={p.history} onRestore={p.onRestore} onClear={p.onClearHistory} />
        <Button variant="ghost" size="icon-sm" onClick={p.onToggleTheme} aria-label={p.dark ? "Switch to light theme" : "Switch to dark theme"}>
          {p.dark ? <Sun /> : <Moon />}
        </Button>
      </div>
    </header>
  )
}
