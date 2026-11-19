# Group 18 audit: Switch and Switch 2 recomps added 2026-11-10

Audited 2026-11-10 in parallel parts, one per batch of projects. Static analysis only: nothing downloaded was run or
loaded. Each part below keeps its own summary table and per-project sections.

### Group 18a: mkw-s2, fefw-s2 (vs EmblemWeave), nx2navi-s2 (vs Hookshot)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads are in `<scratchpad>\audit-<slug>\` (and `audit-emblemweave\`). They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts. Every downloaded asset's SHA-256 equals GitHub's digest.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| mkw-s2 | **Low** (security); very early as a game | GitHub Actions from the tag (zip = artifact, byte-identical) | no | GitHub release check at start (switch, env var); NVIDIA CUDA redist download during setup (pinned) | yes: asks, checks GitHub's SHA-256 digest | written |
| fefw-s2 | **Low–medium** (hand-built, no CI) | Goldoire by hand | no (Python PSF-signed, .NET Microsoft-signed) | GitHub release check at each launcher start (switch on the About page) | yes: on click, checks GitHub's SHA-256 digest | written; **EmblemWeave: don't add** |
| nx2navi-s2 | **Low–medium** (hand-uploaded; updates install silently by default) | tangerineturtle1 by hand (Windows); Actions for Linux | no (Python PSF-signed; DLSS/Streamline NVIDIA-signed, FSR AMD-signed) | GitHub release check at start and hourly; MSYS2 + PyPI downloads at setup (pinned); Discord local IPC | yes: **downloads and installs by itself** by default (manifest SHA-256s) | written, as `alternativeTo: ootr-s2` |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the four folders (downloads and extracted files).

**The user's dumps.** `a ROM folder` holds one file: `The Legend of Zelda Ocarina of Time [0400486024DEC000][v131072].nup` (25.6 GB, name read only). It is the exact title and update both Hookshot and NX2navi want. There is no Mario Kart World or Fortune's Weave dump.

---

### 1. mkw-s2: adriadam10/mkw-recomp v0.1.7

**Verdict: low (security). Add it, knowing it is an early preview.** The release zip is byte-identical to its GitHub Actions artifact, every tool the build downloads is SHA-256-pinned, and the game exe has no network imports. As a game it is early: the README says it boots, plays the intro and races, at about 30 fps on a Radeon 660M at 720p and lower on a GTX 1050 Ti. Mode, character and vehicle select still need work, some AMD drivers hang, and there is no online play.

**Releases.** 8 releases from v0.1.0 (2026-11-09 18:20) to **v0.1.7 (2026-11-10 20:37)**, none prerelease. v0.1.0 to v0.1.4 were uploaded by `adriadam10`; **v0.1.5 onwards by `github-actions[bot]`**. Each has `mkw-recomp-<v>-windows-x64.zip` (173 MB) and an AppImage. v0.1.7 zip SHA-256 `633055e4…3cd8d9`.

