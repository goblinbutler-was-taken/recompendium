# Group 41 audit: Radar Wants (nightly run, 2026-12-07)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| The Legend of Zelda: Phantom Hourglass (Phantom Hourglass Recomp) | **low-medium** | held | GPL-3.0, CI-built single unsigned exe that compiles the game from your own US dump with its bundled clang. No network on PC, only a bug-report link you click. No attestation; the sister SpiritTracks.exe was the file scanned, not PhantomHourglass.exe itself. not added automatically: asset regex doesn't match the release's file (SpiritTracks.exe). |
| Metroid Prime Hunters (MetroidPrimeHuntersRecomp) | **low-medium** | add (`mph`) | ndsrecomp port of the US DS cartridge (AMHE rev 0) by mstan, hand-uploaded and unsigned with no CI or attestation, AI-assisted; Wiimmfi online play only from the game's WFC menu and an asks-first toolchain download in the launcher (hash check unverified); the runner and prebuilt shards hold the recompiled game code and Nintendo box art ships, so archive: false. |
| The Legend of Zelda: The Minish Cap (MinishCapRecomp) | **low-medium** | add (`minishcap-recomp`) | gbarecomp static recomp of the USA cartridge by mstan (same layout as emerald): digest matches and no update check or telemetry, but it is AI-written, hand-uploaded and unsigned with no CI or attestation, has opt-in netplay (Discord sign-in for lobbies) and self-heal via a bundled TinyCC; alternative to minishcap, archive: false (recompiled code, retail box art). |
| Tony Hawk's Project 8 (Project8Native) | **low-medium** | add (`thp8`) | ReXGlue static recomp of the World/USA-Europe v1.0 disc with no network code, updater or telemetry, but the game, runtime and tools are hand-built and unsigned with no attestation (CI builds only the launcher), the tag moved after release, the Windows build is a Wine-tested preview, and the exe plus 14 bundled shaders are translated from the game despite the package's 'nothing derived' claim (archive: false). |

---

## phantomhourglass: dguillot-gh/phantom-tracks ph-v0.4.8 (The Legend of Zelda: Phantom Hourglass, DS)

**Verdict: low-medium. Add as `phantomhourglass`.** It isn't in the catalog yet. There is no other Phantom Hourglass entry. The source is open, CI builds every release, and the PC build has no network code of its own. The risk comes from three things: the exe is unsigned and has no attestation, the repository is two months old, and the exe I downloaded and scanned is its sister program `SpiritTracks.exe` rather than `PhantomHourglass.exe` (see Couldn't verify).

- **Who:** dguillot-gh, an account from 2022-07 with 29 public repositories and 17 followers. The repository was created 2026-10-12. It has 148 stars, 17 forks and 607 commits on main: 569 by the author, the rest from four contributors (15, 8, 8 and 7). GPL-3.0. The READMEs say nothing about AI assistance. It has a Discord server and a public project board. Since about 2026-12-06 it holds two games on one engine: Phantom Hourglass (`games/ph`, tags `ph-v*`, earlier plain `v*`) and Spirit Tracks (`games/st`, tags `st-v*`).
- **Releases:** v0.4.4 to ph-v0.4.8 (2026-12-01 to 12-06). Every one was created and uploaded by `github-actions[bot]` from `build-ph.yml` on the tag: a Windows build on `windows-latest`, then `gh release upload` with a `SHA256SUMS.txt`. There is no build-provenance attestation (`gh attestation verify` returned 404), and the exes are not code-signed. One test prerelease (`linux-test-1`) was uploaded by hand, and it holds only an AppImage. The newest release, `suite-v0.1.0-pre1` (2026-12-07, prerelease), is a combined "Phantom Tracks Suite" with a `PhantomTracks-windows.zip`. The engine plan says the per-game releases stay for now. The entry follows only `ph-v*`/`v*` tags.
- **Package:** a single portable exe, `PhantomHourglass.exe` (147,337,728 bytes, GitHub digest `e4d2248f…54489fce6`). No installer and no zip. The script took the sister release `st-v0.5.8`, so the file actually examined was `SpiritTracks.exe` (150,219,264 bytes, SHA-256 `144c8e87…5517b87`). It equals GitHub's digest and is unsigned. 7-Zip can't open it, so it isn't a self-extractor. Defender found no threats. It is built from the same engine and the same workflow pattern. It contains:
  - the frontend, melonDS core and SDL;
  - the project's recompiler;
  - a full LLVM toolchain: clang and LLD 23.1.4, from mstorsjo's llvm-mingw release 20261020, which the workflow downloads.
  
  On the first start, that toolchain compiles the game from your dump into `game\ph_game.dll` in the data folder. This is the source of the `CreateProcessW`/`WinExec` strings: `pc_optimizer.cpp` runs the bundled clang inside a job object with no window.
