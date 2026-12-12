# Group 45 audit: Radar Wants (nightly run, 2026-12-12)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Grand Theft Auto: San Andreas (GTA SA PS2 Recompiled) | **low-medium** | add (`gtasa`) | Three-week-old, single-author GPL PS2Recomp port whose release is source only (the Windows, Linux and macOS zips are one hand-uploaded file, no CI or attestation): your US v1.03 disc is recompiled and built locally with SHA-256-pinned llvm-mingw/CMake/Ninja, but libraries are tag-pinned and the Windows FFmpeg DLLs come unhashed from a third-party account; the game has no network code and the update checker is only in its own launcher, which the entry doesn't use; needs Python and Git installed; archive: false (game screenshots). |
| Gran Turismo 6 (Gran Turismo 6 PC) | **low-medium** | add (`gt6`) | Five-week-old, single-author GPL launcher that wraps an RPCS3 with GT6 patches, takes a decrypted US BCUS98296 disc and gets firmware and updates from Sony. The zip matches GitHub's digest, Defender found nothing and CI built it on the tag, but it is hand-uploaded and unsigned with no attestation. It checks GitHub at every start with no off switch, updates itself only on a click (SHA256SUMS-checked), and downloads unpinned patch files. Launcher art with the GT6 and Polyphony logos ships, so archive: false. |
| Halo 3: ODST (Halo 3: ODST PC Port) | **low-medium** | add (`halo3odst`) | Sister port of halo3 by the same author, built from a decompilation of the US Campaign Disc 1 (archive: false, takedown risk). The zip matches GitHub's digest and Defender found nothing, but it is two weeks old, has no licence, is hand-uploaded and unsigned with no CI or attestation, and bundles a shader pack built outside the repo. Its silent self-updater is turned off with ODST_NO_UPDATE=1. It signs in to the third-party SlopBox Live by default: empty live_server in halo3_odst.ini to stay offline. |
| Donkey Kong Country Returns HD (Unbarreled) | **low-medium** | add (`unbarreled`) | DKCR Recomp renamed and re-uploaded by the same author after the old repo was taken down: MIT and LAS Recomp-based, no game code shipped, and the zip matches GitHub's digest with Defender clean. It is hand-uploaded and unsigned with no CI or attestation, from a young account, almost entirely AI-written. The only network use is a read-only GitHub release check, turned off with LARECOMP_NO_UPDATE_CHECK=1. It builds from your 1.0.0 or 1.1.0 exefs/romfs; alternative to dkcr. |

---

## gtasa: batinium/gta-sa-ps2-recompiled v0.1.1 (Grand Theft Auto: San Andreas, PS2)

**Verdict: low-medium. Add as `gtasa`.** No GTA entry is in the catalog yet. The release has no binaries. It is the project's source, and it builds the game on your PC from your own disc. The compiler, CMake and Ninja downloads are SHA-256 pinned. The risk comes from provenance and the build's inputs: the repository is three weeks old, it has one author, everything is uploaded by hand with no CI, and the Windows build pulls prebuilt FFmpeg DLLs from a third-party GitHub account with no hash check.

