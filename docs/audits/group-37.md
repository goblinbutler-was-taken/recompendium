# Group 37 audit: Radar Wants of 2026-11-29

# Group 37, part X

| Project | Verdict | Decision | Slug |
|---|---|---|---|
| j0braun/overbright v0.7.1 (Need for Speed: Underground 2, PC) | low-medium | add | `nfsu2` |

## nfsu2: j0braun/overbright v0.7.1 (new entry)

**Verdict: low-medium. Add as `nfsu2`.** It isn't in the catalog yet. The code itself looks clean. The risk comes from how young the project is: the repository is 13 days old, the author builds and uploads every release himself, and the Windows build has never been tested on a real Windows PC.

- **Who:** j0braun, an account from 2019 with 4 public repositories and 3 followers. The repository was created 2026-11-16 and has 89 stars, 1 fork, 249 commits (248 by the author, 1 from another contributor) and a GPL-3.0 licence. The README says it was "written ... largely together with Claude". Commits must be signed off (DCO workflow). It has a Discord server and an AUR package kept by someone else.
- **Releases:** 17 tags in 11 days (v0.1.0 on 2026-11-16 to v0.7.1 on 2026-11-27). Every asset was uploaded by hand by `j0braun`, not by GitHub Actions; the only workflow is the DCO check. Each release has a `SHA256SUMS` file. The 0.7.1 Windows zip has about 560 downloads.
- **Package:** `overbright-0.7.1-windows-x86_64.zip`, 35,894,218 bytes, SHA-256 `ff91c5e5…4900dca2f`, equal to GitHub's digest. It has one top-level folder holding:
  - `overbright.exe` (the launcher, 8.5 MB) and `game.exe` (25 MB);
  - `overbright-editor.exe`, `overbright-studio.exe` and `overbright-studio-cli.exe` (previews);
  - the licence, readme and third-party notice files.
  
  It has no DLLs and no game data. Defender scanned `overbright.exe` and `game.exe` one at a time and found no threats. README.txt names the build commit `2d42e941`.
- **Game code or assets:** none are bundled. It is a reimplementation in Rust, ported from the original's code. It also builds in number tables (tuning constants) taken from SPEED2.EXE, documented in `docs/original/exe-tables.md`. That puts it in the same class as the decomp ports that are already archived (THPSource2), so `archive` stays at its default.
- **Network:** none.
  - The Cargo manifests have no HTTP, TLS or socket crate.
  - The source has no `std::net`, no update check and no telemetry.
  - The DLL names in the exes include no `ws2_32`, `winhttp` or `wininet`; the only URLs are licence and credit links.
  - The launcher opens a folder in `explorer` and, on Linux, `xdg-open`/Steam for links. No `env` setting is needed.
