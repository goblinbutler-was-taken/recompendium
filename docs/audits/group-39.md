# Group 39 audit: Radar Wants (nightly run, 2026-12-05)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Hyrule Warriors: Age of Calamity (AoC Recomp) | **low-medium** | add (`aoc-recomp`) | Hand-built, no attestation; rebased on AgeOfCalamityRecomp with a pt-BR menu, same build from your 1.3.0 NSPs (hash-pinned MSYS2/DLSS, unpinned pacman packages), no network in the game. Alternative to `aoc`; `archive: false` (bundles official key art). |
| Grand Theft Auto VI (CGBJ) | **medium** | not added | Repository gone (GitHub 404), so there are no releases, files or source to audit. The Radar says it is a 'private' build of VIctory, which Take-Two DMCA'd, and its 'PortWatch-verified' and performance claims can't be checked. |
| Super Mario Odyssey (Odyssey Recomp) | **low-medium** | add (`odyssey-recomp`) | MIT LAS Recomp-based SMO 1.0.0 port with no game code shipped and a matching digest, but a young single-maintainer AI-assisted repo with hand-uploaded unsigned builds and an auto-downloading, unhashed updater (off via ODYSSEY_UPDATE_CHECK=0); added as an alternative to smo. |
| Panzer Dragoon Orta (Orta Recomp) | **low-medium** | add (`panzerdragoonorta`) | Prebuilt xboxrecomp port of the US Xbox disc (the exe holds the game's translated code, so it isn't archived), with no network code and portable data, but hand-uploaded and unsigned with no CI, from a young account, mostly written by Claude. |

---

## aoc-recomp: Azzulin/EXCUUUUSE-ME-PRINCESS- v0.3.11 (Hyrule Warriors: Age of Calamity, Switch)

**Verdict: low-medium. Add as `aoc-recomp`.** The catalog already has this game as `aoc` (eliasm4r/AgeOfCalamityRecomp). This project is the one `aoc` started from (at its 0.1.5). Since 2026-11-29 it has been rebased on `aoc`'s code and adds a Brazilian Portuguese menu and its own fixes on top. So it goes in as `alternativeTo: "aoc"`. It has the same build-from-your-dump design and the same risks as `aoc`: the zip is built and uploaded by hand, and two prebuilt tools are unsigned.