**What it needs**
- **Mario Kart World 1.0.0** (program `0400C3F00006E000`, from `main.npdm`). `tools/prepare/prepare.py` checks `exefs/main`'s build ID `9e244438c3d8ef1c` and that the RomFS has at least 95 % of 205,660 files. Later versions (1.8.0…) are refused; the roadmap lists them as future work. A console that took updates still has the 1.0.0 base inside its dump, but it has to be extracted as the base, not the update.
- **Input: decrypted `exefs\` + `romfs\` folders only** (found in the chosen folder or up to two levels below it). **No `.nup`, no NSP/XCI, no keys.** One worldwide title, so a US dump fits.
- **Handover:** `mkw.exe` is both the start screen and the game. Game files → point at the dump → **Prepare**. It copies exefs (40 MB) and romfs (23 GB; or "link" mode writes the path into `mkw.ini`), lifts `main` to C, compiles `mkwgame.dll` with the bundled Zig, builds the SM86 spec from NVIDIA's `nvdisasm`/`ptxas`, translates the shaders into `spirv\`, warms the pipeline cache for a minute and deletes `setup-work\`. About 30 GB free.
- **Where things live** (all beside `mkw.exe`): `profile\save\<uid>` (+ `save-tx`, `save-backup`), `mkw.ini` (all settings; env `MKW_*` wins over it), `logs\mkw.log` (+ `.1`–`.4`), `exefs\`, `romfs\`, `mkwgame.dll`, `mkwgame.id`, `spirv\`, `sm86\`, `cache\`, `pipeline-cache.bin`, `setup-state.json`. RomFS mods: a `romfs_mods` path setting, no default folder.
- **Requirements:** x86-64 with AVX2, Vulkan 1.3 (`VK_EXT_mesh_shader` recommended; otherwise mesh/task run as compute), 16 GB RAM.

**Provenance**
- Owner `adriadam10` (Adrià, "Sysadmin & computer engineer"), account from 2019-11, 25 repos, 0 followers. Repo created 2026-11-09, MIT. 293 stars, 12 forks, 47 open issues; the last 63 issues/PRs come from 53 different authors. The public history is 55 commits (a fresh start on 2026-11-09; the README speaks of 489 earlier private commits from 2026-10-30). **53 of 55 commits carry Claude co-author trailers**, and the README says Claude did "most of the typing". The lifter and runtime come from totk-pc-recomp (MIT), as for DKB.
- **CI:** `.github/workflows/release.yml` on a `v*` tag builds the AppImage and the Windows zip in an Arch container (llvm-mingw cross-compile) and drafts the release; the author publishes the draft after testing. v0.1.7 is run 42888635239 on `acfd275`, the tagged commit. **I downloaded its `windows` artifact: the zip inside is byte-identical to the release asset.**
- Every download is pinned by SHA-256: `tools/build/windeps.py` (llvm-mingw, SDL3 3.4.18 mingw devel, MSYS2 opus/libvpx/zstd), `tools/build/dist.py` (python-build-standalone 3.14.10 20261026, Zig 0.17.1 from ziglang.org, numpy 2.5.4 and lz4 4.4.5 wheels from PyPI, conda-forge shaderc/glslang/spirv-tools/vc14_runtime). A mismatch stops the build.

**Binaries** (all unsigned)
- `mkw.exe` (28 MB, CI-built): no Winsock/WinHTTP/WinINet. Notable imports: `CreateProcessW` (runs the setup Python), `ShellExecuteW`, `OpenProcess`, `LoadLibraryExW` (Vulkan/SDL), BCrypt.
- `SDL3.dll`, `libopus-0.dll`, and `setup\` (python, zig, glslc, lib, src) come from the pinned packages above. I did not re-download Zig 0.17.1 or the conda packages to compare; the CI artifact match plus the pins cover them.

**Network**
1. **Release check (start screen, at each start).** `tools/prepare/update.py check`: one GET to `api.github.com/repos/adriadam10/mkw-recomp/releases/latest` (5 s timeout). On by default. **Settings → Menu → Check for updates**, `update_check = 0` in `mkw.ini`, or env `MKW_UPDATE_CHECK=0` turns it off.
2. **Update (on click).** Downloads the zip, checks size and **GitHub's own `sha256:` digest** for the asset (refuses if there is none), refuses paths outside the folder, renames the running files to `*.old` and re-runs Prepare. Integrity, not authorship, but the asset is CI-uploaded.
3. **NVIDIA tools (setup, once).** `sm86/spec/spec.py` downloads `cuda_nvdisasm-windows-x86_64-12.8.90` and `cuda_nvcc-windows-x86_64-12.8.93` (126 MB) from `developer.download.nvidia.com/compute/cuda/redist`, SHA-256-pinned. **It then compiles `intercept_win.c` with Zig and injects it into a suspended `nvdisasm.exe`** to capture NVIDIA's instruction-encoding text from memory. That is a DLL injection into NVIDIA's own tool on your PC; harmless in intent, but a behaviour some antivirus products flag.
4. **Game:** none. No telemetry, no Discord, no crash upload.

**Game data:** none in the zip. Prepare copies the RomFS and builds the game code into the folder of `mkw.exe`, so the entry needs **`archive: false`**.

**Couldn't verify:** gameplay; whether our launcher's file swap triggers the start screen's automatic re-Prepare (it runs automatically only after its own updater writes `update-done`; otherwise `rt_game_present()` sends you back to Game files when the runtime changed).

**Alternative: STS78721/MKW-THWOMP.** Created 2026-11-09, GPL-3.0, 114 stars, 3 commits, **no releases**. Its description says the intro renders with graphical issues and it is "not playable yet". Nothing to add.

---

### 2. fefw-s2: Goldoire/fefw-recomp v0.1.6

**Verdict: low–medium. Add it.** There is no CI at all (`.github` holds only issue templates), so the zip is built and uploaded by hand. Against that: every shipped script equals the v0.1.6 tag, the bundled Zig is byte-identical to ziglang.org's, the Python is PSF-signed 3.13.17 with wheels byte-identical to PyPI, and the game DLL and launcher have no network code of their own. It is the same nxrecomp/Recompia architecture audited in group 17.

**Releases.** v0.1.1 (2026-11-07) to **v0.1.6 (2026-11-10 08:05)**, all by Goldoire, no prereleases. One asset each: `fefw-recomp-<v>-win64.zip` (164 MB). v0.1.6 SHA-256 `09885962…7e964` (7,704 downloads). The README mentions a Linux `.tar.gz`, but none is published.

**What it needs**
- **Fire Emblem: Fortune's Weave, program `04007EF01F8AE000`, update 131072.** `dump_hashes.json` pins the SHA-256 of all seven ExeFS files (main `616e7d90…98e79a`, build ID `db93b012…`). Other versions: "These game files are a different version".
- **Input:** a folder with `exefs\` + `romfs\`, a dump folder with `base\` + `updates\<version>\`, or one **`.nup`** (unpacked into `nup_dump\`). No keys, no NSP/XCI. DLC from `dlc\<title id>\romfs` in the dump folder. One worldwide title, so a US dump fits.
- **Handover:** `fefw-launcher.exe` (Tauri) → Setup → pick the folder or `.nup` → **Set up**. It checks hashes, unpacks the ZBIC `main`, lifts and compiles `fefw.exe` with the bundled Zig, extracts and translates the shaders (bundled .NET 10 harness). It can pause and resume. Then Play.
- **Where things live** (beside the launcher): `save\`, `mods\<name>\romfs\…` (Hookshot's layout; RomFS only), `fefw.ini`, `controls.ini`, `fefw.log`, `fefw_crash/freeze/fatal.txt`, `fefw.exe`, `build\`, `shader_cache\`, `nup_dump\`, optional `upscalers\streamline` and `upscalers\fsr` (DLSS/FSR files you add yourself). Launcher settings: `%APPDATA%\io.github.goldoire.fefw-launcher\launcher.json`.
- **Requirements:** Windows 10/11, FMA3 + AVX CPU (Haswell / Piledriver or newer), Vulkan 1.3, 16 GB RAM, about 30 GB free.

**Provenance**
- Owner `Goldoire`: account from 2021-05, 2 public repos, 15 followers. Repo created 2026-11-07, GPL-3.0. 481 stars, 32 forks, 16 merged PRs. Contributors Goldoire (43), aidankinzett (10, Linux/Proton), Stellarznith (8, Chinese), Abubakar-ux, `claude` (5) and Kompas9 (ultrawide patch author). 20 of 74 commits carry Claude trailers. The last 96 issues/PRs come from 71 authors. It credits drakolordx7's nxrecomp and pokopia-recomp/Recompia (GPL-3.0) as its base.
- **Packaging:** `game-build/scripts/make-release.ps1` runs locally: it builds the launcher (`npm run tauri build`) and `fefw_rt.dll`, runs `dotnet publish` for the shader harness, downloads Zig 0.17.0 (SHA-256-checked against ziglang.org), Python's embeddable zip and `pip download` wheels (capstone 5.0.9, lz4, zbic, zstandard).
- **Checks I ran:**
  - `tools\build\zig\`: 19,504 files, **all byte-identical** to ziglang.org's `zig-x86_64-windows-0.17.0` (the official zip has one more file).
  - `tools\python\`: Python 3.13.17 embeddable, every core `.exe/.dll/.pyd` **PSF-signed**. `zbic 1.0.1.post1` and `zstandard 0.25.0` binaries are **byte-identical to the PyPI cp313 win_amd64 wheels**. capstone/lz4 files equal Recompia's (which matched PyPI); only RECORD files differ.
  - **Shipped sources:** all 46 files (`fefw_build.py`, `dump_hashes.json`, `nso_unpack.py`, `recomp\nxrecomp\…`, `config.py`, `main.sites`, SDK headers, `extract_corpus.py`) **equal the v0.1.6 tag**.
  - `tools\spirv_harness\`: .NET runtime Microsoft-signed; 8 unsigned (spirv_harness, Ryujinx.Graphics.Shader/Common, Spv.Generator, AmpereDecoder, Gommon, MsgPack). Gommon, MsgPack, Humanizer and RecyclableMemoryStream are byte-identical to Recompia's CI-built copies.
- **Unverifiable:** `fefw-launcher.exe` (4 MB) and `fefw_rt.dll` (11 MB), hand-built, unsigned.

**Binaries**
- `fefw_rt.dll`: no network imports. Imports of note: `CreateProcessW`, `ShellExecuteW`, `OpenProcess`, `SetWindowsHookExW` (SDL's keyboard grab), Media Foundation (movies), dbghelp (crash reports).
- `fefw-launcher.exe`: no network DLLs; it runs Windows' own `System32\curl.exe` and `tar.exe` for updates.

**Network**
1. **Release check (launcher, each start).** `curl.exe` GET `api.github.com/repos/Goldoire/fefw-recomp/releases/latest`, quietly. On by default; untick "check on start" on the **About** page (`skip_update_check` in `launcher.json`).
2. **Update (on click).** Downloads the zip with curl, checks **GitHub's `sha256:` digest** (refuses without one), unpacks with `tar.exe`, moves old files to `update\old` with rollback. It never touches `fefw.exe`, `fefw.ini`, `save\`, `shader_cache\`, `build\`. The digest proves integrity, not authorship, and the asset is hand-uploaded.
3. **Setup:** none in the package (the `uv pip install` and texture-source fetch paths are only used in a source checkout).
4. **Game:** none (`nnsocket` calls answer ENETDOWN). "Add to Steam" is Linux only.

**Game data:** none in the zip. `fefw.exe`, `build\`, `nup_dump\` and the shader cache are made from your dump inside the launcher's folder, so **`archive: false`**.

#### fefw-recomp vs EmblemWeave: keep fefw-recomp

| | Goldoire/fefw-recomp | XiONDiGiTaL/EmblemWeave |
|---|---|---|
| What it is | the port itself | a Rust launcher (save editor, GameBanana mods, cheats) around **fefw-recomp as a git submodule**, pinned at `501f7c0` (2026-11-09, older than v0.1.6) |
| Community | 481★, 32 forks, 71 issue authors | **0★, 0 forks, 0 issues**, 46 commits by one account (2019, 0 followers) |
| Releases | 6, ~22k downloads | v0.1.1 and v0.1.2 (2026-11-10), 2 and 3 downloads; 12.6 MB zip, one unsigned `EmblemWeave.exe` plus the engine's sources |
| Extra surface | GitHub check | GameBanana API browsing and downloads; **cheats write into the game process with `WriteProcessMemory`** "the way Cheat Engine does" |

EmblemWeave adds nothing the port lacks except a save editor and a mod browser, lags the port it wraps, has no users yet, and carries a process-memory writer. **Don't add it.**

---

### 3. nx2navi-s2: tangerineturtle1/NX2navi v0.7.1

**Verdict: low–medium. Add it as an alternative to `ootr-s2`, not a replacement.** The setup's payload is exactly the release's app and runtime zips, the shipped sources equal the v0.7.1 tag, Python and Pillow match upstream, every download it makes is SHA-256-pinned, NVIDIA/AMD DLLs are vendor-signed, and the game has no network code. Against it: the Windows files are hand-built and unsigned, the game links a **prebuilt runtime library** that can't be checked against source, and the launcher **downloads and installs updates by itself by default**, checking every hour.

**Releases.** v0.4.0 (2026-11-08) to **v0.7.1 (2026-11-10 16:25)**, no prereleases. Assets: `NX2navi-Setup-0.7.1.exe` (87 MB, SHA-256 `99e43ed5…6fcc6c1`), `NX2navi-app-0.7.1.zip` (47 MB), `NX2navi-runtime-py3.14.9-7a37dbc9.zip` (40 MB), `NX2navi-update.json` (the update manifest: size + SHA-256 of each file). All uploaded by `tangerineturtle1`; only the Linux AppImage and its `SHA256SUMS-linux.txt` come from `github-actions[bot]`.

**What it needs**
- **Ocarina of Time (Switch 2), program `0400486024DEC000`, game 1.1.1 (v131072), main build `e0f3ccfa…`** (`tools/make_game.py`). **This is the same build Hookshot requires.**
- **Input:** one **`.nup`** (the launcher's picker and auto-search look only for `.nup`) or a folder with `exefs\` + `romfs\` (`make_game.py --exefs/--romfs`; the launcher accepts a folder it is given). No keys.
- **Handover:** `NX2navi-Setup-<v>.exe` unpacks into `%LOCALAPPDATA%\Programs\NX2navi` (no admin), writes an HKCU "Apps" uninstall entry and Start menu/Desktop shortcuts (`--no-shortcuts` skips them), and starts `NX2navi.exe`. The launcher looks for a `.nup` in the setup's folder, Downloads, Desktop, Documents and drive roots (not `a ROM folder`, so you pick it), proposes `<launcher>\game` as the game folder, then **Begin Installation**: downloads the toolchain, checks the dump, packs the RomFS (26 GB), lifts and compiles `ocarina.exe`, prepares shaders, checks the RomFS. 10–25 minutes. Then Play.
- **Where things live** (game folder, default `%LOCALAPPDATA%\Programs\NX2navi\game`): `ocarina.exe`, `nx2navi.ini`, `profile\save\<account>\` (`account.sav`, `option.sav`, `slot_00`–`05`), `logs\nx2navi.log`, `mods\<name>\` (romfs, exefs `.ips/.pchtxt`, cheats, or Atmosphere layout), `saves\` (imports and backups), `build-cache\`. Launcher: `%LOCALAPPDATA%\Programs\NX2navi\data\launcher.json`, `data\logs\launcher.log`; `toolchain\` (MSYS2, ~275 MB; `C:\NX2navi\toolchain` if the path has non-ANSI characters).
- **Requirements:** Windows 10+, SSE4.2 CPU (AVX2/FMA builds faster code), 16 GB RAM, ~30 GB for the game + 1.5 GB for the launcher, Vulkan 1.3 with `VK_EXT_external_memory_host` **and** `VK_EXT_mesh_shader`.

**Provenance**
- Owner `tangerineturtle1`: account from 2024-08, 4 repos, 278 followers. Repo created 2026-11-07. 2,821 stars, 185 forks, 377 open issues; the last 100 issues/PRs come from 65 authors (looks organic). 444 commits: 345 by `chrg6 <chrg6@proton.me>`, plus 3 by `tangerineturtle1 <chrg6@proton.me>` (**chrg6 is the owner's own git identity**), 28 by epicmeme546 and a dozen other contributors. Heavily AI-assisted: in the last 200 commits, ~180 Claude co-author trailers.
- **License oddity.** GitHub shows **MIT**. But:
  - `LICENSE` is byte-identical to totk-pc-recomp's MIT file ("Copyright (c) 2026 Valiantsin Dzerakh", valentderah). The first commit, "Import the base tree (MIT, see LICENSE)", is authored as valentderah but committed by tangerineturtle1, and its tree already contains NX2navi-named files: it is TotK Recomp's code, adapted, imported under the original author's name.
  - `LICENSE-ADDITIONS` (added one second later): "Copyright (c) 2026 chrg6. All rights reserved." **No licence is granted for anything changed or added after that import**: no copying, modifying, distributing or publishing without written permission.
  - So NX2navi is **source-available, not open source**, and the MIT badge is misleading. It doesn't affect safety or personal use, and the launcher only downloads it. But nobody may legally fork or continue it if the owner stops, and pull requests are contributed into an all-rights-reserved codebase. Hookshot is GPL-3.0.
- **Packaging:** `tools/make_launcher.py`, run by the owner. No Windows CI (`content-guard.yml` only scans for game data; `linux-appimage.yml` builds Linux).

**What's in it**
- **Setup exe:** a 205 KB C stub (`launcher/native/setup.c`; imports `CreateProcessW`, `RegCreateKeyExW`/`RegSetValueExW` for the uninstall key, shell32 for shortcuts) followed by a zip and an `NX2NSET1` trailer. **I extracted the zip: its `app\0.7.1\` is file-for-file identical to `NX2navi-app-0.7.1.zip` (628 files) and its `python\` to the runtime zip (1,649 files).** `NX2navi.exe` (the stub that starts the Python launcher) imports only `CreateProcessW` of note.
- **Sources:** all 310 files under `launcher\`, `runtime\`, `recomp\`, `tools\` plus the licences **equal the v0.7.1 tag** (`005d30a`). 16 extra `runtime\*_spv.h` are compiled shaders the repo ignores by design.
- **Python runtime:** python.org 3.14.9 embeddable + Tcl/Tk; 66 native files byte-identical to TotK/DKB's audited Python, core PSF-signed. **Pillow 12.3.0 is byte-identical to PyPI's wheel** (114 files); zstandard 0.25.0 equals Hookshot's (PyPI-verified). `libtommath.dll` (unsigned, Tcl's) not matched. The `._pth` adds `..\pydeps` (where zbic is downloaded). No `.pth`/sitecustomize hooks.
- **Vendor DLLs:** `nvngx_dlss.dll`, `nvngx_dlssg.dll` and the Streamline `sl.*.dll` are **validly NVIDIA-signed**; `amd_fidelityfx_vk.dll` **AMD-signed**.
- **Hand-built, unverifiable:** `bin\nx2navi_xlate.exe` (shader translator; no network imports), `bin\dlssg\nx2navi_dlssg.dll` (imports only kernel32), and **`lib\libnx2navirt.a`** (6 MB). `make_game.py` links the game's runtime from that prebuilt archive when its hash matches `runtime\`, so the runtime code in your `ocarina.exe` is the owner's compiled objects, not compiled from the shipped source. The game's link line has no ws2_32/winhttp, and the runtime's network calls are offline stubs (`net_offline.c`).

**Network**
1. **Update feed (launcher):** `api.github.com/repos/tangerineturtle1/NX2navi/releases` **when the launcher opens and every hour while it runs, also hidden during play** (`auto_check`). It downloads a newer release in the background and, with **`auto_install: true` (the default), installs it by itself** when the game isn't running, then rebuilds the game. Each file is checked against `NX2navi-update.json`'s size and SHA-256, which comes from the same hand-uploader. Turn off **Install Updates Automatically** (or Look for Updates) in the launcher's Settings to be asked.
2. **Setup downloads (once, then on toolchain changes):** 31 MSYS2 UCRT64 packages from `repo.msys2.org/mingw/ucrt64` (about 175 MB, plus up to 9 CLANG64 ones), each pinned by SHA-256 in `toolchain.lock.json`; the `zbic 1.0.1.post1` wheel from PyPI, checked against PyPI's SHA-256. HTTPS only, redirects to http refused.
3. **Discord Rich Presence:** local `\\.\pipe\discord-ipc-N` only, **on by default**, toggle in the game menu or launcher Settings.
4. **Add to Steam** writes `shortcuts.vdf` and grid art on request. No telemetry or crash upload.

**Game data:** none in the release. The game folder holds the built `ocarina.exe` and the packed RomFS, but it lives under `%LOCALAPPDATA%\Programs\NX2navi`, outside the launcher's install folder, which only holds the 87 MB setup exe. So `archive` can stay at the default.

#### Is there a real reason to offer NX2navi beside Hookshot?

**Yes, a modest one.** It is a different code base (TotK Recomp lineage) for the same dump, with a few things Hookshot does not do. It is not a must-have: Hookshot remains the main entry.

| | Hookshot (`ootr-s2`, v2.0.14) | NX2navi (v0.7.1) |
|---|---|---|
| Dump | `0400486024DEC000` v131072 build e0f3ccfa; `.nup` or folders | **identical**; the user's `.nup` works for both |
| Saves | `user\<id>\` | `profile\save\<account>\`: **the same game save files**; Hookshot's `scripts/oot_saves.py export/import nx2navi` and NX2navi's "Import a Save Folder" copy them across |
| Mods | **RomFS only** | RomFS **plus ExeFS `.ips/.pchtxt` patches (built into the game) and cheats**, Atmosphere layouts |
| Ultrawide | 3D widens, **HUD stretched** | HUD, menus and movies kept 16:9 |
| CPU | AVX2 | **SSE4.2** (older CPUs) |
| GPU | mesh shaders, plus a compute fallback for RX 5000-class cards | mesh shaders **and** `external_memory_host` required, no fallback |
| Upscaling / HDR / frame gen | DLSS/DLAA, FSR 3.1, FSR 4, frame gen up to 8x, HDR | DLSS/DLAA, FSR 3.1, DLSS FG 2–4x, FSR 3.1 FG, HDR, 5.1 surround, DualShock 3 |
| Disk / build | ~60 GB while building, 10–45 min | ~30 GB, 10–25 min |
| Platform | Windows + Linux AppImage | Windows; Linux AppImage new and untested by its own authors |
| Updates | game asks Yes/No at start | **installs silently by default**, hourly checks |
| Licence / community | GPL-3.0, 6,400★, 89 contributors | source-available (additions all rights reserved), 2,800★ |

Performance: both claim 60 fps in most areas and struggle in Hyrule Field (NX2navi quotes ~90 fps there on an RTX 5090 with DLSS Performance). I couldn't measure either; no independent comparison exists. Stability: both are days old and ship several releases a day.

Worth offering for players who want exefs/cheat mods, correct ultrawide HUD, a non-AVX2 CPU, or less disk; and as a fallback when one port has a regression. Since saves move between them, trying both costs only disk space. The schema's `alternativeTo` field already names this case.

**Couldn't verify:** `libnx2navirt.a`, `nx2navi_xlate.exe`, `nx2navi_dlssg.dll`, `libtommath.dll` against sources; gameplay; whether the user's `.nup` (from their dumper) is a format version both readers accept (both read a55uka's `.nup`).

---

### Overall

- **mkw-s2:** low. CI-built with the artifact matched byte-for-byte, pinned toolchain, no game network. Needs 1.0.0 as folders; very early as a game.
- **fefw-s2:** low–medium. Hand-built but its toolchain and scripts check out against upstream and the tag. **EmblemWeave: don't add** (an unproven wrapper around an older fefw-recomp, with a memory-writing cheat tool).
- **nx2navi-s2:** low–medium. Same dump and saves as Hookshot; add it as `alternativeTo: ootr-s2`. Turn off its automatic update install if you want to be asked. Its licence is source-available, not MIT.

---

### Group 18b: ssbu (OpenSmash-Ultimate), plza (ZA Recomp), pbd (strahlender-xnu)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\` (release assets in `rel\`, blobless source clones in `src\`), and were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| ssbu | **Medium** (network by default, unpinned code from `main`) | GitHub Actions from the tag (setup exe only) | no | launcher: GitHub on every start; setup: GitHub `main` zip, python.org, get-pip/PyPI, LLVM, Microsoft, SDL3; **game: joins a public lobby (`smash.recomps.wtf`, Milan) on every start**, UDP hole punching, UPnP/NAT-PMP/PCP, STUN; mod browser: GameBanana | launcher: checks `main` at every start; Update downloads the `main` zip (no hash) | written |
| plza | **Low-medium** (hand-uploaded, new account) | **Hexveil404 by hand** (CI only tests) | no (AMD, Microsoft, PSF parts vendor-signed) | start screen: GitHub release list each start (curl); Link Play: LAN UDP 47810-47817; internet play only when opened in F1 > Online (Google/Cloudflare STUN, Cloudflare/Google/pool.ntp.org NTP, peer-to-peer) | start screen: asks; downloads the zip with **no hash check** | written |
| pbd | **Low-medium** (unpinned toolchain at setup, code from `main`) | GitHub Actions (`workflow_dispatch` on the tagged commit) | no (Python PSF-signed) | installer: GitHub (releases, `main` commit, source tarball), download.qt.io, GitHub for SDL3 and FFmpeg (BtbN) at setup; **game: none** | installer: Ed25519-signed manifest + SHA-256, on click | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in `audit-ssbu\rel`, `audit-plza` or `audit-pbd` (downloads, extracted files and the unpacked installer bundle).

**The user's dumps.** `a ROM folder` holds 10 entries and none is Smash Ultimate, Legends: Z-A or Brilliant Diamond. There is a `prod.keys` there, which ssbu, plza (dump route) and pbd all need. The user owns none of the three games' dumps yet.

---

### 1. ssbu: OpenSmash-Ultimate/OpenSmash-Ultimate v0.3.0-alpha.3

**Verdict: medium. Add it, with the network caveats in the notes.** The download is a small CI-built launcher, and the project is open and well documented. What keeps it from Low: the code you actually build is whatever `main` is when you press the button (not the tagged release), and the game goes online by default at every start.

**Which repo to track: `OpenSmash-Ultimate/OpenSmash-Ultimate`.** It is the merge of the two older projects, and both say so in a banner at the top of their READMEs ("This project has moved"):
- `OpenSmash-Ultimate/WindowSmash` (SNO2207's, created 2026-10-18, 461 stars): last push 2026-11-03, two releases with no assets (`v0.1.0-alpha.1`, `v0.2.0-alpha.1`, tags only). Kept for history.
- `OpenSmash-Ultimate/ssbu-recomp` (Denkishi's, created 2026-10-12, 598 stars): last push 2026-11-03; ~30 `runtime-<commit>` prereleases from 2026-10-21, each a ~5 MB `ssbu-runtime-*.zip` **hand-uploaded by Denkishi**. Kept for history; its source is imported under `ssbu-recomp/` in the merged repo.
- The merged repo uses WindowSmash's runtime (13.0.5) and WindowSmash's installer. Forks such as `iHaiDeeZ/SSBU` (PS4), `hapqe/ssbu-recomp` (Android) and `hbashton/Smash-Ultimate-iOS-Recomp` are other platforms.

**Releases.** Three prereleases only, all 2026-11-04: v0.3.0-alpha.1, alpha.2, **alpha.3** (21:23). Assets of alpha.3, all uploaded by `github-actions[bot]`: `OpenSmash-Setup.exe` and `OpenSmash.exe` (the same file, 72,353,388 bytes, SHA-256 `100e41cb…5c218`, equal to GitHub's digest) and two `.sha256` files. 7,800 downloads of the setup exe. `main` has moved 86 commits past the tag since (65 by Denkishi; last push 2026-11-10 20:18), and none of that needs a new release, because the setup exe fetches `main` itself.

**What it needs**
- **Super Smash Bros. Ultimate (title `01006A800016E000`) at 13.0.5**, the last update (`01006A800016E800`, title version 2031616 / v31). `tools/game_version.py` pins main's build ID `21450C64…D597D` and data.arc's version 0x0D0005; the build stops on anything else, and the lobby turns away other builds.
- **Input:** the base game plus the 13.0.5 update `.nsp` side by side in a folder, with **prod.keys** (the installer applies the update); or the game installed in yuzu/Ryujinx with the update (it reads their NAND folders and keys); or a decrypted `romfs.bin` with 13.0.5 applied plus the update's program NCA (the manual route). **Firmware is optional** (system fonts; without it, open fonts with no CJK). One worldwide title, so a US dump fits.
- **Handover:** `OpenSmash-Setup.exe` alone in a folder treats that folder as the install folder (`ProjectSetup.DefaultFolder`). Its first-run window downloads GitHub's ZIP of `main` (`codeload.github.com/…/zip/refs/heads/main`, ~20 MB, unpacked with a path-traversal check), copies itself in as `OpenSmash.exe`, makes desktop and Start-menu shortcuts (OpenSmash, Play SSBU), remembers the folder in `%LOCALAPPDATA%\OpenSmash\project_folder.txt`, and starts `OpenSmash.exe`. That opens the installer window: check the game/keys/firmware folders, then **Set up and build** (`tools\install_windowsmash.ps1`): 30 minutes to a few hours, about 60 GB free. Then the launcher (Play, Mods, Settings). `OpenSmash.exe --play` starts the game directly once built.
- **Where things live** (all in the install folder): `build\ssbu.exe` (the built game) and `build\play.log`; `save\`; `display.ini`, `controllers.ini`, `online_*.txt`, `netplay_id.txt`; `mods\` (`mods.json`) and `sd\atmosphere\contents\01006A800016E000\` (Skyline plugins); `reports\` (crash/freeze, minidumps); `screenshots\`, `album\`, `miis\`; `deps\` (Python, LLVM, MSVC CRT/SDK, SDL3); `install.log`.
- **Requirements:** Windows 10/11 x64, SSE4.2 (AVX2 recommended), 8 GB RAM (4 minimum), ~60 GB free, D3D11 (Vulkan optional).

**Provenance**
- Organisation `OpenSmash-Ultimate`, created 2026-10-19, three repos. Maintainers: **Denkishi** (account 2016-07, 493 commits) and **SNO2207** (2019-07, 434 commits), then FrankyFromEarthBound 21, stephenjayakar 17 and 11 more. GPL-3.0-or-later. The merged repo has 130 stars and 23 forks (the old repos 598 + 461). The README says "Much of OpenSmash-Ultimate was written with AI coding assistants".
- **CI:** `.github/workflows/launcher-release.yml` runs on `v*` tags: `tools/build_launcher.ps1` (`dotnet publish`, .NET 8, self-contained single file, WinForms + WebView2), hashes, uploads both names. For alpha.3 that is run 41915654947 on `6c38207`, the tagged commit; **its log prints `100e41cb…5c218  OpenSmash-Setup.exe`, equal to the release asset.** The `OpenSmash-launcher` artifact is still there (digest `83dc8f76…96b5`).
- A "No game data" workflow rejects `.nca/.nsp/.nsz/.xci/.nso/.nro/.arc`, key files and anything over 10 MB in every commit.

**The setup's downloads** (`install_windowsmash.ps1`, `tools\msvc_deps.py`), everything into `deps\`, no admin rights except where noted:
- `main` of this repo (above) and, on every installer run, "update": if GitHub's `main` is ahead of `tools\source_version.txt`, the new ZIP's files replace the changed ones (`-NoUpdate` skips it). **No hash; HTTPS only. You get unreviewed `main`, not the tag.**
- python.org's **newest 3.14.x embeddable zip** (version read from the FTP listing; fallback 3.14.8), **bootstrap.pypa.io `get-pip.py`**, then `pip install pycryptodomex` (and `zstandard` for older Pythons). **None of these is hash-pinned.** It uses an existing Python 3.10+ first.
- LLVM (`llvmorg-…` from GitHub, **SHA-256-pinned** `7e69dc07…ba01d`) and Microsoft's C runtime and Windows SDK from the VS 2026 channel manifest (each payload checked against the manifest's SHA-256), after showing Microsoft's licence (the box is ticked by default). Fallback: Visual Studio Build Tools via winget (admin).
- SDL3 devel zip: newest from the GitHub API, checked against GitHub's asset digest (fallback 3.4.18, pinned `78d84602…7acd`).
- **Firewall:** "Allow the game through Windows Firewall" is **ticked by default**; it adds an inbound Allow rule for `build\ssbu.exe` on **all profiles** (`-Profile Any`), asking for admin once.
- Mod tools (launcher, on request): Skyline (beta, 2026-04-12), ARCropolis 4.1.1, Smashline 1.6.8, NRO Hook 0.4.0, each pinned by SHA-256 and a size cap.

**Binaries:** only `OpenSmash-Setup.exe` ships (unsigned; .NET single-file bundle, compressed, so its assemblies can't be listed without unpacking it). Everything else is built on your PC from source with the toolchain above.

**Network: everything it contacts**
1. **Launcher, every start:** `api.github.com/repos/OpenSmash-Ultimate/OpenSmash-Ultimate/commits/main` and `compare/<local>...<head>` (1.6 s after opening). Update is a button.
2. **Game, every start, by default:** `Play SSBU.bat`/the launcher join the **public lobby `smash.recomps.wtf:39421`** (`online_server.txt`, added by SNO2207 on 2026-10-18; the docs say the public lobbies run in Milan). The game falls back to offline if it doesn't answer. Your online name (`Player1234` by default), `netplay_id.txt` and game build go to the lobby; with Online mode (Quickplay) the lobby's game server keeps your name and ratings.
   - In a room, traffic goes **directly between players** (UDP hole punching), so **room members learn your IP**; it asks your router to open a port by **UPnP / NAT-PMP / PCP**; a hosting game may ask **`stun.l.google.com:19302`**. `SSBU_NET_UPNP=0`, Direct connections off (`online_direct.txt` = `off`) and `SSBU_ONLINE_STUN=off` turn those off.
   - **To play offline:** write `off` as the first line of `online_server.txt`, or use `launchers\Play SSBU Offline.bat` (the launcher's Settings → Online also sets it).
3. **Mod browser (launcher, Mods view):** GameBanana's API (`gamebanana.com/apiv12/…`) and downloads of mods you pick, `ultimatemovesetcompatibility.onrender.com/api` (a third-party compatibility list), the four pinned GitHub plugin downloads. **GameBanana mods can include Skyline plugins (`.nro` code) that run inside the game.**
4. **Setup:** see the downloads above.
- No telemetry or crash upload that I found; `.dmp` minidumps stay in `reports\`.

**Game data:** none in the release (it is a launcher). But the install folder ends up holding `build\ssbu.exe` (your recompiled game code) and the extracted game files, so the entry sets **`archive: false`**.

**Couldn't verify:** the single-file bundle's contents against the source (no unpacking); `main` as it will be on the day you set up; the lobby server's code beyond `tools/ssbu_relay.py` and the NEX server in `tools/nex`; that `smash.recomps.wtf` runs that code.

---

### 2. plza: Hexveil404/PokeZ-ARecomp v0.1.21

**Verdict: low-medium. Add it.** It is LAS Recomp (already in the library) carried to Legends: Z-A, with the same packaging. The bundled Zig is byte-identical to the official release and the shipped sources equal the tag. What keeps it from Low: every release is hand-uploaded from a three-week-old account, and its own updater installs a zip with no hash check.

**Releases.** v0.1.14 to **v0.1.21** (2026-11-10 03:59) in ten days, plus `test-*` prereleases (DX12, AMD, NVIDIA compiler tests) under the same unversioned asset name. Each release has **`ZA-Recomp-windows.zip`** (v0.1.21: 190,544,009 bytes, SHA-256 `6b45207a…fa56a9`, equal to GitHub's digest) and, from v0.1.19, Linux AppImage/zip/deb. All uploaded by **Hexveil404** by hand. The zip unpacks into one folder, `ZA Recomp\` (328 files, 457 MB).

**What it needs**
- **Pokémon Legends: Z-A (title `0100F43008C44000`) at 1.0.0, 2.0.0 or 2.0.2.** The start screen knows the three main build IDs (`runtime/ui/launcher.mm`); 2.0.x is needed for Mega Dimension and for 2.0.x saves. Update `0100F43008C44800`; DLC `0100F43008C45001`+.
- **Input, either:**
  - **dump route:** base `.xci` or `.nsp`, optional update `.nsp` and *Mega Dimension* DLC `.nsp`, in one folder with **prod.keys** (and `title.keys` if asked; any file name, recognised by content). `zaimport\zaimport.exe` (.NET 8 + LibHac 0.19.0) writes `exefs\`, `romfs.bin` (update applied) and `aoc\<id>.bin`. **The DLC only works this way.**
  - **folder route:** extracted `exefs\` + `romfs\`. No keys.
  - **No `.nup` support** in v0.1.21's source (it is the Switch 1 game), and no NSZ/XCZ. One worldwide title, so a US dump fits.
- **Handover:** `lasrecomp.exe`, pick the folder (or drop it on the window), **Set up the game**; it compiles the game with the bundled Zig in 10-30 minutes, once. Fonts optional (Settings > Files). No CLI for the dump on Windows.
- **Where things live** (beside the exe): `extracted\` (game files and compiled code), `save\save_0\` (Switch-format, JKSV import/export), `larecomp.ini` (defaults in `za-default.ini`), `mods\` (romfs mods), `textures\` (HD packs, generated prompts), `cache\`, `logs\play.log`, `screenshots\`. The updater itself keeps `extracted`, `save`, `cache`, `mods`, `textures` and `logs`.
- **Requirements:** Windows 10 1903+/11, AVX2 (SSE4.2 slower), Vulkan 1.2+ (1.3 recommended) or the experimental DX12 (Mesa Dozen), 8 GB RAM (16 recommended), ~12 GB free.

**Provenance**
- `Hexveil404` is an account created **2026-10-22 03:03**; the repo (a GitHub fork of `peiikai/LASRecomp`) was created three minutes later. Two public repos, 19 followers, Brazilian (bio in Portuguese). The repo has 254 stars, 22 forks, 31 open issues.
- History: Peiikai's 792 LAS commits, then **289 by Hexveil404** (Z-A work since 2026-10-20), plus Primož Ocepek 37, huangjianqin 34, Atterax 25. **199 of the last 200 commits carry a Claude co-author trailer.** The licence is LAS's MIT (Peiikai); GitHub shows NOASSERTION. A macOS port (lucabravi/MonZaMac) builds on it.
- **CI** (`ci.yml`) only builds and tests on pushes/PRs; "Nothing is published". The Linux AppImage workflow is separate. **Every Windows zip is uploaded by hand**, and there is no artifact to compare with.

**What's in the zip**
- **`zig\zig.exe` is byte-identical to ziglang.org's 0.17.0** (`f54b14f0…3d46`, the hash group 3 matched). 34 of the 171 PE files are byte-identical to the installed LAS/Prime/MHGU Recomp copies (zig, `libshaderc_shared`, `libstdc++`, `libgcc_s_seh`, the lasgen Python core…).
- **Vendor-signed:** AMD FidelityFX (`amd_fidelityfx_loader_vk.dll`, `_upscaler_vk.dll`), Microsoft `D3D12\D3D12Core.dll` (Agility SDK) and `dx12\dxil.dll`, the PSF Python cores, the MS runtime DLLs in the two PyInstaller folders.
- **Not matched to anything (unsigned):** `lasrecomp.exe`; FFmpeg (`avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10`, the author's LGPL build); `SDL3.dll`, `libiconv-2`, `libwinpthread-1` (newer MSYS2 builds than LAS's); `dx12\vulkan_dzn.dll` and its MinGW DLLs (Mesa 26.2.5 Dozen built by the author); `lasgen\lasgen.exe` and `zaprompts\zaprompts.exe` (PyInstaller; zaprompts bundles numpy 2.5.4, Pillow, fontTools, texture2ddecoder, Adobe's `tx.exe` and `ooz.dll`, an open-source Oodle decompressor); `zaimport\zaimport.exe` (.NET single file).
- **Imports:** `lasrecomp.exe` imports **WS2_32** (sockets for Link Play), SDL3, Vulkan, FFmpeg, `CreateProcessW` (tools, curl, tar), `ShellExecuteW`, `ReadProcessMemory`. No WinHTTP/WinINet/urlmon. Its only network strings are the GitHub releases API and release page. The helper exes import no network APIs (`tx.exe` links WSOCK32 from its libxml code).
- `gamelib-src\` (6 files) equals the tag's `runtime/` and `tools/` copies. No game data in the zip.

**Network**
1. **Start screen, every launch:** `System32\curl.exe -fsSL --max-time 15 https://api.github.com/repos/Hexveil404/PokeZ-ARecomp/releases?per_page=100` into `cache\releases.json`. Nothing is shown when offline.
2. **Updater (Update now, asks first):** downloads `ZA-Recomp-windows.zip` from the release's `browser_download_url`, unpacks it with `tar.exe` into `_update\` and moves files over, keeping the data folders and `larecomp.ini`. **No checksum.** Update through the launcher instead.
3. **Link Play (LAN):** when the game initialises local wireless, it binds UDP **47810-47817 on all interfaces** and broadcasts on the LAN. Unsigned, like a Switch's local wireless.
4. **Internet play (opt-in: F1 > Online):** asks `stun.l.google.com:19302` and `stun.cloudflare.com:3478` for your public address, and `time.cloudflare.com`, `time.google.com` and `pool.ntp.org` for the time; then peer-to-peer with a friend's pasted code (it carries your IP). Packets are HMAC-SHA1-signed, not encrypted. No server of the project's.
- No telemetry, no Discord.

