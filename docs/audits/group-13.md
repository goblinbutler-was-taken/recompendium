# Group 13 audit: ico, ratchet, pgr4

Static analysis only. Nothing was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`, one folder per game, and were only listed, extracted with Windows `tar.exe` and parsed by read-only scripts.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| ico | **Low–medium** (provenance) | nathanialf by hand (Windows); CI builds and tests win-x64 but doesn't publish it | no | none (no socket/HTTP imports) | none | written |
| ratchet | **Low–medium** | AsobiCodes by hand; the zip is source and equals the tag | n/a (source); `omniloader.dll` unsigned | setup: pinned toolchain downloads; game: update check at every start | asks first, downloads the tag's source zip **without a hash**, rebuilds | written |
| pgr4 | **Medium** (provenance) | beatrixzy by hand, no CI at all | no | rexruntime Winsock (Xbox net emulation); "online functionality" claimed | none | **not written** |

None of the three shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks or unknown hosts. Defender (`MpCmdRun -Scan -ScanType 3 -DisableRemediation`) found no threats in any of the three download folders, zips and extracted files included.

**Stars.** The GitHub API returned no stargazer list for any of the three repos (REST 404, empty GraphQL edges), so stars couldn't be sampled. Instead I looked at the issue trackers. They look organic: ico-pc has 56 distinct authors in its last 100 issues/PRs, rac-rs has 26 in 40, and PGR4-Recomp has 14 in 16.

---

## 1. ico: nathanialf/ico-pc v0.9.3

**Verdict: low–medium (provenance).** **It now supports the US disc.** It was removed earlier for lacking NTSC-U support. Since then the README, `ico-pc.ini`, `docs/LEGAL.md` and `port/data/discs.c` at the tag all list the North American disc **SCUS-97113**, with its own data manifest, a texture/model folder and saves (`BASCUS-97113ico`). The README notes one gap: the model viewer under Extras "can show the wrong model" on that disc.

**Provenance**
- The owner `nathanialf` is a 2014 account with 35 repos. The repo was created 2026-10-03 under MIT ("NOASSERTION" in the API because of the extra legal text). It has 459 stars and 19 forks. Contributors: nathanialf 7,853 commits, then katsifolis 12 (iOS), braito4 4 (macOS), KClough 4 and neetgon 1.
- It's a port of the owner's own ICO decompilation (`nathanialf/ico`): the game's C source rebuilt from the PS2 ELF, plus the port layer in `port/`. LEGAL.md says the repo holds no disc data, ELF or assets. The only game table committed as source is `enemyKind.c`. Everything else (DATA.DF tables) is read from your image at the first start.
- **The Windows zips are uploaded by hand.** `ico-pc-v0.9.3-win.zip` and `-win-portable.zip` were uploaded by `nathanialf` at 04:29:17, five seconds before the tag's CI run started. This matches docs/BUILDING.md: `gh release create` uploads the Windows, Linux x86-64 and APK files from the maintainer's `dist/`.
- The exe carries the build path `/primary/dev/ico-pc/build-host/pkg-wt/...`, so it was cross-compiled with MinGW on the maintainer's Linux machine. `VERSION.txt` names commit `cda1df76`, which is the tag.
- CI (`ci.yml`) does cross-compile win-x64 on hosted ubuntu-24.04 and runs the D3D11 renderer tests on hosted windows-2022. But it only uploads test programs (`win-x64-warp-tests`), not the release zip. Only the Linux arm64 package and the Apple builds (github-actions[bot]) come from CI. So nothing ties the Windows exe byte-for-byte to CI.

**Binaries and signatures**
- `ico_pc_x64.exe` (45 MB, MinGW, DWARF sections), `tools\mc_import.exe` and `SDL3.dll` are all unsigned.
- **`SDL3.dll` is byte-identical** (SHA-256 `4659d5a1…`) to `x86_64-w64-mingw32\bin\SDL3.dll` in the official `SDL3-devel-3.4.18-mingw.tar.gz` from libsdl-org/SDL release-3.4.18, the version THIRD_PARTY.md names. The win and win-portable zips hold identical binaries.
- Imports of `ico_pc_x64.exe`:
  - SDL3, msvcrt, USER32 (message boxes, window subclass) and comdlg32 (`GetOpenFileNameW`, the ISO picker).
  - ADVAPI32 registry **read** only: `RegOpenKeyExW` and `RegQueryValueExW` on `HKCU\Software\Valve\Steam`, used by "Add to Steam".
  - KERNEL32 process calls. In the source (`port/platform/diag_host.c`, `steam_shortcut.c`), `CreateProcessW` relaunches the program's own exe with its own command line after a GPU device loss or a start-up crash. `ReadProcessMemory` reads only `GetCurrentProcess()`, for the crash report. `OpenProcess` and `CreateToolhelp32Snapshot` only check whether steam.exe is running.
- **No ws2_32, wininet, winhttp or urlmon** in the imports.
- `mc_import.exe` imports only file and CRT functions.

**Strings and domains**
- URLs are font licence text only: github.com/googlefonts/arimo, scripts.sil.org/OFL, openfontlicense.org, adobe.com, monotype.com and google.com/get/noto (embedded Arimo/Noto fonts), plus schemas.microsoft.com in the manifest.
- The `*.xyz` "domains" are shader swizzles.
- No webhook, pastebin, telegram, discord, PowerShell or cmd strings.

**Scripts:** one, `x64\make_portable.cmd`, read in full. It makes `userdata\` beside the exe and, if you answer y, moves `%APPDATA%\ico-pc\ico-pc` into it with robocopy. The portable zip doesn't ship it (portable mode is already on there).

**Updater, telemetry:** none. Crash reports are zips written locally (`logs\report-*.zip`) for you to attach by hand.

**Dump (US)**
- **ICO (USA), SCUS-97113**, a CD. Redump-style `.bin`/`.cue` works, and so do `.iso` and `.chd`.
- The port accepts the image if the SHA-1 of its 2048-byte logical data is `28851296e5179b7209c2a36fb64005350c9843d6` (556,095,488 bytes). Otherwise it accepts it if boot file `SCUS_971.13` has SHA-1 `a4d8fc1948fb2da2395f3863a94a3b93de55de14` and the DATA.DF directory CRCs match. The image hash isn't the Redump .bin hash.
- Other editions (Greatest Hits) aren't listed.

**Handover**
- The order is: `--iso <path>`, then `Ico_USA.{iso,chd,bin,cue}` beside the exe, then `iso=` in `ico-pc.ini`, then the `ICO_ISO` environment variable, then a file picker.
- It's read once and extracted to `ico-ntsc.o2r` in the user folder. After that the image isn't needed.
- The entry sets `ICO_ISO=%ROM%` until `x64\userdata\ico-ntsc.o2r` exists.

**Paths:** the entry uses the portable zip (`portable=1`), so everything lives in `x64\userdata`:
- `config.toml`;
- `memcard\` (saves);
- the `.o2r` game data;
- screenshots.

`x64\logs\ico-pc.log` holds the logs, and `x64\textures\SCUS-97113\replacements` the texture packs.

**Game data:** the exe is compiled from decompiled C (like jak1/sly1). It holds no disc files, so the release can be archived.

**Couldn't verify:** that the hand-built exe equals a CI or clean build of `cda1df76` (no reproducible-build check for Windows).

**Mitigations:** none needed. Optionally firewall-block `ico_pc_x64.exe`; it has no network code.

---

## 2. ratchet: AsobiCodes/rac-rs v0.4.0

**Verdict: low–medium.** The release is source, byte-for-byte the public tag (14 files differ only in CRLF line endings). It is built on your PC from your disc with a hash-pinned toolchain. Two things keep it from Low. The one prebuilt binary, `bundled\omniloader.dll`, has no public source. And the in-game update check downloads and runs a new `setup.ps1` from GitHub without a hash (after asking).

**Provenance**
- The owner `AsobiCodes` is a 2026-06-05 account with 2 repos (rac-rs and rac-rs-launcher) and 8 followers. The repo was created 2026-10-14 under GPL-3.0 and has 174 stars and 5 forks.
- 17 commits, all by AsobiCodes, one large snapshot per version: the public repo is an export, not the working history. There is no CI at all (0 Actions runs).
- `rac-rs-0.4.0.zip` (digest `474e3666…`) was uploaded by hand. **All 778 files are present in tag v0.4.0 (`9c41f8b9`)**; 764 have identical git blob SHA-1s and the 14 others are equal after CRLF normalisation. Nothing is extra or missing.
- Only US dumps: it plays PAL v1.00 (SCES-50916) and **USA v1.00 (SCUS-97199)**, added in v0.2.0. The README says the USA version has had less testing.

**How it works:** `Setup.cmd` starts `setup.ps1`, a hidden PowerShell WinForms window. It does five things:
- Downloads tools into `toolchain\`, each SHA-256 pinned:
  - rustup-init 1.29.1 from static.rust-lang.org, then Rust 1.99.0 through rustup's signed manifest (or the four dist tarballs, pinned to the channel manifest);
  - the Python 3.14.8 embeddable zip from python.org;
  - five MSYS2 binutils/runtime packages from repo.msys2.org;
  - DXC v1.9.2609 from Microsoft's GitHub (zip and dll both pinned).
- `cargo fetch` gets about 150 crates from crates.io. `Cargo.lock` pins 272 checksums, with no git sources. The two build.rs files only embed a manifest.
- Checks the ISO's size and SHA-1.
- Runs `tools\recgen_iso.py` and `vugen_iso.py` (stdlib only; capstone is imported only for comments, which are off) to translate the disc's MIPS and VU code into Rust under `oracle\rec`, `oracle\game` and a set of generated `.rs` files.
- Builds `build\release\rac-rs.exe`, writes `generated\play.cfg` (`iso=<path>`), and makes a desktop shortcut.

**Scripts read**
- `Setup.cmd` in full.
- `setup.ps1` (3,082 lines): the parameters, disc table, update functions (lines 556–860), launcher fetch, Steam helpers, toolchain section (2,320–2,720), and every network, Start-Process and registry call.
- The 13 Python tools, checked by imports and every subprocess/file call. Only `vugen_iso.py` uses subprocess, and only to run the sibling generators with the same Python. None imports socket, urllib, ctypes or winreg, and none uses eval/exec or base64.
- Registry: one read of `HKCU\Software\Valve\Steam\SteamPath`. The optional "Add to Steam" edits each Steam user's `shortcuts.vdf`, and only with Steam closed.
- Setup runs `Unblock-File` on the whole folder, which removes Mark-of-the-Web from the extracted files. Worth knowing, but it's the project's own folder.

**Rust source:** no `std::net`, Winsock or HTTP crates. The only process spawns are `update_check()` in `main.rs` and a test helper that runs `git`.

**Updater**
- **It runs at every start.** `rac-rs.exe` runs `powershell -File setup.ps1 -Launch` hidden with `CREATE_NO_WINDOW`. That fetches `VERSION` from `raw.githubusercontent.com/AsobiCodes/rac-rs/main`.
- If the remote version is newer, a window asks Update now / Not now.
- Update now downloads `github.com/AsobiCodes/rac-rs/archive/refs/tags/v<ver>.zip`. If that tag doesn't exist yet, it falls back to **`main.zip`**.
- It checks paths but **no hash or signature**. It copies changed files over the install, keeps saves, toolchain and generated code, and rebuilds by running the new `setup.ps1`. So it runs whatever is on that GitHub account, after a click.
- `RAC_NO_UPDATE_CHECK` (any value) turns the check off. The launcher can't set it permanently, because the entry's env only applies until the build exists, so the notes say to click Not now.

**RAC-RS Launcher (optional):** a separate exe from `AsobiCodes/rac-rs-launcher` (created 2026-10-23, not audited). Setup ticks "Also install the RAC-RS Launcher" by default. It downloads `rac-rs-launcher-windows-x64.exe` from the latest release and checks it against the API's SHA-256 digest (integrity only). The entry passes `-NoLauncher` so the box starts unticked.

**omniloader.dll**
- 5.7 MB, unsigned. It was built with MSVC on the developer's PC, which shows in its cargo registry paths under the developer's user folder. **No source is in the repo.** NOTICE.md calls it the project's own MIT/Apache code, using mlua 0.12.2 and Luau 0.740.
- Imports: kernel32 file/heap/`LoadLibraryExW`/`VirtualProtect`, `ProcessPrng` and `NtReadFile`/`NtWriteFile`. **No network, registry or process creation.**
- Strings show a Luau sandbox (`load = nil; loadstring = nil; dofile = nil; loadfile = nil`) and only crates.io/lua.org domains. `LoadLibraryExW` together with the "plugin … library" strings means a mod may carry a native library, so third-party mods should be treated as code.
- The bundled Arsenal Mastery mod is Luau scripts, off by default.
- Setup copies the DLL next to the exe. The game runs without it.

**Dump (US)**
- **Ratchet & Clank (USA) (En,Fr,De,Es,It) v1.00, SCUS-97199**, as an `.iso` of exactly 4,214,095,872 bytes with SHA-1 `AEE9275384F739C9B24CD5DE6F7E200292DB7B01`.
- Greatest Hits/Platinum and Japan aren't supported.
- The game reads the ISO at every start, from the path in `generated\play.cfg`.

**Handover:** the setup window's Browse picker (`Setup.cmd`). There's also an unattended console mode (`-Console -Iso <path>`), but it's invisible for 15–30 minutes, so the entry uses the window.

**Paths:**
- `player\`: `card.bin` saves (with start1/start2 safety copies), `pc_options.txt` and `log.txt`;
- `mods\`, with `active.txt` and `settings.json`;
- `generated\play.cfg`.

**Game data:** the release zip holds none, so it can be archived. The built folder (`build\`, `generated\`, `oracle\rec`, `oracle\game`) does contain code generated from the disc and stays local; it's in `preserve`.

**Couldn't verify:** `omniloader.dll` against any source; the RAC-RS Launcher exe; what a future `main.zip` fallback would contain.

**Mitigations**
- Untick the RAC-RS Launcher in setup.
- Answer **Not now** to the in-game update prompt and update through this launcher. Or set `RAC_NO_UPDATE_CHECK=1` in your user environment.
- If you don't want mods, delete `build\release\omniloader.dll` (setup copies it back on rebuilds).
- Treat `setup.ps1` and `tools\` as code: they run with your rights on every update.

---

## 3. pgr4: beatrixzy/PGR4-Recomp v1.2.2

**Verdict: medium (provenance).** Do not add. I found no malicious indicators. But the shipped binaries can't be tied to any public source: the repo is missing most of the files its own build references.

**Provenance**
- The owner `beatrixzy` is a 2023 account with 2 repos and 12 followers. The repo was created 2026-07-23 under MIT and has 223 stars and 2 forks. All 117 commits are by beatrixzy.
- **No workflows and no Actions runs.** Every release asset was uploaded by hand. `PGR4-Recomp-v1.2.2.zip` (digest `23b1e11f…`) holds `pgr4_recompiled.exe`, `rexruntime.dll`, `rexgpu-xenos.dll`, `run.bat` and a leftover `logs\pgr4_recompiled_001.log` from the developer's own test run (GT 710, RenderDoc attached, title 4D5307F9).
- **The public source is incomplete.** The whole repo is 190 KB. `CMakeLists.txt` builds `src/music_volume_hook.cpp`, `src/content/dlc.cpp`, `src/profiler.cpp`, the `src/gpu/*` renderer, `tools/launcher/launcher.cpp` and a `PGR4_NATIVE_RENDERER_ROOT` tree. **None of these is in the repo**: it holds only `src/main.cpp` and `src/pgr4_recompiled_app.h` (which includes the missing `content/dlc.h` and `profiler.h`). The generated code isn't public either; that's expected, since it comes from the retail XEX.
- The binaries embed `C:/Users/<dev>/Documents/PGR4/...` and `C:/Users/<dev>/rexglue-sdk/...`. `rexruntime.dll` reports `rexglue-v0.10.0.0-dev.unknown … @20260824`, a local, uncommitted SDK build, so it can't be compared with an official ReXGlue release.

**Signatures:** all three binaries are unsigned.

**Imports**
- `pgr4_recompiled.exe` imports rexruntime (including the guest `NetDll_*` socket thunks), the CRT, ole32 and SHELL32.
- `rexruntime.dll` imports WS2_32 (20 functions, the Xbox system-link/network emulation, as in Fable II and Skate 3), bcrypt, `CreateProcessW`, `ShellExecuteW` and `OpenProcessToken`, plus the usual SDL/HID/SetupAPI.
- `rexgpu-xenos.dll` imports only the runtime and the CRT.

**Strings:** library and doc URLs only (ocornut/imgui, implot, llvm, DirectXShaderCompiler, devblogs.microsoft.com/pix, xenia.jp/faq, streams.videolan.org, ffmpeg.org). No hard-coded hosts. Status.md claims "Online Functionality", and the network behaviour of that emulation can't be judged statically.

**Scripts:** `run.bat`, one line: `pgr4_recompiled.exe --game_data_root "put/directory/of/files/here" --execute_unclipped_draw_vs_on_cpu --gpu_plugin="xenos" --fullscreen=false`.

**Updater:** none.

**Dump (from Setup.md and the source; not verified against a US disc)**
- The Xbox 360 retail disc turned into an **extracted folder**: god2iso, then extract-xiso.
- **Title Update #2 is required**: the package `TU_16L61VP_…` goes in the game folder's `Content\`, or you pass `--content_root`. The app installs it into `TitleUpdate\` and recompiles from `TitleUpdate\default.xex` plus `.xexp`.
- Handed over with `--game_data_root <folder>`.
- Region requirements aren't documented.
- The exe embeds recompiled game code, so an entry would need `"archive": false`.

**Mitigations if you run it anyway:**
- Firewall-block `pgr4_recompiled.exe`, inbound and outbound.
- Use Windows Sandbox for the first run.
- Better, wait for v2 (announced for 2026-11-10) and re-audit, ideally once the missing source is published.

**No entry was written.**
