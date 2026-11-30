# Copyright 2026 Aryan Mittal
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#    http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
# ==============================================================================

"""Loupe's model host: a Hugging Face Space with a JSON API over DetectorScope.

The Loupe site (web/app, a static page) calls two endpoints with
@gradio/client: `/detect` (one document -> verdict, features, token and
sentence scores) and `/models` (the repos, branches and heads on offer).
Runs on ZeroGPU when the Space has it, else on the CPU.

  python space/app.py   # locally: needs ~6 GB of free RAM
"""

try:
  import spaces  # ZeroGPU; must precede torch, a no-op anywhere else
  from spaces.zero.torch import enter_mode
except ImportError:
  spaces = None

import math
import os
import re
import sys
import threading

import gradio as gr

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (HERE, os.path.join(HERE, "..", "demo")):  # registry.py: Space root or repo
  sys.path.insert(0, p)
import registry  # pylint: disable=g-import-not-at-top

REPOS = [
    "liamdugan/detector-scope",
    "liamdugan/detector-scope-peer-review-gpt4o",
    "liamdugan/detector-scope-peer-review-llama",
]
MAX_TOKENS = 1000  # the extractor truncates at 1024; chunks stay under it
MAX_CHARS = 60_000  # ~15k tokens: bounds one request's GPU time
SENTENCE_END = re.compile(r"[.!?…][\"')\]]*$")

if not spaces:
  os.environ.setdefault("DSCOPE_DTYPE", "bfloat16")  # CPU hosts: halve the RAM
REG = registry.Registry({"repos": REPOS}, int(os.environ.get("DSCOPE_RESIDENT", "1")))
EMULATED = threading.local()


def emulate():
  """Enters ZeroGPU's per-thread CUDA emulation in a Gradio handler thread."""
  if spaces and not getattr(EMULATED, "on", False):
    enter_mode()
    EMULATED.on = True


def _extract(repo: str, revision: str, parts: list[str]):
  """SAE activations of every part: the one GPU step of a request."""
  det = REG.detector(repo, revision)
  return [det.extract(p) for p in parts]


if spaces:  # seconds of GPU to reserve, by document length
  _extract = spaces.GPU(
      duration=lambda repo, revision, parts: 15 + 4 * len(parts)
  )(_extract)


def split(tokenizer, text: str) -> list[str]:
  """Splits text at line, then sentence, boundaries into model-sized parts."""
  n = lambda s: len(tokenizer(s, add_special_tokens=False)["input_ids"])
  if n(text) <= MAX_TOKENS:
    return [text]
  out, cur = [], ""
  for p in re.split(r"(?<=\n)|(?<=[.!?] )", text):  # separators stay attached
    if cur and n(cur + p) > MAX_TOKENS:
      out.append(cur)
      cur = ""
    cur += p
  # shortcut: a single sentence over MAX_TOKENS is truncated by the extractor;
  # split it by characters if that ever matters.
  return out + ([cur] if cur else [])


def token_scores(a) -> list[float]:
  """Each token's share of the logit: every feature's counterfactual spread
  over the tokens it fires on, in proportion to activation.

  shortcut: heads read max-pooled activations, so this spreads credit beyond
  the argmax token; it is a reading aid, not an exact attribution.
  """
  scores = [0.0] * len(a.tokens)
  for f in a.features:
    total = sum(act for _, act in f.highlights or ()) or 1.0
    for t, act in f.highlights or ():
      scores[t] += f.importance * act / total
  return scores


def sentences(tokens: list[str], scores: list[float], offset: int) -> list[dict]:
  """Token ranges [start, end) of sentences, split at end punctuation or newlines."""
  out, start = [], 0
  for i, t in enumerate(tokens):
    if SENTENCE_END.search(t.rstrip()) or "\n" in t or i == len(tokens) - 1:
      if "".join(tokens[start : i + 1]).strip():
        out.append({
            "start": start + offset,
            "end": i + 1 + offset,
            "score": sum(scores[start : i + 1]),
        })
      start = i + 1
  return out


