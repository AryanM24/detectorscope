import { MAX_CHARS } from "./format"

export const ACCEPT = ".txt,.md,.markdown,.pdf,.docx"

const ext = (n: string) => n.slice(n.lastIndexOf(".")).toLowerCase()

/** Reads a file in the browser. pdf.js and mammoth are imported only when needed. */
export async function readFile(file: File): Promise<string> {
  const e = ext(file.name)
  if (e === ".txt" || e === ".md" || e === ".markdown") return file.text()
  if (e === ".pdf") {
    const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent()
      pages.push(content.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : "") : "")).join(""))
      if (pages.join("\n\n").length > MAX_CHARS * 2) break
    }
    return pages.join("\n\n").replace(/\n{3,}/g, "\n\n").trim()
  }
  if (e === ".docx") {
    const mammoth = await import("mammoth/mammoth.browser")
    return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value.trim()
  }
  throw new Error(`Unsupported file type ${e || "(none)"}`)
}
