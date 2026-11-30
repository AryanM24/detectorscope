# Contributing to Loupe

Thanks for helping. Loupe is a small project, so the process is light.

## What goes where

- **The site or the Space** (`web/`, `space/`): open an issue or a pull request here.
- **The detectors, the method or the library** (`detectorscope/`, `scripts/`, `demo/`):
  those belong upstream at [google-deepmind/detectorscope](https://github.com/google-deepmind/detectorscope).
  This fork keeps them as close to upstream as it can.

## Setting up

```bash
cd web/app && npm ci && npm run dev
```

Open `http://localhost:5173/detectorscope/?fixture` to work against a saved
result without a model. To work on `space/`, see "Run it yourself" in the
README; `python space/test_app.py` runs without a model.

## Before you open a pull request

- `cd web/app && npm run build` passes (it type-checks too).
- `python space/test_app.py` prints `ok`.
- UI changes follow [web/DESIGN.md](web/DESIGN.md): the ink palette, the
  vermilion and teal only for meaning, sentence case, no new fonts. Add a
  screenshot to the pull request, in light and dark mode if it changes colours.
- Keep pull requests to one change. Say what you checked by hand.

## Licence

By contributing you agree that your contribution is licensed under the
[Apache License 2.0](LICENSE), the licence of this repository.

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
