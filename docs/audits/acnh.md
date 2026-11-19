# ACNH audit: Animal Crossing: New Horizons (ACNHRecomp)

Audited 2026-11-09. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-acnh\`. They were listed and extracted with Windows `tar.exe`, hashed and parsed by read-only scripts:
- `pe-imports.mjs` and `dino-strings.mjs`;
- a small string grep;
- a CNMT reader that decrypts only the few KB of the dump's `.cnmt.nca` metadata in memory with the user's `prod.keys`. It prints no key material and writes nothing.

The user's dump was only listed (`tools/switch-unpack.mjs list`) and read at the header and CNMT.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| acnh | **Low–medium** (provenance: closed-source importer) | Player zip: Nycolazs, **byte-identical to the GitHub Actions artifact** of the tag. Importer: Nycolazs by hand, no CI, no source | no (VC runtime Microsoft-signed) | Launcher: notify-only GitHub release check. Game: Local Play between PCs (opt-in), Discord IPC (off). No Nintendo servers, no telemetry | none (notice only) | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of these:
- the release zip;
- the importer exe;
- the 56 extracted player files;
- the 12,042 extracted importer files.

---

## acnh: Nycolazs/ACNHRecomp v0.8.1 (+ ACNH-Recomp-Importer 1.0.6)

**Verdict: Low–medium (provenance). Add it.**

The part this repo publishes, the launcher and the player, has good provenance: CI-built and byte-identical to the Actions artifact of the tagged commit. Its network use is small and documented.

The catch is that the player holds no game code. It loads `game\windows-x64\acnh_game.dll` from a game folder that only **ACNH-Recomp-Importer** can make. The importer:
- is a separate, **closed-source** binary, despite the README calling it "free and open source";
- is hand-uploaded to a releases-only repo;
- takes your `prod.keys`;
- generates the code that runs.

Static checks of the importer turned up nothing bad:
- no HTTP client and no socket imports in its own code;
- every third-party piece in it is byte-identical to official builds.

Still, its core (`nxcore.dll`) can't be reproduced. That keeps the rating off Low.

### What it needs

- **Game:** title `01006F8002326000`, one worldwide title, so a US cart fits.
  - The importer takes the **base game as NSP or XCI** plus an **update** (it calls the update "Required"), your `prod.keys`, and optionally `title.keys`.
  - **NSZ/XCZ are not read** (issue #48 is still open).
  - Plain exefs/romfs folders are refused. The launcher and `tools/setup_acnh.py` only accept a folder whose `game.ini` first line names ACNHRecomp-Importer and that has `.import\complete`.
- **Version** (`docs/VERSIONS.md`, `games/acnh/versions.txt`, keyed by main's build ID):
  - **3.0.2** (v2162688, main `FCD2BB23…`) and **3.0.3** (v2228224, main `FF1D1C05…`) get every fix: native 60 FPS, wide aspect ratios, mouse, keyboard typing and the Phive guard.
  - **2.0.7** (`0948E487…`) and **1.0.0** (`7FC1BAFF…`) play, but with fewer fixes.
  - **Any other version** builds without hooks, and the doc says "the picture stays black" because the clear-on-bind fix is missing.
- **The user's dump** (`switch\Animal Crossing New Horizons.xci`, 7.53 GB): the secure partition holds two CNMTs.
  - **Application `01006F8002326000` v0** (1.0.0, requires system 9.0.0).
  - **Patch `01006F8002326800` v1114112**, which is release 17 = **update 1.8.0** (Feb 2021, key generation 11).
  - **1.8.0 isn't a supported version**, so as-is the importer would build an unhooked game that the docs say shows a black picture. **The user needs the 3.0.2 (or 3.0.3) update NSP dumped from their own Switch.** The XCI is fine as the base.
  - `prod.keys` goes up to `master_key_15`, which is new enough for 3.0.x (SDK 20.5).
- **Handover:** none from the launcher. The user runs the importer once:
  1. Pick the base, update and keys, plus an output folder (about 14 GB free; romfs alone is about 10.5 GB).
  2. It extracts the game, writes `exefs\`, `romfs\`, `aoc\`, `game.ini` and `gen\` (generated C++), and compiles `game\windows-x64\acnh_game.dll` with its bundled zig.
  3. Then `ACNHRecomp Launcher.exe` asks once for that folder, remembers it in `launcher.ini`, and starts `acnh.exe` with `NX_DATA_ROOT=<folder>`.
  The entry sets `NX_LAUNCHER_INI=%GameDir%\launcher.ini` (a variable the launcher reads in `files.cpp`) so that state stays with the install. The notes tell the user to put the importer output at `<game folder>\game` (preserved).
- **Where things live:** everything is in the importer's game folder (the data root).
  - `config.ini`;
  - `user\device_save\` (the save);
  - `user\profiles\` and `user\backups\` (10 newest kept);
  - `mods\<name>\romfs\` (LayeredFS);
  - `nx_play.log`.
  Launcher settings: `%APPDATA%\ACNHRecomp\launcher.ini`, or `NX_LAUNCHER_INI`.
- **Requirements:**
  - Vulkan 1.3. On Windows + AMD a present pass is on by default.
  - AVX2: the launcher refuses CPUs without it (#46).
  - Windows 10/11 x64.
  - Known: a 60 FPS balloon-shooting crash (#58). Use 30 FPS for balloons.

### Provenance

- Owner `Nycolazs` (Nycolas Rocha, Brazil) is a 2018 account with 23 repos and 64 followers. Related projects of the same kind: EoWRecomp (117★), WindWakerHD-Android-Plus (128★) and a LASRecomp Android fork (231★).
- The repo was created 2026-10-21 under MIT. It has about 298 stars and 30 forks, and is based on SuperMarioWonderRecomp.
- 275 commits. Nycolazs 184, SirOMGitsYOU 30, erickgodev 29, vzeol 12, Rafacasari 10, YaBoi69er 5, AloneAtWar 3, RonyNjr 1, cashcon57 1.
- 83 issues/PRs from many different reporters (crashes, GPU bugs, Android devices), which looks organic. Stargazer lists are hidden by GitHub, so they couldn't be sampled.
- The README says nearly all code and docs were written by Claude (Claude Code), directed and tested by a person.
- **Player zip:**
  - `ACNHRecomp-v0.8.1-windows-x64.zip` has SHA-256 `627d1b81…a03aff`. That equals the GitHub release digest **and** the artifact digest of Actions run 42624705295 ("Build", `workflow_dispatch` by Nycolazs on 2026-11-09), built from `a9c53e0c`, the commit tag `v0.8.1` points at.
  - The workflow (`.github/workflows/build.yml`) builds on `windows-2022` with clang-cl, SDL3 3.4.16 from libsdl's release, Vulkan-Headers 1.4.357 and vcpkg libvpx/libvorbis.
  - The release asset itself was attached by hand from that artifact.
- **Importer:**
  - Published at `Nycolazs/ACNHRecomp-Importer-Releases`, a repo holding only a README and `FUNDING.yml`, with **no source and no workflows**. All four platform builds are attached by hand.
  - v1.0.6 Windows exe: SHA-256 `3926b105…9f5`, 101.7 MB, about 1,284 downloads.
  - The ACNHRecomp README points users to Discord for it, though the GitHub releases repo is public.

### Binaries (player zip, 56 files)

- **Unsigned:** `acnh.exe` (6.7 MB player), `ACNHRecomp Launcher.exe` (2.8 MB) and `SDL3.dll`.
- **`SDL3.dll`** (3.4.16) is byte-identical to the copy in the installed OpenCE/Halo CE, which group 9 matched to the official SDL 3.4.16 build.
- **Microsoft-signed:** the VC++ runtime DLLs.
- **`acnh.exe` imports:**
  - SDL3, `dxgi`, `winmm`, `IMM32` and the clipboard;
  - `ShellExecuteW` (opens folders and URLs);
  - Winsock with `getaddrinfo`;
  - `Toolhelp32`/`Suspend`/`GetThreadContext`, used on its own threads for crash reports and guest-thread control. These don't touch other processes.
  - It has no registry, no `WinHTTP`/`WinINet` and no injection APIs.
- **Launcher imports:** SDL3, Winsock, `CreateProcessW` with job objects (runs `curl` and the player), and `IShellLink` (the "Add to desktop" shortcut, only on click).
- **Strings:** only `api.github.com/repos/Nycolazs/ACNHRecomp/releases/latest`, `discord.gg/VJW9Dtdu7a`, GitHub credit links, Instagram/GitHub profile buttons, the SOAP/UPnP schemas and the SSDP multicast `239.255.255.250`. There are no webhook, pastebin or telegram strings.
- **One PowerShell line:**
  - It is `powershell -NoProfile -Command "Compress-Archive …"`, in `bug_report.cpp`.
  - It zips the problem report locally, only when the user presses *Create problem report*.
- **Shipped script:** `Start ACNHRecomp.bat` is three lines that start the launcher.
- **Game data in the zip:**
  - `mods\ptbr\romfs\…` holds 36 files: modified `Message\*.sarc.zs` and `Layout`/`Model` archives from a fan pt-BR translation.
  - `mods\speedfix60\romfs\…` holds tmouh's 60 FPS `Bcsv` and `Pack\StaticParam.pack`.
  - These are edited Nintendo files, despite the README's "none of them has any part of the game". The entry sets **`"archive": false`**.

### The importer (static)

- **The exe:**
  - It is a 208 KB stub (unsigned; MSVC; imports only file, `CreateProcessW` and `SHFileOperationW`) with a 101 MB ZIP payload appended (`NXIPAYLD` trailer).
  - The payload holds 12,042 files. When run, it unpacks to `%LOCALAPPDATA%\ACNH Recomp Importer` and starts `acnh_importer.exe`.
- **The UI:**
  - It is Flutter (Dart 3.13.7). Its own packages are `acnh_importer/{core,extract,home,i18n,main,platform,state,theme}` plus `file_selector` and `ffi`.
  - The AOT snapshot contains **no `HttpClient` class and no `http` package**, only the stock `dart:io` socket patches every Flutter app links.
  - `_ProcessImpl` is present: it runs zig and the shader tool.
  - Its own text says "Nothing leaves your device."
- **`flutter_windows.dll`** is byte-identical to Google's official engine build `cf636b1d…` (`windows-x64-release/windows-x64-flutter.zip`).
- **`nxcore.dll`** (2.5 MB, unsigned, no source) is the core: NCA/XCI decryption, extraction and a C++ port of the recompiler. It also embeds the runtime headers.
  - Imports: file APIs, `CreateProcessW` and memory status only. It has **no Winsock or HTTP**.
  - Strings: "keys: %zu named keys, %zu title keys (values are never shown)", the `game.ini`/`.import/complete` markers, and the recompiler's C++ templates. There are no URLs, domains or IPs.
- **`tools\zig\`**: all 12,018 files are byte-identical to the official `zig-x86_64-windows-0.17.0.zip`. That zip's SHA-256 `b5663f69…c428` matched ziglang.org's index. The same `zig.exe` is already in LAS, BotW, SMM2 and others.
- **`tools\shaders\spirv_harness.exe`** (4.5 MB, unsigned) is a .NET NativeAOT build of the Ryubing shader translator. It has standard runtime imports only, and no URLs besides `aka.ms` runtime links.
- **What can't be verified:** that `nxcore.dll`'s generated C++, and so `acnh_game.dll`, contains only the recompiled game.
  - Mitigation: the generated C++ stays in the game folder's `gen\`. The repo's own `tools/setup_acnh.py` can rebuild from the same folder with the public Python recompiler (Python, VS Build Tools, 1–2 hours).

### Network

- **Launcher update check:**
  - On each start, a background thread runs `curl` against GitHub's latest-release API.
  - If the tag is newer, it shows a notice with a link to the release page (URLs outside `github.com/Nycolazs/ACNHRecomp/` are replaced).
  - It downloads nothing and runs nothing.
  - Off: *Settings > Look for new versions…* (`launcher.update_check = 0`).
- **Nintendo online** (Dodo codes, Nook Link, Dream Suite): not implemented. The game sees a console with no internet.
  - An open PR #78 proposes a third-party "Nextendo Online" for 3.0.3. It isn't merged; re-check if it lands.
- **Local Play between PCs** (`hle_ldn.cpp`, `ldn_*.cpp`) stays off until *Online* is turned on (`online.enabled = 1` or `NX_LDN=1`).
  - It uses UDP broadcast discovery on the LAN, TCP port 39500 for the host, and UPnP/SSDP to the router to open and close that port while an island is open.
  - Friends connect directly by address. There is no project server, and the public address comes from the router, not from a web service.
  - The doc warns to play only with people you trust.
- **Discord Rich Presence:** local IPC pipe only, and nothing happens unless `discord.client_id` is set.
- **Mods:** since 0.6.2 the pt-BR and SpeedFix files are copied from the package, not downloaded (`mod_fetch.cpp`). Turn it off with `game.mod_fetch = off`.
- **Telemetry:** none. Crash and problem reports are written to the desktop for the user to send by hand.

### Other ACNH ports

None worth adding. GitHub has no other New Horizons PC port; searching for ACNH turns up spawner, turnip and design tools, and an empty `ACNH-Decomp` with 0 stars. The "Animal Crossing PC port" stories in the press are the GameCube decomp port (ACGC-PC-Port), a different game. ACNHRecomp is the only option, so the Eden tile is the alternative.

### Unverified

- The contents of `nxcore.dll` and what it generates (closed source); `acnh_importer.exe`, `app.so` and `file_selector_windows_plugin.dll` weren't matched to any reference build.
- That the importer accepts an XCI base together with a separate update NSP when the XCI already carries 1.8.0. The UI asks for the update as its own file, so this is expected but untested.
- The macOS, Linux and Android packages (not downloaded).
