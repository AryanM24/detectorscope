import { useCallback, useEffect, useState } from "react"

const KEY = "loupe.theme"
const media = () => matchMedia("(prefers-color-scheme: dark)")
const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } }

/** Follows the system until the toggle is used, then keeps the explicit choice. */
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  useEffect(() => {
    const m = media()
    const on = () => { if (!stored()) setDark(m.matches) }
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [])
  const toggle = useCallback(() => {
    setDark((d) => {
      try { localStorage.setItem(KEY, d ? "light" : "dark") } catch { /* storage unavailable */ }
      return !d
    })
  }, [])
  return { dark, toggle }
}