- **Saves and settings:** everything goes under `%LOCALAPPDATA%\Overbright`:
  - `options.txt`, `game-root.txt`, `logs\`, `crashes\`, `cache\` and screenshots;
  - profiles in `NFS Underground 2\`.
  
  Two things switch it to a single folder: `NFSU2_DATA_DIR`, or a `portable.txt` file or `portable` folder beside the exe (everything then goes to `data\` beside the exe). Those three paths are in `preserve`. It never writes into the game folder or the original game's save folder. It can import copies of the original game's saves.

### How it finds the game, and how Recompendium should hand it over

The game data comes from the PC game files, not a console dump. In the catalog:

- Store-bought PC games (`kotor`, `morrowind`, `darkforces`, `jediacademy`) use `store` plus `%GameInstall%`. That only works for Steam and GOG, and NFSU2 is sold on neither.
- The closest existing entry is `thps2`, another PC game that no store sells. It has `roms: []`: the port's own launcher asks for the game folder and remembers it.
- A `roms[]` entry with `ext: ["dir"]` is **not** an option today. In `src/server/roms.ts`, `identifyDir` only marks Switch, PS3/PS4, Wii U and Xbox 360 dump folders as `*-dump`. An NFSU2 install folder would never match.

Overbright finds the game by itself (`crates/ob-assets/src/qol/setup.rs`, `src/launcher/model.rs`). It checks these places in order:

1. `NFSU2_ROOT`;
2. the folder it remembered in `game-root.txt`;
3. the current folder;
4. the registry's `Install Dir` under `Software\EA Games\Need for Speed Underground 2` (HKLM 32-bit view, then the 64-bit view, then HKCU);
5. `%ProgramFiles(x86)%` and then `%ProgramFiles%`, under `EA GAMES\Need for Speed Underground 2`;
6. its own folder, then the folder above it.

A folder counts as the game when it has `GLOBAL\GlobalB.lzc`, `FRONTEND\FrontB.lzc` and `TRACKS\`. If nothing matches, it asks for the folder and saves it to `game-root.txt`.

**Proposal:** set `roms: []` like `thps2` and let Overbright find the game or ask once. To pin a folder, set `env.NFSU2_ROOT` on the entry (in `my-games.json`). That needs no change to the app. If the owner later wants Recompendium to find the install in `romDirs`, it needs a small app change:

- teach `identifyDir` a `pc-dump` (for example `GLOBAL\GlobalB.lzc` + `FRONTEND\` + `TRACKS\`);
- then add `roms: [{ ext: ["dir"], names: ["need for speed underground 2", "nfsu2"], provide: { env: { NFSU2_ROOT: "%ROM%" } } }]`.

The owner has no NFSU2 install on this PC (no registry key, nothing under Program Files (x86), nothing in `the ROM folder`).

### What "patched to 1.2" means and how to check it

It means the disc install (any region) with EA's official 1.2 update applied. Overbright never runs or reads SPEED2.EXE, so the copy-protected disc exe is fine, and so is a folder with no exe at all. The version is judged from the data files:

- **Quick check, sizes and XXH3:** nine key files (`setup.rs` `KEY_FILES`). `GLOBAL\GlobalB.lzc` is 5,145,778 bytes, `GLOBAL\GLOBALB.BUN` 8,008,064, `FRONTEND\FrontB.lzc` 1,750,771, `LANGUAGES\English.bin` 270,456 and so on.
- **Full check, SHA-256:** `crates/ob-core/src/fingerprint.rs` `EDITIONS` ("Need for Speed Underground 2 for PC, version 1.2"). `GlobalB.lzc` SHA-256 is `ad015fdb24e3bfce3aff8bcdfbbef3cb981b524115884a8eed4bf3ce4a2d6e90`.
- **The exe, reported only and never required:** the 1.2 `SPEED2.EXE` it was traced on is 4,788,224 bytes, SHA-256 `8f6a9ae2c4cfa01181d2fd755d99c6f4b7103f60273908ea1de1e719dfe2a297`. The European copy-protected 1.2 retail exe (SafeDisc) is 5,987,978 bytes. Another known build is 4,800,512 bytes.
- **How to run it:** use the launcher's check screen, or `game.exe --check-game <folder>` (read only). It prints "Version: Need for Speed Underground 2 for PC, version 1.2 — recognised", or warns that files differ (another edition or modded). A file that differs is only a warning; a missing file is an error.

**Caveat:** only one edition was tested, the European English 1.2 data. A North American install is recognised by its CARS folder and gets the NA car lists, but has not been tested. I could not confirm which of the nine data files the 1.2 patch itself changes.

**Couldn't verify:**
- that the hand-built binaries match tagged commit `2d42e941` (nothing is built by CI);
- whether it runs on real Windows (issue #19 is still open: on some Windows 11 PCs the launcher closes a second after it opens);
- gameplay.

---

# Group 37, part Y

Static analysis only: nothing downloaded was run, loaded or installed. The Windows zip went into its own new folder under `audit31\Y\pe\`, matched GitHub's asset digest, was listed and extracted with System32 `tar.exe`; the exe was scanned with `MpCmdRun -ScanType 3 -DisableRemediation`. Source was read from a shallow clone of tag `0.16` (`audit31\Y\src\`).

| Project | Release | Verdict | Decision | Slug |
| --- | --- | --- | --- | --- |
| khasinski/parasite-eve-pc | 0.16 (beta) | low-medium | add | `parasiteeve` |

## parasiteeve: khasinski/parasite-eve-pc 0.16 (new entry)

**Verdict: low-medium. Add as `parasiteeve`.** Not in the catalog yet (no other Parasite Eve entry).

- **Who:** khasinski (Chris Hasinski on GitHub), account from 2011, 163 repos, 119 followers. Repo created 2026-10-09, 122 stars, 7 forks, about 10,900 commits in seven weeks (khasinski 10,398; sirebacon 333; FeverDreams420 124; a few others including a PS5 contributor). No AI co-author trailers in the last 40 commits, but that pace almost certainly means agent-assisted work. Discord community. **No licence:** `LICENSE.md` says no open-source licence has been chosen and the code stays under its authors' default copyright (GitHub shows NOASSERTION). Low-medium for that, the hand-built binaries and the experimental Windows build.
- **Releases:** 0.7 to 0.16 since 2026-10-28, all **uploaded by hand** by khasinski (not github-actions), each with a `SHA256SUMS`. CI (`pc.yml`) builds and tests Windows (MSYS2 UCRT64 mingw) source-only but doesn't publish. `source-commit.txt` in the zip is `2f493135`, the release branch head; the `0.16` tag is the merge commit `9661d280` with an identical tree (compare shows no file changes).
- **Asset:** `Parasite-Eve-0.16-windows-x86_64-experimental.zip`, 19,636,249 bytes, SHA-256 `c7c8a0ba56c3f2b4...cbb418dcd7a7`, equal to GitHub's digest. One top folder (unwrapped): `parasite-eve-pc.exe` (84 MB, unsigned, RelWithDebInfo, self-contained: only system DLLs and UCRT), README/CHANGELOG/LICENSE/THIRD_PARTY_NOTICES, `docs\`, `licenses\`, `mods\fonts\` (three bitmap fonts + OFL texts), `mods\README.md`, `lang\README.txt` and a `recomplauncher.json` (a manifest for a different public launcher; ignored). Defender: no threats. The asset regex also matches a future name without `-experimental`; Save Editor, Translator and Lighting Lab assets are excluded.
- **What it is:** the matching decompilation of the game compiled natively on the author's PsyZ fork (PS1 SDK reimplementation on SDL3, Direct3D 12 on Windows). Not an emulator; no BIOS. The exe contains the decompiled game code, so **`archive: false`**. Mods (PE Enhancements, Randomizer, quick save, cheats, etc.) are compiled in; there is no DLL/plugin loading (no LoadLibrary/SDL_LoadObject). Mods stay off until **F1 > Manage mods > All mods** is on and the game restarted; the Randomizer runs alone.
- **Discs (the extra questions):** formats accepted by `pe_disc_open`: `.cue` (with its `.bin` beside it), a bare raw MODE2/2352 `.bin`, a 2048-byte ISO9660 `.iso` and `.chd` (data first track). **No extraction:** the images are read directly each run (a separate Android-only importer copies discs into app storage; not used on PC). Identification is by the marker files `FMV1\PEDISC01.IDF` / `FMV2\PEDISC02.IDF` plus `PE.IMG` and the boot exe named in `SYSTEM.CNF`; no hash check. US (SLUS-00662 / SLUS-00668) and Japanese (SLPS-01230/01231) both work; mixing them is refused. Disc 2's ID is from Redump, not from the source (the source only names SLUS-00662).
- **Two-disc hand-over:** CLI is `--game <Disc 1>` (keeps a saved Disc 2), `--disc`, `--disc2 <Disc 2>`, `--portable`. Recompendium concatenates each matched ROM's `provide.args`, so the entry passes `--game %ROM%` (Disc 1) and `--disc2 %ROM%` (Disc 2). If Disc 2 isn't in the ROM folder only `--game` goes over and the game asks for Disc 2 when the story needs it. `names` are `parasite eve disc 1/2`; a Parasite Eve II dump named `... (Disc 1)` would also satisfy the name fallback (IDs differ: SLUS-01042/01055), so keep PE2 dumps clearly named if the ID read fails.
- **Data:** default `%APPDATA%\Parasite Eve\` (`parasite-eve.toml`, `memory-cards\`, quick saves `quicksave_*.pec`, `pe_mods.ini`, `mods\upscale\` HD pack). `--portable` (stripped from argv before parsing) or `portable.txt` moves all of it to `<exe>\userdata\`; `PE_CONFIG_HOME` overrides both. The entry passes `--portable`. Crash reports and `parasite-eve-log.txt` go to `logs\` beside the exe. Preserve: `userdata`, `logs`, `lang`. First launch opens the game's own setup wizard (settings pages) before the game.
- **Network:** no update check, no telemetry, no Discord. libcurl is used for two things only: (1) **Escape > Mods > Background pack**, user-initiated: GET `https://pe.polanka.ovh/api/mods/upscale/latest` then `upscale-v<ver>.zip` (TLS verified; any other server than this or 127.0.0.1 is refused), headers carry game version, platform, build and a random download ID; size + SHA-256 checked before install into `userdata\mods\upscale`. (2) A screenshot upload to a Discord-style webhook, only if you set `[screenshots] upload_url` or `PE_SCREENSHOT_UPLOAD_URL` (empty by default). No env var is needed in the entry.
- **Lure signs:** none. Real source, public downloads, no paid/locked content.

