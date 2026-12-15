# Catalog re-checks

Every night, catalog games with a new release are re-checked: the release notes, commits, changed files and the README since the release their notes were last checked against are read (nothing is downloaded or run), and the notes are rewritten where they no longer match. Changes that matter for trust (network use, updaters, licence, shipped game code, a changed release file) are not merged automatically: the owner reviews them first.

## 2026-12-15

| Game | Release | Result | What changed |
|---|---|---|---|
| `mhgu` | 0.22.4 | notes updated | 0.20.0 to 0.22.4 added a Friends page with hub invites and online/offline status, an optional Autokick Cheaters host setting, a VSync Smooth mode, FSR/SGSR2 and Android custom-driver options, and many high-frame-rate and mod fixes. The README now lists an SSE4.2 CPU as the minimum instead of AVX2; the asset name, dump version, folder layout, save location and updater behaviour are unchanged. |

