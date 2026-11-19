# Group 5 audit: goldeneye, fzerox, jfg, cvlod, banjotooie (2026-10-27)

Static analysis only. Nothing was run, and no ROM, disk image or BIOS was downloaded. Downloads and extractions are in `<scratchpad>\audit-<slug>\`. Each repo was shallow-cloned at its release tag into `<scratchpad>\audit-<slug>\src`.

## What applies to all five

- **Defender.** I ran `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on every download folder: the zips, the extracted files, the GoldenEye v1.0.1 `.7z`, both CI artifacts and the helper exe pulled out of JFG-Launcher. All of them reported "found no threats", and `Get-MpThreatDetection` has no new entries.
- **Network.** None of the five game executables imports `ws2_32`, `wininet`, `winhttp` or `urlmon`. The only network code is JFG's notify-only update check, in its .NET helper. F-Zero X's Discord Rich Presence is off by default and only talks to Discord's local named pipe.
- **Stars.** I couldn't sample stargazers: the REST stargazers endpoint returns 404 and GraphQL returns an empty list for all five repos. Instead I looked at issues and forks, and all five look organic. GoldenEye has 76 issues from 58 distinct authors and 25 forks. F-Zero X has 52 issues from 43 authors. JFG has 37 issues from 20 authors, cvlod 38 from 25, and Banjo-Tooie 16 from 11.
- **ROM hashes.** Each SHA-1 below comes from the project's own source or README. All five equal the No-Intro `.z64` entry in the local libretro dat (version 2026.10.07), and the header serials match too.
- **Tools.** I used the earlier helpers `pe-imports.mjs`, `dino-strings.mjs` and `pesections.mjs`. I also wrote three read-only scripts into `<scratchpad>\g5\`: `rsrc-dump.mjs` (a PE resource extractor), `net-heaps.mjs` (dumps the .NET `#Strings` and `#US` heaps) and `section-stats.mjs` (zero share and entropy per section).

| Slug | Verdict | Built by | Signed? | Network | Updater | Entry |
|---|---|---|---|---|---|---|
| goldeneye | **Low–medium** (provenance) | **by hand, in WSL on the dev's PC**; CI has never succeeded | no | none | none | yes, `archive: false` |
| fzerox | **Low** | hosted Actions (windows-2022); zip **byte-identical** to the artifact | no | Discord IPC pipe only, opt-in | none | yes (needs 64DD files, see below) |
| jfg | **Low–medium** (provenance) | **by hand** on the dev's PC; CI only re-checks hashes | MS runtime DLLs only | helper: api.github.com, notify-only | notify-only | yes |
| cvlod | **Low** | hosted Actions (windows-2022); zip **byte-identical** to the artifact | dxil only | none | none | yes |
| banjotooie | **Low–medium** (provenance) | **by hand**, uploaded 31 s after link time | DXC 1.8 only (MS) | none | none | yes |

---

## 1. goldeneye: murkantor/Project-Midas 1.0.2b (pre-release) and v1.0.1 (latest stable)

**Verdict: low–medium (provenance).** The binaries are clean and small in scope. The concern is a hand build on a brand-new repo.

**Provenance**
- The owner `murkantor` is a 2018 account with 6 repos, including a Perfect Dark netplay fork. The repo was created 2026-10-16 (11 days ago) with 358 stars and 25 forks. Contributors: murkantor 12, PaulGrandperrin 2, plus JayBeest through merged PRs.
- The history is squashed. The first commit, "Project Midas" (2026-10-17), adds the whole tree; there are 18 commits since.
- The README says: "Claude was used in the making of this project."
- The license is MIT for the port code. GitHub reports `NOASSERTION` because of the bundled third-party notices.
- **Hand-uploaded.** Every asset was uploaded by `murkantor`.
- The `PC-Port-Build` workflow has **never succeeded**. Every main and tag run fails at "Get US File", which downloads the ROM from a `ROM_URL` secret. CI therefore provides no evidence.
- **Built on the developer's PC.**
  - 1.0.2b's exe (a 32-bit MinGW Debug build) has a link time of 2026-10-23 10:09:05Z. That is 21 minutes after the tag commit `9062f9f1` and 5 minutes before the upload. Its DWARF compile directory is `/mnt/c/Users/<dev>/source/repos/goldeneye_src_pcport`, which is WSL on Windows, not the documented Docker image.
  - Ubuntu's `mingw-w64 11.0.1-3build1` and `gcc 13-win32` paths show the toolchain.
  - v1.0.1 (link time 2026-10-18 02:27Z, tag `6be5920b`) comes from the same tree.
