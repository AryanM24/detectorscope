import { History as HistoryIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { HistoryItem } from "@/lib/types"
import { formatDate, formatPct, repoLabel, verdict } from "@/lib/format"

interface Props { items: HistoryItem[]; onRestore: (h: HistoryItem) => void; onClear: () => void }

export function HistorySheet({ items, onRestore, onClear }: Props) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm"><HistoryIcon />History</Button>
      </SheetTrigger>
      <SheetContent className="w-[min(92vw,26rem)] gap-0 p-0">
        <SheetHeader className="p-5 pb-3">
          <SheetTitle className="text-base font-medium">History</SheetTitle>
          <SheetDescription className="text-13">The last 25 analyses, kept in this browser only.</SheetDescription>
        </SheetHeader>
        <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-line">
          {items.length === 0 && <li className="p-5 text-13 text-fg-3">Nothing here yet. Analyses appear after you run one.</li>}
          {items.map((h) => (
            <li key={h.id} className="border-b border-line">
              <SheetClose asChild>
                <button
                  onClick={() => onRestore(h)}
                  className="flex w-full flex-col gap-1 px-5 py-3 text-left outline-none transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="line-clamp-2 font-serif text-[15px] leading-snug text-fg">{h.excerpt}</span>
                  <span className="flex items-center gap-2 text-xs text-fg-2">
                    <span className="num" style={{ color: h.det.label === "ai" ? "var(--ai-ink)" : "var(--hu-ink)" }}>{formatPct(h.det.p_ai)}%</span>
                    <span>{verdict(h.det.p_ai)}</span>
                  </span>
                  <span className="num text-xs text-fg-3">{formatDate(h.at)} · {repoLabel(h.settings.repo)} · {h.settings.head}</span>
                </button>
              </SheetClose>
            </li>
          ))}
        </ul>
        <SheetFooter className="border-t border-line p-4">
          <Button variant="outline" disabled={!items.length} onClick={onClear}>Clear history</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
