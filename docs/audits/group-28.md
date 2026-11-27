# Group 28 audit: Radar picks of 2026-11-27

Audited 2026-11-27, static analysis only (nothing downloaded was run; each download hash-checked against GitHub's digest and Defender-scanned on its own). Eleven projects picked on the Recomp Radar.

| Project | Slug | Verdict | Decision |
|---|---|---|---|
| Project Nexus (Super Smash Bros. Brawl, Wii) | brawl | low-medium (provenance) | **added** (vanilla Brawl; the Project+/REX mod packs aren't audited) |
| Project Underground (Tony Hawk's Underground, Xbox) | thug | low-medium (provenance) | **added** |
| Star Wars: Obi-Wan PC port (Xbox) | - | low-medium | **held**: GUI-only installer that installs VS Build Tools system-wide with an admin prompt; development paused |
| Mirror's Edge Rewrite (Xbox 360) | - | - | **skipped**: repository and account deleted |
| SkyPC (Pokémon Mystery Dungeon: Explorers of Sky, DS) | - | low-medium | **held**: accepts only the Europe dump for now (USA planned) |
| BlueOrb (Pokémon Alpha Sapphire, 3DS) | - | medium | **skipped for now**: unpinned upstream code, no licence, silent self-updater on by default |
| onimusha-ps2recomp (Onimusha: Dawn of Dreams, PS2) | onimusha-dod | low-medium | **added**, experimental; "archive": false (ships recompiled game code) |
| xcde-ns2-recomp (Xenoblade Chronicles: DE, Switch 2 Edition) | xcde-s2 | low-medium | **added** as an alternative to xcde |
| Super3D (Super Mario 3D World + Bowser's Fury, Switch) | sm3dw | low-medium (provenance) | **added** (not related to the SUPER3DX+ lure) |
| OrigamiKingRecomp (Paper Mario: The Origami King, Switch) | origami-king | low-medium (provenance) | **added** |
| LM2 Recomp (Luigi's Mansion 2 HD, Switch) | lm2hd | low-medium (same as dkcr) | **added** |

## Part A: Project Nexus, Project Underground, Obi-Wan PC port, Mirror's Edge Rewrite

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each release asset went into its own new, empty folder under `<scratchpad>\audit-28\`, with helper scripts kept in a separate folder. Every download was hashed (`Get-FileHash`) and compared with GitHub's asset digest (`gh api`); all three match. Archives were listed with Windows `tar.exe`, and only the scripts, sources, configs and main binaries were extracted. Payload zips embedded in the two setup exes were carved out by a read-only stdlib script. Shipped text files were compared with a read-only, hooks-off clone of each repo at the release tag (CRLF-insensitive). PE imports and strings were read by a read-only stdlib parser (`python -I`), and signatures with `Get-AuthenticodeSignature`. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the three downloads, each scanned on its own.

| Slug | Project | Release | Verdict | Needs | Entry |
|---|---|---|---|---|---|
| brawl | 760hdz-creator/Project-Nexus | v0.1.20 (2026-11-26) | **Low-medium (provenance)** | Brawl Wii USA Rev 2 (RSBE01, rev 2), .iso/.wbfs | **add** (proposed entry) |
| thug | 760hdz-creator/Project-Underground | v0.1.5 (2026-11-25) | **Low-medium (provenance)** | THUG Xbox USA (title 4156002D), default.xbe SHA-256 `979424bdâ€¦`, .iso/.xiso | **add** (proposed entry) |
| (none) | The128ReBits/obiwan-pc-port | v0.2.1 (2026-11-26) | **Low-medium (provenance)** | Obi-Wan Xbox USA, default.xbe SHA-256 `3511048aâ€¦`; Visual Studio 2022 Build Tools | **hold**: GUI-only installer, admin VS install, development paused |
| (none) | GaetanVigner/MirrorsEdgeRewrite | gone | not auditable | (Xbox 360 dump) | **skip**: repository and account no longer exist |

---

### 1. brawl: Project Nexus v0.1.20 (Super Smash Bros. Brawl)

**Verdict: low-medium (provenance). Add it, through the proposed entry.** The source is published (GPL-3.0), every script and source file in the release zip equals tag `v0.1.20`, the only build-time download is llvm-mingw pinned to the official digest, and the project has a headless mode written for launchers that skips its own update check. What keeps it from Low is the publisher and the amount of prebuilt code: a brand-new pseudonymous account, no CI, nothing signed, and the runtime that actually runs the game (`projectm.exe`) is a prebuilt binary that can't be tied to the source.

**Owner and repo.** The account is from 2025-08-19, with 1 follower and 6 public repos, all created 2026-11-25/26 (Nexus, Underground, Gauntlet and three Xbox 360 recomps), so GitHub is a fresh mirror. The project's main home is a self-hosted Forgejo (`git.8gramlabs.com`), with a GitLab mirror. The repo was created 2026-11-25 and has 3 stars, 0 forks and 1,487 files (1,295 of them the recompiler and its third-party code). Its history holds at least 100 commits since 2026-11-14, all by "8gram Labs" and all with an AI co-author trailer. There are no workflows, only `FUNDING.yml` (Ko-fi). Licence: GPL-3.0. The repo has `CLAUDE.md` and a `recomplauncher.json` manifest describing its setup and play steps for launchers.

**Releases.** v0.1.18 to v0.1.20 were all published within 24 hours, full releases, uploaded by the owner. v0.1.20 assets:

| Asset | Bytes | SHA-256 |
|---|---|---|
| `ProjectNexus-0.1.20-Windows-x64.zip` | 101,846,911 | `17b43320eb46f60a3aa39f6691ecb2ef6c6d9516ab062f2ae549d0a5930ce8c7` (= GitHub digest) |
| `ProjectNexus-Linux-x64-0.1.20.tar.gz` | 58,462,409 | `4c13de27â€¦7a06dce` (not inspected) |

The `ProjectNexus-Setup-*.exe` installer the README talks about is only on the Forgejo, not on GitHub. Tag `v0.1.20` = `723fb32`; HEAD is one later STATE-only commit.

**What's in the zip** (1,878 entries, a portable copy of the install):
- **Sources and scripts:** all 148 text files I extracted (`tools\`, `runtime\src`, `runtime\launcher`, `runtime\netrelay`, `config\`, `records\`, the recompiler sources, `installer\`, `recomplauncher.json`) **equal tag v0.1.20**. Three small files exist only in the zip: `python315._pth`, `recomp\build\PREBUILT` and `external\wit\SOURCE.txt`.
- **Prebuilt, unsigned, not tied to the source:**
  - `runtime\build\launcher.exe` (2.6 MB);
  - `projectm.exe` (6.5 MB), one per game in `build`, `build_pplus` and `build_rex`;
  - `pm_net.exe`;
  - `recomp\build\XenonRecomp\XenonRecomp.exe`;
  - `webgpu_dawn.dll`, `dxcompiler.dll`, `SDL3.dll` (3.4.20), `libpng16.dll` and `zlib1.dll`;
  - 7-Zip 25.01, and wit 3.05a with its Cygwin DLLs.
- **Signed:** `dxil.dll` (Microsoft), the MSVC runtime (Microsoft), `steam_api64.dll` (Valve), and the python.org 3.15 embeddable Python (PSF).
- **No game data, and no recompiled game code** (`game.dll` is not shipped; it is built locally). `external\brawl-decomp` holds only the public decompilation's symbol and split lists and `build.sha1`. `records\` holds hook addresses, SHA-1 lists of the mod files, and recordings of Project+/REX Gecko patches (the mod teams' work, not Nintendo's).

**Imports and strings.**
- `launcher.exe`: WinHTTP (the update check), `CreateProcessW` (Python, the game, pm_net), `ShellExecuteW` (opens Explorer), and WS2_32 (a local control socket to pm_net). Its only host is `git.8gramlabs.com`.
- `projectm.exe`: no HTTP library. WS2_32 is used for netplay. Its `CreateProcessW`/`ShellExecuteW` imports match the source.
- `pm_net.exe`: WS2_32, and it loads `steam_api64` at runtime.
- `XenonRecomp.exe`: kernel32 only.
- No registry writes, no telemetry, and no crash upload in any of them.

**How the game is built from your dump** (`tools\nexus_build.py`, `tools\game_lib.py`):
- `launcher.exe --prepare --wbfs=<image>` runs the bundled Python on `nexus_build.py`. There is no window, and it prints `progress <0-1> <text>` lines.
- It extracts the DATA partition with the bundled wit into `Disc\DATA`. It then checks `main.dol` and every REL against the decompilation's `RSBE01_02\build.sha1`. **Only Brawl USA Revision 2 (RSBE01, rev 2) is accepted**; anything else is moved aside and refused.
- **The compiler is pinned.** It downloads `llvm-mingw-20261104-ucrt-x86_64.zip` once into `toolchain\` and checks its SHA-256, `552191b5â€¦fc1b40f`. That **equals the official mstorsjo/llvm-mingw release digest** (checked with `gh api`). Downloads are https only, and the pinned file is deleted after unpacking. `PM_TOOLCHAIN_DIR` can point at a shared copy.
- It pre-links the DOL and RELs, translates them to C++ with XenonRecomp, and compiles `game.dll` next to the prebuilt runtime. The README says a few minutes and about 10 GB free.
- When it succeeds it writes `runtime\prepared.txt`, which is the manifest's "done" marker.
- **Project+ and REX** need their mod downloads: "modified copies" the project hosts on Google Drive. Their files are checked against `records\*_files.sha1`. Neither the downloads nor that Drive hosting were audited, and the proposed entry does not use them.

**Network.**
1. **The launcher's update check.** In window mode only, it GETs `https://git.8gramlabs.com/api/v1/repos/8gramlabs/Project-Nexus/releases/latest`. When you click it, it downloads `ProjectNexus-Setup-*.exe` to `%TEMP%` **with no hash or signature check** and runs it silently over the install. It is skipped when `RECOMPLAUNCHER=1`, which the entry sets, and in that mode `--play` opens no window at all.
2. **Online (beta), only when started from the launcher.** `pm_net.exe` uses Steam's relay as **app 480 (Spacewar)**, so friends see "Spacewar". The game talks to pm_net on 127.0.0.1, and a host's game listens on port 28100 (all interfaces).
3. **Nothing else** was found: no telemetry. "Collect logs" writes a zip to the Desktop only when clicked.

**The project's own installer** (`installer\nexus.iss`, not used by the entry) is per-user (`PrivilegesRequired=lowest`) and installs to `%LOCALAPPDATA%\Project Nexus`. It has one unchecked option, "Exclude the Project Nexus folder from Microsoft Defender scans", which runs `Add-MpPreference -ExclusionPath` elevated and is removed on uninstall. The README also recommends it. It is not needed with the zip, and I'd decline it.

**Where things live (game folder):**
- `nand\` (saves, shared by the three games);
- `settings.ini` and `launcher.ini`;
- `logs\` (game and setup logs);
- `Disc\DATA` (your extracted disc), `assets\`, `generated*\`, `toolchain\` and `runtime\build*\game.dll` (local build output).

**How to add it (proposed entry `brawl`).** Install the zip. The first Play runs `runtime\build\launcher.exe --prepare --wbfs=%ROM%` until `runtime\prepared.txt` exists; after that Play runs `launcher.exe --play brawl` with `RECOMPLAUNCHER=1` (headless, no update check). The dump is matched by disc ID RSBE01, revision 2, as .iso or .wbfs; wit can't read .rvz. `preserve` keeps `nand` and the two ini files. **After an update** the old `game.dll` no longer matches and the game exits with code 2. The `afterUpdate` text says to delete `runtime\prepared.txt` and press Play to rebuild. The entry validates against `src/shared/schema.ts`, alone and merged into the catalog, and a broken copy is rejected.

**Couldn't verify:**
- that the prebuilt runtime, launcher, pm_net and XenonRecomp were compiled from the published source (no reproducible build);
- Dawn, DXC, SDL3, wit/Cygwin and 7-Zip against their upstream releases (not downloaded, per the download rules);
- the Google Drive mod packs and the Forgejo Setup exe;
- the build itself and gameplay (nothing was run).

---

### 2. thug: Project Underground v0.1.5 (Tony Hawk's Underground)

**Verdict: low-medium (provenance). Add it, through the proposed entry.** Same publisher as Nexus, the same pattern (hand-uploaded, unsigned, no CI, AI-co-authored) and the same update host. It is better on the code side, though. The only prebuilt program is the 23 MB setup/launcher exe. **The game itself is compiled on your PC** from sources that equal the tag, with a pinned official compiler and PSF-signed Python. One caveat: **the repository has no licence** (all rights reserved). It is source-available, not open source.

**Repo.** Created 2026-11-25 with 0 stars and 158 files: runtime C sources, the recompiler (`recomp\lift.py`), tools, installer source, Android glue and Vulkan headers. Its history holds at least 100 commits since 2026-11-23, all by "8gram Labs", 99 of them with an AI co-author trailer. There are no workflows. Tags run v0.1.3 to **v0.1.6**, but the only GitHub release is **v0.1.5**: v0.1.6 is tagged without a GitHub release (it may be on the Forgejo).

**Release v0.1.5 assets:**

| Asset | Bytes | SHA-256 |
|---|---|---|
| `ProjectUnderground-0.1.5-Windows-x64.zip` | 22,875,387 | `5657e44f5f3f5dbea44127df4cf4a9999fb517a1728579f8a64cfae86492c43c` (= GitHub digest) |
| `ProjectUnderground-Linux-x64-0.1.5.tar.gz` | 8,836,712 | `d0637457â€¦693d73bd8` (not inspected) |

The zip holds just `ProjectUnderground.exe` (23,394,816 bytes) and `recomplauncher.json`, which equals the tag.

**What `ProjectUnderground.exe` is.** It is the setup and launcher in one (`installer\setup.cpp`), built with llvm-mingw. It is unsigned and has no version resource.
- **Imports:** WinHTTP (update check), ADVAPI32 `RegCreateKeyExW`/`RegSetValueExW`/`RegDeleteTreeW` (HKCU only, see below), `CreateProcessW`, `ShellExecuteW`, GDI+ and common controls.
- **URLs:** only `git.8gramlabs.com/api/v1/repos/â€¦` and the archive.org PCSX2 HD texture-pack links, which open in the browser on click. There are also C2PA strings in the embedded background art (it is AI-generated).
- **Embedded `payload.zip`** (resource `IDR_PAYLOAD`; 175 entries, 21.2 MB), carved out and inspected:
  - `recomp\`, `runtime\`, `tools\`, `third_party\` and `VERSION`: **all 82 text files equal tag v0.1.5**;
  - `python\`: python.org 3.15 embeddable, `python.exe` PSF-signed. Its `._pth` has no `site` import;
  - the capstone wheel's `capstone.dll` (unsigned);
  - `sdl3\SDL3.dll` (unsigned, not compared with upstream) and `gamecontrollerdb.txt`;
  - `android\template.apk` and `libugrt.a`, prebuilt, used only by the optional Android build.
  - **No game data.**

**How the game is built from your dump** (`--prepare`, `tools\ug_build.py`):
- `ProjectUnderground.exe --prepare --game=<image> --data=<folder>` unpacks the payload into `<folder>` with System32 `tar.exe`. It first deletes only its own `recomp`, `runtime`, `third_party`, `tools`, `python` and `licenses` subfolders there.
- It then runs `python -I -B tools\ug_build.py`, which extracts the XISO or redump image into `<folder>\game`. A folder holding `default.xbe` is also accepted.
- **It requires `default.xbe` SHA-256 `979424bddf7aec098e429ea0a7255aef4b257411348e497a26558f13be9de29e`** (Xbox USA, title 4156002D). Any other version stops the build.
- It downloads llvm-mingw 20261104 with the same pinned SHA-256 as Nexus (= the official digest), lifts the XBE to C, compiles the runtime from source, and links `<folder>\underground.exe`. That takes about a minute; the first time adds the 190 MB download.
- **In `--prepare` mode it writes no registry keys and makes no shortcuts.**

**What the full installer does** (not used by the entry): it is per-user and installs to `%LOCALAPPDATA%\Project Underground`. It writes `HKCU\Software\ProjectUnderground` and an HKCU uninstall entry, and makes desktop and Start menu shortcuts. Uninstall deletes only its own folder and its own shortcuts. The optional Android build downloads the NDK r27c from `dl.google.com` after a licence prompt, with **no hash check**.

**Network.**
1. **The game's update check.** `runtime\src\updater.c` GETs the Forgejo `releases/latest`, and if there is a newer version it **asks**. Yes downloads `ProjectUnderground-Setup-*.exe` with **no hash** and runs it. **`UG_NOUPDATE=1` turns it off, and `--play` sets it itself.**
2. **No other network code** in the runtime: no telemetry and no sockets. Online play isn't implemented yet.

**Where things live (`data\` in the entry):**
- `underground.exe`, `settings.ini` (all display and graphics options, `UG_HDTEX` for an HD pack);
- `game\` (your disc's files);
- `out\hdd\p1\UDATA` (saves);
- `out\` (log), `build\` and `toolchain\`.

**How to add it (proposed entry `thug`).** Install the zip. The first Play runs `ProjectUnderground.exe --prepare --game=%ROM% --data=%GameDir%\data` until `data\build\version.txt` exists. After that Play runs `ProjectUnderground.exe --play --data=%GameDir%\data`, which starts `data\underground.exe` with `UG_NOUPDATE=1` and waits for it, through the game's self-restart on first boot. The dump is matched by name (Xbox images carry no ID Recompendium reads), and the build checks the XBE hash anyway. `preserve: ["data"]`. **After an update** Play still starts the old build; `afterUpdate` says to delete `data\build\version.txt` and press Play, which rebuilds from the kept game files without the disc. The entry validates, alone and merged.

**Couldn't verify:**
- that the setup exe was compiled from `installer\setup.cpp` (strings, URLs and imports match it);
- SDL3.dll, capstone.dll and the Android template against upstream;
- the v0.1.6 tag's release (not on GitHub);
- the build and gameplay (nothing was run).

---

### 3. Obi-Wan PC port v0.2.1 (Star Wars: Obi-Wan): hold

**Verdict: low-medium (provenance) as code. Hold, don't add yet.** Nothing malicious was found: the installer's whole payload equals the tag, and its one download (Microsoft's Build Tools) is signature-checked. But it can't be set up from Recompendium in one click:
- it is a GUI-only installer with no headless mode;
- it needs **Visual Studio 2022 Build Tools installed system-wide** (it downloads and installs them with an administrator prompt when they are missing);
- it writes shortcuts and an "Installed apps" entry;
- the author says **development is paused**.

**Owner and repo.**
- The account was created 2026-10-24, with 1 follower and 7 repos, mostly HD texture packs and mods for other people's PC ports (Spanish-language).
- The repo was created 2026-11-25 with 0 stars and 6 commits, all AI-co-authored. Licence: GPL-3.0 for the title code. The runtime is the MIT "xboxrecomp" toolkit, and its xemu-derived APU/NV2A files are LGPL-2.1+.
- It is based on the GPL repo soltros/obiwan-recomp.
- 681 files: `work\` (653: the title project and the xboxrecomp runtime), `tools\` (installer, launcher and settings tool in C, `instalar_obiwan.py`), and two Spanish notes in `docs\`.
- There are no workflows. Releases: v0.1.0-source and v0.1.1-source (prereleases, no assets), v0.2.0 (no assets) and **v0.2.1**, the only one with an asset.

**Asset.** `Instalar-Obi-Wan.exe` is 14,758,912 bytes, SHA-256 `ee2027a0b08ca58a76dea3f773fcb7050a82d9477aae0757b05855605a649fc9` (= GitHub digest). It is unsigned, and its version resource reads "The128ReBits (fan project)", 0.2.1.0. The name is Spanish ("instalar"), not Portuguese.
- **Imports:** `URLDownloadToFileW`, WinTrust/Crypt32 (signature check), HKCU registry writes, `CreateProcessW`, `ShellExecuteExW` (the elevated VS installer).
- **URLs:** only `https://aka.ms/vs/17/release/vs_BuildTools.exe` and Microsoft's licence page.
- **Embedded `payload.zip`** (1,387 entries):
  - **all 679 text files equal tag v0.2.1**;
  - a trimmed full Python 3.12.10 (`python.exe`/`python312.dll`/`python3.dll` PSF-signed) with capstone's `capstone.dll`;
  - **no game data and no generated game code.**

**What the installer does** (`tools\setup_obiwan.c`):
1. It unpacks the payload with System32 `tar.exe` into the chosen folder. The default is `%LOCALAPPDATA%\Programs\Star Wars Obi-Wan PC`, and it **refuses a non-empty folder** that isn't a previous install.
2. It checks the ISO's `default.xbe`: **USA only, SHA-256 `3511048a815085f78a8f1c298355b0c887a9d1040e211f888f39376cf101da53`, 4,710,400 bytes**. The Europe and Spain hashes are known but not supported yet.
3. If MSVC is missing (found via vswhere), it downloads `vs_BuildTools.exe` from aka.ms. It **checks that it is validly signed by "Microsoft Corporation"** and runs it elevated (`runas`, `--passive`), adding the VC Tools workload: several GB, system-wide.
4. It runs `python -B tools\instalar_obiwan.py --iso <iso>` (not `-I`, from the install folder). That extracts the game to `private\game\usa`, generates C from the XBE and compiles `Jugar Obi-Wan.exe` and `Configurar Obi-Wan.exe` with MSVC. It needs about 4 GB.
5. It makes Start menu shortcuts (desktop ticked by default), an HKCU uninstall entry and a copy of itself as `Desinstalar Obi-Wan.exe`.

The uninstaller deletes the whole folder with a hidden System32 `cmd.exe /d /c rmdir /s /q`, but only when the folder holds its marker file, and never for a path containing `%`. It does not touch the saves.

**Network:** none in the game or the launcher. The only download is the Microsoft one above.

**Saves, config and logs:** saves in `%LOCALAPPDATA%\ObiWanRecomp-dev` (`saves\â€¦`), settings via `Configurar Obi-Wan.exe` (ini in the game folder or `%LOCALAPPDATA%\ObiWanRecomp-dev`), install log `instalacion.log` in the install folder.

**Why hold.** An entry is possible, the way `soulsilver` runs a GUI setup: install the exe, and run it as the setup until `game\Jugar Obi-Wan.exe` exists, with the user choosing `%GameDir%\game` in its wizard. But that needs the user to retype the folder, an admin VS Build Tools install, and registry entries and shortcuts outside Recompendium. And the project is paused. Revisit it if it ships a portable zip or a headless mode.

**Couldn't verify:** that the installer stub was compiled from `setup_obiwan.c` (strings and imports match); `capstone.dll` against PyPI; the build and gameplay.

---

### 4. Mirror's Edge Rewrite: skip (gone)

**Not auditable.** `GaetanVigner/MirrorsEdgeRewrite` and the `GaetanVigner` account both return **404 from the GitHub API** (2026-11-27). The account was deleted, renamed or suspended. A search finds neither the repo nor a renamed copy; the similarly named `gaetanvigner-jdc` account is unrelated, with one unrelated repo. The Radar had seen 10 source files and one hand-uploaded `MirrorsEdgeRewrite-v2026.11.23-windows-x64.zip` (29.5 MB). That asset can no longer be fetched from its project, so nothing was downloaded. **Recommendation: skip it, and add it to the Radar exclusions** so a re-upload under the same name gets a fresh audit rather than an automatic offer.

---

## Part B: SkyPC, BlueOrb, Onimusha: Dawn of Dreams, XC:DE Switch 2 Edition

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each Windows release asset went into its own new, empty folder under `<scratchpad>\audit-28\<slug>\`, with helper scripts kept in a separate folder. Every download was hashed (`Get-FileHash`) and compared with GitHub's asset digest (`gh api`). Archives were listed with Windows `tar.exe -tf`, and only the main exes, scripts and configs were extracted. PE imports and strings were read with a read-only stdlib Python script (`python -I`), signatures with `Get-AuthenticodeSignature`. Shipped scripts were compared with the tagged tree by git blob SHA-1, and source files were read through `gh api`. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the five downloads, scanned one at a time as files (`SkyPC-0.5.1-alpha-Windows-x64.zip`, `BlueOrb-Windows-x64.exe`, `OnimushaPC-windows-x64.zip`, `xcde-ns2-recomp-0.1.0-windows-x64.zip`, `n2den-nvnhle-0.1.0-windows-x64.zip`). No extracted folder was scanned.

| Slug | Project | Release | Verdict | Needs | Recommendation |
|---|---|---|---|---|---|
| (none) | AiODillen/SkyPC | v0.5.1-alpha (2026-11-27, prerelease) | **Lowâ€“medium** (provenance) | PMD Explorers of Sky **Europe** (C2SP), SHA-1 `c838a5adâ€¦a189c139`; USA not supported | **hold** until a USA dump is supported |
| (none) | Louka2b/BlueOrb | rolling `latest` (2026-11-27, CI) | **Medium** (silent self-update from every push, unpinned third-party code, no licence) | Alpha Sapphire **USA Rev 2**, decrypted `.3ds`/`.cci` | **skip** for now |
| onimusha-dod | FaresAl-jaar/onimusha-ps2recomp | rolling `latest` (2026-11-27, CI, prerelease) | **Lowâ€“medium** (provenance; ships recompiled game code) | Onimusha: **Dawn of Dreams** USA Disc 1 `SLUS-21180` as .iso | **add** as an experimental tile, `archive: false` |
| xcde-s2 | Duck912/xcde-ns2-recomp | v0.1.0 (2026-11-26) | **Lowâ€“medium** (provenance) | XC:DE Switch 2 Edition 2.0.0 + add-on `0100FF500E34B001`, as a .nup or folders | **add**, as an alternative to `xcde` |

---

### 1. SkyPC: AiODillen/SkyPC v0.5.1-alpha (PokÃ©mon Mystery Dungeon: Explorers of Sky, DS)

**Verdict: lowâ€“medium (provenance). Hold: it only builds from the European dump.** The code checks out well: source per tag, a `SOURCE.txt` naming the exact commit, a `SHA256SUMS.txt`, no network code in this build and no game data. What keeps it from Low: the releases are built and uploaded by hand, nothing is signed, and the bundled clang can't be tied to LLVM's release.

**Project.** The repository was created 2026-11-24, but its history goes back to 2026-11-05 (100+ commits by one author), because it is a fork of FFCCEOT-Recomp. GPL-3.0-or-later. It has 401 files: the recompiler (`ntr-recomp`, ARM/Thumb to C), the runtime around a patched melonDS submodule, the game program, 103 test files and docs. Game knowledge is limited to addresses, sizes and names (`game/config/eosEU`), and a copyright guard (`tools/check_no_game_data.py`, also run as a CI job) refuses commits that contain game data. The README says "Made with heavy use of AI" (Claude Code and Codex). The owner account dates from 2018 (1 follower, 11 repos).

**Releases.** v0.4.0-alpha (2026-11-25), v0.5.0-alpha and **v0.5.1-alpha** (both 2026-11-27), all prereleases, all uploaded by the owner. `build.yml` builds and tests on push, and passed for `9f5ec2b`, but it doesn't publish anything. Packages are made by hand with `tools/package.py` (README, "made by hand"). Tag `v0.5.1-alpha` = `9f5ec2b`, the commit `SOURCE.txt` names.

| Asset | Bytes | SHA-256 (= GitHub digest) |
|---|---|---|
| `SkyPC-0.5.1-alpha-Windows-x64.zip` | 93,548,805 | `c792243b2dbeeacafc3480bab960b8a5a3b40873c90f3f63b0a4f84e3b934682` (also in `SHA256SUMS.txt`) |
| `SHA256SUMS.txt` | 203 | `aa87c7d6â€¦3c01c` |
| `SkyPC-0.5.1-alpha-Linux-x64.AppImage` | 226,724,344 | not downloaded (Linux) |

**What's in it** (322 entries, one top folder):
- `skypc.exe` (16.3 MB, unsigned, no version resource) and `skypc.pdb` (77.8 MB of debug symbols);
- `toolchain\bin\clang.exe` 22.1.8 and `lld-link.exe` (unsigned) with clang's headers;
- `recomplauncher.json`, `README.txt`, `SOURCE.txt`, `LICENSE`, `NOTICE.md` and a `licenses\` folder;
- no game data.

**`skypc.exe`.**
- **Imports:** d3d11/dxgi/OpenGL, `dbghelp` (local minidumps), `ADVAPI32` registry *reads* only (`RegOpenKeyExW`, `RegQueryValueExW`, `RegGetValueA`: SDL's), `SHELL32` (`ShellExecuteW`, a folder picker), `SETUPAPI` (controller enumeration), and `WSOCK32`/`WS2_32`/`IPHLPAPI` (melonDS's Wi-Fi emulation through libslirp, and the port's own local multi-instance LAN). There is no WinHTTP.
- **Update check: off in this build.** `game/src/update_check.cpp` at the tag has `kReleasesUrl = ""` ("SkyPC has no repository yet: no update check"), and `start()` returns at once on an empty URL. No `api.github.com` string is in the exe. The README's "asks GitHub once at start" is not true of this build. The code would only notify, never download.
- **Other strings:** only credit URLs (melonDS, SDL, RmlUi, fonts). `CreateProcessW` is the build step running the bundled clang.
- **Crash handler:** writes a `.dmp` and a text report locally; nothing is uploaded.

**How the game is built from your dump** (`game/src/setup.cpp`, `common/src/known_roms.cpp`):
- **Dump check:** the ROM's SHA-1 must equal the single known dump, `Pokemon Mystery Dungeon - Explorers of Sky (Europe) (En,Fr,De,Es,It).nds` (C2SP, SHA-1 `c838a5adf1ed32d2da8454976e5b1a1aa189c139`, CRC32 `5d2537e9`). A USA (C2SE) or Japanese cartridge gets "not a release this version supports". The README lists USA and Japan as planned.
- **Build:** setup copies the ROM to `<data>\game\cfie.nds` (kept for rebuilds after an update), translates the ARM code to C and compiles it with the bundled clang/lld (about a minute, 700 MB free). There are no downloads.
- **Headless:** `skypc.exe --setup-only --setup-rom <rom>`, the `prepare` step of the shipped `recomplauncher.json`.

**Where things live:** `%APPDATA%\SkyPC\ExplorersOfSky` (`settings.ini`, `saves\cfie.sav`, `logs\skypc.log`, bug dumps, the game build). With a `portable.txt` next to `skypc.exe`, everything goes into `data\` beside it instead.

**How it would be added (when a USA dump is supported):** install the zip with `contentRoot` unwrapping, add `portable.txt` through a setup step, and use `setup: skypc.exe --setup-only --setup-rom %ROM%` until the build exists. No entry is proposed now: a US dump can't be built.

**Couldn't verify:** that `skypc.exe` was compiled from `9f5ec2b` (hand-built; strings and imports match the source); the bundled `clang.exe`/`lld-link.exe` against LLVM's 22.1.8 release (not downloaded, too large); the Linux AppImage.

---

### 2. BlueOrb: Louka2b/BlueOrb, rolling `latest` (PokÃ©mon Alpha Sapphire, 3DS)

**Verdict: medium. Skip for now.** BlueOrb itself is a small Rust build tool and patch set. The 3DS recompiler and the HLE runtime that make up most of the shipped exe come from someone else's repositories (`fearkov/3dsrecomp`, `fearkov/zakuro`), and the release workflow clones their current HEAD unpinned on every build. Every push to `main` deletes the previous release and publishes a new `latest`, and the app installs that release over itself at startup, **on by default**, checked only against a SHA-256 from the same release. There is **no licence**. Re-check it once it has versioned releases, pinned dependencies, a licence and an update you have to agree to.

**Project.** The repo was created 2026-11-24 and has 23 commits by one author, 1 star and 1 fork. The owner account dates from 2023 (5 followers, 22 repos). It has **no licence file** (all rights reserved by default), and `fearkov/3dsrecomp` has no licence either (`zakuro` is MIT). It has 44 files:
- `tools/blueorb`: the Rust CLI and app builder, about 700 KB of source, including a 277 KB `enhancer.rs` that string-patches zakuro's source and the updater, co-op and Discord modules;
- `tools/installer` and `tools/launcher`;
- `config/symbols.txt`, `blueorb.toml` and four small C++ overrides.

The radar's "thin source, bare exe" holds: what the game runs on is not in this repo. The comments and identifiers are French.

**Releases and CI.** `.github/workflows/ci.yml` builds on Windows, macOS and Linux runners, runs `blueorb release`, and then, on every push to `main`:
- deletes every non-`v*` release and the `latest` tag (`gh release delete â€¦ --cleanup-tag`);
- recreates `latest` with the four binaries and an `update-manifest.json`.

So there is never more than one release and no version numbers. The current one was published 2026-11-27 15:33 by `github-actions[bot]` from `a47eaac` (run successful), and the manifest names the same commit. During the build, `standalone.rs` runs `git clone --depth 1` of `https://github.com/fearkov/3dsrecomp.git` and `â€¦/zakuro.git` (no commit pin), then `cargo build`.

| Asset | Bytes | SHA-256 (= GitHub digest) |
|---|---|---|
| `BlueOrb-Windows-x64.exe` | 24,571,392 | `c2c7d2e834f31ccec1493547f278aad6cca3d11c1a9549ebd31937e75006b46d` (= the manifest's) |
| `update-manifest.json` | 605 | `5a057a14â€¦02dc` |
| macOS `.dmg`/`.zip`, Linux AppImage | | not downloaded |

**`BlueOrb-Windows-x64.exe`** (unsigned, no version resource, MSVC Rust build from the CI runner):
- **Imports:** `ws2_32` (sockets: the co-op), Media Foundation (camera enumeration), OpenGL/wgpu, `ADVAPI32` only `RevertToSelf`/`ImpersonateAnonymousToken` (Rust std), and no registry writes. It embeds cranelift, wgpu and cpal.
- **Notable strings:**
  - `%APPDATA%\3dsrecomp`, `%APPDATA%\zakuro`, `%LOCALAPPDATA%\zakuro\tools`, `pipelines.bin`;
  - `zig-x86_64-windows-0.17.0.zip` with its SHA-256 `b5663f69â€¦eb8c428` and `https://ziglang.org/download/community-mirrors.txt`;
  - the update URLs, `apply_update.bat` and `cmd.exe /e:ON /v:OFF /d /c`;
  - `powershell -NoProfile -NonInteractive -WindowStyle Hidden -Command`;
  - the Discord, GameTDB cover and PokeAPI sprite URLs.
- **Setup download:** on first use it fetches Zig 0.17.0 from ziglang.org or a community mirror and checks it against the pinned SHA-256 (the same hash xcde-ns2-recomp pins).

**What it does with your dump** (README, `blueorb.toml`, `rom3ds.rs`):
- **Dump:** your decrypted `.3ds`/`.cci` of PokÃ©mon Alpha Sapphire **USA Rev 2** (`CTR-P-ECLA`, title `000400000011C500`), with `code.bin` checked against SHA-256 `b7f9ce60â€¦b7c16`.
- **Build:** 3dsrecomp translates the ~75,000 functions of `code.bin` and the 145 CROs to C, which Zig compiles and links with the zakuro runtime. The app then boots that build.
- **No game data** in the release (the CI builds the "zero-ROM" app).

**Network.**
1. **Self-update, automatic by default.** At start the app GETs `https://github.com/Louka2b/BlueOrb/releases/latest/download/update-manifest.json` (with `curl.exe`). If the manifest's commit differs from the built-in one and the setting `auto_update` is on (the default; a checkbox in the pause menu), it downloads the exe, compares it with the manifest's SHA-256, and writes and runs `apply_update.bat` (hidden `cmd`) to swap the exe and restart. The hash only proves the download matches the manifest beside it in the same release. Whatever the latest push to `main` builds, including whatever the two unpinned upstream repos hold at that moment, replaces the installed exe.
2. **Co-op:** UDP LAN discovery on `0.0.0.0` with broadcast, and direct IP:port joining.
3. **Discord Rich Presence:** local IPC, with image URLs passed to Discord.

No telemetry found.

**Couldn't verify:** what 3dsrecomp and zakuro contained at build time (unpinned); the macOS/Linux builds.

---

### 3. onimusha-dod: FaresAl-jaar/onimusha-ps2recomp, rolling `latest` (Onimusha: Dawn of Dreams, PS2)

**Verdict: lowâ€“medium (provenance; ships recompiled game code). Add as an experimental tile with `archive: false`.** The radar called it Onimusha (Warlords), but it is **Onimusha: Dawn of Dreams** (Onimusha 4): the recompiler config targets `SLUS_211.80`, and the launcher checks for `SLUS_211.80`/`SLUS_213.62` on Disc 1/2.
- **In its favour:** the Windows zip is built by GitHub Actions from the public tree (the run for HEAD `427d79a` succeeded and the release body names that commit), it is GPL-3.0, and neither exe has any network code.
- **Against it:** a three-day-old project by one developer that is heavily AI-assisted (its notes are addressed to Codex). The game is early: it gets through the intro into Stage 1, and "parts of the 3D scenes are still missing".

**Project.** The repo was created 2026-11-24 and has 44 commits by one author. The owner account dates from 2023 (0 followers, 15 repos). It is GPL-3.0 and a non-fork import of ran-j/PS2Recomp (recompiler, runtime and IOP), plus an Onimusha launcher, config, tools and research notes. It has 12,239 files. **11,792 of them (about 177 MB) are `ps2xRuntime/src/runner`: the game's EE code recompiled to C++, committed to the public repository.** `research/` also holds EE-RAM, GS-VRAM and VU1 dumps of the running game. This is copyrighted game code in public view, so the repository could be taken down.

**Releases and CI.** `onimusha-windows.yml` builds on `windows-latest` on every push to `main`: the launcher, then the runner (`ps2EntryRunner.exe` renamed `Onimusha.exe`). It zips them with `onimusha/README.txt` and updates one prerelease tagged `latest` (`softprops/action-gh-release`), so the asset is replaced in place on each push. The separate `build` workflow (tests) failed for `427d79a`.

| Asset | Bytes | SHA-256 (= GitHub digest) |
|---|---|---|
| `OnimushaPC-windows-x64.zip` (uploaded 2026-11-27 08:58 by `github-actions[bot]`) | 43,770,169 | `e046043fb76729ffc93bea7653c9d71a0d8e34284ed6497a5ead46404d1cba1e` |

**What's in it** (31 files, flat):
- **`Onimusha.exe`** (107 MB, 105 MB of it code, unsigned): the recompiled game. It imports FFmpeg (videos), the CRT, USER32/GDI32/WINMM and `SHELL32` drag-and-drop only. No network, registry, process or shell-execute imports, and the only URLs are raylib credits.
- **`OnimushaLauncher.exe`** (2.7 MB, unsigned, `asInvoker` manifest): an ImGui/SDL front end. It imports registry *reads* (SDL), `CreateProcessW` (starts `Onimusha.exe`) and `ShellExecuteW` (opens the game folder), and no network.
- Runtime DLLs: FFmpeg 61, SDL2, OpenEXR/Imath, libjxl, libwebp, brotli, freetype, harfbuzz, zlib.
- `README.txt` (equal to `onimusha/README.txt`).
- **No disc data**, but `Onimusha.exe` *is* the game's code recompiled and compiled. Hence `archive: false`, as for TriAevum and GT4Recomp.

**How it runs from your disc** (`launcher/launch.cpp`):
- **Disc:** the ISO picker accepts any `.iso` larger than 128 KB whose root holds `SLUS_211.80`. There is no hash or size check ("dumps differ in size").
- **First PLAY:** unpacks the ISO into `disc1\` beside the exe (about 5 GB).
- **Every PLAY:** runs `Onimusha.exe "<disc1\SLUS_211.80>" --settings "<folder>\settings.json"` with the game folder as working directory.
- **HD textures (optional):** the community "Onimusha HD Remastered Project" `DoD2.5.zip`, picked by you.

**Where things live:** all in the game folder: `settings.json`, `saves\`, `onimusha.log`, `disc1\` (and `disc2\`).

**Proposed entry (`entries-b.json`, `onimusha-dod`):**
- **Install:** `prerelease: true` (the only release is a prerelease) and `archive: false`. Play opens `OnimushaLauncher.exe`, where you pick the ISO; Recompendium hands nothing over.
- **ROMs:** Disc 1 `SLUS-21180` and, optionally, Disc 2 `SLUS-21362`.
- **Preserved:** `saves`, `disc1`, `disc2`, `settings.json`.
- **Validation:** it validates against `src/shared/schema.ts`, alone and merged into the catalog.

**Couldn't verify:** that the generated runner matches what PS2Recomp produces from a retail ELF (no dump); gameplay.

---

### 4. xcde-s2: Duck912/xcde-ns2-recomp v0.1.0 (Xenoblade Chronicles: Definitive Edition, Switch 2 Edition)

**Verdict: lowâ€“medium (provenance). Add it as an alternative tile beside `xcde`** (a different project from the Eden entry). It follows the Hookshot/Snap pattern: a portable zip whose launcher builds the game from your dump.
- **In its favour:**
  - all shipped setup scripts equal the tag;
  - every download is pinned by SHA-256;
  - the launcher's own update needs a click and is checked against GitHub's digest;
  - the game has no network code.
- **What keeps it from Low:**
  - hand-uploaded and unsigned;
  - a four-week-old account;
  - the v0.1.0 zip was replaced in place once ("the 0.1.1 launcher update is folded into a replaced 0.1.0 release");
  - prebuilt parts (the runtime DLL, the NVN-HLE library and a bundled recompiler newer than the repo's copy) can't be tied to the source.

**Project.** The repo was created 2026-11-26 from an import of weile10000/xc2-ns2-recomp with its history (100+ commits; authors include the upstream's). It is GPL-3.0-or-later and has 1,800 files:
- `launcher/`: Tauri, Rust + JS;
- `tools/setup`: the Python setup engine;
- `xcde/`: hook-site lists, the supported build;
- `third_party/fefw-recomp`: the runtime and nxrecomp, 1,538 files.

The owner account was created 2026-10-30 (5 followers, 8 repos). The repo carries `deepseek.md`/`gemini.md` agent notes. Its only workflow, "repository checks", is failing, and no release is CI-built.

**Release v0.1.0** (published 2026-11-26 23:49, not a prerelease, uploaded by the owner):

| Asset | Bytes | SHA-256 (= GitHub digest) |
|---|---|---|
| `xcde-ns2-recomp-0.1.0-windows-x64.zip` (re-uploaded 23:49) | 25,576,585 | `6a38d15038908a2d1e89a2fc12fae532d7413e243ac007e2ef62aef3b7498afd` |
| `n2den-nvnhle-0.1.0-windows-x64.zip` (fetched by setup) | 36,039,445 | `9c47c2404d1aa74cb833a272fa8932efaec8d4ae7d3005ef8fb40ce6cbfca293` (= the pin in `xcde_setup.py`) |
| `n2den-nvnhle-src-0.1.0.zip` | 19,671,608 | not downloaded (`3c3b866dâ€¦c14c6`) |

Tag `v0.1.0` = `27403b7` = HEAD.

**What's in the zip** (206 entries):
- `xcde-launcher.exe`: 4.2 MB, unsigned, "xcde-launcher 0.1.0";
- `runtime\xc2_rt.dll` (25 MB, unsigned) and `xc2_rt.lib`;
- `engine\xcde_setup.py` and `xc2_setup.py`;
- `tools\analysis\nup_extract.py` and `tools\mods\exefs_patch.py`;
- `tools\python`: python.org **3.13.17** embeddable, `python.exe` validly PSF-signed, `._pth` with `Lib\site-packages`; packages capstone 5.0.9, lz4 4.4.5, zstandard 0.25.0, `nxrecomp` and `games`;
- `xc2\src`, `xcde\` (supported build and hook sites), `third_party\nxrecomp` headers, licences;
- no game data.

The NVN-HLE zip holds one 125 MB static library, `n2den_nvnhle_bundle.lib`, plus a header and licences.

**Source match.**
- **The 11 shipped scripts, configs and site lists equal tag `v0.1.0`** by git blob hash (`engine\*` â†’ `tools/setup/*`).
- **The bundled recompiler does not equal the repository's copy.** In `site-packages\nxrecomp` + `games` (34 files), 17 equal `third_party/fefw-recomp/recomp/` at the tag. 10 differ (`__main__.py`, `program.py`, `eh.py`, `lift/a64.py`, â€¦), and 7 aren't in the repo or upstream at all (`fps.py`, `games/xc2ns2/config.py`, `games/mpr/*` for Metroid Prime Remastered). It is a newer nxrecomp. The fefw-recomp upstream named in the credits isn't public (404).
- I read the bundled files: pure Python, no network, `subprocess`, `eval`/`exec` or obfuscation.

**`xcde-launcher.exe`** (Tauri + WebView2):
- **Imports:** no network DLL (WebView2 and the Rust code use `curl.exe`/`tar.exe` from System32), registry *reads* only, `ShellExecuteW`, and comctl32 task dialogs.
- **Strings:** the GitHub API, the Streamline URL with its SHA-256 `32041e51â€¦956b`, AMD FidelityFX URLs at `v2.4.0`/`v1.1.4` with hashes (`fsr.rs`), and the WebView2 bootstrapper link.
- **Update** (`launcher/src-tauri/src/update.rs`, `src/main.js`):
  - At every start, unless `skip_update_check` is set in its settings, it GETs `api.github.com/repos/Duck912/xcde-ns2-recomp/releases?per_page=20` and only shows a dot.
  - **Update** downloads the package with `curl.exe`. It **refuses to install unless the file matches the SHA-256 digest GitHub lists for the asset**, unpacks it with `tar.exe`, moves the old files to `update\old` and rolls back on failure.
  - The player's files aren't in the zip and stay.
- **Steam:** "Add to Steam" writes a shortcut only when clicked, and may close Steam after asking.
- **Mods:** local only (`mods\`, `nxrt.ini [mods]`). No GameBanana or other mod downloads.
- **Launch:** starts `xcde.exe` with environment variables from `launch.env`/`nxrt.ini` (saves at `NXRT_FS_SAVE_DIR=<game>\save`).

**`xc2_rt.dll`** (the game runtime):
- **Imports:** no network imports (no ws2_32, WinHTTP or WinINet), registry reads only, `ShellExecuteW`/`CreateProcess` (SDL), `WINTRUST`/`CRYPT32` (checking the signed vendor DLLs), and Media Foundation (movies).
- **One stray string:** `api.ynet-fun.xyz`, Eden's default multiplayer lobby host, left over in a settings struct from the Eden-derived NVN-HLE code. With no socket API imported, it can't be contacted.

**How the game is built from your dump** (`engine/xcde_setup.py`, `launcher/src-tauri/src/dump.rs`):
- **Dump:** *Xenoblade Chronicles: Definitive Edition â€“ Nintendo Switch 2 Edition*, main build `BB7B2F62784F5FAA1282AA5F5C61EF168763DCD7` (2.0.0; `xcde/supported_builds.txt`), with the add-on **`0100FF500E34B001`** (the upgrade pack, `dlcver.bin` 2.0.0). It takes a `.nup` (unpacked by `nup_extract.py` into `<game>\nup_dump`, tens of GB) or ExeFS + RomFS + add-on folders. No keys are used. One worldwide title.
- **Downloads during setup**, all https and SHA-256-checked (`download_verified`):
  - Zig 0.17.0 from ziglang.org (`b5663f69â€¦eb8c428`);
  - NVIDIA Streamline 2.14.16 from NVIDIA's GitHub (`32041e51â€¦956b`; skipped with `--no-streamline` or the unticked box);
  - the NVN-HLE library zip from this repo's v0.1.0 release (`9c47c240â€¦a293`).
- **Build:** about 5â€“10 minutes: it lifts the game's modules with nxrecomp, compiles them with Zig and links `xcde.exe` into the game folder. RomFS and add-on are linked by junction (`cmd /c mklink /J`; Python resolves `cmd` to System32 here), or copied on drives without links.

**Where things live (the game folder; the package folder by default):** `xcde.exe`, `save\account\<uid>\`, `save-backups\`, `nxrt.ini` (F1 menu), `controls.ini`, `launch.env`, `mods\`, `shader_cache\`, `build\`, `nup_dump\`, `upscalers\`, `work\logs`, `update\old`. The launcher's settings are in `%APPDATA%\io.github.duck912.xcde-ns2-recomp\launcher.json`; it takes over settings from the upstream's app id once.

**Proposed entry (`entries-b.json`, `xcde-s2`):**
- **Tile:** `alternativeTo: "xcde"`, so it shares a tile with the Eden entry.
- **Install:** the zip from `releaseTag ^v\d+\.\d+\.\d+$`. Play opens `xcde-launcher.exe`, which does Build and Play itself; no ROM is handed over.
- **ROMs:** a `.nup` or folder dump matched by title `0100FF500E34A000` and name.
- **Preserved:** the player's folders (`save`, `nxrt.ini`, `controls.ini`, `mods`, `build`, `nup_dump`, â€¦).
- **After an update:** `afterUpdate` says to press Set up when the launcher asks.
- **Archive:** the archive flag stays default, since the package holds no game code.
- **Validation:** the entry validates against `src/shared/schema.ts`, alone and merged into the catalog, and a broken copy is rejected.

**Couldn't verify:**
- `xc2_rt.dll`, `xcde-launcher.exe` and the NVN-HLE `.lib` against the source (no reproducible build; the NVN-HLE source zip wasn't fetched);
- the source of the bundled newer nxrecomp;
- whether a `.nup` of the Switch 2 Edition carries `0100FF500E34A000` as its base program ID (from the README's add-on ID, not seen in a dump);
- the Linux path; the build and gameplay.

---

## Part C: Group 28 audit: Super3D, OrigamiKingRecomp, LM2 Recomp (Switch)

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each release asset went into its own new, empty folder under `<scratchpad>\audit-28\<slug>\`, with helper scripts kept in a separate folder. Every download was hashed (`Get-FileHash`) and matched GitHub's asset digest (`gh api`). Archives were listed with Windows `tar.exe`, and only the programs, scripts, configs and a few DLLs were extracted. Read-only stdlib Python scripts (`python -I`) read PE imports and strings and listed the PyInstaller generators' contents without running them. Signatures were read with `Get-AuthenticodeSignature`. Each repo was shallow-cloned at its release tag (hooks off) and compared with what ships. Shared binaries were compared by SHA-256 with an installed LAS Recomp and Legends: Arceus (LZ&A) Recomp. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the three zips, which were scanned one at a time.

| Slug | Project | Release | Verdict | Needs | Entry |
|---|---|---|---|---|---|
| sm3dw | vfjoo888/Super3D | v0.1.0 (2026-11-27) | **Low-medium (provenance)** | SM3DW + Bowser's Fury, title `010028600EBDA000`, 1.0.0, extracted exefs + romfs; no keys | proposed: launcher as a one-time setup, then `--play`; self-update turned off |
| origami-king | WenVil/OrigamiKingRecomp | v0.1.0-beta.2 (2026-11-27, prerelease) | **Low-medium (provenance)** | Origami King, title `0100A3900C3E2000`, v1.0.1 only (main build ID `E74395F0â€¦`), extracted exefs + romfs; no keys | proposed: dump passed with `--game-dir`, start screen once, then `--play` |
| lm2hd | williamlavant7-dev/LM2-Recomp | v0.1.2 (2026-11-27) | **Low-medium** (as `dkcr`) | Luigi's Mansion 2 HD, one build (main build ID `A71EC0B9â€¦`), extracted exefs + romfs; no keys | proposed: like `dkcr`; the dump is picked on the start screen |

None of the three releases ships game data, so all three keep `archive: true`.

---

### 1. sm3dw: vfjoo888/Super3D v0.1.0 ("Super Mario 3D World + Bowser's Fury")

**Verdict: low-medium (provenance). You can add it with the proposed entry.**
- **In its favour:**
  - the full source is public under MIT;
  - every shipped script equals the tag;
  - its network code is all visible in that source, and each part is either opt-in or turned off by the entry.
- **Why not "low":**
  - the zip is built and uploaded by hand;
  - the exe is unsigned;
  - the setup runs about 5,000 files of bundled toolchain on your PC: a self-built, unsigned Python 3.12.16, an unsigned clang 23 toolchain and a 78 MB .NET shader translator whose source lives in another repo. None of them could be checked against an upstream release.
  - It is also very early: only World 1 has been tested.

**Not the radar's "SUPER3DX+" lure.** The SUPER3DX+ candidate flagged the same day is `dev1ce369/super3dx-plus-recomp`, and it has nothing to do with this project:
- it comes from a different account (created 2026-11-22, 1 follower);
- the repo was created 2026-11-27 and holds only a README;
- its single asset is `SUPER3DX+.RECOMP.exe` (59.7 MB) with no source;
- it is about *Wangan Midnight Maximum Tune 3DX+* (an arcade racer), not Mario. It credits other people's "Super3DXPlus"/"Re3DX+" and self-updates from its releases.

The two share only the "3D" in the name. Nothing in Super3D references it, and Super3D's own lineage is its author's SuperWonders. Keep treating SUPER3DX+ as a lure.

**Provenance**
- **The account:** `vfjoo888` was created 2026-01-04 and has 8 followers and 2 public repos.
- **The other repo:** `SuperWonders`, a Super Mario Bros. Wonder recomp (MIT, created 2026-11-09, 255 stars).
- **This repo:** created 2026-11-25, with 42 stars, 0 forks and 4 open issues. It has 41 commits by the account, from 2026-11-25 on, and four of them landed after the tag.
- **Built on:** the README credits "the ToTK recomp framework" and SuperWonders. The updater says it is ported from Savage Wind (`botw` in the library), and the shader translator wraps Ryujinx's MIT shader compiler.
- **No CI:** there are 0 workflows and 0 runs.

**Release.** The v0.1.0 tag points to `de51ec34`, committed 01:21 UTC. Its only asset, `Super3D-v0.1.0-Windows-x64.zip`, was uploaded by the owner at 01:27:
- 147,239,595 bytes;
- SHA-256 `d2b6abfb302983e6c06cf5b3c91977ae42db7f593e23662d382a2d7589e5643b`, which equals GitHub's digest.

**What's in it** (6,147 entries under `Super3D\`)
- **`Super3D.exe`** (11,667,456 bytes, unsigned, SHA-256 `8dcce9ebâ€¦7740cdfb2`): the runtime, the launcher UI and SDL, statically linked. `Super3D-launcher.exe` is byte-identical.
  - Imports: WinHTTP, WS2_32, bcrypt/CRYPT32/Secur32, `ShellExecute`, `CreateProcessW`, `RegOpenKeyExW`/`RegQueryValueExW` (reads only) and `SetWindowsHookExW` (SDL's keyboard handling).
  - Its domains: `api.github.com`, `nextendo.network`, Nintendo NEX/BAAS names (only as redirect targets in online mode) and a `127.0.0.1:47823` OAuth callback.
  - No `requireAdministrator`.
- **`renhdrum.dll`, `libc++.dll`, `libunwind.dll`:** unsigned. The renhdrum source is in `third_party/renhdrum`.
- **`superwonders-manifest.txt`:** the release's own file list (size + SHA-256), used by its updater.
- **`update.ini`:** `repo=vfjoo888/Super3D`, with `pubkey=` left empty.
- **`recomplauncher.json`:** a RecompLauncher manifest. It agrees with the entry: setup `game-build/setup_game.py setup --exefs --romfs --data-root {install}/data`, then start `Super3D.exe --play` with `NX_DATA_ROOT`.
- **`game-build\` (the kit that builds the game from your dump):**
  - **Scripts:** `setup_game.py`, `gamebuild.py`, `recomp\` (the AArch64â†’C++ recompiler) and `tools\` (nso2bin, Maxwell shader extraction, ultrawide and menu patches). **All 34 shipped scripts and headers equal tag v0.1.0** (CRLF aside; `gamelib_entry.cpp` equals `runtime/src/gamelib_entry.cpp`; plus an empty `tools\__init__.py`). None has socket, HTTP or urllib code. They start only the bundled Python, clang, ninja and the translator. Link mode (`--romfs-mode link`, not the default) runs a bare `cmd /c mklink /J`.
  - `python\`: **Python 3.12.16, unsigned.** python.org publishes no Windows binaries for 3.12.16, so this is a self-built CPython. It includes `_ssl`/`_socket` and the capstone 5.0.9, lz4 4.4.5, zstandard 0.25.0 and fontTools 4.68.0 packages.
  - `toolchain\`: an llvm-mingw-style clang 23 (`clang-23.exe`, `ld.lld`, unsigned; 5,065 files). It was not compared with upstream.
  - `shadertools\glslc.exe`, `spirv-cross.exe`: **validly signed by LunarG** (Vulkan SDK).
  - `translator\spirv_harness.exe` (78,384,652 bytes, unsigned, SHA-256 `c5f9e27aâ€¦fcffd7d1`): a self-contained .NET single-file bundle holding `Ryujinx.Graphics.Shader`. Its source (`tools/maxwell/spirv_harness`) is in SuperWonders, not in this repo. Only the standard .NET runtime has network classes; it wasn't unpacked further.
- **No game data.** The repo and zip hold no NSO, RomFS, shaders or keys.

**How the game is built from your dump**
- **Needs:** Super Mario 3D World + Bowser's Fury, title `010028600EBDA000`, as **decrypted, extracted `exefs\` (main, sdk, main.npdm) + `romfs\`** folders. No NSP/XCI, and no keys or `prod.keys`.
- **What is checked:**
  - the program ID in `main.npdm`;
  - that the RomFS has `ShaderData\*.szs` and `SystemData\`.
  - **The build ID is not checked for this game** (the build-ID table is Wonder's). But `games/super3d/game.cpp` and `patch_super3d_uw.py` hard-code offsets for **v1.0.0**, so use the base game with no update.
  - No dump hash is published. It is one worldwide title, so a US dump fits.
- **Setup** (`setup_game.py setup`):
  - flattens main and sdk;
  - copies the RomFS into `data\extract\romfs` (several GB; a junction instead with `--romfs-mode link`);
  - extracts and translates the game's Maxwell shaders to SPIR-V with spirv_harness;
  - builds HDR and font assets and a "Quit Game" RomFS mod;
  - compiles the game code with the bundled clang into **`data\game\super3d_game.dll`**, with a `build-id.txt` beside it.
  - About 15 minutes, once.
- **Where things live:** with `NX_DATA_ROOT` everything is in `data\`:
  - `user\save`, `pc-settings.ini` and `launcher.ini` (the exefs/romfs paths you picked);
  - `nx.log`, `mods\`;
  - `nextendo.ini` and `nextendo-rsa.*` (online mode only).
  - Without the variable it uses `data\` beside the exe anyway, or a `data_root.txt` pointer.

**Network: everything it can contact**
1. **Self-updater** (`runtime/src/launcher/updates.cpp`, after Savage Wind).
   - **When:** only on the launcher's configuration screen (in the background) or when you press Check for updates. `--play` never shows it.
   - **What it does:** it asks `api.github.com` for the repo in `update.ini` and downloads the newest `â€¦-Windows-x64.zip`. It checks the zip against **GitHub's SHA-256 digest** and, because `pubkey=` is empty, checks no signature. It checks every file against the release's `superwonders-manifest.txt`, then swaps the files in with a journal and backup.
   - **What turns it off:** it is **off when `SUPERWONDERS_MANAGED` (or `RECOMPLAUNCHER`) is set**, or when the folder looks launcher-managed. **The entry sets `SUPERWONDERS_MANAGED=Recompendium`.**
2. **Nextendo online mode** (`nextendo_client.cpp`, `hle_net.cpp`).
   - **Off by default:** without it, network services answer "no network".
   - **When you sign in and enable it:** it runs an OAuth 2.0 PKCE login in your browser against `nextendo.network` (a third-party service; `NEXTENDO_API` overrides it), with a local callback on 127.0.0.1:47823. It keeps the access/refresh/NEX tokens in `data\nextendo.ini` and makes an RSA key (via `openssl`, if that is on PATH) for its token signer. Game sockets are redirected to Nextendo's servers.
   - Don't enable it unless you trust that service.
3. **Discord Rich Presence:** local named-pipe IPC only, **on by default** (`discord_rpc=1` in `pc-settings.ini` turns it off).
4. **No telemetry** or crash upload found.

**What it installs:** nothing outside its folder. There are no registry writes, services, shortcuts or Defender exclusions, and it doesn't ask for admin.

**Gameplay:** v0.1.0 ("Initial Experimental Release"). The author tested only World 1 on an RTX 5060 Ti, at 200-240 fps. Other worlds, Bowser's Fury and AMD/Intel GPUs are untested. Windows only for now. It has ultrawide (21:9/32:9) and an ImGui settings menu.

**How to add it (proposed entry `sm3dw`).**
- **First Play:** a one-time `setup` runs `Super3D.exe` (its launcher) until `data\game\super3d_game.dll` exists. You pick the exefs/romfs folders there and press Set up game files.
- **After that:** Play runs `Super3D.exe --play` with `NX_DATA_ROOT=%GameDir%\data` and `SUPERWONDERS_MANAGED=Recompendium`.
- **Why the dump isn't handed over:** `copyTo` can't hand over a folder, and the headless `setup_game.py` would run invisibly for 15 minutes when started detached. So the dump is only listed, as with `dkcr`.
- **Validation:** the entry validates against `CatalogGame`, alone and merged into the library.

**Couldn't verify:**
- that `Super3D.exe`, `renhdrum.dll` and `spirv_harness.exe` come from the published source;
- the bundled Python 3.12.16 and clang 23 against any upstream build;
- which SM3DW versions besides 1.0.0 work;
- the setup and the game itself.

---

### 2. origami-king: WenVil/OrigamiKingRecomp v0.1.0-beta.2 ("Paper Mario: The Origami King")

**Verdict: low-medium (provenance). You can add it with the proposed entry.**
- **In its favour:**
  - it is LAS Recomp (`las`, low) carried to Origami King by way of the same author's 13 Sentinels port;
  - every shipped text and source file equals the tag;
  - the toolchain pieces match the audited LAS and LZ&A installs;
  - the game has **no network code** beyond an opt-in LiveSplit client on localhost.
- **Why not "low":**
  - a new, follower-less account;
  - a repo created the day of the release, with squashed history;
  - hand-uploaded zips;
  - an unsigned exe and generator.

**Provenance**
- **The account:** `WenVil` was created 2026-03-22 and has 0 followers. It has 3 repos, all created this week: `13SentinelsRecomp` (2026-11-23, 8 stars), `YokaiWatch1Recomp` (11-27) and this one.
- **The repo:** created 2026-11-27 06:01 UTC, after its own beta.1 tag. 11 stars, 0 forks, 1 open issue.
- **History:** 17 commits from 2026-11-25. The first is "bootstrap OrigamiKingRecomp base framework from 13SentinelsRecomp", so **LAS's history is not kept**. Some commit messages are in Chinese.
- **Licence:** MIT, with copyright lines for Peiikai (LASRecomp), the 13SentinelsRecomp contributors and the OrigamiKingRecomp contributors. GitHub shows it as NOASSERTION because of the three holders.
- **No CI:** 0 workflows and 0 runs.

**Release.** Tag `v0.1.0-beta.2` points to `7f805639` (12:29 UTC, "fixed some build problems"). The asset `OrigamiKingRecomp-v0.1.0-beta.2-windows.zip` was uploaded by the owner at 12:32:
- 85,596,442 bytes;
- SHA-256 `7aa02e7a542d1c6d105bbf023e5893c9ad7997ec171d8f97be477fca8abdc4c2`, which equals GitHub's digest.

Beta.1 came out 6 hours earlier. Both are flagged prerelease, so the entry sets `prerelease: true`.

**What's in it** (145 entries under `OrigamiKingRecomp\`)
- **`OrigamiKingRecomp.exe`** (4,594,176 bytes, unsigned, "0.1.0-dev", SHA-256 `2cca2a0eâ€¦12242af7`).
  - Imports: SDL3, Vulkan, shaderc, FFmpeg, KERNEL32 (`CreateProcessW` for its re-exec and the build tools), `ShellExecuteW` (ImGui links), `RegGetValueA` (the CPU name only) and WS2_32 (the LiveSplit client).
  - **No WinHTTP/WinINet and no update check:** LAS's curl check was removed.
  - Manifest `asInvoker`.
- **`lasgen\`:** `tools/gen.py` frozen with PyInstaller (onedir). `lasgen.exe` is unsigned (SHA-256 `fdb62f83â€¦36bc6d3e`).
  - Its own modules (gen, analyze, game_addresses, lifter, nso, patches, simd_c) contain no socket, HTTP, subprocess or registry code, and their string constants match the tag's `tools/*.py`.
  - The bundled `python312.dll` is **3.12.7, PSF-signed**. capstone.dll, unicorn.dll, lz4 and libffi are byte-identical to LAS's.
  - The bundled tables (`versions.h`, `patches_v1_0_*.h`, `rando\patch_variants.json`) equal the tag.
- **`zig\`:** `zig.exe` is **byte-identical to the LAS install's (official Zig 0.17.0)**, plus slimmed headers and runtime libs.
- **DLLs:**
  - `libshaderc_shared.dll` equals LAS's and LZ&A's. `SDL3.dll` (3.4.18) and `libiconv-2.dll` equal LZ&A's.
  - `libstdc++-6`, `libgcc_s_seh-1` and `libwinpthread-1` differ from LAS's (other MSYS2 builds, unsigned, not verified).
  - FFmpeg 9.0.2 is a new build. Its embedded configure line equals the tag's `tools/build_deps_windows.sh`: LGPL only, `--disable-network`, file protocol only, matroska/mov demux, decoders only.
- **`gamelib-src\`, README, LICENSE, THIRD_PARTY_LICENSES, `recomplauncher.json`:** all equal the tag. The manifest's `repo` field (`OrigamiKingRecomp/OrigamiKingRecomp`) is wrong; it is unused here.
- **No game data.**

**How the game is built from your dump**
- **Needs:** Paper Mario: The Origami King, title `0100A3900C3E2000`, **v1.0.1 only**: `exefs\main` build ID `E74395F066FD8CCB51EC17B39B3DA2C8CF520089`. That is the only `GA_VERSION` in `versions.h`, and other builds are refused.
  - It must be decrypted, extracted **`exefs\` + `romfs\`** with the 1.0.1 update applied.
  - The release omits the NSP/XCI extractor, so no keys are used.
  - No dump hash is published. It is one worldwide title, so a US dump fits.
- **Handover:** `--game-dir <folder>` points at the dump directly, so it isn't copied.
- **The build:** `lasgen` lifts main, sdk and subsdk0 to C, and the bundled Zig compiles **`lasgame_E74395F066FD8CCB.dll` into the data root**, which is the exe's folder. `.gamebuild\` and the Zig cache sit there too.
- **Your dump is only read:**
  - the start screen deletes "game files" only inside `<data root>\extracted`, refusing anything else or any link (`paths.c rt_remove_game_file`);
  - the build writes only to the data root.
- **Where things live:** in the exe's folder: `save\`, `origamiking.ini` (it also remembers `game_dir`), `cache\` (shaders) and `origamikingrecomp.log` (plus 5 backups).

**Network.** None in the game. There is no update check, no telemetry, and FFmpeg has no network. The only socket is **LiveSplit** (Gameplay tab, off by default), which connects to `localhost:16834`. The generator has the stdlib `_socket.pyd`, as every PyInstaller Python does, but its own modules don't use it.

**What it installs:** nothing outside its folder. There are no registry writes and no admin.

**Gameplay:** public beta. Verified: the prologue, Toad Town, Peach's Castle, early dungeons, the Hammer, 1,000-Fold Arms, early battles and the .webm cutscenes.
- One rare shader opcode is missing.
- There is an experimental 60 fps mode, which speeds up some frame-counted scripts.
- Without a Joy-Con, turn Motion Controls off in the game's settings.
- AMD black-screen fixes are in beta.2.

**How to add it (proposed entry `origami-king`).** The ROM spec hands over the dump folder:
- **First Play:** `setup` runs `OrigamiKingRecomp.exe --game-dir %ROM%` (the visible start screen, which builds with a progress bar) until `lasgame_E74395F066FD8CCB.dll` exists.
- **Every Play after that:** `--game-dir %ROM% --play` (straight into the game).
- `--build-only` exists, but it is headless, so it would be invisible when run detached.
- The entry validates against `CatalogGame`, alone and merged.

**Couldn't verify:**
- that `OrigamiKingRecomp.exe`, `lasgen.exe`, the zig runtime libs and the MinGW DLLs come from the tag;
- that the start screen writes nothing into the dump folder when it is given with `--game-dir` (the source says so);
- the build and the game.

---

### 3. lm2hd: williamlavant7-dev/LM2-Recomp v0.1.2 ("LM2 Recomp Beta 1.2")

**Verdict: low-medium, the same as `dkcr` from the same account. You can add it with the proposed entry.**
- It is LAS Recomp with its full history: 2,105 commits, the DKCR commits, then 23 LM2 commits.
- A new 32-bit A32 lifter (`tools/lifter32.py`) is added for this 32-bit game.
- Its binaries are byte-identical to the audited LAS install wherever they can be.
- The game has no network code.
- **The radar's "caution" stands for the same reasons as for DKCR:**
  - an anonymous account with no history;
  - a repo made the day of the first release;
  - three hand-uploaded releases in 8 hours;
  - unsigned own binaries;
  - "made almost entirely with AI" (README).

**Provenance**
- **The account:** `williamlavant7-dev` was created 2026-05-06 and has 0 followers and 2 repos (DKCR-Recomp, LM2-Recomp).
- **The repo:** created 2026-11-27 09:43 UTC. 0 stars and 0 issues.
- **History:** the commits are by "DKCR Recomp"/"LM2 Recomp" (the account's noreply address), unsigned, with `Co-Authored-By: Claude` trailers. There are Peiikai's upstream LAS commits underneath.
- **Licence:** MIT, as LAS.
- **No CI:** 0 workflows and 0 runs.

**Release.** v0.1.0 (09:46), v0.1.1 (10:21) and **v0.1.2** (tag `4c84eea2`, committed 17:42, asset uploaded 17:51, not prerelease). The asset `LM2.Recomp-v0.1.2-windows.zip`:
- 88,793,558 bytes;
- SHA-256 `ecc66ea398f5f0d1de0e8705ced6362c83d3735f97eccfc309f5ae7ccb03954c`, which equals GitHub's digest.

**What's in it** (418 entries; top folder `LM2 Recomp\` holds only `vacuum.exe` and `HOW TO PLAY.txt`, everything else is in `files\`)
- **`vacuum.exe`** (57,308 bytes, unsigned, SHA-256 `d0eb78f1â€¦c6f46041`): a double-click launcher.
  - Its source is `tools/vacuum_launcher.c`, 25 lines. It imports only `CreateProcessW` and `MessageBoxW` and starts `files\lm2recomp.exe`.
- **`files\lm2recomp.exe`** (5,134,336 bytes, unsigned, SHA-256 `3aaa8913â€¦3820176b2`):
  - Imports: SDL3, Vulkan, shaderc, FFmpeg, KERNEL32/USER32/SHELL32 and `RegGetValueA` (the CPU name).
  - **No WS2_32, WinHTTP or WinINet**, not even loaded dynamically.
  - Its only URLs are this repo's releases API and release page. Manifest `asInvoker`.
- **`files\lm2gen\`:** `tools/gen.py` frozen with PyInstaller.
  - `lm2gen.exe` is unsigned (SHA-256 `9872b969â€¦2c66255b`). Its modules include `lifter32`. Its own modules have no socket, HTTP, subprocess or registry code, and their strings match the tag's `tools/*.py`.
  - `python312.dll` (3.12.10, PSF-signed), every `.pyd`, VCRUNTIME, capstone, unicorn, lz4 and libffi are **byte-identical to the LAS install**. `ucrtbase.dll` is Microsoft-signed.
  - The tables `versions.h` and `patches_lm2hd.h` equal the tag.
- **`files\zig\zig.exe`:** byte-identical to LAS's (official Zig 0.17.0).
- **DLLs:** `SDL3.dll` (3.4.20), `libshaderc_shared`, `libiconv-2`, `libstdc++-6`, `libgcc_s_seh-1` and `libwinpthread-1` are all **byte-identical to the LAS install**.
  - FFmpeg is DKCR's configuration: LGPL, `--disable-network`, file protocol, plus the mp4 muxer and the Media Foundation/mpeg4/aac encoders for recording.
- **`gamelib-src\`, README, LICENSE and `HOW TO PLAY.txt`:** equal the tag (`docs/release/HOW-TO-PLAY.txt`).
- **No game data.**

**How the game is built from your dump**
- **Needs:** Luigi's Mansion 2 HD for Switch, as **decrypted, extracted `exefs\` + `romfs\`** folders.
  - The only accepted build is `exefs\main` build ID **`A71EC0B9FF4F54CB41A5DE4CF7472D899EDCC561`** (`versions.h`), and an unknown one is refused.
  - **The project states neither the title ID nor which game version that is.**
  - No dump hash is published. No XCI/NSP and no keys.
- **Setup:** the start screen asks for the folder, **copies it into `files\extracted\`**, then runs lm2gen and Zig in a progress window. It takes 20-60 minutes and about 8 GB, and resumes if closed.
  - Passing the folder as an argument would build inside the dump folder (LAS behaviour), so the entry doesn't hand it over, as with `dkcr`.
- **Leftovers from DKCR:**
  - the README still describes DKCR;
  - the runtime still reports **DKCR HD's program ID (`01009D901BC56000`) and add-on base** to the game;
  - the crash explainer's RomFS count (362) is DKCR's.
  - These are harmless to safety but signs of haste.
- **Where things live:** all in `files\`: `extracted\`, `save\`, `lm2recomp.ini`, `cache\`, `recordings\` (F8), `fonts\` and `lm2recomp.log`.

**Network**
1. **Release check, start screen only:** `C:\Windows\System32\curl.exe` fetches `api.github.com/repos/williamlavant7-dev/LM2-Recomp/releases?per_page=100` and shows a link. It downloads nothing. **`LARECOMP_NO_UPDATE_CHECK=1` turns it off; the entry sets it.**
2. **The game:** nothing. There is no socket code at all, LAS's LiveSplit client is not built in, and FFmpeg has no network.
3. **No telemetry.**

**What it installs:** nothing outside its folder. There are no registry writes and no admin.

**Gameplay:** very early beta. Three releases in one day added 60 fps pacing and then a frame-rate setting (30-360). There are no issues yet to judge it by.

**How to add it (proposed entry `lm2hd`).** Modelled on `dkcr`:
- `exePath` `files\lm2recomp.exe` (not `vacuum.exe`, which exits at once), with `LARECOMP_NO_UPDATE_CHECK=1`.
- `preserve` keeps `files\extracted`, the saves, the settings, the cache and the recordings.
- The dump is listed as a `dir` and picked on the start screen.
- The entry validates against `CatalogGame`, alone and merged.

**Couldn't verify:**
- that `lm2recomp.exe`, `lm2gen.exe`, `vacuum.exe` and the zig runtime libs come from the tag;
- the title ID and game version behind build ID `A71EC0B9â€¦`;
- the build and the game.
