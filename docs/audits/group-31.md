# Group 31 audit: Radar picks of 2026-11-27 (batches 1 and 2)

Audited 2026-11-27, static analysis only: nothing downloaded was run, loaded or installed. Every download was checked against GitHub's asset digest and its main binaries were scanned one at a time with `MpCmdRun -Scan -ScanType 3 -DisableRemediation`. Done in eight parts (A to H); each part's table and sections follow.

## Part A: Brothership Recomp, Cadence of Hyrule, Fire Emblem Awakening, msr2ds, Wind Waker HD

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each Windows release asset went into its own new, empty folder under `<scratchpad>\audit31\A\<name>\`, with helper scripts kept in a separate folder; every download's SHA-256 equals GitHub's asset digest. Archives were listed and extracted with Windows `tar.exe`. PE imports and URL strings were read with a read-only stdlib Python script (`python -I`), signatures with `Get-AuthenticodeSignature`. Each repository was shallow-cloned at the release tag (hooks off) and shipped text files compared by git blob hash. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any main exe, each scanned on its own.

| Slug | Project | Release | Verdict | Needs | Decision |
|---|---|---|---|---|---|
| brothership | Coaltergeist/Brothership-Recomp (Mario & Luigi: Brothership, Switch) | Release1.0.1 (2026-11-15) | **Low-medium (provenance)** | base game + 1.0.1 update NSPs + your `prod.keys` (or exefs + romfs) | **add**: Play opens its start screen (Game files, Keys, Build, Play) |
| cadence | SilvioDiaz/cadence-pc-recomp (Cadence of Hyrule, Switch) | v0.1.3 (2026-11-11) | **Low-medium (provenance)** | base 1.0.0 `01000B900D8B0000` + 1.5.0 update + `prod.keys` in one folder | **add**, experimental: headless setup on the base NSP, then `game\cadence.exe` |
| (none) | Zelkin1/fe-awakening-recomp (Fire Emblem Awakening, 3DS) | v1.0.17 (2026-11-12) | **Low-medium (provenance)** | **Europe only** (`000400000009F100`), decrypted `.3ds`/`.cci` | **hold**: no USA support; self-updater without hash check and no off switch |
| msr2ds | gminustwo/msr2ds (Metroid: Samus Returns, 3DS) | v2.3.0 (2026-11-23) | **Low-medium (provenance)** | USA `00040000001BB200`, decrypted `.3ds`/`.cci`/`.cxi`/`.zcci` | **add**: update check off via `MSR_UPDATE_URL=off` |
| wwhd | ZeldaWWHDRecomp/ZeldaWWHDRecomp (The Wind Waker HD, Wii U) | v0.5.3 (2026-11-27, CI) | **Low** | USA v0 `00050000-10143500` as `.wux`/`.wud` + disc key + common key, or `.wua` / extracted folder (no keys) | **add** (its own tile, not BlueWake's) |

None of the four added releases ships game code or data, so all keep `archive: true`. All four entries validate against `src/shared/schema.ts`, alone and merged into the catalog (no slug clashes), and a broken copy is rejected.

---

### 1. brothership: Coaltergeist/Brothership-Recomp Release1.0.1 (Mario & Luigi: Brothership, Switch)

**Verdict: low-medium (provenance). Add.** Full GPL-3.0 source, a finished port (the README says a tester finished the game at 60 fps), no network code at all, and no game code or data in the zip. Not low: the zips are built and uploaded by hand, nothing is signed, and the bundled clang/lld can't be tied to an LLVM release.

- **Who:** `Coaltergeist`, an account from 2015 (5 followers, 24 repos). Repo created 2026-10-31, 49 stars, 1 fork, 10 commits (squashed per version: "Beta 1.3" ... "full release 1.0", "1.0.1: RecompLauncher support"). GPL-3.0-or-later. No workflows.
- **Releases:** Beta1.3 (2026-11-05) to **Release1.0.1** (2026-11-15), all full releases, all uploaded by the owner. `BrothershipRecomp-Windows.zip`: 80,169,414 bytes, SHA-256 `8e50a674abd935cf0e6cc7960b2533ec5928fbc9281305110a146b3204cbbe35` (= GitHub digest). About 2,600 downloads. A Linux zip (AppImage) too.
- **Package** (180 entries, one top folder `BrothershipRecomp-Windows\`): `BrothershipRecomp.exe` (14.8 MB, the start screen and the runtime), `tools\hactool.exe` (NSP decryption with your keys), `tools\nxrecomp.exe` (the AArch64-to-C lifter), `tools\llvm\bin\clang.exe` 23.1.2 + `lld-link.exe` with clang's headers, `tools\game\` (small C glue), `tools\mods\[60FPS v1.0.1]\exefs\*.pchtxt` (Fl4sh's 60 fps patch, two 324-byte text patches), README, LICENSE, NOTICE, `recomplauncher.json` (= tag by blob hash). **No game code or data**; the game is lifted and compiled on your PC, so `archive` stays default.
- **Imports:** `BrothershipRecomp.exe` has no network DLL (no ws2_32, WinHTTP, WinINet), no registry writes; `CreateProcessW` (runs hactool/nxrecomp/clang during Build and restarts itself for the shader pass), `ShellExecuteW` (opens folders). URLs: only the PIX, ImGui FAQ and VideoLAN credit strings. `hactool.exe` and `nxrecomp.exe` import kernel32 only. All unsigned.
- **Network:** none. No update check, no telemetry. The source's only "network" code is the HLE of the Switch's own `nifm`/`ssl` services, which answer the game locally.
- **Dump:** Mario & Luigi: Brothership **base game + the 1.0.1 update as .nsp files in one folder, plus your `prod.keys`** (Settings > Keys, a folder holding prod.keys or the file), or an already-unpacked exefs + romfs folder. The build checks exefs `main`'s build ID against 1.0.1's (`bf0607ac795b593a...`) and warns otherwise. One worldwide title, so a US dump fits. Build: about 10-15 minutes, ~25 GB free while it runs (15 GB after).
- **Where things live:** everything in `%LOCALAPPDATA%\brothership-recomp`: `settings.ini`, `save\`, `build\` (with `build.log`, `unpack.log`), `cache\`, `nxrt.log`. Nothing is written to the install folder, so `preserve` is empty. `RT_SETTINGS`, `RT_SAVE_DIR`, `RT_BUILD_DIR` can move them; the entry leaves the defaults.
- **Entry:** Play opens `BrothershipRecomp.exe`; set Game files and Keys there, Build, then Play. Recompendium hands nothing over (no keys variable exists for a headless `--prepare --keys`).

**Couldn't verify:** that the hand-built exes equal the tagged source; `clang.exe`/`lld-link.exe` against LLVM 23.1.2 upstream; gameplay.

---

### 2. cadence: SilvioDiaz/cadence-pc-recomp v0.1.3 (Cadence of Hyrule, Switch)

**Verdict: low-medium (provenance). Add as an experimental tile.** It is TotK Recomp (already in the library) re-pointed at another game: the same installer, lifter and runtime, MIT, with totk-pc-recomp's history (100+ commits, 14 authors) carried over. Every shipped script equals the tag, the bundled Python is PSF-signed, and nothing touches the network. Not low: hand-uploaded, the README says it was made by AI ("far from 100%": it reaches gameplay with little testing), and the prebuilt pieces (the shader translator, the runtime static libraries, hactool) can't be tied to the source.

- **Who:** `SilvioDiaz`, an account from 2019 (15 followers, 18 repos). Repo created 2026-11-04, 8 stars, 0 forks, MIT. 87 of the last 100 commits carry a Claude co-author trailer. The only workflow is a "content guard" that checks commits for game data; releases are not CI-built.
- **Releases:** v0.1.0 and v0.1.1 (prereleases, 2026-11-04/05), v0.1.2 and **v0.1.3** (2026-11-11), all uploaded by the owner. `Cadence-Setup-0.1.3-windows-x64.zip`: 141,156,858 bytes, SHA-256 `0f4844168d76f8b51fe45a1b91d7aedabd28457f3a253ea1058ad2a0bf0cc01c` (= GitHub digest). About 630 downloads.
- **Package** (6,808 entries, one top folder `Cadence-Setup\`): `Cadence-Setup.exe` (12.8 KB stub, imports only `CreateProcessW` to start the bundled Python), `installer\` (Python setup, GUI and headless), `recomp\` (lifter), `runtime\` (C sources + `libtotkrt*.a` prebuilt static libraries and third-party headers/libs), `tools\`, `bin\` (`totk_xlate.exe` .NET-AOT shader translator, `hactool.exe`, `ninja.exe`, SDL3, libopus), `llvm\` (llvm-mingw clang 23), `python\` (python.org 3.14.9 embeddable, PSF-signed). **No game code or data**: the game is lifted and compiled on your PC, so `archive` stays default.
- **Source match:** all 17 `installer\` files and all 125 `recomp\`, `runtime\` and `tools\` sources equal tag v0.1.3 by git blob hash; `recomplauncher.json` too. The third-party headers under `runtime\deps\include` aren't in the repo (git-ignored). `python.exe`, `clang-23.exe`, `ninja.exe` and `libopus-0.dll` are byte-identical to the installed TotK Recomp; `hactool.exe`, `SDL3.dll` and `totk_xlate.exe` differ from that (older) install.
- **Network:** none. The setup's only download code is TotK's DLSS fetch, disabled in this game's profile (`'dlss': False`). The runtime's Discord Rich Presence (local IPC) is off by default. No update check, no telemetry. `totk_xlate.exe` has no network imports (its URLs are .NET's aka.ms help links).
- **Dump:** Cadence of Hyrule **base game 1.0.0** (title `01000B900D8B0000`, NSP/XCI/NSZ/XCZ) **+ the 1.5.0 update** (`01000B900D8B0800`, NSP/NSZ; the only version supported, checked by hash), **+ your `prod.keys`**. Optional DLC (Character Pack, Melody Pack, Symphony of the Mask) as NSP/NSZ in the same folder. One worldwide title, so a US dump fits. About 12 GB free during setup.
- **Headless setup** (`installer\recomplauncher.py`, the manifest's `prepare`): `python\python.exe -m installer.recomplauncher --prepare --game <file or folder> --dest <dir>`. Given the base NSP, it finds the update beside it and `prod.keys` in that folder (or `%USERPROFILE%\.switch\prod.keys`); the Python `._pth` puts the package root on the path, so the working folder doesn't matter. It prints `progress` lines and exits 0 when done.
- **Where things live:** all in `game\`: `cadence.exe`, `cadence.ini` (F1 menu), `profile\save` (saves with three earlier copies), `logs\`.
- **Entry:** like `totk`, but headless: the base-game ROM's `provide.setup` runs the bundled Python with `--game %ROM% --dest %GameDir%\game` until `game\cadence.exe` exists; then Play starts `game\cadence.exe`. `preserve: ["game"]`.

**Couldn't verify:** that `totk_xlate.exe`, `hactool.exe` and `libtotkrt*.a` were built from the published source; the headless setup and gameplay (nothing was run).

---

### 3. Zelkin1/fe-awakening-recomp v1.0.17 (Fire Emblem Awakening, 3DS): hold

**Verdict: low-medium (provenance). Hold: it only builds from the European cartridge.** The code side is reasonable: MIT, the 3dsrecomp and Zakuro upstreams are pinned to commits (`9db0d8b`, `80d78be`) with the project's patches published in `patches\` and their result in `source\`, no game data, and its helper downloads are SHA-256-pinned. Against it: a three-week-old account, hand-uploaded unsigned builds, a self-updater that installs a new zip with no hash check, and nothing to turn the update check off.

- **Who:** `Zelkin1`, an account created 2026-11-04 (2 followers, 5 repos: P5R mods, an Arkham Asylum fix). Repo created 2026-11-05, 58 stars, 3 forks, MIT; 75 commits by the owner, 53 with an AI co-author trailer. No workflows.
- **Releases:** 17 versions in eight days (v1.0.17, 2026-11-12), all uploaded by the owner. `fe-awakening-launcher-v1.0.17-windows-x64.zip`: 9,520,461 bytes, SHA-256 `3df141236556533a0a7ac53200c9d07a95f41b2ec43b85932e4f6bd2f6c5080d` (= GitHub digest). About 1,700 downloads.
- **Package:** one folder with `zakuro.exe` (23.2 MB, unsigned Rust build of the patched Zakuro runtime + launcher), licences and a README. No game code or data; on Recompile, 3dsrecomp translates your dump's code and Zig compiles it into `%APPDATA%\3dsrecomp`.
- **Imports:** WS2_32 (`connect`, `getaddrinfo`; not traced to a source file, the HTTP work goes through `curl.exe`), Media Foundation, OpenGL/wgpu, `CreateProcessW`; no registry writes.
- **Network:**
  1. **Self-update:** at every start, when `THIRD_PARTY_LICENSES.txt` sits beside the exe (always, in a release folder), it GETs `api.github.com/repos/Zelkin1/fe-awakening-recomp/releases/latest`. If newer, the menu offers it; accepting downloads the zip and replaces `zakuro.exe` **without any hash check** (`update.rs`). No env var or setting turns the check off.
  2. **Zig 0.17.0** from ziglang.org or a community mirror, SHA-256-pinned, when no C compiler is found.
  3. **Optional, on request:** Real-ESRGAN ncnn (GitHub release) and the BCGone Smooth model (a Google Drive link) for the "AI cleanup" of UI textures, and two Alegreya Sans fonts from google/fonts at a pinned commit: all size- and SHA-256-pinned.
- **Dump:** **Fire Emblem Awakening, Europe only** (`CTR-P-AFEP`, title `000400000009F100`, revision 0), decrypted `.3ds`/`.cci`; encrypted dumps are refused. Optional DLC as a decrypted `.cia`. The USA release (`00040000000A0500`) appears only in a test; the feet mod says outright it is "made for the European release".
- **Where things live:** `%APPDATA%\3dsrecomp` (recompiled code), `%APPDATA%\zakuro` (settings, saves, `mods\000400000009F100\`).

**Why hold:** the owner's dumps are US-only, and the self-updater swaps the exe unverified with no off switch. Revisit if USA (`00040000000A0500`) is supported.

**Couldn't verify:** that `zakuro.exe` equals the pinned upstreams plus the patches (no rebuild); what the WS2_32 imports are used for.

---

### 4. msr2ds: gminustwo/msr2ds v2.3.0 (Metroid: Samus Returns, 3DS)

**Verdict: low-medium (provenance). Add.** The same org as PrimeRecomp (`mprimer`, in the library). GPL-2.0, all shipped recompiler scripts and headers equal tag v2.3.0, every build-tool download is SHA-256-pinned (the Zig pin equals ziglang.org's published hash), the self-update is checked against GitHub's digest and can be turned off, and no game code or data ships. Not low: a one-month-old org, hand-uploaded unsigned builds (no workflows), and about half the commits AI-co-authored.

- **Who:** org `gminustwo` (created 2026-10-24, 18 followers; PrimeRecomp, RondoRecomp, red_two, otherm-recomp). Repo created 2026-10-29, 291 stars, 14 forks, GPL-2.0. Commits mostly by `rengarx` and `fhclimited`, 55 of the last 100 with an AI co-author trailer. Releases uploaded by `rengar-91948` (account from 2026-10-24, the org's creation day). No CI workflows (only issue templates).
- **Releases:** 2.x is the native rebuild (1.x was emulator-based, on the `emu_ver` branch). v2.0.8 to **v2.3.0** (2026-11-23), full releases, Windows/Linux/macOS/Android. `msr2ds-2.3.0-windows-x64.zip`: 8,731,542 bytes, SHA-256 `14222b6cb00355b789619bd60c8e9bc0961a3123e47f2c77f55461df93293ee9` (= GitHub digest). About 2,000 downloads.
- **Package** (35 entries, one top folder `msr-native-2.3.0-windows-x64\`): `msr-native.exe` (4.2 MB, launcher + game runtime), `msr-native-direct.exe` (72 KB, starts the game straight away or the launcher when it isn't built), SDL2, shaderc, libpng, zstd, zlib, the MinGW runtime DLLs, `recomp\` (the recompiler's Python and the AOT runtime headers: **all 19 files equal the tag**), licences, README. **No game code or data**, so `archive` stays default.
- **Imports:** `msr-native.exe` has no network DLL (HTTP goes through System32 `curl.exe`), no registry writes; `CreateProcessW` (curl, tar, the build), `ShellExecuteW`. `msr-native-direct.exe`: kernel32 `CreateProcessW` only. Unsigned.
- **Network:**
  1. **Update check** at each launcher start: `api.github.com/repos/gminustwo/msr2ds/releases?per_page=20`; **Update now** (a click) downloads the zip, **checks its SHA-256 against the release's digest**, swaps the files and restarts. `MSR_UPDATE_URL=off` turns the check off; the entry sets it.
  2. **First build** downloads ~105 MB, each SHA-256-pinned: python.org's Python 3.12.10 embeddable, Zig 0.15.2 (`3a0ed1e8...cb0c`, equal to ziglang.org's index), capstone 5.0.9 from PyPI.
  3. **Discord Rich Presence** (local IPC; area and Metroids left), **on by default**, a switch on the Game tab.
  4. **Bug reports, only when you press Send on the REPORT tab:** GitHub device sign-in (the project's GitHub App, `public_repo` + `gist`), uploads the chosen log as a secret gist and opens an issue; the token stays in memory.
  - No telemetry.
- **Dump:** *Metroid: Samus Returns* **USA** (`CTR-P-A9AE`, title `00040000001BB200`), decrypted `.3ds`, `.cci`, `.cxi` or Azahar's `.zcci`/`.zcxi`; `code.bin` must equal SHA-256 `669090e6...c102c6`. Encrypted dumps and other regions are refused.
- **Where things live:** `user\` beside the exe (else `%LOCALAPPDATA%\msr-native\user`; `MSR_NATIVE_HOME` overrides): saves `native-save\savedata\profile0-2`, settings `msr\settings.ini`, the game path `msr\game-path.txt`, native code `msr\recomp\`, build tools `msr\recomp-kit\`, mods `mods\game`, `mods\textures`, logs `logs\`. `preserve: ["user"]`.
- **Entry:** Play opens `msr-native.exe`; pick the dump on the Game tab, Build the native code (a few minutes), Play. Recompendium hands nothing over.

**Couldn't verify:** that the hand-built exes equal the tagged source; the Python and capstone pins against python.org/PyPI (only Zig was checked); gameplay.

---

### 5. wwhd: ZeldaWWHDRecomp/ZeldaWWHDRecomp v0.5.3 (The Wind Waker HD, Wii U)

**Verdict: low. Add as `wwhd`** (its own tile: `windwaker` is the GameCube BlueWake port of the original game). The most established project of the five: 1,762 stars, 130 forks, about 30 contributors, MPL-2.0, and **every release asset is built and uploaded by GitHub Actions** (`release.yml`) with a `SHA256SUMS.txt` and a VirusTotal report. The setup scripts equal the tag, the one compiler download is pinned to the official llvm-mingw digest, and no game code or data ships.

- **Who:** org `ZeldaWWHDRecomp` (created 2026-10-01, 46 followers), repo created the same day; main developer `lschaupp` (~2,900 commits), then `rhemfur`, `fayep`, `itsarahtonin` and others. Sister repos: the decompilation `ZeldaWWHDDecomp/wwhd` (CC0) and a mod catalogue `ZeldaWWHDMods`. A GitLab CI mirror too.
- **Releases:** v0.5.0 (2026-10-29) to **v0.5.3** (2026-11-27 05:17), plus a rolling `devel-build` prerelease (the entry ignores prereleases). `WindWakerHD-v0.5.3-windows-x86_64.zip`: 78,327,915 bytes, SHA-256 `50316fa55b46697ca0042a8c2b544f2056b3f7561a4f269b7fa401ddd7d5ab48` (= GitHub digest = the release's `SHA256SUMS.txt`). About 2,700 downloads (v0.5.1: 20,000).
- **Package** (1,710 entries, one top folder): `Wind Waker HD.exe` (4.4 MB, the setup window and starter), `portable.txt` (keeps everything in `data\`), `tools\` (python.org 3.14 embeddable, PSF-signed; the installer, recompiler, randomizer and extractor scripts; `wwhd-extract.exe`, `wwhd-rando.exe`), `sdk\` (runtime headers, prebuilt runtime objects and static libraries, SDL3, libusb), `runtime\` (a few sources), licences, README, CHANGELOG. **No game code or data**: the PowerPC code is translated to C and compiled on your PC, so `archive` stays default. The `sdk\decomp\obj` objects are the runtime compiled for the optional decomp build; its `generated_*` objects come from repository files (`cmake/EmbedNpcRecipes.cmake`), not from the game.
- **Source match:** all 15 `tools\installer\` files equal tag v0.5.3 by git blob hash (tag `ee086e3`).
- **Imports:** `Wind Waker HD.exe` has no network DLL, no registry writes; `CreateProcessW` (Python setup, the game), `ShellExecuteW`. Unsigned (not code-signed; CI-built).
- **Network:**
  1. **First setup:** llvm-mingw 20260922 (190 MB) from mstorsjo's GitHub release, SHA-256 `e3ad77d1...7666`, **equal to the official release digest**; it can be removed afterwards. The optional decomp build downloads the decompilation at a pinned commit (tree SHA-256 checked) and PyPI packages.
  2. **Mods tab:** fetches the catalogue `raw.githubusercontent.com/ZeldaWWHDRecomp/ZeldaWWHDMods/main/index.json` (auto-check on by default, setting `mod.catalogue.auto=0` turns it off); mod packages are downloaded only on request and refused unless their SHA-256 matches the catalogue.
  3. **Local only:** an optional editor MCP server bound to 127.0.0.1, and a DSU (cemuhook) motion client.
  - **No update check and no telemetry** found in the Windows code (an `android_telemetry.h` exists for the Android build only).
- **Dump:** The Wind Waker HD **USA** (title `00050000-10143500`), Europe (`-10143600`) or Japan (`-10143400`), **version 0 only (no update)**; setup checks `code\cking.rpx` by SHA-256. As a `.wux`/`.wud` disc image **plus its disc key and the Wii U common key** (a `<image>.key` and `common.key` beside the image are used automatically), or a Cemu `.wua` (no keys; an update inside it is ignored), or an extracted `code\` + `content\` + `meta\` folder (no keys, used in place).
- **Where things live:** all in `data\` beside the exe: the built game, extracted game files, `data\save` (saves), `data\user` (settings, controls, save states, shader caches), `data\captures` (crash logs), `setup-window.log`, the compiler. Nothing in user folders unless you tick "add a shortcut". `preserve: ["data"]`.
- **Entry:** Play starts `Wind Waker HD.exe`: the first time it opens the setup (pick the dump and keys there; about two minutes plus the compiler download), later it starts the game directly. After an update the version differs and the setup offers "Update to this release" (only changed parts are recompiled). Recompendium hands nothing over.

**Couldn't verify:** that the CI-built binaries are exactly the tagged source (no rebuild); what the prebuilt `sdk\` runtime objects contain beyond their names; gameplay.

---

## Part B: MetroFuse, MetroZero, Sacred Stones (two ports), z2rs, Mario Tennis

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each Windows release asset went into its own new, empty folder under `<scratchpad>\audit31\B\<name>\`, with the helper script (a read-only stdlib PE reader, run with `python -I`) kept in a separate folder. Every download was hashed (`Get-FileHash`) and compared with GitHub's asset digest. Archives were listed and extracted with Windows `tar.exe`. Source files were read through the GitHub API. Each main exe/dll was scanned on its own with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats in any); no folder was scanned. The five proposed entries (`B-entries.json`) validate against `src/shared/schema.ts` alone and merged into the catalog (196 + 5), none of their slugs is taken, and a broken copy is rejected.

| Slug | Project | Release | Verdict | Needs | Decision |
|---|---|---|---|---|---|
| mfusion | sweatyeggs69/MetroFuse | v1.10.1 (2026-11-26, CI) | **Low** | Metroid Fusion (USA) GBA, AMTE rev 0, SHA-1 `ca33f434…` | **add** |
| mzm | sweatyeggs69/MetroZero | v1.6.1 (2026-11-26, CI) | **Low** | Metroid: Zero Mission (USA) GBA, BMXE rev 0, SHA-1 `5de8536a…` | **add** |
| fe8 | ft775/fe8-pc-port | v1.34.1 (2026-11-27, by hand) | **Low-medium** (provenance) | Fire Emblem: The Sacred Stones (USA) GBA, BE8E, SHA-1 `c25b145e…` | **add** (chosen over SacredStonesRecomp) |
| (none) | Lordingard/SacredStonesRecomp | v0.1.20 (2026-10-17, by hand) | **Low-medium** (provenance, no licence) | the same ROM + a GBA BIOS (required) | **not proposed**: the decomp port is the better of the two |
| zelda2 | troyedwardsjr/z2rs | v0.6.0 (2026-10-22, CI) | **Low** | Zelda II (USA) NES, No-Intro (body SHA-1 `11333adb...`) | **add** |
| mariotennis | Ieatzcrayonz/MarioTennisRecomp | v0.3.2 (2026-11-21, by hand) | **Low-medium** (provenance) | Mario Tennis (USA) N64, NM8E, SHA-1 `999047f0...` | **add** |

---

### 1. mfusion: sweatyeggs69/MetroFuse v1.10.1 (Metroid Fusion, GBA)

**Verdict: low. Add as `mfusion`.** Not in the catalog yet (only Super Metroid, `smetroid`, and the Prime games are). MIT source, CI-built releases from the tagged commit, no game code in the exe, and its network use is an opt-out update check (it asks before installing, and checks the download's hash) plus opt-in RetroAchievements.

- **What it is:** despite a "recompiled code" comment in `src/game.h`, the repo is a single-game GBA runtime: an ARM7TDMI interpreter (`src/gba/cpu.cpp`), PPU/APU and an HLE BIOS, plus Fusion-specific code written against RAM addresses (16:9 widescreen in `wide_level.cpp`, "Redux Mode" tweaks applied in memory, cheats, auto Morph Ball). The ROM is read at run time. There is no generated or recompiled game code in the repository or the exe, so `archive` stays default.
- **Who:** `sweatyeggs69`, an account from 2020 (13 repos, 5 followers). Repo created 2026-11-10, 21 stars, 112 files, 93 commits by one author, about 66 of them with an AI co-author trailer. MIT (GitHub shows NOASSERTION, but `LICENSE` is the plain MIT text).
- **Releases:** `build.yml` runs on `v*` tags only, builds Windows/macOS/Linux on GitHub-hosted runners, runs the tests, checks that the Windows exe imports only system DLLs, writes `SHA256SUMS.txt` and publishes with `softprops/action-gh-release`. Every asset of v1.7.1 to v1.10.1 was uploaded by `github-actions[bot]`. The v1.10.1 run succeeded for `a0204be` (= the tag). v1.10.0's run failed and left an empty release (no assets).
- **Asset:** `MetroFuse-1.10.1-Windows-x64.exe`, a bare static exe: 4,619,776 bytes, SHA-256 `c41e2978f2c09d6422efae615db7f75962f0e4d900360a65c5da943e4d8567c2` = GitHub's digest = `SHA256SUMS.txt`. Unsigned. Defender: no threats. About 390 downloads.
- **Imports:** WinHTTP (update check, RetroAchievements), `CreateProcessW` (restart after an update), `ShellExecute` (opens links/folders), `CredReadW`/`CredWriteW` (the RetroAchievements token goes to Windows Credential Manager). No registry writes, no sockets beyond WinHTTP.
- **Network:**
  1. **Update check** on start: GET `api.github.com/repos/sweatyeggs69/MetroFuse/releases/latest`. Installing needs a click; the download must match `SHA256SUMS.txt` and GitHub's digest, then the exe is swapped (old one kept as `.old`). Turned off by `updates.check = 0` in `settings.ini` (no env var; `METROFUSE_UPDATE_URL` only overrides the feed). The entry's setup writes that line.
  2. **RetroAchievements** (rcheevos, `retroachievements.org`), only after you sign in.
  3. Nothing else: no telemetry.
- **ROM:** Metroid Fusion (USA), game code AMTE, revision 0, 8 MiB, SHA-1 `ca33f4348c2c05dd330d37b97e2c5a69531dfe87`. Overdumped, trimmed or copier-headered files are fixed in memory and then checked against that hash; other regions and hacks are refused. No BIOS needed (an own BIOS is optional, for the boot logo). A ROM path as the first argument starts it straight away.
- **Saves and settings:** `%APPDATA%\MetroFuse\MetroFuse\` by default (`settings.ini`, `saves\<rom sha1>.sav`, `states\`). With a `portable.txt` beside the exe everything goes to `userdata\` beside it instead; the entry uses that.
- **Proposed entry:** the asset is a versioned bare exe, so a one-line cmd setup (re-run after every update) makes `portable.txt`, writes `userdata\settings.ini` with the update check off (only if none exists), and copies `MetroFuse-*-Windows-x64.exe` to `MetroFuse.exe`. The ROM is passed as the first argument. `preserve`: `userdata`, `portable.txt`.
- **Caveat for the owner:** like `ff7`/`morrowind`, the exe the setup makes isn't the release file by name, so after an update Recompendium may see `MetroFuse.exe` as "changed outside the launcher" (its `memberSha256` fallback compares file names). If that happens, a forced Install puts it right. A small launcher fix (treat a bare-exe release as the exe whatever its name) would remove it.

**Couldn't verify:** that the CI binary is exactly the tagged source (no rebuild); gameplay.

---

### 2. mzm: sweatyeggs69/MetroZero v1.6.1 (Metroid: Zero Mission, GBA)

**Verdict: low. Add as `mzm`.** Not in the catalog. The same author and the same codebase as MetroFuse: the two trees have the same 112 files except the names of six icon/packaging/tool files. Everything in the MetroFuse section applies; only the differences are listed.

- **Repo:** created 2026-11-12, 24 stars, 3 forks, 29 commits (26 with an AI co-author trailer; one outside contributor). MIT (`LICENSE`, the same copyright line as MetroFuse).
- **Releases:** the same `build.yml`. v1.3.1 to v1.6.1, every asset from `github-actions[bot]`; the v1.6.1 run succeeded for `39bd62f` (= the tag).
- **Asset:** `MetroZero-1.6.1-Windows-x64.exe`, 4,621,824 bytes, SHA-256 `11bfcfe6eaa96a5a62cc9532d01aa2fe42a9de72704a120370c4444f63e5f000` = GitHub's digest. Unsigned. Defender: no threats. Imports identical to MetroFuse's (WinHTTP, `CreateProcessW`, `ShellExecute`, `CredReadW`/`CredWriteW`). URLs: only `github.com/sweatyeggs69/MetroZero`, the GitHub API and RetroAchievements.
- **Network:** the same update check (`updates.check = 0` turns it off; `METROZERO_UPDATE_URL` only overrides the feed) and optional RetroAchievements. No telemetry.
- **ROM:** Metroid: Zero Mission (USA), game code BMXE, revision 0, SHA-1 `5de8536afe1f0078ee6fe1089f890e8c7aa0a6e8`. The USA and European prototypes, the European and Japanese releases and iQue are recognised by name and refused.
- **Saves and settings:** `%APPDATA%\MetroZero\MetroZero\`, or `userdata\` with `portable.txt` (the entry uses that).
- **Proposed entry:** as `mfusion`, with `MetroZero-*-Windows-x64.exe` copied to `MetroZero.exe`. The same renamed-exe caveat applies.

**Couldn't verify:** that the CI binary is exactly the tagged source; gameplay.
---

### 3. fe8: Fire Emblem: The Sacred Stones, two ports compared

**Pick: ft775/fe8-pc-port v1.34.1, as `fe8`. Verdict: low-medium (provenance). `archive: false`.** Lordingard/SacredStonesRecomp is also clean as far as I could see (low-medium), but it is the weaker of the two, so no entry is proposed for it. Neither game is in the catalog.

| | ft775/fe8-pc-port | Lordingard/SacredStonesRecomp |
|---|---|---|
| Method | **Decompilation port**: fireemblem8u's C compiled natively, GBA hardware replaced by PC code; no CPU emulation | **Static recompilation** with a gbarecomp fork (mstan's, AI-made) + recomp-ui launcher fork; an interpreter fallback with a self-heal cache |
| Account / repo | account 2026-08-30, 2 repos; repo 2026-10-31, **4 stars**, 11 commits (squashed: one per release), 7,682 files | account 2022, 4 repos; repo 2026-08-18, **33 stars**, 30 commits, 109 files + 2 pinned forks |
| Licence | the port's own files MIT (scoped `LICENSE`); the decompilation itself carries none, like upstream | **none** (all rights reserved); the forks: gbarecomp none, recomp-ui MIT |
| Builds | by hand, unsigned (CI only builds the GBA ROM for decomp progress) | by hand, unsigned, no workflows |
| Activity | 10 releases in 4 weeks, last 2026-11-27; 757 downloads | last release 2026-10-17 (six weeks quiet); about 1,000 downloads of v0.1.20 |
| BIOS | not needed | **a GBA BIOS dump is required** (`hle = false`) |
| Checked | both story routes power-on to credits, compared tick by tick with mGBA on recorded routes (by its own account) | "not exhaustively tested from start to finish" |
| Extras | Reforged Options (all off by default except hold-to-fast-forward and two original-bug fixes): danger zone, HP bars, casual mode, cheats, seeded randomizer, save states, mouse controls; optional FE7/FE6 classes from your own ROMs | save states 1-9, 2-10x fast-forward, rewind, mouse/touch controls, save export |
| Network | opt-out update check (click to install, digest-checked; below) | none outbound; a loopback-only TCP debug server |
| Size | 4 MB zip (6 MB exe + SDL3) | 34 MB zip (75 MB exe) |

**fe8-pc-port in detail**

- **Asset:** `fe8-pc-port-v1.34.1-windows.zip`, 3,975,024 bytes, SHA-256 `3c62784f5e1ef1b772714317c53a3279ea0be26267cbda8b20b5cf3ad1ddba26` = GitHub's digest, uploaded by the owner. One top folder `FE8-PC-Port-v1.34.1-Windows\`: `fe8pc-sdl.exe` (6,242,374 bytes, SHA-256 `f53a6331…` = its `SHA256SUMS.txt`), `SDL3.dll` (`2a021c82…`), `roms\PUT YOUR ROMS HERE.txt`, `README.txt`, licences, `docs\` (PLAYING, CHANGELOG, ACCURACY, CREDITS, PATCH-NOTES). Both binaries unsigned; Defender: no threats (each scanned on its own). Tag `v1.34.1` = `92126c4` = HEAD.
- **Game code:** the exe holds the game's logic, tables, text and event scripts compiled from the decompilation; graphics, maps, music and sound are read from your ROM at start. That is Nintendo's code, so `"archive": false`. (The repository, like fireemblem8u itself, also holds the decomp's extracted assets under `graphics\`, `sound\` and `texts\`.)
- **Imports:** only `KERNEL32` (`CreateProcessA/W`: curl/tar for the updater, and a self-restart when another program holds the memory range it needs, v1.34.1) and `msvcrt`; SDL3 is loaded later. URLs in the exe: only `api.github.com/repos/FT775/fe8-pc-port/releases/latest` and its release-download prefix.
- **Network: the update check** (`port/reforged/reforged_update.c`): with the Updates row on (the default since v1.33.0) one GET per run through Windows' `curl.exe`. A newer release shows "vX.Y.Z is out: Select installs it" on the title screen; only Select downloads the zip (URL must be under this repo's releases), checks its SHA-256 against GitHub's digest, swaps `fe8pc-sdl.exe` and `SDL3.dll` (`.old` kept until the next start) and restarts. **`--set updates=0` turns it off for that run** and the entry passes it; with the row off it never contacts GitHub. No telemetry, no other network code.
- **ROM:** Fire Emblem: The Sacred Stones (USA), 16 MiB, game code BE8E, SHA-1 `c25b145e37456171ada4b0d440bf88a19f4d509f`; hacks, translations and other regions are refused. Looked for in `roms\` (by content), beside the exe, or picked once (path in `%APPDATA%\fe8pc\rom-path.txt`; never copied). Optional: your own FE7 (USA) and FE6 ROMs in `roms\` add their classes.
- **Saves:** mGBA-format 32 KiB `.sav`. For a ROM in `roms\`, the save sits beside the exe under the ROM's name (`FE8.gba` → `FE8.sav`, plus `FE8.sav.reforged` side file, `FE8.sav.state`, `FE8.sav.lock`). A ROM passed on the command line keeps its save next to the ROM, which is why the entry copies the ROM into `roms\FE8.gba` instead of passing it. Settings: `%APPDATA%\fe8pc\reforged-options.txt` (only once changed). Log: `fe8pc-sdl.log` beside the exe.
- **Lure check:** none. A normal zip, no password, no paid tier; the README and the docs are long and specific; the issues are ordinary player reports (a crash fixed in v1.34.1).

**SacredStonesRecomp in detail (not proposed)**

- `SacredStonesRecomp-0.1.20-win64.zip`, 34,451,861 bytes, SHA-256 `1b336e6eee584ff290f219e6a9337a6c8e62775a1b9f81af2a118ffba0680499` = GitHub's digest = its `.sha256` file. Flat zip: `SacredStonesRecomp.exe` (75 MB, MinGW, unsigned; Defender: no threats), MinGW runtime DLLs, `SDL2.dll`, fonts/box art, `game.toml`, `tools\export-windows-saves.ps1` (writes a ZIP of your saves when you ask; read in full, local only).
- The exe is the recompiled game (`archive: false` if it were ever added). Imports: `WS2_32` (a TCP debug server bound to 127.0.0.1 only), `CreateProcess` (the save-export PowerShell), `ShellExecuteW`, comdlg32; no HTTP library. The launcher fork carries recomp-ui's generic "download a portable cmake/clang toolchain" screens (`TechnicallyComputers/retcomm-toolchains`, latest release, unpinned) and the string "Toolchain install is not available in this build"; this prebuilt game doesn't need a compiler, and I did not trace whether those screens can be reached.
- ROM: the same USA SHA-1, plus a GBA BIOS. Saves `saves\SacredStonesRecomp.sav` beside the exe; save states beside the ROM file (so in your ROM folder); settings in several `.ini`/`.cfg`/`.toml` files beside the exe.
- Why not: no licence, a required BIOS, states written next to the ROM, six weeks without a release, and fewer checks than the decomp port.

**Couldn't verify:** that either hand-built exe matches its source; gameplay of either.

---

### 4. zelda2: troyedwardsjr/z2rs v0.6.0 (Zelda II: The Adventure of Link, NES)

**Verdict: low. Add as `zelda2`.** Not in the catalog. MIT, CI-built from the tag, a long-standing account, the most stars of this group, and no network use unless you start online co-op.

- **Who:** `troyedwardsjr`, an account from 2016 (34 repos, 38 followers). Repo created 2026-09-18, **222 stars, 18 forks**, 526 files, 19 commits (history kept as one commit per release, as `PROVENANCE.md` explains). No AI co-author trailers. MIT.
- **What it is:** "clean-room-style", which `PROVENANCE.md` defines plainly: one maintainer works from the CC0 community disassembly (pinned as a submodule, not copied), Data Crystal and nesdev, and the ROM runs in z2rs's own 6502 interpreter, with each routine that has been rewritten in Rust (`ports.toml` lists all 2,960 and their status) running natively instead. No ROM bytes or ROM-derived data are committed; graphics, maps, text and music come from your ROM at run time. So the package keeps the default `archive`.
- **Releases:** `release.yml` builds Linux, macOS (two), Windows and Android on GitHub-hosted runners for each tag and publishes with a `SHA256SUMS` file. Every asset from v0.4.0 to v0.6.0 was uploaded by `github-actions[bot]`; the v0.6.0 run succeeded. Last release 2026-10-22. About 2,500 downloads of the Windows zip.
- **Asset:** `z2rs-0.6.0-x86_64-pc-windows-msvc.zip`, 14,858,032 bytes, SHA-256 `873a9d59e47e729c573f97dfc6428aa1020f318833e73a9908d145268def7851` = GitHub's digest = `SHA256SUMS`. One top folder: `z2rs.exe` (28 MB), `z2rs-launcher.exe` (9 MB, egui), `z2-signal.exe` (the co-op signalling server, 1.9 MB), `HOW-TO-PLAY.txt`, `README.md`, `LEGAL.md`, `LICENSE`. All unsigned; Defender: no threats in any of the three (scanned one at a time).
- **Imports:** `z2rs.exe`: `ws2_32` (`socket`, `connect`, `getaddrinfo`: WebRTC co-op), `iphlpapi`, D3D/OpenGL; no HTTP library, no process creation. `z2rs-launcher.exe`: `CreateProcessW` (starts the game), no network imports.
- **Network:** only online co-op: WebRTC, signalling through `wss://signal.z2rs.com` (the launcher's default; `--signal` or `z2-signal.exe` for your own) and Google's public STUN servers. **No update check** (no GitHub URL in either exe) and no telemetry. Discord Rich Presence through the local Discord app shows your area, levels and lives; `--no-discord` turns it off, and the entry passes it.
- **ROM:** Zelda II (USA), the No-Intro dump, checked by the body without the iNES header: SHA-1 `11333adb723a5975e0ecca3aee8f4747aa8d2d26`, CRC32 `BA322865`. Read in place. Since the published hash is header-less, the entry matches by name and the game checks it. `z2rs.exe --rom <file>` boots straight in.
- **Saves and settings:** `%APPDATA%\z2rs`: `z2-native.json` (all settings and the remembered ROM), battery saves, `savestate<n>.z2snap`, `z2-native.log`.
- **Proposed entry:** Play runs `z2rs.exe --no-discord --rom %ROM%`. The launcher (`z2rs-launcher.exe`, for widescreen, HD packs, co-op and the randomizer) takes no arguments, so it is mentioned in the notes rather than used as the exe; both share the settings file.