- **The source matches the public tag.** The debug info names 658 C/C++ files. All of them exist in the public tag except 71 MinGW CRT and libm files. Of 796 project directories, only `build_win` and the SDL2 include directory are missing from the tag.

**Binaries**
- `ProjectMidas.exe` is unsigned and not packed. `.text` is 1.9 MB and `.data` 0.7 MB; the remaining ~13 MB is DWARF plus a symbol table.
- **Imports:** SDL2, KERNEL32 (60), msvcrt, dbghelp (StackWalk64 for `crash.log`), and hid/setupapi (raphnet adapter).
- **There is no networking, registry, process creation or shell API.** No string contains `CreateProcess`, `ShellExecute`, `system(`, `cmd.exe`, `powershell` or `enet_`.
- The only URL is `gcc.gnu.org/bugs`. `aretnrm.xyz` is a false hit from random bytes in the UTF-16 pass; it isn't in the ASCII text.
- **`SDL2.dll` 2.30.11 is byte-identical** to `i686-w64-mingw32/bin/SDL2.dll` in the official `SDL2-devel-2.30.11-mingw.tar.gz`. That tarball's SHA-1 `a44b17a6…` equals the pin in the workflow.

**Shipped files:** controller databases, `midas_ini_help.txt`, three READMEs and `shaders_base.txt`. There are no scripts.

**Game data**
- `GE_ROMDATA_FALLBACK` is OFF by default, so the `.incbin`s of the image bank, sound banks and attract demos are compiled out. Models, levels and text are read from your ROM.
- **Some original data is still compiled in:** three menu models with inline textures (legal page, Nintendo logo, GoldenEye logo), `oddtextures.c`, `rarewarelogo.c` and `font_dl.c`. Together that's about 150 KB of source, all of it already committed in the public repo.
- To be safe the entry is `"archive": false`.

