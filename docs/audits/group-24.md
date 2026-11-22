# Group 24 audit: Donkey Kong Country Returns HD (DKCR Recomp)

Picked on the Recomp Radar page on 2026-11-22. Static analysis only: nothing downloaded was run or loaded.

Added: dkcr (low-medium).

## Part: Group 24 audit: DKCR Recomp

Audited 2026-11-22. Static analysis only. I downloaded the Windows release zip into an empty scratch folder and checked it against GitHub's digest. I extracted it with `C:\Windows\System32\tar.exe` and read its Authenticode signatures, imports (`dumpbin /imports`) and strings. I listed the PyInstaller helper's archive with a small script of my own, which reads it as bytes and loads nothing from it. I compared the shipped text and source with tag `v0.2.0`, and the bundled binaries with the LAS Recomp install already audited (`recomps\las`, group 18). Nothing downloaded was run, loaded or installed.

**The brief was wrong about the platform.** This is not the Wii game. DKCR Recomp is a static recompilation of **Donkey Kong Country Returns HD**, the 2025 Switch remaster (title `01009D901BC56000`). It is LAS Recomp, peiikai's Link's Awakening Switch recomp, adapted to DKCR HD. It needs the Switch game's extracted ExeFS and RomFS. No Wii disc is used.

| Slug | Project | Release | Risk | Needs | Blocker |
|---|---|---|---|---|---|
| dkcr | williamlavant7-dev/DKCR-Recomp | v0.2.0 ("Beta 2") | low-medium | DKCR HD for Switch (title 01009D901BC56000), decrypted exefs + romfs folders, exefs\main build ID `991ECCF3339153E4 69F15936FAC59C52` | XCI/NSP files must be extracted to exefs + romfs first |

It installs nothing system-wide, asks for no admin rights, adds no Defender exclusions and writes nothing to the registry. It builds the game code on your PC from your own files, so the first Play runs a long one-time build.

---

#### 1. dkcr: williamlavant7-dev/DKCR-Recomp v0.2.0 ("Donkey Kong Country Returns HD (DKCR Recomp)")

**Verdict: low-medium. You can add it.** The code is LAS Recomp's, which the catalog already has at low risk, plus 33 DKCR commits on top. Almost every bundled binary is byte-identical to the audited LAS install. The game has no network code.
- **Why not "low":** the provenance is as thin as it gets.
  - The account is anonymous and has no history, and the repo was created hours before the release.
  - The zip is built and uploaded by hand, because the LAS CI and release workflows were deleted.
  - The two programs of its own, `dkcrrecomp.exe` and `dkcrgen.exe`, are unsigned and can't be rebuilt here.
  - The README says it was made almost entirely with AI (Claude Code). The author also calls it an early beta.

**Release.** v0.2.0 (tag → `9aa4cdc7`, committed 2026-11-22 08:06 UTC, published 08:11, not flagged prerelease) is the only release with an asset. v0.1.0 (tag → `5376ad22`, 04:19) has no files. The asset `DKCR.Recomp-v0.2.0-windows.zip` was uploaded by `williamlavant7-dev` at 08:10, 4 minutes after the tagged commit:
- 88,837,025 bytes;
- SHA-256 `a8f7d125ad84f2359f71dd7af15291abd692ec07eae6a3bd6bf9447e4aabf2d5`, which equals GitHub's digest;
- 2 downloads.

Four commits came after the tag. They add an MKV muxer and an H.265 encoder for recording, recording options, a movie crash fix and a menu restyle. None is released yet.

