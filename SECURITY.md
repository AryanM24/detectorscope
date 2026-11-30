# Security

Please report vulnerabilities privately through
[GitHub's security advisories](https://github.com/AryanM24/detectorscope/security/advisories/new),
not in a public issue. You should hear back within a week.

What's in scope:

- **The site** (`web/app`). It is static and keeps history in `localStorage`.
  Text you analyze is sent to the Hugging Face Space and nowhere else.
- **The Space** (`space/app.py`). It accepts only the listed model repos and
  their own branches, and caps input at 60,000 characters.

Problems in the DetectorScope library or the models belong upstream at
[google-deepmind/detectorscope](https://github.com/google-deepmind/detectorscope).
