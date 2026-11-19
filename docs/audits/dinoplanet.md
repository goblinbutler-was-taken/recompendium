# Audit: dinoplanet (DinosaurPlanetRecomp/dino-recomp v0.3.0)

Static analysis only (2026-10-23). Nothing was run. The zip was downloaded to `<scratchpad>\audit-dinoplanet\` and extracted with Windows `tar.exe`. I listed PE imports with a read-only parser and pulled strings with a plain ASCII/UTF-16 scan. I read the source at the tag, plus the pinned N64ModernRuntime fork and the decomp-bridge submodule.

**Verdict: low.** The exe carries every mark of the project's GitHub Actions build:
- its PDB path is in the hosted runner's workspace;
- it was linked inside the Windows job's time window;
- the zip is in `actions/upload-artifact`'s format, with exactly the file list the workflow uploads.

The one gap: the maintainer re-uploaded the CI artifact by hand, and the artifacts and logs have since expired, so I can't match the digest directly. Otherwise:
- The exe has no network code, no updater and no registry writes.
- No scripts are shipped.
- All three bundled DLLs are byte-identical to their official upstream builds.
- Defender is clean.

The only standing risk is the usual N64Recomp one: mods aren't sandboxed and can load native DLLs.

| | |
|---|---|
| Release | v0.3.0, published 2026-05-31 00:23 UTC. It is still the latest release. Nothing newer exists, not even a prerelease; the last prereleases were v0.1.3-beta1–3 in Oct/Nov 2025. |
| Asset | `DinosaurPlanetRecompiled-v0.3.0-Windows-x64.zip`, 20,998,063 bytes, SHA-256 `4a1ea0a9…cba1d9`. This equals the GitHub `digest`. |
| Uploader | `Francessco121` (Ethan Lafrenais, the maintainer) by hand, 4 minutes after CI run 26698544667 finished. That run was on the tag commit, on GitHub-hosted runners. |
| Signed? | Only `dxil.dll` (Microsoft, valid). The exe, `dxcompiler.dll` and `SDL2.dll` are unsigned, as upstream ships them. |
| Network | None. There is no ws2_32, wininet, winhttp or urlmon in the exe or SDL2. |
| Self-updater | None |
| Game data in the exe | No. It holds generated code only (like every N64Recomp port); assets are read from the ROM at runtime. `"archive"` can stay at its default (true). |
| Defender | Zip and extracted folder: "found no threats" (signatures 1.461.167.0) |

---

## The ROM and how the game uses it

- **ROM: Dinosaur Planet (USA) (Proto) (2000-12-01).** This is the December 2000 prototype that Forest of Illusion released on 2021-02-20 (the leak's `rom.z64`).
  - 67,108,864 bytes, header `NDPE`, internal name `DINO PLANET`.
  - SHA-1 `cb9760b49198f7b754593a01c8ed642211caacde` (No-Intro; the decomp's `splat.yaml` lists the same value).
  - MD5 `49f7bb346ade39d1915c22e090ffd748` (`BUILDING.md` and the decomp's `baserom.md5`).
- **How the hash is checked.** `src/main.cpp` registers one game: `rom_hash = 0xB231A00966BE1430`, `game_id = "dino"`, `internal_name = "DINO PLANET"`.
  - N64ModernRuntime's `select_rom()` pads the file to a multiple of 4 and normalises `.n64`/`.v64` byte order to `.z64`. It then compares the **XXH3-64** of the whole image.
  - If the hash is wrong but the internal name matches, you get: "This ROM is the correct game, but the wrong version… Please make sure that you are *not* selecting rom_crack.z64."
- **Only the unmodified dump works.** The leak's `rom_crack.z64` (`Dinosaur Planet - cracked`, SHA-1 `7bf9b36c…be239116`) has the same `NDPE` header and is refused. So are emulator-patched ROMs: the README's answer is "You cannot use a patched ROM with this project". Dinomod Enhanced and similar patches come as recomp mods instead.
- **How the game finds it.** There's no CLI argument for the ROM. On first launch the launcher screen asks for it ("Select ROM", a native file picker).
  - A good dump is written in `.z64` order to `%LocalAppData%\DinoPlanetRecompiled\dino.z64` (`config_path / (game_id + ".z64")`). Later launches load that file.
  - So `provide.copyTo` to that path works, the same way as banjo and zelda64.
  - At every start the runtime re-hashes `dino.z64` and **deletes it if the hash is wrong**. A wrong dump copied there just disappears, and the game asks again.
- **The build uses a patched ROM.** CI recompiles from `baserom.patched.z64`, unzipped from the private `DinosaurPlanetRecomp/dino-recomp-private`. That ROM is the retail prototype with Dinosaur Planet's DLL `$gp` prologues byte-patched by the decomp's public `tools/recomp_rom_patcher.py`. At runtime the same patch is applied in memory (`dino::runtime::patch_rom`). You supply the plain ROM.

## Where things live

All paths are under `%LocalAppData%\DinoPlanetRecompiled\` (`program_id` in `src/config/config.hpp`, via `SHGetKnownFolderPath(FOLDERID_LocalAppData)`).

- **Config:** `general.json`, `graphics.json`, `controls.json` and `sound.json` (`config.cpp`). Enabled mods are in `mods.json`, and per-mod settings in `mod_config\<id>.json`.
- **Saves:** `saves\`. Flashram is emulated, and the README gives the same path.
- **Mods:** `mods\`. These are `.nrm` files from Thunderstore (thunderstore.io/c/dinosaur-planet-recompiled). Drop them on the window, use **Install Mods**, or copy them in.
  - v0.3.0 needs Dinomod Enhanced 0.9.0+.
  - The old Asset Repacker mod must be removed; the game warns about it at start.
- **Logs:** none. There's no log or crash file in this version's source (a crash-handler branch came later). `--show-console` opens a console window.
- **Portable mode:** if `portable.txt` exists **in the working directory**, everything above goes there instead. It checks the working directory, not the exe folder.
- **Other CLI flags:** `--skip-launcher`, `--4x3`, `--window-width N` and `--window-height N`.

**Requirements (README).**
- A D3D12 (Shader Model 6) or Vulkan 1.2 GPU: GeForce GT 630, Radeon HD 7750 or Intel HD 510 and newer.
- An SSE4.1 CPU.
- Update GPU drivers if it crashes at startup.
- The exe imports the MSVC runtime (`MSVCP140`, `VCRUNTIME140(_1)`, `MSVCP140_ATOMIC_WAIT`), which the zip doesn't ship. You need the VC++ 2015–2022 x64 redistributable, as for Zelda64Recomp.

## Provenance

- **Owner and repo.** The repo was created 2024-05-18 and later moved into the `DinosaurPlanetRecomp` org (created 2025-08-27, 7 public repos). It is GPL-3.0 with 332 stars.
- **Contributors.** `Francessco121` (Ethan Lafrenais, a 2014 account) has 382 commits and `nuggslet` has 4. None of the last 100 commits carry an AI co-author line.
- **Tag.** v0.3.0 is on commit `725b2ede` ("Update metainfo", 2026-05-31 00:07:53Z, GitHub-verified).
- **CI.** `.github/workflows/build.yml` is `workflow_dispatch`-only. Run **26698544667** was dispatched on `main` at that exact commit at 00:08:12. Jobs `build-windows` (`windows-latest`), `build-linux` and `build-linux-flatpak` ran on GitHub-hosted runners ("GitHub Actions 10000001xx"). `build-windows` finished at 00:18:44.
- **Release.** The workflow only uploads artifacts; it has no release step. The maintainer created the release and uploaded all four assets between 00:23:10 and 00:23:21. The Windows asset was renamed from the artifact `DinosaurPlanetRecompiled-Windows-x64`.
- **Can't match the digest.** The run's artifacts list is now empty (expired) and its job logs return HTTP 410. There's no SHA-256 published anywhere else.
- **Evidence the zip is the CI artifact anyway:**
  - The exe's PDB path is `D:\a\dino-recomp\dino-recomp\cmake-build\DinosaurPlanetRecompiled.pdb`. All embedded source paths are under `D:\a\dino-recomp\dino-recomp\`, which is the hosted Windows runner's workspace layout.
  - PE link time is 2026-05-31 00:18:20Z, inside the job window. The zip's mtimes match too: assets 00:08 (checkout), `recompcontrollerdb.txt` 00:13 (generated by CMake), binaries 00:18.
  - Every zip entry has "made by" Unix 4.5, data-descriptor flag and external attributes `0x81B60020` (mode 0666), with no directory entries. That is the format `actions/upload-artifact` writes, not Explorer, 7-Zip or `Compress-Archive`.
  - The 46 files are exactly the workflow's upload list: the exe, `dxcompiler.dll`, `dxil.dll`, `SDL2.dll`, `assets/` minus `assets/scss` (which the workflow deletes) and `recompcontrollerdb.txt`. The `.pdb` is a separate artifact and isn't in the zip.
  - Every asset file equals the tag source once line endings are normalised. They are CRLF because of the Windows runner's checkout.
- **Private input.** Only the ROM. N64Recomp, RSPRecomp, the configs (`dino.toml`, `aspMain.toml`, `patches.toml`), the symbol files (decomp-bridge) and the patch C sources are all public. Anyone with the ROM can regenerate the code. I didn't attempt a rebuild.
- **Forks are small and by the maintainer.** I compared each pinned fork commit with upstream `main`:
  - N64ModernRuntime: 4 commits ahead. They add live-recompiler support for PIC jump tables, a VI-origin fix for `--skip-launcher`, and a revert of a json.hpp version bump.
  - rt64: 1 commit ahead, 2 lines in `rt64_vi.cpp`.
  - N64Recomp: 6 commits ahead, about 50 lines in config, analysis, elf and recompilation.

## Contents and integrity (46 files, no top-level folder)

| File | Check |
|---|---|
| `DinosaurPlanetRecompiled.exe` (26.6 MB) | Unsigned, clang-cl/MSVC 14 link. See below. |
| `dxcompiler.dll` 1.7.0.4147, `dxil.dll` 101.7.2212.14 | **Byte-identical** to `bin/x64/` in `rt64/dxc-bin` at the commit rt64 pins (git blob SHA-1 `ec6d3634…`, `52a77dde…`). They are also identical to the copies in zelda64, banjo, dk64, mm64 and others. `dxil.dll` is Microsoft-signed (valid). |
| `SDL2.dll` 2.30.3 | **Byte-identical** (SHA-256 `68e36533…`) to `lib/x64/SDL2.dll` in the official `SDL2-devel-2.30.3-VC.zip` from libsdl-org/SDL. That is the exact URL `CMakeLists.txt` fetches. |
| `assets\*` (41: RML/RCSS UI, SVG icons, PNG art, Lato/Noto/promptfont fonts) | Equal to the tag after CRLF normalisation. No `<script>` or URLs in the RML. |
| `recompcontrollerdb.txt` | Generated at build time from SDL_GameControllerDB plus `gamecontrollerdb-extra.txt` |

## The exe

**Imports.** It's a standard N64Recomp/RT64 build:
- SDL2, d3d12/dxgi/dxcompiler/D3DCOMPILER_47, USER32/GDI32/IMM32/dwmapi, ole32, WINMM, the MSVC CRT.
- KERNEL32: files, threads, `VirtualAlloc`/`VirtualProtect` for the live recompiler, and `LoadLibrary*` for mod native libraries.
- SHELL32: `SHGetKnownFolderPath`, `SHCreateItemFromParsingName` for the file dialog, and `ShellExecuteW`.
- **No networking DLLs, no ADVAPI32** (so no registry access of any kind) and no `CreateProcess`, `WriteProcessMemory`, `CreateRemoteThread` or `WinExec`.

**Odd-looking imports, and where they come from:**
- **`ShellExecuteW`.** Only `ModMenu::open_mods_folder()` uses it, to open the mods folder in Explorer.
- **`OpenProcess`.** `runtime/preload.cpp` opens **its own PID** with `PROCESS_SET_QUOTA`. It raises its working-set limit so it can `VirtualLock` the mapped exe and avoid page-in stutter.
- **`SetWindowsHookExA`.** RT64's `rt64_application_window.cpp` installs a `WH_GETMESSAGE` hook on **its own thread** (`GetCurrentThreadId()`). This is not a global hook.
- **`LoadLibraryExW`.** This is N64ModernRuntime `mods.cpp`, which loads a mod's `native_libraries` DLLs from the mods folder. It's a documented feature; the README warns "Mods do not run in a sandbox".
- **`AllocConsole`/`SetCurrentConsoleFontEx`.** Only used for `--show-console`.
- **`CreateHardLinkW`/`CreateSymbolicLinkW`/`DeviceIoControl`.** These come from MSVC `std::filesystem`.

**SDL2.dll** imports ADVAPI32 for registry reads only (`RegOpenKeyExW`/`RegQueryValueExW`) and has no network imports. This is stock SDL.

**Strings and domains.**
- The exe has only two URLs: `http://quoteunquoteapps.com` and `http://scripts.sil.org/OFL`. Both are font metadata.
- There are no IPs, no GitHub/API URLs, no webhooks, no `powershell`/`cmd.exe`, no `CurrentVersion\Run` and no encoded blobs.
- The "update" hits are all UI or Vulkan function names.
- One hit is the in-game warning text "Please remove or disable 'Asset Repacker' and update Dinomod Enhanced…".