The zip has one top folder, `DKCR Recomp\`, with 389 files (278 MB unpacked):
- **`dkcrrecomp.exe`** (5,097,472 bytes, unsigned, SHA-256 `961d44dd...`): the runtime and host.
  - Imports: SDL3, Vulkan, shaderc, FFmpeg, KERNEL32, USER32, SHELL32, ADVAPI32, WINMM and the CRT.
  - There is no WS2_32, WinHTTP or WinINet.
  - `ShellExecuteW` comes from Dear ImGui's open-a-link handler. `RegGetValueA` reads only the CPU name (`HARDWARE\DESCRIPTION\System\CentralProcessor\0`). `CreateProcessW` is used for its own re-exec and for the build tools.
  - The manifest asks for `asInvoker`.
  - Its URLs are this repo's releases API and release page, plus ImGui and SMAA documentation links.
- **`dkcrrecomp.dll.a`**: the import library the built game code links against.
- **`dkcrgen\`**: the game-code generator, `tools/gen.py` packed by PyInstaller 6.22.3 (onedir).
  - `dkcrgen.exe` is unsigned. Its bootloader is the same size as LAS's `lasgen.exe` but not byte-identical; the icon and resources differ.
  - The archive holds the script `gen` and 182 modules. Its own modules are analyze, chunk_bounds, game_addresses, lifter, nso, patches and simd_c, all from `tools/`.
  - None of the archive's own modules has socket, HTTP, urllib, subprocess or registry code.
  - Spot-checked strings from the `gen` code object appear in the tag's `tools/gen.py`.
  - `_internal\`: python312.dll (PSF-signed), capstone.dll, unicorn.dll, lz4 4.4.5, libffi, VCRUNTIME140 and the stdlib .pyd files. All are byte-identical to LAS's `lasgen\_internal`.
  - Also in `_internal\`: 43 Microsoft-signed UCRT forwarders (`api-ms-win-*`, `ucrtbase.dll`), and the game address tables (`versions.h`, `patches_dkcr.h`, plus LAS's unused `patches_v1_0_*.h`).
- **`zig\`**: `zig.exe` is byte-identical to LAS's, which is the official Zig 0.17.0.
  - 263 of its 264 `lib\` headers are identical to LAS's; the extra one is `setjmp.h`.
  - `rt\compiler_rt.lib`, `libmingw32.lib` and `zigc.lib` differ. `tools/zig_slim.sh` builds them against the exe's name, which changed from `lasrecomp.exe` to `dkcrrecomp.exe`.
- **`gamelib-src\`**: cpu.h, simd.h, simd_fp.h, gamelib.h, gamelib_entry.c and hle_symbols.txt. All equal the tag (modulo CRLF).
- **DLLs:** SDL3, libshaderc_shared, libiconv, libgcc_s_seh, libstdc++ and libwinpthread are byte-identical to LAS's.
  - FFmpeg (`avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10`) is a new build. Its embedded configure line is exactly the tag's `tools/build_deps_windows.sh`.
  - That line has LGPL 2.1+ only, `--disable-network`, `--disable-autodetect`, only the file protocol, and the matroska/mov demuxers. It adds the mp4 muxer plus the `h264_mf`, `mpeg4` and `aac` encoders (Media Foundation and D3D11VA) for recording.
- **Docs:** README.md, LICENSE and `HOW TO PLAY.txt` (= `docs/release/HOW-TO-PLAY.txt`), all equal to the tag. Also the fonts and their licences, and `icon.png` (= `docs/icon/icon_1024.png`).

**What it needs**
- **Needs:** Donkey Kong Country Returns HD for Switch, title `01009D901BC56000`. That is the program ID the runtime reports, as in its main.npdm; the add-on base is `01009D901BC57000`.
  - It must be **decrypted, extracted `exefs\` + `romfs\` folders**.
  - XCI, NSP and NCA files are refused ("needs the extracted exefs and romfs folders, not .xci, .nsp or .nca files"), and no keys are used.
- **What the code checks:**
  - `exefs\main`'s build ID must be `991ECCF3339153E469F15936FAC59C52`. This is the only entry in `versions.h`, and an unknown build ID is refused.
  - The project never says which game version that is (1.0.0 or an update).
  - The build reads `exefs\main`, `sdk` and `subsdk0` (the video player).
  - The RomFS check (`ROMFS_FILES = 3836`) is still LAS's number. It only feeds warnings and crash explanations, so a complete DKCR RomFS with another file count may be reported as "incomplete" in the log.
  - No dump hash is published.
  - **That is the right game, but it can't be used as it is.** It must first be extracted to exefs + romfs, with an emulator's Extract ExeFS / RomFS or hactool and your keys.
  - I couldn't check whether its exefs build ID matches without decrypting it. A cartridge dump is the launch build, so if the port targets an update, the cartridge alone won't fit.
- **Handover:** none from the launcher. `copyTo` copies a single file, not a folder.
  - Passing the folder as an argument would make the game build `dkcrgame.dll` and `.gamebuild\` (about 1 GB) inside your ROM folder, because both are written into the game-files folder.
  - So the entry only lists the dump (a `dir` spec). The notes say to put the extracted folders in `recomps\dkcr\extracted\`.
  - `main.c` looks for `extracted\exefs\main`, then `exefs\main` beside the exe, then takes a folder given as an argument.
- **First start:** with the files present and no built library, `dkcrrecomp.exe` opens a progress window. It runs `dkcrgen\dkcrgen.exe` (ARM64 → C), then compiles with the bundled `zig cc`, with Zig's caches in `extracted\.gamebuild\zig-cache` (`ZIG_GLOBAL_CACHE_DIR`).
  - The README says 30-60 minutes and about 1 GB. Closing the window resumes the build later.
  - The output is `extracted\dkcrgame.dll` with a `.id` file. A changed generator or game makes it rebuild, reusing unchanged objects.
- **Start screen:** it still checks Link's Awakening's files, so it is skipped whenever DKCR's files are found. Setting `LARECOMP_FORCE_LAUNCHER` shows it.
- **Where things live:** everything is in the exe's folder (the portable data root on Windows):
  - `save\`, `dkcrrecomp.ini` and `cache\` (shaders);
  - `recordings\` (F8, MP4);
  - `fonts\` and `dkcrrecomp.log`.
- **Requirements:** Windows 10/11 x64, an AVX2 CPU and a Vulkan 1.3 GPU.

**Provenance**
- **The account:** `williamlavant7-dev` (display name "SettingADependency2048", id 282402010) was created 2026-05-06. It has 0 followers and this 1 public repo.
- **The repo:** created 2026-11-22 04:18 UTC, a minute before v0.1.0's tagged commit and 4 hours before v0.2.0. It is not a GitHub fork: it is a copy of peiikai/LASRecomp with its full history (2,071 commits).
  - The last upstream commit, `90bf76e2` (2026-11-19), exists in peiikai/LASRecomp, which has 2,543 stars and was created 2026-10.
  - 0 stars, 0 forks, 0 issues.
- **History:** 33 new commits (2026-11-20 to 11-22), all by "DKCR Recomp" with the account's noreply address. They are unsigned and carry `Co-Authored-By: Claude` trailers.
- **Licence:** MIT (Peiikai and "the DKCR Recomp authors"), as in LAS Recomp. Third-party components keep their own licences (FFmpeg LGPL, Unicorn GPL 2 in the separate helper, and so on), as listed in the README.
- **No CI:** commit `314f70ed` removed LAS Recomp's CI, nightly and release workflows. The repo has 0 workflows and 0 runs, so the zip is a local build that was hand-uploaded.
- **What I checked:**
  - Every shipped text and source file equals tag v0.2.0 (modulo CRLF).
  - 322 of the 389 files are byte-identical to the LAS Recomp install. The rest are explained by:
    - the renamed exe and helper;
    - the FFmpeg rebuild;
    - the zig runtime libs;
    - the 43 Microsoft-signed UCRT forwarders and `setjmp.h`;
    - DKCR's own docs, icon and tables.
- **Can't verify:** that `dkcrrecomp.exe`, `dkcrgen.exe` and the three zig runtime libs come from the tag. Their imports, URLs and strings fit the source.

**Network: everything it can contact**
1. **Release check, start screen only:** a background thread runs `C:\Windows\System32\curl.exe -fsSL --max-time 15` on `https://api.github.com/repos/williamlavant7-dev/DKCR-Recomp/releases?per_page=100` with the User-Agent `DKCRRecomp/v0.2.0`.
   - The reply goes to `cache\releases.json`, which is deleted after it is read.
   - If a newer tag exists, it shows a link that opens `github.com/.../releases/tag/<tag>` in your browser when clicked. It downloads nothing.
   - It never runs in the entry's normal use, because the start screen is skipped once DKCR's files are found. `LARECOMP_NO_UPDATE_CHECK=1`, which the entry sets, turns it off in any case.
