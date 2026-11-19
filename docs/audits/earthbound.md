# EarthBound audit: TheRunaway5/Phase-Distorter 0.5

Static analysis only. Nothing was run, and no ROM or game asset was downloaded. Downloads went into new empty folders under `<scratchpad>` (`audit-earthbound\`, `audit-earthbound-src\`, `audit-earthbound-sdl2\`). My parsers (PE headers/imports/TLS, strings, symbol and source cross-checks) ran with `python -I` from a separate scripts folder, reading those files by path.

**Verdict: low–medium.** I found no malicious indicators, and the shipped exe traces closely to the public source at the tag. What keeps it above "low" is trust in the uploader, not anything in the code:
- The account is anonymous and was created the same day as the repo.
- The Windows build is compiled by hand: there is no Windows CI, and the exe is unsigned.
- I can't rebuild the exe byte-for-byte to prove it matches the source.

**Recommendation: add it.** The launcher setup needs no mitigations. Optionally, firewall-block `Phase Distorter.exe`; it has no network code.

| | |
|---|---|
| Asset | `Phase-Distorter-0.5-windows-x86_64.zip`, 14,353,099 bytes, SHA-256 `195d8b2f…28ad` |
| Uploader | **TheRunaway5 by hand.** The only workflow is "macOS release" (workflow_dispatch, macOS only). |
| Signed? | No. `Phase Distorter.exe` has no certificate table. `SDL2.dll` is unsigned, as upstream ships it. |
| Network | None. There are no socket/HTTP imports, and the only URLs are the gcc bug-report and ImGui FAQ texts. |
| Self-updater | None. |
| Defender | `MpCmdRun -Scan -ScanType 3 -DisableRemediation` reported "found no threats" for the zip and for the extracted folder. |
| ROM | **EarthBound (USA)**, headerless SHA-1 `d67a8ef36ef616bc39306aa1b486e1bd3047815a`, SHA-256 `a8fe2226…f02e` |

---

## Account and repository signals

- **Owner `TheRunaway5`.** Created 2026-09-27 03:26Z, about 2 h before the repo (05:43Z). No name, bio, blog or location. 3 followers and 5 public repos:
  - Phase-Distorter.
  - `Seven-Needles`: "A PC port of Mother 3", empty (size 0).
  - `Halo-2-Decompiled` and `Halo-2-PC-Website`, both from October.
  - A fork of `gbadisasm`.
  - This looks like a new single-purpose handle for a burst of game-porting work. The account is anonymous, but nothing marks it as a throwaway malware account.
- **Repo.** MIT license, 590 MB, because it commits the release zips (`releases/`) and the prebuilt binaries (`launchers/`) next to the source. 124 stars, 9 forks, 14 issues/PRs.
- **Commit history: 35 commits, linear.** It opens with a 300-file "First release" dump (+823,781 lines) at 05:44Z on day one, then steady incremental work until 0.5 (2026-10-19). I checked all 27 PushEvents in the public event feed; the feed covers the repo's whole life. Every push's `before` equals the previous head, so there were **no force-pushes**.
  - The contributors are TheRunaway5 (32 commits) and **s-ilent** (3 commits). s-ilent is a 2015 account with 95 repos and 59 followers. They contributed PR #9 (frame pacing); the owner reviewed it in detail and merged it, keeping their commits.
- **Stars.** The REST stargazers endpoint, its GraphQL connection and the web page all returned 404 or empty for every repo I tried, so I used the 129 `WatchEvent`s in the public event feed instead. That covers every star; 124 remain.
  - All 129 accounts still exist.
  - Account creation years spread from 2010 to 2026. Only **6 accounts were under 90 days old when they starred**, and 14 were under a year old.
  - 33 accounts have 0 repos and 0 followers. That's typical lurker accounts for a game-port repo.
  - **One star is the owner's own.**
  - Timing: 41 stars came on 2026-10-05. That day's stars are spread across 12 hours (12:00–23:59Z), and **no 10-minute window holds more than 4 stars**. This looks like a link-share spike, not a bot batch. The same day brought the Steam Deck issues (#5–#8).
  - Download counts match real interest. The Windows zips were downloaded 858 times (0.2.1), 733 times (0.4) and 392 times (0.5).
  - **No sign of purchased or inflated stars.**
  - Issue #11 is a "GithubStarMate" star-exchange invitation, i.e. spam. The owner closed it without replying.
- **Issues.** The 13 real issues and PRs come from established accounts created between 2012 and 2024, with screenshots, save-state attachments, and back-and-forth with the owner about fixes (NPC loading in widescreen, glibc, the debug menu). These look like genuine users.
- **Upstream credit, verified.** NOTICE.md credits the **Herringway/ebsrc** EarthBound/Mother 2 disassembly (a 2018 repo with 187 stars) at revision `0197d6c1`. That commit exists (2024-07-22, "fix some more raw addresses").
  - I extracted every assembly path cited in `generated/{us,jp}/program_index.json`. **All 1,911 US and 1,834 JP `src/...asm` paths exist in ebsrc at that revision.**
  - Spot check: `generated/us/program/text_02.cpp` reproduces `src/text/ccs/wallet_decrease.asm` line by line (`:11 TXA`, `:12 STA @LOCAL01`, `:13 LDA CC_ARGUMENT_GATHERING_LOOP_COUNTER`…), with the matching 65816 opcodes.
  - The code really derives from ebsrc. The C++ runtime, translator, renderer and importer are the author's own work. The bundled third-party code is Dear ImGui, blargg's snes_spc S-DSP, and the CRT-Lottes shader.

## Release provenance

- **Hand-uploaded.** All 8 releases were uploaded by `TheRunaway5`. 0.5 was published 2026-10-19 19:47:58Z, and its 8 assets were created 19:47:18–26Z. **No workflow builds Windows.** The 12 Actions runs are all "macOS release" dispatches from that day; they built and tested only the macOS zip.
- **The exe was built on the author's machine with a Linux→Windows cross compiler.**
  - The release's `build-info.json` says `x86_64-w64-mingw32-g++ (GCC) 16.2.0` and "runtime_checks: Wine; native Windows hardware not tested". The README says the same.
  - The DWARF strings agree. The only debug info is for the toolchain runtime, under `/startdir/src/gcc` and `/build/mingw-w64-crt/src/mingw-w64-v14.0.0/...`. That is Arch-style mingw-w64 package build paths. No developer home directory leaks.
- **The asset equals the repo's committed copy at the tag.**
  - Tag `0.5` points at `a15209b0` ("Publish verified 0.5 desktop bundles and build records").
  - The downloaded zip's git blob SHA-1 (`326cd4b2…`) equals `releases/Phase-Distorter-0.5-windows-x86_64.zip` at that commit.
  - The extracted `Phase Distorter.exe` equals `launchers/windows/bin/eb_cpp.exe` (`88c80f93…`).
  - `SDL2.dll` equals `launchers/windows/bin/SDL2.dll`.
  - `install-shortcuts.vbs`, the icon and the licence files equal their repo copies.
- **Checksums are self-consistent.** The GitHub asset digest, the `Phase-Distorter-0.5-SHA256SUMS` asset, `build-info.json` and the zip's own `SHA256SUMS`/`MANIFEST.json` all agree. These hashes all come from the same uploader, so they prove integrity, not provenance.
- **Source record.** `Phase-Distorter-0.5-source-inputs.json` lists 3,047 SHA-256s. **3,046 match the tag's source tarball** byte-for-byte. The one I couldn't check is `launchers/VERSION`, which I didn't extract. 18 files in the tree aren't in the record; all are scripts, screenshots or docs.
- **Does the source plausibly build the shipped exe? Yes, on three independent checks.**
  1. Every C++ identifier in the 15,765 `eb::` mangled symbols left in the exe (it isn't stripped) occurs in the tag's `cpp/` + `generated/` source: 7,302 of 7,616 parsed identifiers. The remaining 314 are fragments from my crude demangler (`ActorCr`, `EEEj`…), not real names.
  2. The last pre-tag source change (`d01e4fc4`, the CRT shader's `mod(floor(gl_FragCoord.x) + 0.5, 3.0)` with its new comment) **is embedded in the exe**, and the old line is not.
  3. The exe's PE link timestamp, 2026-10-19 19:31:53Z, falls 2 s after that commit. The only later commit before the tag (`9351f0a6`) touched docs and a test file, so the exe is built from the tagged app source.
- **Older tags.** `0.2`/`0.2.1` and `0.3`/`0.3.1` share commits, so the older point-release tags don't necessarily mark the source of their binaries. This doesn't affect 0.5.
- **Zip contents (16 files, one top folder `Phase-Distorter-0.5-windows-x86_64/`):** `Phase Distorter.exe` (47 MB), `SDL2.dll`, `install-shortcuts.vbs`, `cpp/resources/phase-distorter.ico`, README.txt, NOTICE.txt, PATCH-NOTES.md, VERSION, MANIFEST.json, SHA256SUMS and `licenses/` (ImGui, SDL2, snes_spc). There's no ROM, asset pack, script interpreter, or DLL other than SDL2.

## Binaries

**`Phase Distorter.exe`:** PE32+, GUI subsystem, ASLR/NX/high-entropy VA, no manifest (so `asInvoker`, no elevation request).
- **Sections.** Normal MinGW layout plus DWARF sections (`/4`…`/123`) and a 5 MB COFF symbol table (108,425 symbols). Section entropy is at most 6.7, with no UPX/packer stub and no appended payload; the overlay is the symbol table.
- **TLS callbacks.** There are 3, all in `.text`. That's the standard MinGW CRT and winpthreads TLS hooks.
- **Imports (complete list):**
  - **SDL2.dll** (74): window, GL, audio, controller, clipboard, `SDL_GetPrefPath`, `SDL_OpenURL`.
  - **OPENGL32** (55).
  - **USER32**: clipboard + `MessageBoxW` only.
  - **SHELL32**: `CommandLineToArgvW`, `ShellExecuteW`.
  - The UCRT `api-ms-win-crt-*` set.
  - **KERNEL32** (84). The items that look notable on that list:
    - `OpenProcess`, `SuspendThread`/`ResumeThread`/`Get/SetThreadContext`, `DuplicateHandle`, `SetSystemTime`, `Set/GetProcessAffinityMask`: winpthreads (`sched.c`, `thread.c`, `clock.c` all appear in its DWARF). Also `DuplicateHandle` in the app's `windows_entry.cpp`, which rebinds stdout/stderr to the parent console.
    - `CreateHardLinkW`, `MoveFileExW`, `RemoveDirectoryW`, `DeleteFileW`: libstdc++ `std::filesystem` and the app's atomic save/pack writes.
    - `LoadLibraryA`/`GetProcAddress`: runtime probes of `kernel32.dll`, `kernelbase.dll` and `libgcc_s_dw2-1.dll`, plus `SDL_GL_GetProcAddress` for GL entry points.
    - `VirtualProtect`/`VirtualQuery`: MinGW pseudo-relocations.
- **Absent:** ws2_32, wininet, winhttp, urlmon/`URLDownloadToFile`, `CreateProcess*`, `WinExec`, `system`/`_popen`, `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread`, every registry API, CryptoAPI/bcrypt. The only randomness is `rand_s`, for temp-file names.
- **`ShellExecuteW` / `SDL_OpenURL`** come from Dear ImGui's `Platform_OpenInShellFn_DefaultImpl` and its SDL2 backend. The app source never calls them, and the binary contains no URL that would be opened.
- **Strings** (171,546 ASCII + 42 UTF-16; scanned for URLs, domains, IPs, base64 blobs and stealer, persistence or LOLBin keywords):
  - **The only URLs are `https://gcc.gnu.org/bugs/` and `https://github.com/ocornut/imgui/blob/master/docs/FAQ.md`.**
  - No IPs, Discord/Telegram/pastebin/webhook strings, or `powershell`/`cmd.exe`/`Run` keys.
  - The "base64-like" hits are all C++ mangled names.
  - "wallet" hits are EarthBound's in-game money routines.
  - `USERPROFILE` comes from the runtime library.
- **Embedded game data.** The exe embeds the US and JP *code-only* import templates: 262,186 bytes of the original 65816 instruction bytes for US, with every data and asset range zeroed. It also embeds the ROM SHA-256 it accepts. Graphics, text, music and maps are only produced by importing your own ROM.

**`SDL2.dll`:** **byte-identical to the official SDL2 2.32.10 release.** Its SHA-256 `53e8fa7e…92e4aa` equals `x86_64-w64-mingw32/bin/SDL2.dll` inside `SDL2-devel-2.32.10-mingw.zip`, downloaded from libsdl-org/SDL (uploader `slouken`, asset digest `f15cff5f…`). Its imports are stock SDL. Its 2025-09-01 link time matches that release.

## Shipped scripts and config

- `install-shortcuts.vbs` (read fully; identical to the repo's root copy) is **optional and never run by the launcher**. It creates `Phase Distorter.lnk` on the Desktop and in Start Menu\Programs\Phase Distorter (or a `--destination` folder), pointing at the exe with the bundled icon. It does no downloads, registry writes or elevation.
- The repo's `launch*.bat` / `install-shortcuts.bat` (not in the zip) only find the exe and forward arguments.
- The zip ships no other scripts. The game's own settings are plain `key value` text files written to `%APPDATA%`.

## Updater and network behaviour

There is none. The C++ source (`cpp/` without `external/`) contains no sockets, HTTP, process creation, registry access or shell execution. The only download commands in the repo are in developer and test tools that aren't shipped:
- `cpp/tests/fetch_*vectors.py` (raw.githubusercontent.com/SingleStepTests).
- The macOS/Linux build scripts' pinned `libsdl.org` SDL2 tarball.

## What the ROM import does (`cpp/src/desktop_application.cpp`, `asset_store.cpp`)

- `--import-rom FILE` reads at most image + 512 bytes. It strips a 512-byte copier header only when the file is exactly 3,145,728 + 512 bytes. Then it **identifies the game by the SHA-256 of the headerless image**:
  - US `a8fe2226…f02e` = EarthBound (USA).
  - JP `1f8cfd13…1a5d` = Mother 2.
  - Anything else is refused (other revisions, patches, translations).
- It copies only the asset ranges into `earthbound.ebpak` under **`SDL_GetPrefPath("ebsrc","EarthBoundCpp")` = `%APPDATA%\ebsrc\EarthBoundCpp\`**. It writes a sibling `.tmp.*` file and then renames it with `MoveFileExW(REPLACE_EXISTING|WRITE_THROUGH)`, so a failed import leaves the old pack intact.
- The ROM and the exe are never modified. Without `--import-only` the game then starts normally.
- Later launches rebuild the image from the pack and re-check the SHA-256 before using it.
- **Everything else the game writes goes to that same `%APPDATA%` folder:** `earthbound.srm` (battery save), `display.cfg`, `display.cfg.controllers` and `snapshots\earthbound\`. ImGui's `imgui.ini` and log file are disabled (`IniFilename = nullptr`), and nothing is written into the game folder.
- `EB_ASSET_PACK`, `--assets`, `--save` and `--config` can redirect those paths. The proposed entry doesn't use them.

## Region

The earlier list's "README says the ROM is JPN" was wrong. The port supports **EarthBound (US, English)** and **Mother 2 (Japan)** as separate imports with separate saves. Your US dump is the primary target. No-Intro / TASVideos list EarthBound (USA) as SHA-1 `D67A8EF36EF616BC39306AA1B486E1BD3047815A`, MD5 `A864B2E5…`. The SHA-256 the game demands appears in its README, its source and its exe.

## Couldn't verify

- A byte-for-byte rebuild of the exe (it needs the author's GCC 16.2 cross toolchain). That it corresponds to the tag rests on the symbol, shader-string and timestamp evidence above.
- Runtime behaviour, including on native Windows, which the author says is untested; they tested under Wine.
- VirusTotal: the hash-only lookup was rate-limited (HTTP 429), so I have no VT result. Nothing was uploaded.
- The stargazer list itself, which GitHub served as 404 for every repo; I used the event feed instead.

## Mitigations

- None required.
- Optional: firewall-block `Phase Distorter.exe`. It has no network code, so nothing should break.
- Don't double-click `install-shortcuts.vbs` unless you want Desktop and Start-menu shortcuts. The launcher doesn't need it.
- Updates are hand-built by one anonymous account. For each new version, re-check that the zip still matches `releases/` at its tag and that it imports no network DLLs before trusting it.
