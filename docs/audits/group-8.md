# Group 8 audit: ssbu, bayo2, hwde, mhgu (Switch)

Audited 2026-10-27. Static analysis only: nothing downloaded was run, opened or loaded. Archives were listed and unpacked with Windows `tar.exe`, and everything sits in `<scratchpad>\audit-<slug>\`.

## What applies to all four

- **Dumps.** Only SSBU and HWDER read packages and keys; Bayonetta 2 and MHGU want decrypted `exefs\` + `romfs\` folders and never touch keys.
- **Stars.** GitHub now hides stargazer lists: the REST stargazers endpoint returns 404 and GraphQL returns empty edges, even for torvalds/linux. So star counts (512 / 483 / 77 / 243) couldn't be sampled. Issue authors and forks were used instead as the organic-interest signal.
- **Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on each download folder (the zips plus the extracted files) found no threats for all four.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| ssbu | **Medium** | Denkishi by hand (no Windows CI) | all unsigned | online **on by default** (public lobby on a duckdns host) | **yes, on by default: pulls `main`'s tip and runs it** | no |
| bayo2 | **Low–medium** (provenance) | K0NL by hand, no CI | B2recomp.exe unsigned; Python PSF, MS runtime signed | none (game sockets loopback-only) | none | yes |
| hwde | **Low–medium** (provenance) | sonsegajp by hand, no CI | unsigned | **none** (no Winsock or HTTP imports at all) | none | yes, `archive: false` |
| mhgu | **Low–medium** (provenance) | morerokk by hand, no CI | unsigned | Local Wireless emulation only (LAN/IP, port 39500) | none | yes, `archive: false` |

---

## 1. ssbu: OpenSmash-Ultimate/ssbu-recomp (formerly Denkishi/ssbu-recomp)

**Verdict: medium. Do not add.** The `prod.keys` handling meets the SMM2 bar. What fails is the delivery model:
- an installer that, by default, replaces its own scripts with whatever is on the tip of `main` and runs them again;
- prebuilt binaries and a repackaged compiler uploaded by hand;
- online play that is on by default.

It also doesn't fit the launcher. There is no game release to install: you download the source ZIP, double-click a `.bat`, and the game DLL is compiled on your PC. The Releases page holds only "runtime" tool packages, every one a prerelease.

**What it needs**
- Super Smash Bros. Ultimate (title `01006A800016E000`) base game plus update **13.0.4** (v1966080) or **13.0.5** (v2031616), as `.xci`/`.nsp`/`.nsz`/`.nca` files.
- Or an extracted dump folder (`exefs\` + `romfs\` with update applied).
- Your `prod.keys` (title keys come from the NSP ticket, else `title.keys`). Firmware is optional (system fonts; open-source fonts are shipped instead). DLC packages are only listed by file name.
- It is a single worldwide title, so a US dump works. No published hash; `data.arc` is checked structurally only.
- **Handover:** `Install SSBU.bat` searches Downloads/Desktop/Documents, emulator game folders and the key folders of yuzu-family emulators and Ryujinx, or you pick files in its window. `Play SSBU.bat` starts `scripts\run.py --play`. Saves are in `build\saves\`, settings in `config\graphics.ini`, logs in `build\logs`.

**Provenance**
- The repo was created 2026-10-12 (GPL-3.0) and transferred on 2026-10-19 to the org `OpenSmash-Ultimate`, created that day. The README, `update.py` and every download URL still say `Denkishi/ssbu-recomp`, which works through GitHub's redirect.
- Maintainer `Denkishi` is a 2016 account with 22 repos. Contributors: Denkishi 232 commits, stephenjayakar 17, xtlg511 3, and five others with 1–2 each. 225 of 258 commits carry `Co-Authored-By: Claude`, and the README says almost all code is AI-written.
- Last push 2026-10-21. There are 49 open issues and 58 forks.
- Workflows exist only for Linux and macOS. **Every Windows `ssbu-runtime-*.zip` was uploaded by Denkishi by hand.** The pinned one (`runtime-6de107d`, SHA-256 `6432fd0a…e9c6e`) matches GitHub's digest and the hash in `install.py`.

**The runtime package** (`ssbu_native.exe`, SDL3.dll, ssbu_glslang.dll, opus.dll, manifest)
- All files are unsigned.
- **Imports of `ssbu_native.exe`:** full WS2_32 (socket, connect, getaddrinfo, WSAPoll …), ShellExecuteA/W, CreateProcessA/W, OpenProcess, ReadProcessMemory, SuspendThread/GetThreadContext/SetThreadContext and CreateToolhelp32Snapshot (no WriteProcessMemory or CreateRemoteThread; the README's freeze watchdog dumps every thread's stack), GetUserNameW, and registry reads.
- **Hosts in its strings:** `opensmash-lobby.duckdns.org`, `stun.l.google.com`, and test placeholders (example.invalid, 10.x, 192.0.2.1). These match `docs/ONLINE.md`.
- No webhooks or paste sites.
- SDL3.dll is byte-identical to the one in the B2recomp builder, which equals the official SDL3-devel-3.4.18-VC.zip (see section 2).

**Shipped scripts (all read for downloads, process launches and key handling)**
- These were read in full:
  - `Install SSBU.bat`, `Play SSBU.bat`, `runtime\build_glslang.bat`;
  - `scripts\bootstrap.ps1`, `install.py`, `update.py`, `find_inputs.py`;
  - `tools\extract\romfs_extract.py` and `dump_folder.py`.
- The long GUI and build scripts were grepped for every download, process launch and registry call, and each hit was read in context: `installer_window.ps1` (1,382 lines), `setup.py`, `run.py`, `precheck.py`, `fetch_media.py`, `shortcuts.py`, `make_release.py` and `installer_gui.py`.
- **`Install SSBU.bat`** runs `powershell -ExecutionPolicy Bypass -File scripts\bootstrap.ps1`.
  - That downloads the python.org 3.13.16 embeddable zip and pip 26.2.1, both SHA-256 pinned.
  - Then it runs `pip install -r requirements.txt` (numpy, lz4, zstandard, Pillow, unicorn, capstone, pycryptodome). These are version-pinned but **not hash-pinned**.
  - It runs `Unblock-File` over the whole repo, then starts `installer_window.ps1` hidden.
  - Fallback: if the private Python fails, it downloads and silently runs the python.org installer (SHA-256 pinned, per-user).
- **`install.py` downloads:**
  - SDL3, Vulkan-Headers, glslang and ImGui, all SHA-256 pinned to their official releases;
  - two suyu source files (pinned);
  - libopus from repo.msys2.org (pinned);
  - the **runtime zip, an FFmpeg build and LLVM 9.0.0**, from the maintainer's own Releases. These are pinned by hash but are all hand-made by the maintainer. The LLVM zip is described as the official installer's files extracted with 7-Zip; I didn't verify that.
  - If the prebuilt runtime can't be used, it offers to install the MSVC Build Tools through `winget` (in a visible console, on a button press).
- **Self-update (`scripts\update.py`, step 1 of every install and Resume).**
  - "Check for updates first" is ticked by default (`installer_window.ps1:423`).
  - In git mode it fast-forwards to `origin/main`. In ZIP mode it downloads `codeload.github.com/Denkishi/ssbu-recomp/zip/<tip of main>` and overwrites every changed tracked file.
  - **Then `install.py` re-executes itself with the new code.** There is no tag, signature or hash, and it doesn't ask. Any commit pushed to `main` runs on your PC with your user rights at the next install or Resume.
  - That is worse than SOTN's updater (which at least asks before installing a release).
- **Shortcuts:** desktop and Start-menu `.lnk` files via PowerShell `WScript.Shell`. There are no Run keys and no scheduled tasks.

**prod.keys (same bar as smm2.md): passes**
- `find_inputs.py` reads only key **names**, to check that `header_key`, `key_area_key_application_*` and `titlekek_*` exist.
- `install.py` passes the path in `SSBU_PROD_KEYS`. It never copies the file and never prints a value, and `install_state.json` records the path only.
- `romfs_extract.py` decrypts in pure Python (pycryptodome AES-XTS/CTR) locally.
- None of the scripts that touch keys import a network module. The only network code is in `update.py`, `fetch_media.py` and `install.py`'s fetchers, which never receive key data.

**Network at run time**
- **Online play is ON by default.** At start the game joins the public lobby at `opensmash-lobby.duckdns.org:39500`, a dynamic-DNS name that whoever controls it can repoint.
- It sends a player name that defaults to **your Windows user name**.
- Turn it off with F1 → Experimental → Online play: OFF, or `online_mode = off` in `config\graphics.ini`.

**Couldn't verify:** that the hand-uploaded `ssbu_native.exe` matches its source (no Windows CI, not reproducible), and the contents of the LLVM and FFmpeg zips against upstream.

**If you use it anyway:** untick "Check for updates first", set `online_mode = off` before the first start, and firewall `ssbu_native.exe`.

---

## 2. bayo2: K0NL/B2recomp v0.3.3

**Verdict: low–medium (provenance). Add it.**

**What it needs**
- Bayonetta 2 with **update 1.2 (v131072) applied**, as decrypted, extracted `exefs\` (main, sdk, subsdk0, rtld, main.npdm) and `romfs\` (data000–006.cpk, movie\, sound\).
- `.nsp/.xci/.nca/.nsz/.xcz` files anywhere in the folder are refused, and nothing reads keys.
- `scripts/setup.py` pins SHA-256 and sizes for every ExeFS file (main `95b2d654…3356e`, build ID `f19b2e01e1794f933a9720c1404bb6f6`), plus three RomFS files and a digest of the whole RomFS file list (1,643 files, 13,480,389,777 bytes).
- The base v0 is recognised and refused.
- **Region:** the hashes come from the author's own dump, and its region isn't stated. The error text allows "another update or region". The author's commits are in UTC−5, so a US dump is likely what was hashed, but this is unverified. A US XCI/NSP has to be extracted first, for example with an emulator's "Extract RomFS/ExeFS" with the update applied.
- **Handover:** `B2recomp.exe` → Browse… or drag the folder onto the window → Build. There is no CLI flag for the dump. `Build B2recomp.bat <dump>` is the console alternative. The dump path is remembered in `build\setup_state.json`, and `targets\romfs` is a junction to the dump.
- **Where things live:** saves in `build\play\userdata`; settings in `config\graphics.ini`, `config\controllers.ini` and `config\mods.ini`; logs in `build\logs`; mods in `mods\`; shader cache in `cache\vk`.

**Provenance**
- Owner `K0NL` is a 2024 account with 2 public repos and 31 followers. The repo was created 2026-10-17 under GPL-3.0. It has 36 commits, all by K0NL; one external PR (#48, Zexyen) was merged.
- The lifter and runtime started as a copy of ssbu-recomp `3a96916`, and the changes are marked `[Recomps#1]`. AI-assisted, as stated in the README.
- **There are no workflows: every builder zip was uploaded by hand.** v0.3.3's SHA-256 `44be49c5…b7ed46` equals GitHub's digest and the hash printed in the release notes.
- `v0.3.4` is committed (`4612e4b`) but not released yet.

**Package contents (6,067 files, 411 MB unpacked)**
- **Source:** all 129 source files are byte-identical (git blob hashes) to commit `26c45d7`, the tag's target. The only extras are `B2recomp.exe`, `Build B2recomp.bat` (identical to `scripts/package/build.bat`), `VERSION`, `THIRD-PARTY-NOTICES.md` and `config/defaults/*.ini` (identical to the repo's `config/*.ini`).
- **`deps\llvm-mingw`:** all 5,057 files are byte-identical to the official `llvm-mingw-20260922-ucrt-x86_64.zip`. The official zip matched its GitHub digest `e3ad77d1…`.
- **`deps\SDL3`:** all 89 files are byte-identical to the official `SDL3-devel-3.4.18-VC.zip` (`78d84602…`).
- **`deps\python` (3.13.15):**
  - 580 files are byte-identical to the official python.org NuGet package `python 3.13.15`.
  - `sqlite3.dll` differs from the NuGet build but is validly PSF-signed. `zlib1.dll`, `_ctypes_test.pyd` and `python_lib.cat` (from the full installer) are PSF-signed too.
  - The lz4 4.4.5 and Pillow 12.3.0 site-packages are byte-identical to the PyPI cp313 win_amd64 wheels, whose digests matched PyPI.
  - No `.pth` or `sitecustomize` files.