**Game data:** none in the zip. Setup writes your decrypted RomFS image, exefs and compiled game code into `extracted\` beside the exe, so the entry sets **`archive: false`**.

**Couldn't verify:** `lasrecomp.exe`, `zaimport.exe` and the two PyInstaller archives against source (no CI build); FFmpeg, SDL3, libiconv, libwinpthread and the Dozen build against upstream; the zaprompts wheels against PyPI.

---

### 3. pbd: Veemyu/strahlender-xnu installer-v0.1.6

**Verdict: low-medium. Add it.** The installer is CI-built (verified through its run and its signed update manifest), and the game it builds has no network code. What keeps it from Low: like ssbu, setup builds whatever `main` is that day, and it fetches the newest Qt, LLVM-MinGW, SDL3 and FFmpeg at setup, checked only against hashes from the same publishers.

**Releases.** `installer-v0.1.0` (2026-10-30) to **`installer-v0.1.6`** (published 2026-11-05 09:20), all by `github-actions[bot]`, plus two `installer-nightly-*` prereleases. v0.1.6's assets: **`Strahlender-Installer-x86_64.exe`** (102,484,729 bytes, SHA-256 `d4995abf…66399`), macOS universal zip, two AppImages, `SHA256SUMS`, `installer-update.json` + `.sig`, and SPDX/CycloneDX SBOMs. `main` has 29 commits past the tag (last push 2026-11-05).

**What it needs**
- **Pokémon Brilliant Diamond (title `0100000011D90000`)**: the base **XCI or NSP** (or a folder of NCAs), optionally the update NSP (`0100000011D90800`; 1.3.0 is the last), **plus prod.keys** (`title.keys` if asked). Optional: your **firmware** (for the Switch system keyboard). Shining Pearl is not supported. One worldwide title, so a US dump fits.
- **Handover:** run `Strahlender-Installer-x86_64.exe` (Rust/Iced GUI): pick the Windows target, keys (it searches Ryujinx/yuzu folders by itself and remembers paths, never contents), base, update, optional mods, then build. On first use it unpacks its appended bundle (Python runtime, `installer_setup.exe`, the CI-built Windows components) into `%APPDATA%\str-xnu\`, downloads the newest `main` source tarball, fetches Qt/LLVM-MinGW/SDL3/FFmpeg, extracts the game with hactool, generates C and compiles it. The result is installed to **`%LOCALAPPDATA%\StrahlenderXnu\app\BDSP.exe`** (the folder can be changed). Mods each get their own app under `StrahlenderXnu\mod-apps\`.
- **Where things live:** saves `%APPDATA%\StrahlenderXnu\save\` (Roaming); logs `%LOCALAPPDATA%\StrahlenderXnu\logs\bdsp.log`; mods `%LOCALAPPDATA%\StrahlenderXnu\mods\` (`<name>\romfs`, `<name>\exefs`); cache, screenshots (`shots\`), `display.conf`, `controller-mode.txt` beside them. The game's RomFS/exefs/images are hard-linked into the app folder.
- **Requirements:** Windows 10 22H2 (build 19045) or 11, x86-64, Vulkan, 40 GB free.

**Provenance**
- `Veemyu`, an account from 2018-04 with 18 repos. The repo was created 2026-10-18, MIT (own code), with parts of LAS Recomp under its MIT licence. 705 of 709 commits are Veemyu's. 154 stars, 13 forks, 37 open issues. Development is AI-assisted (a Copilot review workflow; the README's wording reads AI-written). German author.
- **CI:** `installer-ci.yml` builds every target, smoke-tests the Windows exe, writes SBOMs, signs `installer-update.json` with an Ed25519 key held in a `release` environment that needs the owner's approval, and publishes. **The v0.1.6 assets come from run 41816429383** (`workflow_dispatch`, release channel, on `897e795d`, the commit the tag points to): its log shows the exe at **102,484,729 bytes** and `SHA256SUMS: OK`, and its `gh release create` stopped on a 422 after the uploads (the release was created as a draft at 11:04 on Nov 4 and published the next morning). The tag push then started run 42001509248, whose own rebuild was 18 bytes different (not reproducible) and was not uploaded.
- The release's `SHA256SUMS` and the signed `installer-update.json` both name `d4995abf…66399`, the downloaded file.

**What's in the exe**
- A Rust PE (23.5 MB) with a **ZIP appended** (78.9 MB) and a `BDSPBNDL` trailer holding its length and SHA-256, which matches. Inside: `installer_setup.exe`, `installer_update.exe`, `ips_patch.exe`, `firmware_import.exe`, a python-build-standalone runtime (PSF-signed core), fonts and licences, and **`windows-components.zip`** (24 MB, SHA-256 `fc114055…3320c`, equal to its metadata), built by the `windows-components` workflow on 2026-11-04 from `997fed9e`: `hactool.exe` (SciresM/hactool at `1d64a834…`, built in CI), `bdsp_codegen.exe` with `libunicorn.dll` 2.1.4, Vulkan headers 1.4.363, VMA 3.5.0, shaderc v2026.4 and FFmpeg n8.1.3 sources, each with revision and SHA-256 recorded.
- No game data.

**Network**
- **Installer:** `api.github.com` (`commits/main`, releases), `codeload.github.com/Veemyu/strahlender-xnu/tar.gz/<main sha>` (the source to build), and at first setup `download.qt.io` (newest Qt 6 and LLVM-MinGW; v0.1.6's components were made with Qt 6.12.0 and LLVM 22.1.7), GitHub for the newest SDL3 devel and BtbN's newest FFmpeg LGPL-shared build. Each archive is checked against the hash its publisher posts (Qt's `.sha1`, GitHub's SHA-256), so these are **unpinned**. It does not touch the network for keys.
- **Installer self-update:** reads `installer-update.json` and accepts it only with a valid **Ed25519 signature** (public key `Zr6VH/rch…`); the new exe must match its SHA-256. Applied only when you choose it.
- **Game:** the runtime sources have no Winsock, WinHTTP or curl. No telemetry.

**Game data:** none in the installer. The built app lives outside the launcher's folder, so the entry keeps the default `archive`.

**`Deleter08/BDSP-Recomp`:** not relevant. It is a one-commit (2026-10-26) "source-only" Unity 6 mobile port from an account made that day, with no releases, no Windows build, and large shader files and C# scripts that look derived from the game. Don't add or track it.

**Couldn't verify:** the Ed25519 signature itself (I compared hashes only); the installer exe's Rust code against the source (CI-built, non-reproducible by 18 bytes between runs); what `main`, Qt, SDL3 and FFmpeg will be on the day you build; a full Windows build (the README says an end-to-end GUI build with real game files is still to be confirmed on Windows).

---

### Overall

- **ssbu:** medium. Add it, tracking OpenSmash-Ultimate (WindowSmash and ssbu-recomp are frozen). CI-built launcher, but it builds unreviewed `main`, installs unpinned Python/pip, adds an all-profiles firewall rule by default, and the game joins a public lobby and shares your IP with room members unless you set `online_server.txt` to `off`.
- **plza:** low-medium. Add it. LAS Recomp's packaging with verified Zig; hand-uploaded, unhashed in-app updater (use the launcher), opt-in internet Link Play.
- **pbd:** low-medium. Add it. CI-built and signed-update installer, no network in the game; the setup downloads current `main` and the newest toolchain.
- **No dumps yet** for any of the three. All three take Switch NSP/XCI with prod.keys (plza also takes exefs/romfs folders; ssbu also takes yuzu/Ryujinx installs).

---

## Part: Group 18c audit: xc2, xcx, xc3r (the Xenoblade recomps)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\` (one folder per game); they were only listed, extracted with Windows `tar.exe`, hashed and read by read-only scripts. All three are the same codebase: **TotK Recomp → XCX Recomp (jmars125) → XC2 Recomp (AksharDP) and XC3 Recomp (jmars125)**, each with the same `<X>-Setup` installer, bundled toolchain and CI.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| xc2 | **Low** | GitHub Actions from the tag (zip = artifact, byte-identical) | no (AMD FSR DLLs AMD-signed) | **none** on Windows | none | proposed |
| xcx | **Low** | GitHub Actions from the tag (draft, published by hand after local testing) | no | setup's DLSS step (ticked by default, RTX only) downloads `nvngx_dlss.dll` from NVIDIA's GitHub, size + SHA-256 pinned; game: none | none | proposed; **no `releaseTag`, no `prerelease`** |
| xc3r | **Low** | GitHub Actions on every push to `master` (zip = artifact, byte-identical) | no (DLSS/Streamline NVIDIA-signed, FSR 3 AMD-signed) | **none** | none | proposed |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the three folders (`audit-xc2`, `audit-xcx`, `audit-xc3r`): each holds the release zip, its extracted files, the CI artifact where one was available, and a clone of the tagged source.

**The user's dumps** (file names only, nothing opened). `a ROM folder` holds `Xenoblade Chronicles 3.xci`, `Xenoblade Chronicles 3 Updatev65536.nsp` (73.8 MB, July 2022) and `Xenoblade Chronicles Definitive Edition.nsp` (XC1 DE, which none of these ports use). There is **no XC2 and no XCX dump**. For XC3, **v65536 is update 1.0.1 (the first patch, 2022-07-26), not 2.2.1**: XC3 Recomp's own `NOTES.md` lists "update 2.2.1 (v720896)", the newest XC3 update (2025-06-10 in titledb). The setup identifies the update by the SHA-256 of its ExeFS and refuses anything else (`check.update_wrong_version`), so the user needs the **v720896** update NSP. The XCI base is fine.

**Shared toolchain (all three).** Compared with TotK-Setup 0.3.12's package, which group 14 matched to upstream:
- `llvm\`: all 4,647 files byte-identical (official llvm-mingw 20261020).
- `python\`: all 65 native binaries (`.exe/.dll/.pyd`) and every shared source file identical; the only differences are `.pyc` caches, `RECORD` files and 25 small wheel files (`py.typed`, `.pyi`, `REQUESTED`, empty test `__init__.py`); fontTools is no longer shipped. Same picture as dkb in group 17.
- `bin\SDL3.dll`, `ninja.exe`, `libopus-0.dll` identical to TotK's (official SDL3 3.4.18, ninja 1.13.2, MSYS2 opus).
- `runtime\deps\` (161 headers and import/static libraries): identical to TotK's.
- Every shipped `installer\`, `tools\`, `recomp\` and `runtime\` source file equals the release tag (CRLF aside). `VERSION` carries `+<commit>`.
- Built in the same CI job: `<X>-Setup.exe` (launcher stub: KERNEL32/USER32/CRT only, no URLs), `<x>_xlate.exe` (.NET NativeAOT shader translator: ADVAPI32, bcrypt, no network DLLs), `hactool.exe` (xcx/xc3 only, built by `tools/build_hactool.py` with a UTF-8 patch, so it differs from TotK's; CRT/KERNEL32 only), and the prebuilt runtime library `runtime\lib<x>rt.a`.
- **Game runtime:** the link line is psapi, bcrypt, user32, gdi32, dwmapi, winmm, vulkan-1, SDL3, opus, vpx, zstd. No ws2_32, WinHTTP or WinINet. The only socket names in the runtime library are the Switch's `nn::socket` symbols it replaces (stubs). No update check, telemetry or Discord.
- **Installer network:** `tools/build_game.py` can fetch the VMA header from GitHub (pinned), but only when it is missing; the Windows packages ship it. XCX adds the DLSS step (below).
- **Game data:** none. `check_content.py` runs in CI; the packages hold no NSO/NCA/RomFS. XC3 ships two small game-*derived* lists (below).

---

### 1. xc2: AksharDP/xc2-recomp v0.1.12

**Verdict: low. Add it.** CI-built from the tag with the release zip byte-identical to the run's artifact, the same verified toolchain as TotK/DKB, sources equal to the tag, and no network on Windows. As a game it is early: by the README it boots and plays New Game through the opening battle into Goldmouth.

**jmars125/xc2-recomp (now 404).** That was a *parallel* XC2 port, not this one's parent. Both were forked from XCX Recomp. On 2026-11-04 jmars125 opened AksharDP/xc2-recomp issue #31 ("Taking over jmars125/xc2-recomp?"), saying he was stepping back and offering a transfer or a merge. AksharDP chose to merge the useful parts into his repo, jmars125 agreed and repointed his README and Reddit post, and later deleted his repo. **AksharDP's is the agreed continuation.** (`circerio/XC2-Recomp`, 11★, is a third, unrelated XC2 project.)

**Releases.** 13 releases v0.1 to **v0.1.12 (2026-11-09 00:44)**, none prerelease. Assets: `XC2-Setup-0.1.12-windows.zip` (182,331,595 bytes, SHA-256 `b7748d6e…bd142d94`) and a Linux AppImage. All were published by `github-actions[bot]` except v0.1.11, whose CI run failed and which AksharDP uploaded by hand.

**What it needs**
- **Xenoblade Chronicles 2** US/EU title `0100E95004038000` (base XCI or NSP) + **update 3.0.1** NSP (`0100E95004038800`, **v1114112**, the newest). Japan's release (`0100F3400332C000` + 3.0.0, v983040) is also supported and installs into its own folder. Hashes are pinned in `tools\data\expected-xc2-3.0.1.json` (main `73d8d8f1…`, merged RomFS 14,019,660,980 bytes, SHA-256 `248b1001…`).
- **prod.keys** (new enough for the update). Optional: the add-on NSPs (all seven packs, title ids `0100E950040390NN`). NSZ/XCZ are not read.
- **Handover:** `XC2-Setup.exe` (Tk window over `python -m installer`): pick base, update, add-ons, keys, language and an install folder (empty or a previous install). It checks hashes, extracts ExeFS/RomFS, lifts and compiles `xc2.exe` with the bundled llvm-mingw, prepares shaders, then cleans up (about 8 minutes on 24 cores; about 25 GiB free during setup, 20 GiB after). It never starts the game. Updating = running a newer setup on the same folder; it keeps `exefs\`, `romfs\`, `profile\` and `xc2.ini`.
- **Where things live** (install folder): `xc2.exe`, `xc2.ini`, `profile\` (saves), `logs\xc2.log` (+4 rotated), `mods\` (emulator-style mods, with a Mods/Cheats tab in the F1 menu), `aoc\`, `build-cache\`, `xc2-install.json`. Temp work goes in the release's `temp\`. v0.1.12 stores no per-user settings (a later commit adds remembered paths).
- **Requirements:** Windows 10+, AVX2, Vulkan 1.3 with `VK_EXT_external_memory_host`.

**Provenance**
- Owner `AksharDP` (Akshar Patel), account from 2021-07, 33 repos. Repo created 2026-11-02, MIT, 293★, 12 forks, 39 open issues. Not a GitHub fork: history starts with an `opencode` commit "Fork XCX Recomp v0.1.11", then 125 commits by AksharDP, 5 by `claude`, 3 by zwork, 1 by Lhw-Arthas. The README says most code is written by Claude Code under the maintainer's direction.
- **CI:** `release.yml` on tag `v*`: checks `VERSION` = tag, `check_content.py`, `build_xlate.py`, `make_release.py --zip` on windows-latest, uploads the artifact, and a `release` job attaches it with `gh release create --verify-tag`. v0.1.12 = run 42541100817 on `97aa6f1` (the tagged commit). **I downloaded the `XC2-Setup-windows` artifact: the zip inside is byte-identical to the release asset.**
- `make_release.py` pins every download by SHA-256 (python.org 3.14.9, llvm-mingw, SDL3, …) and the three AMD FidelityFX DLLs from the FidelityFX-SDK v2.4.0 repo.

**Binaries:** `bin\amd_fidelityfx_loader/upscaler/framegeneration_vk.dll` (FSR 3.1/4, AMD-signed, valid), everything else unsigned (see the shared section). No `hactool.exe`: XC2's extraction is Python (`tools/xc2_extract.py`, cryptography).

**Network:** none on Windows. No DLSS download in this port. The game has no network code.

**Couldn't verify:** gameplay; the Japanese path.

---

### 2. xcx: jmars125/xcx-recomp v0.1.16

**Verdict: low. Add it, tracking stable releases only.** Same toolchain and checks as XC2. One opt-out network step (DLSS). The release is CI-built; the artifact has expired (1-day retention), but its size and the bot upload are consistent and the source equals the tag.

**Releases and the "test" builds.** 45 releases, but they are not all test builds: **13 are normal releases** (v0.1.1 … **v0.1.16, 2026-11-08 07:03**), and the 32 `-test` builds (`v0.1.16-fixes-test6`, `v0.1.15-hdr-test`, …) are **all flagged prerelease** and uploaded by hand from branch runs. Their assets are named `XCX-Setup-<ver>-<name>-test<n>-windows.zip`. So:
- **Use the defaults:** `prerelease` false, **no `releaseTag`**. The launcher then asks `/releases/latest`, which is the newest non-prerelease (v0.1.16 today).
- The asset regex `^XCX-Setup-[\d.]+-windows\.zip$` also refuses every test asset, which is a second guard.
- A `releaseTag` like `^v\d+\.\d+\.\d+$` would work too, but the launcher then searches only the 50 newest releases, and this repo makes several test builds between stables. `/releases/latest` has no such limit.

v0.1.16 assets: `XCX-Setup-0.1.16-windows.zip` (139,364,937 bytes, SHA-256 `c349be10…53d5ebaf`) and a Linux AppImage, uploaded by `github-actions[bot]`.

**What it needs**
- **Xenoblade Chronicles X: Definitive Edition**, title `0100453019AA8000` (base XCI or NSP) + **update 2.0.0** NSP (`0100453019AA8800`, **v196608**, the newest). Pinned in `expected-xcx-2.0.0.json` (main `0a9dbf1f…`, RomFS 14,331,812,280 bytes, `31afb6d9…`). Issue #99 asks for 1.0.1 support; it isn't there. A combined XCI (base with an update inside) is accepted as the base (PR #13), but the 2.0.0 update must still be given as its own NSP.
- **prod.keys**; optional add-on: Exploration Support Package (`0100453019AA9001`). NSZ/XCZ not read.
- **Handover:** `XCX-Setup.exe`, same flow as XC2; about 36 GiB free during setup, 20 GiB after. HDR10, FSR 1, DLSS (RTX).
- **Where things live:** `xcx.exe`, `xcx.ini`, `profile\`, `logs\xcx.log`, `xcx-install.json`, `nvngx_dlss.dll` if downloaded. Mods only via `[files] romfs_mods` (no default folder; the README lists a `mods` folder as planned).

**Provenance**
- Owner `jmars125` (Jon Marshall), account from 2011-07, 5 public repos. Repo created 2026-10-31, MIT, 286★, 12 forks, 26 open issues. Started as "Fork of TotK Recomp 0.1.1 …" (author `xcx` = jmars125's noreply email), 160 of 183 commits by jmars125, plus wdiasjunior (11), valentderah (TotK's author, 8), WarpedEdge, lcd1232, tuwary. README: written mostly by Claude Code.
- **CI:** `release.yml` on `v*.*.*` tags builds the zip on windows-2025 (hactool and the translator from source), verifies it on a second clean runner (`check_release.py`), and a `draft` job creates a draft release. The maintainer then installs and plays it locally and publishes the draft (`docs/installer.md`, "Making a release"). v0.1.16 = run 42456718697 (success). The artifact has expired; the run log's artifact size (139,365,107 bytes) is the asset plus the same 170-byte wrapper seen on XC2's, and the asset's uploader is `github-actions[bot]`.
- **History rewrite:** the run built commit `3514001`; the tag now points at `d51593f`. They have the **same tree** (`35095ba9`). After the release, 170 commits were rewritten so the author name "Jon Marshall" became "jmars125"; every tree is unchanged. Harmless, and the shipped sources equal the tag.

**Network**
- **Setup, DLSS step:** ticked by default, Windows only, and only with an NVIDIA RTX GPU (otherwise it logs and does nothing). It downloads `nvngx_dlss.dll` 310.9.1 from `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.1/…` and checks size 58,956,912 and SHA-256 `3975567b…5c563983` before installing it. Untick it to stay offline. A DLSS DLL you placed yourself is kept.
- **Game:** none.

**Couldn't verify:** the expired artifact byte-for-byte; gameplay.

---

### 3. xc3r: jmars125/xc3-recomp v0.2.9 (short)

**Verdict: low. Add it.** The most mature of the three ("playable from New Game through the story", DLSS/FSR 3/frame generation, HDR, VRR, ultrawide, mods). Release zip byte-identical to its CI artifact; no network at all.

**Slug:** `xc3` is already the Eden entry for this game, so `xc3r` is right.

**Releases.** 24 releases since 2026-11-02; **v0.2.9 (2026-11-10 21:20)** is the latest. CI publishes a release on **every push to `master`** (the patch number is bumped automatically past the highest tag, which is why the repo's `VERSION` says 0.2.0), so expect several updates a day. Three hand-uploaded prereleases (`ultrawide-test-1`, `issue30-test-1`, `deck-test-1`) carry assets misleadingly named `XC3-Setup-0.2.0-windows.zip`; they are flagged prerelease, so the defaults skip them. Asset: `XC3-Setup-0.2.9-windows.zip` (173,067,277 bytes, SHA-256 `58ddd351…e78d58ef8`). Run 42902936735 on `2b88f29` (push to master); **the artifact zip is byte-identical to the release asset.**

**What it needs:** Xenoblade Chronicles 3 `010074F013262000` (base **XCI or NSP**) + **update 2.2.1 NSP (`010074F013262800`, v720896)**, pinned in `expected-xc3-2.2.1.json` (main `bdc776e0…`, RomFS 15,194,654,528 bytes). Add-ons optional: all four packs (`010074F013263001`–`4`, 4 = Future Redeemed); issue #34 reports only wave 1 could be added. **prod.keys** new enough for 2.2.1. About 32–36 GiB free during setup, 20–25 GiB after. Same `XC3-Setup.exe` flow; it also builds about 1.1 GB of shader cache in under 4 minutes. Install folder: `xc3.exe`, `xc3.ini`, `profile\`, `logs\xc3.log`, `mods\` (emulator-style romfs mods, default), `shader-cache\`, `xc3-install.json`, plus the upscaler DLLs.

**Bundled vendor DLLs** (`bin\upscalers\`, copied next to `xc3.exe`): `nvngx_dlss.dll` 310.9.16 (SHA-256 `d00b5b0a…6123e`, the same file group 14 saw pinned elsewhere), `nvngx_dlssg.dll`, Streamline 2.14.16 `sl.*.dll`, `NvLowLatencyVk.dll` (all NVIDIA-signed, valid) and `amd_fidelityfx_vk.dll` 1.1.4 (AMD-signed). `tools/fetch_upscalers.py` pins the FidelityFX DLL and the Streamline SDK zip by SHA-256 at build time.

**Game-derived lists:** `tools\data\pipeline-keys-xc3-2.2.1.bin.gz` (1.6 MB unpacked, magic `XC3PKEY`) and `shader-variants-xc3-2.2.1.bin.gz` (`XC3SANS`) hold Vulkan pipeline state and bind-state answers keyed by shader-code hashes, recorded in play. By the shipped tools' description and their bytes they hold no game code or assets, only hashes and state. They cut first-visit stutter.

**Provenance:** same owner as XCX; repo created 2026-11-02, MIT, 105★, 3 forks; history = XCX's first commits, then 86 by jmars125 (+ XCX's contributors). Built with Claude Code.

**Network:** none (DLSS is bundled, not downloaded).

**Your dump:** the XCI base is fine; **Updatev65536 (1.0.1) is not enough. You need the 2.2.1 update, v720896.**

---

### Overall

- **xc2:** low. Add it. CI-built and artifact-verified, no network. It is the agreed successor of jmars125's deleted xc2-recomp. Early: it plays through the opening battle.
- **xcx:** low. Add it with the defaults (no `releaseTag`, `prerelease` false): `/releases/latest` gives the newest stable, and every `-test` build is a prerelease with a non-matching asset name. Only network: the opt-out DLSS download on RTX GPUs, which is hash-pinned.
- **xc3r:** low. Add it. It auto-releases on every merge, so it will update often. The user has the base but **needs update 2.2.1 (v720896)**, not v65536.
- **All three** need NSP/XCI + an update NSP + `prod.keys`, run a one-time `<X>-Setup.exe` that compiles the game into an install folder (use `<game folder>\game`), and keep saves in `game\profile`.
- **Launcher quirk (pre-existing):** the `xcde` (XC1 DE, Eden) entry's name words `xenoblade chronicles definitive edition` would also fit an "Xenoblade Chronicles X Definitive Edition" file name, because `x` isn't a sequel word. NSP title ids are read first, so it only matters for XCI files.

---

## Part: Group 18d audit: TotK alternatives (ultratears, weeping), smo, eow, smbw

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`; they were listed, extracted with Windows `tar.exe` (and 7-Zip, only to read the official LLVM MSI used as a reference), hashed and read with read-only scripts. Every release asset I downloaded matched GitHub's digest (or, for GitLab, the hash in the release notes).

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| totk-ultratears | **Low–medium** | hand-uploaded (only CI is an AI issue moderator) | no (Python PSF-signed) | launcher: GitHub release list at every start (opt-out); the game: none | asks; SHA-256 against GitHub's digest | written; **don't add** (nothing over `totk`) |
| totk-weeping | **Medium** | hand-built Setup, no CI | no (FFX AMD-signed, XeSS Intel-signed) | Setup downloads ~10 pinned items + a git clone; the game's launcher checks GitHub daily | **silent** when the update keeps the game key; asks otherwise | written; the only alternative worth offering, with mitigations |
| smo | n/a (no release) | — | — | — | — | written for Coz-0/smo-recomp; see Power Moon Recomp |
| eow | n/a (no Windows build) | hand-uploaded Android/macOS only | — | — | — | written, waits for a Windows asset |
| smbw | **Medium** | hand-built builder exe, no CI | no | setup installs VS Build Tools, .NET SDK, Git, Python, Vulkan SDK via winget; Ryubing source via git | none | written (SuperWonders) |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any download or extracted folder (12 folders).

