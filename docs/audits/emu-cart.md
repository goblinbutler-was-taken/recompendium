# Cartridge/handheld emulators for Windows: Azahar, melonDS, mGBA, Mesen, RMG (2026-11-06)

Static analysis only. No emulator was run. Downloads are in `<scratchpad>\audit-<slug>\`, and shallow source clones are in `<scratchpad>\src-cart\`.
- Imports and strings came from the existing `pe-imports.mjs` and `dino-strings.mjs` helpers.
- CLI, portable mode, updater and network code were read at each **release tag** (Azahar 2126.2, melonDS 1.1, mGBA 0.10.5, MesenCE 2.2.1, RMG v0.9.1), not only at master.
- The proposed `setup` one-liners were dry-run through Node's `spawn` (the same call the launcher makes) in a test folder whose name has a space. They produced the files shown below.

| Emulator | Console | Verdict | Release | Key findings |
|---|---|---|---|---|
| **Azahar** 2126.2 | 3DS | **Low** | GitHub, 2026-10-08 | **The zip is byte-identical to the tag's GitHub Actions artifact.** Unsigned. Its update check only opens the download page. **Discord presence is on by default.** Decrypted dumps only; no keys needed. |
| **melonDS** 1.1 | DS | **Low** | GitHub, 2025-11-18 | The CI artifacts have expired, so the zip can't be matched; it was uploaded by the lead developer. One static, unsigned exe. No updater, telemetry or Discord. FreeBIOS by default. **Saves are written next to the ROM** unless configured. |
| **mGBA** 0.10.5 | GBA / GB / GBC | **Low** | GitHub, 2025-03-09 | Built on mGBA's own infrastructure. **The GitHub 7z's SHA-256 equals the one in mgba.io's update manifest.** Unsigned. The updater is off by default and hash-checks. **Saves are written next to the ROM** by default. |
| **Mesen** (MesenCE) 2.2.1 | NES + SNES | **Low** | GitHub, 2026-06-05 | Mesen2 moved to `nesdev-org/MesenCE`. The artifacts have expired, **but the zip's SHA-256 equals the one in Mesen's own update manifest.** Unsigned NativeAOT exe. The updater is on by default, asks first and hash-checks. A first-run wizard appears unless `settings.json` exists. |
| **RMG** v0.9.1 | N64 | **Low** | GitHub, 2026-11-04 | **The zip is byte-identical to its GitHub Actions artifact.** Unsigned. Portable as shipped. The updater is on by default and asks first, but **doesn't hash-check and xcopies over the install.** |

Defender scanned every audit folder (archives and extracted files): **no threats** in any of them. None of the five downloads BIOS, firmware or keys.

**Recommendation:** add all five, ranked by value to this library:
1. Azahar
2. mGBA
3. Mesen
4. melonDS
5. RMG

RMG is last only because most of the user's N64 games already have native ports.

Skip:
- Snes9x and bsnes as the main SNES emulator (see below);
- simple64, which was archived in Feb 2025; its developer moved to gopher64;
- ares as the N64 default.

---

## Launcher integration issues (read first)

1. **Saves next to the ROM.**
   - melonDS and mGBA put `.sav` files beside the dump by default. The library's `romDirs` (the user's existing collection) are meant to stay read-only.
   - melonDS goes further: it **refuses to load a game whose save path isn't writable** (`EmuInstance::loadROM`: `CheckFileWritable(origsav)`).
   - Fixes in the entries:
     - **mGBA:** per-launch overrides `-C savegamePath=saves -C savestatePath=states`. mGBA creates the folders, and the paths resolve against the working directory (the game folder).
     - **melonDS:** a one-time setup writes `melonDS.toml` with `[Instance0] SaveFilePath='saves'` and `SavestatePath='states'`, and creates both folders.
2. **Auto ROM tiles skip the emulator's setup.**
   - `autoGames()` builds tiles that share the emulator's install, but they have no `setup`. If the user launches a ROM tile before ever pressing Play on the emulator tile:
     - **Azahar** uses `%APPDATA%\Azahar` (no `user\` yet).
     - **melonDS** saves next to the ROM.
     - **Mesen** shows its first-run wizard. When the wizard finishes, it **restarts itself without the ROM argument** (`Program.cs`: `Process.Start(Program.ExePath)`).
   - Suggestion: run the owning emulator's pending game-level setup before launching an auto tile (or at install time).
3. **Mesen is single-instance by default** (`Preferences.SingleInstance = true`). A second launch hands its file to the running window and exits immediately, so the launcher sees an instant exit.
4. **RMG `--quit-after-emulation`** makes RMG exit when the game is stopped, so the tile's process lifetime matches the game. The other four have no equivalent flag; the process ends when the user closes the window.

## Arg templates for `emulated[].args` (`%ROM%` = full path to the dump)

| Emulator | args | Verified in |
|---|---|---|
| Azahar | `["-f", "%ROM%"]` | `src/citra_qt/citra_qt.cpp` (2126.2): `-f/--fullscreen`; the game path must be the **last** argument |
| melonDS | `["-f", "%ROM%"]` | `src/frontend/qt_sdl/CLI.cpp` (1.1): `-f/--fullscreen`, positional NDS ROM (archives OK; `-a <inner file>`), optional 2nd positional = GBA slot |
| mGBA | `["-C", "savegamePath=saves", "-C", "savestatePath=states", "-f", "%ROM%"]` | `src/feature/commandline.c` (0.10.5): `-f/--fullscreen`, `-C key=value` overrides; `Window.cpp` loads `args->fname` then enters fullscreen |
| Mesen | `["--Preferences.AutomaticallyCheckForUpdates=false", "--fullscreen", "%ROM%"]` | `UI/Utilities/CommandLineHelper.cs` (2.2.1): `--fullscreen`; any `--Section.Setting=value` goes through `ConfigManager.ProcessSwitch` |
| RMG | `["--fullscreen", "--quit-after-emulation", "%ROM%"]` | `Source/RMG/main.cpp` (v0.9.1): `-f/--fullscreen`, `-q/--quit-after-emulation`, `-n/--nogui`, positional ROM |

## NES + SNES choice: Mesen

| | Mesen (MesenCE) | Snes9x | bsnes |
|---|---|---|---|
| Releases | Real GitHub releases: 2.2.0/2.2.1 (June 2026) in `nesdev-org/MesenCE`. `SourMesen/Mesen2` is archived at 2.1.1 (July 2025); its README now points to MesenCE. Nightlies are Actions-only. | 1.63 (2024-07-09); master had commits in Sep 2026 | v115 (2020) plus a rolling `nightly` prerelease (2026-05-23) |
| Systems | NES/FDS **and** SNES (plus GB/GBC/GBA/PCE/SMS/WS) | SNES only | SNES only |
| Accuracy | Cycle-accurate on both NES and SNES | Fast, less accurate | Accurate |
| DSP-1..4 / ST01x games | Need the chip's program ROM in `Firmware\` (Super Mario Kart, Pilotwings…) | Built-in HLE, no files | Needs the files, or HLE fallback |
| Updater | Asks first, SHA-256, GitHub-only | none | none |

**Pick Mesen.**
- One emulator covers NES and SNES, it is the accuracy reference, and it is actively developed with real releases.
- Its updater is the safest of the five.
- None of the user's known SNES dumps needs coprocessor firmware. Those dumps are SMW, Super Metroid, MMX 1–3 (Cx4, which Mesen emulates without a file), DKC 1–3, SMRPG (SA-1), EarthBound and ALttP.
- The trade-off is DSP-1 games such as Super Mario Kart, whose `dsp1b.rom` the user can't easily dump from their own cart. If that matters, add Snes9x later just for those (`snes9x-x64.exe -fullscreen "<file>"`; `snes9xgit/snes9x`, asset `^snes9x-[\d.]+-win32-x64\.zip$`). Not audited here.
- Don't use Mesen for GBA: its GBA core *requires* `gba_bios.bin` (`FirmwareHelper::LoadGbaBootRom` has no HLE fallback). mGBA covers GBA/GB/GBC.

## N64 choice: RMG

- **RMG** is the best Windows N64 front end today:
  - mupen64plus core with GLideN64 (default), parallel-RDP (Vulkan) and Angrylion;
  - a portable zip;
  - releases every few months (v0.9.1 on 2026-11-04);
  - CI-built release zips that match their artifacts.
- **simple64**: the GitHub repo is gone (404). Flathub archived it as end-of-life (2025-11-01), and the project README/wiki say it was archived on 2025-02-14 with the developer moving to gopher64.
- **ares** v148 (2026-05-30) is accurate and multi-system (`ares.exe --fullscreen --system "Nintendo 64" <file>`). But it is parallel-RDP/Vulkan only and heavier, and its `nightly` tag is stale (2024-12). A fine second choice, not the default.

---

## 1. Azahar (3DS)

**What it is**
- The successor to Citra: a merge of PabloMK7's Citra fork and Lime3DS (2025). GPL-3.0. Maintained by PabloMK7 (38 of the last 100 commits), OpenSauce04 (22), NovaChild and others.
- Very active: 100 commits between 2026-10-04 and 2026-11-06, and a stable release every month or so (2126.0 Aug, 2126.1 Sep, 2126.1.1/1.1.2, 2126.2 Oct 8). 2127.0 is at rc1 (prerelease). 800 forks, 373 open issues.
- Compatibility list (`azahar-emu/compatibility-list`): 1,214 entries; of the 551 rated, 366 are Perfect/Great.
  - Great or better: Pokémon X, Omega Ruby, Sun, Ultra Sun/Moon, OoT3D/MM3D (MM3D Perfect), A Link Between Worlds, Mario Kart 7 (Perfect), Fire Emblem Awakening, Monster Hunter 4U, Kid Icarus: Uprising.
  - Okay: Smash 3DS, Luigi's Mansion 2.
- Windows x64 builds: MSVC, MSYS2 and MXE.
- **AI:** `AI-POLICY.md` (effective 2026-03-20) allows AI only for finding problems, or for disclosed snippets of about 5 lines or fewer. No AI-tagged commits in the last 100.

**Hosting**
- GitHub `azahar-emu/azahar`. Stable releases are `prerelease:false`; alphas and RCs are prereleases.
- Asset `azahar-windows-msvc-2126.2.zip` (43.9 MB). Regex `^azahar-windows-msvc-[\d.]+\.zip$`. It excludes the installer and `-rc`/`-alpha` names. Same naming since at least 2125.1.3.

**Provenance**
- The release zip's SHA-256 is `4412eac8…a9db0`, which matches the GitHub `digest`.
- **It is byte-identical to `azahar-windows-msvc-2126.2.zip` inside artifact `windows-msvc` of run 37851419563** ("citra-build", push of tag `2126.2`, commit 219d743). That artifact also has the identical installer and an SPDX SBOM.
- Release assets were attached by OpenSauce04.
- Unsigned.

**Binary**
- `azahar.exe` (35.5 MB), plus `azahar-room.exe`, Qt 6.x DLLs + plugins, FFmpeg (avcodec-61 etc.), dxcompiler/dxil and `scripting\AzaharRPC.py`.
- Imports: Qt, WS2_32, bcrypt/crypt32, setupapi, winmm/avrt, shell32 `ShellExecuteW`, and `SetWindowsHookExW`/`GetAsyncKeyState` (Qt/SDL input).
- Needs the **VC++ 2015–2022 x64 runtime** (MSVCP140, VCRUNTIME140_1, MSVCP140_ATOMIC_WAIT).
- Strings:
  - `http://api.github.com`, the azahar-emu.org blog/FAQ/download pages and the ArticSetupTool link;
  - DiscordRPC classes;
  - `8.8.8.8`, used for local-IP detection.
  - No telemetry endpoint. `nus.cdn.c.shop.nintendowifi.net` is in the source (`core/nus_download.cpp`) but **nothing calls it**, and it isn't in the binary's URL list.

