# Group 22 audit: Ace Combat 6, Soulcalibur V Online, Star Fox: Assault, Mega Man 2, Aladdin

Picked from the Recomp Radar page on 2026-11-18 and audited in parallel parts. Static analysis only: nothing downloaded was run or loaded. Each part below keeps its own summary table and per-project sections.

Added to games.json: ac6, scv, sfassault, mm2. Held (medium): aladdin (its first run downloads an unpinned, unchecked "latest" toolchain and runs it, like re2-claire).

## Part: Group 22a audit: GracemeriaRecomp (Ace Combat 6: Fires of Liberation)

Audited 2026-11-18. Static analysis only. I downloaded both Windows release zips and read them: archive listings, hashes, signatures, the PE import table, strings, and text files compared with the tagged source. Nothing downloaded was run, loaded or installed.

| Slug | Project | Release | Risk | Your dump | Blocker |
|---|---|---|---|---|---|
| ac6 | Dipshet/GracemeriaRecomp | v1.0.0 | low-medium | **no**: there is no Ace Combat 6 image in either ROM folder | needs the USA disc `.iso` (title 4E4D07D1) |

---

#### 1. ac6: Dipshet/GracemeriaRecomp v1.0.0 ("Ace Combat 6: Fires of Liberation (GracemeriaRecomp)")

**Verdict: low-medium. You can add it, but it can't play here yet: you have no Ace Combat 6 dump.** It is a XenonRecomp static recompilation of the Xbox 360 game, with its own runtime and a Vulkan renderer that writes SPIR-V directly. It is the successor to AC6Recomp (sal063/AC6_recomp, Rexglue-based, BSD-3-Clause).
- **Security:** the code is clean. The only network call is a GitHub update check, which the entry turns off. There is no telemetry, no registry write, no admin prompt and no Defender exclusion.
- **Why not "low":** the provenance is thin.
  - The two exes are unsigned and were uploaded by hand.
  - There is no CI.
  - The repo is one squashed commit, created 4 minutes before the release.
  - The exe can't be rebuilt to compare, because building it needs the game's `default.xex`.
- **Your dump:** you don't have one.