---

### 1. totk-ultratears: kuraeow/ultratears v0.3.1

**Verdict: low–medium. Don't add as a TotK alternative.** Clean package and clean integration, but it brings nothing `totk` (TotK Recomp v0.4.0) lacks: the same game version (1.4.3 only), fewer features (no mods, no cheats, no DLSS, no mouse), open AMD rendering issues, and no Windows release since 2026-11-03.

**Releases.** v0.1.0-beta (2026-10-25, pre), v0.2.0, v0.3.0, **v0.3.1 (2026-11-03 07:59)**, all uploaded by kuraeow. Assets: `UltraTears-0.3.1-windows-x86_64.zip` (156,711,007 B, SHA-256 `0be653ef…c2f11`, = GitHub digest) and `UltraTears.AppImage`.

**What it needs**
- **TotK (title `0100F2C0115B6000`) with update 1.4.3 applied, as plain `exefs\` + `romfs\` folders** (about 304,000 files, 16 GB). `tools/setup.py` checks each ExeFS file's SHA-256 against 1.4.3 and the RomFS content; NSP/XCI/NSZ/NCA are refused; no keys. Base 1.0.0 and other updates are refused. Firmware fonts are copied if a `sysdata\fonts` folder is in the dump.
- **Handover:** `UltraTears Launcher.exe` (SDL3 + ImGui window): pick the dump folder, press **Prepare the game** (about 30 min): it packs the data into `data\`, lifts and compiles `UltraTears.exe` into the package folder itself (objects in `build\`), writes `ultratears.cfg`, then **Play**. Optionally exports `UltraTears-SteamDeck.tar` (~28 GB). `--play` exists only for the Linux AppImage.
- **Where things live** (all in the package folder): `UltraTears.exe`, `data\` (exefs, romfs pack, shaders, textures, fonts), `build\`, `userdata\` (saves), `ultratears.cfg` (game settings), `ultratears-launcher.ini` (launcher settings, `updates=off`), `ultratears.log`, `ultratears-setup.log`, `diag\`. No registry, no AppData. No mods folder.
- **Requirements:** Windows 10/11, Vulkan 1.3, 16 GB RAM, 4 GB VRAM, ~40 GB free. AMD: issue #38 (RX 6750 texture corruption) and others open.

**Provenance**
- `kuraeow` (Product Designer, account 2021-02, 7 repos). Repo created 2026-10-25, GPL-3.0, 855★ / 46 forks, **one contributor (240 commits)**, mostly AI-written by its own description of the process. Lifter from LAS Recomp, shader translator `totk_xlate` (MacNativeGames) around Ryujinx 1.3.2, FSR1 shader from totk-pc-recomp.
- **No build CI** (workflows: an "AI Moderator" for issues, CodeQL, Dependabot). The zip is hand-uploaded. `VERSION.txt` says commit `c741e9b`; the tag `v0.3.1` points at the merge `57bf619`, whose tree equals `c741e9b` (compare: 0 files).
- **Sources:** all 195 shipped files under `src\`, `tools\`, `third_party\` plus README/LICENSE equal `c741e9b` (CRLF aside); the only difference is `tools\archive-version.txt` (git `export-subst` placeholder vs. its expansion).

**What's in the zip** (2,426 files, 435 MB extracted)
- `deps\clang64\` (17 binaries + headers/libs): **byte-identical to the 23 MSYS2 CLANG64 packages pinned in `tools/deps.json`** (clang/lld/llvm 23.1.3, SDL3 3.4.18, opus, libvpx, zstd, libiconv, zlib, xz, libffi, libxml2, ninja, vulkan-headers), each package re-downloaded and matched to its pinned SHA-256.
- `deps\python\`: python.org 3.14.5 NuGet package (pin matched; PSF-signed), lz4 4.4.5 and unicorn 2.1.4 byte-identical to their PyPI wheels; **capstone is 5.0.9, not the 5.0.7 in deps.json**, but its DLL is byte-identical to PyPI's 5.0.9 wheel.
- `deps\shaders\ultrs-shaders.exe` (78 MB, unsigned): self-contained .NET publish of the shader translator; not reproduced.
- `UltraTears Launcher.exe` (6.9 MB, unsigned): imports WinHTTP and BCrypt; URLs only `api.github.com/repos/`, the repo and its releases page.

**Network**
- **Launcher:** at every start, in the background, `GET https://api.github.com/repos/kuraeow/ultratears/releases?per_page=10` (on by default; `updates=off` in `ultratears-launcher.ini` turns it off). A newer release is only offered; on click it downloads the zip into `update\`, checks size and GitHub's SHA-256 digest, and `tools/apply_update.py` lays it over the package keeping `data`, `build`, `userdata`, `diag`, `update`. The digest comes from the same uploader, so it proves integrity, not authorship.
- **Setup from the release package:** none (`deps\installed.json` marks every tool "package"; `deps_install.py` only runs for source builds).
- **Game runtime:** no socket/HTTP code in the sources.