- **Who:** batinium, an account from 2016-04 with 13 public repositories and 16 followers. The repository was created 2026-11-22 and has 207 stars, 9 forks, a GPL-3.0 licence, 1 contributor and 10 commits on `main`. Ten commits for about 1,500 files in three weeks points to imported or squashed history. The README credits PS2Recomp (ran-j) and gta-vcs-recomp (gothamor) as the base, but this repository is not a GitHub fork of either. There is no AI-assisted disclosure. `docs/AGENT_MODDING.md` is a guide for mod authors who use AI assistants.
- **Releases:** v0.1.0 and v0.1.1 were both published 2026-12-11. The author uploaded every asset by hand (`batinium`). The repository has no workflow files (only issue and discussion templates), there are no Actions runs, and `gh attestation verify` returned 404. The assets named `-Windows-x64.zip`, `-Linux-x64.zip` and `-macOS.zip` share one size and one SHA-256: they are the same file under three names. `ffmpeg-7.1.2.tar.xz` and `libdwarf-2.2.0.tar.gz` are offline copies of build inputs. The `ffmpeg` digest equals the pin in the source (`089bc60f…`). The APK is hand-built and was not looked at. The Windows zip has about 1,770 downloads.
- **Package:** `GTA-SA-PS2-Recompiled-0.1.1-Windows-x64.zip`, 8,474,250 bytes, SHA-256 `74cfedaf…eb834b2`, equal to GitHub's digest. It has one top folder `gta-sa-ps2-recompiled-0.1.1` with 1,542 files of source. That covers the game runtime (`src`), the project's own launcher (`launcher`), the Python build tools (`tools`), PS2Recomp, Lua and audio decoders under `third_party`, Android/iOS projects, docs and scripts. It has **no exe or DLL**, so there was nothing for Defender to scan. The `parallel-gs` submodule and a `deps\` folder are not included. The scripts say "a release bundles them", but this one doesn't, so the build clones the libraries with git. It also has a `recomplauncher.json` (a manifest for a different public launcher) and a `recompa.json`. Both are data, and no instructions to this audit were found in them.
- **What the build does:** the `recomplauncher.cmd prepare` step runs `tools\recomplauncher.py` with the system's Python 3.8+. It checks the disc, then runs `tools\prepare.py`, which:
  - downloads llvm-mingw 20261020, CMake 4.4.5 and Ninja 1.13.2 from their official GitHub releases, each SHA-256 pinned;
  - shallow-clones SDL 3.4.18, imgui, zlib, ELFIO, toml11, fmt, libdwarf and rabbitizer with git, **pinned by tag only** (tags can move). nlohmann_json is a hash-checked archive;
  - downloads **FFmpeg as prebuilt DLLs from `System233/ffmpeg-msvc-prebuilt` (n7.1-241205) with no hash**. These DLLs are linked into and placed beside `sa.exe`, so they run in the game process;
  - recompiles the disc's code to C++ and compiles `sa.exe` into the data folder.
  
  The NVIDIA Streamline (DLSS) download is optional, size and SHA-256 checked, and only offered in the project's own launcher.
- **Game code or assets:** the zip has no disc data and no game code; the function map in `game\sa` is names and addresses. But `docs\images\` holds eight screenshots of the game (cover, menu, drive-by, two players and others), and the local build produces the recompiled game. **`archive: false`.**
- **Network:**
  - The game runtime (`src`) has no socket, WinHTTP or WinINet code and no URLs besides build-time Git repos.
  - The update checker (`src\util\update_check`, `update_apply`) is compiled into the project's own launcher (`GTASALauncher.exe`) only. That launcher does a GET on api.github.com at most once a day, and installs only when you press Update.
  - The entry never builds or starts that launcher: `recomplauncher.cmd prepare` and `play` run Python only and ask nothing, so no `env` switch is needed.
  - Network is used only during the build: GitHub, gitlab.freedesktop.org for freetype (launcher only), and the FFmpeg download.
  - `start-windows.bat` (not used here) offers to install Python and Git with winget after asking Y/N.
  - No telemetry was found. The bug-report flow in the launcher opens a GitHub issue page.
- **Saves and settings:** everything goes under `RECOMPLAUNCHER_DATA\h`, which the entry sets to the game folder's `h\`:
  - `sa.exe`, `sa.ini` (holds `iso=` the disc path) and `logs\`;
  - memory cards in `data\mc0` and `data\mc1`, mods in `data\mods`;
  - the CMake trees, the recompiled code and the build tools.
  
  `h` is in `preserve`. Without `SA_HOME` the game would use `%LOCALAPPDATA%\GTASARecompiled`.
- **Dump needed:** GTA San Andreas, PS2, **USA v1.03 (SLUS-20946)** `.iso`, 4,499,767,296 bytes, CRC32 `1c5e0eee`, SHA-1 `66cb01a8281cc132e023a1e52afc75d1fad3fbe1` (from `recompa.json`).
  - Other US versions share the serial. The disc check (`tools\sa_disc.py`) reads `SLUS_209.46` and refuses any other build by its SHA-1 (`f5f19654…`).
  - `.bin`/`.cue`/`.chd`/`.cso` are refused: it reads `.iso` only.
  - The game reads the ISO in place on every start from `iso=` in `sa.ini`.
- **First run:** Python 3.8+ (on PATH or the `py` launcher) and Git for Windows must already be installed; the windowless prepare step can't install them. The build needs internet, about 10 GB free and a short path: the build warns over about 100 characters and fails at Windows' 260-character limit. The first build takes a long while.

**Couldn't verify:**
- that every file in the zip equals tag v0.1.1 (spot checks of `recomplauncher.py`, `deps.py` and the FFmpeg CMake file match `src/`);
- what is inside the unhashed System233 FFmpeg DLLs;
- that the git tags still point at the commits the author built with;
- whether the hand-uploaded `ffmpeg-7.1.2.tar.xz` equals ffmpeg.org's (its digest matches the source's pin);
- that Recompendium's PS2 ID reader finds SLUS-20946 in the ISO;
- that a build in a Recompendium games folder stays under the path limit;
- gameplay. Nothing was built or run.

---

## gt6: Mabec-games/Gran-Turismo-6-PC v1.2 (Gran Turismo 6, PS3)

**Verdict: low-medium. Add as `gt6`.** Not in the catalog yet. `gt5` (Project Tourline 5) is a different game, so this is a new entry and not an `alternativeTo`. It is not a recompilation. It is a GT6-only launcher (Python/PySide6, PyInstaller) around a patched RPCS3, so the entry gets `kind: "emulated"`. The code looks clean. The low-medium verdict comes from the young single-author repo, the hand-uploaded and unsigned builds, the update check at every start, and the patch files it downloads from an unpinned branch.

- **Who:**
  - Mabec-games is an account from 2022-05 with 19 public repositories and 33 followers.
  - The repository was created 2026-11-06. It has 303 stars, 6 forks, 95 commits on `main`, all by the author, and a GPL-3.0 licence.
  - The bundled RPCS3 is GPL-2.0, built from upstream commit `0ca5eb0ef` plus 10 patches in `emulator/gt6-patches/`.
  - The README has no AI-assisted disclosure.
  - Nothing in the README, source or file names tries to instruct the auditor.
- **Releases:**
  - Eight releases in four weeks: v1.2-beta3 (2026-11-15) to v1.2 (2026-12-11). Only v1.2 is a stable release; the rest are prereleases.
  - Every asset was uploaded by hand by `Mabec-games`, not by `github-actions[bot]`.
  - CI builds the package. `windows.yml` ran on tag `v1.2` and succeeded: it builds the zip, smoke-tests it and uploads it as an artifact. But nothing links that artifact to the uploaded file.
  - `windows.yml` takes the latest successful "GT6 RPCS3 for Windows" run from any branch. Earlier runs came from `beta` and `tmp/...` branches. The marker file in the zip names build run 47286268314.
  - There is no attestation (`gh attestation verify` returned 404). Each release has a `SHA256SUMS.txt`.
  - `GT6-Launcher-win64.zip` is 106,184,238 bytes. Its SHA-256 `44c27261…c8eb28e` equals GitHub's digest. It has about 640 downloads.
- **Package:** one top folder, `GT6-Launcher\`, with 487 files.
  - `GT6-Launcher.exe` (PyInstaller, unsigned).
  - `_internal\`: Python 3.12 (signed by the Python Software Foundation), PySide6/shiboken6 (signed by The Qt Company), MS VC++ runtime DLLs (signed by Microsoft), and an unsigned `SDL3.dll`.
  - `rpcs3\`: `rpcs3.exe` (70 MB, unsigned) with its Qt 6 and FFmpeg DLLs (signed by The Qt Company), `GT6-PATCHED.txt`, RPCS3's GuiConfigs, the compatibility/config databases, fonts and translations.
  - No RPCS3 licence file is in the zip.
  - Defender scanned `GT6-Launcher.exe` and `rpcs3\rpcs3.exe` one at a time and found no threats.
- **Game code or assets:** no game code, firmware or keys ship. Firmware and updates come from Sony's servers, and the disc comes from you. The launcher does bundle some branded material:
  - `bg.png`, a cover-style picture with the Gran Turismo 6 logo, the GT 15th Anniversary logo and the Polyphony Digital logo;
  - an easter-egg sound and picture (`easteregg\dingdong.wav` and `.webp`) whose origin is unknown.
  
  Because of this, the entry uses **`archive: false`**.
- **Network:** `rpcs3.exe` has RPCS3's usual network code (WS2_32, curl, RPCN, update.rpcs3.net). The launcher goes online in these cases:
  - **Every start:** it asks the GitHub releases API of this repo for a newer version and shows a banner. It stays silent when offline. **No env var or flag turns this off.**
  - **Update now:** it installs only after you click and confirm. The zip is checked against the same release's `SHA256SUMS.txt` (same uploader, no signature). Then a hidden PowerShell script swaps `GT6-Launcher.exe`, `_internal\` and `rpcs3\` and restarts the launcher.
    - Setting `GT6L_HOME` disables the in-place update, but it also moves the data folder, so the entry doesn't set it.
    - Use Recompendium's updates instead. It sees an exe changed by the in-place update as an external build.
  - **First start:** it downloads RPCS3's `patch.yml` from rpcs3.net and AlexHaust's `imported_patch.yml` from the `main` branch on raw.githubusercontent.com. Neither is pinned or hash-checked. These are game-code patches that RPCS3 applies inside the emulated game.
  - **Setup:** it downloads PS3 firmware from Sony's update list (plain HTTP, no hash check by the launcher). It downloads the official GT6 update PKGs (1.01 to 1.22, about 10.5 GB) from Sony's CDN over HTTP. Their sizes are pinned in `gt6_updates.json`, and the PKGs are checked with their built-in digest (`verify_pkg`).
  - **Optional, only when you choose it:** a stock RPCS3 download (SHA-256 pinned), the Career mod from GTPlanet, and RPCN online play (opt-in; you enter the login in the launcher).
  - **Other:** no telemetry. Crash reports and log zips are only saved locally. No registry writes, no admin and no services. The launcher starts `rpcs3.exe`, and PowerShell for the updater and for **Create desktop shortcut**.
- **Saves and settings:** everything is in `data\` beside `GT6-Launcher.exe` (the portable build sets `RPCS3_CONFIG_DIR` to `data\rpcs3\`):
  - `launcher.json`;
  - `data\rpcs3\` (`dev_hdd0` with the installed updates and saves under `home\00000001\savedata`, `config\`, `cache\`, `log\RPCS3.log`);
  - `downloads\` (firmware and update PKGs), `mods\`, `backups\` and `logs\` (including `crashes\`).
  
  `data` is preserved on updates. The first start of 1.22 takes about 30 minutes: about 8 minutes of PPU/SPU compiling, then the game's own data install.
- **Dump needed:** the US disc **BCUS98296**, as a **decrypted** `.iso` or a decrypted disc folder with `PS3_GAME`.
  - Encrypted Redump ISOs are refused with a message to decrypt them first (for example PS3Dec with the `.dkey`).
  - Any disc version works. The launcher installs the updates up to 1.22 itself.
  - The US disc gets graphics patches and LAN play; online play is EU disc only.
  - The CLI `GT6-Launcher.exe add-game <iso|folder>` registers the disc. The entry runs it once as setup (until `data\launcher.json` exists). After that, the launcher's Setup tab installs the firmware, controllers and updates.

**Couldn't verify:**
- That the hand-uploaded zip is the CI artifact of the `v1.2` run, and which branch built the bundled RPCS3 (run 47286268314).
- What `bg.png` and the easter-egg files were made from.
- Whether RPCS3 hash-checks the firmware PUP that the launcher fetches over HTTP.
- Whether Recompendium reads the title ID from a PS3 `.iso` (the name fallback `gran turismo 6` covers it).
- That `add-game` works when the GUI build is run from a setup step: the exe is windowed, so an encrypted ISO fails without a visible message, and the next Play opens the GUI, where you can add the disc.
- Gameplay.

---

## halo3odst: summers-aaron/halo-3-odst v0.2.2 (Halo 3: ODST, Xbox 360)

**Verdict: low-medium. Add as `halo3odst`.** Not in the catalog yet. It is the sister project of `halo3` (same author, same design, same launcher, updater and online service), and it carries the same risks. The repository is two weeks old, has no licence, and its releases are built and uploaded by hand.

- **Who:** summers-aaron, an account from 2021-02 with 10 public repositories and 24 followers. This is the author of `halo3`, which is already in the catalog. The repository was created 2026-11-29 and has 46 stars and 2 forks. It has **no licence** (GitHub shows none). The default branch has only 4 commits, all by the author, for about 5,300 files, so the history is squashed. The README doesn't mention AI, but `.gitignore` excludes `/.codex/` and `/.claude/worktrees/`, which points to agent-assisted work. The same file mentions a local "proprietary toolchain, reference binaries" folder and "judge" / "byte-for-byte" outputs. That is the setup of a matching decompilation.
- **Releases:** 7 releases in 4 days, v0.1.0 (2026-12-08) to v0.2.2 (2026-12-12). None are prereleases. Every asset was **uploaded by hand** by `summers-aaron`. The repository has no workflows and no Actions runs, and `gh attestation verify` returns 404. Each asset has its own `.sha256` file next to it. Assets: Windows portable zip, NSIS `Setup.exe`, Linux tar.gz, AppImage, Flatpak, Android APK. The Windows zip has 38 downloads for v0.2.2 and 185 for v0.1.0.
- **Package:** `Halo3ODST-Windows-Portable.zip`, 12,511,403 bytes, SHA-256 `609dfdb9…0bc46`, equal to GitHub's digest. It has no top-level folder.
  - `Halo3ODST.exe`: the launcher, 238 KB.
  - `bin\halo3-odst.exe`: the game, 20.5 MB.
  - `bin\xiso.exe`, `bin\xex2pe.exe` and `bin\shaderpack.exe`: the project's own tools, built from `port/tools`. They are not third-party binaries.
  - `bin\update.ps1`: the updater.
  - `bin\odst_shaders_performance.pack` (15.5 MB) and `bin\pipeline_keys.bin`.
  - `bin\fonts\` (`halo3.otf`, `halo3_agency.otf`, `halo3_tvnord.otf`).
  - `portable.txt`, `VERSION`, `SHADER_ABI` and `BUILD_MANIFEST.txt` (a pinned Debian 11 / LLVM 22 / MinGW container).
  - `recomplauncher.json`: a manifest for a different launcher. It is data only and has no instructions aimed at this audit.

  All exes are unsigned and there are no DLLs. Defender scanned `halo3-odst.exe`, `shaderpack.exe` and `xex2pe.exe` one at a time and found no threats. `xiso.exe` and `Halo3ODST.exe` were not scanned.
- **Game code or assets:** the game exe is compiled from a decompilation of ODST's retail `default.xex` (`src/`, `include/`: Bungie's engine reconstructed in C++). So it contains Microsoft/Bungie game code: **`archive: false`**, with a takedown risk. No maps, videos or other disc data ship. The README says the repository has no shaders. The release still bundles a prebuilt "Performance" shader pack. `build.sh` takes it from untracked local folders (`tmp/work/ubershaders`, `local/odst/shaders`), so it can't be rebuilt from the public source. When that pack is present, setup skips translating your disc's shaders.
- **Network:**
  - **Self-updater, silent and on by default.** Before every start, `Halo3ODST.exe` runs `bin\update.ps1` in a hidden PowerShell with `-ExecutionPolicy Bypass`. The script reads the GitHub releases API, downloads the newer portable zip (or `Setup.exe` for installs) and checks it only against the `.sha256` uploaded with that release. It then swaps the files in place and relaunches, without asking. It is skipped when `ODST_NO_UPDATE=1`, `--no-update` or `RECOMPLAUNCHER=1` is set. The entry sets `ODST_NO_UPDATE=1`.
  - **SlopBox Live, on by default.** The default `live_server` is `https://slopboxlive.com`, a third-party online service run outside GitHub (`port/sdk/online/live.c`). It signs the profile in automatically, sends heartbeats every 15 s, polls for invites and uses a UDP relay on port 3075. To stay offline, set `live_server =` (empty) under `[network]` in `halo3_odst.ini`. The `ODST_LIVE_SERVER` variable and the `--live` flag override that setting.
  - System Link LAN (UDP 3078) is on by default. The microphone is off by default.
  - The game exe imports `ws2_32`, `crypt32` and `secur32` for this. It also reads Khronos Vulkan registry keys, which is normal. There is no telemetry, and no other URLs apart from Bungie's original error strings.
  - `shaderpack.exe` has a `WINHTTP_` string and `CreateProcessW` but no URL.