**Dump and handover**
- The dump is GoldenEye 007 (USA), 12,582,912 bytes, `.z64` SHA-1 `abe01e4aeb033b6c0836819f549c791b26cfde83`, header `NGEE`. The game accepts any byte order but rejects other regions and modded carts.
- Lookup order: a file dropped on the exe, `--rom-file`, `GE_ROM`, `rom=` in `midas.ini`, the first usable file in `Data\`, then `baserom.u.z64`.
- The entry copies the ROM to `Data\baserom.u.z64`.

**Data locations:** everything is portable beside the exe. That covers `midas.ini`, `gamecontrolleruser.txt`, `Data\Saves\eeprom.bin`, `Data\Profiles`, `Data\WeaponSets`, `Data\MatchSettings`, `Data\Devices\kbm.gedevice` and `Data\Logs\ge_direct.log`/`crash.log`.

**Release selection:** the latest stable release is v1.0.1, a `.7z` whose top folder is `windows\`. 1.0.2b is a pre-release `.zip`. The asset regex accepts both.

**Couldn't verify:** that the binary is a clean build of the tag. There's no CI, and it can't be rebuilt without the ROM-extracted assets. The debug paths are strong circumstantial evidence.

**Mitigations:** none needed. Optionally firewall-block it, since it has no network code.

---

## 2. fzerox: Zorkats/G-Diffuser v1.1.0

**Verdict: low risk.** It has the best provenance in this group. The catch is usability: it needs 64DD files that aren't US cartridge dumps.

**Provenance**
- The owner `Zorkats` is a 2021 account with 29 repos. The repo was created 2026-06-20 with 302 stars. Contributors: Zorkats 95, FeedMana 12, NewGBAXL 1.
- The README is candid about LLM use (it says 70% of the code is hand-written). The port code is MIT.
- **CI-built, and proven.** The Release (Windows) run 33284462830 (push of tag v1.1.0 at `00f23999`) ran on a hosted `windows-2022` runner. Its artifact `G-Diffuser-v1.1.0-windows-x64` hasn't expired. The zip inside it, `454c4f5c…` (7,323,432 bytes), is **byte-identical** to the release asset, which Zorkats attached by hand about 36 minutes after the run finished, as the workflow comments describe.
- Nightlies are built by `github-actions[bot]` and marked as pre-releases. The launcher uses `releases/latest`, which ignores them, and the asset regex excludes `-nightly`.

**Binaries**
- `G-Diffuser.exe` and `gdx-extract.exe` are unsigned and statically linked (libultraship, SDL2, libzip, Lua).
- **G-Diffuser.exe imports:**
  - `CreateProcessW`, which runs the bundled `gdx-extract.exe` with `CREATE_NO_WINDOW`. A Workshop asset-dump fallback can also run Python from PATH, but only in developer setups.
  - `ShellExecuteA/W`, for the Workshop "Open folder" buttons.
  - bcrypt: PBKDF2/AES/random, from libzip's WinZip-AES support.
  - `RegCreateKeyExW/RegSetValueExW`. These come from discord-rpc's `Discord_Register`, which **is never called**: `Discord_Initialize(…, autoRegister=0, …)` in `port/gdx_discord.cpp`.
  - `SetWindowsHookExW`, which is SDL's keyboard grab.
- **Discord Rich Presence** is a CVar that defaults to 0. While it's off nothing is initialized. When on, it uses only `\\.\pipe\discord-ipc-0`, with per-field privacy toggles.
- **Lua packs are sandboxed:** base, string, table, math and utf8 only. `load`, `dofile`, `loadfile` and `require` are removed, and io/os/package/debug are never opened (`port/gdx_lua.cpp`).
- **URLs:** github.com/Zorkats/G-Diffuser, Kenix3/libultraship, SDL_GameControllerDB, the imgui FAQ and wiki.libsdl.org. The remaining "domains" the scanner found (`8us.ru`, `rx4p7a.tk` and so on) are random-byte false positives.
- `gdx-extract.exe` imports only KERNEL32, and its only domain is `yaml.org`.

**Shipped files**
- `gdiffuser.o2r` is a zip holding only the logo and three default shaders (HLSL, GLSL, Metal).
- `decomp-recipes\` holds CC0 YAML and JSON extraction recipes. `config.yml` also pins the accepted ROM SHA-1s.
- There are no scripts.

**Game data:** none in the build. `.data` is 0.47 MB raw, and there are no high-entropy blobs. `fzerox.o2r` and `fzerox-disk.o2r` are generated locally from your files by `gdx-extract`.

**Dump and handover**
- **ROM:** F-Zero X (USA) rev 0, `.z64` SHA-1 `5f658e88ffa9de23cba6986a8fd3d3a90d7b4340`, header `CFZE`. Big-endian only, because the loader doesn't byte-swap. Setup auto-detects `baserom.us.rev0.z64` beside the exe, and the entry copies it there. Keep it: an update to the asset recipe rebuilds the archive from it.
- **Also mandatory**, because the build is Expansion-Kit-only and setup refuses to finish without them:
  - The **fan-translated 64DD Expansion Kit disk** `baserom.translated.ek.ndd` (SHA-1 `fde9fa6f…`). The Japanese retail disk `7e8badf8…` is refused in this build.
  - A **64DD IPL ROM**: `N64DDIPLROM.n64` (Japan retail, `bf861922…`) or `64DD_IPL_US_MJR.n64` (US prototype, `3c5b93ca…`).
- **Flag:** the Expansion Kit was only ever released in Japan, on 64DD, and the IPL is drive firmware. A US cartridge collection alone can't run this port. The launcher doesn't scan `.ndd` files, so the disk has to go in by hand. The entry adds a name-matched IPL spec (copied to `N64DDIPLROM.n64`).

**Data locations:** everything is portable beside the exe: `gdiffuser.cfg.json`, `imgui.ini`, `saves\` (`fzerox.sav` and the `.gdd` disk sidecar), `mods\`, `shaders\`, `exports\` and `ghosts`. `gdiffuser-run.log` is written only with `GDX_LOG=1`; `gdiffuser-crash.txt` is written on a crash.

**Updater:** none.

**Couldn't verify:** runtime behaviour.

---

## 3. jfg: TK22-26/JetForceGemini-Recomp v1.4.0

**Verdict: low–medium (provenance).** I found nothing hostile. The game exe can't be verified, and the launcher can install toolchains if you ask it to.

**Provenance**
- The owner `TK22-26` was created 2026-01-13 and has 2 repos and 2 followers. The repo was created 2026-10-01 (MIT) with 73 stars. It has **one contributor, with 221 commits**. The README credits "AI: Codex GPT 6 Astra".
- **The maintainer builds the bundle and uploads it by hand.** All three assets (zip, `.sha256`, `inventory.json`) were created 2026-10-22 03:27:14Z by `TK22-26`, in a draft release.
- The workflow "Publish playable Windows release" (run 39716906964, hosted windows-2022) then downloads that draft. It checks that the zip, member and runtime hashes are internally consistent and that `build_dirty=0`, then publishes. **It doesn't build anything.**
- `jfg-native-boot.exe` (146 MB, `.text` 138 MB of ROM-generated recompiled code) has a link time of 02:34:31Z. Its PDB path is `C:\JFG-builds\high-refresh-20261011\Release\…`. `.support` records `build_source=521f6662`, a public commit from 02:29Z.
- `JFG-Launcher.exe` was linked at 03:16:40Z, from launcher source `5ec705f7`, the tag commit.

**Binaries**
- `jfg-native-boot.exe` and `JFG-Launcher.exe` are unsigned. The 10 VC++ 14.40 runtime DLLs and `dxil.dll` are Microsoft-signed.
- `dxcompiler.dll` (DXC 1.7.0.4147, `15304a82…`) is the same file as in Zelda64Recomp, Banjo and the other installed RT64 games.
- **`SDL2.dll` 2.26.3 is byte-identical** to the official `SDL2-2.26.3-win32-x64.zip`.
- **jfg-native-boot imports:**
  - d3d12/dxgi, SDL2 and the CRT.
  - bcrypt `BCryptHash`, used for ROM checks.
  - ADVAPI32 `SystemFunction036` (RtlGenRandom), used for a child-process token.
  - `CreateProcessW`: `native_boot.cpp` relaunches itself as a supervised child with `CREATE_NO_WINDOW`.
  - `ReadProcessMemory/VirtualQueryEx`: the crash-snapshot code in `support_snapshot.hpp` reads module identities only.
  - There are no URLs.
- **JFG-Launcher.exe** is a native RmlUi front end. Its imports are user32/gdi32/d3d11/dcomp, `ShellExecuteW` (opens the releases page, the guide and the profile folder) and `CreateProcessW`.
  - Its 24 MB `.rsrc` holds fonts and UI art, plus RCDATA 101, a .NET Framework helper. At startup the launcher writes that helper to `%LocalAppData%\JFGRecomp\profiles\default\frontend-helper\<hash>\JFG-Setup.exe` and runs it.

**The .NET helper (RCDATA 101, 574 KB)**
- **References:** WinForms/Drawing, System.Net (HttpWebRequest), System.IO.Compression, System.Security.Cryptography, Runtime.Serialization.Json and Microsoft.Win32 (registry).
- **P/Invoke:** xinput1_4 `XInputGetState`, user32 and gdi32 `AddFontMemResourceEx`.
- **URLs:** only `api.github.com/repos/TK22-26/JetForceGemini-Recomp/releases/latest`, the repo's issues page and a pinned docs link.
- **It matches the public source.** All 1,281 `#US` string literals are in the tag's `launcher/windows/*.cs` and scripts, except 9 that are concatenations or build stamps containing commit `5ec705f7`. The embedded `Setup.ps1` (15,670 bytes) is **byte-identical** to the tag's file.
- **Registry use is read-only:** HKLM CPU name and display-adapter class keys, for the support report.
- **Update check (`UpdateChecker.cs`):**
  - It does one GET at startup, with a 1 MiB cap, no redirects and a version-only User-Agent.
  - It considers only stable tags, and only shows "Update available" plus a link to the download page.
  - **It never downloads or runs anything.**