def payload(table: dict, dets: list, kind: str, tau: float, threshold: float) -> dict:
  """Merges the parts' Detections into the response web/API.md documents."""
  tokens, scores, sents, parts = [], [], [], []
  feats: dict[int, dict] = {}
  n_total = sum(len(a.tokens) for a in dets)
  for a in dets:
    offset, w = len(tokens), len(a.tokens) / n_total
    s = token_scores(a)
    sents += sentences(a.tokens, s, offset)
    parts.append({
        "start": offset,
        "end": offset + len(a.tokens),
        "p_ai": a.p_ai,
        "logit": a.logit,
    })
    for f in a.features:
      rec = table.get(f.id, {})
      d = rec.get("description", {})
      e = feats.setdefault(f.id, {
          "id": f.id,
          "importance": 0.0,
          "description": d.get("terse"),
          "long": d.get("long"),
          "keywords": d.get("keywords"),
          "layer": rec.get("layer"),
          "correlation": (rec.get("correlation") or [None])[0],
          "highlights": [],
      })
      e["importance"] += w * f.importance  # token-weighted, like the logit
      e["highlights"] += [[t + offset, act] for t, act in f.highlights or ()]
    tokens += a.tokens
    scores += s

  logit = sum(p["logit"] * (p["end"] - p["start"]) for p in parts) / n_total
  bias = dets[0].bias
  features = sorted(feats.values(), key=lambda f: -abs(f["importance"]))
  residual = logit - bias - sum(f["importance"] for f in features)
  return {
      "label": "ai" if logit > threshold else "human",
      "p_ai": 1 / (1 + math.exp(-logit)),
      "logit": logit,
      "bias": bias,
      "residual": residual if abs(residual) > 1e-4 else 0.0,
      "threshold": threshold,
      "head": {"kind": kind, "tau": tau},
      "tokens": tokens,
      "token_scores": scores,
      "sentences": sents,
      "chunks": parts,
      "features": features,
  }


def detect(text: str, repo: str, revision: str, head: str, tau: float | None):
  """One document under one head; see web/API.md for the response."""
  emulate()
  text = (text or "").strip()
  if not text:
    raise gr.Error("Paste some text first")
  if len(text) > MAX_CHARS:
    raise gr.Error(f"Text is over {MAX_CHARS:,} characters; split it into parts")
  repo = repo or REPOS[0]
  if repo not in REPOS:
    raise gr.Error(f"Unknown detector {repo}")
  revision = revision or "main"
  if revision not in REG.branches(repo):  # only the repo's own branches load
    raise gr.Error(f"Unknown setting {revision}")
  det = REG.detector(repo, revision)
  d_kind, d_tau = REG.default(repo, revision)
  kind = head or d_kind
  tau = d_tau if tau in (None, "") else round(float(tau), 2)
  h = det.load_head(kind, tau)  # raises for a head the branch lacks
  parts = split(det.extractor.tokenizer, text)
  dets = [det.explain(ex, h) for ex in _extract(repo, revision, parts)]
  return payload(det.feature_table, dets, kind, tau, h.threshold)


def models():
  """The repos with their branches, heads and default head."""
  out = []
  for repo in REPOS:
    try:
      out.append({
          "repo": repo,
          "branches": [
              {
                  "revision": rev,
                  "caption": REG.caption(repo, rev),
                  "heads": [{"kind": k, "tau": t} for k, t in REG.heads(repo, rev)],
                  "default": dict(zip(("kind", "tau"), REG.default(repo, rev))),
              }
              for rev in REG.branches(repo)
          ],
      })
    except Exception as e:  # pylint: disable=broad-exception-caught
      out.append({"repo": repo, "branches": [], "error": str(e)})
  return out


with gr.Blocks(title="Loupe API", analytics_enabled=False) as demo:
  gr.Markdown(
      "# Loupe API\nThe model host for [Loupe](https://aryanm24.github.io/detectorscope/),"
      " a reader for [DetectorScope](https://github.com/google-deepmind/detectorscope)."
      " Use the site; this page is for testing the `/detect` endpoint."
  )
  text = gr.Textbox(label="Text", lines=8)
  with gr.Row():
    repo = gr.Dropdown(REPOS, value=REPOS[0], label="Detector")
    revision = gr.Textbox("main", label="Setting (branch)")
    head = gr.Textbox("", label="Head (blank = default)")
    tau = gr.Number(None, label="τ (blank = default)")
  out = gr.JSON(label="Response")
  gr.Button("Detect").click(
      detect, [text, repo, revision, head, tau], out, api_name="detect"
  )
  gr.Button("List detectors", size="sm").click(models, None, out, api_name="models")

if __name__ == "__main__":
  demo.queue(default_concurrency_limit=1, max_size=32)
  demo.launch(ssr_mode=False, show_error=True)
