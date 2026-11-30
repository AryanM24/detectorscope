import type { HistoryItem } from "./types"

const KEY = "loupe.history.v1"
export const HISTORY_MAX = 25

export function loadHistory(): HistoryItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(v) ? v.slice(0, HISTORY_MAX) : []
  } catch {
    return []
  }
}

/** Saves, dropping the oldest entries if storage is full. Returns what was actually kept. */
export function saveHistory(list: HistoryItem[]): HistoryItem[] {
  let l = list.slice(0, HISTORY_MAX)
  for (;;) {
    try {
      localStorage.setItem(KEY, JSON.stringify(l))
      return l
    } catch {
      if (l.length <= 1) return l.slice(0, 1)
      l = l.slice(0, -1)
    }
  }
}

export function clearHistory() {
  try { localStorage.removeItem(KEY) } catch { /* storage unavailable */ }
}
