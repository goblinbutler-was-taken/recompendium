# Group 35 audit: Radar picks of 2026-11-28 (batch 7)

# Part P: Jet Set Radio Future (Xbox), two static recomps compared

| Project | Slug | Verdict | Decision | Archive | Notes |
|---|---|---|---|---|---|
| Miggas/JSRF-Recomp (91 stars) | `jsrf` (main) | low-medium | add | yes (launcher only, no game code) | Built locally from your files (10-20 min, ~400 MB tools); any retail release; played start to finish |
| JuMatt/JetSetRadioFuture-Unleashed (322 stars) | `jsrf-unleashed` (alternativeTo `jsrf`) | low | add as alternative | **no** (ships recompiled game code) | Prebuilt, takes the .iso directly; US standalone disc only; Windows tested only under Wine; early |

Not in the catalog before (only `jfg` matched "jet").

## Which is better: Miggas/JSRF-Recomp

- Further along: the author played it start to finish on Windows and Steam Deck. Unleashed says it is "not yet played from start to finish", later areas are "little tested", and its Windows build is "tested under Wine" only.
- Every retail release: US, PAL, JP and the Sega GT 2002 combo discs. Unleashed takes only the US standalone disc.
- More extras: Vulkan, up to 8x, FXAA/SMAA/MSAA/aniso, pop-in fix, mission select with timers, 4 players, saves from any source, fixes for the game's own bugs. It took some ideas and code from Unleashed (camera, shader prebuild) with credit and a NOTICE.
- Its release has no game code, so it can be archived. CI-built.
- Downside: a local build. Its launcher downloads a toolchain and the source, and it can't read an .iso (you need an extracted folder or a one-off xiso command). Unleashed is the one-click option, so both are worth keeping. They are genuinely different: prebuilt vs built locally, US .iso vs any release.

## Miggas/JSRF-Recomp (`jsrf`)