- **Saves and settings:** the zip ships `portable.txt`, so everything stays next to the exe:
  - `halo3_odst.ini` (settings);
  - `userdata\` (the extracted disc in `userdata\disc`, about 7.8 GB, plus `default.pe`, `setup.ready`, `setup.log`);
  - `userdata\profiles\`, `userdata\content\` (saved content), `userdata\cache0\` and `cache1\` (preferences, campaign saves and autosave).

  The entry preserves `userdata` and `halo3_odst.ini`. Without `portable.txt` it would use `%LOCALAPPDATA%\halo3-odst`, `%LOCALAPPDATA%\halo-profiles` and `%APPDATA%\halo3-odst`. No registry writes and no admin rights.
- **Dump needed:** the Xbox 360 retail **Halo 3: ODST Campaign Disc 1**, title ID `4D530877`. The project's own manifest names "Halo 3: ODST (USA) (Disc 1) (Campaign)", 7,838,695,424 bytes, CRC32 `d1078d83`. It must be an `.iso` or the extracted folder (`default.xex`, `maps\h100.map`, `bink\`). No title update is needed. The US dump works.
  - On first run with `--iso`, the launcher validates the image and extracts it with `bin\xiso.exe` into `userdata\disc`. It then unpacks `default.xex` to `userdata\default.pe` and writes `setup.ready`. After that the ISO isn't needed.
  - Recompendium can't read an X360 title ID, so the entry matches by name. It needs "odst" and "campaign" or "disc 1" in the file name. Note that `halo3`'s name rule ("halo 3") also matches an ODST ISO.
  - Needs a Vulkan 1.3 GPU.

**Couldn't verify:**
- that the hand-built exes match the v0.2.2 source (there is no CI build and nothing was rebuilt);
- where the bundled Performance shader pack and the three fonts come from and under what licence. The pack is built outside the public repository and could be derived from the retail shaders. "TV Nord" and "Agency" are names of commercial typefaces.
- what SlopBox Live stores about players, or who runs it;
- that an empty `live_server` in the ini really keeps it offline (read from the source only);
- Defender results for `Halo3ODST.exe` and `xiso.exe`;
- gameplay, and whether the ISO name rule picks Disc 1 over Disc 2 in a real ROM folder.

---

## unbarreled: williamlavant7-dev/Unbarreled v1.0.5 (Donkey Kong Country Returns HD, Switch)

**Verdict: low-medium. Add as `unbarreled`.** This is DKCR Recomp under a new name, by the same author. The catalog already has DKCR Recomp as `dkcr`, marked discontinued because its repository was taken down on 2026-11-29. The code is the same LAS Recomp-based runtime, there is no game code in the zip, and the only network use is a read-only release check that we can turn off. It is not low because the account is young, every build is uploaded by hand with no CI, nothing is signed, and the predecessor was taken down for a reason nobody stated. That could happen again. The new entry is an alternative to `dkcr`. The owner may prefer to point `dkcr` at this repo instead.

- **Who:** williamlavant7-dev, an account from 2026-05-06 with 2 public repositories and 5 followers. The repository was created 2026-12-06. It has 45 stars, no forks and 2,218 commits. Most of the history is LAS Recomp's: peiikai has 1,904 commits, the author 180, and 14 LAS contributors 1 to 36 each. The licence is MIT; GitHub shows "Other" because of an extra paragraph about scope. The README says the project was "made almost entirely with AI" (Claude Code). `runtime/paths.c` copies saves from a "DKCR Recomp" folder beside it, which confirms it is the renamed DKCR Recomp.
- **Releases:** v1.0.0 to v1.0.5, all 2026-12-06 to 2026-12-12, none of them prereleases. The author uploaded every asset by hand. The repo has no workflows and no Actions runs. `gh attestation verify` returned 404. The v1.0.0 asset was called `-windows.zip`; later ones are `-windows-x64.zip`. v1.0.5 has 156 downloads; v1.0.2 has 970.
- **Package:** `Unbarreled-v1.0.5-windows-x64.zip`, 89,277,899 bytes, SHA-256 `4a56493e…b18c17ee7`, equal to GitHub's digest. One top folder `Unbarreled\`, 390 files:
  - `unbarreled.exe` (5.2 MB, unsigned, manifest `asInvoker`);
  - FFmpeg (avcodec-63, avformat-63, avutil-61, swscale-10), SDL3, shaderc, libiconv and the MinGW runtime DLLs, all unsigned (MSYS2 builds);
  - `dkcrgen\`, the PyInstaller game-code generator: `dkcrgen.exe` is unsigned, `python312.dll` and `libffi-8.dll` are PSF-signed, the UCRT and VC runtime DLLs are Microsoft-signed, and capstone 5.0.9, unicorn 2.1.4 and lz4 4.4.5 are unsigned;
  - `zig\`, Zig 0.17.0 (`zig.exe` 190 MB, unsigned) plus its headers and import libraries, used to compile the game code;
  - `gamelib-src\` (runtime headers), fonts with their licences, `HOW TO PLAY.txt`, `mods\HOW TO ADD MODS.txt`, `README.md`, `LICENSE`, `icon.png` (an original barrel icon), and a `recomplauncher.json` for another launcher (ignored).

  Defender scanned `unbarreled.exe`, `dkcrgen\dkcrgen.exe` and `zig\zig.exe` one at a time and found no threats.
- **Game code or assets:** none ship. `dkcrgen\_internal\runtime\game_addresses\*.h` hold function addresses and build IDs only. The game code is generated and compiled on the player's PC from their own exefs/romfs, so `archive` stays at its default. Archiving is worth having here, because the predecessor vanished with nothing archived.
- **Network:**
  - The game code has none. The exe imports no ws2_32, winhttp or wininet. The only URLs are this repo's release list and release page, plus SMAA/ImGui comments.
  - The start screen's update check (`runtime/ui/launcher.mm`) runs `%SystemRoot%\System32\curl.exe` once to GET `api.github.com/repos/williamlavant7-dev/Unbarreled/releases` and shows "Update available!" with a link. It downloads and installs nothing.
  - The check is skipped when `LARECOMP_NO_UPDATE_CHECK` or `RECOMPLAUNCHER` is set; the entry sets `LARECOMP_NO_UPDATE_CHECK=1`. The start screen is skipped anyway once the DKCR files are found.
  - No telemetry, no online play.
  - Other processes: it starts the bundled dkcrgen and zig to build the game code (hidden windows) and can start itself again to restart the game.
  - The only registry use is reading the CPU name. No admin, no services.
- **Saves and settings:** on Windows everything goes beside the exe unless `LARECOMP_DATA_ROOT`, `RECOMPLAUNCHER_DATA` or a `data_root.txt` says otherwise. The entry sets none of them. Beside the exe:
  - saves in `save\`, settings in `unbarreled.ini`, the log in `unbarreled.log`;
  - the shader cache in `cache\`, RomFS mods in `mods\<name>\romfs\`;
  - the game files `exefs\` and `romfs\`, other game versions in `versions\`;
  - the built code `dkcrgame.dll` with its `.gamebuild\` folder, and `prepare.done`.

  All of these are in `preserve`.
- **First run:** `unbarreled.exe --prepare --game=<folder>` (`runtime/main.c` `prepare_run`):
  1. checks the folder is DKCR HD by exefs/main's build ID and counts the romfs files;
  2. copies exefs and romfs beside the exe (hard links when on the same drive);
  3. builds the game code with dkcrgen and zig, which takes 30 to 60 minutes and about 1 GB, and resumes if cut off;
  4. writes `prepare.done`, which the entry uses as the setup's `unless`.

  After an update the game rebuilds by itself at start if the generator changed.
- **Dump needed:** Donkey Kong Country Returns HD for Switch, title `01009D901BC56000`, as decrypted, extracted `exefs\` + `romfs\` folders. XCI/NSP and keys are not used. Accepted builds (`versions.h`, exefs/main build ID): 1.1.0 `991ECCF3339153E469F15936FAC59C52` and 1.0.0 `8AC516E8A5D2564B8A2DFC11D3907B9F`; anything else is refused. That answers the earlier `dkcr` audit's open question: its only build ID was 1.1.0. There is one worldwide release, so a US dump fits. With 1.0.0 the update's files (1.1.0) can be added later in Settings > General > Add game update. The entry hands over only the main dump.

**Couldn't verify:**
- that the hand-uploaded binaries match tag v1.0.5, since nothing is built by CI or attested;
- that the bundled zig, SDL3, shaderc and dkcrgen libraries are byte-identical to the copies the `dkcr` audit compared (no earlier hashes here);
- why DKCR-Recomp was taken down, or whether this repo will last;
- gameplay.