- **"Set up and build" (`Launcher.cs` → `FirstRun` → `Setup.ps1`)** is the source-build path. It runs only when you click it and accept a dialog warning that it downloads several GB.
  - It runs PowerShell with `-ExecutionPolicy Bypass`.
  - Through `winget --exact --source winget` it installs Git.Git, Python 3.12, VS 2022 Build Tools and Microsoft.WSL, then Ubuntu 24.04 (`wsl --install`, elevated). It then runs `apt-get install` of build packages as WSL root, `git fetch`es the pinned commit from github.com/TK22-26 and runs `build_from_rom.py`.
  - Nothing in it is hidden or obfuscated, and **the prebuilt release never needs it.**

**Game data**
- The exe holds generated code, like other N64Recomp-style ports; assets are read from the imported ROM. `.rdata` (7.8 MB) has a ~4 MB high-entropy region that I didn't decode; it's most likely the compressed RT64 shaders.
- `"archive"` stays at its default.

**Dump and handover**
- The dump is Jet Force Gemini (USA), 32 MiB, `.z64` SHA-1 `493ced9008dbe932d6e91179b68e8630cf23a023`, header `NJFE`. Byte-swapped files are refused.
- The game imports the ROM into `%LocalAppData%\JFGRecomp\profiles\default\roms\jfg-us.z64`. On start, `FrontendBridge init` re-verifies a file that's already there and uses it, so the entry's `copyTo` points straight at that path.