- **Repo:** Miggas/JSRF-Recomp (the API redirects miggas/jsrf-recomp to it). Account from 2019, 1 repo, created 2026-10-13, last push 2026-11-27, very active. MIT (own files and xboxrecomp; the xemu audio parts are LGPL-2.1). GitHub reports the licence as NOASSERTION because the LICENSE file has extra scope text.
- **AI:** declared. "Most of the code was written by Claude", and all 100 recent commits are co-authored by Claude. Directed and playtested by the author.
- **Release:** `launcher-v3k` `jsrf_launcher-windows.zip` (1.18 MB), uploaded by github-actions[bot] (`.github/workflows/release.yml` on the `launcher` branch builds it on windows-latest). launcher-v3e was uploaded by hand. SHA-256 35b129e4... matches the digest. It holds only `jsrf_launcher.exe` (2.8 MB, Nuklear on SDL2, built with Zig). Defender: no threats. No game code or assets.
- **Setup:** copy the extracted game folder into the install folder as `jsrf`, then Play, Build. The launcher downloads CPython (astral-sh python-build-standalone), pip-installs pinned `capstone==5.0.7 ziglang==0.13.0 cmake==3.31.6 ninja==1.11.1.4` into `tools\`, downloads the project as a branch zip (`archive/refs/heads/main.zip`), checks the generated code against `analysis/gen_hashes.txt`, and compiles `jsrf\jsrf_recomp.exe`. The proposed entry runs `jsrf_launcher.exe` as `setup` until `jsrf\jsrf_recomp.exe` exists, then launches the game directly (README: "You can also start jsrf_recomp ... directly"), with workingDir `jsrf`.
- **ISO:** the launcher has none of its own (no .iso handling in main.c/jobs.c). The README gives `tools\python\python.exe -m tools.xiso unpack <iso> -o ..\..\jsrf`, run from `source\xboxrecomp` after Update, Download.
- **Network:** the launcher only. On every start (JOB_CHECK) it calls the GitHub API for the newest project commit on the selected branch and for launcher releases. It only shows the result, and there is no off switch. Build and Update download over HTTPS, with pinned versions but no hash check of their own on Python or the branch zip. Self-update (JOB_SELF) replaces jsrf_launcher.exe when you ask it to. The built game has no networking.
- **Dump:** any retail JSRF: US/EU/JP `default.xbe`, combo discs `SegaJSRF.xbe`. Header-patched dumps are fine (it checks the code). US preferred.
- **Saves/settings:** `jsrf\UDATA` (saves), `jsrf\TDATA` (game settings), `jsrf\jsrf.ini`, `launcher.ini`, `launcher_log.txt`; log `jsrf\stderr.txt` when logging is on. The preserve list covers jsrf, source, tools, build and the launcher ini/log.
- **Updates:** a Recompendium update replaces only the launcher exe. Getting the newest game means Update and Build in the launcher (afterUpdate says so).
- **Lure signs:** none. Open source, CI builds, no paid or locked downloads.

## JuMatt/JetSetRadioFuture-Unleashed (`jsrf-unleashed`)

- **Repo:** account from 2023, 2 repos, 7 followers. Repo created 2026-09-12, last push 2026-11-13 (v0.6.10). MIT, plus LGPL-2.1 for the xemu MCPX parts. 604 files. Builds for macOS (main target), Linux, Windows, iOS (AltStore) and Android. AI use is not declared, and no Claude co-author lines were found in the last 100 commits.
- **Release:** v0.6.10 `JSRF-Unleashed-windows-x86_64.zip` (16.7 MB), all assets uploaded by hand. SHA-256 f316e32b... matches the digest. Contents: `JSRF Unleashed.exe` (Win32 launcher, 194 KB), `engine\jsrf_recomp.exe` (46 MB, holds the recompiled game code, per the README's Legality section), SDL2, libepoxy, winpthread, licences, README.txt. Defender found no threats in either exe. Ships game code, so `archive: false`.
- **Network:** none. Neither exe has any URLs (only manifest schema URLs) or network DLL imports. No update check (updates come only through the iOS AltStore source).
- **Dump:** standalone USA NTSC-U disc only (title ID 5345000A). EU, JP and the Sega GT 2002 combo disc are refused by `xbe_check`. Takes a folder with default.xbe or an .iso/.xiso as argv[1] (remembered), so the entry passes `%ROM%`. An image is unpacked once into `%LocalAppData%\JSRF Unleashed\<image name>` (or beside the exe if portable).
- **First run:** a MessageBox asks whether to run portable. Answer No, or the ~3 GB unpacked game with its saves lands in the install folder. `portable.txt` is preserved in case the owner chooses Yes.
- **Saves/settings:** saves in UDATA inside the unpacked game folder. Settings file, shader cache and `last-run.log` in `%LocalAppData%\JSRF Unleashed`. Saves from other sources need `tools/jsrf_save_resign.py`.
- **Status:** early. The start of the story is the most tested, the Windows build is Wine-tested only, and there is an occasional "disc error" screen.
- **Lure signs:** none. The repo holds no game code, the downloads are free, and the account is real but small.

Entries in `P-entries.json`, validated against `CatalogGame` and against the full `Catalog` with them appended (the alternativeTo check passes).

---

| Project | Release | Verdict | Decision | Slug |
|---|---|---|---|---|
| Matteo842/CrashBandicoot-Launcher | 2.8 (2026-11-27) | low-medium (obfuscated self-check, AI-written) | add | `crash1` |

## crash1: Matteo842/CrashBandicoot-Launcher 2.8 (new entry)

**Verdict: low-medium. Add as `crash1`.** Crash 1 is not in the catalog yet (only `ctr`). Despite the repo name, this is not a launcher wrapped around an emulator. It is a real static recompilation: [RecompOne](https://github.com/BlackLabelHQ/RecompOne) (BlackLabelHQ, MIT, 640 stars) turns the disc's MIPS code into C#, and Roslyn compiles it in-process into `game\` on the user's PC. An HLE PS1 runtime runs that code with a modern Vulkan/OpenGL renderer. wurlyfox's c1 decompilation and ManDude's goocdump (GOOL scripts) are used as reference for the hooks (widescreen, high FPS, warps). They are not linked in.

- **Who:** Matteo842, an account from 2018 with 15 repos and the bio "Vibe Coder (cry about it)", so heavily AI-assisted. Repo created 2026-07-23, MIT, 360 stars, 21 forks, about 501 commits, pushed daily. Releases come every few days (2.7 to 2.8 within 2026-11-24 to 11-27).
- **Releases:** every asset is uploaded by `github-actions[bot]`. `CrashBandicoot-2.8-Windows-x64.zip`: 62,271,151 bytes, SHA-256 `3752bac0…eb65d`, equal to GitHub's digest. It contains `CrashBandicoot.exe` (68 MB, .NET 10 self-contained single file, SHA-256 `c176a534…d9b39`, equal to the hash in the release notes) and `recomplauncher.json`, with no top-level folder. Defender: no threats. Before 2.7 the assets were bare exes; from 2.7 on they are versioned zips, so the asset regex only matches zips.
- **No game code or data** in the release. The README and the publish script forbid `.bin/.cue/.chd`, `main.cs`, `game.recomp.dll` and `game/` in uploads. `archive` stays at the default.
- **Network (one obfuscated finding, benign):** `RecompOne.Runtime/Host/Window/TextShaper.cs` holds 12 XOR/xorshift-encoded strings. I decoded them with a script that only reads the source; nothing was run. They are an anti-repackaging check. Once per process, the **launcher window** hashes its own exe and sends one GET to `api.github.com/repos/Matteo842/CrashBandicoot-Launcher/releases/tags/<version>` (User-Agent `CrashBandicoot-Recompiled`). It compares the hash with each `sha256:` in the response and shows an "UNOFFICIAL COPY … could contain malware" dialog with Open GitHub / Continue anyway on a mismatch. The check is skipped for exes under 8 MB. The Android build checks its signing certificate instead. No other HttpClient, socket or URL in the C# source; no updater or telemetry. No env/ini switch disables the check. But `Warm()` is called only from the launcher UIs (`NativeLauncherUi.cs:223`, Linux `LauncherWindow.cs:117`), not from `--run`. So the entry, which launches `CrashBandicoot.exe --run "<disc>"`, makes no network call. The obfuscation was clearly meant to stop repackagers from stripping the check, but hidden-string code is the reason this is low-medium and not low.
- **Dump:** Crash Bandicoot (USA), SCUS-94900 (boot `SCUS_949.00`, checked in `DiscValidator.cs`), as a single-track MODE2/2352 `.cue` + `.bin` or a standalone `.chd`. Other regions, multi-track images and parent CHDs are refused. **The disc must stay in place**: levels and audio stream from it on every launch.
- **First run:** `--run` calls `RecompPipeline.EnsureReady` and builds `game\` from the disc (about a minute; marker `game\ready-p10`). After an update it rebuilds only if `PipelineVersion` changed. `game\` is in `preserve` so normal updates skip the rebuild.
- **Data:** portable, everything beside the exe (`AppPaths.Root` = exe folder): `settings.json`, memory cards in `save\`, `game\`, `mods\`, `logs\`. The .NET single-file bundle extracts its native libraries to `%TEMP%\.net`.
- **Requirements:** Windows 10/11 x64 (an arm64 zip exists too), the VC++ 2015–2022 x64 redistributable, and a Vulkan 1.0 (default) or OpenGL 4.3/3.3 GPU.
- **Mods:** `mods\` takes C# mods, texture packs and overlays. They run as native code with no sandbox.
- **Lure signs:** none. The code is fully open, CI builds match the published hashes, there's no paid or locked content, and the only link is Ko-fi. The README carries a RecompLauncher.com badge and the zip ships a `recomplauncher.json` manifest (`--prepare`/`--run` contract).

**Better Crash 1 port on GitHub?** No better alternative to add instead:
- `wurlyfox/c1` (281 stars) is the actual C decompilation and native port, v1.2.0 with a `windows-x86.zip`. It is 32-bit only and needs the disc's `S0–S3` `.NSD/.NSF` files copied into `streams\` and renamed to lowercase. It has none of the extras (no widescreen or high-FPS work in its README) and has "small remaining issues". It is worth a separate audit later as a purist decomp entry, with a distinct slug.
- `khasinski/crash-bandicoot-pc` (decomp + PsyZ) has 2 stars and no releases.

**Couldn't verify:** that the CI exe is exactly the tagged source (no rebuild); gameplay or the widescreen edge glitches the README admits to; whether Recompendium's ROM match hands over the `.cue` rather than the `.bin` (same `ext` pattern as `spyro1`).

---

| Project | Verdict | Decision | Slug |
|---|---|---|---|
| krystalgamer/Yu-Gi-Oh-Forbidden-Memories-Recompiled v0.3.1-preview.2 (YFM Re-Decomp) | low-medium | add | `yugiohfm` |
| unchiga/yugiohforbiddenmemoriesrecomp v0.6.2 | low | skip (frozen; superseded by the above, same author) | - |

## yugiohfm: krystalgamer/Yu-Gi-Oh-Forbidden-Memories-Recompiled (new entry)

**Verdict: low-medium (prerelease, AI-heavy, unsigned). Add as `yugiohfm`.** Not in the catalog yet (no Yu-Gi-Oh entry among the 11 PS1 games).

- **Which one:** the unchiga repo is not a rival. Its README opens with "This project has moved": it was a PSXRecomp static recompilation (MIPS translated to C), frozen at v0.6.2 (2026-09-20, last push 09-26), and development continues in this repo, a native port built from the game's decompilation. This repo was created by Unchiga and later transferred to krystalgamer (same repo id; `Unchiga/...` URLs redirect). So no `alternativeTo`: the old one is a dead predecessor with fewer features.
- **Who:** krystalgamer (account 2013, 90 repos, author of the upstream `memories-decomp` decompilation) and Unchiga (2017). 337 stars, created 2026-09-21, pushed 2026-11-28. Contributors: krystalgamer 4,330 commits, Copilot 1,970, Unchiga 1,833, others. README: decompiled "by hand and AI", 1,134/1,134 game C functions byte-matching, plus 61 hand-written asm functions. Licence: MIT for the PC port (src/pc, tools/pc, mods, ...), not covering the upstream decomp or Konami's game.
- **Releases:** v0.2.0, v0.3.0 stable; v0.3.1-preview.1/.2 prereleases (newest 2026-11-06). All platform zips, APK and FM Editor uploaded by `github-actions[bot]`; only the HD pack zip is uploaded by hand (Unchiga). Entry sets `prerelease: true` (the previews are a month newer than v0.3.0).
- **Package:** `yfm-redecomp-v0.3.1-preview.2-windows.zip`, 10,903,974 bytes, SHA-256 `0350e456...a632e`, equal to GitHub's digest. 862 entries under one top folder: `memories-pc.exe` (4.2 MB, unsigned, Defender: no threats), `.pdb`, `SDL3.dll`, `languages\*.txt` (the five PAL releases' text, the only game data), `mods\` (3D Monsters, Hand Camera, AI Hard Mode, Yamyi Mods as `.o` code mods), `sdk\`, `symbols\`, `game\README.txt`. The exe is the decompiled game compiled natively, so `archive: false`.
- **Network:** the only URLs in the exe are the GitHub release list/pages (`api.github.com/repos/Unchiga/...`, redirected). Start-up check is notify-only and never downloads (notes/updates.md); off via `MEMORIES_CHECK_FOR_UPDATES=0` (entry sets it; `MEMORIES_NO_UPDATE_CHECK=1` also works). WinHTTP, no TLS library. No telemetry, netplay or Discord strings. A debug control socket (`MEMORIES_CONTROL`) binds 127.0.0.1 only and is opt-in.
- **Dump:** Yu-Gi-Oh! Forbidden Memories (USA), SLUS-01411, raw MODE2/2352 `.bin` (select the .bin, not the .cue; no ISO/CHD; no other region). Validation = finding `SLUS_014.11` in the ISO 9660 tree, no hash. Handed over with `MEMORIES_DISC=%ROM%` (game_files.h: it overrides the remembered pick and the `game\` folder scan). No BIOS.
- **Files:** user dir `Documents\My Games\YFM Re-Decomp` (paths.c: `MEMORIES_USER_DIR`, else `portable.txt` beside the exe -> `user\`, else Known Folder Documents): `settings.txt`, `controls.txt`, `disc-path.txt`, `saves\memcard1.mcd`, save states, own mods, `reports\` + `last-session.log`. Emulator memory cards can be imported. Preserve `game`, `user`, `portable.txt`.
- **Extras the launcher doesn't handle:** the optional HD pack (`yfm-redecomp-hd-mod-<v>.zip`, 113 MB, hand-uploaded, redrawn art) is extracted into the game folder by hand; FM Editor is a separate download.

**Couldn't verify:** that the CI exe matches the tagged source (no rebuild); gameplay; the HD pack's art provenance (not downloaded). The unchiga v0.6.2 zip was not inspected, since it is superseded.

Audited 2026-11-28: low-medium. docs/audits/group-35.md.
