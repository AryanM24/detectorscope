import { useLayoutEffect, useRef, type ReactNode } from "react"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export interface SegItem { value: string; label: ReactNode; disabled?: boolean }

/** transitions-dev "tabs sliding": the pill is positioned from the active tab's offsets, CSS owns the tween.
    Render inside a shadcn <Tabs>; it supplies roles and arrow-key navigation. */
export function SegTabs({ value, items, label, className }: { value: string; items: SegItem[]; label: string; className?: string }) {
  const bar = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const first = useRef(true)

  useLayoutEffect(() => {
    const move = (animate: boolean) => {
      const tab = bar.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      const p = pill.current
      if (!tab || !p) return
      const prev = p.style.transition
      if (!animate) p.style.transition = "none"
      p.style.transform = `translateX(${tab.offsetLeft}px)`
      p.style.width = `${tab.offsetWidth}px`
      if (!animate) {
        void p.offsetWidth
        p.style.transition = prev
      }
    }
    move(!first.current)
    first.current = false
    const ro = new ResizeObserver(() => move(false))
    if (bar.current) ro.observe(bar.current)
    return () => ro.disconnect()
  }, [value, items.length])

  return (
    <TabsList ref={bar} aria-label={label} className={cn(className)}>
      <span ref={pill} className="t-tabs-pill" aria-hidden="true" />
      {items.map((it) => (
        <TabsTrigger key={it.value} value={it.value} disabled={it.disabled}>{it.label}</TabsTrigger>
      ))}
    </TabsList>
  )
}
