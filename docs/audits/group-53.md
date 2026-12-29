# Group 53 audit: Radar Wants (nightly run, 2026-12-29)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Final Fantasy X (FFX Recomp) | **low-medium** | add (`ffx`) | Source-available PS2 recomp that compiles the game on your PC from a European (English SCES-50490) or Japanese International disc; the US disc doesn't work and no FFX port is in the catalog; only network is a read-only daily GitHub tag check; zip hand-uploaded (CI workflow exists, attestation not verified), one-month-old account, AI-assisted engine. |

---

## ffx: Squall1904/ffx-recomp v1.0.16 (Final Fantasy X, PS2)

**Verdict: low-medium. Add as `ffx`.** No Final Fantasy X port is in the catalog yet. The code looks clean and the package holds no game code. The risk comes from the project's age, the hand-uploaded release and the large bundled toolchain. The US disc does not work, but the European English disc does, so the rule for EU-only ports that run in English applies.

- **Who:** Squall1904 has an account from 2026-11-29 (one month old) with 1 public repository and 5 followers. The repository was created 2026-12-14. It has 235 stars, 12 forks and 30 commits on main (27 by Squall1904, 3 by Xarishark).
  - **Licence:** "Other": a custom source-available licence, not open source. Personal use is allowed, and so is sharing the official release archives unchanged, "including through RecompLauncher".
  - **AI:** it is built on the ps2-native-recomp engine, whose README says much of it was written with Claude Code. This repository's own data files cite `_claude/` helper scripts.
- **Releases:** 8 releases in 7 days, from v1.0.9 (2026-12-22) to v1.0.16 (2026-12-28). None is a prerelease. Every asset was uploaded by hand by `Squall1904`.
  - **CI:** `release.yml` builds the zip on GitHub Actions (windows-2025), attests it, and makes a draft release only when the tag has none yet. It pins its actions by commit and llvm-mingw, CMake and Ninja by SHA-256.
  - **This release:** v1.0.16 was published at 21:19:55. The tag's Actions run started 2 seconds later, so the attached zip is not that run's draft. A `workflow_dispatch` run on main finished earlier (20:57), so the zip may be that run's artifact, but this can't be shown. `gh attestation verify` returned nothing.
  - **Digest and signing:** `ffx-recomp-1.0.16-windows-x64.zip` is 105,191,852 bytes, SHA-256 `e4fe621f…ef00b05`, equal to GitHub's digest. Unsigned. 602 downloads.
- **Package:** one top folder, `FFX Recomp`, with 4,322 files:
  - `FFX Recomp.exe`: the project's own launcher (Win32/GDI+).
  - `bin\`: `eerecomp.exe` and `vurecomp.exe` (the translators, unsigned, clang 23.1.6), `SDL2.dll` (unsigned), and `dxcompiler.dll` and `dxil.dll` (both signed by Microsoft).
  - `compiler\`: the full llvm-mingw toolchain (clang 23.1.6, LLD, libLLVM-23, headers), unsigned like upstream llvm-mingw. The game is compiled with it on the player's PC.
  - `sdk\`: the runtime library and the address tables of the game's parts.
  - `assets\`: redrawn letters and button glyphs, OFL fonts, two small neural-network weight files for HD scenery and films, text rule files, and `recomplauncher.json` (a manifest for a different launcher, ignored).
  - **Defender:** `eerecomp.exe`, `vurecomp.exe` and `ld.lld.exe` were scanned one at a time and had no threats.
- **Game code or assets:** none found. The game's code is read from the player's disc and compiled locally into `recompdata\build`.
  - The letters, numbers and map names are redrawn with Barlow, M PLUS, Inter and STIX fonts (OFL, per `letters.LICENSE.txt`). The button PNGs are generic glyphs.
  - The help-page controller picture is found on the player's own disc (`*.find.txt` holds only offsets). The 1.0.10 notes say no picture taken from the game ships.
  - `archive` stays at its default.
- **Network:**
  - **Update check:** `FFX Recomp.exe` links WinHTTP for one thing. Once a day when its window opens (or on a click), it GETs `api.github.com/repos/Squall1904/ffx-recomp/releases/latest` and reads only `tag_name`. It downloads nothing and installs nothing; a newer version only opens the releases page in the browser.
    - It can be turned off with `update_check = off` in `recompdata\launcher.ini` (the Advanced tab). There is no env var or flag for it, so the entry sets nothing.
  - **The game:** it links `ws2_32` through wgpu-native. Its achievements code only talks to a launcher session named in `RL_SESSION` (RecompLauncher's local session). The RetroAchievements client is compiled in, but `system.cpp` never enables it.
  - **Nothing else:** no telemetry, no registry writes, no admin, no services. The launcher starts only its own bundled tools (eerecomp, vurecomp, clang) and the built `ps2run.exe`.
- **Saves and settings:** everything is in `recompdata\` beside the exe (`--data` or `RECOMPLAUNCHER_DATA` can move it):
  - `savefiles\`: the memory card `ffx.ps2`, backups in `ffx.backups`, `states\`, `keys.ini` (settings), `achievements.txt` and `logs\`;
  - `launcher.ini`, plus `build\` (the compiled game, `build.log`) and `cache\` (compiled effects, HD scenery and films, copied Japanese voices).

  Mods go in `mods\`. The first Play after the setup opens FFX Recomp's own window; its Play compiles the spells and effects (about 2 minutes, or "Skip and play" does it in the background).
- **Dump needed:** a PS2 .iso of Final Fantasy X, Europe (PAL), all with the International content.
  - **English (preferred):** SCES-50490, 4,598,169,600 bytes, CRC32 `6d78a9ff`.
  - **Other European languages:** French SCES-50491, German SCES-50492, Italian SCES-50493, Spanish SCES-50494.
  - **Japan:** Final Fantasy X International SLPS-25088, which has English voices and English or Japanese text.
  - **US:** the US disc (SLUS-20312) does **not** work with this build (README).
  - **Optional:** the 2001 Japanese disc SLPS-25050 adds Japanese voices, from the Discs tab.
  - The European game runs at 50 Hz by default; a 60 Hz option runs it 20% faster. The CPU needs AVX2, and the build needs about 3 GB.

**Couldn't verify:**
- That the uploaded zip is the CI build: it was hand-uploaded, and the attestation check gave no result.
- `FFX Recomp.exe` and the `sdk\` runtime: `files.txt` stops after 1,501 of 4,322 entries, so they have no hash, signature status, strings or Defender scan here. The launcher's network code was read from source only.
- That the bundled llvm-mingw binaries equal upstream's 20261117 release.
- That the RetroAchievements client stays disabled in every runtime path (only `system.cpp` was checked).
- Gameplay, and that Recompendium's PS2 ID reader finds SCES-50490 in the .iso.