**Couldn't verify:** that the hand-built exe is exactly the tagged source (no CI build to compare); Disc 2's ID against the source; that Recompendium's PS1 ID reader finds SLUS-00668 in a Disc 2 `.cue`/`.chd`; gameplay. No Parasite Eve dump was found under `the ROM folder` or `a ROM folder` by file name.

---

# Group 37, part Z

| Project | Verdict | Decision | Slug |
|---|---|---|---|
| sidreshot/openMERC v0.2.5 (Soldier of Fortune engine) | low-medium | add | `soldieroffortune` |

## soldieroffortune: sidreshot/openMERC v0.2.5 (new entry)

**Verdict: low-medium. Add as `soldieroffortune` (store: GOG 1828104558).** Not in the catalog before. Real, CI-built, GPL source with no network surprises; "medium" parts are the project's age, its likely heavy AI-assisted authorship, and unfinished game logic.

- **Who:** sidreshot, an account from 2014-12 with 6 public repositories and 1 follower. Repository created 2026-10-25, 98 stars, 4 forks, GPL-2.0, pushed daily (last 2026-11-29). 431 commits in five weeks and about 1,560 files (engine, game and player modules, `docs/specs/`, `docs/impl/` journals), all in one uniform one-sentence commit style; one commit is from `root@ryzenst.workgroup`. No AI attribution anywhere, but the pace and volume strongly suggest heavy AI assistance.
- **Clean room:** `CLEANROOM.md` describes a two-team process (a private "dirty room" reverse team writes specs; the public code is written only from those specs, the GPL Quake II source and the game's data). The engine never reads `SoF.exe`; it loads only the user's `.pak` files. Some takedown risk exists for any reverse-engineered engine, but nothing of the game is in the repository or the package.
- **Releases:** v0.2.0 to v0.2.5 (2026-10-27 to 11-26). v0.2.5's assets were all uploaded by `github-actions[bot]` (`build.yml`, MSVC 2022 x86 + vcpkg, attaches to the tagged draft release); v0.2.0 to v0.2.2 and parts of v0.2.4 were uploaded by hand. `openMERC-0.2.5-win32.zip`: 6,553,130 bytes, SHA-256 `a980153d…6104d2`, equal to GitHub's digest; `openmerc\SOURCE.txt` names commit `57c1f42f` ("Raise the release to 0.2.5"). About 200 downloads.
- **Package:** no top-level folder. Root: `openMerc.exe`, `openMerc-ded.exe`, `omlight.exe` (lightmap baker), `ref_gl3.dll`, `ref_gles3.dll`, `OMsnd.dll`, SDL3, OpenAL Soft, fmt, the x86 VC++ runtime DLLs (msvcp140, vcruntime140, vcomp140), `openMERC-README.txt`. `openmerc\`: `gamex86.dll`, `player.dll` (openMERC's own game/player modules), `zz_openmerc.pak` (its own menus, strings, OFL fonts), `hd\README.txt`, licences. **No game code or data**, so the entry keeps the default `archive`.
- **Scans:** `openMerc.exe`, `openmerc\gamex86.dll` and `omlight.exe` scanned one at a time: no threats.
- **Network:** `openMerc.exe` imports Winsock and WinHTTP. No URL besides zlib's in any binary.
  - WinHTTP (`client/om_import.c`) is only used when an `om_image.url` file exists (a private-build feature to fetch the owner's own disc image); release builds have none and the sources name no address.
  - Every start opens a GameSpy query responder socket (`server/sv_gamespy.c`), so Windows Firewall may ask. Heartbeats to `sv_masters` (master.sofvault.org, master.333networks.com) go out only with `public 1` on a multiplayer server; the server browser asks `cl_masters` only when opened.
  - Yamagi's curl HTTP downloads (from game servers that offer them) are only used in multiplayer; no curl DLL ships, so it is inert.
  - No update check, no telemetry. Nothing to set in `env`.
- **Input:** Soldier of Fortune 1.07f data (`base\pak0.pak` and the other paks). **GOG:** "Soldier of Fortune: Platinum Edition", product id **1828104558** (catalog.gog.com and api.gog.com), installer version **"1.07F hotfix"** (internal update 2022-04-07), so it is already 1.07f; no patch needed. Not sold on Steam (no store app). Retail CDs need the 1.07f patch. The author tested the 1.07f CD; GOG is "expected to work, not yet tested by us".
- **GOG folder vs separate:** openMERC's README says unpack into the game folder, but it does not need to. `engine/src/common/filesystem.c` (`FS_ReadSwitches`, `FS_InitFilesystem`) and `docs/impl/INSTALL-LAYOUT.md` document `-cddir <dir>`: the game folder whose `base\` is mounted read-only; without it, it searches `<basedir>`, `<basedir>\..`, `<exe dir>`, `<exe dir>\..`. Its own files and user folder are always `<exe dir>\openmerc`, never the game's. So the entry runs openMERC from its own folder with `args: ["-cddir", "%GameInstall%"]` (the `jediacademy` / OpenJK pattern) and **never modifies the GOG install**. Bonus: this also avoids the README's warning about write-blocked installs under `C:\Program Files`.
- **Data:** config `openmerc\user\config.cfg`, saves `openmerc\user\save\*.sof`, screenshots, logs and rebaked lightmaps also under `openmerc\user\`; HD texture packs in `openmerc\hd\`. Both preserved. Original SoF saves are not compatible in either direction.
- **State:** work in progress (0.2.x). Engine, renderer, sound, menus usable; all 32 campaign maps load and run, but enemy AI, some scripted scenes and some weapon details are unfinished. Effects rewrite 21 of 41 done. Multiplayer is openMERC-only.

**Couldn't verify:** that the CI binaries are exactly commit `57c1f42f` (no rebuild); that the GOG install root holds `base\pak0.pak` (expected, from the GOG layout and the author's GOG note, but no GOG install here); that the launcher passes a `%GameInstall%` path with spaces intact (same mechanism as `jediacademy`); gameplay.

---

## Group 37 re-checks of held projects (2026-11-29)

Repos, newest releases, READMEs and commits read through the GitHub API; nothing downloaded. No blocker is gone, so no new entries in `H-entries.json`.

| Project | Newest release | Decision |
| --- | --- | --- |
| AiODillen/SkyPC (PMD Explorers of Sky, DS) | v0.5.5-alpha (2026-11-28) | **still held** |
| Zelkin1/fe-awakening-recomp (Fire Emblem Awakening, 3DS) | v1.0.17 (2026-11-12, unchanged) | **still held** |
| The128ReBits/obiwan-pc-port (Star Wars: Obi-Wan, Xbox) | v0.2.1 (2026-11-26, unchanged) | **still held** |
| Louka2b/BlueOrb (Pokémon Alpha Sapphire, 3DS) | rolling `latest` (2026-11-28 00:55, unchanged) | **still skipped (medium)** |

- **SkyPC: still held because it still accepts only the Europe dump.** Four releases since the hold (v0.5.2 to v0.5.5-alpha, 2026-11-28: launcher cloud-save folder, cutscene layouts, hotkeys); every release note says "Europe release, SHA-1 c838a5ad...", and the README still says only the European version is supported, USA and Japanese planned.
- **fe-awakening-recomp: still held because it is still Europe only and the self-updater is unchanged.** No release after v1.0.17; later commits (to 2026-11-13, `9c9543b`) are README/LEGAL wording only. The README still requires the European release (`000400000009F100`, rev 0).
- **obiwan-pc-port: still held because the installer is unchanged.** Only commit since the hold is `629000f` (2026-11-28), README: "development continues (very early pre-alpha)". So "paused" is gone, but the release is still the GUI-only `Instalar-Obi-Wan.exe` v0.2.1 that installs VS 2022 Build Tools system-wide with an admin prompt.
- **BlueOrb: still skipped because nothing that caused the skip changed.** Still no licence; last commit `af88e47` (2026-11-28) and the CI `latest` build are the ones group 31 saw; the silent self-updater and unpinned upstream code remain.
