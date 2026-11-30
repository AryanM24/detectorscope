import type { Client } from "@gradio/client"
import fallbackModels from "@/data/models.json"
import type { Detection, Models } from "./types"

export const SPACE: string = import.meta.env.VITE_SPACE ?? "AryanM24/loupe-api"
export const FIXTURE = typeof location !== "undefined" && new URLSearchParams(location.search).has("fixture")
export const bundledModels = fallbackModels as Models

let clientP: Promise<Client> | null = null
/** Connect once and reuse the client; a failed connect is retried on the next call. */
export function connect() {
  // @gradio/client is imported on first use so it stays out of the entry chunk.
  clientP ??= import("@gradio/client").then((m) => m.Client.connect(SPACE)).catch((e) => {
    clientP = null
    throw e
  })
  return clientP
}

export interface DetectParams { text: string; repo: string; revision: string; head: string; tau: number | null }

export type DetectEvent =
  | { type: "status"; stage: "connecting" | "queued" | "running"; position?: number; eta?: number }
  | { type: "result"; detection: Detection }

interface Msg { type: string; stage?: string; queue?: boolean; position?: number; eta?: number; message?: string; data?: unknown[] }

const abortError = () => new DOMException("Cancelled", "AbortError")

/** Streams real status messages from the Space, then the result. Nothing here is simulated except fixture mode. */
export async function* detect(p: DetectParams, signal?: AbortSignal): AsyncGenerator<DetectEvent> {
  if (FIXTURE) {
    yield { type: "status", stage: "running" }
    await new Promise((r) => setTimeout(r, 700))
    if (signal?.aborted) throw abortError()
    yield { type: "result", detection: (await import("@/fixtures/sample.json")).default as unknown as Detection }
    return
  }
  yield { type: "status", stage: "connecting" }
  const client = await connect()
  if (signal?.aborted) throw abortError()
  const job = client.submit("/detect", { text: p.text, repo: p.repo, revision: p.revision, head: p.head, tau: p.tau })
  signal?.addEventListener("abort", () => void job.cancel())
  let got = false
  for await (const raw of job) {
    if (signal?.aborted) throw abortError()
    const m = raw as unknown as Msg
    if (m.type === "status") {
      if (m.stage === "error") throw new Error(m.message || "The detector returned an error.")
      if (m.stage === "pending" && m.queue) yield { type: "status", stage: "queued", position: m.position, eta: m.eta }
      else if (m.stage === "generating") yield { type: "status", stage: "running" }
    } else if (m.type === "data" && m.data) {
      got = true
      yield { type: "result", detection: m.data[0] as Detection }
    }
  }
  if (!got) throw new Error("The detector finished without returning a result.")
}

export async function models(): Promise<Models> {
  if (FIXTURE) return bundledModels
  const client = await connect()
  const res = await client.predict("/models", {})
  const list = ((res as { data: unknown[] }).data[0] ?? []) as Models
  const ok = list.filter((r) => !r.error && r.branches?.length)
  if (!ok.length) throw new Error("No models listed")
  return ok
}

/** Plain-language message plus the raw text for the mono line. */
export function explainError(e: unknown): { message: string; raw: string } {
  const raw = e instanceof Error ? e.message : typeof e === "string" ? e : JSON.stringify(e)
  const r = raw.toLowerCase()
  let message = "The detector could not finish this analysis."
  if (r.includes("paste some text")) message = "There is no text to analyze yet."
  else if (r.includes("60,000")) message = "This text is over 60,000 characters. Split it into parts, or analyze the first 60,000."
  else if (r.includes("quota") || r.includes("gpu") || r.includes("capacity")) message = "The free host is out of capacity right now. Try again in a minute."
  else if (r.includes("fetch") || r.includes("network") || r.includes("connect") || r.includes("space") || r.includes("failed to load"))
    message = "Could not reach the detector. The free host may be restarting; try again in a minute."
  return { message, raw }
}