**Couldn't verify:** that the CI binaries are exactly the tagged source; what the signalling server logs; gameplay.

---

### 5. mariotennis: Ieatzcrayonz/MarioTennisRecomp v0.3.2 (Mario Tennis, N64)

**Verdict: low-medium (provenance). Add as `mariotennis`.** Not in the catalog. The code side is clean: GPL-3.0 source on the Zelda64Recomp frontend, no network code at all, and no game code in the package (it recompiles from your ROM at start). What keeps it from Low is the publisher: a five-week-old account, hand-built and hand-uploaded releases, no CI.

- **Who:** `Ieatzcrayonz`, created 2026-10-18, 2 repos (the other, `RuffNSnooker`, created 2026-11-14, 0 stars), 0 followers. Repo created 2026-11-07, 19 stars, 5 forks, 338 files, 14 commits, **all with an AI co-author trailer**. GPL-3.0. No workflows.
- **Releases:** v0.1.1 to v0.3.2 (2026-11-08 to 11-21), each with one asset uploaded by the owner. The release body states the zip's SHA-256. Tag `v0.3.2` is an annotated tag. About 640 downloads of v0.3.2.
- **Asset:** `MarioTennisRecompiled-Windows.zip`, 30,256,752 bytes, SHA-256 `88c07b55ef5d07eb1054f54676fa5ebfd7f11c5b54829146aa783e7e2dd47c38` = GitHub's digest = the release note. One top folder `MarioTennisRecompiled\`: `MarioTennisRecompiled.exe` (13.5 MB, unsigned), `librashader.dll` (CRT shaders), `SDL2.dll`, `dxcompiler.dll`/`dxil.dll`, RmlUi `assets\` (fonts, menus, splash art), `slang-shaders\` (101 shader files), `recompcontrollerdb.txt`, `README.txt`, licences. Defender: no threats in the exe or `librashader.dll` (scanned one at a time).
- **No game code:** the README's build steps say the release build "needs no generated code": the exe runs N64Recomp's translation of the game's code (and its audio microcode) from your ROM at start, about half a second. The exe carries the log line "[mt] live recompiled %zu functions (%zu KiB native code)" and only the symbol names (`func_8003…`) from `syms\`, its 13.5 MB size fits that (prebuilt N64Recomp ports with the game compiled in are much larger), and the repo has no generated sources. So the default `archive` stays.
- **Imports:** SDL2, D3D12/DXGI, `ShellExecuteW` (opens folders/links), `dbghelp` (crash dumps), the MSVC runtime. **No socket, HTTP or process-creation imports.** URLs: only font credits. No update check, no telemetry.
- **Needs** the Visual C++ 2015-2022 x64 runtime (`MSVCP140.dll` is imported and not in the zip) and a D3D12 or Vulkan GPU.
- **ROM:** Mario Tennis (USA), game code NM8E, `.z64`, SHA-1 `999047f07cec931ffbdcc7b33b8502ef602807ee` (the code checks XXH3-64 `4E535EA5C4BB222F`). Game id `mt.n64.us`, so the frontend keeps the ROM as `mt.n64.us.z64`; the entry copies it there, as the Banjo and Goemon entries do.
- **Saves and settings:** `%LOCALAPPDATA%\MarioTennisRecompiled` (`graphics.json`, `general.json`, `controls.json`, `sound.json`, `saves\`). Mods are off (`mod_game_id` empty).
- **Lure check:** none. Normal zip, source for every part, no password or paid tier.

**Couldn't verify:** that the hand-built exe matches the tagged source (no reproducible build); that no recompiled game code is inside the exe (beyond the string, the size and the build notes); gameplay.

---

## Part C: Red Two, ReKHCoM, and re-checks of SkyPC, BlueOrb and the Obi-Wan PC port

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each release asset went into its own new, empty folder under `<scratchpad>\audit31\C\<name>\`, with helper scripts kept in a separate folder. Every download was hashed (`Get-FileHash`) and compared with GitHub's asset digest. Archives were listed and extracted with Windows `tar.exe`. PE imports and URL strings were read by a read-only stdlib Python script (`python -I`), signatures with `Get-AuthenticodeSignature`, and source files through the GitHub API at the release tag. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` was run on each main exe on its own.

| Slug | Project | Release | Verdict | Needs | Decision |
|---|---|---|---|---|---|
| rogueleader | gminustwo/red_two | v1.4 (2026-11-26) | **Low-medium (provenance; ships recompiled game code)** | Rogue Leader GameCube **USA rev 0** (`GSWE64`), .iso/.gcm/.rvz/.wia | **add**, `archive: false`, in-app update check off |
| khcom | MatyMeatBoy/ReKHCoM | v2.10 (2026-11-25; v2.11-v2.14 are prereleases) | **Low-medium (provenance; bundles game artwork)** | KH: Chain of Memories GBA **USA** (`B8CE`), SHA-1 `10729bd8...6657aa48` (EU/JP also work) | **add**, `archive: false` |
| (none) | AiODillen/SkyPC | v0.5.1-alpha (unchanged) | low-medium (as group 28) | PMD Explorers of Sky **Europe only** (C2SP) | **still held**: USA dump still not accepted |
| (none) | Louka2b/BlueOrb | rolling `latest` (rebuilt 2026-11-28 00:55, CI) | medium (as group 28) | Alpha Sapphire USA Rev 2 | **still skipped**: no licence, unpinned upstream, silent self-update unchanged |
| (none) | The128ReBits/obiwan-pc-port | v0.2.1 (unchanged) | low-medium (as group 28) | Obi-Wan Xbox USA | **still held**: no change since 2026-11-26 |

---

### 1. rogueleader: gminustwo/red_two v1.4 (Star Wars Rogue Squadron II: Rogue Leader, GameCube)

**Verdict: low-medium (provenance; ships recompiled game code). Add it, with `"archive": false`.** The source is public (MIT), the network code is all in that source, the exe's imports and URLs match it, and the in-app updater only installs when clicked and checks the download against the release's `SHA256SUMS.txt`. What keeps it from Low: the builds are made and uploaded by hand (no CI), nothing is signed, the account behind it is a month old, and the history is almost entirely AI-co-authored. **The Windows zip contains the game's code in recompiled form** (the README says so), so the build must not go to the archive repo.

**Owner and repo.**
- `gminustwo` is a GitHub **organization** created 2026-10-24, 18 followers, 7 public repos. It also publishes **`primerecomp`, which is already in the catalog**, plus msr2ds (291 stars), RondoRecomp, otherm-recomp and minustwo. Releases are uploaded by the member account `rengar-91948` (created 2026-10-24, 0 public repos), the same person who authors the commits ("rengar"). Patreon/Ko-fi/Buy Me a Coffee links and a Discord server.
- `red_two` was created 2026-11-15 (history from 2026-11-07), **265 stars, 16 forks, 16 open issues**, about 120 commits by rengar plus 2 outside contributions; 89 of the latest 100 commits carry an AI co-author trailer. MIT. 151 files: the recompiler (`src/recompiler`, PowerPC to C++, no symbols needed), the runtime (`src/runtime`, 55 files), 39 patches to Aurora (encounter/aurora, the renderer), `config/GSWE64` (function names and splits), tools. No game data in the repo.
- **No GitHub Actions** (0 workflows). `tools/make_release_win.ps1` packs a local build. It credits ZeDctr's "Red Two Plus" fork for several features.

**Releases.** v1.0 (2026-11-18) to **v1.4** (2026-11-26), all full releases, each with a `SHA256SUMS.txt`, all uploaded by `rengar-91948`. Tag v1.4 = `3e6b9cd` = HEAD. About 10,000 Windows downloads in total.

| Asset | Bytes | SHA-256 (= GitHub digest, = SHA256SUMS.txt) |
|---|---|---|
| `RedTwo-v1.4-windows-x64.zip` | 80,546,799 | `df2f6872d5c7382c3f516a330901cf42a9df8ddc792eab2c93e9670558380ded` |
| AppImage, macOS zip, Android APK | | not downloaded |

**What's in the zip** (17 files, one top folder `Red Two\`):
- **`red_two.exe`** (54.8 MB, unsigned): the runtime **with the game's recompiled code linked in**, and `red_two.pdb` (174 MB of symbols);
- `initial_pipeline_cache.db` (37 MB, a starter shader list);
- `webgpu_dawn.dll`, `dxcompiler.dll`, `dxil.dll`, `SDL3.dll`, `libpng16.dll`, `zlib1.dll` (unsigned) and the MSVC runtime DLLs;
- `README.txt`, `LICENSE.txt`, `THIRD_PARTY_NOTICES.txt`, and `user\README.txt` (the portable data folder).
- No disc data (textures, audio, movies are read from your disc at run time).

**`red_two.exe` imports and strings.** WinHTTP (update check and RetroAchievements), WS2_32 (the RetroAchievements browser sign-in on 127.0.0.1), `CreateProcessW` (restart after an update), `ShellExecuteW` (opens pages and folders), `dbghelp`, and ADVAPI32 without any registry writes. URLs: `api.github.com/repos/gminustwo/red_two/releases/latest`, the release pages, `retroachievements.org` (`dorequest.php`, media), the Discord invite, ImGui's FAQ. Nothing else. Defender: no threats.

**Network** (`src/runtime/update.cpp`, `http.cpp`, `achievements.cpp`, `ra_web_login.cpp`, `discord.cpp`):
1. **Update check, on by default.** At start it GETs GitHub's `releases/latest` and, if newer, offers it at the top of the menu's GAME tab. **Install happens only when you click it**: it downloads the `*-windows-x64.zip` and `SHA256SUMS.txt`, refuses a mismatch, unpacks everything except the `user` folder into `update\new\`, swaps files (old ones renamed `.old`, rolled back on failure) and restarts. The checksum comes from the same release, so it only proves the zip is the one published. **Turn the check off with `check_updates=0`** in `user\settings.ini` (GAME > Check for updates), or with the env override `R2_SET=check_updates=0`, which the entry sets.
2. **RetroAchievements** (rcheevos, softcore only): only after you sign in. The sign-in page is served by Red Two itself on `127.0.0.1` at a random port with a 128-bit secret path and Host/Origin checks; only the login token is stored.
3. **Discord Rich Presence:** local IPC to the Discord app only, on by default; GAME > Discord Rich Presence turns it off.
4. No telemetry and no crash upload found. Session logs stay local.

**Dump.** Your own disc of *Star Wars: Rogue Squadron II: Rogue Leader*, **GameCube USA, `GSWE64`, revision 0** (`main.cpp` refuses other regions and revisions by the disc header). Formats: `.iso`, `.gcm`, `.rvz`, `.wia`. The disc is read live, not extracted. `--disc "<path>"` overrides for one start; otherwise it uses the remembered `disc_path` or asks on its launcher page.

**Where things live:** all in `user\` beside `red_two.exe` (portable because the zip ships that folder): `settings.ini`, `input.json` (controls), `saves\GSWE64_A.raw` (memory card; Dolphin/Nintendont `.raw` cards drop in), `states\`, `logs\`, `textures\GSWE64\` (Dolphin-format packs), `codes.ini`, the shader cache, `updated-from.txt`. An install without `user\` falls back to `%APPDATA%\Red Two`.

**Proposed entry (`rogueleader`):**
- **Install:** `^RedTwo-v[\d.]+-windows-x64\.zip$`, single top folder unwrapped; `archive: false`; `preserve: ["user"]`.
- **Launch:** `red_two.exe --disc %ROM%`, with `R2_SET=check_updates=0` (no in-app updater; Recompendium updates it). Red Two opens on its own settings launcher first (Start game, or turn off "Show launcher at start").
- **ROM:** `GSWE64`, revision 0.
- **Validation:** see the end of this file.

**Couldn't verify:**
- that `red_two.exe` was built from tag v1.4 (hand-built, no reproducible build; imports and strings match the source);
- the prebuilt Dawn, DXC, SDL3 against upstream;
- the AppImage, macOS and Android builds;
- gameplay (nothing was run).

---

### 2. khcom: MatyMeatBoy/ReKHCoM v2.10 (Kingdom Hearts: Chain of Memories, GBA)

**Verdict: low-medium (provenance; bundles game artwork). Add it, with `"archive": false`.** It is a native port built on Pheenoh's matching decompilation (`Pheenoh/khcom`, CC0), the source is public, the package has no update check, and every network feature is opt-in. What keeps it from Low: the builds are made and uploaded by hand, nothing is signed, releases come several times a day, and **the zip (and the public repository) carries Square Enix artwork and 199 images of the game's scenes**, which is also why the entry gets `archive: false`.

**Owner and repo.**
- `MatyMeatBoy`: account from 2022-06-26, 16 followers, 37 public repos.
- `ReKHCoM`: created 2026-10-12, **93 stars, 11 forks**, 3 open issues, pushed 2026-11-27. Licence **CC0-1.0** (the decomp's). 3,401 files (470 MB, mostly screenshots, HD art and console ports): the decompiled game (`src/`, 269 C units), `port/` (the platform layer: software PPU, m4a audio, BIOS, DMA, input, widescreen renderer), `port/decompui` (the ImGui launcher), and PS4/PS5/Switch/Vita/Android/Anbernic/web ports. Contributors: Pheenoh (3,167 commits, the decomp's history) and MatyMeatBoy (2,270), plus three small ones. No AI co-author trailers in the latest 100 commits, though the package's HD images carry C2PA "trained algorithmic media" (AI-generated) markers.
- The only workflow is GitHub Pages (the browser edition). No release CI.

**Releases.** Many per day, all uploaded by the owner, each with a `SHA256SUMS-<tag>.txt`. **v2.10** (2026-11-25) is the latest full release; v2.11 to v2.14 (2026-11-26/27) are prereleases, and device-specific prereleases are tagged `ga36-*` / `r36s-*`. Tag v2.10 = `0785b4d`. (The README still says "v2.2.5"; it lags the tags.)

| Asset | Bytes | SHA-256 (= GitHub digest) |
|---|---|---|
| `ReKHCoM-v2.10-windows-x86-x64.zip` | 81,920,640 | `245c730cdac63634aff4ce53675c678e8b0650a31743f6d92bc0fcc22c0824d3` |
| Linux, Android, PS4, PS5, Switch, Vita, Anbernic builds | | not downloaded |

**What's in the zip** (357 entries, flat, no top folder):
- `ReKHCoM.exe` (17 MB, unsigned): the launcher;
- `bin\khcom_eu.exe`, `khcom_us.exe`, `khcom_jp.exe` (28-30 MB each, unsigned, 32-bit): **the decompiled game compiled for each cartridge**, and `bin64\rekhcom64.exe` + `guest-eu/us/jp.bin` (the same game code as a guest image for a 64-bit host);
- `SDL3.dll` (twice), `README.md`, `CHANGELOG.md`, `LICENSE.md`, ImGui/rcheevos licences, an empty `roms\`;
- `assets\`: **`boxart.jpg`, `logo.png` and the icon are Square Enix artwork** (`assets\NOTICE.md` says so), **`gallery\gba\` holds 199 scene images from the game**, `hd\title\` 126 redrawn HD title images, achievement badges, two fan-made fonts.
- No ROM. Game data (graphics, sound, text) is read from your cartridge dump at run time.

**Imports and strings.**
- `ReKHCoM.exe`: WinHTTP + CRYPT32 + bcrypt (RetroAchievements), `CreateProcessW` (starts the game and waits hidden), `ShellExecuteW`, comdlg32 (file picker), Media Foundation (HD movie import). URLs: `retroachievements.org`, the repo and its "new issue" page, the Steam store page of KH HD 1.5+2.5 ReMIX (for the optional HD import), a fan project credit. No update URL.
- `khcom_us.exe`: WinHTTP (RetroAchievements), WS2_32 UDP (`socket`/`sendto`/`recvfrom`: the network link cable), `CreateProcessA`, Media Foundation. Discord image URLs on `raw.githubusercontent.com`.
- `rekhcom64.exe`: WS2_32 UDP, no HTTP.
- No registry writes. Defender: no threats in `ReKHCoM.exe` or `khcom_us.exe`.

**Network** (all opt-in):
1. **No update check** in the Windows build (no GitHub API string; only the PS5 build has an updater).
2. **RetroAchievements:** the EU set is also tracked offline without an account; unlocks go to retroachievements.org only after you sign in in the launcher (the token is cached locally).
3. **Discord Rich Presence:** local named pipe only.
4. **Network link cable (alpha):** only when chosen in the launcher's lobby or set with `KHCOM_NETLINK` / `netlink.cfg`: direct UDP host/join, a relay by room code, Steam P2P rooms (needs a `steam_api.dll` the zip does not ship), and a preset beta lobby at a raw IP (`45.8.207.150:47800`). A host binds UDP on all interfaces.
5. **"Report a problem"** opens a pre-filled GitHub issue in your browser with the tail of `kh_com.log` (your profile path replaced by `%USERPROFILE%`); nothing is sent unless you submit it.

**Dump.** Your own GBA cartridge dump: **USA `B8CE`, SHA-1 `10729bd884f8fdca7a310b6d606c52e46657aa48`** (Europe `B8CP` `8db73586...` and Japan `B8CJ` `59ec0a0a...` also work, each with its own exe and save). The launcher checks the SHA-1 and keeps installed dumps as `roms\<code>.gba`; it then starts `bin\khcom_us.exe --data-dir <folder> --rom roms\B8CE.gba` and waits hidden.

**Where things live (the game folder):** `kh_com.ini` (settings, shared by launcher and game; `kh_com_bank*.ini` for other banks), `decompui.ini`, saves `kh_com_us.sav` (`kh_com.sav` EU, `kh_com_jp.sav`), `backups\`, `kh_com.log`, `netlink.cfg`, `hd\` (the optional HD import from your own KH 1.5+2.5 ReMIX), `roms\`. The package ships none of these, so unzipping a new version over the old keeps them.

**Proposed entry (`khcom`):**
- **Install:** `^ReKHCoM-v[\d.]+-windows-x86(-x64)?\.zip$`, `releaseTag ^v\d+\.\d+(\.\d+)?$` (skips the device tags), full releases only; `archive: false`.
- **Launch:** `ReKHCoM.exe` (the launcher; press Play). The ROM is copied to `roms\B8CE.gba`, which the launcher finds as installed.
- **Preserve:** `roms`, `hd`, `backups`, the ini files, the three saves and `netlink.cfg`.
- **Validation:** see the end of this file.

**Couldn't verify:**
- that the exes were built from tag v2.10 (hand-built; imports and strings match the source);
- whether the game exes embed anything generated from the author's dump at configure time (the README says asset glue and text are generated from the dump; the release packer uses a fixed "ROM-free" file list);
- the console and mobile builds, the relay/lobby server;
- gameplay (nothing was run).

---
### 3-5. Re-checks of group 28's held and skipped projects

Each was checked for releases and commits since the group 28 audit (2026-11-27 morning, UTC), through the GitHub API. Only what changed was looked at.

**SkyPC (AiODillen/SkyPC): still held. It still accepts only the Europe dump.**
- No new release: the newest is still **v0.5.1-alpha** (2026-11-27 14:14, prerelease), the build group 28 audited, with the same asset digests.
- 7 commits after the tag (to `2969064`, 2026-11-28 00:52): menu styles, talk-box layout, the "show both screens" seam, and docs. None touches ROM support.
- `common/src/known_roms.cpp` at HEAD still lists a single dump: **Europe `C2SP`, SHA-1 `c838a5ad...a189c139`**. A USA cartridge (`C2SE`) is still refused. Revisit when a release adds the USA SHA-1.

**BlueOrb (Louka2b/BlueOrb): still skipped (medium).**
- The rolling `latest` was rebuilt by CI at 2026-11-28 00:55 from `af88e47` (new `BlueOrb-Windows-x64.exe`, 24,602,112 bytes, digest `76709adc...6c8507`; not downloaded, since nothing that caused the skip changed).
- The 2 new commits change only `tools/blueorb/src/zakuro_coop.rs` and `enhancer.rs` (co-op overworld tracking, NPC sync).
- Still **no licence file**; `ci.yml` still deletes and recreates the single `latest` release on every push; `standalone.rs` (unchanged) still clones `fearkov/3dsrecomp` and `fearkov/zakuro` unpinned; the auto-update code is unchanged (on by default). Revisit when it has versioned releases, pinned dependencies, a licence and an update you have to agree to.

**Star Wars: Obi-Wan PC port (The128ReBits/obiwan-pc-port): still held.**
- No commits since 2026-11-26 16:28 and no new release: v0.2.1's only asset is the same `Instalar-Obi-Wan.exe` (digest `ee2027a0...a649fc9`).
- The reasons stand: a GUI-only installer with no headless mode, an elevated system-wide Visual Studio 2022 Build Tools install, shortcuts and an uninstall entry outside Recompendium, and development paused.

---
**Validation.** `C-entries.json` (`rogueleader`, `khcom`) was parsed with `CatalogGame` from `src/shared/schema.ts` (`npx tsx`, from the repo root ): both entries are valid, neither slug is in the catalog, the catalog with both merged in passes `Catalog`, and a deliberately broken copy is rejected. The asset regexes match `RedTwo-v1.4-windows-x64.zip` and `ReKHCoM-v2.10-windows-x86-x64.zip`.

---

# Part D

| Project | Game | Verdict | Decision | Slug |
| --- | --- | --- | --- | --- |
| sweatyeggs69/SuperSaga v1.7.1 | Mario & Luigi: Superstar Saga (GBA) | low | add | `supersaga` |
| rafael-fj/mtf-recompiled v1.0.1 | Mario Tennis Fever (Switch 2) | low-medium | add | `mtf-s2` |

## supersaga: sweatyeggs69/SuperSaga v1.7.1 (new entry)

**Verdict: low. Add as `supersaga`.** Not in the catalog yet. Despite the "recompiled" wording in one source comment, this is a single-game GBA emulator: an ARM7TDMI interpreter (`src/gba/cpu.cpp`), PPU, APU and an HLE BIOS, wrapped in an SDL3 + Dear ImGui front end with widescreen, save states, rewind, cheats and RetroAchievements (rcheevos). It runs your own ROM; nothing of the game is in the repository or the exe.

- **Who:** sweatyeggs69, an account from 2020 with 13 public repositories. Repository created 2026-11-11; 1 star, 0 forks, 31 commits, 12 releases (1.0 to 1.7.1 in two weeks). MIT. Written with AI help: 29 of 31 commits carry a `Co-Authored-By: Claude` trailer. One outside issue (a feature request).
- **Releases:** every asset uploaded by `github-actions[bot]` (`.github/workflows/build.yml`), with a `SHA256SUMS.txt` and the project's own `recomplauncher.json`. About 2,100 downloads of the Windows builds in total.
- **Package:** a bare program, `SuperSaga-1.7.1-Windows-x64.exe`, 4,697,088 bytes, SHA-256 `ad9e7227…59336fb`, equal to GitHub's digest. Defender: no threats. It embeds only fonts (DM Sans, Lucide icons) and the project's own logo/icon (`cmake/embed.cmake`); no ROM-derived data. So the entry keeps the default `archive`.
- **Network** (imports `winhttp.dll`; URLs in the exe are GitHub, retroachievements.org and library homepages):
  - `src/update/updater.cpp`: on start, one GET to `api.github.com/repos/sweatyeggs69/SuperSaga/releases/latest`; it can download and install a new exe, but only after you press Install. No env var turns it off (`SUPERSAGA_UPDATE_URL` only redirects it); the settings key `updates.check = 0` in `settings.ini` does (`update_ui.cpp`). The entry's one-time setup writes that key.
  - `src/app/achievements.cpp`: RetroAchievements, only after you sign in (the password goes to retroachievements.org and is not stored).
- **Input:** Mario & Luigi: Superstar Saga (USA), game code `A88E`, revision 0, 16 MiB, SHA-1 `7c303cdde5061ee329296948060b875cb50ba410` (`src/game.h`). Headered, trimmed, overdumped or header-fixed copies of that dump are cleaned in memory; other regions, revisions and hacks are refused. No BIOS needed (an optional real BIOS only adds the boot intro). The ROM is read where it is, never copied or changed.
- **ROM hand-over:** `--game <rom>` verifies the ROM and boots straight into the game (skipping SuperSaga's own title card); the entry passes it. (`--prepare --game <rom>` is the setup mode its own launcher manifest uses; not needed here.)
- **Data:** by default `%APPDATA%\SuperSaga\SuperSaga\`. With an empty `portable.txt` beside the exe, everything goes to `userdata\` beside it instead: `settings.ini`, `saves\<sha1>.sav` (8 KiB), `states\<sha1>\` (10 slots), `retroachievements\`. A `.sav` next to the ROM is copied in on first run; saves from RetroArch, mGBA and VBA-M can be imported.
- **How the entry installs it:** the release is a versioned bare exe, so a one-time setup (hidden `cmd.exe` one-liner) copies `SuperSaga-*-Windows-x64.exe` to `SuperSaga.exe`, creates `portable.txt` and `userdata\`, and writes `userdata\settings.ini` with `updates.check = 0` only when that file does not exist yet. After each update the launcher re-runs the setup (its marker), which refreshes `SuperSaga.exe` and leaves the settings alone. `fingerprintPath` is `portable.txt` (a file that never changes): fingerprinting `SuperSaga.exe` would flag every update as "changed outside the launcher", because the setup copies the new exe in after the install is recorded.

**Couldn't verify:** that the CI-built exe is exactly the tagged source (no rebuild); the setup one-liner and the `--game` hand-over in the real launcher (nothing was run); gameplay and accuracy of the interpreter.

## mtf-s2: rafael-fj/mtf-recompiled v1.0.1 (new entry)

**Verdict: low-medium. Add as `mtf-s2`.** Not in the catalog yet. A static recompilation of Mario Tennis Fever (Switch 2): the release is a self-contained build kit (lifter, shader translator, toolchain) plus a prebuilt runtime; the game's code is lifted and compiled on your PC from your dump, as with ReLink/Hookshot.

- **Who:** rafael-fj, an account from 2017 with 7 public repositories and 2 followers. Repository created 2026-11-15; 22 stars, 2 forks, over 100 commits since 2026-11-22, 11 releases, about 3,000 downloads of the Windows zip. Licence shown as NOASSERTION; README and LICENSE say MIT for the project's own code. It descends from kayochiaradia/mtf-recomp 0.1.0 (MIT), which now returns 404. The README says it was built with AI assistance (no co-author trailers in the commits). 22 issues, most from outside users (crashes, AMD rendering, a fixed install failure).
- **Releases:** v1.0.1's assets were uploaded by `github-actions[bot]` (`.github/workflows/release.yml`); v1.0.0, v0.1.8's zip and v0.1.7 were uploaded by hand. The workflow builds `MTF-Recomp-Setup.exe` (PyInstaller) and the runtime from the tag, but copies `bin\`, `deps\`, `llvm\` and `python\` out of the **previous release's zip**, so that part goes back to hand-uploaded builds.
  - `llvm\`: all 3,571 files are byte-identical to the official llvm-mingw 20261104 ucrt-x86_64 (mstorsjo release by `github-actions[bot]`, SHA-256 `552191b5…fc1b40f`), a trimmed subset.
  - Not verified: `python\` (Python 3.14 with capstone, numpy, Pillow, cryptography wheels), `bin\xlate\` (the .NET 10 shader translator `dmsh_xlate`, Ryujinx-derived; its source is built by `tools/build_xlate.py`), `bin\ninja.exe`, and the `deps\` DLLs (SDL3, libvpx, Opus, zstd, Vulkan loader).
  - The runtime `deps\bin\mtf-recomp.exe` was rebuilt for this tag: it reports 1.0.1 and differs from v1.0.0's.
- **Package:** `MTF-Recomp-v1.0.1-Windows-x64.zip`, 208,805,844 bytes, SHA-256 `0ea06ec4…c92f398`, equal to GitHub's digest. 6,440 files under one top folder: `MTF-Recomp-Setup.exe` + `_internal\`, `recomp\` (Python lifter), `runtime\` (C source), `profiles\0400D4201C6EA000\` (patches, shader answer tables, cheats), `tools\`, `bin\`, `deps\`, `llvm\`, `python\`, `recomplauncher.json`. Defender: `mtf-recomp.exe`, `mtf-updater.exe`, `MTF-Recomp-Setup.exe` and `dmsh_xlate.exe` no threats.
- **No game code or data in the release.** The workflow runs `tools/check_content.py`; the runtime exe only names `mtf-game.dll`, which the setup compiles locally. So the entry keeps the default `archive`. (The separate `MTF-Runtime-v*-Windows-x64.zip` is a fast runtime-only update for an existing install and isn't used.)
- **Network:**
  - `runtime/update_check.c`: one GET to `api.github.com/repos/rafael-fj/mtf-recompiled/releases/latest` on start; `MTF_UPDATE_CHECK=0` turns it off (env wins over `mtf.ini`), and the entry sets it, as the project's own manifest does. The self-updater (`mtf-updater.exe`) only runs from that notice, after you confirm.
  - **Browser Remote Play** (`runtime/stream_host.c`, `stream_webrtc.cpp`): off by default; it starts only from the buttons in F1 > Multiplayer (`runtime/ui/menu.cpp`), nothing starts it on its own.
    - *Local Host* listens on TCP 11455 (or a random port if taken) on **all interfaces**, serving an HTTP page and a WebSocket with the video, audio and controller input. A random 6-character room code (from 32 letters and digits, `BCryptGenRandom`) is checked on incoming connections (`?code=`). Plain HTTP, no TLS; reachable by anyone on the LAN who has the code, and from the internet only if you forward the port. Windows Firewall will likely ask on first use.
    - *Cloudflare* and *WebRTC* bind to 127.0.0.1 and run `cloudflared.exe` (found on PATH, beside the exe or in Program Files) for a `trycloudflare.com` quick tunnel; there the random tunnel URL is the only secret (the code isn't checked). WebRTC uses `stun:stun.l.google.com:19302`.
    - *Install Cloudflare* downloads `cloudflared-windows-amd64.exe` from cloudflare/cloudflared's latest GitHub release with `curl.exe`, with no hash check, beside the game.
  - `runtime/ldn.c`: local wireless (Link Play) over UDP broadcast on the LAN, bound only when the game opens or scans for a session; `MTF_NET=offline` turns it off.
  - Setup: no downloads in `--prepare` (DLSS from NVIDIA's GitHub only with `--dlss`, which `--prepare` doesn't pass).
- **Input:** Mario Tennis Fever for Switch 2, title `0400D4201C6EA000`, with Update 1.1.1 (`v327680`, build ID `104bce6874603701`), as a `.nup` holding the base game and the update, or a folder with the update's `exefs\` + `romfs\`. **No keys** (`prod.keys` + firmware are only an optional source of the system fonts).
- **Build (`installer/steps.py`):** check, extract (into `game\`, kept so later rebuilds need no dump), lift (110k ARM64 functions to C), capture, lift NRO, shaders, build `mtf-game.dll` with llvm-mingw against the prebuilt runtime, finish (writes `mtf.ini`, creates `profile\`). Needs about 7 GB in the install folder plus 2 GB temp (`temp\` in the release folder). The entry runs it as the dump's setup: `MTF-Recomp-Setup.exe --prepare --game <dump>`, until `mtf-recomp.exe` exists in the game folder.
- **Data:** all beside the exe: saves `profile\`, settings `mtf.ini`, log `logs\mtf.log`, shaders `shaders\`, state `mtf-install.json`; all preserved.
- **Updates:** a new zip replaces the tools but not the built game (Recompendium only re-runs game-level setups after an update), so the entry's `afterUpdate` says to run `MTF-Recomp-Setup.exe --prepare` (or delete `mtf-recomp.exe` and press Play).
- **State:** feature-complete by the author's account (Adventure, Tournament, local multiplayer); NVIDIA is the tested path, AMD plays with a missing effect; open crash and camera issues.

**Couldn't verify:** the reused `python\`, `bin\xlate\` and `deps\` binaries against their sources; that the CI runtime is exactly the tagged source; that the PyInstaller setup runs hidden and reports progress under Recompendium (it is built `--windowed`); the build itself and gameplay.

---

# Part E: Echoes of Wisdom (ReTri vs TriRod), Cruis'n Blast

| Project | Verdict | Decision | Slug |
|---|---|---|---|
| peiikai/ReTri v0.1.2 (Echoes of Wisdom) | low | add | `eow` |
| Azrapha3l/trirod v0.4.3 (Echoes of Wisdom) | medium | skip (alternative only) | - |
| darkuni/cruisn-blast-recomp v1.4 (Cruis'n Blast) | low-medium | add | `cruisn-blast` |

Static analysis only: nothing downloaded was run, loaded or installed. Each Windows zip went into its own empty folder under `<scratchpad>\audit31\E\`, matched GitHub's asset digest, was listed/extracted with Windows `tar.exe`, and its main exe was scanned with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats). Source read from shallow clones.

## eow: peiikai/ReTri v0.1.2 (new entry, chosen over TriRod)

**Verdict: low. Add as `eow`.** ReTri is the Echoes of Wisdom port by Peiikai, the author of LAS Recomp (already in the catalog as `las`), and shares LAS Recomp's code base.

- **Who:** peiikai (account from 2026-10-08, 71 followers; LAS Recomp author). Repo created 2026-11-10, 25 stars, MIT. Every commit on the first page (100) is by Peiikai. The README states it was written almost entirely with AI (Claude Code), directed and tested by the author.
- **Releases:** v0.1.0 (2026-11-24), v0.1.1 (11-26), v0.1.2 (11-27), plus `nightly` and `test-*` prereleases. Every asset uploaded by `github-actions[bot]` (`release.yml`, `nightly.yml`; Windows built on `windows-2022`). About 2,000 Windows downloads across the three betas. Update manifests (`update-windows-x64.txt`) are signed (Monocypher, key in a CI secret).
- **Package:** `ReTri-v0.1.2-windows-x64.zip`, 76.6 MB, SHA-256 `73c2daf0…dabf7a4d5`, equal to GitHub's digest. One top-level folder `ReTri\` (334 entries): `eowrecomp.exe` (7.3 MB, unsigned), `gamelib-src\` (headers), `zig\` (Zig 0.17.0 compiler, 190 MB exe, same size as in other LAS-derived ports), SDL3, shaderc, FFmpeg (LGPL), GCC runtime, OFL/free fonts, `recomplauncher.json`. **No game code, assets or shader binaries**: the game code is generated (`lasgen`, built into the exe) and compiled locally with the bundled Zig from the user's files. Default `archive` kept.
- **Network:** the only remote URLs in the exe are `api.github.com/repos/peiikai/ReTri/releases?per_page=100` and the repo's release download/tag pages: a once-per-launch update check run through `System32\curl.exe` (`runtime/update.cpp`, `ui/launcher.mm`), with a signed self-updater. `LARECOMP_NO_UPDATE_CHECK=1` (or `--no-update-check`) turns it off; the entry sets it. `WS2_32` is imported for the LiveSplit server client (`runtime/livesplit.c`, local host:port setting). No telemetry, no online play.
- **Dump:** decrypted, extracted `exefs\` + `romfs\` folder (setup checks `exefs/main`) of Echoes of Wisdom, title `01008CF01BAAC000`, version 1.0.0, 1.0.1, 1.0.2 or 1.1.0 (update merged into the folder). Any region. No NSP/XCI and no keys. Needs AVX2/FMA CPU, Vulkan 1.3 GPU, 8 GB RAM, ~12 GB free.
- **Hand-over:** `--game-files <folder>`: if the data folder already has that version set up the game starts, otherwise the start screen copies the files into `extracted\`, builds the game code (`extracted\eowgame.dll`, pieces in `extracted\.gamebuild`) and shaders, then plays. The entry passes it via `roms[].provide.args`. `--prepare` (windowless) also exists, but in-app setup shows progress, so it is not used.
- **Data root:** next to `eowrecomp.exe` by default (`runtime/paths.h`), unless moved with Settings > System > Data folder (`data_root.txt`). Holds `extracted\`, `save\` (`save_0\save.meta`, `slot00`...), `cache\` (shaders/pipelines), `fonts\` (imported Switch fonts), `larecomp.ini`, `eowrecomp.log`; all preserved.
- **Lure signs:** none. Open source, CI-built, credits and licences listed, no locked or paid downloads.

**Couldn't verify:** that the CI binaries are exactly the tagged source; gameplay (first public beta, "a good experience isn't a certainty yet").

### Alternative not added: Azrapha3l/trirod v0.4.3 (TriRod)

**Verdict: medium. Skip.** A continuation of Nycolazs/EoWRecomp (180 stars, created 2026-10-19, quiet since 10-21), itself built on LAS Recomp. So both projects share the same LAS Recomp lineage; ReTri is from that code's own author.

- **Who:** Azrapha3l, account from 2024-11 with 3 public repos and 0 followers; repo created 2026-11-23, 2 stars, 28 commits, a `CLAUDE.md` (AI-assisted). Licence file is MIT, copyright Peiikai + EoWRecomp contributors.
- **Releases:** v0.3.6 to v0.4.3, five releases in about 25 hours (2026-11-26 13:35 to 11-27 14:48), all uploaded by hand. `TriRod-v0.4.3-Windows-x64.zip`, 198 MB, SHA-256 `919a4f37…28e6065d45`, equal to GitHub's digest; `Trirod-Launcher.exe` unsigned, Defender clean.
- **Package:** no single top-level folder (flat root plus `tools\`, 10,620 entries): `Trirod-Launcher.exe`, `trbuild.exe`, `Trirod-ShaderPrep.exe`, a PyInstaller `trgen.exe` (capstone, lz4), `link-kit\eowruntime.a`, Zig, and `tools\shader_catalog\` (2,641 `.bin` files, `catalog.bin` 31 MB, `warm\recipes.bin`): "runtime-discovered Maxwell shader code records", i.e. the game's own GPU shader programs captured while playing. **That is game code in the release (and the repo)**, so an entry would need `archive: false`.
- **Input:** 1.0.0 `.xci` / `.nsp` + `prod.keys` (decrypts itself) or an extracted folder; optional 1.1.0 update NSP. Other updates untested.
- **Network:** the launcher GETs `api.github.com/repos/<repo>/releases/latest` and can download its tools package; skipped under `RECOMPLAUNCHER=1`. Update path described as "newly implemented, still being tested".
- **Why not:** brand-new low-reputation account, hand uploads, very fast release churn, bundled game shader binaries, and a narrower version range than ReTri. Nothing malicious found. Worth a look again only if ReTri stalls.

## cruisn-blast: darkuni/cruisn-blast-recomp v1.4 (new entry)

**Verdict: low-medium. Add as `cruisn-blast`.** A static recompilation of Cruis'n Blast (Switch, Raw Thrills 2021; delisted from the eShop 2026-06-30) built on the Kirikae recompiler (Cor3Duo/kirikae, MIT/Apache-2.0, 108 stars) plus 40 patches kept in the repo.

- **Who:** darkuni, an account from 2013 with 50 public repos and 70 followers (a retro-gaming radio/YouTube host per the profile). Repo created 2026-10-28, 27 stars, no licence file (Kirikae's licence covers the recompiler). 65 commits: 36 by darkuni, 29 with the author name "Claude" (heavily AI-written). Last push 2026-11-16.
- **Releases:** v1.0 to v1.4 (2026-10-31 to 11-16). Every asset uploaded by `github-actions[bot]` (`release.yml`: clones Kirikae at `patches/kirikae/BASE_COMMIT`, applies the patches, cross-builds with cargo-zigbuild on ubuntu-22.04, Zig 0.17.0). About 1,070 Windows downloads.
- **Package:** `CruisnBlast-windows.zip`, 113.8 MB, SHA-256 `037b0ade…5be49189d4a`, equal to GitHub's digest. One top-level folder `CruisnBlast\`: `setup.exe` (611 KB, Rust), `recompiler\kirikae.exe` (12 MB), `recompiler\libcruisn_blast_runtime.a`, `recompiler\cruisn-blast.profile` (1 MB list of code addresses), `recompiler\zig\`, `cruisn-blast.shaders-used` (hashes only), `README.txt`, a GPU-diagnostics `.bat`. Both exes unsigned, Defender clean. **No game code or data**: `cruisn-blast.exe` does not ship; `setup.exe` makes it from the user's dump. Default `archive` kept.
- **Network:** none found. `setup.exe` imports only kernel32/ntdll/bcryptprimitives/dbghelp and has no URLs; `kirikae.exe` (Vulkan, XInput, HID) has no network URLs; the runtime links `ws2_32` (Rust std). The setup text states nothing is downloaded. No update check, telemetry or online play.
- **Dump:** the base NSP (title `0100B41013C82000`) **and** the v2.0.0 update NSP (`0100B41013C82800`, v131072), plus `prod.keys`. One worldwide title ID. About 6 GB free.
- **Setup:** `setup.exe <folders or files>` searches each given folder (and one level of subfolders) for NSPs and `prod.keys` (also `%USERPROFILE%\.switch\prod.keys`), writes `game\exefs\`, `game\romfs.bin` (3.6 GB, update applied) and `cruisn-blast.shaders`, then recompiles `cruisn-blast.exe` with Kirikae + Zig (about 5 minutes, all cores). Its "Press Enter" pause gets EOF under Recompendium's ignored stdin. The entry runs it as `roms[].provide.setup` with the base NSP's folder and `prod.keys` in the switch folder above it (the `aoc` convention), `unless` `cruisn-blast.exe`.
- **Updates:** `setup.exe` stamps `game\build-id`; a new release needs the exe remade (`setup.exe --recompile`, game data kept). Recompendium's overlay keeps the old `cruisn-blast.exe`, and a ROM-level setup is not re-run after an update, so the entry's `afterUpdate` says to delete `cruisn-blast.exe` and press Play (or run `setup.exe --recompile`). The old build keeps working until then.
- **Files:** settings `cruisn-blast.ini` (next to the exe; player name under `[player]`), log `cruisn-blast.log`. Saves: Kirikae's `%APPDATA%\kirikae\saves\0100b41013c82000\` (`KIRIKAE_SAVES` overrides the root; not set).
- **State:** playable at 60 fps on the author's PC (boot, menus, car select, full races, FMOD audio); short hitches in busy moments; 8 of 1,332 shaders fail validation.

**Couldn't verify:** that the CI build is exactly the tagged source; the contents of `libcruisn_blast_runtime.a` beyond its name; gameplay. Recompendium ROM matching with two NSPs of the same game in one folder (the `ids` pick the base).

---

# Group 31, part F: Tera Recomp (Pokémon Scarlet / Violet) and EmeraldRecomp

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each Windows package went into its own new, empty folder under `<scratchpad>\audit31\F\`, was checked against GitHub's asset digest, listed and extracted with Windows `tar.exe`, and its main exes were scanned one at a time with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats). Source was read from a shallow clone of each repository.

| Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|
| tukidev-lgtm/Tera-recomp v0.5.1 | Pokémon Scarlet / Violet (Switch) | low-medium | add, as an alternative to `pokesv` (KarPur) | `tera` |
| mstan/EmeraldRecomp v0.1.7 | Pokémon Emerald (GBA) | low | add | `emerald` |

## tera: tukidev-lgtm/Tera-recomp v0.5.1 (new entry, alternative to `pokesv`)

**Verdict: low-medium. Add as `tera`, `alternativeTo: "pokesv"`.** Not a lure: a real fork of TotK Recomp (`valentderah/totk-pc-recomp`, already in the catalog as `totk`) re-targeted at Scarlet/Violet, with KarPur's population/detail/exclusives/trade-evolution settings ported in (credited, MIT).

- **Who:** tukidev-lgtm, an account from 2025-09 with 5 public repositories (the other four are small web/school projects). Repository created 2026-11-09; 91 stars, 7 forks, MIT. 144 commits: 102 by `claude`, 42 by the owner, so written mostly by Claude Code. The first commit is "Start Tera Recomp from TotK Recomp"; `AGENTS.md` and `.github/FUNDING.yml` (valentderah's donation link) are still TotK's.
- **Releases:** v0.4.1 to v0.5.1 (2026-11-14 to 11-27), hand-uploaded by the owner; the only workflow is a content guard (checks no game data is committed). About 2,400 downloads of the Windows zip across releases. 30 issues, from real players up to the second DLC (a crash after the Carmine fight in The Indigo Disk), most closed with fixes. The README's "Early alpha, starting area" status is stale.
- **Package:** `Tera-Setup-Windows-x64.zip`, 145,267,971 bytes, SHA-256 `55dcfb49…6eeef4`, equal to GitHub's digest. One top-level folder `Tera-Setup\`: `Tera-Setup.exe` (244 KB launcher that starts the bundled Python on `installer`), `python\` (Python 3.14.9, Authenticode-signed by the Python Software Foundation), `llvm\` (llvm-mingw clang 23), `bin\` (hactool, ninja, SDL3, libopus, `totk_xlate.exe` shader translator), `installer\`, `recomp\`, `runtime\`, `tools\`, licences, `recomplauncher.json`.
- **Same as the tag:** all 156 shipped source/script files equal the v0.5.1 tag (`0ad18901`) byte for byte; `VERSION` reads `0.5.1+0ad1890`. Not tied to source: `Tera-Setup.exe`, `bin\*` (unsigned), the prebuilt `runtime\libtotkrt*.a` (23 MB each), the `deps\lib` import libraries and the shipped `__pycache__\*.pyc` files (Python uses a .pyc in place of its .py while their timestamps match).
- **No game code or data.** The game is decrypted, lifted to C and compiled locally from the user's dump, so the entry keeps the default `archive`.
- **Network:** none in the game. `runtime\` has no Winsock/HTTP code; the only IPC is Discord Rich Presence over the local Discord pipe, off by default (`[discord] discord_rpc`). Online features of the game (Union Circle, Poké Portal, trades) go nowhere: the runtime implements no network service (no `nifm`/socket handling at all), and the README's "self-hosted multiplayer server" is a plan, not code (`docs/plan.md`). The setup touches the network only for NVIDIA's `nvngx_dlss.dll` (pinned tag, size and SHA-256 checked), and that box is off by default ("DLSS not wired up for Scarlet yet"); `tools/build_game.py` can fetch `vk_mem_alloc.h` from GPUOpen's GitHub at a pinned tag if it is missing. No update check, no telemetry.
- **Input:** Scarlet (`0100A3D008C5C000`) or Violet (`01008F6008C5E000`) base game as NSP, XCI, NSZ or XCZ; update 4.0.0 (`…C800` / `…E800`) as NSP or NSZ, the only supported one; optional DLC NSP (its content is already in 4.0.0; the DLC file holds the licence); `prod.keys`; and the firmware folder (`Contents\registered`), always required, for the system fonts. One worldwide title, so a US dump fits.
- **Setup:** the first Play runs `Tera-Setup.exe`. Pick the files, a language, and as install folder `game\` inside this game's folder (new or empty). About 30 GB free while it runs, 12 GB after; about 30 minutes on an SSD. It resumes after a stop and is run again on the same folder after an update. It remembers the file paths (never the keys) in `%LOCALAPPDATA%\Tera Recomp\setup.json` and makes a desktop shortcut once, on the first finished install.
- **Data:** everything inside `game\`: `totk.exe` (the exe keeps TotK's name), `totk.ini`, saves `profile\`, logs `logs\totk.log`, mods `mods\`, shaders `shader-cache\`.
- **Compared with KarPur (`pokesv`):** Tera ships its toolchain instead of downloading about 200 MB from python.org, PyPI and MSYS2; accepts NSZ/XCZ and spaces in paths; supports both editions and the DLC; has the same settings. KarPur is older and more tested. Both are AI-written single-maintainer projects that decrypt the dump with the user's keys, the kind that gets taken down.

**Couldn't verify:** that `Tera-Setup.exe`, `totk_xlate.exe`, hactool and the prebuilt runtime libraries are built from the tagged source; gameplay.

## emerald: mstan/EmeraldRecomp v0.1.7 (new entry)

**Verdict: low. Add as `emerald`, with `archive: false`.** Not in the catalog yet. Same author and engine (gbarecomp) as `mksc`, and the same family as `smw`, `smetroid`, `mmx`, `smrpg`, `mmx4`, `mmx5`.

- **Who:** mstan, an account from 2013 with 189 public repositories; part of the R.A.I.D. (Retro AI Development) project, so written with AI (`CLAUDE.md`). Repository from 2026-06-22, 63 stars, 13 forks, 118 commits (114 by mstan). Licence: PolyForm Noncommercial 1.0.0 plus `PERMISSIONS.md` (donations and ads allowed, never paid access).
- **Releases:** hand-built and hand-uploaded by mstan (no workflows in the repo), each with `SHA256SUMS` and `BUILDINFO` (commits of game, engine, UI and SDL, plus the exe's SHA-256). **v0.1.8 (2026-11-21) is Android-only**; its notes send Windows users to v0.1.7. Recompendium follows the newest tag-matching release without looking at assets, so the entry's `releaseTag` `^v(?!0\.1\.8$)\d+\.\d+\.\d+$` skips v0.1.8. A later Android-only release would need the same treatment.
- **Package:** `EmeraldRecomp-windows-x64-v0.1.7.zip`, 83,231,175 bytes, SHA-256 `a12790eb…4c203b`, equal to GitHub's digest and to `SHA256SUMS`. No top-level folder: `EmeraldRecomp.exe` (214 MB; its SHA-256 `c7c18773…0fa92e` equals `BUILDINFO`), SDL2 and MinGW runtime DLLs, fonts/images, two bundled mods (widescreen, absolute RTC), `overlay_toolchain\` (TinyCC 0.9.27 with its source tarball, for mod overlays), licences.
- **Game code:** the exe holds Emerald's machine code statically translated to C and compiled (the generated C is gitignored, built from the author's ROM). It reads the ROM at run time and refuses anything but the USA SHA-1. That is recompiled game code in the release asset, so `archive: false`. (`mksc` ships the same kind of exe without that flag; worth aligning.)
- **Network:** imports Winsock, IPHLPAPI and bcrypt. No update check and no telemetry strings. Netplay (recomp-net, MIT): LAN, Direct IP, UPnP port mapping, and online lobbies on `ws://netplay.retcomm.net:8765` (unencrypted WebSocket; the lobby server `recomp-net-server` is private). Online play needs a Discord sign-in through that server; `RNET_LOBBY_URL` overrides the server. Nothing showed a contact at start; it is used from the Netplay screen. A TCP debug server (`127.0.0.1:19892`, gbarecomp `TCP.md`) is localhost-only.
- **Input:** Pokémon Emerald (USA) `BPEE`, SHA-1 `f3ae0881…1d07b7`, plus a retail GBA BIOS (`gba_bios.bin`, SHA-1 `300c20df…`), which is recompiled and run too.
- **Saves:** the runtime writes `<rom>.sav` beside the ROM it was given (gbarecomp `runtime.h`), and save states likewise. So the entry copies the ROM in as `emerald_usa.gba` (`provide.copyTo`); picking that copy in the game's launcher keeps `emerald_usa.sav` in the game folder rather than in the ROM folder. Settings `config.ini`, `keybinds.ini`, `rom.cfg`, `bios.cfg`, `runtime_prefs.ini`, mod choices `mods\state.toml`, JIT cache `recomp_cache\`: all preserved. Like `mksc`, `--rom` is not passed (it skips the game's own launcher and its saved display settings).
- **State:** in-development preview; untested paths run through an interpreter, then are JIT-compiled and cached. Link-cable netplay play-tested; wireless partly.

