import examples from "@/data/examples.json"
import { wordCount } from "@/lib/format"

interface Example { title: string; source: string; truth: string; text: string }
const list = examples as Example[]

export function Examples({ onPick }: { onPick: (text: string) => void }) {
  return (
    <section aria-labelledby="ex-h" className="flex flex-col gap-2">
      <h2 id="ex-h" className="text-13 font-medium text-fg-2">Or start from an example</h2>
      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
        {list.map((e) => (
          <li key={e.title + e.source}>
            <button
              onClick={() => onPick(e.text)}
              className="flex min-h-9 w-full items-center gap-3 px-3 py-2 text-left text-13 outline-none transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1 truncate text-fg">{e.title}</span>
              <span className="shrink-0 text-fg-2">{e.source}</span>
              <span className="num w-24 shrink-0 text-right text-xs whitespace-nowrap text-fg-3">{wordCount(e.text).toLocaleString()} words</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