- **Who:** Azzulin, an account from 2023-02 with 10 public repositories and 8 followers. The repository was created 2026-11-03 and has 57 stars, 2 forks, 255 commits on `main` and a GPL-3.0 licence (it was MIT up to 0.1.6). Contributors: eliasm4r 155 commits (these came in when eliasm4r's history was merged into this repository), Azzulin 96, elripalda 4. There is no AI disclosure in the README. But the repository has `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` and `.github/copilot-instructions.md`, and the README says "whoever continues the work (person or agent)". That means agent-assisted development. None of these files say anything aimed at an auditor or a launcher.
- **Releases:** 8 releases, v0.1.1 (2026-11-12) to v0.3.11 (2026-12-03). None is a prerelease. Every asset was uploaded by hand by `Azzulin`. The only workflow is `content-guard`: it checks that no game files are in the repository and runs tests. It also ran on each tag push, but it doesn't build anything. Each zip has a `.sha256` file beside it. `gh attestation verify` returned 404, so there is no attestation. The asset name changed from `AgeOfCalamityRecomp-0.3.9-Windows.zip` back to `AoC-Recomp-<v>-Windows.zip` in 0.3.10, so the asset regex accepts both.
- **Package:** `AoC-Recomp-0.3.11-Windows.zip`, 72,286,373 bytes, SHA-256 `4814c848…3e07b2f375`, equal to GitHub's digest. It has one top folder, `AoC-Recomp\`, holding:
  - `AoC Recomp Setup.exe` (239,616 bytes, unsigned). This is `setup/launcher.c`: about 30 lines that only `CreateProcessW` `python\Setup (if blocked).exe`.
  - `python\`: the Python 3.13 embeddable with Tcl/Tk. `python.exe`, `pythonw.exe`, `python313.dll`, `libssl-3.dll`, `libcrypto-3.dll`, `sqlite3.dll` and `libffi-8.dll` are signed by the Python Software Foundation. `Setup (if blocked).exe` has the same hash as `pythonw.exe` (it is the same file renamed). The wheels are cffi 2.1.1, cryptography 51.0.0, lz4 4.4.5, numpy 2.5.5, pycparser 3.12 and zstandard 0.25.0. numpy's OpenBLAS DLL is unsigned, as it is in the official wheel; its msvcp140 is signed by Microsoft.
  - `installer\`: `setup.py`, `texts.py`, `sitecustomize.py`, `icon.ico` and `sources.zip` (40 MB). According to `tools/make_release.py`, `sources.zip` holds the repository at HEAD plus prebuilt `hactool.exe` 1.4.0 and `xlate.exe` (the shader translator: Ryujinx 1.3.2 plus the project's patches).
  - `LICENSE`, `THIRD_PARTY_NOTICES.md` and `recomplauncher.json` (a manifest for a different public launcher; ignored here).

  Defender scanned `AoC Recomp Setup.exe`, `python.exe` and `Setup (if blocked).exe` one at a time and found no threats. `installer\setup.py` reads the same as the tag's `setup/setup.py`.
- **Game code or assets:** the package holds no game code or data. The game is unpacked, translated to C and compiled on your PC, and CI checks the repository for game content. But `sources.zip` carries the repository's `assets/key-art.jpg`, which is the official Age of Calamity key art (Link, Zelda and the Champions). The package's icons are cut from that image. That counts as bundled box art, so **`archive: false`**.
- **Network:** the game itself has none. The runtime has no Winsock, WinHTTP or WinINet use, no update check and no telemetry; the only `ShellExecuteW` opens a folder. Its "prepo" (Nintendo play report) service is a stub that returns success. All network use is in the one-time build (`tools/make_build.py`, `tools/build.py`):
  - the MSYS2 base installer from GitHub (`msys2-base-x86_64-20260927.sfx.exe`, SHA-256 pinned);
  - then `pacman -Syuu`, and clang, lld, llvm, ninja, SDL3, Vulkan, Python and 7 other packages from MSYS2's mirrors. These are signed packages but the newest versions, not pinned;
  - `vk_mem_alloc.h` 3.4.0 from GitHub (pinned) if MSYS2 lacks it;
  - with an NVIDIA RTX card, `nvngx_dlss.dll` 310.9.1 from NVIDIA's DLSS repository (pinned).

  The build runs `powershell Get-CimInstance Win32_VideoController` to find the GPU. MSYS2 goes into `(local path)` unless `ACR_MSYS2` is set, so the entry sets `ACR_MSYS2=%GameDir%\msys64`. If that copy doesn't work, the build falls back to its own copy in `(local path)`. There are no registry writes and no services. The only admin request is `wsl --install`, offered by the setup window for the Steam Deck build. Recompendium's `--prepare` run builds only the Windows version, so that never comes up. The setup window's "Report a problem" builds a local report and opens the GitHub issue form in the browser; nothing is uploaded on its own.
- **Saves and settings:** everything is inside the game folder.
  - Saves: `dist\windows\profile\save` (backups in `profile\save-backup`).
  - Settings: `dist\windows\settings.ini` (F1 menu in the game).
  - Logs: `dist\windows\logs` (the build log is in `build\logs\`).
  - Mods: `dist\windows\mods`.
  - The build also leaves `build\` (the extracted game code and the 10.9 GiB RomFS) and `msys64\`.

  The entry preserves `dist`, `build`, `msys64` and `setup.ini`. The first run is the headless build, `python\python.exe -u installer\setup.py --prepare --game-dir <folder> --keys <prod.keys>`, which takes 20 to 30 minutes and needs about 45 GB free. The project also has a migration tool for saves from AoC Recomp 0.1.x.
- **Dump needed:** Hyrule Warriors: Age of Calamity for Switch. It has one worldwide release, title `01002B00111A2000`, so a US copy works. You need:
  - the base NSP;
  - update 1.3.0 (`01002B00111A2800`, v327680); "Only update 1.3.0 works", and other updates are refused;
  - any DLC NSPs (optional);
  - `prod.keys`.

  These are the same `roms[]` as `aoc`. NSPs are identified by their contents. The key path is passed to the build, not copied.

**Couldn't verify:**
- that the hand-built zip matches tag v0.3.11 (nothing is built by CI);
- what is inside `installer\sources.zip`: it wasn't extracted. So `hactool.exe` and `xlate.exe` weren't hashed against hactool 1.4.0, checked for signatures or scanned by Defender, and the bundled source wasn't compared with the tag;
- the wheels against their RECORD hashes;
- that the build works with `ACR_MSYS2` set to a folder inside the game folder (the code reads it and `aoc` uses the same setting);
- gameplay.

---

## cgbj: portwatch/cgbj (no release) (Grand Theft Auto VI, PS5/Xbox Series)

**Verdict: medium. Not added.** The repository is gone: GitHub answers "Could not resolve to a Repository" and 404 for every query. Nothing could be downloaded or read. The Radar calls it a "Private VIctory/XCL build", and VIctory is the GTA VI code Take-Two had taken down by DMCA (group 38).

- **Who:** portwatch, a User account created 2025-03-31. It has 0 public repositories and 0 followers. The repository's age, stars, contributors, commits and licence can't be read because the repository no longer exists, or is private.
- **Releases:** none could be read. `releases.json` is empty, and the prep script found no Windows zip, 7z or exe asset. There are no Actions runs (404) and no attestation.
- **Package:** nothing was downloaded. No files, no exes to check, no Defender scan.
- **Game code or assets:** unknown. The Radar text says it is built on VIctory. VIctory and its fork VIctory_sm86 were DMCA'd by Take-Two and kept out of the catalog (group 38). A build derived from that code would carry the same takedown problem.
- **Network:** unknown. There was no binary or source to read.
- **Saves and settings:** unknown.
- **Dump needed:** unknown. GTA VI is a PS5 / Xbox Series X|S game. Nothing states a format, region or version.
- **Red flags:**
  - The Radar text has claims nobody can check: "PortWatch-verified", story progress 80%, rendering 0.7, stability 0.85, 25 fps with 8 GB RAM and 16 GB VRAM.
  - It calls the build "private", but the catalog can only install public releases.
  - The account has the same name as the "verifier" it cites, and it has no public repositories.
- **Couldn't verify:** anything about the project: its code, releases, licence, network behaviour or dump needs. Whether the repository was deleted, made private or renamed. Whether the "PortWatch-verified" claim is related to the account `portwatch`.

---

## odyssey-recomp: rwwo8/OdysseyRecomp 0.3.0 (Super Mario Odyssey, Switch)

**Verdict: low-medium. Add as `odyssey-recomp`.** The catalog already has Super Mario Odyssey as `smo` (Super Odyssey PC Recomp), so this is added as an alternative to it. The code reads clean and the package holds no game code. It is not low for these reasons: the account is little known, the repository is only weeks old, the releases are uploaded by hand, and the in-app updater downloads new builds without asking first and without a hash check. The entry turns the updater off.

- **Who:** rwwo8 is an account from 2024-07 with 1 public repository and 4 followers. The repository was created 2026-11-10. It has 132 stars, 3 forks and 15 commits on main, all by rwwo8 (squashed history). The licence is MIT; GitHub shows "Other" because the file adds a notice for copied code from Power Moon Recomp and LAS Recomp (Peiikai). The README says it was "Built with heavy help from an AI coding agent (Claude), directed and tested by a human". `ODYSSEY.md` is a long dev log in Arabic written by the agent to the owner. It is built on LAS Recomp, which is already in the catalog.
- **Releases:** 8 releases, 0.2.3 to 0.3.0 (2026-11-13 to 2026-12-04), none of them prereleases. The author uploaded every asset by hand. The repository has no workflows, no Actions runs and no attestation (`gh attestation verify`: 404). Each release has a Windows zip and, from 0.2.4 on, a Linux tar.gz. The 0.2.9 Windows zip has about 5,300 downloads.
- **Package:** `Odyssey.Recomp-0.3.0-windows.zip`, 86,395,688 bytes, SHA-256 `6fb809fe…5342f26`, which matches GitHub's digest. It has one top folder, `Odyssey Recomp\`, with 199 files:
  - `OdysseyRecomp.exe` (unsigned) and its import library `OdysseyRecomp.dll.a`. The game-code DLL links against that library when it is built on your PC.
  - Unsigned runtime DLLs: SDL3, LGPL FFmpeg (avcodec-63, avformat-63, avutil-61, swscale-10), libshaderc_shared, and the MinGW runtime (libgcc_s_seh, libstdc++, libwinpthread, libiconv).
  - `odysseygen\`: the code generator. It runs on Python 3.12 embeddable (python.exe, python3.dll, python312.dll and libffi are signed by the Python Software Foundation; vcruntime140 is signed by Microsoft) with the generator's own `tools\*.py` and pip packages capstone 5.0.9, unicorn 2.1.4 and lz4 4.4.5. capstone.dll and unicorn.dll are unsigned.
  - `zig\`: a slimmed Zig compiler. `zig.exe` is 190 MB and unsigned, and comes with MinGW headers and prebuilt runtime libraries.
  - `gamelib-src\` (the runtime's own headers), `known_pipes.bin` and `known_programs.txt` (lists of pipelines and shaders gathered from runs through the game), the Roboto font, `licenses\`, README, LICENSE, and a `recomplauncher.json` (a manifest for another launcher; Recompendium ignores it).
  - Defender scanned `OdysseyRecomp.exe`, `odysseygen\python.exe` and `zig\zig.exe` one at a time and found no threats.
- **Game code or assets:** none in the package. Setup copies your exefs and romfs and recompiles the game code into `extracted\odyssey_game.dll` on your PC. The `dist` target checks that the exe has no lifted game functions in it (`! nm … | grep ' f_70'`). The menu logo is read from your own romfs at runtime. `archive` stays at its default.
- **Network:**
  - **Updater** (`runtime/update.c`): when the start screen opens, it runs System32 `curl.exe` against `api.github.com/repos/rwwo8/OdysseyRecomp/releases/latest`. If a newer tag is out, it downloads the `-windows.zip` straight away in the background without asking (default since 0.2.5) and unpacks it with `tar.exe` into `update\new\`. Nothing checks a hash or signature; the only checks are HTTPS, a size of at least 1 MB and that `OdysseyRecomp.exe` is inside. It is installed only when you press "Restart now": a generated `update\apply.cmd` runs `robocopy` over the program folder and starts the new exe. `ODYSSEY_UPDATE_CHECK=0` turns all of this off, and the entry sets it. (`ODYSSEY_UPDATE_AUTO=0` would only stop the automatic download.) It also never runs when the working folder already has `extracted\` (its "source checkout" mode).
  - **DSU motion client** (`runtime/hle/dsu.c`): sends UDP to `127.0.0.1:26760` (cemuhook protocol) every 2 seconds. It is on by default; `dsu = 0` or `dsu_server` in odyssey.ini change that. This is the only reason the exe imports ws2_32.
  - No telemetry. The only URLs in the exe are the GitHub API and SMAA comment links.
- **Other behaviour:**
  - It starts these processes: `curl.exe`, `tar.exe`, `cmd.exe` and `robocopy` for updates; `odysseygen\python.exe` and `zig\zig.exe` to build the game code (the generator is started with Control Flow Guard turned off); and itself with `--prepare-shaders`.
  - If it is started under another file name, it copies itself to `OdysseyRecomp.exe` and restarts as that.
  - Registry: it only reads the BIOS maker (Steam Deck check). It writes nothing to the registry, needs no admin and installs no services.
  - The Makefile mentions private developer tools that are not in the public repository (`local/dev_tools`, `ODYSSEY_DEV_TOOLS`). Release builds use `DEV_TOOLS=0`.
  - No text in the project tried to give instructions to the audit.
- **Saves and settings:** everything is beside the exe, in one folder. Your game files and the built code go in `extracted\` (about 6 GB; never share it). Saves go in `save\`, shaders in `cache\`, settings in `odyssey.ini` and the log in `OdysseyRecomp.log`. `mods\` holds RomFS mods, `fonts\` optional Switch system fonts, and `update\` the updater's work files. `ODYSSEY_DATA_ROOT` can move all of it. First run: `--setup --game=<folder>` (headless; it prints `progress …`) checks the build ID, copies the files, builds `romfs.bin` and recompiles the game code (a few minutes). On the first Play, the shaders are prepared for about a minute.
- **Dump needed:** Super Mario Odyssey (title 0100000000010000) version 1.0.0, the base game with no update. It must be decrypted and extracted into `exefs\` (main, sdk, subsdk0, rtld, main.npdm) and `romfs\` folders. `exefs\main` must have build ID `3ca12dfaaf9c82da`. Setup refuses an update's romfs because of its size. SMO is one worldwide release, so a US dump fits. About 7 GB free disk space, an AVX2 CPU (older CPUs get a slower build) and a Vulkan 1.3 GPU are needed.
- **Couldn't verify:**
  - that the hand-uploaded binaries were built from tag 0.3.0 (there is no CI build to compare);
  - that `zig.exe`, capstone.dll, unicorn.dll, SDL3, shaderc and the MinGW DLLs match their official builds or other installs (no hashes to compare were available here);
  - whether the FFmpeg build has its network protocols turned off;
  - what exactly is inside `known_pipes.bin` (a binary pipeline list; it may hold data derived from the game's shaders);
  - that Recompendium's Switch dump-folder match hands `%ROM%` to `--game=` correctly with spaces in the path;
  - gameplay.

---

## panzerdragoonorta: wootbeer/ortarecomp v0.1.17 (Panzer Dragoon Orta, Xbox)

**Verdict: low-medium. Add as `panzerdragoonorta`.** It isn't in the catalog yet (no other Panzer Dragoon entry). The code looks clean and makes no network connections. The risk comes from provenance: the author builds and uploads every release by hand with no CI, the exe is unsigned, the account and repository are young, and most commits are by Claude.

- **Who:** wootbeer, an account from 2026-07-28 with 28 public repositories and 17 followers. The repository was created 2026-10-16 and has 87 stars, 1 fork, 577 commits on main and a GPL-3.0 licence. Contributors are `claude` (539 commits), wootbeer (37) and nehobi (1). The repository has a `CLAUDE.md` for Claude sessions, so the AI-assisted work is disclosed. It builds on the same author's earlier JSRF port (Concept of Love) and on sp00nz's xboxrecomp (MIT).
- **Releases:** 8 releases from v0.1.9 (2026-11-15) to v0.1.17 (2026-12-03), none marked prerelease, though most are named "(beta)". Every asset was uploaded by hand by `wootbeer`. The repository has no workflows and no Actions runs, and there is no attestation (`gh attestation verify` returns 404). Each release has a Windows zip, a Linux tarball and, since v0.1.13, an Android APK. The v0.1.16 Windows zip has about 1,060 downloads.
- **Package:** `OrtaRecomp-v0.1.17-windows-x64.zip`, 26,639,010 bytes, SHA-256 `c232024c…f43349`, equal to GitHub's digest. It has no top-level folder and holds:
  - `OrtaRecomp.exe` (76 MB, unsigned, static C runtime, SDL3 linked in);
  - `README.md`, `CHANGELOG.md`, `COPYING`;
  - `licenses\` (SDL, xboxrecomp, DXVK, lsfg-vk, SPIRV-Headers, glslang, libadrenotools, linkernsbypass).

  It has no DLLs and no game data files. Defender scanned `OrtaRecomp.exe` and found no threats.
- **Game code or assets:** the exe contains the game's code. `tools/recomp.py` translates the user's `default.xbe` into about two million lines of C (`gen/`, git-ignored), and the release exe is built from it. The original Panzer Dragoon (`pd1.xbe` from the same disc) is compiled in too. No game data, art or screenshots ship. The source repository holds no game code. So **`archive: false`**, like `jsrf-unleashed` and `twotowers`.
- **Network:** none.
  - The exe's DLL names include no `ws2_32`, `winhttp` or `wininet`. The only URL is SDL's WinPixEventRuntime help link.
  - The source has no socket, HTTP, update check or telemetry code.
  - `CreateProcessW` is used only to restart itself when switching between Orta and the original Panzer Dragoon (`src/guest/relaunch.c`). `ShellExecuteW` and `steam_api64.dll` come from SDL3.
  - Optional Lossless Scaling frame generation reads the user's own `Lossless.dll` from `lossless_scaling\`, the exe folder or Steam's default folders. It is off by default. The DLL is read for its shaders, and the source has no `LoadLibrary` for it.
  - No registry writes in its own code. No admin, no services. No `env` setting is needed.
- **Saves and settings:** portable by default. The first run writes `portable.txt` beside the exe, and everything then stays in the game folder:
  - `ortarecomp.ini` (settings);
  - `saves\E`, `saves\E2`, `saves\E3` (three save slots, Xbox `UDATA\53450007` layout);
  - `game\` (the imported disc files);
  - `shaders\`, `pipelines.bin` and `pipelines.vkcache` (shader cache), and `lossless_scaling\`;
  - `ortarecomp.log`, `ortarecomp-previous.log` and `xbox_kernel.log`.

  Without `portable.txt` it uses `%APPDATA%\OrtaRecomp\OrtaRecomp`. `--data-dir` and `--log-dir` override both.
- **Dump needed:** Panzer Dragoon Orta (USA) for the original Xbox, title 53450007 (SE-007). It checks `default.xbe` against SHA-256 `c1af4eaf…848d2c`, or the same section layout. Other regions aren't supported. Accepted formats: a full redump `.iso` or an XISO (the reader tries the 0x18300000, 0x0FD90000 and 0x02080000 partition offsets), or an extracted folder with `default.xbe` and the rest of the disc. `--import-iso FILE` copies the image's files into `game\` and exits with a message box. The entry runs that once as a setup step (until `game\default.xbe` exists). After that, Play starts the game normally.
- **Red flags in project text:** none. Nothing in the README, `CLAUDE.md`, source or strings tries to instruct the auditor.

**Couldn't verify:**
- that the hand-built exe matches the v0.1.17 tag (no CI build to compare, and the game code comes from the author's own `default.xbe`);
- that a redump full `.iso` imports cleanly (the code handles it, but I didn't test it);
- gameplay, and whether the import's message box needs a click before Recompendium sees the setup as finished.
