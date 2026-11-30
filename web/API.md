# Loupe API

Loupe is a static site. The model runs on a Hugging Face Space (`space/app.py`),
called from the browser with `@gradio/client`. There is no other server, no
login and no database: history is localStorage, files are read in the browser.

```ts
import { Client } from "@gradio/client"
const client = await Client.connect(SPACE)   // SPACE = import.meta.env.VITE_SPACE ?? "AryanM24/loupe-api"
const job = client.submit("/detect", { text, repo, revision, head, tau })
for await (const msg of job) {
  // msg.type === "status": msg.stage "pending" | "generating" | "complete" | "error",
  //   msg.queue (bool), msg.position, msg.eta (s), msg.message (error text)
  // msg.type === "data": msg.data[0] is the Detection below
}
```
A Space that has been asleep takes 1–3 minutes to wake (`Client.connect` waits,
status stage pending). Show that honestly. Errors raised with `gr.Error` arrive
as a status with stage "error" and a human message ("Paste some text first",
"Text is over 60,000 characters; split it into parts").

## /detect
Params: `text` (string, ≤ 60,000 chars), `repo` (default `"liamdugan/detector-scope"`),
`revision` (default `"main"`), `head` (`""` = branch default, `"logreg"`, `"xgboost"`),
`tau` (`null` = branch default).

Result `data[0]`:
```json
{
  "label": "ai" | "human",          // at the head's threshold
  "p_ai": 0.88,                     // sigmoid(logit)
  "logit": 1.99, "bias": -0.4, "residual": 0.0, "threshold": 0.0,   // logits
  "head": {"kind": "logreg", "tau": 0.85},
  "tokens": ["<bos>", "Like", " I", " said", ","],   // exact substrings; join ≈ text. Each chunk starts with a special token like "<bos>": render /^<[^>]+>$/ tokens as empty
  "token_scores": [0, 0.01, -0.02],                  // per token, logit units, + toward AI
  "sentences": [{"start": 0, "end": 12, "score": 0.31}],   // token ranges [start, end)
  "chunks": [{"start": 0, "end": 812, "p_ai": 0.9, "logit": 2.2}],  // >1 when the text was over ~1000 tokens
  "features": [                                       // sorted by |importance| desc
    {"id": 123, "importance": 0.23, "description": "the word about used as a preposition",
     "long": "This neuron activates…", "keywords": "'about'", "layer": 7,
     "correlation": 0.79, "highlights": [[token_index, activation]]}
  ]
}
```
`description`, `long`, `keywords` may be null (feature without a description).
`residual` is non-zero for XGBoost heads only ("feature interactions").

## /models
No params. `data[0]`:
```json
[{"repo": "liamdugan/detector-scope",
  "branches": [{"revision": "main", "caption": "Detector Scope (ft-sae)",
                "heads": [{"kind": "logreg", "tau": 0.0}, {"kind": "xgboost", "tau": 0.85}],
                "default": {"kind": "logreg", "tau": 0.85}}],
  "error": "present only if the Hub could not be read"}]
```
Repo labels for the UI: `liamdugan/detector-scope` → "General (RAID)",
`…-peer-review-gpt4o` → "Peer reviews, GPT-4o", `…-peer-review-llama` → "Peer reviews, Llama".
Branch `main` of `detector-scope` is the "ft-sae" setting (default).

## Examples
Bundled at `src/data/examples.json`: `[{"title", "source": "GPT-4o"|"Human", "truth": "ai"|"human", "text"}]`.