- **Game code or assets:** none in the download. The exe holds the recompiler, hook lists and function boundaries taken from the zeldaret/ph decompilation (addresses and names, not code). The game itself is generated on your PC. The README asks users not to share that built game folder. Recompendium only archives the downloaded exe, so `archive` stays at its default.
- **Network:** no update check on PC (`ENGINE-PLAN.md`: "The PC build has no update check"). No telemetry, no Discord. The Android app has a GitHub update check (`UpdateCheck.java`), but that doesn't apply here.
  - `WS2_32` is linked by the melonDS core, for its local wireless emulation.
  - The only other URL is from **Report a bug**, which you have to press yourself. It writes `bug-report-<date>.txt` to the data folder, opens that folder, and opens a GitHub "new issue" page in the browser with a short summary. The file holds the ROM's SHA-1, never the ROM, and nothing is uploaded.
  - The README's build-time note "nothing from the game is downloaded" matches the code: the first build runs offline.
  - No `env` setting is needed.
- **Saves and settings:** by default everything goes to `%APPDATA%\PH-Recomp\PhantomHourglass`. A `portable.txt` next to the exe moves it all to `data\` beside the exe (`main.cpp`). The entry uses portable mode: the first Play only writes `portable.txt`. The data folder holds:
  - `game\` (the built DLL and `ph_game.id`);
  - `rom\` (a copy of your dump, `azee.nds`);
  - `saves\` (`azee.sav`);
  - `states\`, `settings.ini` and `log.txt`;
  - an optional `opt\` (a faster clang build).
  
  `data` and `portable.txt` are in `preserve`. After an update, the new exe sees that `ph_game.id` (the SHA-1 of the exe that built the game) has changed. It rebuilds from the kept ROM without asking (about a minute) and keeps your saves.
- **Dump needed:** a Nintendo DS `.nds`, *The Legend of Zelda: Phantom Hourglass* (USA) (En,Fr,Es), game code AZEE, SHA-1 `4c8f52dd719918bbcd46e73a8bae8628139c1b85`. It is checked by SHA-1 against `games/ph/game/known_roms.cpp`. USA PT-BR, USA D-pad patch (with and without PT-BR) and the USA Button controls patch are accepted too, and Europe AZEP dumps also work. The exe takes the dump as a bare argument (`PhantomHourglass.exe <rom>`). The entry passes `%ROM%` until `data\game\ph_game.dll` exists. After that, the kept copy is used. Needs Windows 10/11 x64, about 10 GB of disk (for the build) and an OpenGL 3.3 GPU for the GPU renderer.

**Couldn't verify:**
- `PhantomHourglass.exe` itself: not downloaded, so no local digest check, Defender scan or strings. Its findings come from `SpiritTracks.exe`, which comes from the same engine and the same CI pattern, built two minutes apart, plus the `games/ph` source at tag st-v0.5.8. That tag is not ph-v0.4.8, but it is the same main branch a day later.
- That the CI binaries are exactly the tagged source (no rebuild).
- That passing the ROM on the command line skips the "Select ROM..." dialog in the release build. The source says it does.
- Gameplay.
- Whether per-game `ph-v*` releases keep coming once the suite leaves prerelease. If they stop, the entry needs moving to the suite zip.

_Nightly merge: not added automatically: asset regex doesn't match the release's file (SpiritTracks.exe)._

---

## mph: mstan/MetroidPrimeHuntersRecomp v0.8.3 (Metroid Prime Hunters, DS)

**Verdict: low-medium. Add as `mph`.** It isn't in the catalog yet. No other Metroid Prime Hunters entry exists. It is the same author and design as `mmx4`/`mmx5`/`mksc`: a shared engine, a bundled Python and TinyCC, and builds uploaded by hand. The risk comes from provenance. The builds are hand-uploaded and unsigned, and the engine source was not in the prepared source. Online play is always on, and the launcher has a toolchain download that asks first.

- **Who:** mstan, an account from 2013 with 189 public repositories and 230 followers. It already has several recomps in the catalog (SMW, Super Metroid, MMX, SMRPG, MMX4/X5, MKSC, the Pokémon GBA games). The repository was created 2026-08-01. It has 294 stars, 12 forks and 389 commits (386 by mstan, 3 by MysteriousAeon). Licence: MIT (the package also has a GPL text for engine parts). It is AI-assisted: it belongs to the R.A.I.D. (Retro AI Development) project, the repo has `AGENTS.md` and `Handoff_For_Fable*.md` agent notes, and one branch is named `codex/...`. The agent notes are written for the author's own agents and address no one else. No text in the project tries to direct this audit.
- **Releases:** 8 releases from v0.7.13-alpha (2026-11-10) to v0.8.3 (2026-12-06). None is marked prerelease. Every asset was uploaded by hand by `mstan`. The repo has no workflows and no Actions runs, and `gh attestation verify` found no attestation (404). Some older releases have a `SHA256SUMS.txt` and `BUILD-INFO.txt`; v0.8.3 has neither. v0.8.2 also had a Linux AppImage, and v0.8.3 is Windows only.
- **Package:** `MetroidPrimeHuntersRecomp-windows-x64-v0.8.3.zip`, 113,837,518 bytes, SHA-256 `e5f288c6…eb180bce`, which matches GitHub's digest. It has no top-level folder. Contents:
  - `nds-recomp.exe`: the shared launcher (3.7 MB, ImGui, settings and Mods page).
  - `nds_runner.exe`: the game (297 MB; holds the recompiled ARM9/ARM7 banks listed in `build-identity.json`).
  - SDL3, libstdc++/libgcc/libwinpthread (MinGW) and libiconv.
  - `live-shard-cache\gcc\`: six prebuilt overlay DLLs, listed with SHA-256 in `shard-manifest.json`.
  - `overlay_toolchain\`:
    - embedded CPython 3.13.1, Authenticode-signed by the Python Software Foundation, with Microsoft-signed vcruntime;
    - TinyCC 0.9.27, unsigned as upstream ships it;
    - `nds_recompile.exe` and `compile_live_shards.py`.
  - `assets\` (fonts, launcher images, `boxart.tga`), `game.toml`, `SOURCE.txt`, licences.
  - Every exe and DLL except the Python ones is unsigned.
  - Defender scanned `nds_runner.exe`, `nds-recomp.exe` and `overlay_toolchain\nds_recompile.exe` one at a time and found no threats.
  - `SOURCE.txt` names engine commit `1bce75c1` (RetroPortingToolKit/ndsrecomp) and title commit `5fea7820`, which is the v0.8.3 tag target.
- **Game code or assets:** the game's code ships in the package.
  - `nds_runner.exe` contains the game's ARM code recompiled ahead of time.
  - The `live-shard-cache` DLLs are the game's overlays compiled on the developer's PC.
  - `assets\img\boxart.tga` is Nintendo's cover art (`NOTICE.md` says so).
  - So the entry sets `"archive": false`.
  - No ROM, BIOS or firmware is bundled; the README says none is needed beyond the cartridge.
  - At runtime the game compiles overlay pages it has not seen before with the bundled TinyCC and loads them as DLLs from `live-shard-cache`. This is local and needs no download. `compile_live_shards.py` uses no network modules; it only calls subprocesses (tcc, the recompiler).
- **Network:**
  - *Online play:* the game connects through Nintendo WFC via Wiimmfi, over a built-in user-mode network stack (libslirp, `[network.wfc]` in `game.toml`). Since v0.8.2 "Wireless & online play is always on" and is no longer a setting. The game only goes online when you pick Nintendo WFC in its own menus. DS local wireless between two instances also works.
  - *Toolchain updater:* `nds-recomp.exe` imports WS2_32. It names `TechnicallyComputers/retcomm-toolchains` releases and shows "found a newer portable cmake/clang pack. Update now (recommended), keep your current install for this session, or install from an offline zip". So the updater asks first. It appears to be shared launcher code for the clang-based titles; this title uses its bundled TinyCC. I couldn't confirm whether it ever runs for this title or whether it checks a hash. No env var or flag to turn it off was found in the strings.
  - *Box art download:* the launcher can fetch box art with curl or PowerShell ("This system has no curl to fetch the cover with"). This title ships its own box art.
  - *Other links and process launches:* it has URLs to melonDS, melonPrimeDS, redumper and imgui, plus `ShellExecuteW` and `CreateProcessW`. It starts the runner, Python and tcc.
  - *Coverage files:* older release notes say the runner writes optional coverage manifests that players can submit. No upload code was seen in the strings.
  - It has no registry, service or admin strings.
  - Nothing to set in `env`.
- **Saves and settings:**
  - The README says the cartridge save goes in a `.sav` file beside the ROM file, so it lands in the ROM folder, not the game folder (like `mksc`).
  - The live shard cache sits at `<game>\live-shard-cache`.
  - Where the launcher keeps its settings, profile and logs could not be confirmed without the engine source.
  - First run: pick the cartridge in the game's own launcher, then press Play.
- **Dump needed:** Metroid Prime Hunters (USA) DS cartridge, game code `AMHE`, revision 0, 64 MiB `.nds`, SHA-1 `90164d1ac127ee5f9815ea4ae7de798c7b5fc629` (`game.toml`). No BIOS or firmware. The entry doesn't pass the ROM. Like `mksc`, the dump is chosen in the game's own launcher, which remembers it. Passing it straight to the runner would skip the launcher's mods and settings.

**Couldn't verify:**
- that the hand-built binaries match the tagged source (no CI, no attestation);
- the engine source: the `ndsrecomp` submodule was not in the prepared source, so the launcher and runner behaviour comes from strings and release notes;
- `nds_runner.exe` strings: there was no strings file for it, so its network code (slirp/Wiimmfi) wasn't inspected directly;
- whether the toolchain updater checks a hash, and an off switch for it;
- where launcher settings, logs and diagnostics are written;
- that TinyCC matches the official 0.9.27 build (the hashes weren't compared);
- gameplay.

---

## minishcap-recomp: mstan/MinishCapRecomp v0.0.13 (The Legend of Zelda: The Minish Cap, GBA)

**Verdict: low-medium. Add as `minishcap-recomp`.** The game is already in the catalog as `minishcap` (Project Picori, a port built from the decompilation), so this goes in as an alternative to it. It is the same author, framework and file layout as `emerald` and `mksc`. No update check and no telemetry. The risk is provenance: every build is hand-built and hand-uploaded, unsigned, with no CI and no attestation. The code is AI-written, and the runtime has a netplay client and compiles code locally with a bundled TinyCC.

- **Who:**
  - mstan (Matthew Stanley): an account from 2013-08 with 189 public repositories and 230 followers. The author of the other gbarecomp/snesrecomp entries (`emerald`, `mksc`, `smrpg`, Mega Man X).
  - Repository created 2026-05-25. 46 stars, 1 fork, 139 commits, all by mstan.
  - Licence: PolyForm Noncommercial 1.0.0, plus a `PERMISSIONS.md` that allows donations and advertising.
  - Part of R.A.I.D. ("Retro AI Development"), and the repository has a `CLAUDE.md`. So it is written with AI, and openly says so.
- **Releases:**
  - v0.0.8 to v0.0.13 between 2026-11-11 and 2026-12-05. Two Android APK prereleases sit in between.
  - Every asset was uploaded by hand by `mstan`. The repository has no workflow files and no Actions runs, and `gh attestation verify` returns 404.
  - v0.0.8 to v0.0.12 carried `SHA256SUMS.txt` and `BUILDINFO.json` assets. v0.0.13 has only the zip.
  - The asset was renamed from `MinishCapRecomp-windows-x64-v…` to `MinishCapRecomp-usa-windows-x64-v…`, and the entry's regex matches both.
- **Package:** `MinishCapRecomp-usa-windows-x64-v0.0.13.zip`, 71,671,495 bytes. Its SHA-256 `1b4ff696…c21ca06e` equals GitHub's digest. It has one top-level folder holding:
  - `MinishCapRecomp.exe` (175 MB, unsigned). `build-info.json` names source commit `4fbeda06` (the release target, `source_dirty: false`), engine pins gbarecomp `8f01eb65` and recomp-ui `8e64092d`, and the exe SHA-256 `83ef461b…`, which equals the shipped exe.
  - MinGW runtime DLLs, SDL2, zlib, and ANGLE's `libEGL`/`libGLESv2`. All are unsigned, as is usual for MSYS2 builds.
  - `overlay_toolchain\`: TinyCC 0.9.27 (`tcc.exe`, `i386-win32-tcc.exe`, `libtcc.dll`, headers), shipped with its source tarball. `licenses\SOURCES.md` gives the tarball's SHA-256 as `de23af78…396ceb9c`, the official savannah 0.9.27 tarball.
  - `mods\packages\`: three manifests (Adaptive View, Definitive Edition 1.4, Gameplay Diagnostics).
  - `patches\definitive14\`: Zeldafangirl's unchanged USA 1.4 IPS, with the author notice.
  - Docs, licences, fonts and launcher images.
  - Defender scanned `MinishCapRecomp.exe`, `tcc.exe` and `i386-win32-tcc.exe` one at a time and found no threats.
  - The developer-only "Zelda 1 foreign world" package is not in the release, as the README says (only its design docs ship).
- **Game code or assets:**
  - The exe holds the statically recompiled Minish Cap code (and, by design, the recompiled BIOS code paths).
  - `assets\img\boxart.tga` and `recomp\launcher\boxart.tga` are the retail box art.
  - So the entry sets **`archive: false`**. No ROM or BIOS image ships.
- **Network:**
  - `MinishCapRecomp.exe` imports `WS2_32.dll`. It has no WinHTTP, WinINet or curl, and no URL besides github.com links (imgui FAQ, redumper, a `retcomm-toolchains` releases page that a button opens in the browser).
  - Debug TCP server: binds to `127.0.0.1` only, and only with `--tcp` or `--tcp-observe`.
  - Netplay: Link Cable netplay only when you open it. LAN/Direct IP needs no account. Online lobbies use a lobby server URL field and a Discord sign-in. No lobby host was found in plain text in this build (the `emerald` audit found the author's `netplay.retcomm.net`).
  - No update check and no telemetry. The Gameplay Diagnostics mod is on by default but records locally only (its manifest: "remain local unless you choose to share them").
  - Nothing needs to be set in `env`.
- **Launching other programs:**
  - The runtime's self-heal can run the bundled `overlay_toolchain\tcc\tcc.exe` (`overlay_compile.cpp`) to compile code paths it missed and load the result with `LoadLibraryA`. That code goes into `recomp_cache\`.
  - `GBARECOMP_SELFHEAL_RECOMPILE=0` turns self-heal off; the entry leaves it at the author's default.
  - No registry, service or admin APIs were seen in the strings.
- **Saves and settings:**
  - Beside the exe: `config.ini`, `keybinds.ini`, `rom.cfg`, `bios.cfg`, `runtime_prefs.ini`, `imgui.ini`, `mods\state.toml` and `recomp_cache\`. The strings also show `crash.log`, `runtime.log` and `session.log`.
  - The cartridge save is `<rom>.sav` beside the ROM it was given, or `<rom>.definitive-1-4.sav` when the Definitive Edition mod is on. So the entry copies the ROM in as `minishcap_usa.gba`, which keeps the saves in the game folder, as `emerald` does.
  - Save states: Shift+F1–F9 saves, F1–F9 loads.
- **Dump needed:** The Legend of Zelda: The Minish Cap (USA) GBA, BZME, SHA-1 `b4bd50e4131b027c334547b4524e2dbbd4227130`. The game refuses any other hash, including trimmed or pre-patched ROMs; EU and JP are TBD.
  - The build instructions also want a retail GBA BIOS (SHA-1 `300c20df…`). The release runtime is HLE by default, but it says some features need "a BIOS image", and netplay requires "original ROM and retail BIOS". So the BIOS is listed in `roms[]` like `emerald`.
  - Pick both once in the game's own launcher; it remembers them in `rom.cfg` and `bios.cfg`.

**Couldn't verify:**
- that the hand-built exe is exactly commit `4fbeda06` plus the pinned engine (no CI build to compare). The engine submodules (gbarecomp, recomp-ui and the cores) were not in the source snapshot, so runtime network code was read from strings only.
- that the bundled TinyCC binaries match the official 0.9.27 win64 build (only the stated tarball hash was checked).
- the default lobby server, if one is set outside plain-text strings.
- whether Play works without a BIOS.
- gameplay.

---

## thp8: theokyr/Project8Native v1.0.0-beta (Tony Hawk's Project 8, Xbox 360)

**Verdict: low-medium. Add as `thp8`.** This is the first Project 8 entry in the catalog. The code looks clean: the launcher has no network code, there is no updater and no telemetry. The risk is provenance. The game program is built by hand on the author's machine (CI only builds the launcher), nothing is signed or attested, and the Windows build is a preview that the package says was tested only under Wine/Proton. The exe holds the game's translated code, so `archive: false`.

- **Who:** theokyr, an account from 2014 with 29 public repositories and 21 followers. The repository was created 2026-08-17 and has 66 stars, 6 forks and 42 commits on `main`, all by theokyr. The licence is BSD 3-Clause, with a section saying it does not cover the code generated from the game. There is no AI-assistance statement, but the repo ships an `AGENTS.md` for AI coding agents. Built on ReXGlue (a Xenia-derived Xbox 360 recompilation runtime), through the author's own fork `theokyr/rexglue-thp8`.
- **Releases:** v0.1.0 to v0.3.0 (August 2026, then named Project8Recomp), then v1.0.0-beta on 2026-12-04. That release is not marked as a prerelease. Every asset was uploaded by hand by `theokyr`. The `Launcher` workflow builds and tests only the launcher on Linux, Windows and macOS. It uploads nothing to releases, and its own comment says the game can't be built in CI because it needs `default.xex`. `gh attestation verify` returned 404 (no attestation). The `v1.0.0-beta` tag was pushed again at 19:10, 19:38 and 19:45, after the release was published at 18:55. So the source at the tag may be newer than the build. The release has a `SHA256SUMS`, and the zip has `FILES.sha256` and `build-id.json`.
- **Package:** `Project8Native-1.0.0-beta-windows-x86_64.zip`, 26,832,772 bytes, SHA-256 `e4facc10…a1ec38ad41a55ef206927467`, equal to GitHub's digest. It has one top-level folder holding:
  - `thps_p8_gui.exe` (the launcher), `thps_p8_launch.exe` (supervisor), `thps_p8_identify.exe` (disc check and copy) and `thps_p8.exe` (the game, 39.8 MB);
  - 14 `rex*.dll` runtime libraries (ReXGlue fork), SDL3 and SDL3_image;
  - `translator\` with `thps_p8_translate.exe`, `thp8-shader-translator.exe` and `thps_p8_pipeline_cook.exe`, used for the one-time "Prepare graphics" step;
  - about 270 precompiled `.spv` shaders, `recipe\*.tsv/json`, `launch.args`, UI assets (RmlUi documents, OFL fonts, CC0 Kenney prompt fonts), LICENSE, NOTICE, README.txt and VERSION.

  Only the Visual C++ runtime DLLs are signed (valid Microsoft signatures). Every project exe and DLL, and SDL3, is unsigned. Defender scanned `thps_p8.exe`, `thps_p8_gui.exe` and `thp8-shader-translator.exe` one at a time and found no threats.
- **Game code or assets:** there are no textures, models, audio, video or disc files. But `thps_p8.exe` is the game's PowerPC code translated to native code, and the GitHub README says so openly. The 14 `retail_vertex_*.spv` shaders are compiled from `.vert` files in the repository marked "Generated by tools/xenos_glsl_translate.py", which are translations of the game's own Xenos shader programs. That contradicts the package README ("nothing derived from the game is in this download"), `build-id.json` ("derived_content: none") and the repo's own `AGENTS.md` rule against committing shaders translated from the game. This is a documentation inconsistency about code, not hidden game assets, but the release can be taken down. `archive: false`.
- **Network:** none found.
  - The launcher imports no `ws2_32`, `winhttp` or `wininet`, and its source has no HTTP, sockets or update check. Its strings mention "signed update/rollback" and "updater protocol" only as unshipped release-gate wording.
  - `rexbase.dll` imports `WS2_32` (the Xenia base library). The source has no `listen`/`bind`/`socket` except Unix-socket test fixtures.
  - `thps_p8.exe` and `rexkernel.dll` name `NetDll_*` and `Curl*` only as Xbox 360 kernel exports the guest code calls. The FFmpeg URL is an error string.
  - `CreateProcess` is used by the launcher to start its supervisor, the disc worker and the shader tools. `ShellExecuteA` is only for "Open save folder".
  - No registry writes and no services. Nothing needs setting in `env`.
- **Saves and settings:** by default everything goes to `%LOCALAPPDATA%\project8native`, never the install folder:
  - the copied game data in `game\` (about 4.7 GB);
  - per-profile data in `profiles\default\` (`saves\`, `config\settings.toml`, `logs\`);
  - prepared shaders and pipelines in `cache\`.

  The launcher writes `config\install.toml` inside the install folder to mark a finished setup, and re-adopts it when a new folder meets the existing game data. The entry preserves `config`. `--portable` (developer and test only) keeps everything beside the exe. First run: pick the disc image in the launcher's own file browser. It identifies the disc and copies the game, then runs Prepare graphics (translates the game's shaders and builds pipelines locally), then Play. v0.x saves from `Documents\thps_p8` are copied in on first start.
- **Dump needed:** Tony Hawk's Project 8, Xbox 360 retail disc, World v1.0 (USA/Europe, region-free), as an `.iso` (the file browser also lists `.img`). Title ID `415607DD`, media ID `2CB96AE4`, `default.xex` SHA-256 `cfc73234…a5dd` (8,237,056 bytes). Japan, Korea and the demo are refused, and there is no override. A US disc is this release, so it works. No title update needed. The launcher has no command-line option for the image, so Recompendium only finds the ISO; the player picks it once in the launcher.
- **Couldn't verify:**
  - that the hand-built game exe, rex DLLs and translator tools match the public source: the tag moved after the release, and the runtime lives in a separate fork that wasn't audited;
  - that the Windows build runs on real Windows: README.txt says Wine/Proton only, although the GitHub README lists a Windows PC result;
  - what the `recipe\*.tsv` tables hold beyond shader-pair keys;
  - gameplay.
