# Group 14 audit: totk, dread, mprimer, pokopia (Switch and Switch 2)

Audited 2026-11-06. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`, one folder per game. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts. Every project here is days or weeks old, so provenance got the most attention.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| totk | **Low–medium** (provenance) | valentderah by hand; CI only tests PRs | no (Python is PSF-signed) | setup: optional DLSS download, pinned SHA-256. Game: none (Discord pipe, off by default) | none (run a newer setup) | written |
| dread | **Low–medium** (provenance, updater) | yozander2009-stack by hand, no CI | no | update check each time the Play screen opens; GameBanana icon packs on request | **on by default**, asks first, SHA-256 against the same release's manifest | written |
| mprimer | **Low–medium** (provenance) | fhclimited by hand, no build CI | no | **none** (no socket or HTTP imports) | none in v0.0.7 (announced for v0.0.8) | written |
| pokopia | **Low–medium** (provenance) | drakolordx7 by hand, no CI | launcher/runtime no; FSR 3, Streamline, .NET signed | DLSS download on a button press, pinned SHA-256; nothing else | none | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the eight folders (each game's download and its extracted files).

**Stars.** GitHub still hides stargazer lists, so stars couldn't be sampled. Issue authors and forks were used instead. All four trackers look organic: many different reporters filing real crash and graphics bugs within hours of each release.

**The user's dumps.** In `a ROM folder` there is no TotK, Prime Remastered or Pokopia dump. Metroid Dread is there as `Metroid Dread.xci` (4.43 GB, Oct 2021) plus `Metroid Dread Update210.nsp`. That NSP's PFS0 table holds the ticket `010093801237c800…0d.tik` (title `010093801237C800`, key generation 13, i.e. firmware 14.0+), which fits 2.1.0 from April 2022. The exact version number sits inside the encrypted CNMT and wasn't read.

---

## 1. totk: valentderah/totk-pc-recomp v0.3.12

**Verdict: low–medium (provenance). Add it.** It's the best of the three TotK ports by a wide margin: 40 contributors and more than 650 commits in 8 days, every third-party piece in the zip is byte-identical to upstream, and the game runtime has no network code. What keeps it from Low is that the release and its prebuilt runtime are built by hand and unsigned.

**What it needs**
- **Base game** (title `0100F2C0115B6000`) as **XCI or NSP**, plus **one update as NSP**: **1.4.3 (v720896)** is the one to get. 1.1.0 and 1.2.1 also work; saves carry over between 1.2.1 and 1.4.3. NSZ/XCZ are unpacked by the setup itself. An XCI update is refused.
- The update is identified by the SHA-256 of its ExeFS `main`, not by its name. `tools/data/expected-v1.4.3.json` pins main `e84a90d5…2dc9e`, the five ExeFS files and the merged RomFS (17,052,625,232 bytes, SHA-256 `797e66f2…19e9b`). The base reference is a v1.0.0 card image.
- Your `prod.keys`, new enough for the update. A firmware folder is needed only for Chinese or Korean text (the system fonts).
- It's one worldwide title, so a US dump fits. **Not folders**: it reads the packages directly. It doesn't take exefs/romfs folders.
- **Handover:** `TotK-Setup.exe` → `python\pythonw.exe -m installer.gui`. In the window you pick the base, update, keys, language and an install folder that must be new or empty, then Start. A CLI exists (`python -m installer --base --update --keys --lang --dest`), but it needs two dump paths and the launcher can only hand over one `%ROM%`. So the entry runs the GUI as a one-time `setup` until `game\totk.exe` exists, and the user picks `<game folder>\game` as the install folder.
- **Where things live** (all in the install folder): `totk.exe`, `totk.ini`, `profile\` (saves, `playtime.txt`), `mods\`, `logs\totk.log` (+4 older), shader caches, `exefs\`/`romfs\`, `totk-install.json`. The release folder's `temp\` keeps about 1.3 GB of generated C for quick mod rebuilds. `%LOCALAPPDATA%\TotK Recomp\setup.json` remembers paths only, never key contents.
- **Space:** about 36 GiB free at the peak of a first install, 20 GiB after. Needs SSE4.2 (AVX2/FMA gets the `v3` build) and Vulkan 1.3 with `VK_EXT_external_memory_host`.

**Provenance**
- Owner `valentderah` (Valiantsin Dzerakh) is a 2018 account with 10 repos and 173 followers. The repo was created 2026-10-29 under MIT. It has 5,413 stars, 454 forks and 347 open issues.
- Contributors: valentderah 657 commits, then wdiasjunior 37, shenjackyuanjie 22, itaskaev2 15 and 36 more with 1–10 each. The README says most code and docs are written by Claude Code under the maintainer's direction.
- 11 releases in 8 days, all uploaded by `valentderah`. Workflows: Content guard (scans PRs for game data), Windows host and Linux host (compile and test PR branches) and an amiibo test. **None publishes the release zip.**
- v0.3.12's SHA-256 `85ad24cd…ef7be` equals GitHub's digest. `VERSION` says `0.3.12+eda417f`, the tag's commit.

**What's in the zip** (6,808 files, 641 MB unpacked)
- **llvm-mingw:** all 4,647 files are byte-identical to the official `llvm-mingw-20261020-ucrt-x86_64.zip`. That zip's SHA-256 matched the pin in `tools/make_release.py`.
- **`SDL3.dll`** is byte-identical to the official `SDL3-3.4.18-win32-x64.zip`. **`ninja.exe`** is byte-identical to ninja v1.13.2. **`libopus-0.dll`** is byte-identical to MSYS2's `opus-1.6.1-2`.
- **Python:** 36 of 37 files equal the python.org 3.14.9 embeddable zip. The one difference is `python314._pth`, which `make_release.py` rewrites as documented. All six site-packages (numpy 2.5.4, cryptography 50.0.2, cffi 2.1.1, lz4 4.4.5, fonttools 4.68.0, pycparser 3.11; 1,488 files) are byte-identical to their PyPI wheels. There are no `.pth` or sitecustomize files.
- **Scripts:** every file in `installer\`, `recomp\` and `tools\` (58 files) equals the v0.3.12 tag, apart from CRLF line endings. So do the 82 runtime headers from the repo. The rest are SDL3/opus/zstd/Vulkan headers.
- **Hand-built, not reproducible here:**
  - `TotK-Setup.exe` (launcher.c: starts pythonw, nothing else; no URLs);
  - `totk_xlate.exe` (.NET NativeAOT shader translator; no network imports);
  - `hactool.exe` (patched for UTF-8 paths; file and CRT imports only);
  - `runtime\libtotkrt*.a` (the prebuilt runtime linked into `totk.exe`);
  - `data\pgo-*.profdata` (execution profiles);
  - Tcl/Tk 9.0 (taken from the python.org installer, pinned; not compared).

**The runtime (what `totk.exe` becomes)**
- Its 225 imported APIs in `libtotkrt.a` include **no Winsock, WinHTTP, WinINet or urlmon**.
- `CreateProcessW` is used to re-exec itself, restart, and start the setup's rebuild for code mods. `ReadProcessMemory` reads only `GetCurrentProcess()`. `OpenProcess` only waits for a pid. `ShellExecuteW` opens the mods folder.
- Registry reads only: Windows `UBR` and NVIDIA's NGX path.
- Discord Rich Presence goes over the local `discord-ipc-N` pipe and is off by default.
- There is no update check and no telemetry.

**Network in the setup:** only two downloads.
- `steps.py` `Dlss` downloads `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.1/…/nvngx_dlss.dll`, checking size and SHA-256 `3975567b…63983`. It's ticked by default but does nothing without an NVIDIA RTX GPU.
- `build_game.py` fetches one VMA header, SHA-256-pinned. That path is the Linux fallback only.
- Every subprocess is a local tool (clang/lld, ninja, hactool, the translator, `taskkill` on cancel).

**Updater:** none. You update by running a newer setup on the same folder; it rechecks hashes and rebuilds `totk.exe`.

**Game data:** the zip holds none, and `tools/check_content.py` runs over it at release time. So the entry keeps the default `archive`. The install folder (`game\`) and `temp\` are derived from your dump and are kept by `preserve`.

**Couldn't verify:** that `libtotkrt*.a`, `totk_xlate.exe`, `hactool.exe` and `TotK-Setup.exe` match the source, since there is no release CI.

### The other two TotK ports (brief)
- **kuraeow/ultratears** (797★, GPL-3.0):
  - one contributor (240 commits); a 2021 account with 7 repos;
  - hand-uploaded, no build CI;
  - needs **1.4.3 as exefs/romfs folders**;
  - its launcher "finds new versions itself" (a self-updater).
- **daniel-madrid-07/weeping-of-the-empire** (292★, MIT):
  - one contributor (20 commits); a 2025 account with 2 repos;
  - the release is a 265 KB downloader `Setup.exe` plus an `update.json` feed. It downloads its tools and an optimisation profile at install time and puts shortcuts on the desktop;
  - targets **1.0.0** (1.4.3 is a beta).
- Neither has CI-built releases or a community anywhere near valentderah's, so only `totk` got an entry.

---

## 2. dread: yozander2009-stack/Metroid-Dread-Recomp v0.5.0

**Verdict: low–medium (provenance, updater). Add it, and it should replace the Eden tile `metroid-dread`** once the user has extracted folders. Note that the entry's `roms[]` only claims a folder dump, so the existing XCI keeps going to Eden until then.

**What it needs**
- **Metroid Dread 2.1.0** (title `010093801237C000`) as **decrypted, extracted folders**:
  - the ExeFS from the 2.1.0 update (`main` build ID `646761F643AFEBB379EDD5E6A5151AF2CEF93DC1`, checked by `dread_setup.py`);
  - the RomFS with 2.1.0 merged. Every file is checked against `dread/romfs_v210.manifest` (SHA-1 and sizes) before compiling.
- Setup also takes the base dump plus the update dump as a separate "Update folder", and layers them.
- **NSP/XCI are not read and no keys are used.** So the user's `Metroid Dread.xci` and `Metroid Dread Update210.nsp` are the right game and (very likely) the right version, **but not directly usable**. Extract them first, for example in Ryubing: add both, then Extract Data → ExeFS and RomFS with the 2.1.0 update applied. Dread is a single worldwide title, so the US cart fits.
- **Handover:** the exe's first-run screen asks for the folder (and optionally the update folder). It runs `recompiler\python\python.exe recompiler\dread_setup.py --out … --base … [--update …]`, which compiles with the bundled GCC and links `Metroid Dread_code.dll` beside the exe. There's no CLI argument for the dump.
- **Where things live:**
  - `Metroid Dread.ini` (settings);
  - `Metroid Dread_data\` (exefs, romfs, `save\`, `mods\`, `cheats\`);
  - `Metroid Dread.log` / `.previous.log`, `setup.log`;
  - `shader_cache\`, `update_backup\`;
  - `%APPDATA%\MetroidDreadRecomp\save-backups`.

**Provenance**
- Owner `yozander2009-stack` is an account created **2026-01-04** with 1 public repo and 14 followers. The repo was created 2026-09-15 under Apache-2.0 (the EXE as a whole is GPL-3.0 because of ScarletNX).
- 76 commits, all by the owner; the README credits Claude as "AI pair programmer". It has 359 stars and 18 forks. Issues come from many users, and one Linux contribution (DaniSald, #22) was merged.
- **No workflows: every zip was uploaded by hand.** v0.5.0's SHA-256 `d01a030e…116b6` equals GitHub's digest. The tag `v0.5.0` is commit `a48624c`.

**Binaries**
- **`recompiler\gcc\` (3,106 files) is byte-identical to winlibs' `gcc-14.2.0-llvm-18.1.8-mingw-w64ucrt-12.0.0-r1`** (Brecht Sanders), as the README says, with `mingw64\` renamed to `Library\`.
- **`recompiler\python\` is not python.org's embeddable package**, despite the README. 572 of its 589 files are byte-identical to **conda-forge's `python-3.12.14-hb12b558_1`** (`python312.dll`'s PDB path is `D:\bld\python-split_…`). The other 17 are the MSVC runtime (validly Microsoft-signed) and five conda dependency DLLs (libffi, bzip2, expat, xz, zlib), which are unsigned and weren't compared.
- `SDL2.dll` (2.30.0) is **not** identical to the official SDL2-2.30.0 build, so it's unverified. It has only system imports. `zlib1.dll` equals the one in winlibs.
- **`Metroid Dread.exe`** (11 MB, MinGW) is unsigned. Imports:
  - **WinHTTP** (the updater) and **urlmon `URLDownloadToFileW`** (icon packs);
  - `CreateProcessA/W` (setup, `tar.exe`, self-restart, an optional Lossless Scaling launch);
  - ShellExecute (Explorer, Notepad, `steam.exe -shutdown/-silent` for Add to Steam);
  - registry reads only.
  - It also imports `SetSystemTime`, but the source never calls it. It comes from winpthreads' `clock_settime`, statically linked alongside `clock_gettime`.
- **Strings:** github.com (this repo's releases and issue form), gamebanana.com/dl/679191, 680684 and 681751 (icon packs), jumpmanclubbrasil.com.br (link to the fan translation), library URLs. No IPs, webhooks or paste sites.

**Updater (`runtime/dread_ui/fe_update.cpp`)**
- It's on by default: `check_updates=1` checks each time the Play screen opens.
- It fetches `github.com/…/releases/latest/download/update.txt` over HTTPS only.
- It shows **UPDATE** and does nothing until you press it. Then it downloads `update-<ver>.zip`, checks the zip and every file against the SHA-256s in that `update.txt`, keeps the old files in `update_backup\` for Undo, and replaces the exe.
- Paths with `..`, absolute paths or drive letters are refused.
- The manifest comes from the same hand-uploaded release, so this proves integrity, not authorship (like Unicorn Overlord's). The entry's notes say to untick it so the launcher handles updates.

**Other network:**
- Icon packs are downloaded from GameBanana only when you press GET. There's no hash check, and they're unpacked with `tar.exe` into a mods folder. They're image mods, not code.
- Nothing else touches the network: no telemetry.

**Scripts:** the release ships none. `build.bat` and `linux/*.sh` stay in the repo. The Python in `recompiler\` is listed with SHA-256s in `update.txt`; `dread_setup.py` only reads your folders, runs GCC and writes beside the exe.

**Game data:** none in the zip. `dread_v210_patches.json` holds the author's replacement lines, anchored by hashes of the generated C. The manifest holds names, sizes and SHA-1s only. So the entry keeps the default `archive`.

**Couldn't verify:** `Metroid Dread.exe` against its source (no CI); SDL2 and the five conda DLLs; the exact version inside the user's update NSP.

---

## 3. mprimer: gminustwo/primerecomp v0.0.7

**Verdict: low–medium (provenance). Add it.** It's a fork of LAS Recomp (already in the library) with the same packaging, and the exe has no network code at all. The concern is who publishes it.

**What it needs**
- **Metroid Prime Remastered v1.0.0, no updates** (title `010012101468C000`, one worldwide release).
- Either the **NSP or XCI** as dumped, with your `prod.keys`, or a **decrypted folder with `exefs\` + `romfs\`**. NSZ/XCZ must be decompressed first.
- Keys are looked for next to the package, in `%USERPROFILE%\.switch\prod.keys`, or in Ryujinx's or yuzu's folder.
- The user has no dump of it.
- **Handover:** the start screen's picker → Set up. It recompiles with the bundled Zig into `extracted\primegame.dll`. A package is played in place; a folder is copied into `extracted\` (about 7 GB). `--play` and `--preload-shaders` skip the start screen once set up. There's no CLI for the dump.
- **Where things live** (all beside the exe on Windows):
  - `primerecomp.ini`, `save\`, `mods\`, `cache\`;
  - `primerecomp.log` (+ `.previous.log`), `build\` (F9 captures);
  - `%LOCALAPPDATA%\PrimeRecomp\copies.txt` (where the folder is, so a new version finds it).

**Provenance**
- The repo's owner, `gminustwo`, is an **organization created 2026-10-24 23:20**. The releases are uploaded by **`fhclimited`, a user account created four minutes earlier** with no public repos and 1 follower. The repo was created 2026-10-25.
- The project is pseudonymous: bugs go to a Discord, and there is a Buy Me a Coffee link.
- It's a fork of LAS Recomp from `b846e72`, with full history. Contributors: fhclimited 203, peiikai 80 (the LAS commits), dvilelaf 2, Tensorlong 1. The licence is MIT. It has 230 stars.
- The only workflow is a log-triage bot. **Every zip was uploaded by hand.** v0.0.7's SHA-256 `185638ca…08912` equals GitHub's digest.

**Binaries**
- **`zig\zig.exe` is byte-identical** to ziglang.org's `zig-x86_64-windows-0.17.0.zip` (whose SHA-256 matched ziglang.org's index), as are all 33 files that come from that zip. The remaining 25 are the import libraries `zig_slim.sh` writes.
- **`SDL3.dll`, `libiconv-2.dll` and `libshaderc_shared.dll` are byte-identical** to the copies in the installed MHGU Recomp, which group 8 matched to MSYS2's packages. SDL3, libiconv, shaderc, `libstdc++` and `libgcc_s_seh` are also identical to the installed LAS Recomp's.
- **`primegen\`** (PyInstaller code generator):
  - `python312.dll` is the PSF-signed 3.12.10;
  - `capstone.dll`, `unicorn.dll` and both lz4 `.pyd` files are byte-identical to the PyPI wheels (capstone 5.0.9, unicorn 2.1.4, lz4 4.4.5);
  - the MS runtime files are signed.
- **`primerecomp.exe`** (unsigned) imports SDL3, Vulkan, shaderc, FFmpeg and the GCC runtime. From the OS it imports only KERNEL32 (job objects and `CreateProcessW` for the build, `CreateHardLinkA` for linking game files), SHELL32 (`ShellExecuteW`, `SHFileOperationW`), the USER32 clipboard and WINMM.
  - **No Winsock, WinHTTP, WinINet or urlmon.** `SDL_OpenURL` opens links in the browser.
  - Strings hold only library/SMAA references and the MSYS2 packages URL.
- **FFmpeg** (`avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10`) is the author's own LGPL build, so it's not comparable. None of them has network imports. The same goes for `libwinpthread-1.dll` (MSYS2's rolling package, unpinned), which differs from LAS's copy.
- `gamelib-src\` (6 files) equals the tag's source.

**Updater:** none in v0.0.7. The README announces one for v0.0.8 that "only asks GitHub for the latest release" and can be turned off in Settings > Prelaunch. Re-audit it when it lands.

**Game data:** none in the zip (it ships hashes and render states for the shader list only). So the entry keeps the default `archive`; `extracted\` is preserved.

**Couldn't verify:** `primerecomp.exe` and primegen's PYZ against the source (no CI); FFmpeg, libwinpthread, `libstdc++` and `libgcc` against MSYS2.

---

## 4. pokopia: drakolordx7/switch2-recomp v0.2.0

**Which repo is real:** they are **one repo**. `drakolordx7/pokopia-recomp` redirects to `drakolordx7/switch2-recomp`: the API returns the same repo id, the same stars (474) and the same forks (46). The README and download link still say pokopia-recomp, and commit `12fce85` is literally "Rename to Pokopia Recomp". It is a **Switch 2** port (`game.toml`: `platform = "switch2"`, title `0400A3A01EE4C000`).

**Verdict: low–medium (provenance). Add it** (`console: "Switch 2"`). The user has no dump.

**What it needs**
- Pokémon Pokopia with **update 2.0.1a** (`2.0.1 (update 655360)`). The launcher checks the SHA-256 of all five ExeFS files (main `8a8ce87b…a336f`).
- The dump goes in as a folder with `base\` and `updates\<version>\`, each with `exefs\` + `romfs\`, the layout Switch 2 dumps use.
- Since 0.2.0 it also takes **NSP/XCI plus key files**: `tools\extract\nx_extract.exe` decrypts them locally with Windows CNG. The release notes say this "hasn't been tried on a real dump yet".
- **Handover:** `PokopiaLauncher.exe` (Tauri) → pick the dump → Set up. It compiles `pkp.exe` with the bundled Zig in about 7 minutes, then builds the shader cache, which takes 1–2 hours and can be paused. `Play.bat` starts `pkp.exe --log pkp.log` with saves in `.\save`.
- The ROM matcher won't recognise the `base\`/`updates\` layout as one dump (it looks for `exefs` + `romfs` directly inside a folder), so the `roms[]` spec mostly documents the requirement.
- **Where things live:** `pkp.ini`, `pkp_launcher.ini`, `pkp.log`, `save\`, `build\`, `shader_cache\`; launcher settings in `%APPDATA%\org.pkp-recomp.launcher\launcher.json`.

**Provenance**
- Owner `drakolordx7` is a 2022 account with 13 repos, including KillzoneRecomp (190★), nxrecomp (the shared recompiler) and a MetroidPrimeRemasteredRecomp.
- The repo was created 2026-11-02 under GPL-3.0. It has **9 commits by one author**; the whole runtime, recompiler, tools and launcher landed in the first commit.
- 37 open issues from many users, plus a couple of drive-by PRs.
- **No workflows: every zip was uploaded by hand.** `game.toml` says the package is assembled by `.weaver/release_b.sh` on the author's machine. v0.2.0's SHA-256 `fd2630b4…6572a` equals GitHub's digest; the tag is `5339bf8`.

**Binaries**
- **`tools\build\zig\zig.exe` is byte-identical to ziglang.org's 0.17.0.**
- **Python:** 33 of 34 files equal the python.org 3.13.15 embeddable zip (all but `python313._pth`). capstone 5.0.9, lz4 4.4.5 and zstandard 0.25.0 are byte-identical to their PyPI wheels.
- **Signed by their vendors:** AMD FSR 3 (`amd_fidelityfx_*_vk.dll`), NVIDIA Streamline (`sl.*.dll`) and the .NET 10 runtime in `tools\spirv_harness\`.
- **Unsigned, hand-built:**
  - `PokopiaLauncher.exe`;
  - `pkp_rt.dll` (the prebuilt runtime `pkp.exe` links against);
  - `nx_extract.exe`;
  - `oozx.dll` (an Oodle decompressor);
  - the astcdec DLLs;
  - `spirv_harness.exe` with the author's builds of Ryujinx.Graphics.Shader, Spv.Generator, Gommon and MsgPack.
- **Imports:**
  - **Neither the launcher nor `pkp_rt.dll` nor `nx_extract.exe` imports Winsock, WinHTTP, WinINet or urlmon.**
  - The launcher's WebView CSP allows only `ipc:`.
  - `pkp_rt.dll` uses `CreateProcessW` and job objects, registry reads only, and BCrypt only for random numbers.
- **Strings:** library and documentation URLs only; no IPs, webhooks or paste sites.

**Scripts:**
- `Play.bat` (read in full) only sets `NXRT_FS_SAVE_DIR` and starts `pkp.exe`.
- All 45 shipped `.py`/`.toml`/C sources outside the Python runtime equal the tag (CRLF aside).
- The only network code is `tools\build\fetch_dlss.py`. It runs when you press the DLSS button and downloads `nvngx_dlss.dll` from `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.16`, checking size and SHA-256 `d00b5b0a…6123e`.

**Updater:** none. **Telemetry:** none.

**Game data:** none in the zip. `pkp.exe` and the shader cache are built on your PC, so the entry keeps the default `archive`.

**Couldn't verify:** `pkp_rt.dll`, the launcher, `nx_extract.exe`, `oozx.dll` and the Ryujinx-derived shader DLLs against the source (no CI); whether its NSP/XCI path works at all.

---

## Overall

- **Add all four.** Each is low–medium for the same reason: hand-uploaded, unsigned builds with no release CI, from authors who rely heavily on AI. In each case every bundled third-party toolchain that could be checked is byte-identical to upstream, the shipped scripts equal the tags, and no binary has unexplained network code.
- **totk** is the strongest: a large real community, upstream-identical llvm-mingw/Python/SDL3, and no network in the game.
- **dread** replaces the Eden `metroid-dread` tile, but only after the user extracts the XCI + 2.1.0 update to folders. Turn its update check off.
- **mprimer:** re-check when v0.0.8 adds its updater.
- **pokopia** is Switch 2 and very early.
