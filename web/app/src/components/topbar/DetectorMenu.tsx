import { useEffect, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { HeadKind, Models, Settings } from "@/lib/types"
import { headLabel, repoLabel, settingLabel, settingsSummary } from "@/lib/format"

interface Props { models: Models; settings: Settings; onChange: (s: Settings) => void }

export function DetectorMenu({ models, settings, onChange }: Props) {
  const repo = models.find((m) => m.repo === settings.repo) ?? models[0]
  const branch = repo.branches.find((b) => b.revision === settings.revision) ?? repo.branches[0]
  const heads = [...new Set([branch.default.kind, ...branch.heads.map((h) => h.kind)])]
  const [tau, setTau] = useState(String(settings.tau))
  useEffect(() => setTau(String(settings.tau)), [settings.tau])

  const pickRepo = (r: string) => {
    const m = models.find((x) => x.repo === r)!
    const b = m.branches.find((x) => x.revision === "main") ?? m.branches[0]
    onChange({ repo: r, revision: b.revision, head: b.default.kind, tau: b.default.tau })
  }
  const pickBranch = (rev: string) => {
    const b = repo.branches.find((x) => x.revision === rev)!
    onChange({ ...settings, revision: rev, head: b.default.kind, tau: b.default.tau })
  }
  const pickHead = (k: HeadKind) => {
    const t = k === branch.default.kind ? branch.default.tau : (branch.heads.find((h) => h.kind === k)?.tau ?? settings.tau)
    onChange({ ...settings, head: k, tau: t })
  }
  const commitTau = (v: string) => {
    const n = Number(v)
    if (v.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 1) onChange({ ...settings, tau: n })
    else setTau(String(settings.tau))
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="max-w-full gap-2 font-normal" aria-label="Detector settings">
          <span className="truncate"><span className="hidden text-fg-3 min-[1100px]:inline">Detector </span><span className="num text-13">{settingsSummary(settings, models)}</span></span>
          <ChevronDown className="text-fg-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-4 rounded-xl p-4 shadow-[var(--shadow-2)]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-repo">Model repository</Label>
          <Select value={repo.repo} onValueChange={pickRepo}>
            <SelectTrigger id="d-repo" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              {models.map((m) => <SelectItem key={m.repo} value={m.repo}>{repoLabel(m.repo)}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="num truncate text-xs text-fg-3">{repo.repo}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-set">Setting</Label>
          <Select value={branch.revision} onValueChange={pickBranch}>
            <SelectTrigger id="d-set" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              {repo.branches.map((b) => <SelectItem key={b.revision} value={b.revision}>{settingLabel(repo.repo, b)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-head">Head</Label>
          <Select value={settings.head} onValueChange={(v) => pickHead(v as HeadKind)}>
            <SelectTrigger id="d-head" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              {heads.map((k) => <SelectItem key={k} value={k}>{headLabel(k)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-tau">Interpretability threshold (τ)</Label>
          <Input
            id="d-tau" type="number" inputMode="decimal" step="0.05" min="0" max="1" value={tau} className="num"
            onChange={(e) => setTau(e.target.value)} onBlur={(e) => commitTau(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && commitTau(tau)}
          />
          <p className="text-xs text-fg-3">Only features whose descriptions scored at least τ in validation are used.</p>
        </div>
        <p className="text-xs text-fg-3">Changes apply to the next analysis.</p>
      </PopoverContent>
    </Popover>
  )
}
