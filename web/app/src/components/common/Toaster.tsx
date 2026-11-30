import { useEffect, useRef, useState } from "react"
import { onToast } from "@/lib/toast"

/** transitions-dev "toast": rises from below, slower in than out. */
export function Toaster() {
  const [msg, setMsg] = useState("")
  const [open, setOpen] = useState(false)
  const timer = useRef<number>(0)
  useEffect(
    () =>
      onToast((m) => {
        setMsg(m)
        setOpen(true)
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setOpen(false), 2600)
      }),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4" role="status" aria-live="polite">
      <div className={`t-toast${open ? " is-open" : ""} rounded-lg bg-fg px-3.5 py-2 text-13 font-medium text-bg shadow-[var(--shadow-2)]`}>{msg}</div>
    </div>
  )
}
