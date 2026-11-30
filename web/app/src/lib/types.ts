export type Side = "ai" | "human"
export type HeadKind = "logreg" | "xgboost"

export interface Feature {
  id: number
  importance: number
  description: string | null
  long: string | null
  keywords: string | null
  layer: number
  correlation: number
  highlights: [number, number][]
}
export interface Sentence { start: number; end: number; score: number }
export interface Chunk { start: number; end: number; p_ai: number; logit: number }
export interface HeadInfo { kind: HeadKind; tau: number }

export interface Detection {
  label: Side
  p_ai: number
  logit: number
  bias: number
  residual: number
  threshold: number
  head: HeadInfo
  tokens: string[]
  token_scores: number[]
  sentences: Sentence[]
  chunks: Chunk[]
  features: Feature[]
}

export interface Branch { revision: string; caption: string; heads: HeadInfo[]; default: HeadInfo }
export interface RepoInfo { repo: string; branches: Branch[]; error?: string }
export type Models = RepoInfo[]

/** What the user picked in the detector menu; sent to /detect. */
export interface Settings { repo: string; revision: string; head: HeadKind; tau: number }

export type View = "edit" | "sentences" | "tokens"

/** A finished analysis, kept with the exact text and settings it came from. */
export interface Result { id: string; det: Detection; text: string; settings: Settings; at: number }

export interface HistoryItem extends Result { excerpt: string }