**Couldn't verify:** that the hand-built exe is exactly the listed commits (no rebuild; the generated C isn't public); where save states go; what the lobby server does with a Discord identity; gameplay.

---

# Group 31, part G

Static analysis only: nothing downloaded was run, loaded or installed. Each Windows package went into its own new, empty folder under `<scratchpad>\audit31\G\`, was checked against GitHub's asset digest, listed and extracted with Windows `tar.exe`, and its main exe was scanned on its own with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats). Strings and DLL names were read from the bytes; source files were read through the GitHub API.

| Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|
| mrOt4/babel-recomp v1.0 | Illusion of Gaia (SNES) | low-medium | add | `illusionofgaia` |
| aitorcachero/illusion-recomp v1.1.0 | Illusion of Time (SNES, Spanish PAL) | medium | skip (babel-recomp is better) | - |
| sweatyeggs69/CircleMoon v1.3.1 | Castlevania: Circle of the Moon (GBA) | low-medium | add | `circlemoon` |

## illusionofgaia: mrOt4/babel-recomp v1.0 (new entry)

**Verdict: low-medium. Add as `illusionofgaia`.** Not in the catalog yet. A full, feature-rich port on the snesrecomp framework (Matthew Stanley's), but a single release and the author says the Windows build is "not yet tested on Windows".

- **Who:** mrOt4 (mr0ta), an account from 2024-01 with 16 public repositories and 1 follower. 27 stars, 3 forks. Repository created 2026-10-16, 7 commits, all pushed the same day (a code dump of work done elsewhere); nothing since; commits are co-authored by Claude (AI-assisted). Licence: PolyForm Noncommercial 1.0.0 (GitHub shows NOASSERTION). Ko-fi link, no paywall.
- **Releases:** only v1.0 (2026-10-16). The Windows, Linux and macOS zips were uploaded by `github-actions[bot]` (`build.yml`, cross-built for Windows with llvm-mingw on Ubuntu); the Switch, 3DS, Vita and Android packages were uploaded by hand. `babel-recomp-1.0-windows-x86_64.zip`: 5,089,463 bytes, SHA-256 `a043e5a6â€¦70b7533`, equal to GitHub's digest. 795 downloads.
- **Package:** one top-level folder `babel-recomp-1.0-windows-x86_64\`: `babel-recomp.exe` (8.9 MB, self-contained, no DLLs), `assets\` (fonts, launcher images), `i18n\structure.txt` (text layout only), `mods\preloaded\packages\` (six default-off mod manifests: enhancements, cheats, Apocalypse Gaia, randomizer, graphics, languages), README, MODS.md, LICENSE.
- **No game code or data.** The CI comment says it builds "the interpreter-only game": no ROM-derived code is shipped (the recompiled `src/gen/` is never committed), the game runs from the user's ROM. So the entry keeps the default `archive`.
- **Network:** imports WinHTTP and Winsock.
  - RetroAchievements (softcore), only after you tick it in Settings and log in; only a session token is stored (`retroachievements.token` beside the exe). Offline unlocks are sent later.
  - The framework's "Generate & rebuild" setup host is compiled in (`snesrecomp_codegen_host.c`): it can download a cmake/clang pack from `TechnicallyComputers/retcomm-toolchains` (curl to `api.github.com/.../releases/latest`) and checks that pack for updates, but only when you start that wizard or already have a pack installed. The release zip has no source tree, so the wizard has nothing to rebuild; normal play does not use it. No env var to turn it off.
  - Netplay is not built into this target (CMakeLists: "Netplay is not built into this target"). No app update check found.
- **Input:** Illusion of Gaia (USA), unmodified, 2 MB; SHA-1 `38de0c84dd2bc3bdfc0a3d7ab0220c79b70887c3`, CRC32 `1c3848c0` (a 512-byte copier header is ignored). The game verifies it before booting. Put it beside the exe as `rom.sfc` or pick it in the built-in launcher. Optional: European ROMs (Illusion of Time ES/FR/DE) in `languages\` for text in those languages, MSU-1 `.pcm` pack in `msu1\`, RetroArch GLSL shaders in `shaders\`, the Apocalypse Gaia `.ips`.
- **Data:** anchored to the exe's folder (`host_paths.c`). Saves `saves\save.srm` (compatible with the original `.srm`), save states with thumbnails, settings `config.ini` (plus `keybinds.ini`, `imgui.ini` and similar), logs and crash reports in `logs\`. All preserved.
- **Features:** whole game playable start to finish (tested by the author on Linux and Switch hardware), New Game+, completion %, QoL (run button, item hotswap), HD scaling / HD Mode 7 / HD packs, xBR, shaders, rewind, 10 save-state slots, IoGR randomizer seeds, in-game settings (Esc) and a companion screen (I).

**Couldn't verify:** that the CI-built exe is exactly the tagged source; that it runs on Windows at all (author untested); whether the launcher's ROM picker can be skipped when `rom.sfc` is present.

### Not proposed: aitorcachero/illusion-recomp v1.1.0

**Verdict: medium. Skip.** Released 2026-11-11, 0 stars, 7 commits in one day; account from 2023 with 81 repositories. Built on the same snesrecomp framework (its `assets\` files are byte-for-byte the same sizes as babel-recomp's), but the repository is a thin scaffold (63 files: `src\main.c`, a 600-byte `symbols.toml`, framework patches and a 65 KB launcher patch) rather than a finished port. It only accepts the **Spanish PAL** ROM (Illusion of Time (ESP), CRC32 `7c305dc8`), not the US one. Both releases (v1.0.0, v1.1.0) were uploaded by hand: `Illusion_of_Time_Recompiled_v1.1_Windows_x64.zip`, 3,748,853 bytes, SHA-256 `88768efcâ€¦a0f66696`, equal to GitHub's digest; flat zip with `IllusionOfTimeSNESRecomp.exe` (4.4 MB, needs the MSVC runtime, Defender clean), `config.ini`, `keybinds.ini`, Spanish `JUGAR*.bat` starters, shaders. Same framework strings for the toolchain downloader, no RetroAchievements. README claims GPL-3.0 and Linux/Android builds, but the release has only Windows and GitHub detects no licence. Nothing suspicious, but less complete, wrong region for this library, and unaudited beyond the package listing.

## circlemoon: sweatyeggs69/CircleMoon v1.3.1 (new entry)

**Verdict: low-medium. Add as `circlemoon`.** Not in the catalog yet (the catalog has Aria of Sorrow, not Circle of the Moon). Note what it is: not a static recompilation but a single-game GBA emulator written for this one ROM (`src/gba/cpu.cpp`, `ppu.cpp`, `apu.cpp`, an HLE BIOS in `bios.cpp`, plus `wide_level.cpp` for 16:9), with a polished front end. "Natively" in the README means a dedicated app, not recompiled code.

- **Who:** sweatyeggs69, an account from 2020-12 with 13 public repositories and 5 followers. 2 stars, MIT licence (GitHub shows NOASSERTION). Repository created 2026-11-16, 15 commits, active (last push 2026-11-26); commits are co-authored by Claude (AI-assisted). Also listed on RecompLauncher.com and ships a `recomplauncher.json` manifest.
- **Releases:** six, v1.0.0 (2026-11-16) to v1.3.1 (2026-11-26), every asset uploaded by `github-actions[bot]`, each with a `SHA256SUMS.txt`. The Windows asset is a **bare exe**, named per version: `CircleMoon-1.3.1-Windows-x64.exe`, 4,664,320 bytes, SHA-256 `f0646f5e…a77c6d60`, equal to GitHub's digest and to `SHA256SUMS.txt`. Defender: no threats. About 750 Windows downloads across releases.
- **No game code or data:** a 4.7 MB static exe (SDL3, Dear ImGui, rcheevos, zlib, embedded fonts and icons). The ROM is read and verified at run time and never copied. Keeps the default `archive`.
- **Network:** imports WinHTTP.
  - **Built-in updater** (`src/update/`): on start it asks `api.github.com/repos/sweatyeggs69/CircleMoon/releases/latest`, and with your OK downloads the new exe and swaps it in place (`CircleMoon.exe` → `.old`). Controlled by the settings key `updates.check` (default on) in `settings.ini`; the entry's setup writes `updates.check = 0` into a new portable `settings.ini` so only the launcher updates it. `CIRCLEMOON_UPDATE_URL` only redirects the feed; no env var turns it off.
  - RetroAchievements (rcheevos), optional, after you log in; the token is kept in Windows Credential Manager (`CRED_TYPE_GENERIC`), not in a file.
  - Nothing else found (no telemetry, no online play).
- **Input:** Castlevania: Circle of the Moon (USA), game code `AAME`, revision 0, 8 MB, SHA-1 `d661b01eb94186435723ac03344792c11c20c522` (CRC32 `1CC059A4`). Trimmed/overdumped files, a copier header or a fixed-up header are normalised in memory and then checked against that exact dump; other regions, revisions and hacks are refused. A ROM path on the command line starts the game directly (`circlemoon [rom.gba]`), so the entry passes `%ROM%`. A GBA BIOS is optional (only for the boot animation; Settings > Game > BIOS).
- **Data:** by default `%APPDATA%\CircleMoon\CircleMoon\` (settings `settings.ini`, flat `key = value`; `saves\`, `states\`). With an empty `portable.txt` beside the exe everything goes to `userdata\` beside it instead; the entry's setup creates `portable.txt`, so saves live in `userdata\saves`, states in `userdata\states`. Both preserved. Save import from RetroArch/mGBA/VBA-M .sav is built in (32 KiB SRAM).
- **Install wrinkle (versioned bare exe):** Recompendium installs a bare-exe asset under its own name, so the entry uses a one-time `setup` (System32 `cmd.exe`) that moves `CircleMoon-*-Windows-x64.exe` to `CircleMoon.exe` and creates the portable files, `unless: CircleMoon.exe`. The `asset` regex `^CircleMoon(?:-[\d.]+-Windows-x64)?\.exe$` deliberately also matches `CircleMoon.exe`: after an update the sync step deletes every older file matching `asset` (`sync.ts`, bare-exe cleanup), which removes the stale `CircleMoon.exe`, so the setup runs again and moves the new build into place. No release asset is literally named `CircleMoon.exe`, so the regex still picks only the versioned build.
- **Features:** settings menu (F1), integer/fit scaling, 16:10 and 16:9 widescreen, LCD/scanline effects, frame blending, remapping and rumble, 10 save-state slots with thumbnails, 2x/4x fast forward, 10 s rewind, cheats, desktop shortcut.

**Couldn't verify:** that the CI-built exe is exactly the tagged source; gameplay and emulation accuracy; the setup command on a real install (cmd quoting of a game folder path with spaces was not tried; Recompendium's other cmd setups use the same unquoted `%GameDir%` form).

---

# Part H: Wave Race 64 and Pilotwings 64 (danielgomesvieira2000), with alternatives

Static analysis only: nothing downloaded was run, loaded or installed. Each Windows zip went into its own empty folder under `audit31\H\<name>\`, matched GitHub's asset digest, was listed with Windows `tar.exe`, and only the main exe was extracted and Defender-scanned (`-ScanType 3 -DisableRemediation`, no threats). Strings/imports read from the bytes; source read through the GitHub API.

| Game | Project | Verdict | Decision | Slug |
| --- | --- | --- | --- | --- |
| Wave Race 64 | danielgomesvieira2000/wave-race-64-recomp v1.0.2 | low-medium (AI-written, hand-uploaded) | **add** | `waverace64` |
| Wave Race 64 (alt) | domazinus/racewave46 v1.0.0 | medium (provenance) | hold (mentioned only) | - |
| Pilotwings 64 | noahvl/birdman64 v1.5.1 | low | **add** | `birdman64` |
| Pilotwings 64 (alt) | danielgomesvieira2000/pilotwings-64-recomp v0.1.1 | low-medium | skip (Birdman64 is better) | - |

## waverace64: danielgomesvieira2000/wave-race-64-recomp v1.0.2 (new entry)

**Verdict: low-medium (provenance). Add as `waverace64`.** A standard N64Recomp + RT64 + RecompFrontend port; README says it was "Written by Claude (Anthropic) in Claude Code" under the author's direction.

- **Who:** account from 2024-07, 15 repos. 104 stars, created 2026-09-04, last push 2026-10-15. 100+ commits with outside contributors (RobGreenUK, djultra64; credits also Elliott Tate's water renderer). MIT for the project code, GPL-3.0 combined work (N64ModernRuntime). Changelog and per-release notes in `docs/releases/`.
- **Releases:** v0.9.2 to v1.0.2 (2026-09-13/14), hand-uploaded by the author (no Actions). `WaveRace64Recomp-1.0.2-windows-x64.zip`: 17,397,538 bytes, SHA-256 `8603e582...b044583`, equal to GitHub's digest. Separate `-debug-symbols.zip` (excluded by the asset regex).
- **Package (no top-level folder):** `WaveRace64Recomp.exe` (17 MB), `SDL2.dll`, `dxcompiler.dll`, `dxil.dll`, `assets\` (fonts, UI icons, water `profiles.json`), `licenses\`, README, notices. No ROM data: generated code only, like every N64Recomp port, and the frontend deliberately shows no cartridge-derived thumbnail. `archive` stays default.
- **Network:** none. The exe imports no WinHTTP/WinINet/Winsock; the only URLs are font licence strings. One `ShellExecuteW` (folder/URL opening in the UI). Defender: no threats.
- **Dump:** Wave Race 64 (USA) (Rev A) only, SHA-1 `508dfc2d4caa42b6f6de5263d0aed5e44ac7966a` (librecomp hash `0x2B675E2250A604FC`, `game_id` `wr64.us.rev1`). Rev 0, EU and JP are refused.
- **ROM hand-over:** librecomp keeps the validated dump as `<config>\wr64.us.rev1.z64`, so the entry copies it there (same pattern as `zelda64`). The exe also accepts a ROM path as `argv[1]`, but that path skips nothing documented in the launcher, so copyTo is used.
- **Data:** `%LocalAppData%\WaveRace64Recomp\` (`src/main.cpp` `settings_directory()`): `graphics.json`, `water.json`, controller profiles, `saves\` (EEPROM 4K), `mods\`. `portable.txt` in the working dir keeps everything beside the exe. Nothing to preserve in the game folder.
- **Features:** widescreen, high frame rate, FOV 45-110, extended draw distance, optional modern water renderer, rumble, texture-pack mods, F1 debug menu.
- **Open issues:** mostly Linux/macOS build bugs; #29 8BitDo 64 C-button mapping; #26 asks for RetroAchievements (not present).

**Couldn't verify:** that the hand-built exe is exactly the tagged source (no rebuild); gameplay.

### Alternative: domazinus/racewave46 (RaceWave46) v1.0.0, not proposed

**Verdict: medium (provenance). Hold.** More features (ultrawide 21:9/32:9, D3D12 rasterized/ray-traced reflections and shadows, split screen or separate per-player windows, Time Trial ghosts, RetroAchievements softcore, 147 stars), but weaker on everything that makes a project trustworthy to track:

- **Provenance:** the whole repo is a single commit ("RaceWave46 v1.0.0", 12,131 files, 2026-09-20), repo created 2026-09-16 18:43 and the release published 24 minutes later. No activity since 2026-09-20; 15 open issues/PRs unanswered (incl. #14 SIGSEGV opening the Achievements tab, #5 a VirusTotal ML hit `Wacatac.B!ml`, no maintainer reply). Account from 2022, 5 repos. Self-described "AI-assisted".
- **Odd release notes:** the shipped `RELEASE-NOTES.md` says "prepared for private review. Nothing has been published" and that publication is on hold over RecompFrontend licence scope, yet it is public.
- **Package:** `RaceWave46-Windows-x64-v1.0.0.zip`, 35,768,574 bytes, SHA-256 `f77f3cc1...35028`, equal to GitHub's digest. `WaveRace64Recompiled.exe` (36 MB), SDL2, DXC, bundled VC++ runtime DLLs, `assets\manual\` PNGs (logo, "illustrated backdrop", 30th-anniversary art; the exe carries a C2PA "trainedAlgorithmicMedia" tag, i.e. AI-generated imagery). Local Defender scan of the exe: no threats.
- **Network:** imports WinHTTP; endpoints are only `retroachievements.org` (`dorequest.php`, media), used after you sign in under Settings > Achievements (token stored encrypted in the profile).
- **Dump:** same USA Rev 1 (`game_id` `waverace64.n64.us.rev1`). **Data:** everything in `<game>\.runtime\` beside the exe (settings, imported ROM, saves, ghosts, RA login), so an entry would need `preserve: [".runtime"]`.

If the owner prefers the extra graphics/multiplayer features over maintenance, RaceWave46 could be added later as a second slug (`racewave46`, `alternativeTo: "waverace64"`, `preserve: [".runtime"]`, copyTo `%GameDir%\.runtime\waverace64.n64.us.rev1.z64`).

## birdman64: noahvl/birdman64 v1.5.1 (new entry, Pilotwings 64)

**Verdict: low. Add as `birdman64`.** Not an N64Recomp port: a Rust host (about 47,000 lines, 12 crates) that, on first start, downloads the public Pilotwings64Decomp at a pinned commit and compiles it into a native game module with the bundled Zig/clang. The README says it was built by AI coding agents (Claude Opus 5.5 lead, GLM workers) directed and play-tested by the author.

- **Who:** account from 2019 (real name, 19 repos). 52 stars, MIT, created 2026-09-30, about 250 commits from several contributors (incl. djultra64, Ruben Ripalda), last push 2026-11-21. Issues are answered and closed (8BitDo C-buttons fixed, RetroAchievements discussed, a RecompLauncher manifest added).
- **Releases:** v1.4.0 to v1.5.1 (2026-10-17 to 10-21) plus prerelease v1.5.2-pre1 (10-24). Every asset uploaded by `github-actions[bot]` with `SHA256SUMS-*.txt`; the Windows zip has a GitHub build-provenance attestation (`.github/workflows/release.yml` at tag v1.5.1, commit `9320656d`). `Birdman64-windows-x64.zip`: 66,899,026 bytes, SHA-256 `b03ca52f...62232d5c`, equal to GitHub's digest.
- **Package:** one top-level folder `Birdman64\` (unwrapped): `Birdman64.exe` (17 MB), `toolchain\zig\zig.exe` (177 MB, Zig 0.16.0, not compared with ziglang.org's build), README/CHANGELOG/licences, `READ ME FIRST.txt`. **No game code or data**: the game is built locally from the decomp plus your ROM, so `archive` stays default. Defender: no threats on `Birdman64.exe`.
- **Network:** one download only. `crates/pw64-cbuild/src/fetch.rs` (ureq) fetches `codeload.github.com/gcsmith/Pilotwings64Decomp/zip/2529dabf...` (pinned commit), checks every file's SHA-256 against the committed `decomp-manifest.txt`, caches it. The exe imports `ws2_32` (that client) and `CreateProcessW` (runs zig); no update check, no telemetry, no `api.github.com`. After the first build it runs offline. `PW64_DECOMP_ZIP`/`PW64_DECOMP_DIR` allow an offline build.
- **Dump:** Pilotwings 64 (USA) only, SHA-1 `ec771aedf54ee1b214c25404fb4ec51cfd43191a` (.z64; .n64/.v64/.zip accepted and converted). The ROM is passed as the first argument (`Birdman64.exe <rom>`, as its own `recomplauncher.json` does) and remembered.
- **Data:** `%AppData%\Birdman64\` (`pw64.eep` save, raw 4K EEPROM so emulator `.eep` files work; `pw64.toml` settings; `crash.log`); build cache `%LocalAppData%\Birdman64\cache`. `portable.txt` (or a `pw64.eep`) next to the exe switches to the game folder; `PW64_DATA_DIR` overrides. Updates rebuild the game module once on first start.
- **Features:** 2-player split screen, widescreen up to 21:9, monitor refresh rate (144 Hz+), MSAA and render scale, N64 3-point filter, texture packs, rebindable keys/pads, in-game settings (F10/Esc), save export/import, optional "unlock everything".

**Couldn't verify:** that zig.exe is byte-identical to the official 0.16.0 build; the compiled module (it only exists after a local build); gameplay.

### Alternative: danielgomesvieira2000/pilotwings-64-recomp v0.1.1, not proposed

**Verdict: low-medium (provenance). Skip in favour of Birdman64.** Same author and same harness as `waverace64` (N64Recomp + RT64 + RecompFrontend, "written by Claude"). 84 stars, 16 commits over 2026-09-14 to 09-17, nothing since. Two hand-uploaded releases (v0.1.0, v0.1.1). `Pilotwings64Recomp-0.1.1-windows-x64.zip`: 17,036,917 bytes, SHA-256 `94453fb0...27866cd4`, equal to GitHub's digest; flat zip with `Pilotwings64Recomp.exe` (16 MB), SDL2, DXC, fonts. No network imports (font-licence URLs only); Defender: no threats. Same USA dump (`game_id` `pilotwings64.us`), data in `%LocalAppData%\Pilotwings64Recomp\`, ROM as `argv[1]` validated with `select_rom` and started directly. Features: widescreen, high frame rate, no overscan border, instant screen changes. Open, unanswered bugs: #6 crash at the title screen (AMD 9060 XT), #11 freeze on the Crescent Island gyrocopter first mission, #7 black rectangle with the jetpack right stick. Birdman64 is ahead on maintenance (active, CI with attestation), features (2-player split screen, 21:9) and ships no recompiled game code.
## Validation

Both entries in `H-entries.json` parse with `CatalogGame` from `src/shared/schema.ts` (`scripts-H\validate.ts`, `npx tsx`); slugs and repos are new to the catalog; each `asset` regex matches exactly the Windows zip among the real asset names (not the debug-symbol, Linux or checksum files).
