# Group 40 audit: Radar Wants (nightly run, 2026-12-06)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| A Link to the Past (Relic of the Past) | **low-medium** | held | CI-built MIT Electron launcher around the zelda3 decompilation (WASM), but the latest release's only Windows asset is an unsigned, unattested web-bootstrapper setup exe (a portable zip appears only on occasional full releases), and its asks-first Velopack updater lives in a private package; held until every release has a Windows zip. |
| Need for Speed: Carbon (SpeedBreaker: Carbon) | **low-medium** | held | Clean GPL XenonRecomp source with no network code on Windows, but hand-uploaded with no CI, and the Windows zip lives only in separate -windows-beta prereleases that the audit script skipped, so no package was downloaded or scanned; re-run on that zip (USA Collector's Edition disc, archive: false). |
| The Binding of Isaac (IsaacRecomp) | **low-medium** | add (`bindingofisaac`) | Static recomp of the Flash game that reads everything from your Steam Isaac.exe; no network, updater or telemetry, but the account and repository are two months old, Windows builds are hand-uploaded and unsigned, and the exe embeds the game's translated code (archive: false). |

---

## relic-of-the-past: drizztdourden08/relic-of-the-past v0.22.3 (A Link to the Past, SNES)

**Verdict: low-medium. Held.** The project looks honest and GitHub Actions builds every release. It can't be added yet because the latest release has no Windows build Recompendium can install. Its only Windows asset is a 612 KB setup exe that downloads the real app over the network. A portable `rotp-windows-directory.zip` exists only on occasional "full" releases (v0.21.1, v0.21.2, v0.22.1). It is missing from v0.22.2 and v0.22.3. The game is already in the catalog as `zelda3` (snesrev/zelda3). This would be an alternative to it: an Electron launcher that runs the same zelda3 decompilation compiled to WebAssembly.

- **Who:** drizztdourden08 is an account from 2018-02 with 17 public repositories and 4 followers. The repository was created 2026-05-10 and has 61 stars, 2 forks and an MIT licence (the vendored `core/zelda3/` keeps its own licence). It has 2,171 commits on `master`: 2,133 by the author and 38 by `github-actions[bot]`. There is no AI disclosure in the README. The docs mention local `CLAUDE.md` / `.claude/` tooling, and the repo has `.vscode/copilot-instructions.md`, so the work is AI-assisted. It has a website (relic-of-the-past.com) and a Discord server. The README calls it "Pre-release / Beta".
- **Releases:** releases come fast: v0.22.1, v0.22.2 and v0.22.3 all came out on 2026-12-05. v0.22.0 and v0.21.3 are prereleases. Every asset was uploaded by `github-actions[bot]`. Each release comes from a `workflow_dispatch` run of `release.yml` ("Release v0.22.3 (latest)", success). That workflow commits the version and tags it. The setup exe matches GitHub's digest. It is **not signed**, and it has **no attestation**: `gh attestation verify` returned 404. The workflow only attests the `.apworld` files and `archipelia.json`. Each release has about 35 assets: Velopack `RELEASES`/`.nupkg` feeds, Linux, macOS, Android, web and Archipelago files.
- **Package:** `rotp-windows-setup.exe` is 626,176 bytes, SHA-256 `9a8cec08…e4e40eb4`. It is a single x64 PE (original name `relic-of-the-past-setup.exe`) with no embedded archive. Its imports are WinHTTP, bcrypt, `CreateProcessW` and `ShellExecuteExW`. So it is a web bootstrapper: it downloads the Velopack payload from the release and runs it. Defender found no threats. The full app (about 186 MB `.nupkg`, or the directory zip on full releases) was not downloaded or inspected.
- **Game code or assets:** the app ships no ROM data. The README says the app extracts assets from your ROM on first import. Its core is the zelda3 C decompilation compiled to WASM and committed prebuilt. That is the same code the existing `zelda3` entry archives, so `archive` could stay at its default.
- **Network:**
  - The setup exe downloads the app from GitHub Releases.
  - The installed app has a Velopack self-updater from the private package `@drizztdourden08/brock-updater`, which isn't in this repository. Per the docs, it checks GitHub five seconds after every start and shows a title-bar notice. It downloads and applies an update only when you accept. The portable build updates itself in place too. No env var or flag to turn the check off was found.
  - Other modules: "Import ROM from a URL", Archipelago/randomizer lobby code, and an MCP "bridge" used by its automation tests (docs say it writes a discovery file in its data folder). None of these were audited in depth.
- **Saves and settings:** installed builds keep everything in `%APPDATA%\relic-of-the-past`: profiles, saves, imported ROMs and assets, MSU packs, sprites and crash dumps. The app itself installs to `%LOCALAPPDATA%\relic-of-the-past` (`Update.exe`, `current\`). A `data` folder beside `Update.exe` switches it to portable mode. Never put anything in `current\`, which every update replaces.
- **Dump needed:** A Link to the Past (USA) SNES, `.sfc` or `.smc`. That is the same dump as `zelda3` (SHA-1 `6d4f10a8b10e10dbe624cb23cf03b88bb8252973`). EU and JP ROMs only add their language. You import it in the app under Data > ROMs > Import ROM, which uses a file picker. No command-line or env hand-over was found.
- **What would change the decision:** a portable Windows zip on every release (for example `rotp-windows-directory.zip` built every time, not only with the `full` input). The entry would also need an env var or flag to turn the update check off, or the owner would have to accept the asks-first updater.
- **Couldn't verify:**
  - what the bootstrapper downloads and runs, and whether it checks a hash;
  - the updater's code, which lives in a private GitHub Packages module;
  - that the binaries match the tagged source (no attestation for them);
  - the contents of the directory zip or `.nupkg`;
  - whether the app can be given a ROM path without its file picker;
  - gameplay.

---

## nfscarbon: SpeedBreakerProject/speedbreaker-carbon v0.1.4-windows-beta.5 (Need for Speed: Carbon, Xbox 360)

**Verdict: low-medium. Held.** The source looks clean and the Windows build is a plain zip that works with the US disc. But the audit script picked the stable release `v0.1.4`, which has no Windows asset, so no Windows package was downloaded, digest-checked, listed or scanned. The Windows zip is only in a separate prerelease, `v0.1.4-windows-beta.5`. The verdict below rests on the source and the release metadata only. An add needs a re-run that fetches that zip.

- **Who:** SpeedBreakerProject, a GitHub organisation created 2026-10-05 with 2 public repositories and 23 followers. Its other repository is SpeedBreaker, the same engine for Need for Speed: Most Wanted. This repository was created 2026-10-28 and has 82 stars, 5 forks and a GPL-3.0 licence (GPL-3.0-or-later in the README). The default branch shows only 6 commits (a shallow or squashed history), and the contributors list came back empty. Every release was published by the account `ProjectUgarte` ("project(u)"). There is no AI-assisted disclosure for the project itself; CONTRIBUTING.md only says AI-made pull requests are fine if tested.
- **Releases:** stable tags v0.1.1 to v0.1.4 (2026-11-02 to 2026-12-05) carry SteamOS, macOS and iOS builds. Each has a matching `-windows-beta.N` prerelease on the same commit that carries only the Windows zip and its third-party source archive. Every asset was **uploaded by hand** by `ProjectUgarte`, not by GitHub Actions. There are no Actions runs and no workflow files (only issue templates in `.github/`), so there is no attestation. Each asset has a `.sha256` file beside it. The README says the exe is unsigned ("Windows protected your PC").
- **Package (not inspected):** `SpeedBreaker-Carbon-0.1.4-windows-x64-beta.zip`, 16,730,581 bytes, GitHub digest `sha256:c93f3650…7627575`. It was not downloaded, so there is no digest check, file list or Defender scan. Going by `scripts/windows/make_zip.py --public`, it should hold at its root `SpeedBreaker-Carbon.exe` (x64, GUI subsystem, static CRT), `README.txt` and `licenses\`, with no DLLs and no PDB. The script refuses any file with a game-data extension or a game file's SHA-256. SDL3, glslang, FFmpeg's XMA decoder (patched, LGPL) and libmspack are linked in statically. Their source is published as `-windows-third-party-source.tar.xz` next to the zip.
- **Game code or assets:** a XenonRecomp static recompilation. The game's PowerPC code from `default.xex` is translated to C++ and compiled into the exe, so the exe contains the game's translated code: **`archive: false`**. No game data ships; the installer copies it from your disc. The repository has README screenshots of the game (in `assets/screenshots/`), but those are not in the Windows zip.
- **Network:** none on Windows. Check for Updates (Settings > Advanced) runs only when pressed. On Windows its transport is a stub (`runtime/update/fetch_windows.cpp`) that returns "isn't available on Windows yet"; WinHTTP is only planned. Linux uses curl and Apple uses its own framework, all GitHub API only. There is no telemetry; Save Bug Report writes a local zip and uploads nothing. No `env` setting is needed. The strings of the exe could not be checked, because no exe was extracted.
- **Saves and settings:** by default everything goes in `%LOCALAPPDATA%\SpeedBreaker Carbon`: `settings.toml`, `profile_settings.bin`, `save\`, `logs\` (with crash and hang reports), `game-location` and the installed game in `game\` (about 6 GB). An empty `portable.txt` beside the exe moves all of it to `data\` and `cache\` in the exe's folder (`runtime/user/portable.h`). Recompendium would ship that file via `preserve` and keep `data`, `cache` and `portable.txt` across updates. `NFSMW_GAME_DIR` overrides the game folder.
- **Dump needed:** Need for Speed: Carbon for Xbox 360, **USA Collector's Edition** only (media ID `1F8BEB88`, title ID `454107EC`). It takes a full `.iso`, a trimmed XISO or an extracted disc folder. No title update. The standard edition, other regions and Games on Demand packages are refused. The installer checks all 78 files against a built-in SHA-256 manifest (`runtime/install/manifest_carbon.inc`). The supported `default.xex` is 4,866,048 bytes, SHA-256 `922c7a1a…4bec1815`. The first run opens the built-in installer. It looks for images in the user folders and on other drives, or takes `--install <image or folder> [--dest <dir>]` from the command line. A future entry could use `provide.setup` with `["--install", "%ROM%", "--dest", "data\\game"]` until `data\\game` exists.
- **Same game in the catalog:** none (no Carbon entry; SpeedBreaker for Most Wanted is not in the catalog either).
- **Release layout for a future entry:** the Windows zip only exists in prereleases tagged `vX.Y.Z-windows-beta.N`. An entry would need `prerelease: true` (and optionally `releaseTag: "^v[\\d.]+-windows-beta\\.\\d+$"`), with `asset: "^SpeedBreaker-Carbon-[\\d.]+-windows-x64(?:-beta)?\\.zip$"` and `exePath: "SpeedBreaker-Carbon.exe"`. When Windows leaves beta, the zip may move into the stable release instead.
- **What would change the decision:** a re-run that fetches the `-windows-beta` prerelease zip and finds a matching digest, the expected file list, clean strings (no network DLLs beyond the system's) and a clean Defender scan. Then add as `nfscarbon`.

**Couldn't verify:**
- the Windows zip itself: digest, contents, Authenticode, strings and Defender (never downloaded);
- that the hand-uploaded binaries were built from tagged commit `2ba0ccc6` (no CI, no attestation);
- the full commit history and contributors (6 commits visible, contributors list empty);
- that the Windows beta runs beyond the author's single Intel-graphics laptop;
- gameplay.

---

## bindingofisaac: whylurking/IsaacRecomp v1.8.0 (The Binding of Isaac, PC/Flash)

**Verdict: low-medium. Add as `bindingofisaac`.** It isn't in the catalog yet (no other Isaac entry). The code looks clean: no network code, no updater and no telemetry. The risk comes from how young the project is. The account and the repository are both two months old, and the author builds and uploads every Windows release by hand. The exe also contains the game's code, translated to C++.

- **Who:** whylurking, an account created 2026-10-11 with 1 public repository and 0 followers. The repository was created the same day. It has 105 stars, 6 forks and 61 commits, all by the author. The README says it was made "with the help of Artificial Intelligence" and credits Claude. Licence: MIT for the engine and tools (`rt/`, `tools/`). The LICENSE says it does **not** cover `gen/`, `gen720/`, `patch1080/` and `patch720/`, which hold code translated from the game. Credits a port by HellRok and a save converter by g333nza. The README has a DMCA contact address.
- **Releases:** 8 releases from v1.2.0 (2026-10-13) to v1.8.0 (2026-12-04). None are prereleases. Every asset was **uploaded by hand** by `whylurking`. The only workflow (`android.yml`) builds the Android APK as an Actions artifact. Nothing in CI builds or publishes the Windows zip, and there is no attestation (`gh attestation verify`: 404). The asset name `IsaacRecomp_Win64.zip` is the same in every release. The v1.8.0 Windows zip has 64 downloads.
- **Package:** `IsaacRecomp_Win64.zip`, 8,011,316 bytes, SHA-256 `8094dc63…c8339bfb`, equal to GitHub's digest. It has one top-level folder, `IsaacRecomp_Win64`, holding:
  - `IsaacRecomp.exe` (20.6 MB, unsigned);
  - `SDL2.dll` (2.3 MB, unsigned; version not stated);
  - `mods\` (14 plain-text `.mod` files and `customchallenges.txt`);
  - `tools\` (four offline HTML pages: the mod manager, the save converter, the challenge maker and the console wiki);
  - `README.txt` and `THIRD-PARTY-LICENSES.txt` (SDL2, PlutoVG, dr_mp3, stb_image).
  
  The mods are option files only. Their code is built into the exe, and nothing loads plugins. Defender scanned `IsaacRecomp.exe` and found no threats. It did not scan `SDL2.dll`.
- **Game code or assets:** the repository and the exe contain the game's ActionScript, translated to C++ (`gen/og`, `gen/wotl`, `gen/eternal`: 87k to 146k generated lines per version). The README and LICENSE say so openly. So **`archive: false`**. No graphics, sounds or music are included: they are read from the user's own `Isaac.exe` on every start.
- **Network:** none.
  - The exe imports only kernel32, SDL2, msvcrt and shell32. It has no ws2_32, winhttp or wininet, and the only URL is a compiler bug-report string.
  - SDL2's strings show its usual graphics, audio and HID DLLs, plus `ShellExecuteW` (SDL_OpenURL).
  - Discord Rich Presence (`rt/discord_rpc.cpp`) talks to the local Discord client over the named pipe `\\.\pipe\discord-ipc-N`. It only runs with the Good Saac mod on, and every mod is off by default.
  - `CreateProcessW` is used once: after "Delete save", the exe restarts itself with `--game <tag>`.
  - There is no update check, no telemetry and no registry use. Nothing needs to be set in `env`.
- **Saves and settings:** everything stays beside the exe:
  - saves in `saves\` (`isaac_og_save.sol`, `isaac_save.sol`, `isaac_eternal_save.sol`, plus the mods' `*_<game>.txt` files);
  - settings in `isaac.ini` (created on the first launch);
  - the mod choices in `mods\mods.txt`;
  - the log in `log.txt`.
  
  On its first start, it copies saves from the old `%APPDATA%\IsaacRecomp\WrathOfTheLamb` location if any are there.
- **Dump needed:** not a console dump. It needs `Isaac.exe` from the Steam game (app 113200; Wrath of the Lamb is DLC 113204). The original, Wrath of the Lamb and Eternal Edition each work, identified by the length of the SWF inside the exe. It finds the game in this order:
  1. a path ending in `.exe` or `.swf` on the command line;
  2. `swf =` in `isaac.ini`;
  3. any `.exe` or `.swf` beside the program.
  
  The entry passes `%GameInstall%\Isaac.exe` with `store.steam: 113200`, so nothing has to be copied. The Steam folder is only read. With that argument, it skips the folder scan, so a user who keeps several versions beside the exe should remove the argument.

**Couldn't verify:**
- that the hand-built exe matches the v1.8.0 source (no CI build of the Windows zip);
- the SDL2.dll version and whether it is a stock build (unsigned, and Defender didn't scan it);
- which version the Steam folder's `Isaac.exe` is once the Wrath of the Lamb DLC is installed;
- gameplay.