**Release.** v1.0.0, "Initial release version" (published 2026-11-18 00:10 UTC, not a prerelease), is the only release. Its three assets were all uploaded by `Dipshet`:
- `GracemeriaRecomp-1.0.0-windows-x64.zip` (AVX2 build): 15,191,947 bytes, SHA-256 `1d218844d9320d9cc15041b67a089b70cef70c20793ed4fe4b918d6a7f4143eb` (equals GitHub's digest). 421 downloads.
- `GracemeriaRecomp-1.0.0-windows-x64-compat.zip` (x86-64-v2 / SSE4.2 build): 15,165,041 bytes, SHA-256 `4859ff6ceb565a02b724b72608ac2dd4492eb433cfeeb21c40683b9b256b9dc4` (equals GitHub's digest). 79 downloads.
- `GracemeriaRecomp-1.0.0-linux-x64.tar.gz`: 14,764,471 bytes (Linux, not inspected).

Both Windows zips have the same layout:
- `AceCombat6.exe`, unsigned and with no version resource:
  - AVX2 build: 50,424,832 bytes, SHA-256 `9a95415478122fc9bdfc1c56fc5f1c347ec1983326ff61a2c133b7e73cbf7c17`;
  - compat build: 50,348,032 bytes, SHA-256 `60459a2571769fa85a5e483a8e9bed899e83b9b1d93f79d5a376b48b3af073fb`.
- `licences\LICENSE.txt` (byte-identical to the tag's `LICENSE`, GPL-3.0) and `licences\THIRD_PARTY_LICENSES.txt`;
- empty `dlc\`, `mods\` and `saves\` folders.

There are no DLLs at all: SDL3, ImGui, FFmpeg's XMA/WMA Pro decoders and FSR 3.1 are linked statically. Vulkan comes from the GPU driver's `vulkan-1.dll`.

**What it needs**
- **Dump:** Ace Combat 6: Fires of Liberation, **the North American Xbox 360 disc, title `4E4D07D1`**, as an `.iso`.
  - Europe (its `default.xex` is version 9) and Japan are refused. `main.cpp` reads the image's `default.xex` and accepts it only if its XEX entry point (`0x821F5ED0` per `AC6.toml`) is one of the recompiled functions.
  - No title update is needed: `tu_mission_check.cpp` carries TU1's mission 6 soft-lock fix on the base image.
  - No hash is published.
- **Your dump: not owned.** `the ROM folder` holds only `Forza Horizon (USA) (...).iso`; `a ROM folder` has no `x360` folder; its `xbox` folder holds only `Halo (USA).iso`, and `the ROM folder` only Two Towers and PGR2.
- **Handover:** `fs::FindIsos()` takes `AC6_ISO` (a path) first; otherwise every `*.iso` in the first folder that has one, from the exe's folder up through its parents. The entry passes `AC6_ISO=%ROM%`, so nothing is copied. There is no installer or import step: the game reads the image directly every launch. A loose `default.xex` (argument or `AC6_XEX`) is for development only.
- **Requirements:** Windows 10/11 x64, AVX2 and a Vulkan 1.2 GPU. On a CPU without AVX2, the AVX2 exe tries to start `AceCombat6_compat.exe` beside itself (`cpu_level.cpp`); that file isn't shipped, so it shows a message box pointing at the compat zip.
- **Where things live:** all in the game folder: `saves\` (staged writes, `.backup\` versions, deleted saves moved to `.trash\` and never destroyed); `ac6_settings.toml` (the F4 overlay writes it); `ac6_runtime.log` and `package_log.tsv`; `shadercache\`; `mods\`, `dlc\` (plus `dlc_report.txt`) and `localization\`; `dump\`. DLC is also read from a `dlc` folder next to the `.iso`; packages for other titles and title updates are rejected.

**Provenance**
- **The account:** `Dipshet` was created **2026-02** and has 3 followers and 2 public repos. One is a fork of `sal063/AC6_recomp`, where Dipshet is the **top contributor (61 commits, against the founder's 26)** and published all three of its releases (v1.0.0-beta to beta.2, 2026-08). The other is GracemeriaRecomp, created 2026-11-18 00:05 UTC, with 28 stars, 0 forks and 0 issues.
- **History:** exactly one commit, `f6952c95` "Initial commit of GracemeriaRecomp" (= tag `v1.0.0`, 1,638 files), by Dipshet's noreply address. Unsigned, no co-author trailers, no AI markers found.
- **Licence:** GPL-3.0. `thirdparty/README.md` lists SDL 3.4.18 and ImGui 1.93.0 (submodules), FidelityFX SDK 1.1.4 (patched), FFmpeg n8.1.3 (trimmed, LGPL), plume, o1heap, RenoDX, SMAA, XeGTAO, xxHash and XenonRecomp/XenosRecomp (MIT).
- **No CI:** no `.github` folder and 0 Actions runs. The zips' file times (00:22, +0100) put the build about 40 minutes before the commit; the upload came 4 minutes after it. Both exes are `AC6_RELEASE` (self-updating) builds; the compat exe holds only the `-windows-x64-compat.zip` suffix, as the `AC6_X86_V2` branch says it should.
- **What I checked:** `LICENSE` is byte-identical to the tag; the exes' strings and imports match what the tagged source implies; the repo's only binary is `shipped_pipelines.bin` (296 KB of pipeline-cache data); the build-only `toolchain\setup.bat` pins llvm-mingw 20261006, Ninja 1.13.2 and DXC 1.9.2609 by SHA-256.
- **Can't verify the exe:** the game code is generated from `default.xex`, so the exe can't be rebuilt from the tag without the game.

**Network: everything it can contact**
1. **At every start:** one HTTPS GET to `api.github.com/repos/Dipshet/GracemeriaRecomp/releases/latest` (`update/updater.cpp`, WinHTTP, user agent `GracemeriaRecomp/1.0.0`).
   - If a newer tag has a matching asset with a GitHub `sha256:` digest, the overlay's Game tab offers it. **Nothing installs without a click**, unless `AC6_UPDATE_AUTOINSTALL=1` is in the environment.
   - On Install it downloads into `update\`, checks the size and SHA-256 against GitHub's digest (integrity only, not a signature), unpacks with System32 `tar.exe`, and swaps the files, keeping `*.old` until the next start; a journal finishes a swap that was cut off.
   - `AC6_UPDATE_API` and `AC6_UPDATE_AUTOINSTALL` are honoured only from the real environment, never from the settings file.
   - **`AC6_CHECK_UPDATES=0` turns the start-up check off, and the entry sets it.** An environment value beats the file's (`settings.cpp` `Apply`). The overlay can still check by hand.
2. **Nothing else.** The PE imports WINHTTP and no ws2_32. The game's Xbox Live/socket imports (`NetDll_socket`â€¦) are failing stubs; no online play. Other URLs in the exes are licence, documentation and ffmpeg error strings. No Discord RPC, telemetry or crash upload. `ShellExecuteW` is reached only via `SDL_OpenURL`, to open the DLC folder.

**What it installs:** nothing system-wide. No admin, no services, no Defender exclusions. Registry calls are reads only (`RegOpenKeyExW`/`RegQueryValueExW`/`RegGetValueW`, e.g. AppsUseLightTheme). It can start itself (in-game restart), `AceCombat6_compat.exe` (only without AVX2) and `tar.exe` (only for an update you click). Uninstall = delete the folder.

**Plugins:** `plugin/plugins.cpp` loads every `mods\<name>\*.dll` at start and calls its `ac6_plugin_init`: native code with full user rights, hooking six game functions. Nothing ships in `mods\`. `AC6_PLUGINS=0` turns loading off. Texture and file mods are data only.

**Gameplay:** the README presents it as complete: any resolution and aspect ratio, high frame rates, FSR 3.1, HDR, AO and reflections; DualSense triggers, HOTAS, AC7-style keyboard and mouse (off by default); English and Japanese voice; DLC. Known issues: North America only; pre-2022 AMD drivers show the canopy through the cockpit panel (`AC6_DYNAMIC_RENDERING = "0"`); no online play. The repo is a day old with 0 issues and about 500 downloads, so there are no outside reports yet.

**Couldn't verify:** that the exes were built from tag `v1.0.0` (needs the game's `default.xex`); gameplay; the Linux tarball.

## Part: Group 22b audit: SC5 Online (Soulcalibur V, Xbox 360)

Audited 2026-11-18. Static analysis only: I downloaded the release assets and read them (archive listing, hashes, signatures, strings, text files compared with the tagged source, the bundled LLVM compared with LLVM's official build). Nothing downloaded was run, loaded or installed.

| Slug | Project | Release | Risk | Your dump | Blocker |
|---|---|---|---|---|---|
| scv | Jstackzz/scv-recomp | v0.1.1 | low-medium (online parts need care) | **no**: no Soulcalibur V disc or title update in either ROM folder | needs the World disc image and title update 1 |

---

#### 2. scv: Jstackzz/scv-recomp v0.1.1 ("Soulcalibur V (SC5 Online)")

**Verdict: low-medium. It is safe enough to add, but you can't play it yet: you don't have the dump.** It is a ReXGlue static recompilation of Soulcalibur V (Xbox 360) with rollback netplay, by the author of MK3D Online and MK9 Online, using their launcher and server. The zip holds no game code: `SC5Launcher.exe` checks your disc image and title update, extracts them and compiles the game on your PC with the bundled LLVM.
- **Provenance:** **no CI**: every binary of the author's own (launcher, game host, ReXGlue runtime and codegen) was built on the author's PC, uploaded by hand and is unsigned. The account is from 2025-06 and the repo is one day old. All 3 commits are co-authored by Claude.
- **Toolchain:** the bundled clang and lld-link are **byte-identical to LLVM 23.1.4's official build**; every other third-party DLL is signed by Microsoft or Qt.
- **Network:** **always online while the launcher runs** (TLS with a pinned certificate to the author's server `129.80.13.245:7797`, Oracle Cloud, Virginia); a UPnP port mapping on your router, on by default; your IP goes to opponents in direct matches; once signed in, crash, desync and F3 reports go to the server; a self-updater where the server names the URL and the SHA-256 and the launcher asks before installing.
- **System changes:** none. No admin, no registry writes, no Defender exclusions.

**Release.** v0.1.1 (tag `v0.1.1` â†’ `7c6b91d`, published 2026-11-18 01:03 UTC, not a prerelease) is the only release; 0.1.0 is a commit with no release. Both assets uploaded by `Jstackzz` (7 downloads):
- `SC5-Online-0.1.1-windows.zip`: 106,910,146 bytes, SHA-256 `aa56f2ab32a38b4fc2a418cef3a3040bb6ce579f23acff5da2ae610df3115cef` (equals GitHub's digest, the `.sha256` asset and the release notes).
- `SC5-Online-0.1.1-windows.zip.sha256`: 96 bytes.

One top folder `SC5-Online\` with 951 files: `SC5Launcher.exe` (4,075,520 bytes, unsigned, version 0.1.1, company "Jstackzz", `asInvoker`) and Qt 6 with plugins; `defaults.ini` (server address and certificate fingerprint); `VERSION.txt` = "SC5-Online 0.1.1, packaged 2026-11-17 20:02"; `docs\`, `LICENSES\`, dxcompiler/dxil and the VC++ runtime; `toolchain\` (clang.exe, lld-link.exe, ninja.exe, 322 clang headers); `games\sc5\` with `host\sc5.exe` (3,888,128 bytes, unsigned), `sdk\bin\` (`rexglue.exe`, `rexruntime.dll`, `rexgpu-xenos.dll`, unsigned, ReXGlue v0.10.0 plus the project's patch), `project\`, `player\`, `build.ninja` and `build-game.cmd`.

**What it needs**
- **Dump: Soulcalibur V (World), Xbox 360**, title `4E4D083D`, media `165FAD4F`, the only Xbox 360 release (USA/Europe). The disc image is an `.iso` (XGD2/XGD3 or XISO); the author's is 8,738,846,720 bytes with Redump SHA-1 `43dbb40b9ef4e5a651623ada40ed4eb2066017d5`. The launcher checks `default.xex`: SHA-1 `dfe4d5e1e9198bc9df6db46ddf2bdf2a5cbf3f80`, version 0.0.0.2.
- **Plus Title Update 1**, the extensionless package `TU_174Q21T_0000008000000.0000000000082` (872,448 bytes, STFS `LIVE`); its `default.xexp` must be SHA-1 `47a09662fd3fe376d283208fcd8a31eee819c736` (0.0.0.2 â†’ 0.0.1.2). Your own DLC packages are optional. Any other region, print, update or modified file is refused, because both players must run the same code.
- **Your dumps: not owned.** `the ROM folder` holds only Forza Horizon; `a ROM folder` has no x360 folder; no `TU_*` package or Soulcalibur V file in either tree.
- **Handover:** no headless builder; the launcher does it in-process. `SC5Launcher.exe --extract <iso>` opens the Build page with the ISO filled in (the title update is picked there once). It extracts the disc into `games\sc5\disc\`, then `build-game.cmd` runs `rexglue codegen` and the bundled ninja/clang/lld to build `sc5game.dll` (about 25-30 s on a 16-thread PC) and writes `built.txt`. A new release with another `project\VERSION` rebuilds by itself at the next start without the disc.
- **Where things live:** beside the exe: `sc5-launcher.ini` (settings, server, the 30-day login token), `sc5-launcher.log`, `controls.toml`, `display.txt`, `sessions\`; under `games\sc5\`: `user\` (saves) and `cache\` (shaders).
- **Requirements:** Windows 10/11 x64, a D3D12 GPU, the disc's full extracted size free.

**Provenance:** `Jstackzz` (2025-06-30, 2 followers, 6 public repos incl. `MK-3D-rollback` and `MK9-RollBack`). Repo created 2026-11-17: 0 stars, 0 forks, 0 issues, 3 commits by Jstackzz, each with a `Co-Authored-By: Claude` trailer. MIT for the project's code (ReXGlue BSD-3-Clause, Qt LGPL-3.0, SDL3 zlib). No CI; `tools\package.ps1` documents the local packaging. The ReXGlue patch (33 files) adds no networking, registry or process code. Verified against tag `v0.1.1`: docs, `build-game.cmd`, `game_stub.cpp`, 24 player headers, the codegen tomls, `VERSION` and licences are identical; `toolchain\bin\clang.exe` and `lld-link.exe` equal LLVM `llvmorg-23.1.4`'s official Windows build; `ninja.exe` is Microsoft-signed; Qt is signed by The Qt Company. Not reproducible: `SC5Launcher.exe`, `sc5.exe`, `rexglue.exe`, `rexruntime.dll`, `rexgpu-xenos.dll` (unsigned, hand-built); their strings fit the source, with no injection APIs, registry writes or Defender strings.

**Network: everything it can contact**
1. **The SC5 server, all the time:** `129.80.13.245:7797` (same machine as MK3D/MK9 Online), TLS 1.2+ with the certificate pinned (SHA-256 `D9B10139â€¦A3117C`), reconnecting and pinging every 30 s. Sign-in sends username and password over it; "Remember me" (default on) keeps a 30-day token in plain text in `sc5-launcher.ini`. The server keeps your account, Elo, results and match log and sees your public IP.
2. **UDP to port 7798:** rendezvous, hole punching, relay.
3. **Peer to peer:** the game binds UDP 7001 and talks to the peer the launcher names. **Your IP goes to the opponent** unless *Hide my IP* (`[online] hide_ip=true`) relays everything.
4. **UPnP, on by default:** adds a UDP 7001 mapping "SC5 Online" (1-hour lease). Off with `[online] upnp=false`.
5. **Reports, only while signed in:** crashes and desyncs automatically, F3 captures on keypress; IPs and user paths are masked; none can be turned off separately, and staying signed out stops all of them.
6. **Self-updater:** the server names a version, an **https URL (any host)**, a size and a SHA-256; the launcher asks first, verifies size and hash, unpacks and swaps. The hash comes from the same server that names the URL. A server-side `min-client` can make an update required for online play. No off switch: decline it and update through this launcher.
7. **Support page:** YouTube/Twitch buttons, only when clicked.

**Turning it off:** single player, practice and local versus need no sign-in. To keep the launcher offline set `[server] address=127.0.0.1:7777` and `[online] upnp=false` in `sc5-launcher.ini` (the entry can't set an ini, so this is in its notes).

**What it installs:** nothing system-wide (asInvoker, no services, shortcuts or exclusions); one registry read for Smart App Control. Windows' firewall prompt may appear when `sc5.exe` binds UDP 7001.

**Gameplay:** single player, Training and local versus run. Rollback was tested only on one PC; **no match has been played between two PCs over the internet yet**. Known issues: load hitches, series matches restart the fight, Dampierre only when both have him.

**Couldn't verify:** the five hand-built binaries; what the live server runs or logs; the build and game; online play.

## Part: Group 22c audit: Star Fox: Assault (sfa-recomp), Mega Man 2 Recompiled, AgrabahPort (Aladdin)

Audited 2026-11-18. Static analysis only. I downloaded the Windows release assets into empty scratch folders, checked them against GitHub's digests, extracted them with `C:\Windows\System32\tar.exe`, and read their imports (`dumpbin /imports`), strings and Authenticode signatures. I compared the shipped text and source with the tagged source. Nothing downloaded was run, loaded or installed, and your dumps were only read and hashed.

| Slug | Project | Release | Risk | Your dump | Blocker |
|---|---|---|---|---|---|
| sfassault | Elroy1995/starfox-assault-recomp | v0.2.0 (prerelease) | low-medium | **no**: no Star Fox: Assault image in either ROM folder | needs a full USA `GF7E01` ISO |
| mm2 | gabbycat4/MegaMan2Recomp | v1.0.0 | low-medium | **yes**: `Mega Man 2.nes` (exact data) | none |
| aladdin | testsenvergonha-sys/AgrabahPort | v0.1.0 | **medium** | **yes**: `Aladdin.sfc` (exact) | unchecked "latest" toolchain download on first run |

None of the three installs anything system-wide, asks for admin, adds Defender exclusions or writes the registry. Added sfassault and mm2; held aladdin, as re2-claire was held.

---

#### 3. sfassault: Elroy1995/starfox-assault-recomp v0.2.0 ("Star Fox: Assault (sfa-recomp)")

**Verdict: low-medium (provenance). You can add it. It's playable but early, and you have no disc for it.**

**Is it playable? Yes, in part.** The repo calls itself a decompilation, and that part is 0% decompiled. The release itself is a working static recompilation of the PowerPC code: `main.dol` plus 22 REL modules, about 7,654 functions, with an OpenGL GX renderer, AX audio HLE and an emulated memory card.
- **Works (author's notes):** the whole front end; Mission 1 from start to Oikonny's flagship, with HUD, comms, subtitles and music; the first stage of all ten missions (each started with `--stage` and auto-played for 3 minutes without a crash); the opening cinematic and the attract demo's 4-player VS.
- **Speed:** 60 fps in flight and 30 on foot (the console's own rates), on an i5-1135G7 laptop.
- **Not confirmed:** going from one mission to the next (the crash on leaving a stage was fixed in v0.1.0, but Mission 1 to 2 hasn't been played through).
- **Untested:** later parts and bosses of missions 2 to 10, VS mode menus, the bonus games, indirect textures.
- **Known issue:** short hitches the first time a new effect appears, while its shader compiles. 0 issues, 6 downloads.

**Release.** Two prereleases, both uploaded by `Elroy1995` on 2026-11-18: v0.1.0 at 01:25 and **v0.2.0** at 01:53 (the entry needs `prerelease: true`).
- `sfa-recomp-windows-x64.zip`: 12,423,848 bytes, SHA-256 `086e97fcd1c913253f846ad557b964d0f62e0de4a053ebe8ffd71e3aaa4985a8` (equals GitHub's digest). One folder with four files: `sfa.exe` (41,678,336 bytes, SHA-256 `55f36be83b29ad093b232275d243dc2d038a278660f72fce2e06657fdc5c0b63`, unsigned, clang); `SDL2.dll` 2.32.10 (SHA-256 `b37740a7â€¦cfacb4`, **byte-identical to libsdl-org's official `SDL2-2.32.10-win32-x64.zip`**); `PLAY.txt`; `font-licenses.txt` (equal to the tag's).

**What it needs**
- **Disc: Star Fox: Assault (USA) `GF7E01`**, as a full `.iso`/`.gcm` or an extracted `sys/` + `files/` tree. RVZ, WIA, GCZ, CISO, WBFS and NKit images are refused. The boot loader checks the disc ID, then `main.dol`'s size and CRC32 (DOL SHA-1 `ae7201e7acd5a29acc807d7668a856392fd37ff9`). No whole-disc hash is published.
- **Your dumps:** neither `a ROM folder` nor `the ROM folder` has it (`Star Fox Adventures.iso` is a different game). **Not owned.**
- **Handover:** `sfa.exe <disc>` skips the start screen (the entry's `%ROM%`). Without an argument the start screen finds a `GF7E01` image beside the exe or lets you Browse, remembered in `user\launcher.cfg`. `--fullscreen`, `--window=WxH`; F11 or Alt+Enter toggle fullscreen.
- **Where things live:** `user\` beside the exe: `user\GF7E01\card_a\` (Dolphin-compatible `.gci` saves), `launcher.cfg`, `crash.log`, `sfa.log`. Updates are extracted over the folder.
- **Requirements:** Windows 10/11 x64, OpenGL 3.3.

**Provenance:** `Elroy1995` (2021-05, 12 repos, 0 followers; web stylesheets until 2022, Wind Waker / Metroid Prime iOS build repos and port forks since 2026-09). Repo created 2026-11-18 01:24, 0 stars. 31 commits 2026-11-12..17, all by Elroy1995 and **all with "Co-Authored-By: Claude Opus 5.5"**; built on encounter's dtk-template. CC0-1.0. **No CI** (only an inactive `.github.example`), hand-uploaded. The exe's PE timestamp is 5 minutes before tag commit `eada079`, and its PDB path is the author's local tree, so the exe **can't be tied to the tag** (rebuilding needs the disc). The exe holds the translated game, so the entry sets `archive: false`.

**Binary / network:** imports only SDL2, WINMM, COMDLG32, ole32, KERNEL32 and the VC/UCRT runtime; no WS2_32, WinHTTP, WinINet, SHELL32 or advapi32, no URLs. `system()` only runs `mkdir` under `--dump-frames`. **No network** at all. Installs nothing outside its folder.

**Couldn't verify:** that the exe matches any public commit; gameplay past the author's notes; other `GF7E01` disc revisions.

---

#### 4. mm2: gabbycat4/MegaMan2Recomp v1.0.0 ("Mega Man 2 Recompiled")

**Verdict: low-medium (provenance). Add it. Your ROM is the exact data it checks.** Same author, engine, UI and pipeline as contra (group 21b); that audit applies.
- **On the evidence it would rate Low:** GitHub Actions built it from the tag and the release zip is **byte-identical to the Actions artifact**; SDL2 is the official 2.30.0; no HTTP code, updater or telemetry.
- **What keeps it at low-medium:** the account is seven weeks old and the repo was made hours before the release; the author's sixth NES recomp in a week; the exe contains the translated 6502 code, generated in CI from the author's ROM kept in repo secrets.

**Release.** v1.0.0 (2026-11-18 08:16 UTC), uploaded by `github-actions[bot]`.
- `MegaMan2Recomp-Windows-x64.zip`: 6,496,382 bytes, SHA-256 `af04a5eed3342079fdfc168e4c3fbe31d68c2ef6cc699e4f8e845a2971a624d2` = GitHub's digest **and the artifact of run 44265167720**. An AppImage too (not inspected).
- One folder `MegaMan2Recomp\`: `mm2recomp.exe` (8,897,536 bytes, SHA-256 `f0ce5d3f55ec55e1926d1173eed1903ee9218495d8af8ff05f73464972ef3a93`, unsigned, embeds tag commit `e97ed2f5â€¦`); `SDL2.dll` 2.30.0 (same file as Contra's, official); eight Microsoft-signed VC++ DLLs; `assets\`; `README.txt`; `licenses\`.

**What it needs**
- **Dump: Mega Man 2 (USA) `.nes`.** The game checks SHA-256 `1e588d435e75d80c5c0b578b4fa8d196f2cf4346c11c9a7b7e435d768828ad01` of the data after the 16-byte iNES header (embedded in the exe and `restore_rom.py`). The README's SHA-1 `2290d8d8â€¦` matches neither file nor data and isn't used.
- **Your dump:** `a ROM folder Man 2.nes`, 262,160 bytes; data SHA-256 **an exact match**. Whole-file SHA-1 `6b5b9235c3f630486ed8f07a133b044eaa2e22b2`, used by the entry (the launcher hashes `.nes` with its header).
- **Handover:** as Contra: `mm2recomp.exe <rom>`; the recomp-ui launcher still opens first (press Play); ROM remembered in `rom.cfg`; `NESRECOMP_NO_LAUNCHER=1` goes straight in.
- **Where things live:** beside the exe: `config.ini`, `keybinds.ini`, `rom.cfg`, `saves\` (save states; the game uses passwords), `megaman2_password.txt`.
- **Settings:** on a high-refresh monitor, 240 or 180 pictures a second, VSync Off with FreeSync/G-Sync, Second core On.

**Provenance:** `gabbycat4` created 2026-09-30 (17 repos, 1 follower; NES/SNES recomps since 2026-11-09). 17 commits 2026-11-16..18 by `salemkitty <salemkitty@localhost>` (as Contra), three with "Co-Authored-By: Claude Opus 5.5". PolyForm Noncommercial 1.0.0. CI `release.yml` on lightweight tag `v1.0.0` â†’ `e97ed2f5`; run 44265167720 restores the ROM from 8 secrets and checks it, builds with MSBuild, deletes the ROM, fails on any `.nes` in the package. Actions pinned by tag, not SHA. Submodules: `nesrecomp` â†’ gabbycat4 `9aa99fb4` = mstan `0f599624` plus one 12-line commit in `runner/cyc/cyc_sdl.c`; `recomp-ui` â†’ mstan `c099b88a`.

**Binary / network:** WS2_32 by ordinal for the cycle host's debug server, which binds `127.0.0.1` only with `--tcp`, `NESRECOMP_CYC_TCP` or a `debug.ini` beside the exe (port 4370; it can read and write RAM, so don't create `debug.ini`). No WinHTTP/WinINet, updater, telemetry or Discord; netplay off. Installs nothing outside its folder.

**Gameplay:** cycle-accurate; presentation extras can each be turned off. Commits record seeds "100% native on all 8 stages" and a full play-through; a self-check falls back to the NES picture when the redrawn one differs. No player reports yet.

**Couldn't verify:** gameplay; CI reproducibility (needs the ROM secrets).

---

#### 5. aladdin: testsenvergonha-sys/AgrabahPort v0.1.0 ("Disney's Aladdin (AgrabahPort)") â€” HELD

**Verdict: medium. Not added, although your ROM is the exact one it pins.** The zip is CI-built from the tag and matches the public source, but it carries **no game code**: it's a SNESRecomp **setup host** whose first-run wizard downloads a toolchain, turns your ROM into C, compiles the game into `build\` and hands over to it.
- **The download is the same pattern that held re2-claire:** `cmake-clang-v1-windows-x64.zip` (about 209 MB: clang, cmake, ninja, SDL3 and a CPython) from `releases/latest`, **not pinned and not checksummed**, whose programs then run on your PC.
- **Also against it:** a new account (2026-09-26, 0 followers, unrelated repos); a template scaffold with a minimal seed (only reset/NMI vectors; the rest runs on SNESRecomp's interpreter), likely one of a mass-produced batch; **no gameplay claim at all**; the one issue is a start-up failure (a wrong launch from the other RecompLauncher).

**Release.** v0.1.0 (2026-11-18 05:21 UTC), uploaded by `github-actions[bot]`. `agrabahport-0.1.0-windows-x64.zip`: 23,871,791 bytes, SHA-256 `c2992506a015d1806afce169c095a58772a18e6c6df1982041adcbd798c8378e` = GitHub's digest, `SHA256SUMS` and the artifact of run 44243061885. 1,651 files: `AgrabahPort.exe` (setup host, unsigned, static SDL3), `snesrecomp-analyze.exe` (Rust analyzer, same run), the full source tree. 1,591 files equal the tag; one differs by a CI-applied patch; 59 are build outputs.

**Dump:** Disney's Aladdin (USA) SNES, headerless, 1,310,720 bytes, SHA-1 `bd5fea18ce7456cc0231a39473927d8ea9c6589b`, SHA-256 `aa768b8b00123717c8d49f2c6731cdbfd80ab6a54128bae7594e93f45e38a19e`. **Your `a ROM folder` is an exact match.**

**Network:** (1) the unchecked toolchain download via `curl.exe` from `TechnicallyComputers/retcomm-toolchains/releases/latest` (redirects to RetroPortingToolKit/RetroPorting-Toolchains; current v1.0.14 SHA-256 `28da9742385e7ff875b3d9311e8ed89dbdc84f27b6ecba2bc0d0acc11f6d2b4d`), only when no pack is cached; (2) an update check to the same repo's API when the wizard opens, and accepting an update downloads "latest" again, unchecked; (3) CMake fetches SDL3 and libjuice with SHA-256 pins; (4) the built game's debug server on `127.0.0.1:4377`. No telemetry or Discord. It writes `%LOCALAPPDATA%\retcomm\toolchains`.

**If you want it anyway:** download cmake-clang-v1 v1.0.14 yourself, check it against the digest above, pick that zip in the wizard, and decline toolchain updates.