**Game data.** `.text` is 20.7 MB and `.rdata` 4.7 MB, in line with Zelda64Recompiled (25.7/5.1 MB) and BanjoRecompiled (13.8/4.5 MB). The CMake build embeds only three things:
- the N64Recomp/RSPRecomp output (generated C);
- `patches_bin.c`, the project's own patch C compiled to MIPS;
- the app icon.

The game's assets and DLL code are read from your ROM at runtime (`has_compressed_code`, `patch_rom`). So like the other N64Recomp ports, the exe ships no original assets, and `"archive": false` isn't needed.

## Scripts

None shipped. The repo's build scripts (`deploy/`, `patches/Makefile`, the decomp's Python patcher) are build-time only.

## Updater and network

There is none. The source has no HTTP client, no release check and no telemetry. The only things that reach outside the process are opening the mods folder in Explorer and the native file picker. The launcher's Sync handles updates. The release notes say saves live outside the game folder, so an overwrite keeps progress.

## Mods (the residual risk)

`.nrm` mods are N64 code that the live recompiler runs. A mod may also declare `native_libraries`, which are Windows DLLs loaded straight into the game process with full user rights. The installer handles them as "dynamic libs". This is the same as Zelda64Recomp and Banjo. Only install mods from authors you trust; for Dinosaur Planet that's mainly Dinomod Enhanced on Thunderstore.

## Defender

`MpCmdRun -Scan -ScanType 3 -DisableRemediation` reported "found no threats" for both the zip and the extracted folder (signatures 1.461.167.0, updated 2026-10-23).

## Couldn't verify

- **A digest match with the CI artifact.** It expired, and the logs return 410. The provenance case is circumstantial, though strong: the runner path, link time, zip format and file list all fit.
- **That the exe matches public source byte for byte.** The generated code needs the ROM, so I didn't rebuild.
- **The XXH3-64 of the supported dump.** I took the supported dump from the published MD5 and SHA-1 (decomp, No-Intro) and the in-game rejection text. I didn't hash it with XXH3 myself.
- **Runtime behaviour,** because nothing was run.

## Mitigations

- **None strictly needed.** It has no network path to block.
- **Optional:** firewall-block `DinosaurPlanetRecompiled.exe`.
- **Treat mods as programs,** especially any that ship a `.dll`.