**Game data:** none in the zip. `UltraTears.exe`, `data\` and `build\` are made from the dump in the package folder, so the entry needs `archive:false`.

**Couldn't verify:** `ultrs-shaders.exe` and `UltraTears Launcher.exe` against source (hand-built); gameplay.

---

### 2. totk-weeping: daniel-madrid-07/weeping-of-the-empire v0.1.10.1

**Verdict: medium. The only TotK alternative worth offering, and only for players who want 1.0.0 or its PC extras; add it only with the mitigations below.** Its downloads are all pinned and checked, and everything I could compare is genuine, but the Setup is hand-built, the toolchain largely comes from its own release assets, its game launcher updates itself **without asking** when the game key doesn't change, and it installs outside its folder (registry, shortcuts, an Uninstall entry, junctions, AppData).

**Releases.** Frequent (v0.1.6.1 on 11-01 through **v0.1.10.1 on 2026-11-08 02:59**), plus `linux-test-*` prereleases. v0.1.10.1 assets: `Weeping-of-the-Empire-Setup-v0.1.10.1.exe` (265,728 B, SHA-256 `ded84d08…e552`), `update.json` (`{"tag":"v0.1.10.1","same_key_as":[]}`), `precompile_extra.bin`. The Setup exe name carries the version.

**What it needs**
- **TotK base 1.0.0** (title `0100F2C0115B6000`) as `.nsp`/`.xci`/`.nsz`/`.xcz` **plus `prod.keys`**, or an unencrypted `.nup` (no keys). **1.4.3 is a beta:** add the 1.4.3 update dump in "Update (optional)"; it builds a second game in its own folder with its own saves (copied once from 1.0.0) and fewer PC features. 1.1.x–1.2.1 are not supported. Saves from later versions are converted to 1.0.0 on import. Optional firmware for CJK fonts.
- **The dump stays in use:** since v0.1.8 the game reads data straight from the dump (moving it makes the game ask again), unless the dump is on removable/network storage or "Copy the game files" is ticked (+17 GB).
- **Handover:** the Setup window (WinForms, .NET Framework 4): pick dump, keys, optional update/firmware, install folder (default `<largest drive>:\WeepingOfTheEmpire`), press **Install** (30–60 min, ~15 GB; ~50 GB with 1.4.3). CLI flags exist: `--install-to=DIR --accept-terms --auto --hidden --no-shortcut --play --lang=xx`. `Setup --play` starts the newest installed game (from the registry's `Launcher` value) and exits.
- **What Setup does outside the install folder:** `HKCU\Software\Weeping of the Empire` (InstallDir, Dump, Keys, Update, Firmware paths, Tag, Launcher, AcceptedTerms), an Uninstall entry under `HKCU\…\CurrentVersion\Uninstall\WeepingOfTheEmpire`, two desktop shortcuts (unless `--no-shortcut`), and, for a folder whose path is not plain ASCII ≤ 48 chars, a junction `C:\ProgramData\WeepingOfTheEmpire\j<hash>` (or `C:\WeepingOfTheEmpire\…`) to it.
- **Where things live:** the game: `<install>\game\TotK-PC-<date>-<time>-<commit>\TotK Launcher.exe` (dated folder; 1.4.3 in a `-v143` folder); tools in `<install>\tools`. Saves `%APPDATA%\nxrecomp\TotK-engine\userdata\save` (+ `backups\`), settings `%APPDATA%\nxrecomp\TotK-engine\settings.ini`, logs `%LOCALAPPDATA%\nxrecomp\TotK-engine\logs\totk-*.log` (+ `launcher.log`, `crashes\`). Mods in `mods\` beside the game launcher or `%APPDATA%\nxrecomp\TotK-engine\mods` (`mods-v143` for 1.4.3). The install holds a key derived from your keys: don't share it.
- **Requirements:** Windows 10/11, SSE4.2 (AVX2 build preferred), Vulkan 1.3, 8–16 GB RAM, NTFS. Measured only on the developer's Ryzen 9800X3D + RTX 5080; AMD only on the 9800X3D's iGPU (13–31 fps); dedicated AMD/Intel cards unmeasured.

**Provenance**
- `daniel-madrid-07` ("Just another dev", account 2025-09-22, 2 repos). Repo created 2026-10-30, MIT, 314★ / 15 forks, 49 open issues, **22 commits, all one author** (public history is one squashed commit per release). "Most of the code was written by AI coding agents directed by one developer." Engine from Muhammad1259-sigma/totk-recomp (NVN layer from LAS Recomp), tools/patches from MacNativeGames, pacing after Savage Wind Recomp.
- **No CI.** The Setup is compiled locally by `tools/builder/gui/make_setup.py` with csc from `Builder.cs`. Its user strings embed the tag `v0.1.10.1`, commit `8c61da9` (= the tag's commit) and exactly the four pins in the source (below). Not reproducible from here.

**What the 260 KB Setup downloads** (`Fetch` in Builder.cs, then `builder.py`/`toolchain.py` from the clone; each SHA-256-checked, resumable)
1. Python 3.13.14 NuGet package from `api.nuget.org` (pinned `9ac15cfa…e16c`).
2. MinGit 2.56.0.4 from git-for-windows' GitHub (pinned `e3bf7835…a877` = GitHub's digest for that asset).
3. **`git clone` of `github.com/daniel-madrid-07/weeping-of-the-empire` at the Setup's tag**; the build runs the Python in that clone. (Integrity rests on the tag; the Setup also carries the commit.)
4. `setup-llvm.zip` (v0.1.7 asset, 80.9 MB): clang, lld-link, llvm-lib, llvm-profdata, llvm-rc + clang headers. **All five exes are byte-identical to the official `LLVM-23.1.1-win64.msi` from llvm/llvm-project** (MSI digest `11af43ba…0984`).
5. `setup-vulkan-sdk.zip` (v0.1.7, 13 MB): Vulkan headers, `vulkan-1.lib`, `shaderc_combined.lib` (static, linked into the game). **Not verified** against LunarG's SDK.
6. PyPI wheels with `pip --require-hashes` (`wheels-setup.txt`, `wheels-venv.txt`).
7. **Only if no Visual Studio C++ is installed:** MSVC 14.44 CRT/STL and Windows SDK 10.0.26100 from Microsoft's VS channel (`aka.ms/vs/17/release/channel`), after Setup asks the user to accept Microsoft's terms.
8. **The "optimisation profile":** `855fd396bdf75b97.profdata` (v0.1.5 asset, 56 MB, LLVM indexed profile) + `855fd396bdf75b97.json`. It holds branch counts for 292,210 functions; the names are address-derived (`?f_1b4d760@@…`, `?s_14fba4@@…`, `s_imp_*`) plus runtime names, **no game symbols, code or data**. The JSON records the hashes of the developer's lifted `main.bin`/`sdk.bin` it was trained on. It only steers optimisation (cold functions at -O1); `--no-pgo` skips it, 1.4.3 builds don't use it.
9. Shader seeds `precompile.bin` (v0.1.8, 5.9 MB) and `precompile_extra.bin` (v0.1.10.1, 364 KB): format `TPC1`, compress to 5 %, no SPIR-V or text: hash/render-state lists as LEGAL.md says.
10. `setup-ffx.zip` (`amd_fidelityfx_vk.dll`, **AMD-signed**), `setup-xess.zip` (`libxess.dll`, **Intel-signed**), and on RTX GPUs DLSS DLLs from `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.1/` (hash-pinned in `tools/engine/build.py`).
- Also: Setup asks `api.github.com/…/releases/latest` once per window to say a newer Setup exists (nothing fetched).

**Network after install**
- **Game launcher auto-update** (`engine/launcher/win/launcher.c` + `autoupdate.c`, WinHTTP): at start, at most once per 20 h, `GET api.github.com/repos/daniel-madrid-07/weeping-of-the-empire/releases/latest` and its `update.json`. If a newer, non-draft, **immutable** release exists, it downloads that release's Setup exe, checks it against GitHub's SHA-256 digest, and **runs it headless on the install folder. When `update.json` lists the installed tag in `same_key_as` (a runtime-only update), it does this without asking**; a full rebuild asks (now / next time / skip). On by default; off with F10 > Automatic updates (`settings.ini` `launcher.auto_update = 0`) or `NXR_UPDATE_DISABLE=1` in the environment.
- Mod code patches trigger a local rebuild with Setup's tools (no download). No telemetry found; Reddit/Discussions links only.

**Game data:** none in any asset. The installed game folders hold recompiled game code (and a 17 GB data copy if chosen): `archive:false`.

**Couldn't verify:** the Setup exe against `Builder.cs` (no reproducible build); `setup-vulkan-sdk.zip` against LunarG; that the clone at the tag matches what the release builds (it is what Setup fetches); gameplay.

#### TotK: is either worth offering beside `totk`?

| | totk (valentderah/totk-pc-recomp v0.4.0) | ultratears v0.3.1 | weeping v0.1.10.1 |
|---|---|---|---|
| Game versions | 1.1.0, 1.2.1, **1.4.3** | **1.4.3 only** | **1.0.0**; 1.4.3 beta |
| Dump | NSP/XCI(+NSZ/XCZ) + prod.keys | exefs+romfs folders, no keys | NSP/XCI/NSZ/XCZ + keys, or .nup |
| Features | 60–144+ fps, DLSS/DLAA, FSR1, ultrawide, KB+mouse, gyro, mods, HD packs, cheats, Linux | FSR1, Steam Deck tar export; no mods, no mouse yet | 30–240 fps, DLSS + DLSS FG, FSR 3.1 + FG, XeSS, ultrawide/48:9, HDR/VRR, KB+mouse glyphs, mods, cheats, save import/downgrade |
| AMD | works (tips for RX; RX 9070 XT numbers in README) | open AMD corruption issues | fixes in, dedicated cards unmeasured |
| Activity | 6.4k★, 40 contributors, releases daily | 1 dev, last release 11-03 | 1 dev, releases every 1–2 days |
| Integration | zip, fixed exe, all in folder | zip, fixed exe, all in folder | versioned Setup exe, registry, shortcuts, AppData, dated game folder, self-updates |
| Risk | low–medium (group 14) | low–medium | medium |

**Recommendation: offer at most `totk-weeping`, and only because it is the one way to play base-game 1.0.0 and has the richest PC options (240 fps, frame generation, XeSS).** UltraTears plays the same 1.4.3 that `totk` already covers, with fewer features, so it adds nothing. If the user doesn't care about 1.0.0, add neither.

Mitigations the proposed entry carries: `env NXR_UPDATE_DISABLE=1` (the game's silent updater stays off when started through the launcher), `--no-shortcut` (no desktop shortcuts that bypass it), install into the game folder, `archive:false`. Updates are then: the launcher downloads the new Setup exe, the user runs it once (afterUpdate text).

---

### 3. smo: Coz-0/smo-recomp (no release), and the other SMO ports

**Coz-0/smo-recomp:** GPL-3.0, created 2026-10-16, 81★, **no releases, no CI, last push 2026-10-28**. Source-only build needing LLVM/clang 9.0.0, VS 2019 Build Tools 16.11 + Windows SDK 10.0.19041, Vulkan SDK 1.4, SDL3 3.4.18, WebView2 SDK and Python 3.13. Wants SMO **1.4.1** (program + update, RomFS with the update applied, the update's control data) as decrypted folders, no keys. Status: Cap→Cascade Kingdom played by hand, every stage boots in stress tests, 60 fps on an RTX 4090. Based on ssbu-recomp. Coz-0 (account 2023-02, 1 repo) now commits to toby-sym/smo2pc instead (46 of its 100 latest commits).

**Other SMO recomps with Windows downloads**
- **toby-sym/smo2pc v0.1.0** (prerelease, 2026-11-10 21:06, CI-built by `Release v0.1.0` workflow run 42901232698 on `bae66c8`; 1★, 2 downloads): the continuation of smo-recomp. `SMO2PC-0.1.0-windows-builder.zip` (67 MB, = its `.sha256` file and GitHub's digest) holds one 164 MB unsigned `Smo2pc.Builder.exe` with the source embedded. It takes **NSP/XCI + prod.keys + the 1.4.1 update** and still needs the user to install LLVM 9, VS C++ Build Tools, Windows SDK, Vulkan SDK, SDL3 and a .NET 8 SDK. A developer tool, not yet a player release. Not audited further.
- **Power Moon Recomp (gitlab.com/zzzarathustra-dev/power-moon-recomp) v0.2.1** (2026-11-04; 142★, 17 forks, one GitLab user, created 2026-11-01): **SMO 1.0.0, "playable from start to finish"** on Windows and Linux. `Power Moon Recomp-0.2.1-windows.zip` (85.5 MB, SHA-256 `b14f6b7a…7f44`, = the release notes) bundles Zig, a PSF-signed Python 3.12 with capstone/unicorn, FFmpeg, shaderc and SDL3; the game is compiled locally on first start (`PowerMoonRecomp.exe`, picks exefs+romfs, ~6 GB copied beside it). `PowerMoonRecomp.exe` has no network imports or URLs. Hand-uploaded to GitLab (pipelines not public). **This is the best SMO port, but the launcher can't follow GitLab releases** (`source` supports Forgejo, a JSON feed or Dolphin only). Shallow check only; the bundled Zig/FFmpeg/shaderc were not compared with upstream.
- Others found are not Windows players: deadlynch/power-moon-recomp-k10 (Linux AppImage for K10 CPUs), nepotira/smo-recomp-android (APK), retroodyssey/OdysseyRecomp-Platform-Harness (.rar "harness", unvetted), nmqx/smo-recomp and elad12390 (no releases).

**Verdict:** nothing addable today. The `smo` entry below tracks Coz-0/smo-recomp so it picks a release up if one appears; Power Moon Recomp should replace it once the launcher can read GitLab releases.

---

### 4. eow: Nycolazs/EoWRecomp alpha_1

**No Windows build.** `alpha_1` (prerelease, 2026-10-21) has only `EoWRecomp-alpha_1-Android-arm64.apk`, `EoWRecomp-alpha_1-macOS-arm64.zip` and `SHA256SUMS.txt`; by its own words "the start screen and the game setup, not the game yet". The Windows build is cross-compiled from Linux and "untested"; the game reaches its opening and first scene only on Linux. Last push 2026-10-21, 31 commits by Nycolazs (account 2018), LAS Recomp base, MIT (GitHub shows NOASSERTION), AI-written. Needs **EoW v1.0.0, no update (title `01008CF01BAAC000`) as NSP/XCI + prod.keys**; data is read from the package in place, code recompiled locally with bundled Zig. **Davidvalley/EoWRecomp** ("Playable Windows build", account and repo created 2026-11-03, 0★, no releases) is the only other one; it has nothing to download. No audit of binaries was possible. The entry waits for a Windows asset.

---

### 5. smbw: vfjoo888/SuperWonders v0.1.0 vs the BelmanteGu code

**Verdict: medium. SuperWonders is the only Wonder port with a Windows download; prefer it to BluetufieBugado's (no releases), but it is a preview that only reached the tutorial.**

**The three repos are one codebase.** BelmanteGu/SuperMarioWonderRecomp is **gone (404)**; BelmanteGu (account 2023) still exists. BluetufieBugado/SuperMarioWonderRecomp (account 2026-02) is a copy that became the network root (53 forks, all 100 visible commits by BelmanteGu, last 2026-10-16, no releases): macOS reference, Windows (RTX 3050/Intel) and Android, from source. **vfjoo888/SuperWonders** (account 2026-01-04, 1 repo; repo created 2026-11-09, MIT, 42★) starts with one squashed "Initialize" commit of the same code: its `LICENSE` says "Copyright (c) 2026 BelmanteGu", `dev.ps1` calls itself "SwitchGamesRecomp", the Android package is `io.github.belmantegu.wonderrecomp`, yet its README says it "started from the DKB/TOTK recompilation framework". The license is kept; the credit is not.

**Release.** `SuperWonders-builder.zip` (958,048 B, SHA-256 `044b09da…291b3c`, = digest), prerelease, hand-uploaded, no CI. Contents: the source (recomp, runtime, tools, docs) plus a **hand-built, unsigned `WonderBuilder.exe` (162 KB) + `WonderBuilder.dll` (40 KB)**, framework-dependent .NET 10 WinForms; its strings match `tools/wonder_builder/Program.cs` (no URLs).

**What it needs / does**
- **Super Mario Bros. Wonder 1.0.0 (title `010015100B514000`) as extracted `exefs\` and `romfs\` folders**; no keys.
- `Start WonderBuilder.cmd` runs PowerShell with `-ExecutionPolicy Bypass`; if .NET Desktop Runtime 10 is missing it runs `winget install Microsoft.DotNet.DesktopRuntime.10 --interactive`.
- **Install prerequisites** (`setup_wonder_builder.ps1`) installs **system-wide via winget (UAC prompts): VS 2022 Build Tools, .NET SDK 10, Git, Python 3.12, Vulkan SDK**; `pip install capstone lz4 zstandard fonttools` (**unpinned**); fetches Ryubing's shader source at pinned commit `a82350bb…` from third-party mirrors (`github.com/Leuconoe/Ryubing`, `codeberg.org/Software_arch/Ryubing`; the commit hash pins the content). CMake fetches SDL3 3.4.18 with a SHA-256.
- The GUI builds into an output folder (default `Documents\Wonder Recompiled`): `wonder.exe` plus a `data\` copy including the RomFS. Saves `data\user\save`, settings `data\pc-settings.ini`. Caches stay in the package's `private\wonder`.
- Runtime networking is stubbed offline (`hle_net.cpp`); no socket/HTTP code.
- Tested only in the tutorial on an RTX 5060 Ti; AMD/Intel untested.

**Couldn't verify:** the builder exe against source; anything the winget installers do.

---

### Overall

- **totk-ultratears:** low–medium, cleanly built from verifiable parts, but **don't add**: same 1.4.3 as `totk`, fewer features.
- **totk-weeping:** medium. **The one alternative worth offering**, for 1.0.0 and its 240 fps / frame-generation / XeSS options, with the updater disabled through the entry's env and no shortcuts. Otherwise skip both.
- **smo:** no Windows player release from Coz-0; smo2pc is a dev builder; **Power Moon Recomp (GitLab) is the real candidate** once the launcher reads GitLab.
- **eow:** no Windows build anywhere; entry waits.
- **smbw:** SuperWonders (medium; system-wide dev-tool installs, unsigned hand-built builder, misattributed BelmanteGu code) over BluetufieBugado (no release).

---

## Part: Group 18e audit: hwaoi-s2 (Switch 2), swsh, hwde (blocker-3 replaces sonsegajp), no hwaoc

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-hwaoi-s2\`, `audit-swsh\` and `audit-hwde-blocker3\`. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts (`<scratchpad>\audit-18e-scripts\`).

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| hwaoi-s2 | **Low–medium** (hand-uploaded, new account, alpha) | Alano6678 by hand; no build CI | no (Python PSF-signed, .NET Microsoft-signed) | **none** | none | proposed |
| swsh | **Low** (security); a one-release preview | raulzrrs by hand; no CI | no | **none** | none | proposed |
| hwde | **Low**; **replaces the current `hwde`** | GitHub Actions from the tag (zip = artifact) | no | Setup only: nine pinned tool downloads on Install (asks first); box art on Add to Steam | none | proposed (same slug, new repo) |
| hwaoc | nothing to add | n/a | n/a | n/a | n/a | none |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the six folders: each project's download and its extracted files.

**The user's dumps.** `a ROM folder` holds no Hyrule Warriors and no Pokémon Sword/Shield file, and `switch2\` holds only the Ocarina of Time `.nup`. The user owns none of the dumps these three ports need. `prod.keys` is there for HWDER.

**What changed since group 8.** `sonsegajp/HWDER` (the repo the `hwde` entry tracks) now returns **404** on the API and the web (a plain 404, not a DMCA 451), and it is no longer in sonsegajp's repo list. The installed `hwde` tile (v0.1.1) can never update again.

---

### 1. hwaoi-s2: Alano6678/hwaoi-recomp v0.1.0-alpha.5

**Verdict: low–medium. Add it, as an early alpha.** The release is a 200 MB "compiler" zip that builds the game on your PC from your own `.nup`. It is uploaded by hand by a four-month-old account and nothing is signed. Against that: its manifest hashes all hold, every shipped source file equals the tagged commit, the whole toolchain is byte-identical to official files, and neither the compiler nor the game has network code. As a game it reaches the first combat and no further.

**Releases.** v0.1.0-alpha.1 (2026-11-08) and **v0.1.0-alpha.5 (2026-11-09 12:12)**, both prereleases, both uploaded by `Alano6678`. Assets: `HWAoI-Compiler-Windows-x64.zip` (210,042,982 bytes, SHA-256 `44caf98e…5e235e`, equal to GitHub's digest, the `.sha256` asset and the release notes) and that `.sha256` file. There is no stable release, so the entry needs `prerelease: true`.

**What it needs**
- **Hyrule Warriors: Age of Imprisonment, title `04003F40232DE000`, update v196608** ("NCM 196608"; the project does not know the display version). `config\games\hwaoi-update-196608.json` pins the SHA-256 of `main` (`4c33cfd4…e604c3`), `rtld`, `sdk`, `subsdk0` and `main.npdm`, and the whole RomFS inventory (2,153 files, by path, size and content). Any other build is refused before extraction.
- **As one `.nup` only.** Either base + update, or (new in alpha.5) a complete standalone update without a base record. A partial update without its base is refused, and so is a `.nup` with DLC/add-on packages. **No keys; NSP/XCI and exefs/romfs folders are not read.** It is one worldwide title, so a US dump fits.
- **Handover:** `HWAoI-Compiler.exe` (a 69 KB C stub that starts `python\pythonw.exe source\compiler\gui.py`). In the window you Browse to the `.nup` and to an output folder, then press **Compile / update**. The output must be outside the compiler folder; picking a parent folder makes `<parent>\HWAoI-Game`. The window takes no dump or output arguments on its command line.
- **What Compile does** (`source\compiler\backend.py`, six steps): check the bundle's hashes and the dump's identity; extract and hash the ExeFS; prepare the game's resource cache from the `.nup`; lift the three modules to C; compile and link `hwaoi.exe` with the bundled llvm-mingw and ninja; install the shader translator and write `hwaoi.ini`. It needs 20 GiB free. The author measured about 66 s of generation and 347 s of compiling. It never changes the `.nup`, and a second run reuses verified stages.
- **Playing:** **Open compiled game** in the same window. It re-hashes the bundle and the `.nup`, then starts `hwaoi.exe --play-experimental` with about 20 `HWAOI_*` variables (ExeFS path, save folder, zlib, translator). So `hwaoi.exe` can't simply be started by itself, and the window does not remember the output folder between runs: you Browse to it each time. There is a CLI (`python\python.exe -E -s source\compiler\backend.py launch --bundle … --output …`), but it is a console program (`pythonw` crashes on its `sys.stdout.reconfigure`), so the entry opens the window instead.
- **Where things live** (output folder, e.g. `%USERPROFILE%\Games\HWAoI-Game`): `hwaoi-compiler.json` (state), `compiler.log`, `work\build\hwaoi196608\` (`hwaoi.exe`, `hwaoi.ini`, `zlib1.dll`, the translator), `work\game\` (ExeFS and RomFS cache), `work\generated\`, `work\saves\hwaoi196608\` (saves), `work\reports\interactive-<time>\` (`stdout.log`, `stderr.log`, `launch.json` for each run), `work\backups\`. Nothing is written into the compiler folder. No mods folder.
- **Requirements:** Windows 10/11 x64, AVX2, Vulkan, 32 GiB RAM recommended, 20 GiB free. 1080p/60 is the only tested setting; other frame rates change the game speed and higher resolutions are unstable.

**Provenance**
- Owner `Alano6678` ("Ksora25"), an account from 2026-07-16 with 5 repos and 2 followers (the others: a Rust rewrite of a BotW tool, a BotW mod port, a UKMM fork, a Telegram module). The repo was created 2026-11-05 under GPL-3.0. It has 14 commits by one author, 39 stars, 1 fork and 8 issues from 5 people (two of them the "no base package" error alpha.5 answers).
- It is **DKB Recomp carried over**: `config\upstream.json` pins `Lucas-blip-png/dkb-pc-recomp` at `42fcd9d` (781 files imported 2026-11-05), which is itself TotK Recomp's code. An `AGENTS.md` written for coding agents shows it is AI-assisted; the commits carry no co-author trailers.
- **CI:** one workflow, "Content guard", which only runs `tools\check_content.py` (no game files in the repo). **Nothing builds the release.** The zip is assembled on the author's PC by `tools\package_hwaoi_compiler.py` from `F:\Python`, `F:\llvm-mingw`, `F:\TotKDependencies`, `F:\Ninja`, `F:\GCC\ucrt64` and `F:\DotNet`, and uploaded by hand. That script refuses a dirty checkout and records the commit: `bundle.json` says `source_revision d5c9ad1…`, which is the commit tagged v0.1.0-alpha.5.

**What's in the zip** (9,752 files, 711 MB)
- **`bundle.json`** lists the SHA-256 of the other 9,751 files. All 9,751 match, and nothing is unlisted. The compiler checks them itself before building and before launching.
- **`source\`** (869 files: compiler, config, recomp, runtime, tools, tests): **all 869 equal the v0.1.0-alpha.5 tag** (CRLF aside). The tag's other 63 files (docs, `.github`) are not shipped.
- **`llvm\`** (5,503 files, 487 MB): **every file is byte-identical to mstorsjo's official `llvm-mingw-20261020-ucrt-x86_64.zip`** (the bin, include, lib and x86_64 parts of it).
- **`python\`** (Python 3.12.10 with Tcl/Tk): the core is PSF-signed, and all 638 files it shares with the official NuGet `python 3.12.10` package are identical to it. `numpy 2.5.4`, `lz4 4.4.5` and `zstandard 0.25.0` are **byte-identical to the PyPI cp312 wheels** (965 files; only `RECORD`/`INSTALLER`/`REQUESTED` differ). No `.pth` or sitecustomize hooks. Not matched: the Tcl/Tk tree (not in the NuGet package; its DLLs are PSF-signed except `tix84.dll` and `nmakehlp.exe`).
- **`deps\`**: all 161 headers and libraries are identical to DKB-Setup 0.2.0's `runtime\deps` (group 17: the pinned MSYS2 and SDL packages); `SDL3.dll` and `libopus-0.dll` equal DKB's (official SDL3 3.4.18, MSYS2 opus).
- **`bin\ninja.exe`** equals DKB's (official ninja 1.13.2). **`bin\zlib1.dll`** is byte-identical to MSYS2's `mingw-w64-ucrt-x86_64-zlib-1.3.2-3`.
- **`translator\`** (.NET 10.0.14, self-contained): 241 files are validly signed (Microsoft's .NET runtime, and Humanizer by the .NET Foundation). **Unsigned and not matched to a public build:** `totk_xlate.exe`/`.dll` (the shader translator, built on the author's PC from `tools\xlate` and the vendored Ryujinx source), `Ryujinx.Common.dll`, `Ryujinx.Graphics.Shader.dll` and `Spv.Generator.dll`. `Gommon.dll` and `MsgPack.dll` are byte-identical to the copies in Recompia 0.9.0. None imports a native network API; `Ryujinx.Common.dll` carries Ryubing's own URL constants (its wiki, an NFC tag list), which the translator has no reason to call. DKB ships this translator as one NativeAOT exe built in CI; here it is the framework build.
- **`HWAoI-Compiler.exe`**: unsigned, compiled 19 seconds after the tagged commit. Its imports are exactly what `compiler\launcher.c` uses: `CreateProcessW`, `GetModuleFileNameW`, `MessageBoxW` and the CRT. No URLs.
- No packers. No game data: `bundle.json` says `game_content_included: false`, and `check_content.py` scans the folder before the manifest is written.

**Network: none on Windows.**
- The compiler window and `backend.py` import no network module. The only network code in the shipped Python is in scripts the build path never runs with this bundle: `build_game.py`'s VMA header fetch (skipped, because `deps\include\vma\vk_mem_alloc.h` is bundled and required by the manifest check), and the maintainer's `make_release.py` and `package_hwaoi_compiler.py`.
- The game's link line (`LLVM_LINK_LIBS`) has no `ws2_32` or `winhttp`, and the runtime sources have no Winsock, WinHTTP, WinINet or Discord pipe. There is no DLSS download (DKB's profile had none either).
- No update check, no telemetry, no crash upload. Logs stay in the output folder.

**Updater:** none. A new compiler zip rebuilds an existing output in place (Compile / update on the same folder).

**Game data:** none in the zip. `hwaoi.exe`, the generated C and the RomFS cache are built into the output folder, which must be outside the compiler folder, so the launcher's install never holds game code and `archive` stays at its default.

**Couldn't verify:** the translator's five unsigned managed DLLs against source; the Tcl/Tk tree against python.org's installer; any gameplay; whether a `.nup` from the user's dumper carries v196608 (the check will say).

---

### 2. swsh: raulzrrs/swsh-recomp v0.1.0

**Verdict: low (security). Add it, knowing it is a one-release preview.** It is Let's Go Recomp (entry `letsgo`, group 3) retargeted at Sword/Shield by the same author, with the same package layout. Every third-party binary in it is the same file as in the audited Let's Go install, and it has no network code at all. As a game: one release three weeks ago, tested on one NVIDIA PC through the early game, with 11 open issues that are mostly crashes.

**Releases.** One: **v0.1.0 (2026-10-22 20:50, prerelease)**, uploaded by `raulzrrs`. Asset `SwShRecomp-0.1.0-windows.zip` (88,606,202 bytes, SHA-256 `5878e562…15577f`, equal to GitHub's digest; about 1,000 downloads). Nothing has been pushed since that day. The only release is a prerelease, so the entry needs `prerelease: true`.

**What it needs**
- **Pokémon Sword (title `0100ABF008968000`) with update 1.3.2 applied**, as decrypted, extracted `exefs\` and `romfs\` folders (or `romfs.bin`). Shield (`01008DB008C2C000`) is recognised but **was never tested** (the author has no dump). Any region, cartridge or eShop.
- **Only the title ID is checked** (`runtime\gamesetup.c` reads it from `main.npdm`). Another version is accepted, but 1.3.2 (main build ID `a3b75bcd3311385a`) is what was played, and the 60 fps option exists only for Sword 1.3.2 and 1.0.0.
- **No keys.** NSP/XCI/NSZ/NCA are not read; setup says to extract them first.
- **Expansion Pass:** optional and manual for now: each DLC's RomFS packed into `extracted\aoc\<data id>.bin`.
- **Handover:** `SwShRecomp.exe`, Game page, **Select game folder…** It searches the picked folder up to five levels deep, copies `exefs\` into `extracted\`, builds `extracted\romfs.bin`, runs `lasgen\lasgen.exe` to lift the code and `zig\zig.exe` to compile it: about 40 minutes on a 20-thread CPU, about 18 GB in all. There is no CLI for the folder. The first start then prepares shaders for about 6 minutes (3 GB in `cache\`).
- **Where things live:** all beside the exe: `extracted\` (game files and the built game code), `save-sword\` or `save-shield\`, `larecomp.ini`, `lasrecomp.log`, `cache\`, `mods\<name>\romfs\…`.
- **Requirements:** Windows 10/11, AVX2/FMA/BMI2, Vulkan 1.3, about 5 GB RAM, 18 GB disk. Only an RTX 3080 was tested; an Intel UHD report has invisible text.

**Provenance**
- Owner `raulzrrs` (Raul Santos), an account from 2019-10 with 6 repos and 30 followers; the same author as `letsgo-recomp` (287 stars, v0.7.6 on 2026-11-01, still active). This repo was created 2026-10-22 with its 192-commit history pushed at once (it carries the Let's Go port's history), MIT, 31 stars, 2 forks, one contributor. Commit messages and `docs\agent` notes show AI-assisted work, as in Let's Go.
- **No workflows: the zip is built by `make dist` on the author's PC and uploaded by hand.** `SwShRecomp.exe` was linked at 20:44:52, five minutes before the tagged commit `d8bc2ec` and six before the upload.

**What's in the zip** (117 files, 273 MB)
- The layout is exactly the Makefile's `dist` target. `README.txt` equals `docs\release-README.txt`; `LICENSE*`, the Baloo 2 font and licence, `icon.png` and all six `gamelib-src\` files equal the tag.
- **Every bundled DLL is byte-identical to the Let's Go Recomp install in `recomps\letsgo`** (v0.7.6): SDL3, the five FFmpeg DLLs, `libshaderc_shared`, `libiconv-2`, the three GCC/winpthread runtime DLLs, and all of `lasgen\_internal\` (python312.dll and the PSF-signed modules, capstone, unicorn, lz4).
- Of those, SDL3, shaderc, libiconv, libgcc, libstdc++ and the generator's capstone, unicorn and lz4 are also the same files as in PrimeRecomp v0.0.7, which its audit matched to MSYS2's packages and the PyPI wheels. The FFmpeg DLLs are the author's own decoder-only build (LGPL), unverified here as in Let's Go.
- **`zig\zig.exe` is the official Zig 0.17.0** (same SHA-256 as in ziglang.org's zip), and all 41 `zig\lib` headers equal that zip. The four `zig\rt` libraries (`compiler_rt.lib`, `libmingw32.lib`, `zigc.lib`, `dllcrt2.obj`) are built by the author's Zig for this CPU target, as in the other LAS-family ports; they can't be compared byte for byte.
- **`lasgen\lasgen.exe`** (PyInstaller, Python 3.12, unsigned): 184 modules, the same count as Let's Go's. Third-party: capstone, unicorn, lz4. Project modules: `gen`, `lifter`, `nso`, `patches`, `simd_c`, `analyze`, whose string constants match `tools\*.py` at the tag. No `requests`, `ssl`, `http` or `urllib.request`; only the stdlib's `socket` and `urllib.parse`, pulled in transitively.
- **`SwShRecomp.exe`** (10.6 MB, unsigned): imports kernel32, user32, shell32, winmm, vulkan-1, SDL3, FFmpeg, shaderc and the CRT. **No Winsock, WinHTTP, WinINet or urlmon.** `CreateProcessW` starts lasgen, zig, Windows' `tar.exe` (mod archives) and itself; `ShellExecuteW` opens folders; `LoadLibraryA` loads the game DLL it built. Its only URLs are documentation strings (imgui, msys2, the SMAA papers). No `curl` string: the Let's Go port's waifu2x download and LAS Recomp's update check are not in this build.
- No game data. No packers.

**Network: none.** No update check, no telemetry, no downloads. Online features of the game itself are not implemented.

**Updater:** none. Unzipping a new release over the folder keeps `extracted\`, saves and caches; the launcher's `preserve` does the same.

**Game data:** none in the zip. Setup copies the game and builds its code into `extracted\`, which the entry preserves (as `letsgo` does), so `archive` stays at its default.

**Couldn't verify:** that the exe matches the source (hand-built, no CI); the `zig\rt` libraries; Shield; anything past the early game.

---

### 3. hwde: blocker-3/HWDER v0.3.5 (replaces sonsegajp/HWDER)

**Verdict: low. Add it in place of the current `hwde` entry.** It is the continuation of sonsegajp's HWDER and the only one left online. It is also a better-built release than the one it replaces: where sonsegajp shipped an 86 MB hand-built `hwder.exe` with the recompiled game inside, this ships a game-free setup kit built by GitHub Actions, which compiles the game on your PC from your own NSP. I could tie every part of it to a public source.

**Lineage.** sonsegajp/HWDER (7 commits, deleted) → `PDEYVID/HWDER---mod-pt-br` (a re-upload with 9 Portuguese-menu commits on 2026-10-23, no releases, 3 stars) → `blocker-3/HWDER`, forked from that the same day and now about 385 commits further on (400 in all). Its README says the original is "no longer online". The other forks (Duwang2, vapp13, Sephie12, boybun0154) are untouched copies of blocker-3's.

**Releases.** v0.2.0 and v0.2.2 (hand-uploaded, 2026-10-23/24), then v0.3.0, v0.3.2, v0.3.3, v0.3.4 and **v0.3.5 (2026-11-01 22:58, stable)**, all uploaded by `github-actions[bot]`. Assets: `HWDER-setup-v0.3.5.zip` (13,959,943 bytes, SHA-256 `13e1ba0d…95f0adb`), a native Linux tarball and `SHA256SUMS`.

**What it needs**
- **The base game NSP** (title `0100AE00096EA000`, v0, the Western release), as dumped, without an update merged in, **plus your `prod.keys`**. The same dump the current entry takes.
- **Optional: update 1.0.1** (title `0100AE00096EA800`, v65536) as NSP or NSZ; the game is then built from the updated code. This is new.
- `tools\supported_games.json` pins the SHA-256 of all five code modules for both profiles (base `main` `2bf9bd65…5e029a`; 1.0.1 `main` `6fe1f058…ffde62`). Other versions are refused. XCI is not read.
- **Handover:** `HWDER Setup.exe`, one main button: **Next** (file pickers for the NSP, the keys and the update), **Install** (downloads the build tools after a consent box), **Prepare** (checks the dump, lifts and compiles `hwder.exe`; several minutes and several GB), **Play**. The exe takes `--data <folder>`, `--play` and `--advanced`, but no dump arguments. Paths are remembered in `%LOCALAPPDATA%\HWDER\setup-prefs.json`.
- **Keys:** read where they are by the build tools (PyPI `cryptography`) and by `hwder.exe` on every start (Windows CNG). Only their **path** is stored (`nsp_path`, `keys_path`, `update_path` in `hwder_settings.ini`); the docs and the code agree that keys are never copied. Keep the NSP and keys where you picked them.
- **Where things live** (Data folder, default `%LOCALAPPDATA%\HWDER`): the private tools, the build stages, and `play\` with `hwder.exe`, `hwder_settings.ini`, `hwder.log`, crash dumps (newest 5), `save\`, `mods\`, `cache\`, `pipeline_cache.bin`. The game runs from `play\hwder.exe` without Setup, which is what the entry launches.
- **Requirements:** Windows 10/11 x64, AVX2, Vulkan 1.2, Media Foundation.

**Provenance**
- Owner `blocker-3`: an account created 2026-10-23 19:07, **nine minutes before the fork**, with this one repo and no profile. Contributors: blocker-3 (334 commits), MaxCarritt (56; an account from 2018, the Linux port), `claude` (5), sonsegajp (5). 93 of the last 100 commits carry AI co-author trailers. MIT. 93 stars, 19 issues from 18 people, which read like ordinary bug reports.
- **CI:** `.github\workflows\release.yml` runs on the `v*` tag: synthetic tests, then `tools\release_kit.py` on `windows-2022`, uploads the zip as an artifact, and a third job attaches it to a draft release with `SHA256SUMS`. All actions are pinned to commit SHAs. For v0.3.5 that is run 41359123281 on `444b67c`, the tagged commit. **I downloaded the `hwder-setup` artifact: the zip inside is byte-identical to the release asset**, and the run log prints the same hash. Publishing the draft is the one manual step.

**What's in the zip** (2,315 files, 99 MB)
- **One program: `HWDER Setup.exe`** (1.18 MB, unsigned, C++ built with llvm-mingw from `tools\setup_ui\bootstrap.cpp`). It is **byte-identical to v0.3.4's** (`de76165f…f5fb7e`): it links without a timestamp so an unchanged Setup is the same file in every release. Imports: WinHTTP, `CreateProcessW`, `ShellExecuteW`, job objects, `RegGetValueW` (reads only: Python and Steam locations), common dialogs. Its URLs: `assets.nintendo.com`, `www.steamgriddb.com/api/v2/`, and the repo link in its version info.
- **`source\`**: all 265 project files equal the v0.3.5 tag (CRLF aside); two more are generated (`source-manifest.json`, `version.txt`).
- **`source\third_party\`** (2,042 files): **every file equals the upstream commit the tag's submodules pin** (git blob hashes, CRLF aside): SDL `f5e5f65`, Dear ImGui `ed73ef4`, SPIRV-Headers `86f980c`, Vulkan-Headers `c468508`.
- No compiler, no Python, no DLLs, no game code.

**Network**
1. **Install (Setup, after a consent box).** Nine downloads, each checked against a SHA-256 in `tools\managed_toolchain.json`: python.org's embeddable Python 3.13.16, llvm-mingw 20260908, CMake 3.31.12, ninja 1.13.2 (GitHub releases), and the PyPI wheels cryptography 47.0.0, lz4 4.4.5, cffi 2.0.0, pycparser 3.0 and zstandard 0.25.0. **All nine pins equal upstream's own hashes** (GitHub's asset digests, PyPI's JSON, and the python.org zip I downloaded, whose 30 binaries are PSF- or Microsoft-signed). About 260 MB, into the Data folder, HTTPS only, no admin rights, no PATH or registry change.
2. **Add to Steam (button).** Closes Steam, appends a shortcut to `shortcuts.vdf` (after a backup), fetches box art from `assets.nintendo.com`, or from SteamGridDB if you give your own key, and restarts Steam.
3. **Nothing else.** Setup has no update check. `hwder.exe` links no network library (dbghelp, winmm, bcrypt, Media Foundation, SDL3 static), and the runtime's only shell call opens a folder.

**Things to know**
- **PowerShell window.** Setup runs `powershell -ExecutionPolicy Bypass -File install_private_python.ps1` for Install, Prepare, Check and Play. Since v0.3.4 that console is **visible but minimized** in the taskbar (title "HWDER Setup - Windows PowerShell"). It only appears while Setup is open; the launcher's Play starts `hwder.exe` directly.
- **Antivirus.** Defender's cloud model flagged the v0.3.3 Setup as `Trojan:Win32/Wacatac.B!ml`; the project documents it (`docs\antivirus.md`) and reworked the exe (icon, manifest, stripped, no hidden or suspended child) for v0.3.4. My scan of v0.3.5 found nothing. The shipped scripts contain no Defender exclusions, scheduled tasks, services or autostart entries.

**Updater:** none. A newer kit shows **Update** in Setup, which rebuilds the game and keeps saves and settings.

**Game data:** none in the zip. The game-linked `hwder.exe` is built into `%LOCALAPPDATA%\HWDER\play`, outside the launcher's folder, so the new entry drops the old `"archive": false`.

**Couldn't verify:** who is behind the `blocker-3` account; the Linux tarball's prebuilt SDL3/FFmpeg/libcrypto; gameplay.

#### blocker-3 vs sonsegajp: keep blocker-3

| | hwde now (sonsegajp/HWDER) | blocker-3/HWDER |
|---|---|---|
| Repo | **gone (404)**; v0.1.1 installed, v0.1.2-test2 was the last build audited (group 8) | active to 2026-11-01; 7 releases, v0.3.5 stable |
| What ships | 86 MB `hwder.exe` + PDB **with the recompiled game inside**, hand-built | a 14 MB game-free setup kit; `hwder.exe` is compiled on your PC |
| Provenance | hand-uploaded, no CI, can't be matched to source | CI-built from the tag, artifact = asset, source = tag, pinned tools = upstream |
| Dump | base NSP v0 + prod.keys; no update support | the same, plus optional update 1.0.1 |
| Features | 60 fps, options overlay | 120 fps battles, ultrawide, resolution scale, mods, controller remapping, 2-player co-op, save import, Linux |
| Network | none | Setup downloads its tools once (asks, pinned); the game has none |
| Cost | none: unzip and play | a one-time build with about 260 MB of tools and a few GB in `%LOCALAPPDATA%\HWDER` |

**Migration:** replace the `hwde` entry (same slug). The old folder's `save\` can be imported by choosing its `zmha.bin` on the new build's startup screen; the old `hwder.exe` should not be kept in the launcher's folder, since it holds game code.

---

### 4. hwaoc: no Hyrule Warriors: Age of Calamity recomp exists yet

- `gh search repos` (18 queries: "age of calamity recomp", "hwaoc", "hyrule warriors recomp" and variants), GitHub code search for the title ID `01002B00111A2000`, the two curated lists (`SubmitGame/awesome-decomp-games`, `Carter54git/Greates-Games-Decompilations-List`) and a web search turned up **no Windows recomp of Age of Calamity**, with or without a release.
- The nearest things: `drakolordx7/nxrecomp` lists it as its next game ("Work has not started yet, so there is no code or release", no releases in that repo); `seedds/nxnative` and its forks run it on iPhone/Mac, not Windows; `ly05010419/MacNativeGames` has an analysis note for Mac. Both HWAoI and blocker-3 have an open issue asking for it.
- Nothing to add. Check `drakolordx7/nxrecomp` again later.
- For the Definitive Edition, the only other repo is `PDEYVID/HWDER---mod-pt-br` (no releases), covered above.

---

### Overall

- **hwaoi-s2:** low–medium. Hand-uploaded by a new single-author account, but the manifest, the source and the whole toolchain check out against the tag and the official files, and there is no network code. An early alpha that reaches the first combat. Needs a `.nup` of title `04003F40232DE000` with update v196608.
- **swsh:** low. Same author and same parts as the audited Let's Go Recomp, no network at all. A single preview release with open crash reports. Needs extracted Sword 1.3.2 folders.
- **hwde:** low. Switch the entry to `blocker-3/HWDER`: the old repo is gone, and the new one is CI-built, game-free and verifiable. It needs a one-time setup that downloads pinned tools.
- **hwaoc:** nothing exists.
- **The user owns none of these dumps.**

---

## Part: Group 18f audit: pokesv (KarPur), mp4 (vs linuxopt/mp4-recomp)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-pokesv\` and `<scratchpad>\audit-mp4\`. They were only listed, extracted (Windows `tar.exe`, plus read-only Python scripts that unpack the .NET single-file bundle and its embedded zip), hashed and parsed. Both projects are 9–10 days old.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| pokesv | **Low–medium** (hand-built single exe, unhashed self-update button) | by hand, uploaded by the owner; CI only runs the content check and tests | no (the .NET runtime inside is Microsoft-signed) | first build: about 200 MB of tools from python.org, PyPI, MSYS2 and one header from GitHub, every file size- and SHA-256-pinned; **Update tab** (on click): GitHub API, then the new exe with **no hash check**; game: none | yes: only when you press Check for updates, then Download and install | proposed |
| mp4 | **Low–medium** (hand-built zip with an unverifiable prebuilt runtime library) | by hand, uploaded by the owner; CI only runs the content guard | no (Python PSF-signed) | setup: **one** download, Cisco's OpenH264 DLL, pinned to Cisco's published hash; game: none | none | proposed |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in `audit-pokesv` (the exe, its unpacked bundle, the payload and the source) or in `audit-mp4` (the zip, its 6,281 extracted files and the source).

**The user's dumps.** A name-only listing of `a ROM folder` (no file opened) shows nothing named Scarlet, Violet or Metroid Prime 4 in `switch\` or `switch2\`. The user owns neither dump yet. Both projects need `prod.keys`, like `totk`.

**Alternatives searched.** GitHub repository search for Scarlet/Violet recomp, static recompilation and PC port finds only KarPur. For Metroid Prime 4 it finds exactly the two repos compared in section 2.

---

### 1. pokesv: Grunttanamo/KarPur v0.3.2

**Verdict: low–medium. Add it.** The release is one unsigned 57 MB exe built and uploaded by hand, so the launcher itself and two small tools inside it can't be tied to the source. Everything else checks out: the 697 project files it carries equal the v0.3.2 tag, every download of the first build is pinned by size and SHA-256 to an official host, the keys stay local, and the game it builds has no network code. The one soft spot is the Update tab, which replaces the launcher with whatever the newest GitHub release holds, without a checksum; it only acts on two clicks.

**Releases.** v0.1.0 (2026-11-08), v0.2.0, v0.3.0, v0.3.1, **v0.3.2 (2026-11-10 20:27)**; no prereleases. One asset each, `KarPur-Launcher.exe`, uploaded by `Grunttanamo`. v0.3.2: 56,951,441 bytes, SHA-256 `3b31b611…341ca2d2` (equals GitHub's digest). Its version resource says `0.3.2+d9bff953…`, the commit tagged v0.3.2.

**Scarlet and Violet: both, from one launcher.** `tools/extract.py` and `tools/setup_build.py` know both titles: **Violet `01008F6008C5E000`** and **Scarlet `0100A3D008C5C000`**. The launcher reads which one was built from `build\setup_info.json` and names the shortcut and colours after it. Violet is what the maintainer plays and tests. Scarlet is "works according to community reports": feedback issues #6, #8 and #13 are from Scarlet players, and #13 is an open crash after a few seconds. One install holds one edition.

**What it needs**
- **Base game as `.xci`** (cartridge dump). A base **`.nsp`** (eShop, or an XCI converted from one) is accepted only together with a **firmware folder** (your console's system NCAs, e.g. an emulator's `nand\system\Contents\registered`), because the game's system fonts come from the cartridge image. NSZ/XCZ are not read.
- **Update 4.0.0 as `.nsp`.** It is the only supported update. There is no hash pin up front: the "fps" step compares the patch sites in `main` and stops with "another game version?" when they differ, which is after the extraction and RomFS merge. The menu patch (`ui_patch_violet_4.0.0.txt`: offsets, sizes and FNV hashes, no game bytes) applies only where size and hash match.
- **DLC as `.nsp`** (optional; only the costumes are confirmed).
- **`prod.keys`** from the same console (must contain `header_key`).
- **Handover:** `KarPur-Launcher.exe` (C# WinForms, .NET 10 self-contained single file), Setup tab: pick base, update, optional DLC, keys, optional firmware folder and a **target folder without spaces**, then Build. There is no CLI for the launcher (`--tab=`, `--colour=`, `--shot=`, `--updated` only). It does not start the game by itself; Play is a button, or run `karpur.exe`.
- **What Build does:** unpacks its embedded `payload.zip` into `<target>\KarPur\`, downloads Python and the wheels into `KarPur\python\`, then runs `tools\setup_build.py`: check the inputs (magic bytes, `header_key`, 30 GB free) → download the MSYS2 toolchain → extract ExeFS → fonts → merge base + update RomFS with the bundled hactool → menu and 60 FPS patch tables → game icon → lift ARM64 to C (10–40 min) → compile `karpur.exe` (clang, for your CPU) → self-test → prepare about 36,000 shaders → delete the toolchain and temp files. 30–60 minutes in all; about 13 GB stay. A stopped build resumes.
- **Where things live** (all under `<target>\KarPur\`): `build\game\karpur.exe` and `karpur.ini`, `build\game\logs\karpur.log`, saves in `build\profile\save\<uid>` with the last three in `build\profile\save-backup\` (`build\game\profile` when that exists), `game\romfs\romfs.bin` (the merged game data) and `game\extracted\`, `generated\` (the lifted C), `mods\` and `mods.json`, `launcher.log`, `build\setup.log`, `config.local.toml` (the paths of your dumps and keys, never key values). In `<target>\`: a copy of `KarPur-Launcher.exe` and a `Pokémon Violet (KarPur).lnk` or `… Scarlet …` shortcut. Outside: `%LOCALAPPDATA%\KarPur\launcher.json` (paths and the colour choice). The exe has its folders compiled in as absolute paths, so the built folder can't be moved.
- **Keys:** read in place by the Python tools (`cryptography`). For the RomFS merge a cleaned copy (`hactool.keys`, plus `title.keys`) is written to `KarPur\game\tmp\` for hactool and removed with that folder when the step ends. No key value is printed or logged.
- **Requirements:** Windows 10/11, Vulkan 1.3, AVX2 recommended (builds for older CPUs are a test run), 16 GB RAM, 30 GB free. DLSS/DLAA/Frame Generation only with your own `nvngx_dlss.dll` and Streamline files, added by a file picker that insists on NVIDIA's signature; nothing is downloaded for them.

**Provenance**
- Owner `Grunttanamo`: account from 2019-07, 4 public repos (the other three from September 2026), 3 followers. Repo created 2026-11-01, MIT, 28 stars, 1 fork, 23 issues from about 20 people, no PRs.
- **Written by AI under one maintainer.** 307 of 309 commits are authored by `Claude`; the maintainer's two are README edits. The README and `CLAUDE.md` say so: the maintainer "is a beginner at programming", owns the game and console, runs every build and decides what goes in. Built on TotK Recomp and LAS Recomp (both MIT), with the Ryujinx shader translator.
- **No release CI.** `.github/workflows/check.yml` runs on push: the content check, three tool tests and the lifter test. It passed on the tagged commit (runs 309 and 310). The exe is built on the maintainer's PC by `tools/make_launcher.py` (`dotnet publish` with `payload.zip` as an embedded resource) and uploaded by hand.

**What is in the exe** (unpacked without running it: 254 bundle entries)
- 251 files are the .NET 10 / WinForms runtime and its language resources, all with a valid `CN=.NET` Microsoft signature.
- `KarPur-Launcher.dll` (5.3 MB, unsigned): the launcher. Its embedded `pins.json` and the two banner JPEGs are byte-identical to the tag's.
- Embedded **`payload.zip`** (4.8 MB, 701 files): **697 are the repository's files at v0.3.2** (673 byte-identical, 24 identical apart from CRLF, none different, none missing apart from `launcher/` and `.github/`, which the build script leaves out). The other four are prebuilt:
  - `build\xlate\totk_xlate.exe` (3.4 MB, .NET NativeAOT shader translator, SHA-256 `45edec6f…`): imports only KERNEL32, ADVAPI32 (event log, privileges), bcrypt random, ole32 and the CRT; its only URLs are `aka.ms` .NET links.
  - `toolchain\hactool\hactool.exe` (619 KB, `120e82bb…`, SciresM's hactool with the project's three patches): imports only nine KERNEL32 functions and the CRT. It differs from TotK's and MP4's builds of the same tool.
  - their `.id` and `LICENSE` files.
- **No game data.** The banners are the maintainer's own drawings; `check_content.py` refuses Switch containers, ExeFS names, key lines and generated code in CI.

**Network: everything it can contact**
1. **Python (first Build, or Repair).** `https://www.python.org/ftp/python/3.14.7/python-3.14.7-embed-amd64.zip` and five wheels from `files.pythonhosted.org` (cryptography 50.0.2, cffi 2.1.1, pycparser 3.12, lz4 4.4.5, numpy 2.5.4): 29.6 MB. The launcher checks **size and SHA-256** of each against the embedded `pins.json` before unpacking. I checked the pins: all five wheel URLs, sizes and hashes equal what PyPI's API lists (none yanked), and python.org serves the embed zip at the pinned size.
2. **Compiler (first Build, and again after an update that changes code, since cleanup deletes it).** 31 MSYS2 UCRT64 packages (clang/lld 23.1.4, gcc 16.2.0 libraries, ninja, SDL3 3.4.18, opus, libvpx 1.17.0, zstd, Vulkan headers/loader 1.4.363 and their dependencies): 171.9 MB from `mirror.msys2.org`, falling back to `repo.msys2.org`. Each file is pinned by **name, size and SHA-256** in `tools/data/toolchain_msys2.json`; a mismatch is refused. The opus, libvpx and Vulkan pins are the same hashes TotK Recomp's and MP4's release scripts pin. When Python's TLS rejects the certificate (antivirus HTTPS scanning) it retries with the strict X.509 flag off and then through Windows' own `curl.exe`; the certificate chain is still verified and every route ends at the same SHA-256.
3. **One header (first compile).** `vk_mem_alloc.h` from `raw.githubusercontent.com/GPUOpen-LibrariesAndSDKs/VulkanMemoryAllocator/v3.4.0`, SHA-256-pinned (`8487b799…`), because the MSYS2 set has no VMA package.
4. **Update tab (only on click).** Check for updates: one `GET https://api.github.com/repos/Grunttanamo/KarPur/releases/latest`. Download and install: fetches that release's `KarPur-Launcher.exe` over HTTPS, renames the running exe to `.old`, puts the new one in place and starts it with `--updated`. **There is no hash or signature check.** Nothing checks for updates by itself. With RecompLauncher handling updates, leave this tab alone.
5. **Feedback tab (only on click).** It collects CPU, GPU, RAM and Windows version locally (one hidden PowerShell CIM query the first time the tab opens) and, on Open on GitHub, opens your browser at a pre-filled issue form. The launcher sends nothing itself; an attached log tail has your user folder name replaced.
- **Total for a first build: about 202 MB** (the README rounds it to 250 MB). Build asks nothing extra before downloading; pressing Build is the consent, and the README says so. Each download is written to `launcher.log` / the details box by URL.
- **Game (`karpur.exe`):** built from the tag's `runtime/`, which has no Winsock, WinHTTP or WinINet code and no `ws2_32` on its link line; the game's own socket calls are stubbed to fail (`ov_offline.c`). `CreateProcessW` is self-re-exec; `ShellExecuteW` opens a folder or link. No update check, no telemetry, no Discord.