**Updater** (`citra_qt/update_checker.cpp`, compiled in by `.ci/win-msvc.sh -DENABLE_QT_UPDATE_CHECKER=ON`)
- `check_for_update_on_start` defaults to **true**. It queries `api.github.com/repos/azahar-emu/azahar/releases/latest` (stable channel), or `/tags` + `/releases` for the prerelease channel.
- On an update it shows a Yes/Ignore prompt. Yes only opens `azahar-emu.org/pages/download/` in the browser. **It never downloads or replaces anything.**

**Telemetry and online**
- No telemetry code in the tree.
- **Discord Rich Presence is compiled in (`-DENABLE_DISCORD_RPC=ON`) and `enable_discord_presence` defaults to true.**
- The scripting RPC server (UDP 45987, all interfaces) is **off** by default (`enable_rpc_server=false`). The GDB stub is off. Multiplayer lobbies only run when used.
- No downloads of keys, firmware or system files. The "Set Up System Files" dialog uses Artic Setup Tool against the user's own 3DS.

**Keys and file types**
- `NCCHContainer::LoadHeader/Load` returns `ErrorEncrypted` unless the `NoCrypto` flag is set. Azahar has dropped encrypted-game support entirely (2121 "game loading changes"). **Decrypted .3ds dumps need no `aes_keys.txt`/`keys.txt`.**
- Release builds carry a built-in key blob (`ENABLE_BUILTIN_KEYBLOB=ON`) for system functions. A user `sysdata\keys.txt` is optional and merged (six protected keys can't be overridden).
- Opens `.3ds`/`.cci`, `.cxi`/`.app`, `.3dsx`, `.elf`/`.axf` and compressed `.zcci`/`.zcxi`/`.z3dsx`. Installs `.cia`/`.zcia`.
- Master/2127 adds `.bcci`/`.bcxi` bundles. **No .zip/.7z.**
- GBA Virtual Console titles are rejected.

**Setup**
- Portable when `user\` exists next to the exe (`FileUtil::SetUserPath`). Otherwise it uses `%APPDATA%\Azahar`.
- Without `user\`, a migration prompt offers to import `%APPDATA%\Citra`/`Lime3DS`.
- The entry's setup (verified output):
  ```
  user\config\qt-config.ini:
  [Miscellaneous]
  check_for_update_on_start=false
  [UI]
  enable_discord_presence=false
  ```
  The groups and keys match `QtConfig::ReadMiscellaneousValues`/`ReadUIValues` at 2126.2.
- Layout: `user\config\qt-config.ini`, `user\sdmc` (saves/extdata), `user\nand`, `user\states`, `user\log\azahar_log.txt`.
- Add the games folder by double-clicking the game list.

## 2. melonDS (DS)

**What it is**
- Original DS emulator by Arisotura (2016–), GPL-3.0. Core team: Arisotura, Nadia Holmquist Pedersen, RSDuck, Rayyan Ansari and others; the last 100 commits run from 2025-10-24 to 2026-11-04.
- 935 forks, about 1,080 open issues.
- Runs nearly the entire DS library, with local multiplayer across instances, DSi mode and a JIT.
- Stable 1.1 (2025-11-18). Nightlies are Actions-only.
- No AI policy; no AI-tagged commits.

**Hosting**
- GitHub `melonDS-emu/melonDS`.
- Asset `melonDS-1.1-windows-x86_64.zip` (18.6 MB). 1.0 was named `melonDS-windows-x86_64.zip`. Regex `^melonDS-(?:[\d.]+-)?windows-x86_64\.zip$` (excludes aarch64).

**Provenance**
- SHA-256 `9f3f8a24…f8c8`, which matches the GitHub digest. Uploaded by Arisotura.
- The tag commit b86390e had a "Windows" Actions run (19460618781), but its artifacts are gone, so the build can't be matched.
- Unsigned.

**Binary**
- A single static `melonDS.exe` (43.5 MB; Qt 6 statically linked). **No bundled DLLs.**
- Imports are Qt-static noise: d3d9/11/12, dxgi, MF*, WinHTTP (Qt proxy), Secur32, IPHLPAPI, WS2_32, OpenGL32.
- Strings: the only real endpoint is `nus.cdn.t.shop.nintendowifi.net/ccs/download/%08x%08x/tmd`. The many junk `http://…` hits are the Brotli dictionary. libarchive is linked.

**Updater / telemetry / online**
- None: no updater, telemetry or Discord in the frontend.
- The DSi Title Manager's *Import title* fetches the TMD from Nintendo's CDN if you don't supply one. It is DSi-mode only and user-initiated.
- Wi-Fi emulation (libslirp/libpcap) only does what a game does online.

**BIOS**
- `Emu.ExternalBIOSEnable` defaults to **false**, which selects `FreeBIOSGetNtrArm9/Arm7` and `generateFirmware()`. `Emu.DirectBoot` defaults to true.
- **Commercial games boot with no BIOS or firmware.**
- Real DS BIOS/firmware is optional. DSi mode needs the user's own DSi BIOS, firmware and NAND.

**File types**
- `.nds`, `.srl`, `.dsi`, `.ids`;
- archives: `.zip`, `.7z`, `.rar`, `.tar`, `.tar.gz/.xz/.bz2/.lz4/.zst…`;
- GBA slot: `.gba`/`.agb`.

**Setup**
- Windows builds are compiled with `PORTABLE=ON` (`WIN32_PORTABLE`), so `melonDS.toml` sits next to the exe. A `portable\` folder overrides this.
- **Saves:** `SaveFilePath` is empty by default, which puts the `.sav` in the ROM's folder (`getAssetPath` → `baseROMDir`), and loading fails if that folder isn't writable.
- The entry's setup (verified output):
  ```
  melonDS.toml:
  [Instance0]
  SaveFilePath = 'saves'
  SavestatePath = 'states'
  ```
  It also creates `saves\` and `states\`. The relative paths go through `Platform::OpenFile`, so they resolve against the working directory (the game folder, the launcher default).
- Unverified at runtime: that melonDS keeps these keys when it rewrites the file. `Config::Load` parses the TOML and `Save` writes back the whole `RootTable`, so it should.

## 3. mGBA (GBA, GB, GBC)

**What it is**
- By Vicki Pfau (2014–), MPL-2.0; 84 of the last 100 commits are hers.
- Stable 0.10.5 (2025-03-09). Master is active (last commit 2026-11-06), and dev builds are on mgba.io only.
- It is the standard accurate GBA emulator. Highlights: Pokémon Gen 3, Minish Cap, Golden Sun, FFTA. GB/GBC (Pokémon Gen 1/2, Oracle games) runs well too.
- **CONTRIBUTING.md bans AI-generated code.**

**Hosting**
- GitHub `mgba-emu/mgba`.
- Asset `mGBA-0.10.5-win64.7z` (13.5 MB). Regex `^mGBA-[\d.]+-win64\.7z$`. The launcher's bsdtar extracts .7z.
- Nightlies: `mgba.io/latest.ini` (an INI manifest with sha256), not GitHub-shaped, so the launcher can't use it.

**Provenance**
- Not built by GitHub CI: there are no Actions runs on the tag commit, and endrift uploaded the files by hand.
- SHA-256 `b497a57c…563a`, **identical to `stable.sha256` for `[platform.win64]` in `https://mgba.io/latest.ini`**. The two official channels agree.
- GitHub has no digest recorded for this older asset.
- Unsigned.

**Binary**
- `mGBA.exe` (41.6 MB, Qt statically linked, MinGW msvcrt) plus `mgba-sdl.exe`, `nointro.dat`, scripts, shaders and licenses. **No DLLs.**
- Strings: `mgba.io/latest.ini`, the s3 bucket via the manifest, and `api.github.com/repos/mgba-emu/chip-assets/releases/latest` (BattleChip Gate). Discord strings are present (`useDiscordPresence`).

**Updater** (`ApplicationUpdater.cpp`, 0.10.5)
- `updateAutoCheck` defaults to **0 (off)**.
- When run: it fetches the manifest and shows a prompt (asks first). It downloads to the config dir, **verifies SHA-256** (`ApplicationUpdatePrompt::promptRestart`), and then restarts to install over itself.
- Discord presence is compiled in, default off.

**BIOS**
- Built-in HLE BIOS; `useBios`/`skipBios` are optional. A GBA BIOS or GB/GBC boot ROM is optional.

**File types**
- GBA: `.gba`, `.agb`, `.mb`, `.elf`, `.rom`, `.bin`;
- GB: `.gb`, `.gbc`, `.sgb`;
- all also inside **.zip and .7z** (minizip + LZMA SDK compiled in).

**Setup**
- **The 7z ships an empty `portable.ini`**, so `mCoreConfigPortablePath` uses the exe folder for `config.ini`/`qt.ini`.
- Saves default to the ROM's folder. The entry passes `-C savegamePath=saves -C savestatePath=states -C screenshotPath=screenshots`:
  - these go into `mCoreConfigSetOverrideValue`, which takes priority over `config.ini` and is not persisted;
  - `mDirectorySetMapOptions` creates the folder (`VDirCreate`).
- The same overrides are in the ROM arg template.

## 4. Mesen / MesenCE (NES + SNES)

**What it is**
- By Sour, GPL-3.0. Mesen2 (2021–) consolidated NES, SNES, GB, GBA, PCE, SMS and WS.
- In 2026 development moved to **`nesdev-org/MesenCE`** (created 2026-02-13; org members avivace and Fiskbit). Sour still writes most commits (72 of the last 100).
- 2.2.0/2.2.1 released 2026-06-04/05; commits through 2026-10-07. 110 forks, 20 open issues.
- `SourMesen/Mesen2` is archived (2.1.1, 2025-07-06) and points to MesenCE.
- **CONTRIBUTING.md bans AI-generated code.**

**Hosting**
- GitHub `nesdev-org/MesenCE`, with real releases (not CI-only).
- Asset `Mesen_2.2.1_Windows.zip` (32.7 MB; Windows 10/11, NativeAOT). Regex `^Mesen_[\d.]+_Windows\.zip$`; it excludes `_Windows_7_And_8`.

**Provenance**
- SHA-256 `c19e10b3…6fd6`, which matches the GitHub digest. **It also matches `Hash` in `nesdev-org/MesenAutoUpdate/latestversion.json`** (Mesen's own updater manifest).
- Uploaded by Fiskbit (org member). The "Build Mesen" Actions runs for the tag commit have no artifacts left.
- Unsigned.

**Binary**
- A single `Mesen.exe` (70.8 MB, .NET NativeAOT). It embeds `MesenCore.dll` and its other native libraries, and `DependencyHelper.ExtractNativeDependencies` unpacks them into the home folder at every start.
- Imports: kernel32/advapi32 (`AdjustTokenPrivileges`/`OpenProcessToken`, from the .NET runtime), WS2_32, bcrypt/ncrypt/crypt32.
- Strings: the MesenAutoUpdate raw URL, About-box credits and Avalonia/.NET doc links.

**Updater** (`UpdatePromptViewModel.cs`)
- `Preferences.AutomaticallyCheckForUpdates` defaults to **true**, and the wizard also defaults it to true. It fetches `raw.githubusercontent.com/nesdev-org/MesenAutoUpdate/.../latestversion.json`.
- It **rejects any download URL not on `github.com/nesdev-org/` or `github.com/SourMesen/`** and shows a prompt (asks first).
- It downloads into memory, **verifies SHA-256**, and runs `Mesen.exe --update` to swap the exe.
- The entry turns it off with `--Preferences.AutomaticallyCheckForUpdates=false`. That switch is parsed (`MainWindow.axaml.cs` line 255) before the check (line 295), and it is saved into settings.json.

**Telemetry and online**
- No telemetry or Discord. Netplay exists but is opt-in.

**BIOS / firmware** (`Core/Shared/FirmwareHelper.h`, `Firmware\` under the home folder)
- None for NES or SNES carts.
- SNES coprocessor program ROMs:
  - `dsp1.rom`, `dsp1b.rom`, `dsp2.rom`, `dsp3.rom`, `dsp4.rom`;
  - `st010.rom`, `st011.rom`, `st018.rom`;
  - each as a combined file, or split `*.program.rom` + `*.data.rom`;
  - or firmware appended to the ROM itself.
- `BS-X.bin` (Satellaview), `SufamiTurbo.sfc`, `SGB1.sfc`/`SGB2.sfc` (Super Game Boy), `disksys.rom` (FDS), and **`gba_bios.bin` (required for its GBA core)**.
- Mesen asks for a missing file. Super FX, SA-1, Cx4, SDD-1, SPC7110, OBC1 and MSU-1 need none.

**File types** (`VirtualFile::RomExtensions`)
- NES: `.nes`, `.fds`, `.qd`, `.unif`, `.unf`, `.nsf`, `.nsfe`, `.studybox`;
- SNES: `.sfc`, `.swc`, `.fig`, `.smc`, `.bs`, `.st`, `.spc`;
- plus GB/GBA/PCE/SMS/WS;
- **inside .zip and .7z** (`ZipReader`, `SZReader`).

**Setup**
- Home folder = the exe folder if `settings.json` exists there. Otherwise `Documents\MesenCE`, or the legacy Mesen2 folder.
- With no settings.json anywhere, `Program.Main` shows the **setup wizard**:
  - portable vs. Documents;
  - "create desktop shortcut" (on by default);
  - "check for updates" (on by default).
  - **Then it relaunches without the original arguments.**
- The entry's setup creates an empty `settings.json` (verified). `Configuration.Deserialize` fails on it, backs it up as `settings.<date>.bak` (0 bytes) and calls `CreateConfig()` with `ConfigUpgradeHint.FirstRun`. That is the same defaults path the wizard takes: Xbox + arrow-key mappings.
- `{}` would *not* work as well: it deserializes with `ConfigUpgrade=0`, which skips the NES/SNES/GB input defaults.
- Layout: `Saves\`, `SaveStates\`, `Firmware\`, `Screenshots\`, `Movies\`, plus the unpacked native DLLs next to the exe.

## 5. Rosalie's Mupen GUI (N64)

**What it is**
- Qt front end plus `RMG-Core` around mupen64plus-core. GPL-3.0, by Rosalie Wanders (95 of the last 100 commits). 112 forks, 142 open issues.
- Releases roughly every 1–5 months: v0.8.6 (Oct 2025) through v0.9.1 (2026-11-04).
- Plugins: GLideN64 (default), parallel-RDP, Angrylion-plus, softrdp; RSPs: HLE, cxd4, parallel; input: RMG-Input (with VRU/vosk), GCA adapter, raphnetraw.
- Netplay (opt-in).
- No AI policy; no AI-tagged commits.

**Hosting**
- GitHub `Rosalie241/RMG`.
- Asset `RMG-Portable-Windows64-v0.9.1.zip` (88.5 MB). Regex `^RMG-Portable-Windows64-v[\d.]+\.zip$`; it excludes `RMG-Setup-…exe`.

**Provenance**
- SHA-256 `5c81292e…297d`, which matches the GitHub digest.
- **It is byte-identical to artifact `RMG-Portable-Windows64-v0.9.1` (digest `sha256:5c81292e…297d`) of Actions run 41766235037** on commit d16e254 (the tag).
- Unsigned (RMG.exe, libRMG-Core.dll, mupen64plus.dll).

**Binary**
- MinGW build with 63 DLLs bundled: Qt 6 (Core/Gui/Network/WebSockets/Widgets), SDL3/SDL3_net, OpenSSL 3, ICU 78, libvosk, minizip, libpng and others.
- `Data\` ships cheats, `mupen64plus.ini`, `GLideN64.custom.ini`, `gamecontrollerdb.txt` and **`vosk-model-small-en-us-0.15.zip`**, so the VRU model is bundled, never downloaded.
- Strings: `api.github.com/repos/Rosalie241/RMG/releases/latest` and `m64p.s3.amazonaws.com/servers.json` (netplay server list). mupen64plus.dll has no URLs.

**Updater** (`MainWindow::checkForUpdates`, `Dialog/Update/*`)
- `GUI_CheckForUpdates` defaults to **true**. It runs only on stable version strings, at most once an hour.
- It shows UpdateDialog (asks first, with a "don't check again" box), downloads the matching asset to a temp dir, and **does no hash check**.
- Then a batch script runs `taskkill` on RMG, `xcopy /S /Y` over the install, and restarts it.
- Discourage it in `afterUpdate`. Setting: `CheckForUpdates` in `[Rosalie's Mupen GUI]`, `Config\mupen64plus.cfg`.

**Telemetry and online**
- None, and no Discord. Netplay only when opened.

**BIOS**
- None for carts. The 64DD needs the user's own IPL dump.

**File types**
- `.z64`, `.v64`, `.n64` (byte order auto-detected), 64DD `.ndd`/`.d64`, **also inside .zip and .7z**.

**Setup**
- **The portable zip ships `portable.txt`.** `CoreGetPortableDirectoryMode()` is true when `portable.txt` or `Config\mupen64plus.cfg` exists next to the exe, and `main.cpp` then sets the working directory to the app folder.
- Layout: `Config\`, `Save\Game`, `Save\State`, `Screenshots\`, `Cache\` (updater.log), `Data\`.

---

## Not verified

- No emulator was launched. These rely on reading the source at the tag:
  - the CLI boot flags;
  - the Mesen empty-settings.json path;
  - the melonDS TOML save paths;
  - the mGBA `-C` overrides;
  - the Azahar `qt-config.ini` pre-seed.
- The setup one-liners were only checked for the files they write.
- melonDS 1.1 and MesenCE 2.2.1 zips can't be tied to a CI run (expired artifacts). Mesen and mGBA are corroborated by each project's own updater manifest. melonDS is not corroborated at all.
- Compatibility claims for melonDS, mGBA, Mesen and RMG are general reputation, not checked per title. Azahar's come from its compatibility-list JSON.
- Snes9x, bsnes and ares were looked at only for the comparison: release cadence and their CLI flag in source (`-fullscreen`, `--fullscreen --system`). They were not audited.