2. **The game: nothing.** The runtime has no socket or HTTP code and imports no network DLLs, and FFmpeg is built with `--disable-network`.
   - The only processes it starts are itself, dkcrgen and zig during the build, and curl (point 1).
   - There is no telemetry or online play.
3. **The generator:** it bundles the stdlib's `_socket.pyd`, as every PyInstaller Python does, but none of its own modules uses it.
4. **Building from source only (not used):** `tools/setup_windows.ps1` installs MSYS2 and Python 3.12.

**What it installs:** nothing outside the game folder. There are no registry writes (one read of the CPU name), services, shortcuts or Defender exclusions, and it doesn't ask for admin. Uninstall = delete the game folder.

**Gameplay:** early beta, "Beta 2" and Windows only.
- Per the README, it boots to the title screen, the world map and the levels at 60 fps. Saves, the HUD, the menus and SDL3 controllers (DualSense, Xbox) work.
- F1/Esc opens the settings; F8 records MP4 with sound.
- Known: objects pop in the first time a level's shaders are prepared. The macOS, Linux, Android and iOS code from LAS is still present but untested.
- There are no issues to judge it by (0 issues, 2 downloads). The project is two days of work: the commits show it first reaching the world map on 2026-11-21.

**Couldn't verify:** that the shipped exe and helper come from the tag; that your cartridge's exefs build ID matches `991ECCF3...`; the build and the game itself.