**Updater and RecompLauncher.** The launcher records which version last built the target (`build\launcher_version.txt`). When a newer `KarPur-Launcher.exe` is opened on that target, by its own Update tab or because the file was replaced, it rebuilds what changed by itself (minutes; your dumps and keys must still be where they were). Saves and settings stay.

**Game data:** none in the release. The installed folder will hold the merged RomFS, the lifted C and `karpur.exe`, so the proposed entry sets `archive: false` and preserves `KarPur`. (`totk` and `dkb` have the same shape and keep the default; the release file itself is safe to archive.)

**Couldn't verify:** that `KarPur-Launcher.dll`, `totk_xlate.exe` and `hactool.exe` are built from the tagged source (no release CI; the launcher's behaviour above is from its source, which the embedded pins and payload match); the MSYS2 packages beyond their pins (the pins can only accept what the official mirrors serve under those names); gameplay; Scarlet.

**Notes found on the way.** The README carries two third-party badges, "Get it on RecompLauncher" (`recomplauncher.com/game/karpur`) and "Verified developer on RecompStore". They are links to outside sites and say nothing about this audit.

---

### 2. mp4: jaigner-hub/metroid-prime-4-recomp v0.4.3

**Verdict: low–medium. Add it, as an early port.** It is TotK Recomp's installer carried to a third game: the same folder layout, the same bundled toolchain, and no network code apart from one hash-pinned codec download. Every shipped script equals the v0.4.3 tag and the bundled llvm, Python, SDL3, ninja and opus are byte-identical to copies already verified for `dkb` and `totk`. What keeps it from Low is that the zip is built and uploaded by hand and its 18.5 MB prebuilt runtime library, which is linked into the game, can't be tied to the source. As a game it is early: the first area and its boss are played through; later areas crash for some players.