- **`deps\ssbu_glslang.dll`:** unsigned, imports only the MSVC runtime and CRT, no network. It isn't identical to SSBU's copy, but it's built from the same 3.7 KB shim.
- **`deps\msvcp140.dll` and `vcruntime140*.dll`:** validly Microsoft-signed.

**B2recomp.exe (the launcher; `launcher/launcher.c`, built with the bundled llvm-mingw)**
- Unsigned.
- Imports: user32/gdi32/comctl32/uxtheme/dwmapi/msimg32/ole32, SHELL32 (drag-drop, `ShellExecuteW` to open folders in Explorer), and KERNEL32 `CreateProcessW` plus job objects (it starts `deps\python\python.exe scripts\setup.py`, the game and the pad tools).
- **No ws2_32, wininet, winhttp or urlmon.**
- Strings: only github.com/llvm (toolchain), python.org, gamebanana.com (the mod link in the help text) and the MS manifest schema.

**Scripts:** `Build B2recomp.bat`, `scripts\play.ps1`, `gfx_compare.ps1`, `run_boot.ps1` and `runtime\build_glslang.bat` were read in full; they only set environment variables and start local files. All the Python was grepped for urllib/sockets/subprocess. The only subprocesses are clang/lld, nso2elf, `mklink /J`, `tasklist`/`taskkill` (bench) and `wevtutil` (the Report… button reads Application crash records into a local zip). Nothing downloads.