**Data locations**
- `%LocalAppData%\JFGRecomp\profiles\default` holds the saves plus `video.ini`, `audio.ini`, `controller*.ini`, `pc-input*.ini` and `experimental-controls.ini`.
- `reports\` holds the logs, and `support-exports\` the support ZIPs.
- Portable mode writes `storage-location.txt` beside the exe.

**Couldn't verify:** that `jfg-native-boot.exe` corresponds to public source plus a clean recompile. It's built from your ROM on the maintainer's PC.

**Mitigations:**
- Don't use "Set up and build".
- Optionally firewall-block `JFG-Setup.exe`, which only loses the update notice; the game exe has no network code.

---

## 4. cvlod: fliperama86/cvlod_recomp v0.2.29

**Verdict: low risk.**

**Provenance**
- The owner `fliperama86` is a 2023 account with 33 repos. The repo was created 2026-01-24 (GPL-3.0) with 140 stars. It has **one contributor, with 278 commits**.
- **CI-built, and proven.** v0.2.29's assets were attached by hand by the maintainer at 15:17Z. The Windows zip `68a2ae45…` (29,763,505 bytes) is **byte-identical** to `LodRecomp-ab942ba9-windows-x64.zip` in the `windows-x64` artifact of the `build` run 39970985318. That run was a push of `ab942ba9` (the last code change before the tag) on a hosted `windows-2022` runner.
- The exe's PDB path is `D:\a\cvlod_recomp\cvlod_recomp\build-win\RelWithDebInfo\LodRecomp.pdb`, and its link time, 14:49Z, falls inside that run.
- This also explains why the exe reports 0.2.28, which the release notes list as a known issue. Earlier releases (v0.2.25–0.2.28) were uploaded by `github-actions[bot]`.
- **Private input:** CI clones the ROM from a private assets repo (the `CVLOD_ASSETS_REPO_WITH_PAT` secret) to regenerate `RecompiledFuncs`. The ROM is never published.

**Binaries**
- `LodRecomp.exe` is unsigned.
- **Imports:** SDL2, d3d12/dxgi/dxcompiler, freetype, z.dll, dbghelp (crash handler), SHELL32 (`SHGetKnownFolderPath` and `SHCreateItemFromParsingName` for the file picker), ole32, and `SetWindowsHookExA` (SDL).
- **There is no networking, `CreateProcess` or `ShellExecute`.**
- **URLs:** only font licences (scripts.sil.org, quoteunquoteapps.com) and the Windows manifest schema.
- **Bundled DLLs:**
  - **`SDL2.dll` 2.30.3 is byte-identical** to the official `SDL2-2.30.3-win32-x64.zip`.
  - The DXC pair is the standard RT64 pin.
  - brotli, bz2, freetype 2.14.3, libpng16 and zlib 1.3.2 are unsigned vcpkg builds produced in the same CI run.
- The `assets\` folder holds RmlUi `.rml`/`.rcss`, fonts and SVG/PNG art. There are no scripts.

**Game data:** generated code only; assets are read from `rom.z64` at runtime. `.data` is 0.29 MB.

**Dump and handover**
- The dump is Castlevania: Legacy of Darkness (USA), 16 MiB, `.z64` SHA-1 `879ead98f197fd05edda867655da5b1ce25aa5b8`, header `ND4E`. The app also checks SHA-256 `89e15df6…` and XXH3 `0bf827d4ac27a631`.
- It reads `rom.z64` from the working folder (the launcher uses the exe's folder) on every launch, so the entry copies the ROM there. Otherwise an in-window ROM Setup screen asks for it.

**Data locations**
- `%AppData%\LodRecomp` holds `graphics.json`, `controls.json` and `LodRecomp.log`. The log is reset each launch and capped at 512 KiB.
- The save is `castlevania2.n64.us.bin`. It's in `saves\` by N64ModernRuntime's default; I didn't verify that.
- `portable.txt` beside the exe moves everything there.
- `--save-path` and `--save-dir` exist for debugging.

**Runtime requirements:** it needs the VC++ 2015-2022 x64 runtime, because `msvcp140.dll` isn't in the zip.

**Updater:** none.

**Couldn't verify:** the private generated code (it can't be regenerated without the ROM).

---

## 5. banjotooie: some-scurvy-dog/banjo-tooie-scurvy-dog-port v0.1.0-alpha.4.5

**Verdict: low–medium (provenance).** It's the same pattern as EarthBound: a new single-purpose account and hand builds, but no suspicious code.

**Provenance**
- The account `some-scurvy-dog` was created 2026-09-28 01:20:25Z, **23 seconds before the repo**. It has 1 public repo and 9 followers.
- The repo (GPL-3.0) has 99 stars. Contributors: some-scurvy-dog 57, plus `claude` 2 and `codex` 1. The README says AI generated substantial portions of the code.
- The README says it is not affiliated with BanjoRecomp.
- **Hand-uploaded**, and every release is a pre-release. The launcher falls back to the newest one.
- The only workflow, "ROM-free source checks", doesn't build anything.
- The exe's link time is 2026-10-27 15:34:13Z, and the asset was created at 15:34:44Z, so the build and upload were scripted on the developer's PC. Its `__FILE__` paths are trimmed to `\src\deps\N64ModernRuntime\…` and `\src\generated\…`.
- The zip's own `.sha256` and `package-manifest.json` hashes are consistent with the files.

**Binaries**
- `BanjoTooieScurvyDogPort.exe` (40 MB) is unsigned. `dxcompiler.dll` and `dxil.dll` (DXC 1.8.2502) are validly signed by Microsoft.
- **`SDL2.dll` 2.26.3 is byte-identical** to the official release; it's the same file as JFG's.
- **Imports:**
  - `CreateProcessW` and `OpenProcess(SYNCHRONIZE)`. `platform_support.cpp` uses them to relaunch its own exe ("Return to Launcher", "Restart Game", "Practice") and to wait for the parent to exit.
  - bcrypt SHA-1 and SHA-256, used for the ROM check.
  - `SHGetKnownFolderPath(LocalAppData)`, `SHCreateItemFromParsingName` (file picker) and `SetWindowsHookExA` (SDL).
- **There is no networking or `ShellExecute`, and no URLs at all.**
- `.data` is 17 MB but 94.6% zeros (sparse tables). It holds no ROM data.

**Shipped files:** README, LICENSE, the notices and `package-manifest.json`. There are no scripts.

**Game data:** generated N64Recomp code only; assets are read from the stored ROM. `"archive"` stays at its default.

**Dump and handover**
- The dump is Banjo-Tooie (USA) v1.0, 32 MiB, `.z64` SHA-1 `af1a89e12b638b8d82cc4c085c8e01d4cba03fb3` (SHA-256 `9ec37fba…`), header `NB7E`.
- The game registers `%LocalAppData%\BanjoTooieScurvyDogPort\config` as N64ModernRuntime's config path. The runtime validates any stored ROM there at startup, so the entry copies the ROM to `config\bt.n64.us.1.0.z64`.
- Side effect: creating the profile folder skips the one-time import from Alpha 4's `BanjoTooieEncore` profile. That doesn't matter here, because Alpha 4 isn't installed.

**Data locations:** `%LocalAppData%\BanjoTooieScurvyDogPort` holds `config\` (`general.json`, `graphics.json`, `sound.json`), `saves\bt.n64.us.1.0.bin`, `mods\` (`.rtz` texture packs), and `player.log` with `player-previous.log`.

**Updater:** none.

**Couldn't verify:** that the exe is a clean build of the tag. There's no CI build, the paths are trimmed and the generated code is private.

**Mitigations:** none needed. Optionally firewall-block it.

---

## Overall

- **Add:** fzerox and cvlod (low), and goldeneye, jfg and banjotooie (low–medium, provenance only). Entries are in `<scratchpad>\entries-group-5.json`, and the validator reports OK.
- **fzerox won't play from US cartridge dumps alone.** It also needs the fan-translated 64DD Expansion Kit disk and a 64DD IPL ROM.
- goldeneye is `"archive": false` because the exe compiles in a few original menu models and textures.
- jfg's only "risky" code path, a WSL and toolchain installer, is opt-in behind a confirmation prompt, and its update check only notifies.
