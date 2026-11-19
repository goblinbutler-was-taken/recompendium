# Audit: smrpg (mstan/SuperMarioRPGRecomp v0.0.5)

Static analysis only (2026-10-23). Nothing was run. The zip was downloaded to `<scratchpad>\audit-smrpg\` and extracted with Windows `tar.exe`. I listed PE imports with my own read-only parser and pulled strings with a plain ASCII/UTF-16 scan. Sources were read at the release tag and at the two pinned submodule commits.

**Verdict: low–medium (provenance).** The build was uploaded by hand from the developer's PC. There's no CI, nothing is signed, and the game code is generated from the ROM, so the exe can't be rebuilt from public source. Everything I could check came out clean:
- Every non-exe file matches the tag or an official MSYS2 package byte for byte.
- The exe has no HTTP client and no outbound socket code.
- There is no updater and no shipped script.
- Defender is clean.

This is the same trust level as the mstan SNES ports already installed (mmx, smw, smetroid): their latest releases were also uploaded by hand by `mstan`.

| | |
|---|---|
| Release | v0.0.5 "packaging update", published 2026-09-22 01:46 UTC. It is still the latest; the repo has had no release since. |
| Asset | `SuperMarioRPGSNESRecomp-windows-x64-v0.0.5.zip`, 6,200,282 bytes, SHA-256 `d9ae72aa…0c2e314f` (equals the GitHub `digest`) |
| Uploader | **`mstan` by hand**. The repo has no workflows and 0 Actions runs. |
| Signed? | No. The exe, SDL3.dll and libiconv-2.dll are all unsigned. |
| Network | None. There is no wininet/winhttp/urlmon. WS2_32 is used only for `socket`+`bind` (a UDP port probe), with no `connect/send/recv/listen`. |
| Self-updater | None |
| Defender | Zip and extracted folder: "found no threats" (signatures 1.461.167.0) |

---

## The ROM and how the game uses it

- **ROM: Super Mario RPG - Legend of the Seven Stars (USA)**, 4,194,304 bytes.
  - SHA-1 `a4f7539054c359fe3f360b0e6b72e394439fe9df`.
  - SHA-256 `740646f3…0b141af853`.
  - MD5 `d0b68d68d9efc0558242f5476d1c5b81`.
  - Internal header: map mode `$23`, cartridge `$35` (SA-1 + RAM + battery).
  - The README publishes all of the above. The SHA-1 and SHA-256 are also hard-coded in the exe, and the SHA-1 equals the No-Intro dump.
- **It refuses anything else.** `verify_rom()` requires exactly 0x400000 bytes and a SHA-256 match. A 512-byte copier header is stripped before hashing (`length % 1024 == 512`), so `.smc` files work.
- **How the game finds it** (`resolve_rom()` in `src/sdl_main.c`):
  - If `argv[1]` is present, it is taken as the ROM path, and the game skips its own launcher and Mods page.
  - Otherwise it opens the recomp-ui launcher window, pre-filled with `smrpg.sfc` from the working directory if that file exists. There's also a file picker.
  - The chosen path is cached in `rom.cfg` next to the exe.
  - The entry therefore uses `provide.copyTo: "smrpg.sfc"`, the same pattern as mmx and smetroid.
- **Files it writes next to the exe** (the working directory is the exe folder):
  - `keybinds.ini`: generated on first run and edited from the launcher's Controls page. Pad buttons are fixed in code.
  - `rom.cfg`.
  - `saves\smrpg.srm`: battery SRAM.
  - Save-state slots (F1–F12 / Shift+F1–F12).
  - `mods\preloaded\state.toml`: Mods selections.
  - `crash_report_*.json`, `crash_minidump_*.dmp` and `last_run_report.json`.
  - A per-run `tier2_<game>_<UTC>_p<PID>.json` (+ `.jsonl`) coverage manifest. These pile up in the exe folder.
  - `coverage_bundles\` only appears if the Coverage proof mod is turned on.
  - There is no `config.ini` and no `logs\` folder.
- **What the reports contain.** The README says they hold only the Windows version, hardware model and install path. They stay local: there is no upload code.

## Provenance

- **Owner.** `mstan` (Matthew Stanley) has a 2013 account with 150 public repos and 175 followers. The repo was created 2026-08-01 under PolyForm Noncommercial 1.0.0. It has 26 commits, all by mstan, and 11 stars.
- **Tag.** v0.0.5 is an annotated tag (unsigned) on commit `f5eb899e` ("Ship the full runtime DLL closure, not a hardcoded list"), tagged 01:46:07. One later commit (`26fe2b8a`, "Take the command line from the engine") isn't in the release.
- **Timeline.** The exe's PE timestamp is 01:42:18 and the asset was created at 01:46:09. That fits "build locally, tag, upload".
- **Built with** MSYS2 MinGW-w64, `GCC (Rev9, Built by MSYS2 project) 15.2.0`. The exe carries the version stamp `0.0.5` (which `make_release.ps1` checks). It still has its symbol table and DWARF sections, which made the strings easy to attribute.
- **Packaging.** `tools/make_release.ps1` only packages (it doesn't build). It copies:
  - the exe, README and LICENSE;
  - the recomp-ui `assets\`;
  - `mods\preloaded\packages`;
  - SDL3 plus its transitive non-OS DLLs, walked by `snesrecomp\tools\release\RuntimeDllClosure.ps1`.
  
  The zip's layout matches exactly.
- **Not reproducible.** `src/gen/*.c` (the recompiled game code) is generated from your ROM by `tools/regen.sh` and isn't in the repo by design. The framework (`mstan/snesrecomp` @ `87de9938`) and the launcher UI (`mstan/recomp-ui` @ `8d37fe11`, MIT) are both public.

## Contents and integrity (18 files, no top-level folder)

| File | Check |
|---|---|
| `SuperMarioRPGSNESRecomp.exe` (6.5 MB) | Unsigned. See below. |
| `SDL3.dll` 3.4.14 | **Byte-identical** (SHA-256 `66cff640…`) to `mingw64/bin/SDL3.dll` in the official `mingw-w64-x86_64-sdl3-3.4.14-1` package from repo.msys2.org |
| `libiconv-2.dll` 1.18 | **Byte-identical** (`ff31fa81…`) to `mingw-w64-x86_64-libiconv-1.18-1` |
| `README.md`, `LICENSE`, both `mods\preloaded\packages\…\manifest.toml` | Git blob SHA-1 equals the tag |
| `assets\fonts\*` (4), `assets\img\*` (7) | Every file's git blob equals a file in recomp-ui @ `8d37fe11` (`assets/common/…`; `pad.tga` from `assets/consoles/snes/`) |

## The exe

**Imports.** All of these are normal for an SDL/ImGui game with a crash reporter:
- SDL3, OPENGL32, d2d1/DWrite (emoji rendering), comdlg32/SHELL32 (file and folder pickers, `ShellExecuteW`), ole32, USER32 (clipboard, `EnumWindows`, `MessageBox`).
- msvcrt.
- KERNEL32: the standard MinGW/winpthreads set plus `SetUnhandledExceptionFilter` and `CreateProcessW`.
- `dbghelp.dll`/`MiniDumpWriteDump` are resolved at runtime for the crash minidump.

**Odd-looking imports, and where they come from:**
- **`CreateProcessW`, `WaitForInputIdle`, `EnumWindows`, `_popen("where powershell.exe")`, `system()`.** These are all in the bundled tinyfiledialogs (recomp-ui `src/third_party/tinyfiledialogs.c`), which uses them for fallback dialogs and notification popups. No other source I read calls them.
- **`SetSystemTime`, `SuspendThread`/`Get`/`SetThreadContext`, `OpenProcess`, `CreateHardLinkW`.** The symbol table shows `__clock_settime` and `__imp_SetSystemTime`: that's winpthreads' `clock_settime()`, linked in with the static MinGW runtime. The thread-context calls fit winpthreads' thread cancellation, and `CreateHardLinkW` fits libstdc++ `std::filesystem` (the mod runtime uses it). None of them appear in the game, snesrecomp or recomp-ui files I read. I didn't disassemble call sites.
- **WS2_32 imports only `WSAStartup`, `socket`, `bind`, `closesocket`, `htons`, `htonl`.** This is recomp-ui's `launcher_udp_port.c` (`launcher_udp_port_available`/`find_free_port`), which binds a UDP socket to check whether a port is free.
  - No `connect`, `send(to)`, `recv(from)`, `listen`, `accept` or name resolution is imported. None of those names appear as strings for dynamic loading either.
  - The trace build's TCP debug server (port 4381) is compiled out of production builds, as the missing `listen` import confirms.

**Strings and domains.**
- The only URLs in the exe are github.com links: ocornut/imgui FAQ, superg/redumper, TechnicallyComputers/retcomm-toolchains. There's also a gcc.gnu.org bug-report text.
- The only IPs are `0.0.0.0` and `127.0.0.1`.
- SDL3.dll carries devblogs.microsoft.com/pix and libiconv carries gnu.org/licenses.
- No webhooks, pastebins, IP literals or encoded blobs.

**Dormant launcher features.** recomp-ui is a shared, console-agnostic launcher, so the exe carries UI text for features that don't work in this build:
- Netplay lobbies, Discord sign-in and "download mods from the host".
- The psxrecomp "portable toolchain" downloader.

All of these are host callbacks (`game->netplay`, `setup_needs_toolchain`/`ensure_toolchain_with_progress`). SMRPG zero-fills its `RecompLauncherCGameInfo` and sets none of them, so the launcher hides those pages. The header itself says "The host owns the HTTP: the launcher only opens a URL in a browser". There's also no transport code to fall back on (see WS2_32 above).

## Mods

- **Packages are data-only.** `.snesmod` packages are zip + `manifest.toml` data, according to `snesrecomp/docs/MOD_PACKAGES.md`. The loader rejects native code, DLLs, unsafe paths and encrypted entries, and caps size and file count.
- **"Plugins" are already compiled in.** They are game-owned code inside the exe, referenced by ID.
- **The two shipped packages** are `super-mario-rpg.enhancement.widescreen` and `super-mario-rpg.diagnostics.coverage-proof`. Both are `default_enabled = false`, pinned to the ROM's SHA-256, and their plugins are in `src/mods/*.c`.
- **What coverage capture does.** It only copies saves into `coverage_bundles\` and writes JSON there locally.

## Scripts

None shipped. The repo has `tools/*.ps1/*.sh/*.py`, but those are build-time only and aren't in the zip.

## Updater

None. The exe has no HTTP code, no GitHub API URL, and no "check for updates" logic. The launcher's Sync handles updates.

## Defender

`MpCmdRun -Scan -ScanType 3 -DisableRemediation` reported "found no threats" for both the zip and the extracted folder (signatures 1.461.167.0, updated 2026-10-23).

## Couldn't verify

- **That the exe matches public source.** The generated game C needs the ROM, there's no CI, and the release isn't reproducible. The structure fits (symbols, version stamp, the ROM hashes and file names in `sdl_main.c` all appear), but it isn't proven byte for byte.
- **The call sites of `SetSystemTime` and the thread-context APIs.** I attributed them to the static MinGW runtime from symbol names and the sources I read, not by disassembly.
- **Runtime behaviour,** because nothing was run.
- **GitHub code search across all of snesrecomp/recomp-ui.** It was rate-limited. I read the relevant files directly instead: `sdl_main.c`, `host_report.c`, `mod_runtime.cpp`, recomp-ui's model/files/udp/launcher headers and tinyfiledialogs.

## Mitigations

- **None strictly needed.** The game has no network path to block.
- **Optional:** firewall-block `SuperMarioRPGSNESRecomp.exe` for belt-and-braces.
- **Housekeeping:** the per-run `tier2_*.json`/`.jsonl` files accumulate in the game folder, so delete them now and then.