**The game it builds:** `runtime/nnnet_c4a.inc` puts the game's BSD sockets on Winsock but only the loopback network 127.0.0.0/8 exists. Connect or SendTo anywhere else gets `ENETUNREACH`, and binding to 0.0.0.0 binds to loopback. Its resolver does pass names to Windows `getaddrinfo`, so a DNS lookup can happen, but nothing can connect out. Tag Climax online says "Not connected to the Internet".

**Updater:** none. You update by unzipping over the old folder; B2recomp.exe notices and rebuilds what changed.

**Game data:** the builder holds none (it compiles on your PC), so it can go in the archive. `build\`, `targets\`, `cache\` and the generated `runtime\gen\*` are derived from your dump and must stay local; the launcher's overlay install never deletes them.

**Couldn't verify:** that `B2recomp.exe` was built from `launcher.c`. There's no CI, and I didn't rebuild it, because running the bundled compiler would mean executing downloaded code.

---

## 3. hwde: sonsegajp/HWDER v0.1.2-test2

**Verdict: low–medium (provenance). Add it, with `archive: false`.**

**What it needs**
- The **base game NSP** (title `0100AE00096EA000`, v0) plus your `prod.keys`.
- No update support (issue #14) and no version check. The release PDB path names a `[0100AE00096EA000][v0][Base]` folder, so the code was recompiled from v1.0.0.
- XCI is not read. Extracted `exefs\` + `romfs\` folders beside the exe also work.
- Issue #13 asks for "Asian version support", so the Asian release is a different title; the Western release fits a US dump.
- **Handover:** the first `*.nsp` beside `hwder.exe` (or in `game\`), or the path in `HWDER_NSP`.
- **Keys:** looked for in this order: `HWDER_KEYS`, `prod.keys` or `keys\prod.keys` beside the exe, `%USERPROFILE%\.switch\prod.keys`, `%APPDATA%\yuzu\keys\`, `%APPDATA%\Ryujinx\system\`. `title.keys` beside the keys file is used if the NSP has no ticket.
- **Where things live:** `hwder_settings.ini`, `hwder.log`, `save\<title>\…`, `cache\` and `pipeline_cache.bin`, all beside the exe.

**Provenance**
- Account `sonsegajp` (id 51076133) was created 2019-05-27 and has 16 repos. Its commits are authored as `drewb583`, the account's earlier login (same id).
- The repo was created 2026-10-03 under MIT plus a note. It has **5 commits**: the whole project landed in one initial commit, and the AMD fixes are on the `amd-fixes` branch.
- 17 issues from 16 different users read like organic bug reports.
- **No workflows: every zip was uploaded by hand.** The release `hwder.exe` embeds the PDB path `C:\Users\<author>\Downloads\Hyrule Warriors… [0100AE00096EA000][v0][Base]\HWDER\build\release\hwder.pdb`, so it was built on the author's PC.
- v0.1.2-test2's SHA-256 `dd162fc3…fd8d4` equals GitHub's digest. The latest stable is v0.1.1 (2026-10-03); the two newer builds are prereleases.

**Binaries**
- The zip holds `hwder.exe` (86 MB), `hwder.pdb`, a default `hwder_settings.ini`, `README.txt` and an empty marker file. There are no DLLs and no scripts.
- `hwder.exe` is unsigned.
- Imports: dbghelp (symbolises its own crash reports), winmm, **bcrypt** (AES for NCA decryption), kernel32, user32, gdi32, SHELL32 `ShellExecuteW` (one import, which comes from Dear ImGui), ole32, imm32, dwmapi, and MFPlat (movies).
- **No WS2_32, WinHTTP, WinINet or urlmon**, and no CreateProcess or remote-thread APIs.
- Strings: only Dear ImGui's github.com/dearimgui.com links. No IPs, webhooks or paste sites.

**prod.keys: passes, in the strongest form.** `fs/nsp.cpp` reads the keys file into memory, decrypts the NCA header (AES-XTS) and the content (AES-CTR) with Windows CNG, and logs only the keys file's path and the number of keys. The binary has no network imports at all, so the keys can't leave the machine through it.

**Game data:** `hwder.exe` *is* the recompiled game code (Nintendo/Koei Tecmo's AArch64 code translated to x64), even though the repo holds none. So the entry is `"archive": false`.

**Updater:** none. **Scripts in the release:** none. The repo's `tools\*.py` and `screenshot.ps1` aren't shipped.

**Couldn't verify:** that the exe matches the source (it needs the game to regenerate, and there's no CI).

---

## 4. mhgu: morerokk/MHGURecomp 0.10.2

**Verdict: low–medium (provenance). Add it, with `archive: false`.**

**What it needs**
- Monster Hunter Generations Ultimate **1.4.0**: decrypted `exefs\` from the 1.4.0 update, plus the base `romfs\` with the update merged. Ryujinx's "Extract with patches applied" produces exactly this.
- Title `0100770008DD8000` (the Western release; Japan's is MHXX).
- `main.c` checks the NSO build ID `FB08F1D20FD1204F` and refuses anything else. No keys are used.
- **Handover:** a fixed folder, `data\exefs` + `data\romfs` beside `mhgurecomp.exe`. A positional argument or `MHGU_GAME_DIR` also works, but it skips "standalone" mode: the version check, saves in `%APPDATA%`, `log.txt` and the mods/cheats folders. So the entry has the user place or junction the folders in `data\` instead of passing `%ROM%`. The launcher's `copyTo` copies files, not folders.
- **Where things live:** settings in `mhgurecomp.ini`; saves in `%APPDATA%\MHGURecomp\save\save_0`; `log.txt`, `mods\`, `cheats\`, `cache\` and `shots\` beside the exe.

**Provenance**
- Owner `morerokk` is a 2013 account with 48 repos. The repo was created 2026-10-22 under MIT, with 153 commits: morerokk/Rokk 102, Huss3A 17, claude 10, and Oddity-git, kzdixon, mhvuze and three more with 1–8 each.
- 108 commits carry `Co-Authored-By: Claude`.
- The contributors' merged PRs (FSR, ultrawide fixes, Forge ImGui) show a real community.
- **No workflows: every zip was uploaded by hand.** The 0.10.2 Windows zip's SHA-256 `e508c126…49cc81` equals GitHub's digest.

**Binaries**
- All unsigned.
- **`SDL3.dll`, `libiconv-2.dll` and `libshaderc_shared.dll` are byte-identical** to the DLLs in MSYS2's `mingw-w64-ucrt-x86_64-sdl3-3.4.18-1`, `libiconv-1.19-1` and `shaderc-2026.4-1` packages, downloaded from repo.msys2.org.
- **`mhgurecomp.exe` imports:** SDL3, vulkan-1, shaderc, bcrypt (only `BCryptGenRandom`), SHELL32 (`SHGetKnownFolderPath`, `ShellExecuteW`), user32 clipboard, version.dll, and **WS2_32** (socket/bind/listen/accept/connect/sendto/getaddrinfo).
- **No HTTP libraries**, and no CreateProcess.
- **Strings:** only library and documentation URLs: imgui, the msys2 MINGW-packages repo, gcc.gnu.org, gpuopen.com, ffmpeg.org, streams.videolan.org, and michaldrobot's ShaderFastLibs. No IPs or webhooks.
- **`mhgugame.dll`** (94 MB, the recompiled game) imports only 4 KERNEL32 functions, the CRT, and the host exports of `mhgurecomp.exe`.

**Network:** this is the game's Local Wireless (LDN) emulation only (`runtime/net/ldn.c`, `vsock.c`).
- While you **host** a Local Wireless hub it listens on TCP + UDP `39500` on **all interfaces** (`INADDR_ANY`). It finds and answers LAN players by UDP broadcast, and connects to the `Join =` addresses in the ini.
- There is no telemetry, no update check and no server of the author's.
- The game's online menus are unavailable.

**Scripts:** `run-game.bat` and `run-debug.bat` are in the repo only, not shipped. They only set `MHGU_HOME` and start the exe.

**Game data:** `mhgugame.dll` is Capcom's code recompiled. `bonus\system` is a 5 MB **donor save** carrying the free event quests, item packs and Palicoes, which it copies into your save on the second start (`BonusContent = Off` stops it). Both are game data, so the entry is `"archive": false`.

**Updater:** none.

**Couldn't verify:** that the exe and DLL match the source (needs the game, and there's no CI). Also the origin of the donor save; it's someone's real MHGU save file.

---

## Overall

- **Add:** bayo2, hwde and mhgu, all low–medium for the same reason: a single, mostly-AI-assisted author uploads unsigned builds by hand with no CI.
  - **bayo2** is the best of the three: its entire toolchain is byte-identical to upstream and its source matches the tag.
  - **hwde** has no network code at all.
  - **mhgu**'s third-party DLLs match MSYS2.
- **Don't add:** ssbu.
  - Its keys handling is fine.
  - But by default its installer replaces and re-runs its own code from the tip of `main` without asking, ships hand-built binaries, and joins a public dynamic-DNS lobby, sending your Windows user name.
  - It also has no installable release the launcher could track.

## Re-check 2026-12-15: MHGU Recomp (morerokk/MHGURecomp), release 0.22.4

Since this audit the project added an updater (mhgurecomp-updater.exe, asks before updating) and internet multiplayer through the author's hub server, which the game contacts by default when you host or search for hubs (Server = Off turns it off). The server relays connections; with Direct = On (default) it also passes each player's IP address to the other. Linux and Android builds were added. Risk unchanged (low-medium); the catalog notes now say all of this. Source: the repo README and runtime/config.c defaults.