**Releases.** Eight since 2026-11-04: v0.1.0, v0.2.0, v0.3.0, v0.3.1, v0.4.0–**v0.4.3 (2026-11-10 17:05)**, all stable, all uploaded by `jaigner-hub`. One asset each. v0.4.3: `MP4-Setup-0.4.3-windows.zip`, 134,775,516 bytes, SHA-256 `a244ad86…2b22627c` (equals GitHub's digest). `VERSION` inside says `0.4.3+d7dfcdb`, the tagged commit.

**Switch 1 or Switch 2?** The game exists for both. **This project takes the Switch 1 release only**: title `010019A01E2F2000`, base 1.0.0 plus update **1.1.0** (title version 131072, which the project calls the last Switch 1 update). The README says "Switch 1 release, ARM64", and `tools/shader_inventory.py` notes that the game's files also carry Switch 2 shader chunks (`NVN2`) that "the Switch 1 build does not use". A Switch 2 Edition dump is not read. linuxopt's project takes the same Switch 1 title (see the comparison below). So the tile's console is **Switch**, not Switch 2.

**What it needs**
- **Base game as XCI or NSP**, title `010019A01E2F2000`, 1.0.0. Pinned by the SHA-256 of all five ExeFS files (`expected-v1.0.0.json`, main `06d44c18…`).
- **Update 1.1.0 as NSP** (an XCI update is refused). Pinned by ExeFS SHA-256 (`expected-v1.1.0.json`, main `c161fc96…`) **and by the merged RomFS**: 28,167,095,296 bytes, SHA-256 `c133b8dd…`. Any other update stops in the check step, before anything is written. NSZ/XCZ are not read.
- **`prod.keys`** new enough for the update. Personalized-ticket NSPs are refused with their own message.
- **Handover:** `MP4-Setup.exe`, a 12 KB C stub whose only job is `CreateProcessW` of `python\pythonw.exe -m installer.gui` (imports: KERNEL32, USER32 `MessageBoxW`, CRT; no URLs). In the window pick base, update, keys, language and an install folder that is empty or an earlier MP4 install. There is a CLI too: `python -m installer --base … --update … --keys … --lang en-US --dest …`.
- **What setup does** (`installer\steps.py`, six steps): check (host probe compiled with the bundled clang: AVX2, Vulkan 1.3; open both files with the keys; space; versions by hash) → extract the ExeFS and merge the RomFS with the bundled hactool, verifying the result → lift `main`, `subsdk0` and `sdk` to C → compile `mp4.exe` with the bundled llvm-mingw against the shipped `libmp4rt.a` → prepare (download OpenH264, install the shader translator, translate the listed shaders and build the listed pipelines) → clean up. About 8 minutes on a fast SSD; 61 GB free during, 35–37 GB after.
- **Where things live** (install folder): `mp4.exe`, `SDL3.dll`, `libopus-0.dll`, `openh264-2.7.0-win64.dll`, `mp4_xlate.exe`, `exefs\`, `romfs\romfs.bin` + `index.json`, `romfs-index.bin`, `mp4.ini` (settings, written from `mp4.ini.example`), `profile\` (saves), `logs\mp4.log` and `logs\gpu-fault-*.bin`, `shader-cache\` and the pipeline cache, `mp4-install.json` (what built it; no key data). Temp work and the setup logs go to `temp\<dest>-<hash>\` in the release folder. Nothing is written under `%APPDATA%`. No mods folder.
- **Keys:** read in place. For the RomFS merge, `hactool.keys` and `title.keys` are written into a `update-merge-*` temp folder inside the install folder and deleted with it; a killed merge leaves them until the next run removes them.
- **Requirements:** Windows 10+, AVX2, Vulkan 1.3. F1/Esc opens the menu, F10 the overlay.

**Provenance**
- Owner `jaigner-hub` (Jeff Aigner): account from 2024-12, 27 repos, 9 followers; also the author of `fe3h-pc-recomp` (2026-10-31) and `ocarina-of-time-recomp` (288 stars). This repo: created 2026-11-02, MIT, 17 stars, 1 fork, 67 commits (65 his, 2 by Simon3Sarkis from PR #9), 14 issues.
- **AI-assisted:** 57 of the last 60 commits carry a co-author or "Generated with" trailer; the repo has `CLAUDE.md` and `AGENTS.md`. Every file is headed with the fe3h and TotK commit it was taken from.
- **No release CI.** `.github/workflows/content-guard.yml` only runs `check_content.py` (passed on the tagged commit, runs 63 and 64). `tools/make_release.py` builds the zip on his PC, pinning python.org 3.14.9, llvm-mingw, SDL3, ninja and the MSYS2 packages by SHA-256, as TotK's does.

**What's in the zip** (6,281 files, 500 MB)
- **`llvm\`**: all 4,647 files are byte-identical to the installed `dkb` copy, which group 17 traced to its CI build and the official llvm-mingw 20261020.
- **`python\`** (3.14.9 embeddable with Tcl/Tk; numpy, cryptography, cffi, lz4, pycparser, capstone): all 86 native binaries it shares with `dkb`'s are byte-identical, and so are 1,287 of 1,289 other files (the two that differ are pip `RECORD` lists). `python.exe` is PSF-signed. The extra `capstone.dll` is byte-identical to Recompia's, which matched PyPI's capstone 5.0.9, and to its own `RECORD` hash.
- **`bin\`**: `SDL3.dll`, `ninja.exe` and `libopus-0.dll` are byte-identical to `totk`'s and `dkb`'s (official SDL3 3.4.18, ninja 1.13.2, MSYS2 opus). **`hactool.exe`** (`ccc0fbed…`) and **`mp4_xlate.exe`** (`b25215fb…`, .NET NativeAOT) are his own builds: neither imports any network DLL; the translator's only URLs are `aka.ms` .NET links.
- **`runtime\deps\`**: 158 of 162 files are byte-identical to `dkb`'s and `totk`'s; the four extra are OpenH264's headers (`wels\`).
- **`runtime\libmp4rt.a`** (18.5 MB, `2d80e906…`): **the whole host runtime, prebuilt** (about 86 object files). Only the headers and two install-side sources (`romfs.c`, `patches.c`) ship as source. I searched it: no Winsock, WinHTTP, WinINet or urlmon symbol, no URL beyond imgui's FAQ link and manifest schemas. Its Windows imports of note match the tag's source: `CreateProcessW` (self-re-exec and probes), `ShellExecuteW` (open a folder), `LoadLibraryEx` (OpenH264, and optional RenderDoc/Aftermath DLLs that are not shipped), `GetAsyncKeyState` (keyboard input). The link line in `build_game.py` has no `ws2_32`.
- **`data\shader-list.bin`** (8.4 MB) and **`pipeline-list.bin`** (13.4 MB): fixed-size record tables (38,939 × 216 bytes and 31,690 × 424 bytes after a 16-byte header; 65–80% zero bytes): shader code hashes with translator answers, and render-state keys. They hold no shader code; the setup resolves each hash against your own RomFS.
- **Sources:** the 94 shipped files of `installer\`, `tools\`, `recomp\`, `runtime\` (headers and sources), `mp4.ini.example` and `THIRD_PARTY_NOTICES.md` are byte-identical to the v0.4.3 tag. `licenses\` and `libmp4rt.a` are the only files without a counterpart.

**Network**
- **Setup: one download.** `https://ciscobinary.openh264.org/openh264-2.7.0-win64.dll.bz2` (456 KB), in the prepare step, checked against two pinned SHA-256 values (the `.bz2` and the unpacked DLL `0ef5e7f3…`). **The DLL pin equals the hash in Cisco's own `openh264-2.7.0-win64.dll.signed.sha256.txt`**, which I fetched. The window says it will download it; there is no switch, but a copy you fetched yourself and put in the install or setup folder is taken instead, hash-checked the same way. The game refuses to start without the codec.
- **Nothing else.** No other `urllib`, socket or `curl` use in the shipped Python; no DLSS download; no update check; no telemetry; no Discord.
- **Game:** no network code (see `libmp4rt.a` above).

**Updater:** none. Run a newer setup on the same install folder; it keeps `profile\` and redoes only the steps whose inputs changed. The dumps and keys are asked for again only if the extraction has to rerun.

**Game data:** none in the zip (`check_content.py` in CI). The install folder holds the RomFS, ExeFS and the built `mp4.exe`, so the entry sets `archive: false` and preserves `game` and `temp`.

**Couldn't verify:** that `libmp4rt.a`, `mp4_xlate.exe`, `hactool.exe` and `MP4-Setup.exe` are built from the tagged source; gameplay; that the two list files came from play as described (their structure fits).

#### mp4 vs linuxopt/mp4-recomp

| | jaigner-hub/metroid-prime-4-recomp | linuxopt/mp4-recomp |
|---|---|---|
| Windows release | **yes**: `MP4-Setup-<v>-windows.zip`, 8 releases in 7 days | **no**: one rolling release `v2026.11.02` with `Metroid_Prime_4_Recomp-x86_64.AppImage` (70.7 MB, re-uploaded 2026-11-09) and `update-linux.txt`. The README calls Windows "inherited from the upstream project and untested"; `build.bat` exists; PR #13 (Zorkats, "Windows support, keyboard and true mouse aim…", 391 files) is open and unmerged; issue #7 asks for a Windows version |
| Game it takes | Switch 1 title `010019A01E2F2000`, 1.0.0 + update 1.1.0 (v131072), pinned by ExeFS and RomFS SHA-256 | the same Switch 1 title `010019A01E2F2000` with "the update" (named only by main's build ID `8275FBE1…`; the bare cartridge build `E860CBED…` is refused), all 445 RomFS files checked against a SHA-1 manifest |
| Dump form | XCI/NSP + update NSP + `prod.keys` only | XCI/NSP + update NSP + `prod.keys`, **or** already-extracted ExeFS + RomFS folders |
| Switch 2 Edition | not read | not read |
| Engine | TotK Recomp line: lifter to C, llvm-mingw, NVN on Vulkan | SwitchRecomp by MZ Labs (the runtime of the `dread` tile): bundled GCC, Switch GPU translated to OpenGL 4.6, ScarletNX Vulkan renderer in tree (GPL-3.0) |
| Maturity | first area and boss; open crash reports past Sol Valley | further along by its README: scan visor, audio splitters, cheats, FSR 1, steady 60 fps on the author's AMD card |
| Provenance | hand-uploaded, account from 2024, content guard in CI | hand-uploaded, owner account from 2026-07 with one repo, about 60 commits (33 credited to yozander2009-stack, the Dread Recomp author, 17 to linuxopt), no CI at all; 88 stars, 10 forks |
| Network | one pinned codec download | a self-updater that checks GitHub each time the Play screen opens (can be turned off), replaces the AppImage after a SHA-256 check against the release's own `update-linux.txt` |

**Issue #3 there ("Please consider removing the XCI/NSP support", scovik, 2026-11-03, open).** It argues that decrypting XCI/NSP with `prod.keys` inside the project is what Nintendo's DMCA §1201 takedowns of Switch emulators were based on, and asks linuxopt to take only pre-extracted ExeFS/RomFS, as LAS and Dread do. The owner declined in one comment: the update has to be applied to the game image itself, and TotK Recomp takes NSP/XCI too. **The same exposure applies to jaigner's project, to KarPur and to `totk`:** all three ship hactool and decrypt with the player's keys. It is not a security risk to the user, but it is a real chance that any of these repos disappears, as `drakolordx7/switch2-recomp` did. Keep the installed release file locally for that reason.

**Which to track:** jaigner's, because it is the only one with a Windows build. If linuxopt merges PR #13 and publishes a Windows asset, it deserves its own audit; it would be the same kind of package as `dread`.

---

### Overall

- **pokesv:** low–medium. Add. One hand-built, unsigned launcher exe whose carried project files equal the tag; first build downloads about 202 MB (Python, five wheels, 31 MSYS2 packages, one header), every file pinned by size and SHA-256, with the PyPI pins confirmed against PyPI. Handles Violet (tested) and Scarlet (community reports) with update 4.0.0. Don't use its Update tab: it swaps the exe without a hash check.
- **mp4:** low–medium. Add. Hand-built zip; scripts equal the tag, toolchains byte-identical to verified copies, one Cisco download pinned to Cisco's published hash, no other network. The prebuilt runtime library is the unverifiable part. Switch 1 dump only (1.0.0 + update 1.1.0). linuxopt's port has no Windows release yet.
- **Both need `prod.keys` and decrypt XCI/NSP themselves**, which is the DMCA exposure issue #3 describes. The user has neither dump.

---

## Part: Group 18g re-check: botw (Savage Wind), acnh (ACNHRecomp)

Re-checked 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. The Savage Wind zip went into `<scratchpad>\audit-botw\`; it was extracted with Windows `tar.exe`, hashed and parsed by a read-only script (`pe18g.mjs`: PE imports and URL/path strings). For ACNH nothing new had to be downloaded: the files from the 2026-11-09 audit are still the current release.

Both projects were audited before and left out only because the user's dumps are the wrong version (BotW 1.6.0 as XCZ, ACNH 1.8.0 inside the XCI). The user will dump the right updates, so both get an entry.

| Slug | Verdict | Latest | Changed since the earlier audit | Network | Dump to get |
|---|---|---|---|---|---|
| botw | **Low** | v0.5.0-alpha.5 (2026-11-09, prerelease) | Audited at v0.2.0-alpha.2 (group 3). Now 1.9.0 instead of 1.8.2, DLC, SSE4.2 instead of AVX2, 15-minute setup, a loopback developer socket (off by default) | none | **BotW update 1.9.0**, extracted as folders |
| acnh | **Low-medium** (closed-source importer) | v0.8.1 (2026-11-09) + importer 1.0.6 | **Nothing**: same tag, same asset hashes, no commits since | launcher: notify-only release check; Local Play opt-in | **ACNH update 3.0.2 or 3.0.3** as NSP |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in `audit-botw` (the zip and its 173 extracted files).

---

### 1. botw: Revivedx/SavageWindRecomp v0.5.0-alpha.5

**Verdict: Low. Add it back (slug `botw`).** The earlier audit (`docs/audits/group-3.md`, v0.2.0-alpha.2) found no network code and a release that matched its source. Three alphas later that still holds. The one new thing a security check has to look at is Winsock in `savagewind.exe`, and it is a developer control port bound to 127.0.0.1 that stays closed unless an environment variable is set.

**History in this repo.** The entry was added in `7b666c8` and removed in `1e5fc15` ("every release needs BotW 1.8.2 or 1.9.0 and the user's dump is 1.6.0"). That commit also deleted `art/botw.png` and edited `README.md` and `docs/roms-needed.md`. `recomps\botw\` is still on disk, never set up (no `extracted\`, no `save\`), and its `savagewind.exe` is `ec2bb34f…`, the same hash as this release and as the removed entry's `installedExeSha256`. `recomps\_archive\botw\` still holds alpha 3, 4.1 and 5.

**Releases.** Seven, all prereleases, all uploaded by `Revivedx`: 0.1.0 (10-17), 0.2.0 (10-22), 0.3.0, 0.3.1, 0.4.0, 0.4.1 (11-01) and **0.5.0-alpha.5 (2026-11-09 01:26Z)**. Nothing newer; `main` is still at the tagged commit `78798084`, and work continues on the `test` branch.

| Asset | Size | SHA-256 |
|---|---|---|
| `SavageWind-0.5.0-alpha.5-windows.zip` | 93,582,100 | `411d43c4934ea1e3b6ef8beb6a0bee172523c8543c19c5622b93b304fd4295b1` |
| `Savage_Wind-0.5.0-alpha.5-x86_64.AppImage` | 86,800,888 | `62007778…586ae2` (not downloaded) |
| `Savage_Wind-0.5.0-alpha.5-aarch64.AppImage` | 81,099,272 | `05feeca3…4e512e` (not downloaded) |

The Windows hash equals GitHub's digest, the hash printed in the release notes and the removed entry's `installedSha256`.

**What changed since v0.2.0-alpha.2**
- **Game version: 1.9.0.** The README says 1.9.0 is "the latest version and the supported one" and "1.8.2 isn't supported". `runtime/game_versions.h` still lets setup accept both: `1.8.2` (main build ID `de0b6ac4efc1dda7`, 41,056 RomFS files) and `1.9.0` (`cd57b23fa4bbad65`, 41,062 files, 15,129,626,830 bytes). Bugs are only fixed if they also happen on 1.9.0. Any other version, 1.6.0 included, is not accepted.
- **DLC** (version 3.0) is supported: each DLC's RomFS in its own `aoc1\` and `aoc2\` folder. Merging them into `romfs\` makes a Divine Beast loading screen hang (#438, #570).
- **Setup is stricter and faster.** It reads `System/Version.txt` and counts every RomFS file and byte before copying (#472). The game code builds in about 6 minutes on 12 threads, about 15 minutes with the copy; shader precompilation is optional. About 20 GB free (it was 35 GB and 40 minutes).
- **CPU:** SSE4.2 is enough; without AVX2/FMA setup builds a slower compatible build. 16 GB RAM.
- **Game state:** the whole game has been finished by players, DLC included. Cutscene bugs and some mechanics break above 30 fps.
- **New features:** overlay (F1), cheats, photo mode, save profiles and a backup at each start, Wii U/Cemu save import and export, FSR 3 with frame generation, problem-report zip, a virtual amiibo reader that reads the player's own figure dumps and `key_retail.bin` (neither is shipped).
- **Project size:** 8 commits by one author then; now Revivedx 136 commits, fgabe 16, two others, 21 people thanked in the release notes. 3,803 stars, 228 forks, 126 open issues. MIT. Owner account from 2021. The README still says it is made almost entirely with Claude.

**What it needs**
- **Breath of the Wild, title `01007EF00011E000`, updated to 1.9.0**, as decrypted, extracted folders:
  - `exefs\` of 1.9.0: `main`, `main.npdm`, `rtld`, `sdk`, `subsdk0`;
  - `romfs\` with base game and the 1.9.0 update merged;
  - optional `aoc1\` and `aoc2\`.
- NSP, XCI and XCZ files are not read, and no keys are used ("Savage Wind never decrypts anything").
- **The user's dump:** the XCZ holds 1.6.0 plus both DLC. The base game and the DLC are fine as they are; only the update is too old. **The user needs the 1.9.0 update dumped from their own Switch**, then the ExeFS and RomFS extracted with that update applied (an emulator's Extract Data does this). 1.9.0 is the newest update, so a fully updated console has it.
- **Handover:** `savagewind.exe` asks for the folder on first start; **Set up game files** copies it into `extracted\` and recompiles with the bundled zig. `Savage Wind Configuration.exe` reopens that screen. No CLI for the dump.
- **Where things live** (all beside the exe; `SAVAGEWIND_DATA_ROOT` moves it): `extracted\`, `save\`, `save-profiles\`, `save_profile.txt`, `save-backups\`, `savagewind.ini`, `launch-flags.txt`, `savagewind.log`, `cache\`, `screenshots\`, `luts\`, `lang\`, `fonts\`, `splash.jpg/png`, `problem-report-*.zip`.
- **Requirements:** Windows 10+, Vulkan 1.3.

**Provenance**
- The zip is still **uploaded by hand**. The repo now has 14 workflows, and `windows.yml` test-builds the exe with MSYS2 on every push (run 42545600954 passed on the tagged commit), but it uploads no artifact and has `contents: read`, so the release can't be matched to a CI build.
- Nine shipped files equal the tag's git blobs: `README.md`, `LICENSE`, `vk_pipelines.seed`, `icon.png`, the FidelityFX licence and four fonts.
- `zig\zig.exe` (`f54b14f0…`) is the same file as in LAS, Let's Go, SMM2, Recompia and the others, which earlier audits matched to ziglang.org's 0.17.0.
- `swgen\` (PyInstaller, Python 3.14, PSF-signed `python314.dll`) holds capstone, unicorn and lz4 only, as before.

**Binaries**
- Unsigned: `savagewind.exe` (21.6 MB), `Savage Wind Configuration.exe` (82 KB; `CreateProcessW` and `MessageBoxW` only), `SDL3.dll` 3.4.18, the FFmpeg, shaderc and MinGW runtime DLLs from MSYS2.
- `savagewind.exe` imports: SDL3, Vulkan, `pdh` (overlay counters), `RegGetValueA` (read only), `CreateProcessW` with job objects (zig, swgen, relaunch), `ShellExecuteW`, `SHFileOperationW`, the clipboard, `GetThreadContext` (its own threads), and **WS2_32** (`socket bind listen accept recv send select`; no `connect`, no name lookup). No WinHTTP or WinINet.
- Strings: no update or API URL. Only the SMAA, imgui, msys2 and Microsoft manifest links, and `127.0.0.1`.
- No game data in the zip. `make dist` fails if a splash picture is present.

**Network: none**
- **The Winsock imports** are `runtime/control.c`: a line-based control socket for the project's test tools. It binds `INADDR_LOOPBACK` only, and only when `SAVAGEWIND_CONTROL=<port>` is set. It closes any connection that starts with an HTTP request line, so a web page can't drive it.
- The DSU gyro client (`runtime/dsu.c`) is Linux-only.
- **FSR 4** loads `amd_fidelityfx_loader_vk.dll` from the game folder if the player put it there. The zip doesn't ship it and the game doesn't fetch it (`tools/fetch_fsr_dlls.py` is a build-time script with pinned SHA-256s).
- **Problem report** writes a zip locally for the player to attach by hand.
- No update check, no telemetry, no online play.

**Unverified:** the exe isn't reproducible (hand-built). The MSYS2 DLLs weren't matched to package hashes. The update's numeric version and whether the DLC in the user's XCZ is version 3.0 (it should be: 3.0 dates from 2017).

---

### 2. acnh: Nycolazs/ACNHRecomp v0.8.1 (+ ACNH-Recomp-Importer 1.0.6)

**Verdict: Low-medium (provenance of the importer). Add it (slug `acnh`).** The full audit is `docs/audits/acnh.md` (2026-11-09). **Nothing has changed since**, so its findings stand as written.

**Re-check**
- **Latest release is still v0.8.1** (2026-11-09 13:28Z). `main` is 0 commits ahead of the tag (`a9c53e0c`); the last push was the release itself. The only Actions runs since are a scheduled "Discord guard".
- `ACNHRecomp-v0.8.1-windows-x64.zip`: 15,245,138 bytes, SHA-256 `627d1b8102c5b465097184e9801cad5d4db3129787e719e9f74c6fb520a03aff`. The copy audited yesterday has that hash, and it is the hash of the Actions artifact of run 42624705295.
- **Importer is still 1.0.6** (2026-11-03): `ACNH-Recomp-Importer-windows-x64.exe`, 101,697,428 bytes, SHA-256 `3926b1054377aa6980f0a6470e345e085d65ac37095178ac2b739cc39938f2f5`, the same file as audited. The releases repo still holds only a README and `FUNDING.yml`.
- **Versions** (`docs/VERSIONS.md`, `games/acnh/versions.txt`, unchanged): 3.0.2 (`FCD2BB23…`, recommended) and 3.0.3 (`FF1D1C05…`) get every fix; 2.0.7 and 1.0.0 play with fewer; anything else builds without hooks and "the picture stays black".
- **Open items, unchanged:** PR #78 (third-party "Nextendo Online" for 3.0.3) is still open and unmerged, last touched 2026-11-10; re-check the network section if it lands. #48 (NSZ/XCZ input) and #58 (60 FPS balloon crash) are open. New since the audit: #82 to #84 (feature requests and a freeze report).
- 300 stars, 31 forks.

**What the user needs to dump**
- The XCI (base 1.0.0 with update 1.8.0 on the cart) is fine as the base. 1.8.0 is not a known build.
- **Dump update 3.0.2 or 3.0.3 as an NSP** (title `01006F8002326800`) from the Switch. If Nintendo has shipped something newer than 3.0.3 by then, check `versions.txt` first: an unknown build means a black picture.
- `prod.keys` must be new enough for 3.0.x; the user's go up to `master_key_15`, which is.

**Still unverified** (from the audit): what the closed-source `nxcore.dll` generates, and that the importer takes an XCI base that already carries 1.8.0 together with a separate 3.0.x update NSP.

---

## Part: Group 18h audit: smo (Power Moon Recomp, hosted on GitLab)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. The release zip, the source archive of the tag and the reference downloads (PyPI wheels, MSYS2 packages, FFmpeg source tarball) are in `<scratchpad>\audit-smo\pmr\`; they were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts (`<scratchpad>\pe18g.mjs`, `<scratchpad>\audit-18h-scripts\`). This replaces the shallow check in `audit-18d.md` section 3.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| smo | **Low–medium** (hand-built exe; author's accounts are days old and pseudonymous) | the maintainer's PC (`make dist`), uploaded by hand as a GitLab markdown upload | no (Python PSF-signed, VC runtime Microsoft-signed) | **none** | none | written; needs the launcher's GitLab source |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (signatures 1.463.227.0) found no threats in the zip or in the extracted folder.

---

### 1. smo: zzzarathustra-dev/power-moon-recomp v0.2.1 (gitlab.com)

**Verdict: low–medium. Add it.** Everything third-party in the zip that has an upstream binary is byte-identical to it: Zig 0.17.0 (ziglang.org), Python 3.12.10 (PSF-signed, equals the official NuGet package), the capstone/unicorn/lz4 wheels (PyPI), and all six MSYS2 runtime DLLs (SDL3, shaderc, libiconv, libgcc, libstdc++, libwinpthread). Every shipped script and source file equals the `v0.2.1` tag. No binary in the zip that this project built has network imports, and the source has no network code, no update check and no telemetry. What keeps it from Low: the 2.7 MB `PowerMoonRecomp.exe`, the four FFmpeg DLLs and four small zig runtime libraries are built by hand on the author's PC with no CI to compare against; the author is a single pseudonymous account that is nine days old, whose GitHub account was closed about 11 hours after it was created; and the download is a markdown upload, so the only checksum is the one the author typed into the notes.

**Releases.** Nine in three days: v0.1.0 (2026-11-02) through **v0.2.1 (2026-11-04 16:59 UTC)**, all by `zzzarathustra-dev`. GitLab's own asset list holds only the automatic source archives. The Windows zip and the Linux AppImage are **markdown uploads linked from the release notes** (`[Power Moon Recomp-0.2.1-windows.zip](/uploads/c2943d662cc803b10ca028c02907c8c5/Power_Moon_Recomp-0.2.1-windows.zip)`), with SHA-256 lines in the notes from v0.1.3 on (v0.1.0–v0.1.2 have none). The link text has spaces, the upload's file name has underscores.

- `Power_Moon_Recomp-0.2.1-windows.zip`: 85,502,153 bytes, SHA-256 `b14f6b7acdfa06915f383a9edaabd041e336e8a89f5e1a367615a3fae4837f44`, **equal to the release notes**. 197 files, 264 MB unpacked, one top folder `Power Moon Recomp\`.
- **Download URL:** `gitlab.com/<owner>/<repo>/uploads/<hash>/<file>` answered **404** when I tried it; `gitlab.com/-/project/88379810/uploads/<hash>/<file>` answered 206 with `application/octet-stream`. Details under "Couldn't verify".

**What it needs**
- **Super Mario Odyssey (title `0100000000010000`), version 1.0.0 only, no update.** `runtime/loader.c` accepts one `main`: build ID `3ca12dfaaf9c82da` (the 8 bytes at NSO offset 0x40). 1.4.1's ID is in the table but switched off (`ODYSSEY_DEV_VERSIONS`). The generator's patches are 1.0.0 addresses.
- **As folders, decrypted and extracted:** `exefs\` with `main`, `main.npdm` and `sdk` (`subsdk0` is optional but without it videos don't play; `rtld` isn't used) and `romfs\` (it looks for `StageData` and `SystemData`; 1.0.0's is 5.2 GB, anything under 4.5 GB is refused as "the romfs of an update"). Setup searches the picked folder and up to four levels below it, so `exefs\` + `romfs\` side by side in one folder is fine.
- **NSP/XCI/NCA/NSZ/XCZ are refused** with a message ("needs the extracted game files, not a game package"). No keys, no firmware. One worldwide title, so a US dump fits (the RomFS carries every region's text).
- **Handover:** start `PowerMoonRecomp.exe`. With no game set up it shows its own page: **Choose game folder** opens a folder dialog. Then, with a progress bar:
  1. checks `main`'s build ID, that `sdk` exists, the RomFS size and free space (RomFS size + 1.5 GB, about 7 GB);
  2. copies `exefs\` to `extracted\exefs\` and `MovieData\` (227 MB) to `extracted\romfs\MovieData\`;
  3. builds `extracted\romfs.bin` (about 5 GB) straight from your `romfs\`;
  4. recompiles the game: `odysseygen\python.exe odysseygen\tools\gen.py` for main, sdk and subsdk0 (started with Control Flow Guard off, which unicorn needs), `zig\zig.exe cc` on the C it writes (jobs = the smaller of cores and RAM GB − 2), then `zig lld-link` into `extracted\odyssey_game.dll` + `odyssey_game.dll.id`. Work files go in `extracted\.gamebuild\` and are deleted.

  A few minutes. Then a small "Preparing shaders" window precompiles the game's material shaders (1–2 minutes; again once after each update, keyed on the exe's size and time), and the game starts. From then on it starts straight away. Your source dump is never changed.
- There is no CLI for the dump. `ODYSSEY_SETUP_PICK=<folder>` (marked "(test)" in `runtime/ui/setup.mm`) does the same as choosing that folder and is only read while setup is needed; a `roms[].provide.env` could use it, but it is an undocumented hook, so the proposed entry leaves the folder dialog to the user.
- **Where things live:** everything is beside the exe (the exe's folder is the data root on Windows; it refuses to start if it can't write there): `extracted\` (your game files as set up, and the built game code), `save\`, `cache\` (shaders, pipeline cache, prepare lists/logs), `mods\` (each mod in its own folder, `mods\<name>\romfs\...`; the Atmosphere layout works; code mods are greyed out), `fonts\` (optional: your console's system fonts; without them it uses Yu Gothic, then Arial), `powermoon.ini` (settings and key bindings), `PowerMoonRecomp.log` (rewritten each start). Python may also leave `__pycache__` folders under `odysseygen\`.
- **Requirements:** Windows 10/11 x64, an AVX2 + FMA CPU (the game code is compiled for x86-64-v3), a Vulkan 1.3 GPU with a current driver, 8 GB RAM (16 recommended), about 7 GB free.
- **Status by the README:** the whole game played through at 60 fps, including post-game. Open issues are mostly AMD/Intel-GPU and Linux graphics bugs, plus #21 (progress lost after Alt+F4) and #24 (high memory on start).

**Provenance**
- **GitLab:** user `zzzarathustra-dev` ("Zarathustra Dev", id 43984605, active), exactly one public project. GitLab doesn't expose the profile or its creation date to anonymous readers. The project was created **2026-11-01 23:57 UTC**; 142 stars, 17 forks, 33 issues from 27 people, 10 merge requests from outside (none merged). MIT (keeps LAS Recomp's copyright notice).
- **The GitHub account.** All 24 commits carry `351078977+zzzarathustra-dev@users.noreply.github.com`, so the project started on GitHub under the same name. That account is gone: `users/zzzarathustra-dev` and `user/351078977` both return 404, and no GitHub repo of it remains. The only public statement is a comment in `.github/workflows/builds.yml`: builds "on every push most likely got the new account suspended (2026-11-02)"; the commit "Move to GitLab" is from 2026-11-02 01:01 CET (00:01 UTC), under five hours after the first commit. GitHub's neighbouring ids (351078976 and 351078979) were both created **2026-11-01 13:08:15 UTC**, so that is when this account was made: created at 13:08, first commit at 19:26, gone by midnight, about 11 hours in all. The author blames CI minutes; nothing public confirms or contradicts that, and a takedown or an automated abuse flag would look the same from outside. The bundle id is still `io.github.powermoonrecomp`.
- **Who:** unknown. `tools/export_public.sh` shows the public repo is an export of a private working tree, committed under "the public account's noreply address" and without `CLAUDE.md` ("the internal development log"); the history is one squashed commit per release. The pre-commit hook is written in German. The README says it was "built with heavy help from an AI coding agent (Claude)". The author has not answered any issue or merge request; the last commit is the v0.2.1 one (2026-11-04).
- **Base:** LAS Recomp (peiikai, MIT), the same family as the `las`, `botw`, `mprimer`, `ssbhd`, `letsgo` and `plza` entries, with the same layout (`extracted\`, `save\`, `cache\`, bundled zig + generator).
- **No CI for Windows.** `builds.yml` only ever built Linux and macOS, on GitHub. On GitLab CI/CD is off (pipelines return 403; commit "GitLab: no CI file"). The Windows zip is "built on the maintainer's PC: make dist" in `C:\PowerMoonRecomp` (the path FFmpeg's configure line records). `make dist` checks that the exe holds no game code (`nm | grep f_70`), that no GPL codec DLL and no user-folder path is in the package.
- **Earlier releases:** by the v0.1.6 notes, Defender flagged the PyInstaller `odysseygen.exe` of v0.1.0–v0.1.5 as `Trojan:Win32/Bearfoos.B!ml`; the author calls it a false positive and replaced it with python.org's signed interpreter. I did not download those releases. v0.2.1 has no PyInstaller binary.
- **Issue tracker:** no report of malware, a stolen account or anything unsafe in the 33 issues or their comments. #1 and #6 (people from another launcher) ask for the files to be attached as real release assets; unanswered.

**What's in the zip** (all unsigned unless noted)
- **`zig\`** (58 files): `zig.exe` (SHA-256 `f54b14f0…3d46`) and the other 32 files that come from the official archive are **byte-identical to ziglang.org's `zig-x86_64-windows-0.17.0.zip`** (`b5663f69…c428`: the hash `tools/fetch_zig.sh` pins and the `shasum` in ziglang.org's `download/index.json` today). The other 25 are `zig\rt\`, written by `tools/zig_slim.sh` (the C runtime prebuilt so players don't compile it): 20 import libraries are byte-identical to the ones in LAS Recomp, Savage Wind, PrimeRecomp and SkyRecomp; `compiler_rt.lib`, `libmingw32.lib`, `zigc.lib`, `dllcrt2.obj` and `link.rsp` are specific to this build. `link.rsp` links only the CRT, kernel32, advapi32, ntdll, shell32 and user32.
- **`odysseygen\`** (98 files): **Python 3.12.10**. All 21 `.exe/.dll/.pyd` and `LICENSE.txt` are byte-identical to the official NuGet `python` 3.12.10 package (whose SHA-512 equals nuget.org's catalog entry) and carry valid Python Software Foundation signatures (`vcruntime140*.dll`: Microsoft). `python312.zip` holds 515 standard-library `.py` files: 514 identical to the NuGet package's `Lib\`, and `turtle.py` (not in NuGet) equals CPython v3.12.10's. `python312._pth` pins the module path. `site-packages\`: **capstone 5.0.9 (38 files), unicorn 2.1.4 (23), lz4 4.4.5 (7): all 68 byte-identical to the PyPI wheels**, whose SHA-256s equal PyPI's (`732cedbb…`, `d7107500…`, `713a777d…`). Only the stock Python modules import Winsock (`python312.dll`, `_socket`, `select`, `_overlapped`, `_multiprocessing`); the generator never imports them.
- **`odysseygen\tools\`** (`gen.py`, `lifter.py`, `analyze.py`, `nso.py`, `odyssey_patches.py`, `simd_c.py`) and **`gamelib-src\`** (`cpu.h`, `simd.h`, `simd_fp.h`, `gamelib.h`, `gamelib_entry.c`, `hle_symbols.txt`), plus `README.md`, `LICENSE`, `known_programs.txt` (1,737 shader-program hashes, no shader code) and `Roboto-Medium.ttf`: **all 16 byte-identical to the v0.2.1 tag**. The scripts contain no network, subprocess, `eval`/`exec` or registry code; they read the NSO and write C.
- **MSYS2 runtime DLLs: all six byte-identical to official repo.msys2.org UCRT64 packages** (downloaded and compared): `SDL3.dll` = sdl3 3.4.18-1, `libshaderc_shared.dll` = shaderc 2026.4-1, `libiconv-2.dll` = libiconv 1.19-1, `libgcc_s_seh-1.dll` = libgcc 16.2.0-6, `libstdc++-6.dll` = libstdc++ 16.2.0-6, `libwinpthread-1.dll` = libwinpthread 14.0.0.r495.g63ebe6cdb-2. None imports a network DLL.
- **FFmpeg 9.0.2** (`avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10`; linked 2026-11-01): **the author's own LGPL build, so there is no upstream binary to compare.** The configure line embedded in each DLL equals `tools/build_deps_windows.sh`: `--disable-network --disable-everything --enable-protocol=file`, demuxers matroska/mov, decoders vp9/vp8/vorbis/opus/h264/aac. The script's source pin (`8c385028…002e`) equals ffmpeg.org's `ffmpeg-9.0.2.tar.xz`, which I downloaded and hashed. Imports: KERNEL32, the CRT and `BCryptGenRandom` only.
- **`PowerMoonRecomp.exe`** (2,660,818 bytes, `ac852111…d5b1`, version 0.2.1, linked 2026-11-04 10:56 UTC, about two hours after the tagged commit): the only program built for this release. Not packed (`.text` entropy 6.46); the bytes after the last section are exactly its COFF symbol table. It exports 2,083 runtime functions for the game DLL and none named `f_70…` (no game code inside). **Imports no Winsock, WinHTTP, WinINet or urlmon.** Of note: `CreateProcessW` (re-exec for a free address range, the generator, zig, the shader-preparation child, all its own files), `LoadLibraryA` (the built `odyssey_game.dll`), `RegGetValueA` (one read of `HKLM\HARDWARE\DESCRIPTION\System\BIOS\SystemManufacturer`, to detect a Steam Deck), `SHFileOperationW` (deleting its own `extracted\` files), `ShellExecuteW` (Dear ImGui's default open-in-shell) and `SDL_OpenURL` (the menu's "Open mods folder", a `file://` URL). Strings: no hosts or URLs except SMAA/imgui comment links and SMAA authors' e-mail addresses; no DLL names beyond its import table and `odyssey_game.dll`.
  - **One tie between this exe and the tag:** the exe carries the game-library id `93fc548727b32ca9`. The Makefile defines that id as the first 16 hex digits of the SHA-256 over 14 files (`tools/gen.py`, `lifter.py`, `analyze.py`, `nso.py`, `passes.py`, `odyssey_patches.py`, `simd_c.py`, `gamelib_entry.c`, `hle_symbols.txt`, `cpu.h`, `simd.h`, `simd_fp.h`, `gamelib.h`, `zig_slim.sh`) plus the compiler flags. Recomputed from the v0.2.1 source archive it comes out as `93fc548727b32ca9`. So the exe was built from a tree in which those 14 files are exactly the tag's. That proves nothing about the rest of `runtime\`. As rough checks: every one of the 2,083 exported names is an identifier in the tag's source or belongs to Vulkan Memory Allocator (the header-only library `runtime/nvn/vulkan/vma.cpp` compiles from MSYS2's package); and 4,736 of the exe's 7,476 strings of 12 or more characters occur verbatim in the tag's source; of the rest, 1,800 are toolchain, Vulkan, VMA and imgui names, and the 120 others I read were macro-built messages (`FATAL: …`, paths joined with `\`) and SMAA table data.
- `PowerMoonRecomp.dll.a` (the exe's import library, used to link the game DLL) and `licenses\` (19 texts).

**Network: none.**
- The runtime source (`runtime\`, 99 files) has no socket, HTTP, curl or pipe code; the link line has no `ws2_32`. `nn::nifm` is replaced by "a console without a network" (`runtime/hle/nifm.c`): the game is told the network is never available.
- No update check, no telemetry, no crash upload, no Discord, no online play. The setup page says "nothing is uploaded anywhere", and the code agrees.
- The setup tools run offline: zig compiles local C, the generator reads your `exefs`. Nothing is downloaded at setup.

**Updater: none.** The author's instruction is "unpack the zip over your old folder" (for v0.1.6: delete `odysseygen\` first). The app handles a new version by itself: the game library carries an id (a hash of the generator, headers and flags); when the new exe wants another id, the first start shows "Getting the game code ready for this version" and rebuilds from `extracted\exefs` without asking (a few minutes), and the shader precompile runs once more. So the launcher only has to keep `extracted`, `save`, `cache`, `mods`, `fonts`, `powermoon.ini`. Replacing the folder instead of unpacking over it also removes leftovers such as an old `odysseygen.exe`.

**For the launcher's GitLab source** (`src/server/github.ts`, `fetchElsewhere`)
- The asset's name is the upload's file name, `Power_Moon_Recomp-0.2.1-windows.zip`; the SHA-256 line names it by the link text, `Power Moon Recomp-0.2.1-windows.zip`. The code already tries both.
- `parseChecksums` reads v0.2.1's lines (`<hash>  <name>` inside a code block). It does **not** read the form the author used in v0.1.3–v0.2.0 (``- `<hash>` <name>``), and v0.1.0–v0.1.2 printed no hash. If a later release goes back to that form, the launcher installs it with no published checksum and records its own.
- The checksum proves the download is the file the author described, nothing more: the same account writes the notes and uploads the file, and can edit both later. An upload's URL carries a random 32-hex folder, so a replaced file gets a new link, which the launcher would see as a changed asset URL and hash.
- The user's ROM folders hold nothing named Odyssey (`a ROM folder`, names only), so no tile is claimed yet.

**Game data:** none in the zip (no NSO, RomFS, fonts or keys; no `f_70` symbols in the exe). The game code and `romfs.bin` are built on your PC into `extracted\`, so the entry keeps the default `archive` and lists `extracted` under `preserve`, like `las` and `botw`.

**Couldn't verify**
- `PowerMoonRecomp.exe`, the four FFmpeg DLLs and the four compiled `zig\rt` libraries against the source (no CI, no reproducible build). Their imports and strings are clean, and the FFmpeg configure line and source pin are consistent with the repo.
- Who the author is, when the GitLab account was created, and why GitHub closed the first account.
- The older releases (v0.1.0–v0.2.0) and the Linux AppImage.
- **Upload URL (matters for the launcher).** The zip I audited was already in the scratchpad from the group 18d check; its hash equals the notes. When I fetched it again, `https://gitlab.com/zzzarathustra-dev/power-moon-recomp/uploads/c2943d662cc803b10ca028c02907c8c5/Power_Moon_Recomp-0.2.1-windows.zip` returned GitLab's **404 page four times** (one full GET, three ranged GETs with different user agents, no redirect), while `https://gitlab.com/-/project/88379810/uploads/c2943d662cc803b10ca028c02907c8c5/Power_Moon_Recomp-0.2.1-windows.zip` returned **206, `application/octet-stream`** for the first 1 KB. Right after that gitlab.com started answering this PC with **429 (Retry-After about 25 minutes, until roughly 15:00 local)**, so I could not repeat the test, download the whole file through the working form, or read how GitLab renders the link (`?include_html_description=true`). `src/server/github.ts` line 221 builds the first form (`${host}/${repo}/uploads/…`), and `tests/github.test.ts` line 146 expects it. The project id for the second form is the `id` field of `GET /api/v4/projects/zzzarathustra-dev%2Fpower-moon-recomp` (88379810). A background re-test was left running; if it survives it writes `<scratchpad>\audit-smo\pmr\meta\probe.txt` at about 15:03.
- Gameplay (the user has no SMO dump yet).

---

### Overall

- **smo: low–medium, add.** A LAS Recomp-family port with no network code at all. Zig, Python, the three wheels and the six MSYS2 DLLs are byte-identical to their official releases, and every shipped script equals the tag. The exe and FFmpeg are hand-built by one anonymous author whose accounts are nine days old (the GitHub one was closed about 11 hours after it was created), and the checksum in the notes comes from that same author.
- **The user has no SMO dump.** It needs Super Mario Odyssey 1.0.0 (base game, no update) as decrypted `exefs\` + `romfs\` folders; NSP/XCI are refused and no keys are used.
- **The launcher needs its GitLab source for this entry.** The upload link as the code builds it today (`<host>/<owner>/<repo>/uploads/…`) returned 404; `<host>/-/project/<id>/uploads/…` worked. Re-test once gitlab.com stops rate-limiting this PC.
