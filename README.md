<p align="center">
  <a href="https://aryanm24.github.io/detectorscope/">
    <img src="web/brand/wordmark.svg" alt="Loupe" width="196" height="48">
  </a>
</p>

<p align="center">
  <b>An AI text detector that shows its reasons.</b><br>
  Every point of the score is a named feature you can find in the text.
</p>

<p align="center">
  <a href="https://aryanm24.github.io/detectorscope/"><img src="https://img.shields.io/badge/try_it-aryanm24.github.io%2Fdetectorscope-d23f18" alt="Try it"></a>
  <a href="https://github.com/AryanM24/detectorscope/actions/workflows/ci.yml"><img src="https://github.com/AryanM24/detectorscope/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-blue" alt="Apache 2.0"></a>
  <a href="https://github.com/google-deepmind/detectorscope"><img src="https://img.shields.io/badge/built_on-DetectorScope-4285F4" alt="Built on DetectorScope"></a>
</p>

<p align="center">
  <a href="https://aryanm24.github.io/detectorscope/?fixture">
    <img src="assets/loupe/screenshot.png" alt="Loupe marking a peer review: 86%, very likely AI-written, with the features behind the score" width="860">
  </a>
</p>

Most AI detectors give you a percentage and nothing else. **Loupe** gives you the
percentage and the evidence behind it: phrases like *"it would be beneficial to"*
or *"the paper is well-written and clearly organized"*, each named, weighted and
marked on the words where it fires.

It is a web reader for [DetectorScope](https://github.com/google-deepmind/detectorscope)
(Google DeepMind and Penn, EMNLP 2026). DetectorScope's detectors predict
through a sparse layer of validated, human-described features, so the score is
literally the sum of the evidence Loupe shows you.

## What it does

- **Paste or drop a document.** Plain text, Markdown, PDF or Word. Files are read in your browser.
- **A verdict with a number.** The likelihood the text is AI-written, against the detector's own threshold.
- **The reasons, both ways.** Features pushing toward AI and toward human, each with its weight and share of the evidence.
- **Marked on the text.** Shade by sentence, or switch to tokens for a word-by-word heatmap. Click a feature to see only where it fires.
- **Long documents.** Anything over about 1,000 tokens is scored in parts, and Loupe shows each part's score.
- **Your choice of detector.** General text, or detectors tuned for peer reviews (GPT-4o, Llama). Pick the head and the interpretability threshold τ.
- **Keeps nothing on a server.** No account and no database. History lives in your browser, and you can export a Markdown report or the raw JSON.

## Try it

**[aryanm24.github.io/detectorscope](https://aryanm24.github.io/detectorscope/)**

The model runs on a free Hugging Face Space. If it has been idle, the first run
wakes it up, which takes a minute or two. Add
[`?fixture`](https://aryanm24.github.io/detectorscope/?fixture) to the URL to
see a saved result instantly.

> [!IMPORTANT]
> Scores are evidence, not proof. Detectors make mistakes, including on text
> written by people, and short texts (under about 100 words) are unreliable.
> Don't use Loupe to make decisions about individuals, such as grading or hiring.

## How it works

```
 browser · GitHub Pages                    Hugging Face Space
┌────────────────────────────┐  /detect   ┌─────────────────────────────────┐
│ web/app  React + shadcn    │ ──────────▶│ space/app.py                    │
│ reads files, keeps history │            │ Gemma-2-2b → SAEs → sparse head │
│ draws the marks            │ ◀──────────│ verdict, features, token scores │
└────────────────────────────┘    JSON    └─────────────────────────────────┘
```

| Path | What's there |
|---|---|
| [`web/app/`](web/app) | The site: Vite, React 19, Tailwind v4, shadcn/ui. Static, deployed by [`pages.yml`](.github/workflows/pages.yml). |
| [`space/`](space) | The model host: a Gradio app with a JSON API over DetectorScope, plus a script that deploys it. |
| [`web/API.md`](web/API.md) | The `/detect` and `/models` endpoints and the response shape. |
| [`web/DESIGN.md`](web/DESIGN.md) | The design spec: tokens, type, motion, layout and behaviour. |
| [`web/brand/`](web/brand) | Logo, wordmark, favicon, brand board and social card. |
| [`detectorscope/`](detectorscope) | The upstream DetectorScope library, see [DETECTORSCOPE.md](DETECTORSCOPE.md). |

## Run it yourself

**The site** needs Node 22:

```bash
cd web/app
npm ci
npm run dev                # http://localhost:5173/detectorscope/?fixture
```

`VITE_SPACE=<user>/<space> npm run dev` points it at your own Space.

**The model host** needs a free Hugging Face account. The Space downloads the
model itself, so nothing large runs on your machine:

```bash
pip install huggingface_hub
hf auth login              # a token with write access
python space/deploy.py     # creates <you>/loupe-api
```

Then set the repository variable `LOUPE_SPACE` to `<you>/loupe-api` and rerun
the Pages workflow. Running the Space locally (`python space/app.py`) needs
about 6 GB of free memory.

**Tests:** `python space/test_app.py` checks the API's scoring logic without
loading a model.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).
Questions about the detectors or the paper belong upstream at
[google-deepmind/detectorscope](https://github.com/google-deepmind/detectorscope).

## Credits

The detectors, the method and the library are the work of Liam Dugan, Callum
Stuart McDougall, Matthew Denton, Philip Pham, Christine Kaeser-Chen and Chris
Callison-Burch ([paper](https://aclanthology.org/2026.emnlp-main.762/)). If you
use them, cite the paper; GitHub's "Cite this repository" button gives you the
entry, and it's also in [CITATION.cff](CITATION.cff).

## License

[Apache 2.0](LICENSE). Loupe is a fork of DetectorScope, Copyright 2026 Google
LLC; what this fork adds and changes is listed in [NOTICE](NOTICE). Loupe is not
a Google product and is not affiliated with or endorsed by Google DeepMind or the
paper's authors.
