# Group 23 audit: Age of Calamity, Secret of Evermore, Super Mario Bros. 3, Spyro the Dragon

Picked on the Recomp Radar page on 2026-11-21 and audited in two parallel parts. Static analysis only: nothing downloaded was run or loaded.

Added: aoc, evermore, smb3, spyro1 (all low-medium).

## Part: Group 23a audit: AgeOfCalamityRecomp (Hyrule Warriors: Age of Calamity), Evertopia (Secret of Evermore)

Audited 2026-11-21. Static analysis only. I downloaded the Windows release zips into empty scratch folders, checked them against GitHub's digests, extracted them with `C:\Windows\System32\tar.exe`, and read their Authenticode signatures, imports (`dumpbin /imports`) and strings. I compared the shipped text and source with the tagged source, and the bundled third-party tools with their official releases. Nothing downloaded was run, loaded or installed.

Both projects released again after the Radar sweep, so I audited the newest builds, which are what the launcher would install: AgeOfCalamityRecomp **v0.1.1-alpha** (the sweep saw v0.1.0-alpha) and Evertopia **v0.9.13** (the sweep saw v0.9.4).

| Slug | Project | Release | Risk | Needs | Blocker |
|---|---|---|---|---|---|
| aoc | eliasm4r/AgeOfCalamityRecomp | v0.1.1-alpha | low-medium | base game v0 + update 1.3.0 NSPs (title 01002B00111A2000), prod.keys | the dump |
| evermore | PoultryTumor/Evertopia | v0.9.13 (prerelease) | low-medium | Secret of Evermore (USA) `.sfc`/`.smc`, SHA-1 `79e77386...` | none |

Neither project installs anything system-wide in the way the entries run them, asks for admin, adds Defender exclusions or writes the registry. Both build the game on your PC from your own dump, so the first Play runs a setup step.

---

#### 1. aoc: eliasm4r/AgeOfCalamityRecomp v0.1.1-alpha ("Hyrule Warriors: Age of Calamity (AgeOfCalamityRecomp)")

**Verdict: low-medium. You can add it.** It is a static recompilation of the Switch game (update 1.3.0): the game's ARM64 code is turned into C by the project's lifter and compiled on your PC, with NVN reimplemented over Vulkan. It descends from Azzulin's "AoC Recomp" 0.1.5 and borrows runtime code from the LAS, TotK, Astral Chain and Savage Wind recomps.
- **Security:** the code is clean. The game itself has no network code. The build downloads its compiler once: MSYS2's base installer (pinned SHA-256), then packages from MSYS2's mirrors (signed by MSYS2, but not pinned to versions), plus NVIDIA's DLSS DLL on RTX cards (pinned SHA-256).
- **Why not "low":** the provenance is thin.
  - The zip is built and uploaded by hand. CI only runs a content guard and the unit tests.
  - Two programs are unsigned and couldn't be rebuilt here: the 78 MB shader translator `xlate.exe` and the small setup launcher.
  - The compiler versions aren't pinned.
  - Left to its defaults, it installs MSYS2 into `C:\msys64`; the entry redirects that into the game folder.

