# Group 36 audit: Radar Wants of 2026-11-28

# Part S: Super Odyssey PC Recomp (group 36)

| Project | Game | Windows asset | Risk | Decision | Slug |
|---|---|---|---|---|---|
| Simon3Sarkis/super-odyssey-pc-recomp | Super Mario Odyssey (Switch) | Super.Odyssey.PC.Recomp-1.0.6-windows.zip (231.5 MB, hand-uploaded) | low-medium | add (replaces dead `smo`) | `smo` |

## Simon3Sarkis/super-odyssey-pc-recomp

- **Repo**: created 2026-11-12, 703 stars, 36 forks, 561 commits (542 by the owner, a few outside contributors). Owner account from 2023-10 (12 repos, 22 followers), not a throwaway. MIT licence (LAS Recomp, Power Moon Recomp and this project's contributors). README states openly that almost all code is written by Claude (some Codex); the owner directs, tests and releases. It is a continuation of Power Moon Recomp, the catalog's dead `smo` entry.
- **Releases**: v0.4.7 to v1.0.6 in ten days (v1.0.6 published 2026-11-28, after the v1.0.5 the radar saw). Windows zips and AppImages are uploaded by hand by the owner; only the v1.0.6 macOS dmg comes from GitHub Actions (`macos-build.yml`; a `build.yml` exists too). Unsigned exe.
- **Zip contents** (v1.0.6, SHA-256 3f413cd0...ed8ce7d2 matches GitHub's digest; 278 entries, one top folder `Super Odyssey PC Recomp/` that Recompendium unwraps): `SuperOdysseyRecomp.exe` (unsigned; Defender: no threats), `Super Odyssey Configuration.exe` (a tiny `--configure` wrapper), SDL3, FFmpeg (LGPL), shaderc, AMD FidelityFX / NVIDIA DLSS + Streamline + Reflex / Intel XeSS DLLs, the code generator (`odysseygen\`: embedded Python 3.12 + capstone/unicorn/lz4, gen.py/lifter.py), `zig\zig.exe`, `gamelib-src\` headers and a function-address list, `fsr2\` shaders, `pipeline-seed.bin.zst` (70 KB), `recomplauncher.json`. No game code or assets, so `archive` stays default (true).
- **Strings in the exe**: the GitHub releases API (update check), and a Google Drive download link plus jumpmanclubbrasil.com.br for the optional PT-BR fan translation (only after the player confirms in the menu).
- **Setup**: the game ships a RecompLauncher manifest (`recomplauncher.json`) with a headless setup step `SuperOdysseyRecomp.exe --prepare --game=<folder>` that copies exefs + romfs into `extracted\`, builds `extracted\romfs.bin` and recompiles the game code, then exits; start is `SuperOdysseyRecomp.exe --play` with `ODYSSEY_NO_UPDATE_CHECK=1`. The entry uses exactly that (`roms[].provide.setup`, unless `extracted\romfs.bin`). If the code build ever didn't finish, the game's own setup page finishes it on start. Without `RECOMPLAUNCHER_DATA` set, the data root is the exe folder (runtime/paths.c), unless the player picks another "Install the game to" folder in the game's own installer (kept in `data-folder.txt` beside the exe; preserved).
- **Network**: `runtime/updater.c` calls `https://api.github.com/repos/<repo>/releases/latest` (WinHTTP, the only WinHttpOpen in the code) at start when `check_updates` is on and `ODYSSEY_NO_UPDATE_CHECK` is unset; it can download and install the release zip (hash-checked). Discord activity (local IPC) off by default. The PT-BR fan translation is downloaded only after a confirmation. No telemetry or crash upload found. Online features of the game don't work.
- **Dump**: title 0100000000010000, version 1.0.0 (no update) or 1.4.1 with the update applied (full romfs), decrypted exefs + romfs folders. One worldwide release. Not NSP/XCI in the documented path (the code can peek at packages, but the folder is the supported input).
- **Owner's dump**: `the ROM folder Mario Odyssey\Super Mario Odyssey 1.0.0\` holds `exefs\` (main, main.npdm, rtld, sdk, subsdk0; `main` is NSO0 with build ID 3ca12dfaaf9c82da..., the 1.0.0 build) and `romfs\` (4,636 files, 5.51 GB, full). **It fits** (1.0.0 base), and Recompendium's folder scan (exefs + romfs = switch-dump, ext `dir`) matches it with names "super mario odyssey".
- **Saves / settings**: beside the exe: `save\`, `settings.ini`, `cache\`, `mods\`, `SuperOdysseyRecomp.log`, `extracted\`.
- **Lure signs**: none. Real source, active issues, an established account, release notes per version.
- **Verdict**: low-medium (AI-written, hand-uploaded unsigned binaries, very fast release cadence, but open source with a long-standing owner account and open about how it is made). **Decision: add**, replacing the dead `smo` (drop its `discontinued`).

### Entry notes
- `args: ["--play"]` and `env.ODYSSEY_NO_UPDATE_CHECK=1` are what the project's own `recomplauncher.json` uses (skip the start screen; Recompendium handles updates). F1 still opens all settings in game.
- `roms[].provide.setup` = `SuperOdysseyRecomp.exe --prepare --game %ROM%`, unless `extracted\romfs.bin`. `%ROM%` is the matched folder (the one holding exefs + romfs). The setup step has no window: it prints progress lines and exits.
- Validated with `S\validate.ts` (CatalogGame OK, and the whole catalog parses with the old `smo` replaced).