**Release.** v0.1.1-alpha (tag → `3e1f8f81`, published 2026-11-20 21:23 UTC, not flagged prerelease) is the latest of two; v0.1.0-alpha (tag → `36ebd02b`) came 5 hours earlier. Both assets were uploaded by `eliasm4r`:
- `AgeOfCalamityRecomp-v0.1.1-alpha-Windows-x64.zip`: 70,908,244 bytes, SHA-256 `78b814810547bf1787dbfa7ba72c72b5be7ebe75d4012aef86136f6b1f4f2c24` (equals GitHub's digest), 310 downloads.
- `...-Linux-x64.tar.gz` (not inspected).

The zip has one top folder, `AgeOfCalamityRecomp\`, with 2,108 files:
- `AgeOfCalamityRecomp Setup.exe` (239,616 bytes, unsigned). It is `setup/launcher.c`: it imports only KERNEL32/CRT/MessageBox and starts `python\Setup (if blocked).exe`.
- `python\`: the official **Python 3.13.17 embeddable**. All 33 files are byte-identical to python.org's zip (SHA-256 `9e35319b...`, as pinned in `tools/make_release.py`) and signed by the Python Software Foundation. `Setup (if blocked).exe` is `pythonw.exe` renamed.
  - Added: Tcl/Tk from Python's `tcltk.msi`, a `python313._pth`, and the wheels cryptography 50.0.2, cffi 2.1.1, pycparser 3.12, lz4 4.4.5 and numpy 2.5.5. All 1,116 wheel files match their `RECORD` hashes.
- `installer\`: `setup.py`, `texts.py`, `sitecustomize.py` and `icon.ico`, all byte-identical to the tag. Also `sources.zip`, holding:
  - the repository at the tag (699 files, every one identical to tag `v0.1.1-alpha`);
  - `prebuilt\hactool\win-x64\hactool.exe`, byte-identical to SciresM's official hactool 1.4.0 (`01e6ccb9...`);
  - `prebuilt\xlate\win-x64\xlate.exe` (78,370,590 bytes, unsigned, a self-contained .NET 10 build of the Ryujinx 1.3.2 shader translator plus the tag's 14 patches);
  - the Linux translator (for the Deck build).
- `LICENSE`, `THIRD_PARTY_NOTICES.md` and `recomplauncher.json`, all identical to the tag.

**What it needs**
- **Dump:** Hyrule Warriors: Age of Calamity, title `01002B00111A2000` (one worldwide release), as **NSPs**:
  - the base game v0;
  - **update 1.3.0** (title `01002B00111A2800`, **v327680**);
  - optionally the four DLC NSPs (`01002B00111A3xxx`);
  - your console's `prod.keys`.
- **What the code checks:**
  - It identifies each package by its contents, not its name, and refuses any other update; 1.4.1 (v458752) is named as not supported yet.
  - The extracted ExeFS must carry the 1.3.0 build IDs (`main` `c3cf52bf2b05d731...`, `subsdk0` `3ab92c34...`, `sdk` `95832210...`).
  - The merged RomFS must be 11,719,230,892 bytes.
  - NSP hash trees are verified while extracting. No dump hash is published.
- **Handover:** the project ships a headless prepare step written for RecompLauncher: `python\python.exe -u installer\setup.py --prepare --game-dir DIR`. It unpacks `sources.zip` into the package folder, then runs `tools/make_build.py --prepare` (Windows target only, so no WSL). The steps are check, tools, extract, romfs, dlc, wingen, winxlate, winbuild, windist, prompts, dlss and shaders.
  - The entry hands over the base NSP's folder (`%ROM%\..`) and `--keys %ROM%\..\..\prod.keys`, which is the `switch\prod.keys` of a `switch\<game>\` layout.
  - It sets `ACR_MSYS2=%GameDir%\msys64`, which `make_build.py` honours (`msys_root`).
  - The `..` form of the paths is untested: Windows normalises it, but nothing has run it.
- **Output:** `dist\windows\AgeOfCalamityRecomp.exe`, its DLLs, `exefs\`, and `romfs\romfs.bin` (a hard link to `build\v130\romfs.bin`).
- **Build size and time:** 20-30 minutes, about 45 GB free during the first build and 25 GB after, plus about 3 GB for MSYS2.
- **Updates:** a release only replaces the setup kit. Deleting `dist\windows\AgeOfCalamityRecomp.exe` makes Play run the prepare step again, which redoes only what changed.
- **Where things live:**
  - `dist\windows\profile\save` (with `save-backup`) and `settings.ini` (the F1 menu writes it);
  - `dist\windows\logs`, and `mods\` (RomFS replacements and Atmosphere cheat files; no code is loaded);
  - build logs in `build\logs\forge-*.log`.
- **Requirements:** Windows 10 2004+, a Vulkan 1.3 GPU and 8 GB RAM (16 recommended).

**Provenance**
- **The account:** `eliasm4r` was created 2024-04 and has 1 follower and 7 public repos, including WondersBeyondRecomp (2026-11-09, 23 stars) and totk-recomp-mod-manager (2026-10-30, 16 stars).
- **The repo:** created 2026-11-19 16:55 UTC; 52 stars, 0 forks, 5 open issues.
- **History:** 22 commits, all by eliasm4r. They are unsigned and carry no co-author trailers. The first is "Start AgeOfCalamityRecomp from AoC Recomp 0.1.5".
- **Licence:** GPL-3.0-or-later with an added permission for NVIDIA's DLSS library. Third-party code (MIT runtimes, Ryujinx MIT, hactool ISC, ImGui, stb) is listed in `THIRD_PARTY_NOTICES.md`.
- **No release CI:** the only workflow is `content-guard` (`check_content.py` plus unit tests, no build). `make_release.py` documents a local build in MSYS2 + WSL. The assets were uploaded 1-2 minutes after the tagged commit.
- **What I checked:** every text and source file in the package equals the tag. Python and hactool equal their official builds.
- **Can't verify:** `xlate.exe` (its `xlate.id`, `b17428ad...`, matches the Linux build's) and the setup exe can't be rebuilt from here. `launcher.c` is 36 lines and its imports fit it.

**Network: everything it can contact**
1. **Build, first time only:**
   - the MSYS2 base installer `msys2-base-x86_64-20260927.sfx.exe` from github.com/msys2 (SHA-256 pinned and checked);
   - `pacman -Syuu` twice, then `pacman -S` of 14 `mingw-w64-ucrt-x86_64-*` packages (clang, lld, llvm, ninja, sdl3, opus, libvpx, zstd, vulkan headers/loader/VMA, python, python-cryptography, python-lz4) from MSYS2's mirrors. Pacman checks MSYS2's package signatures, but the versions are whatever is current.
2. **Build, NVIDIA RTX cards only (you have a 2080 Ti):** `nvngx_dlss.dll` 310.9.1 from `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.1/...`, SHA-256 pinned and checked. A failure just leaves DLAA off.
3. **Build fallback only:** VMA 3.4.0's header from raw.githubusercontent.com (pinned SHA-256), used only if MSYS2's package lacks it.
4. **The game: nothing.** The runtime has no socket or HTTP code. It starts only itself (re-exec and restart) and `xlate.exe` (the shader translator, a local pipe), and loads `nvngx_dlss.dll`, `pdh.dll` and `atiadlxx.dll`, plus RenderDoc only when configured. There is no update check, telemetry or online play.
5. **Setup window only (not used by the entry):** "Report a problem" makes a local zip and opens the GitHub issue form in your browser. The Steam Deck target needs WSL and offers `wsl --install --no-distribution` with an admin prompt (`ShellExecuteW runas`); on Linux it installs Steam's pinned sniper sysroot.

**What it installs:** with the entry, nothing outside the game folder. Its defaults, which the entry doesn't use, would add:
- `C:\msys64` (MSYS2);
- Start Menu and desktop shortcuts (GUI only);
- a WSL distro `AgeOfCalamityRecomp` (Deck target only);
- `C:\AgeOfCalamityRecomp-win`, used only if it already exists.

There are no registry writes, services or Defender exclusions. The README suggests an antivirus exclusion for speed; nothing adds one. The GPU check runs `powershell Get-CimInstance Win32_VideoController`. Uninstall = delete the game folder.

**Gameplay:** early access ("alpha" tag, "beta" in the changelog). It boots, plays missions and battles, and saves. It runs at 30 or 60 fps; 120/144/240 are experimental. It has FXAA, DLAA, FSR 1, HDR, Xbox/PlayStation prompts, all four DLCs, and keyboard/mouse. v0.1.1 caps the render scale at 100 % to fix an endless load at the first cutscene. Open issues (5): cinematics and map movement at double speed at 60 fps, a `vk: upload submit failed (-4)` crash in a Daruk mission, no second controller for co-op, and a performance report.

**Couldn't verify:** that `xlate.exe` and the setup exe come from the tag; that `%ROM%\..` works as a folder argument; the build and the game; the Linux tarball.

---

#### 2. evermore: PoultryTumor/Evertopia v0.9.13 ("Secret of Evermore (Evertopia)")

**Verdict: low-medium. You can add it.** It is a snesrecomp static recompilation of Secret of Evermore (USA), built on mstan's framework, the one behind the catalog's mmx and smrpg. The Windows zip is a "setup pack": the setup program, the recompiler, the game's source and a full embedded toolchain. It generates the C from your ROM and compiles the game locally. No ROM data is included.
- **Strong provenance for a new account:** every Windows zip is built and uploaded by GitHub Actions from the tagged commit. The shipped sources equal the tag. The 15,683-file toolchain is byte-identical to its upstream release.
- **Why not "low":**
  - The account is 3 days old and has this one repo.
  - Each time its launcher opens, it checks a third-party repo for a newer toolchain and offers "Update now (recommended)", which would download an unpinned, unchecked zip. The entry pins the embedded pack, so a downloaded one wouldn't be used.
  - The author still calls the Windows build experimental.

**Release.** v0.9.13 (tag → `32b32a5`, published 2026-11-21 16:14 UTC, prerelease) is the newest of 18 releases in 3 days; v0.9.4 (tag → `1c59619`) shipped 2026-11-20 19:09. `evertopia-0.9.13-windows-x64.zip`:
- 222,836,870 bytes, SHA-256 `4c913b6e0d9530575dad5a96c0e7f728f8ef4b87a621fe6af99e3e3f1f25df1d` (equals GitHub's digest), 5 downloads;
- **uploaded by `github-actions[bot]`** at 16:17 in run 44923458390. That is workflow "Build Windows Setup Pack", dispatched by the author on `main` at `32b32a5`, the tag's commit. The run's artifact is 222,837,048 bytes, the same zip inside the artifact wrapper.
- The Linux zip and the Android APK are hand-uploaded and weren't inspected.

The zip has one top folder with 17,135 files:
- **`Evertopia.exe`** (8,946,688 bytes, unsigned): the setup host, built with `-DSNESRECOMP_SETUP_HOST=ON` and without game code.
- **The source tree:** `src\`, `recomp\`, `recomp-ui\`, `snesrecomp\`, `CMakeLists.txt` and `rom_identity.txt`.
- **`snesrecomp\recompiler-rs\target\release\snesrecomp-analyze.exe`** (1,412,096 bytes, unsigned), built by cargo in CI (`stage_native_analyzer.py`). It imports only kernel32/ntdll/bcryptprimitives.
- **`toolchain\`:** retcomm-toolchains `cmake-clang-v1` **v1.0.14** (llvm-mingw 20260616 / LLVM 22.1.8, CMake 3.31.12, Ninja 1.13.2, ccache, SDL3 3.4.10, zlib and CPython 3.12.13).

**What it needs**
- **ROM:** Secret of Evermore (USA), HiROM, 3,145,728 bytes unheadered:
  - CRC32 `a5c0045e`;
  - SHA-1 `79e7738630fff5699217ef58ecc421bc8fcbcd89`;
  - SHA-256 `17c864a76d498feb6479eee8e7d6807b951c66225033228622bb66754baab1db`.
- **What the code checks:** CRC32 and SHA-256 at build time and again in the launcher. A 512-byte copier header is stripped. Other regions and hacks are refused.
- **Handover:** the entry copies the ROM to `build\evermore.smc`. The built game looks beside its exe first; it anchors its working folder to the exe's folder.
  - Play runs `Evertopia.exe` until `build\Evertopia.exe` exists. In its wizard you pick the ROM (that same file) and press Generate & rebuild.
  - The wizard runs the bundled Python recompiler, then CMake/Ninja/clang into `build\`, about 2 GB. It then relaunches the built game with `--launcher`.
  - `RETCOMM_TOOLCHAIN_DIR=%GameDir%\toolchain` is set so the build always uses the embedded pack. It is the first place `resolve_toolchain_root` looks, ahead of a user-level variable or the `%LOCALAPPDATA%\retcomm` cache.
  - After a sync, Play keeps the old build until Generate & rebuild is pressed again (`afterUpdate`).
- **Where things live:** everything beside the built exe:
  - `build\Configs\config.ini` (SkipLauncher, fullscreen) and `Configs\rom.cfg`;
  - `build\saves\save.srm` (save states and rewind under `saves\`);
  - the video, CRT, bloom and dialog json files; `Screenshots\`; `MAPS\` from the map exporter.
- **Requirements:** Windows 10+ (UCRT), an OpenGL or Vulkan GPU, and a short folder path (the 260-character limit; `<games folder>\evermore` is fine).

**Provenance**
- **The account:** `PoultryTumor` was created 2026-11-17 03:03 UTC and has 0 followers and 1 public repo.
- **The repo:** created 2026-11-18 08:13 UTC; 15 stars, 2 forks, 2 issues (1 open).
- **History:** 27 commits, all by PoultryTumor (23 with a personal address, 4 with the noreply one). There are no co-author trailers. It began with "Add files via upload".
- **Licence:** PolyForm Noncommercial 1.0.0, as snesrecomp requires (`snesrecomp/PERMISSIONS.md`, Matthew Stanley). recomp-ui and the snesrev/LakeSnes parts are MIT.
- **CI:** `build-windows.yml` (workflow_dispatch). It checks out the dispatched ref, fetches the toolchain pack, builds `Evertopia`, packages with `scripts/package_release.sh --embed-toolchain`, smoke-tests a full player rebuild from the unpacked zip using only the embedded toolchain, and uploads with `gh release upload`. Every Windows asset since v0.8.0 is `github-actions[bot]`'s. Since v0.9.1 each run's head SHA equals its tag; v0.9.0's zip was built from `d93d6c6`, not its tag `d1df0b7`.
- **What I checked:**
  - Of the 1,452 non-toolchain files, 1,403 are identical to tag `v0.9.13` (text compared modulo CRLF).
  - The 49 extras are: `Evertopia.exe`, `README.txt` and `SOURCE_REVISIONS` (`game=32b32a5`); 11 launcher fonts and images staged from the build; the analyzer exe and its `.source-sha256`; and 33 `__pycache__\*.pyc` files left by CI's run of the recompiler.
  - `toolchain\`: all 15,682 binaries and files are byte-identical to `cmake-clang-v1-windows-x64.zip` of TechnicallyComputers/retcomm-toolchains **v1.0.14** (SHA-256 `28da9742...`, equal to GitHub's digest; uploaded by that repo's own Actions run). `env.bat` differs only in line endings, which CI normalises.
  - TechnicallyComputers: account from 2020 with 50 repos; the repo is from 2026-07, MIT, 3 stars.
- **Gaps:** CI fetched the toolchain as "latest" without a pin or hash. The resulting files match v1.0.14 exactly, so that didn't matter for this build. The CI cache key is fixed (`...-latest`).

**Network: everything it can contact**
1. **Toolchain update check, every time its launcher screen opens** (setup and built game): `curl.exe -fsSL --connect-timeout 5 --max-time 15` to `api.github.com/repos/TechnicallyComputers/retcomm-toolchains/releases/latest`, via `snesrecomp_codegen_host.c` `host_toolchain_update_available`.
   - It writes `%LOCALAPPDATA%\retcomm\toolchains\cmake-clang-v1\dl\latest.json` and deletes it after reading.
   - There is no switch to turn it off.
2. **If a newer pack is published:** the wizard opens on a "Toolchain update" page recommending Update now. That downloads `https://github.com/TechnicallyComputers/retcomm-toolchains/releases/latest/download/cmake-clang-v1-windows-x64.zip` with curl and **no hash check**, unpacks it with `tar` into `%LOCALAPPDATA%\retcomm\toolchains\cmake-clang-v1\latest`, and later runs its tools.
   - With the entry's `RETCOMM_TOOLCHAIN_DIR`, the embedded, verified pack is used anyway.
   - "Keep your current install" avoids the download.
3. **Nothing else.** The CMake file says "Netplay is not built into this target". The exe holds no lobby URL. Its WS2_32 imports are only `socket`/`bind`/`closesocket`/`htons`/`htonl`/`WSAStartup`, a local free-port probe; there is no `connect` or `sendto`. Lua-over-TCP is a build option that is off. There is no telemetry, crash upload or update check of its own. `ShellExecuteW` opens links or folders only when clicked. Registry calls are reads only.

**What it installs:** nothing system-wide; no admin, services or Defender exclusions. It starts child processes: curl, tar, cmake, ninja and clang (the build), python (the recompiler), and a `powershell` one-liner that resets future file timestamps in the pack. The toolchain's `install.ps1`, which would add to the user PATH, is never called. Uninstall = delete the game folder (plus the tiny `%LOCALAPPDATA%\retcomm` folder the update check creates).

**Gameplay:**
- **Features:** 16:9 and 21:9 widescreen with a per-map pillarbox table and an Original Mode (4:3) toggle; vanilla bug fixes on by default; CRT/bloom filters and glass dialog themes; save states, rewind, a debug overlay (cheats off by default), a jukebox and a map exporter.
- **Windows status:** the author still marks Windows "Experimental" (built and tested on Linux). Issue #2 reported the v0.8 Windows build failing; it was fixed in 0.9.3, and the reporter confirmed "it built and in game".
- **Update cadence:** very frequent (14 releases on 11-20/21), and each needs a rebuild.

**Couldn't verify:** the build and the game on Windows; whether the setup wizard picks up `build\evermore.smc` by itself (you may need to Browse to it once); the Linux zip and the APK.


## Part: Group 23b audit: Mushroom Recompiled (Super Mario Bros. 3), OpenPete (Spyro the Dragon)

Audited 2026-11-21. Static analysis only. I downloaded the Windows release assets into empty scratch folders, checked them against GitHub's digests, extracted them with `C:\Windows\System32\tar.exe`, and read their imports (`dumpbin /imports`), strings and Authenticode signatures. I compared the shipped files with the tagged source by git blob hash, and OpenPete's bundled compiler with the official llvm-mingw release. Nothing downloaded was run, loaded or installed; dumps were only read and hashed.

| Slug | Project | Release | Risk | Blocker |
|---|---|---|---|---|
| smb3 | gorigamia/mushroomrecompiled | v1.6.0 | low-medium (provenance) | needs the USA **Rev 1** `.nes` |
| spyro1 | tyscorp/openpete | v0.4.3 | low-medium (provenance) | needs the USA `SCUS-94228` `.cue`/`.bin` |

Neither installs anything system-wide, asks for admin, adds Defender exclusions, writes the registry or has any network code. Both builds were made and uploaded by hand and are unsigned.

---

#### 1. smb3: gorigamia/mushroomrecompiled v1.6.0 ("Super Mario Bros. 3 (Mushroom Recompiled)")

**Verdict: low-medium (provenance). The code is clean, but the build and its history are thin.** It is a NESRecomp cycle-accurate static recompilation, with its own Win32 launcher, settings pages, save states and an optional 16:9 mode. It is the same engine family as contra and mm2 (group 21b, 22c), so the network findings carry over, but it is a different author with a weaker pipeline:
- **In its favour:**
  - the exe imports no socket or HTTP library, and nothing that writes the registry;
  - `SDL2.dll` is the official 2.30.0 build, the same file as Contra's;
  - every shipped text and image file matches the tag.
- **What keeps it at low-medium:**
  - **No Windows CI.** The only workflow is a ROM-free Linux compile check. The exe was built on the author's PC: its PE time stamp is 2026-10-22 04:19 UTC, a month before this repo existed.
  - **The repo is a restore.** The release notes say it was "restored on the `gorigamia` account after the old repository was lost". 20 of the 22 commits are by the account `Adoregabriel2005`, which now returns 404 (deleted or suspended).
  - **The engine is a vendored NESRecomp copy** (`tools/nesrecomp-src`, 298 files) with no upstream commit recorded.
  - The exe contains SMB3's translated 6502 code and can't be rebuilt without the ROM.

**Release.** v1.6.0 "Mushroom Recompiled v1.6.0" (published 2026-11-19 18:37 UTC, not a prerelease) is the only release; tag `v1.6.0` → `04c4d28e` (lightweight). All three assets were uploaded by `gorigamia`:
- `MushroomRecompiled-v1.6.0-Windows-x64.zip`: 2,778,808 bytes, SHA-256 `abd337bd9590bc0084c58045441738c89c44c26cb4d9a14a2b2a678d6d361bc8`. This equals GitHub's digest and `SHA256SUMS-v1.6.0.txt`. 18 downloads.
- `MushroomRecompiled-v1.6.0-Linux-x86_64.tar.gz` (not inspected) and `SHA256SUMS-v1.6.0.txt`.

The zip has one top folder, `MushroomRecompiled-v1.6.0\`, holding:
- `MushroomRecompiled.exe`: 2,381,312 bytes, SHA-256 `5d0d7ef490988c4cd75604fa188bb8b528f15d9a448608fb1a07f1d83675f598`, unsigned, version 1.6.0. It is built with LLVM-MinGW clang against the UCRT.
- `SDL2.dll` 2.30.0: SHA-256 `df6be1cd…`, the same file as Contra's, which is libsdl-org's official build.
- `assets\gamecontrollerdb.txt`, `png.png` (the Underplay logo), `README.md`, `STEAMDECK.md`, `LEIA-ME.txt` (a Portuguese quick start), `LICENSE`, `LICENSE_SCOPE.md`, `docs\` (6 files) and `LICENSES\` (4 files).

Every file except the exe and `LEIA-ME.txt` matches the tag. Most differ only in line endings, and `gamecontrollerdb.txt`, `png.png` and `SDL_GameControllerDB.txt` are byte-identical. `LEIA-ME.txt` is the text that `release-portable.ps1` generates.

**What it needs**
- **Dump: Super Mario Bros. 3 (USA) (Rev 1 / "PRG1"), NES, `.nes`.**
  - `runtime/glue.c` accepts the ROM only if the CRC32 of the data after the 16-byte iNES header is **`2E6301ED`** (also `game_get_expected_crc32()` in `src/extras.c`). Any header works.
  - The canonical whole file, with its header, is SHA-256 `4377a7f5e6eb50bdd2ac6f249bf1a7085500aca8eb41f38545c3a2731c51a579`. Only `build-local.ps1` requires that hash.
  - No SHA-1 is published, so the entry matches by name. A wrong revision shows "ROM incompatível… (USA Rev 1)" and doesn't start.
- **Handover:** `wWinMain` passes `argv[1]` to `try_load_rom`, so the entry uses `provide.args: ["%ROM%"]`. A valid ROM starts straight into play, and its path is saved in `config.ini` `[app] rom=`. With no argument, the remembered ROM is used, or the launcher screen appears.
- **Where things live:** everything is beside the exe:
  - `config.ini` (settings, bindings and the ROM path, made on first run);
  - `smb3-slot1.save` to `smb3-slot5.save` (save states; the cartridge has no battery save).

  There is no log file. `NESRECOMP_CYC_RING_DUMP` (env) writes a debug ring dump only when it is set.
- **Requirements:** Windows x64 with an audio device (WinMM output); controllers through SDL2.

**Provenance**
- **The account:** `gorigamia` ("gabriel Machado", blog underplay.com.br) was created 2023-12 and has 2 followers. All 4 of its public repos were created 2026-11-19: mushroomrecompiled, `DIVARECOMPSP` (a Project DIVA PSP prototype), `vib-ribbon-recomp` (PSXRecomp) and `UNDERPLAYSRC`.
- **This repo** was created 2026-11-19 18:26 UTC and has 1 star, 0 forks and 0 issues.
- **History:** 22 commits.
  - 20 commits from 2026-10-19..22 are signed off as "Gorigamia36" with the noreply address of `Adoregabriel2005` (id 82220730, now 404).
  - One README edit is by `retrocesso`, a credited beta tester.
  - The last commit, `04c4d28e` "Update release links to restored repository", was made 2026-11-19 by `gorigamia`.
  - No co-author trailers; LICENSE_SCOPE names `Adoregabriel2005` as the author of an earlier "Mônica no Castelo do Dragão" recomp.
- **Licence:** MIT for the project's own integration and interface code (GitHub shows NOASSERTION). The bundled NESRecomp runtime is PolyForm Noncommercial 1.0.0 (Matthew Stanley); SDL2 and the controller DB are zlib, emu2413 is MIT.
- **CI:** `.github/workflows/linux.yml` "Linux host (ROM-free)" only compiles the generator and runtime on ubuntu-24.04. Its two runs on `04c4d28e` succeeded. It doesn't build the Windows exe or the release.
- **Packaging:** done locally by `release-portable.ps1`, which refuses to package any `.nes`, `.sav` or `config.ini`. `prepare-deps.ps1` (build-time only) downloads SDL2-devel 2.30.0 from libsdl-org's GitHub release and checks its SHA-256.

**Binary.** `MushroomRecompiled.exe` imports SDL2, USER32, GDI32, comdlg32, SHELL32 (`ShellExecuteW`), WINMM, ole32, MSIMG32, KERNEL32 and the UCRT.
- It has **no WS2_32, WinHTTP, WinINet or registry API**, and no `CreateProcess`.
- The only URLs are `https://underplay.com.br` (the Project page's link, opened in your browser only when clicked; the other button opens the `docs` folder) and the compiler's `llvm-project.git` version string.
- Unlike contra and mm2, this build doesn't contain nesrecomp's TCP debug server.

**Network:** none. No updater, telemetry, Discord or netplay.

**What it installs:** nothing outside its folder. No registry, admin, services or Defender exclusions.

**Gameplay:**
- **The author's tests (v1.1):** a 3,000-frame script ran about 99.995% recompiled code. One instruction that crosses a bank boundary falls back to the interpreter, and all 3,000 state hashes equalled the interpreter's. Save/load and the three audio rates also passed.
- **Widescreen (v1.3-v1.5):** it extends the scenery and enemy activation in horizontal stages. This changes when enemies spawn compared with the NES; vertical rooms and bonus scenes stay 4:3.
- **Not tested:** the README says "The full game has not yet been validated". Physical controllers are not certified.
- No player issues yet.

**Couldn't verify:** that the exe was built from this source (no CI, and it needs the ROM); the unrecorded NESRecomp revision; gameplay; the Linux tarball; why the original account disappeared.

---

#### 2. spyro1: tyscorp/openpete v0.4.3 ("Spyro the Dragon (OpenPete)")

**Verdict: low-medium (provenance). Add it as one entry for Spyro 1.**
- **What it is:** MIPS code statically recompiled to C, PsyQ replaced by a host implementation, and a native Vulkan renderer drawing from game state. It adds widescreen, any frame rate, supersampling, FOV and a mod SDK.
- **The zip carries no Spyro game data.** On first run, `openpete-spyro1.exe` copies your disc into `library\` and compiles the game's code with the bundled `PSXRecomp.exe` and llvm-mingw.
- **In its favour:**
  - the exe imports **no network library at all**;
  - all 5,290 bundled llvm-mingw files are **byte-identical to the official llvm-mingw 20260616** (LLVM 22.1.8) release;
  - `LICENSE`, `NOTICE.md`, `OpenAL32.dll` and `gamecontrollerdb.txt` match the tag;
  - the author's account is 16 years old, with a real name and 4,360 commits over seven months.
- **What keeps it at low-medium:**
  - there's no CI: `openpete-spyro1.exe` and `PSXRecomp.exe` were built and uploaded by hand, unsigned;
  - the GitHub repo is two days old, with rewritten history and every release from v0.1.0 to v0.4.3 re-uploaded within 6 minutes on 2026-11-20;
  - the exe can't be rebuilt without the proprietary PsyQ 4.0 headers.

**Spyro 2 and 3.**
- **Not in this release.** All 11 releases carry only `openpete-spyro1-*` assets: the Windows zip, the Linux tar.xz and an AppImage.
- **In the source:** the source has `games/spyro-2` and `games/spyro-3`, and master's CHANGELOG "Unreleased" section has Spyro 2/3 items. `.recomp-2.json` and `.recomp-3.json` call them "playable".
- **How master changes:** master's docs describe one program, `openpete.exe`, that "runs every game and picks the game from the disc", with `--game spyro-1|spyro-2|spyro-3`. The planned package name is `openpete-<version>-windows-x86_64.zip`.
- **Recommendation:** one entry (`spyro1`) now. When the multi-game build ships, change `spyro1`'s asset and exe, then add `spyro2` and `spyro3` with `sharesInstall: "spyro1"` and `--game spyro-2` or `--game spyro-3` args. Their discs are:
  - Spyro 2: SCUS-94425, `.bin` SHA-1 `b3a28f8c5ec02dfbd1f9bd47adbe1d75186a5d3f`;
  - Spyro 3: SCUS-94467 v1.0, `.bin` SHA-1 `9df489e2420988494691c9193fe74dec4b1dbfcd` (v1.1 is accepted with a warning and expected to crash).

  The entry's asset regex is pinned to `openpete-spyro1-…`, so a renamed asset shows as "no matching asset" rather than installing a different layout.

**Release.** v0.4.3 (tag `v0.4.3` → annotated `d394a454` → commit `97bbcbfb` "CHANGELOG.md: v0.4.3 released 2026-10-29", authored 2026-10-30; published on GitHub 2026-11-20 02:28 UTC, not a prerelease). It's the newest of 11 releases (v0.1.0..v0.4.3), all published between 02:27:42 and 02:28:46 UTC. Assets uploaded by `tyscorp`:
- `openpete-spyro1-v0.4.3-windows-x86_64.zip`: 124,610,222 bytes, SHA-256 `d62ba224c4487068409812e3c5d06ba0184e3a9b50ae5d3d11cb7cf89fa6a59b`. This equals GitHub's digest and the `.sha256` asset. 182 downloads.
- A Linux tar.xz, an AppImage and their `.sha256` files (not inspected).

The zip has 5,473 files (474 MB unpacked) with no top folder:
- `openpete-spyro1.exe`: 10,221,568 bytes, SHA-256 `43880ea3aa59a5fa20d624a6163c73b15726d6755b49fa547eae1c58b611d230`. Unsigned, version 0.1.0, "OpenPete project", PE time stamp 0 (reproducible-build flag).
- `OpenAL32.dll`: OpenAL Soft 1.25.1, unsigned. It is byte-identical to the prebuilt MinGW build committed at `third_party/OpenAL-mingw`; I didn't compare it with an upstream build.
- `openpete.toml`, preset to fullscreen and 2x supersampling.
- `gamecontrollerdb.txt`, `LICENSE`, `NOTICE.md`, `OpenAL-COPYING.txt` and `README.md` (the generated player README).
- `mods\README.txt`.
- `sdk\`: mod headers, generated HTML docs and examples.
- `recomp\manifest\`: per-overlay function lists and `manifest.toml` with the retail binaries' SHA-256s.
- `recomp\src\`: module glue.
- `recomp\tools\PSXRecomp.exe`: 3,873,835 bytes, SHA-256 `a7c41546f135d28d3a3ee7a6023eb2169812411628a27f7710f91f66a8bc201d`, unsigned, built 2026-10-29. It imports only KERNEL32 and msvcrt.
- `recomp\tools\libopenpete-exe-exports.a`.
- `recomp\tools\llvm-mingw\`: 5,290 files, a subset of `llvm-mingw-20260616-ucrt-x86_64.zip`. I downloaded that archive (SHA-256 `b9b68a4d…` = GitHub's digest) and every shipped file is **byte-identical**. The tree is copied by `package-dist.sh` from whatever the packager has unpacked, with no pinned hash, but this copy is the official one.

Of the 181 files outside `recomp\tools`, 92 are byte-identical to files in the tag. The rest are build outputs: the exe, the generated README, mkdocs HTML, generated SDK headers and `recomp\src` glue.

**What it needs**
- **Dump: Spyro the Dragon (USA), SCUS-94228**, as a `.cue`/`.bin` pair with one MODE2/2352 data track of 281,270 sectors. The original, Greatest Hits and Collector's Edition pressings share one image.
  - **Hashes:** the Redump `.bin` is SHA-256 `fc866b2a02e010a6658f8af2de28bb3001eb33513e5924af014e35643c6dee37` (pinned in `disc_library.cpp`), SHA-1 `cf3ce6bedeb89dfbc40990336180f3b9b0f40d9f` and MD5 `387185f71cd0043fd75a19521dc75104`.
  - **What decides:** not the `.bin` hash. It reads the serial from `SYSTEM.CNF`, and the recompiler checks the game program against the manifest: `PSX.EXE` SHA-256 `a533d75c…`, plus each overlay's.
  - **Refused:** PAL (SCES-01438) and Japanese (SCPS-10085) discs.
  - **Not read:** `.iso`, `.chd` and `.pbp` images.
  - **No BIOS:** PsyQ is reimplemented.
- **Handover:** a bare path argument means `--ingest`. The game stream-hashes the image and copies it into `library\<sha16>\disc.bin` (about 640 MB, deduplicated by content). It then runs `PSXRecomp.exe` and clang through hidden `cmd.exe /C` processes (CREATE_NO_WINDOW) to build the game module, and boots it.
  - The `.bin` is found beside the `.cue`. With no argument, it boots the most recently played library entry.
  - The entry passes `%ROM%` with `unless: "library"`, so the 640 MB copy happens only once.
  - Each new release rebuilds the module from the library's own copy (12-50 s).
  - `--disc PATH` would boot in place, but the source calls it the developer path.
- **Where things live:** Windows defaults to portable (`openpete_paths.h`), so everything is beside the exe:
  - `openpete.toml` (settings, rewritten by the settings menu);
  - `cards\` (memory cards);
  - `states\` (savestates);
  - `logs\openpete.log` (plus `.log.1`);
  - `library\` (the disc copy and compiled modules);
  - `mods\`, `assets\` (texture, music and sound packs) and `bk2\` (input recordings).
- **Requirements:** Windows x64, a Vulkan 1.2 GPU and about 700 MB free. Keep the install path short: deep folders can hit the 260-character limit during the first compile.

**Provenance**
- **The account:** `tyscorp` (Tyson Cleary, company @Woopra) was created 2010-11 and has 36 followers and 42 public repos. Before this, its own repos were 2017-2018 JavaScript forks, a 2025-12 fork of `TheMobyCollective/spyro-1`, and `psycross-archive` (2026-11-21).
- **This repo** was created 2026-11-20 and has 12 stars, 0 forks and 1 issue. Pull requests are off ("not accepting contributions").
- **History:** 4,360 commits, 2026-04-25..2026-11-21, all by `Tyson Cleary <tyscorp@gmail.com>`. No co-author or AI trailers in the last 100; commits are unverified.
  - The history was rewritten before publication (commits "pinned revisions follow the rewritten history", "history-rewrite post check").
  - The changelog dates the releases 2026-08-13 (v0.1.2, "Initial release") to 2026-10-29 (v0.4.3). They were first distributed via openpete.com, and the GitHub copies are re-uploads.
- **Licence:** at the tag (and in the zip), OpenPete's own code is **PolyForm Noncommercial 1.0.0**. Master has since switched `LICENSE` to MIT, which is what GitHub shows.
  - PSXRecomp (vendored from mstan/psxrecomp `3c2b87cb`, with patches) is PolyForm Noncommercial.
  - The Spyro decompilation (TheMobyCollective/spyro-1, spyro-2, spyro-3) is CC0 and linked into the exe.
  - PsyCross is MIT. The tag pins `tyscorp/PsyCross@9b5e29c`; that repo now returns 404, but the same commit is public as `tyscorp/psycross-archive` (master `9b5e29c7`).
  - Also MIT: SDL3, imgui, miniz, tomlc99, volk and others. OpenAL Soft is LGPL-2 (a separate DLL). llvm-mingw is Apache-2.0 with the LLVM exception.
- **No CI:** 0 Actions runs, and no workflows at the tag. `scripts/package-dist.sh` / `release-container.sh` document local packaging, with optional Azure signing that wasn't used.
- **Not reproducible:** a game build needs the PsyQ 4.0 SDK headers (proprietary) for the decompilation, plus your disc.

**Binary.** `openpete-spyro1.exe` imports:
- OpenAL32, ADVAPI32 (`RegOpenKeyExW` and `RegQueryValueExW` only: reads), GDI32, IMM32, KERNEL32, msvcrt, ole32, OLEAUT32, SETUPAPI, SHELL32 (`ShellExecuteW`), USER32, VERSION and WINMM;
- `CreateProcessA/W`, for the compiler (`core/host/host_spawn.c`, `games/spyro-1/dist/recomp_build.cpp`, `cmd.exe /C "<cmd>"` with no window);
- `LoadLibrary*`, for the compiled game module, mod DLLs and Vulkan.

It has **no WS2_32, WinHTTP or WinINet**. The only URLs are Dear ImGui documentation links and a PIX blog link in third-party UI text. I found no Defender, exclusion, runas or schtasks strings; the "upload" strings are GPU texture uploads.

**Network:** none. No updater, telemetry, crash upload or online play. The F9 bug report (on master) only writes a local bundle.

**System changes:** none. Everything stays in the program folder. No admin, services, registry writes or Defender exclusions. Uninstall = delete the folder.

**Mods:** `mods\<id>\src\*.c` files are compiled at start with the bundled clang and run in-process as native code with full user rights. The README says plainly that there is no sandbox. None ship enabled, and `sdk\examples\` never loads on its own.

**Gameplay:**
- `.recomp.json`: "Plays start to finish on Windows and Linux"; the README claims gameplay state "bit-identical to original PlayStation hardware".
- **Since v0.1.2:** four releases of renderer and interpolation fixes. v0.4.3 itself fixes a startup crash on RDNA4 GPUs.
- **Open issue #1 (2026-11-21):** the picture freezes on resize or vsync changes and fullscreen (a Vulkan swapchain error). Master has a fix ("rhi: hand the old swapchain over on recreate") that isn't released yet.
- About 180 downloads on GitHub.

**Couldn't verify:** that the two exes were built from tag `v0.4.3` (no CI; needs the PsyQ headers and the disc); the provenance of the committed `OpenAL32.dll` against an upstream build; gameplay; the Linux packages.
