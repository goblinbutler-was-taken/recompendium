# Group 38 audit: Radar Wants of 2026-11-25 to 2026-12-03

Static analysis only: nothing downloaded was run, loaded or installed. Every release asset matched GitHub's SHA-256 digest; the main exes were Defender-scanned one at a time (no threats). Audited 2026-12-04.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Conker's Bad Fur Day (ConkerBFDReloaded) | **Low–medium (provenance)** | add (`conker-reloaded`) | Hand-built, no network code. Classic/Modern modes, widescreen, free camera. Alternative to `conker`; `archive: false` (posters use game screenshots). |
| Star Wars: Rogue Squadron (RogueSquadron64Recomp) | **Low–medium (provenance)** | add (`roguesquadron`) | Heavily AI-assisted, hand-uploaded. Multiplayer only when hosting/joining: UPnP (`ROGUESQ_MP_UPNP=0` turns it off) and a Wi-Fi Direct group with a fixed passphrase. |
| Disney's Aladdin, SNES (aladdinsvhc) | **Low–medium (provenance)** | add (`aladdin`) | Bit-exact decompilation, CC0, hand-built. One-time build from your USA ROM; after an update delete `Aladdin\Aladdin.exe` to rebuild. |
| Mario Kart 8 Deluxe (Racing 8 DX Recomp) | **Low–medium (provenance)** | add (`mk8dx`) | Hand-built, heavily Claude-written, Windows build untested by its author. Uses extracted exefs + romfs with update 4.0.1; `RECOMPLAUNCHER=1` turns off its update check. |
| Halo 3 (summers-aaron/halo-3) | **Low–medium (provenance, privacy)** | add (`halo3`) | Hand-built from a byte-matching decompilation (`archive: false`, takedown risk). Silent self-updater turned off with `HALO3_NO_UPDATE=1`. Signs in to a third-party online service by default: empty `live_server` in `data\halo3.ini` to stay offline. |
| Shadow of the Colossus (ShadowOfTheColossusPC) | **Low** | add (`sotc`) | CI-built with a passing attestation, built on Celosia. Compiles the game from your SCUS-97472 disc on first start. |
| Killzone HD (Project Vekta) | **Low–medium** | add (`killzonehd`) | CI-built, attested, hash-pinned toolchain. A build kit: compiles from a decrypted US Killzone Trilogy folder (BCUS98116). |
| EarthBound Companion | **Low–medium (provenance)** | add (`earthbound-companion`) | CI-packaged, engine hand-built; hash-checked self-updater turned off. Alternative to `earthbound`: MaternalBound Redux, MSU-1, randomizer. `archive: false`. |
| Final Fantasy Tactics Advance (ffta-recomp) | **Low–medium (provenance)** | add (`ffta-gbarecompx`) | Hand-built with SHA256SUMS; no network. Alternative to `ffta`: ahead-of-time recompiled exe, widescreen, shaders. `archive: false`. |
| Gran Turismo 5 (Project Tourline 5) | **Low–medium (provenance)** | add (`gt5`) | Hand-built, 4 weeks old. Needs the decrypted BCUS98114 folder; first setup downloads hash-pinned RPCS3 to install the 1.04 update and decrypt the exe. `archive: false`. |
| Pokémon Alpha Sapphire (BlueOrb) | **Medium** | not added | Unchanged since groups 28/31/37: silent self-update on start, unpinned clones, no licence. |
| PMD: Explorers of Sky (SkyPC) | **Low–medium** | not added (held) | Accepts only the European dump; re-check when USA (C2SE) is supported. |
| Star Wars: Obi-Wan (obiwan-pc-port) | **Low–medium (provenance)** | not added (held) | Installer only, needs admin VS Build Tools. Re-check if a portable zip appears. |
| The Nimbus Recompilation Project | **Medium** | not added | No source, ships game content (save states, PSP executables), contacts its own servers at start, Terms of Use gate, drive-wide file scan; 5 of 16 games need non-US dumps. |
| VIctory-NVIDIA, VIctory_sm86 (GTA VI) | **-** | not added | DMCA'd by Take-Two (VIctory_sm86 is a fork of the same code); kept out of the catalog. |
| TuxBox | **-** | not added | Repository gone. |

---

## conker-reloaded: DahSidiAbdallah/ConkerBFDReloaded v1.4.8 (Conker's Bad Fur Day, N64)

**Verdict: low-medium. Add as `conker-reloaded`, `alternativeTo: "conker"`, `archive: false`.** Conker is already in the catalog as `conker` (sciaschi/CBFD-Recompiled). This is a separate N64Recomp port that builds on CBFD-Recompiled and adds a Classic/Modern switch, a free camera, bar-free widescreen, photo mode and translation ROMs. The code looks clean and has no network code. The risk is provenance: every build is made and uploaded by hand, with no CI.

- **Who:** DahSidiAbdallah, an account from 2020-03 with 9 public repositories and 7 followers. Commits are signed `dahmedvall95` (the README's "Made by"). The repository was created 2026-10-01 and has 208 stars, 12 forks and 49 commits (47 by the author, 1 from another contributor, 1 under the account's name). The code is MIT; the release is GPL-3.0 as a whole because it links N64ModernRuntime. One commit has a Claude co-author trailer; the README has no AI note. Build scripts point at the author's own `C:\ConkerRecompWin` folder.
- **Releases:** v1.4.1 (2026-10-17) to v1.4.8 (2026-12-03), every asset uploaded by hand by `DahSidiAbdallah`. The repository has no workflows at all. Asset names are steady (`ConkerBFDReloaded-v<ver>-Windows.zip`, plus a Linux tar.gz and two optional `.rtz` HD Icons texture packs), so the regex is `^ConkerBFDReloaded-v[\d.]+-Windows\.zip$`. v1.4.7 has about 9,800 Windows downloads, v1.4.8 about 700. v1.4.1 also had source zips.
- **Package:** `ConkerBFDReloaded-v1.4.8-Windows.zip`, 41,242,140 bytes, SHA-256 `a5987118…a948c0`, equal to GitHub's digest. It has one top folder holding:
  - `ConkerBFDReloaded.exe` (35 MB, unsigned, "Conker's Bad Fur Day: Reloaded 1.4.8");
  - `SDL2.dll` 2.26.3 (unsigned), `dxcompiler.dll` 1.7.0.4147 (unsigned, the usual RT64 bundle) and `dxil.dll` (Microsoft-signed);
  - `LICENSE`, `README.txt` and `assets\` (fonts, SVG icons, menu buttons, launcher posters, `controllerdb.txt`).
  
  It needs the VC++ 2015-2022 x64 runtime (imports `MSVCP140`), which is not bundled. Defender found no threats in the exe.
- **Game code or assets:** the exe holds N64Recomp's generated code only, and the game's assets are read from the ROM at run time. But the launcher posters (`assets\poster*\`) use N64 screenshots of the game (README credits the Conker Wiki), and the menu buttons are cut from GameBeast92's CC BY 4.0 texture pack. Original game imagery in the zip means **`archive: false`** (the GoldenEye precedent).
- **Network:** none.
  - The exe imports no `ws2_32`, `winhttp` or `wininet`; the only URLs are font licence links.
  - `ShellExecuteW` and `LoadLibrary*` are the usual RT64/RecompFrontend imports (folder links, graphics backends).
  - No update check and no telemetry in the source. No `env` setting is needed.
- **Saves and settings:** `%LOCALAPPDATA%\ConkerBFDReloaded`:
  - `conker.json` (Classic/Modern and the Conker tab), `general.json`, `graphics.json`, `controls.json`, `sound.json`, `mods.json`;
  - `saves\` (EEPROM `conker.n64.us.1.0.bin`, which takes an emulator `.eep` as is), `mods\`, `Photos\`;
  - the stored ROM `conker.n64.us.1.0.z64`.
  
  Save states (F5/F7) only work when a `savestates_enabled` file exists in that folder. On a crash it writes `crash.log` beside the exe. Its folder is separate from CBFD-Recompiled's (`ConkerRecompiled`), so the two versions don't share saves.
- **Dump needed:** Conker's Bad Fur Day (USA), `.z64`, SHA-1 `4cbadd3c4e0729dec46af64ad018050eada4f47a` (README), XXH3-64 `0x23FBBA2DBCF2FD8E` in `host/src/conker.hpp`. The European ROM is refused. ROM hacks that leave the code alone are accepted (uncensored, French, German, Russian), but only through the in-game ROM option. Byte-swapped `.n64`/`.v64` files are put in order, but a patch applied to them comes out scrambled. The entry copies the dump to the stored path `%LOCALAPPDATA%\ConkerBFDReloaded\conker.n64.us.1.0.z64`, as `conker` does; `--rom <file>` would also work. The owner's `the ROM folder\n64\Conker's Bad Fur Day (USA).z64` hashes to that SHA-1.

**Couldn't verify:**
- that the hand-built exe matches tag `v1.4.8` (`2852f66a`): there is no CI;
- that the poster screenshots are the only original game imagery (the other menu pictures look like new art);
- gameplay and the Windows build on this PC.

---

## roguesquadron: MikeSemicolonD/RogueSquadron64Recomp v1.0.1 (Star Wars: Rogue Squadron, N64)

**Verdict: low-medium. Add as `roguesquadron`.** It isn't in the catalog yet (`rogueleader` is the GameCube sequel). The game itself has no network code. The risk comes from three things: the README says it is heavily AI-written, the builds are uploaded by hand, and the bundled co-op mod has some invasive network features. Those features only run when you host or join from the MULTIPLAYER page.

- **Who:** MikeSemicolonD (Michael Frye), an account from 2015-07 with 29 public repositories and 15 followers. The repository was created 2026-04-17 and has 62 stars, 14 forks and 978 commits (975 by the author, 3 from two contributors). Licence GPL-3.0. The README says: "**Heavily AI-assisted.** Most of the debugging, architectural decisions, and code here were produced with Claude." The repository carries `CLAUDE.md`, `AGENTS.md`, `QWEN.md` and `.claude\` skills.
- **Releases:**
  - v1.0.0 (2026-11-28) and v1.0.1 (2026-11-29), plus a `Tools-V1.0.0` prerelease (mod tool, relay server).
  - Every asset was uploaded by hand by `MikeSemicolonD`.
  - `release.yml` builds on the author's self-hosted runners, which hold the ROM-derived inputs. Its only run (v1.0.0) was cancelled, and there was none for v1.0.1.
  - Each release has a `SHA256SUMS.txt`.
  - The Windows x64 zip of v1.0.1 has about 370 downloads.
  - A `windows-x86` zip sits beside it, so the regex pins x64: `^RogueSquadron64Recomp-windows-x64-v[\d.]+\.zip$`.
- **Package:** `RogueSquadron64Recomp-windows-x64-v1.0.1.zip`, 24,549,520 bytes, SHA-256 `7861bf46…0444e973`, equal to GitHub's digest and to `SHA256SUMS.txt`. It has no top folder. It holds:
  - `RogueSquadron64Recomp.exe` (27.6 MB, unsigned);
  - `SDL2.dll` 2.30.3 (unsigned), and `dxcompiler.dll`/`dxil.dll` 1.9.2609.5 (Microsoft-signed);
  - `d3d11_shader_cache\` (1,496 `.dxbc` files), `licenses\` and `video-presets\`;
  - `mods\`: five `.nrm` cheats/tweaks, and folders for controls-menu (with `.blend` sources and `.mjs`/`.py` build helpers that nothing runs), discord-status, display-settings, gyro-toggle, lang-ja, quit-prompt and **multiplayer-native** (`multiplayer_native.dll`, 720 KB, unsigned);
  - `README.txt`, `NOTICES.txt`, and `recomplauncher.json` (a manifest for a different launcher; ignored).
  
  Defender scanned the exe and `multiplayer_native.dll` one at a time and found no threats.
- **Game code or assets:** the exe holds N64Recomp's generated code only, and the game's assets come from the ROM at run time. The `.bps` files in controls-menu are patches, not game data. So `archive` stays at its default (the Dinosaur Planet precedent).
- **Network, the game exe:** no socket or HTTP imports, no URLs, no update check, no telemetry. Two other things to know:
  - **Discord Rich Presence** goes over Discord's local named pipe (`\\.\pipe\discord-ipc-N`), only while the discord-status mod is on. With Discord closed it retries every 15 s.
  - **Registry:** it writes `HKCU\Software\Classes\rs64recomp`, a URL handler, only if an `explorer-link.txt` sits beside the exe. The zip has none.
- **Network, the multiplayer mod** (on by default; the README says it must stay enabled). It uses ENet6, miniupnpc, the WLAN API and WinRT Wi-Fi Direct. Everything below happens only from the MULTIPLAYER page:
  - **Hosting:** it listens on UDP 27064, with LAN discovery on 27065.
  - **UPnP:** hosting asks the router for a port mapping with a 1-hour lease. `ROGUESQ_MP_UPNP=0` turns that off.
  - **Wi-Fi Direct when hosting:** hosting without a relay also starts a Wi-Fi Direct group, `DIRECT-RS-RogueSquadron64`, with the fixed passphrase `rs64coop`. The source calls this "a shortcut". Anyone nearby who knows the passphrase can join that link to the PC while it hosts.
  - **Wi-Fi Direct when joining:** when a LAN search finds no host and that group is in range, it adds a per-user WLAN profile ("RS64 co-op"). It then switches the PC's Wi-Fi to that group, and switches back and deletes the profile afterwards.
  - **Relay server:** there is no default. The player types one in, or `ROGUESQ_MP_RELAY` sets it.
  - **Steam Relay:** this mod is not in the Windows zip. It is off by default and loads a `steam_api64.dll` that the player supplies.
  
  Nothing to set in `env` for normal single-player.
- **Saves and settings:** everything goes in the working directory, which is the game folder (`register_config_path(current_path())`, "portable mode"):
  - `saves\`, `logs\` and `roguesq_video.json`;
  - `roguesq_input.json`, `roguesq_net.json`, `roguesq_menu.json` and other `roguesq_*.json` files;
  - the stored ROM `rs64.n64.us.1.0.z64`.
  
  None of these are in the zip, so an update can't overwrite them. They are still listed in `preserve`. `mods\` is not preserved, so the bundled mods can update, and an update never deletes the player's own mods.
- **Dump needed:** Star Wars: Rogue Squadron (USA) v1.0, ID `NRSE`, 16 MB, xxHash3-64 `0x6B66A44153594DEA`. Other regions and revisions are refused. The project gives no SHA-1, so `sha1` is empty: `ids` + `names` find the dump and the game checks it.
  - **Hand-over:** `ROGUESQ_ROM=<path>` (documented as "RecompLauncher passes the player's copy this way") imports the ROM when none is stored yet. The game converts `.n64`/`.v64` itself. Without it, the game finds `rogue_squadron.z64` (and a few other names) in its folder, or asks with a file picker.
  - **Not on this PC:** no Rogue Squadron dump was found in `the ROM folder` by name.

**Couldn't verify:**
- that the hand-built binaries match tag `v1.0.1` (`05ae5077`): the CI release run was cancelled;
- the dump's SHA-1;
- whether a NRSE v1.1 dump exists that the ID match would also pick up (the game would refuse it);
- that the multiplayer DLL does nothing on the network until MULTIPLAYER is opened (that is how the source reads; not checked at run time);
- whether discord-status is enabled by default (the runtime's default isn't in the shallow clone);
- gameplay.

---

## aladdin: jeff-strutb/aladdinsvhc v1.04 (Disney's Aladdin, SNES)

**Verdict: low-medium. Add as `aladdin`.** It isn't in the catalog yet. The code is small and clean, with no network code. The risk comes from the project's provenance:

- one developer, with a five-week-old repository;
- every build is made on the author's Mac (Windows is cross-compiled with mingw-w64) and uploaded by hand, with no CI.

- **Who:** jeff-strutb (Jeffrey Wilbur, Strut B, LLC), an account from 2022-06 with 13 public repositories and 10 followers. The README also pitches the author's decompilation services to rights holders. The repository was created 2026-10-29 and has 61 stars, 0 forks and 1,274 commits, all by the author. Licence CC0-1.0. The engine, `jeff-strutb/nativeshvc` (AGPL-3.0, public, created 2026-10-26), is a separate repository. No AI attribution appears in the last 100 commits, but that commit rate suggests heavy tooling.
- **What it is:** a bit-exact decompilation of Aladdin (USA). The README says every routine is certified byte- and behaviour-exact. On top of it, `native/aladdin` is the game rewritten as typed C on nativeshvc, a native SNES-like engine. It is not an emulator. Extras: widescreen at any aspect ratio, smooth motion at any refresh rate, runahead, 24 save slots, level select and a pause menu with remapping. The game is complete and was played to The End.
- **Releases:** v0.95 (2026-11-23) to v1.04 (2026-12-01), every asset uploaded by hand by `jeff-strutb`. The repository has no workflows; `builder/release.sh` publishes from the author's machine. Asset names are steady (`AladdinBuilder-<ver>-Windows.zip`, plus macOS and two Linux), so the regex is `^AladdinBuilder-[\d.]+-Windows\.zip$`. The v1.04 Windows zip has about 100 downloads.
- **Package:** `AladdinBuilder-1.04-Windows.zip`, 1,268,738 bytes, SHA-256 `c73302b7…0fc786`, equal to GitHub's digest. It has one top folder, `Aladdin Builder\`:
  - `AladdinBuilder.exe` (412 KB, unsigned);
  - `game\aladdin.exe` (1.8 MB, unsigned): the game's code, with no data.
  
  Defender scanned both, one at a time, and found no threats.
  - **Builder imports:** `CreateProcessW` (it runs the game once, without a window, while building) and `ShellExecuteW` (the Show folder / Play buttons).
  - **Game imports:** D3D12, DXGI, XInput 9.1.0 and WinMM.
  - **Neither one** imports `ws2_32`, `winhttp` or `wininet`, and neither holds a URL besides manifest schemas.
- **Game code or assets:** `aladdin.exe` is decompiled game logic written as C. `builder/check_payload.py` proves that it holds none of the cartridge's data. That puts it in the decompilation class (like Ship of Harkinian), so `archive` stays at its default. The cartridge data only appears in the built `Aladdin\cart.dat`. That file is made on the player's PC and is never part of a release.
- **First run (ONE-TIME SETUP):** this is the builder pattern, like `bravely-emerald`.
  - **The command:** `AladdinBuilder.exe --rom %ROM% --dest %GameDir% --build` is a scripted run (`builder/src/win/main.c`). It shows its window, checks the ROM's MD5 (it strips a 512-byte copier header itself), and stages `.Aladdin.building`.
  - **What it writes:** `cart.dat` (the ranges the game reads, with the ROM's code left out) and `level_pictures.dat`. To make the pictures it runs the staged game once, headless, with `CREATE_NO_WINDOW` and a 300 s limit. It points `PORT_SAVEDIR` at a scratch folder, so no saves are touched.
  - **The result:** it renames the stage into `%GameDir%\Aladdin\` (`Aladdin.exe`, `cart.dat`, `level_pictures.dat`, the `.aladdin-builder` marker). It writes `builder-result.txt` beside itself and exits with 0 or 1.
  - **Safety:** it refuses to replace an `Aladdin` folder that has no marker.
  
  The entry runs that until `Aladdin\Aladdin.exe` exists, then launches `Aladdin\Aladdin.exe`.
- **Updates:** an update overlays only the builder and `game\`. The built `Aladdin\` keeps running the old code until it is rebuilt. Hence the `afterUpdate` text: delete `Aladdin\Aladdin.exe` and start the game. The builder then sees its own marker and updates the folder in place. It clears everything except `save` and the marker (`rb_clear_except`), so saves survive.
- **Network:** none. No `env` setting is needed.
- **Saves and settings:** everything is in `Aladdin\save\` inside the built folder: options, remapping, 24 save slots with pictures, and level-select progress. The game opts in to the engine's `save_in_game_folder`. If that folder can't be written, the engine falls back to `%APPDATA%`. The game has no logs.
- **Dump needed:** Aladdin (USA), the No-Intro SNES dump, 1,310,720 bytes:
  - MD5 `8e00910312b30663768d907114d301c2` (the builder's check);
  - SHA-1 `bd5fea18ce7456cc0231a39473927d8ea9c6589b` (headerless, from `native/aladdin/tools/extract_assets.py`).
  
  A `.smc` with a 512-byte copier header is accepted. The European and Japanese cartridges are refused. No Aladdin dump was found in `the ROM folder` by name.

**Couldn't verify:**
- that the hand-built binaries match tag `v1.04` (`92b465c0`): there is no CI, and nativeshvc's commit isn't recorded in the zip;
- that the Windows build (cross-compiled on a Mac) runs on this PC's GPU;
- that Recompendium passes `%GameDir%` and the ROM path with spaces intact to the builder (the same mechanism as `bravely-emerald` and `aos`);
- gameplay.

---

## mk8dx: galarianpikachu2021-hue/Racing-8-DX-Recomp v0.2.5 (Mario Kart 8 Deluxe, Switch)

**Verdict: low-medium (provenance). Add as `mk8dx`.** Not in the catalog yet (no other Mario Kart 8 Deluxe entry). Real GPL source, every bundled third-party file checks out, and nothing game-derived ships. Not low: one young account, heavy Claude Code authorship, and the Windows zip is hand-built from a branch commit made after the tag.

- **Who:** galarianpikachu2021-hue ("Carlton-Mods"), an account from 2025-08 with this one public repository and 5 followers. The repository was created 2026-10-23. It has 138 stars, 7 forks, GPL-3.0 and 377 commits: 364 by the owner, 11 by DoubleLama (PRs #53 pipeline preparation and #54 profile-guided build) and 2 by SnowdenDev. Commits carry `Co-Authored-By: Claude` trailers. `COOPERATE.md` and `docs/HANDOFF-WINDOWS.md` are written to Claude Code sessions on the maintainer's Linux and Windows PCs. The engine is the suyu fork `dougchansan/suyu-v0.0.4`, pinned at `5949cab3`, plus three patches in `patches/suyu/` (about 7 MB).
- **Releases:**
  - v0.2.3 (11-11), v0.2.4 (11-12; 7,919 Windows downloads), prereleases BETA-0.2.5 to -6, and **v0.2.5** (2026-12-02).
  - Every asset was uploaded by hand by the owner, each with a `.sha256` file. The three Windows workflows "run only by hand"; their last runs were 2026-11-06 and were cancelled.
  - The v0.2.5 Windows zip was added 2026-12-03 03:31 UTC, about 6.5 hours after the release. It comes from branch `windows-port`, commit `d3337f5` (03:30:57 UTC), not from the tag commit `d520903`. That commit adds RecompLauncher support: a headless setup mode that keeps the player's files, and no update check when `RECOMPLAUNCHER=1`. All 12 shipped text and data files equal `d3337f5`; `recomplauncher.json` exists only there. The tag's own release notes still say "no Windows zip"; the GitHub release text was updated.
  - The asset name `KartRecomp-windows-x64.zip` is the same in v0.2.3 to v0.2.5.
- **Package:** `KartRecomp-windows-x64.zip`, 213,873,799 bytes, SHA-256 `52290ca4…947230a`. That equals GitHub's digest and the `.sha256` file. It has 3,430 files in one top folder, `KartRecomp\`:
  - `kartrecomp.exe`: the Qt launcher.
  - `kartrecomp-setup.exe`: the headless setup. `kartrecomp-build.exe` is a build helper.
  - `engine\mk8d-engine.exe`: the suyu-derived runtime, 26 MB.
  - `tools\kartrecomp-export.exe`: the AArch64-to-C exporter.
  - `engine\plugins\`: FSR 3/4 plugins. AMD's FidelityFX DLLs are AMD-signed and come with their licence.
  - Qt 6.7 DLLs (signed by The Qt Company) and `d3dcompiler_47`/`dxcompiler`/`dxil` (signed by Microsoft).
  - `vc_redist.x64.exe` 14.44, Microsoft-signed. Nothing runs it, and the MSVC runtime DLLs aren't bundled. This PC already has 14.51.
  - `toolchain\`: llvm-mingw 20261104. All 3,379 compared files equal, by CRC32 and size, the copies in `relink-s2` and `pokexy`. Groups 25 and 31 matched those copies to mstorsjo's official zip (`552191b5…`). The one other binary, `libclang_rt.builtins.a`, is the official `lib\windows\libclang_rt.builtins-x86_64.a`, renamed by `make-toolchain.ps1`.
  - `data\mk8d-3.0.4|4.0.1\`: hot-block lists, CTGP block starts, menu-file hashes and the Vulkan pipeline list. These are addresses and hashes only.
  - `Collect-Logs.cmd`, `Diagnose-System.ps1`, `README-WINDOWS.txt`, `LEGAL.md`, `LICENSE` and `recomplauncher.json`.

  The project's own exes and plugins are unsigned. Defender scanned `kartrecomp.exe`, `kartrecomp-setup.exe`, `kartrecomp-build.exe`, `mk8d-engine.exe` and `kartrecomp-export.exe` one at a time and found no threats.
- **Game code:** none is shipped. The game is translated and compiled on your PC into `userdata\data\kartrecomp\module`, so `archive` stays at its default.
- **Network:**
  - **Launcher update check:** at most once a day at start it GETs `api.github.com/repos/<repo>/releases/latest` (or the release list on the beta channel) and asks. On Windows, Update only opens the release page; self-replacing, with a SHA-256 check, is AppImage-only. `RECOMPLAUNCHER=1` turns the check off and greys out the button, so the entry sets it.
  - **Online play is Off by default.**
    - Rooms: Wireless Play over a suyu/yuzu-style relay room, hosted or joined; UDP port 24872 by default.
    - Nextendo Network (4.0.1 builds only, needs an account): OAuth PKCE sign-in in the browser with a callback server on 127.0.0.1. While you play it sends presence and session heartbeats every 60 s. The engine redirects the game's Nintendo hostnames to Nextendo's servers with TLS checked, and pins one key. Nintendo's own servers are never contacted.
  - **Setup and build:** no network (`kartrecomp-setup.exe` imports only Qt6Core and the CRT). DLSS isn't shipped; on Windows you build that plugin yourself.
  - **Engine:** imports Winsock (for rooms and Nextendo) and asks for `SeLockMemoryPrivilege` (mimalloc large pages; harmless without the right). It also imports `RegCreateKeyExW`/`RegSetValueExW`. The project's patches have no registry writes, and I couldn't trace the call site in the bundled libraries.
  - **On request only:** the Storage tab's "bring in from Eden/yuzu/suyu/citron/sudachi" reads those emulators' `%APPDATA%` folders and copies from them. `Collect-Logs.cmd` runs the shipped `Diagnose-System.ps1` with `-ExecutionPolicy Bypass` (system facts, registry reads) and zips logs and settings, never keys or game files.
  - No telemetry.
- **Saves and settings:** on Windows everything goes in `userdata\` beside `kartrecomp.exe`:
  - `data\kartrecomp\{saves, log, mods, module, content, keys, system}`;
  - `config\kartrecomp\{kartrecomp_overlay.ini, launch.env, sdl2-config.ini, the launcher's ini}`;
  - `cache\kartrecomp`: about 5 GB of build files, which "Delete the build files" removes.

  The entry preserves `userdata`. Don't use the Storage tab's "keep the game on another drive".
- **Caution, the launcher's own Setup page:** in its NSP mode it **moves** your base, update and DLC NSPs out of their folder into `userdata\data\kartrecomp\content` (it asks first; Cancel is the default). Under `--recomplauncher` the setup tool hard-links or copies them instead. The entry avoids this by using the decrypted-folder mode, which reads the files where they are.

### Dump needed, and how Recompendium hands it over

- **Game:** Mario Kart 8 Deluxe, title `0100152000022000`, one worldwide title, so a US cart fits. Update **4.0.1** (title `0100152000022800`, version 1507328) or **3.0.4** (version 1310720). 4.0.1 is the better one: it gets the shader preparation, the profile-guided build and Nextendo. The 32-bit 3.0.3 and older are refused (files named "v4.0.0" are often 3.0.3).
- **Form 1:** base NSP + update NSP + `prod.keys` + firmware (a folder of `.nca` files or a .zip), with optional DLC NSPs. The firmware is only used for fonts and Mii data.
- **Form 2:** decrypted, extracted `exefs\` + `romfs\` with the update applied. `exefs\main`'s build ID must be `158c0c7399aabd7b` (4.0.1) or `2452c49bc26ec159` (3.0.4). Keys and firmware are optional (both or neither). Without them there's no DLC and Miis have no faces.
- **Entry:** Recompendium can't hand over `prod.keys` or a firmware folder, and a `provide.setup` only sees its own spec's `%ROM%`, so it can't pass two NSP paths. The entry therefore takes form 2 as a `switch-dump` folder named "mario kart 8 deluxe". Play runs `kartrecomp-setup.exe --exefs %ROM%\exefs --romfs %ROM%\romfs` in a console until `userdata\data\kartrecomp\module\module.json` exists (5-15 minutes, about 2-3 GB free RAM). The setup stores those paths in `content\decrypted.txt`, and the game reads the RomFS from the ROM folder each launch, so the folder must stay there. Later Plays open the launcher with `RECOMPLAUNCHER=1`.
- **After an engine change:** the game refuses the old build. Delete `module\module.json` and press Play, or press Build on the launcher's Setup tab.
- **This PC:** no Mario Kart 8 Deluxe dump was found in the ROM folders by name.

**Couldn't verify:**
- that the hand-built binaries are exactly `d3337f5` (no CI build to compare);
- where the engine writes to the registry;
- the Windows build itself: the release says only the Linux AppImage was "tested here", and the Windows zip was built and checked on the maintainer's own PC;
- the decrypted-folder setup run from Recompendium (untested);
- Rooms, Nextendo and gameplay.

---

## halo3: summers-aaron/halo-3 v0.9.1 (Halo 3, Xbox 360)

**Verdict: low-medium (provenance). Add as `halo3`, with `archive: false`.** There is no Halo 3 entry in the catalog yet (the only Halo is `haloce-opence`, Halo: Combat Evolved). No malware signs and the code that talks to the network is readable. The risk is provenance: every build is made and uploaded by hand, the `v0.9.1` tag does not point at the source the build came from, and by default the game signs in to a third-party online service.

- **Who:** summers-aaron (Aaron Summers), an account from 2021 with 9 public repositories and 11 followers. The repository was created 2026-11-21 (first public commit 2026-11-27) and has 191 stars, 22 forks and only 6 commits, all large "Sync ..." drops from a private working copy. One contributor. No AI co-author trailers or AI disclosure; the online service is called "SlopBox Live". 40 of 47 issues are open (crashes, System Link, Live sign-in).
- **Licence:** "MIT License (Amended)": MIT plus a joke clause that refuses permission to anyone who enjoys 343 Industries / Halo Studios products. GitHub shows NOASSERTION. It is not a real open-source licence.
- **Releases:** 8 releases in 6 days (v0.8.10 on 2026-11-27 to v0.9.1 on 2026-12-02). Every asset is uploaded by hand by `summers-aaron`; the repository has no workflows and has never run GitHub Actions. Each asset has a `.sha256` file beside it. The `Halo3-Windows-Portable.zip` name is the same in every release, so the regex `^Halo3-Windows-Portable\.zip$` keeps working. `Halo3-Setup.exe` (NSIS installer), an AppImage and a Flatpak are skipped.
- **Tag versus build:** tags `v0.9.0` and `v0.9.1` both point at commit `3363fe11` (2026-11-30). The v0.9.1 zip was built 2026-12-02 and its launcher has `--play`, `--prepare`, `RECOMPLAUNCHER` and `RECOMPLAUNCHER_DATA`, which are not in that commit. They are in the later commit `f6e72d12` ("Sync v0.9.1", pushed 2026-12-04, 124 files changed), and the shipped `bin\update.ps1` is byte-identical to that commit's `update-windows.ps1`. So the source for this build is public, but two days after the release and not under its tag. `BUILD_MANIFEST.txt` lists a pinned Debian 11 + LLVM 22.1.8 + MinGW-w64 build image; I did not rebuild.
- **Package:** `Halo3-Windows-Portable.zip`, 7,716,714 bytes, SHA-256 `1ef8f185...dda32674`, equal to GitHub's digest and to the release's `.sha256` file. No top folder:
  - `Halo3.exe` (227 KB, the launcher: imports only comdlg32, gdi32, kernel32, msvcrt, ole32, shell32, user32);
  - `bin\halo3.exe` (15 MB, the game; imports only kernel32 and msvcrt and loads the rest at run time: vulkan-1, ws2_32, winmm, xinput, crypt32, secur32, avrt);
  - `bin\xiso.exe`, `bin\xex2pe.exe`, `bin\shaderpack.exe`, `bin\extract-odst-dlc.exe` (setup tools, Odin; no network imports);
  - `bin\update.ps1`, `bin\pipeline_keys.bin` (an "H3PK" pipeline-cache key list), two fonts, `portable.txt`, `VERSION`, `SHADER_ABI`, `BUILD_MANIFEST.txt`, and `recomplauncher.json` (a manifest for a different launcher; ignored).
  
  Nothing is signed. Defender scanned all six exes one at a time: no threats.
- **Game code:** `bin\halo3.exe` is the README's "100% byte-matching decompilation" of the retail `default.xex` (the `tu\` folder: 1,098 files, 32 MB of decompiled C++), compiled for x86-64 with a clean-room Xbox 360 runtime. So the build contains Bungie/Microsoft game code in decompiled form, like `parasiteeve`: **`archive: false`**. No maps, shaders or other assets are shipped. Expect a high takedown risk.
- **First run:** the launcher asks for the ISO or an extracted disc folder. It extracts the ISO with `bin\xiso.exe` into `data\disc` (about 7.8 GB more disk), unpacks `default.xex` to `data\default.pe` with `xex2pe.exe`, and compiles the Vulkan shader pack into `data\shaders`. After that the ISO is not needed. The entry passes `--iso %ROM%` until `data\default.pe` exists; without it the launcher's file picker asks. Needs a Vulkan 1.3 GPU.
- **Network:**
  - **Updater, on by default, does not ask.** Before every start `Halo3.exe` runs `bin\update.ps1` with Windows PowerShell (`-ExecutionPolicy Bypass`, hidden). It asks `api.github.com/repos/summers-aaron/halo-3/releases/latest` (3 s timeout), downloads the newer zip, checks it only against the `.sha256` file from the same release, swaps the files and restarts. `HALO3_NO_UPDATE=1` (or `--no-update`, or `RECOMPLAUNCHER=1`) turns it off; the entry sets `HALO3_NO_UPDATE=1`.
  - **SlopBox Live, on by default.** `halo3.ini` `[network] live_server` defaults to `https://slopboxlive.com` (an online service the author points to; operator not verified). With that default the first local profile is set to sign in automatically, which registers its gamertag there (HTTP/JSON, TLS with host-name check), sends heartbeats, polls invites and uses a UDP relay (port 3075) and NAT hole-punching for online games. An empty `live_server =` in `data\halo3.ini` turns Live off. No other host is contacted.
  - **System Link** (LAN) is on by default: UDP broadcasts on port 3074. Voice chat is off until a microphone is chosen.
  - No telemetry, no Discord, no registry writes, no admin prompt, no services. The launcher starts only its own `bin\` tools, PowerShell for the updater, and Explorer for "open folder".
- **Saves and settings:** `portable.txt` in the zip keeps everything in `data\` beside `Halo3.exe` (without it: `%LOCALAPPDATA%\halo3` plus `%APPDATA%\Halo3\halo3.ini`). `data\` holds `halo3.ini`, `launcher.ini`, `profiles\`, `content\` (saved games), `cache0\`/`cache1\` (preferences, campaign saves), `dlc\`, `shaders\`, `disc\`, `live_account.json` and `halo3.log`. `HALO3_DATA` overrides the folder. Preserve `data`.
- **Dump needed:** Halo 3 for Xbox 360, title ID `4D5307E6`, the retail disc "Halo 3 (USA, Europe)" (one region-free disc: 7,835,492,352 bytes, CRC32 `3e97d574`; `default.xex` SHA-256 `98743335129649210f5ef8b1c11b20e9d68beb441e563b7f7369842a5a140899`). A raw XISO, XGD2/Redump or XGD3 `.iso`, or an extracted folder with `default.xex` and `maps\`. No title update. Optional: the Halo 3: ODST disc 2 (Multiplayer/Mythic) ISO for the 13 add-on maps, also title `4D5307E6`; pick it in the launcher. **Name-match caveat:** Recompendium can't read an Xbox 360 ISO's title ID, so the entry matches by name, and a file named "Halo 3 - ODST ..." also contains every word of "halo 3". Keep the ODST disc out of the ROM folder or name the main disc clearly.

**Couldn't verify:**
- that the hand-built binaries match commit `f6e72d12` (no CI, nothing attested);
- who runs slopboxlive.com, what it stores, and exactly when the first sign-in request goes out;
- whether an empty `HALO3_LIVE_SERVER` set by the launcher would also turn Live off (msvcrt `getenv` on an empty variable), so the notes point to `halo3.ini` instead;
- gameplay or whether it runs on this PC.

---

## sotc: GenissonEmilio/ShadowOfTheColossusPC v1.2.23 (Shadow of the Colossus, PS2)

**Verdict: low. Add as `sotc`.** Not in the catalog yet (no other Shadow of the Colossus entry). The release is built by GitHub Actions from the tagged commit and carries a verifiable build attestation. It ships no game code: the game is recompiled on your PC from your own disc with a bundled compiler. The only network contact is an update check that can be switched off.

- **Who:** GenissonEmilio (Genisson Emilio), an account from 2022 with 63 public repositories and 48 followers. Repository created 2026-10-21: 84 stars, 2 forks, about 530 commits from 4 contributors (GenissonEmilio 238, HenryKun55 221 (the author of Celosia, the SotC recompilation this builds on), x5med 71, felipmz 2). GPL-3.0. Built on Celosia and ran-j's PS2Recomp. AI-assisted: many pull requests come from `codex/...` branches. Docs and UI default to Brazilian Portuguese; the launcher has English and other languages. It is also listed on another public launcher (`recomplauncher.json` in the zip, ignored).
- **Releases:** 61 releases since 2026-10-21 (Linux-only at first, then Windows, Linux and Android). The Windows zip, Linux tar.gz/AppImage, their `.sha256` files and `update-manifest.json` are uploaded by `github-actions[bot]`; the Android APK is attached by hand. The v1.2.23 tag is commit `65314ce9`, and the Windows workflow ran on that tag. **`gh attestation verify` passes**: the zip was signed by `stage-release.yml` on `main` at `65314ce9` (run 46730615091). The asset name is the same in every version, so `^ShadowOfTheColossusPC-[\d.]+-windows-x86_64\.zip$` matches future releases; prereleases (like v1.2.21) are skipped.
- **Package:** `ShadowOfTheColossusPC-1.2.23-windows-x86_64.zip`, 276,330,967 bytes, SHA-256 `8763e6a7...354d8d947b`, equal to GitHub's digest and the `.sha256` file. One top folder (unwrapped), 949 MB unpacked:
  - `ShadowOfTheColossusPC.exe` (2.4 MB, a small MinGW stub that starts the bundled Python with `desktop\windows_bootstrap.py`; imports only kernel32, shell32, user32 and the UCRT);
  - `desktop\` (the GTK launcher as plain Python source, assets, a `pt-BR.xdelta` translation patch checked by SHA-256 before use);
  - `compiler\toolchain\` (an MSYS2 UCRT64 tree: clang 23.1.6, binutils, Python, GTK 3, ffmpeg libraries; versions and package pages in `compiler\packages.txt`);
  - `compiler\bin\` (`ps2_recomp.exe`, `sotc-input-tool.exe`, `sotc-video-tool.exe`), `compiler\lib\` (the PS2Recomp runtime, IOP, raylib and `libsotc-windows-base.a` as static libraries), `compiler\source\` (the port's own source at this commit) and `compiler\upstream\` (pinned source tarballs of ELFIO, fmt, libdwarf, rabbitizer, raylib, toml11);
  - `LEIA-ME.txt`, `LICENSE`, `release.json`.
  
  Nothing is signed. The shipped `desktop\*.py` files are byte-identical to `tools\desktop\` and `tools\windows\` at the tag. Defender scanned `ShadowOfTheColossusPC.exe`, the three `compiler\bin` tools, `python.exe` and `clang++.exe` one at a time: no threats. The MSYS2 binaries were not compared one by one with MSYS2's packages.
- **Game code:** none shipped. `compiler\source\game\overrides\` has about 25 hand-written `decomp_*.cpp` files (small reimplementations of individual game functions: collision, cloth, particles, math) plus the port's native renderer code. The game's own MIPS code is translated and compiled on your PC. Same class as `black` and `nfsu2`, so `archive` stays at its default.
- **First run (one-time, long):** the entry passes `--rom <ISO>`, so the launcher starts preparing at once:
  1. it checks the disc (SYSTEM.CNF boot file plus SHA-256 of `SCUS_974.72`, `KERNEL.XFF`, `MANAGER.XFF`, `GAMECORE.XFF`) and copies the files into `%LOCALAPPDATA%\ShadowOfTheColossusPC\discs\<id>` (about 2.7 GB);
  2. it recompiles the game with the bundled clang into `builds\<build_id>`. LEIA-ME asks for 15 GB free and 8 GB of RAM; it can take a long time.
  
  After that `launcher.json` exists, the ISO is no longer passed, and PLAY starts the compiled game. A new release changes `build_id`, so the first start after an update compiles again.
- **Network:**
  - The launcher checks for updates at start and every 30 minutes: GET `github.com/GenissonEmilio/ShadowOfTheColossusPC/releases/latest/download/update-manifest.json` (then `api.github.com/.../releases` as a fallback), HTTPS only, host-checked. An update downloads and installs **only when you click Update**, and is checked against GitHub's SHA-256 digest; `apply-update.ps1` (PowerShell, `-ExecutionPolicy Bypass`) swaps the folders. The hidden `--no-update-check` argument turns the check off; the entry passes it.
  - No telemetry, no Discord, no online play. The game runtime links `ws2_32` but no socket or HTTP code was found in the runtime source. "About" can create a Start menu shortcut, only when you click it.
- **Saves and settings:** `%LOCALAPPDATA%\ShadowOfTheColossusPC` (or `SOTC_DATA_DIR` / `--data-dir`; a `portable.ini` beside the exe switches to `data\` there):
  - `player\memcards\Mcd001.ps2` (saves; "My saves" imports a memory card file), `player\celosia_settings.cfg` (F1 menu settings), `player\savestates\`;
  - `launcher.json`, `launcher-preferences.json`, `texture-mods.json`, `textures\exported\`;
  - `last-launcher.log`, `last-prepare.log`, `last-game.log`;
  - `discs\` and `builds\` (the imported disc and compiled game).
- **Dump needed:** Shadow of the Colossus, PS2 **USA SCUS-97472**, as an .iso (the launcher also takes a .zip, .rar or .7z holding the ISO). Boot file `SCUS_974.72` is 242,940 bytes, SHA-256 `d16ad76ba8cdf87695d94b1316d51c1f248959ec0749814c31bb7a2d55d9a2e1`; `NICO.DAT` is 2,667,340,678 bytes. The PAL disc SCES-53326 also works; other editions are refused. Needs Windows 10 1903+, an SSE4.1 CPU and an OpenGL 3.3 GPU.

**Couldn't verify:**
- the MSYS2 toolchain files against MSYS2's own packages;
- that the stub forwards `--no-update-check` and `--rom` (the other launcher's manifest relies on it forwarding `--play`/`--prepare`, and the source parses both);
- gameplay, compile time or disk use on this PC. Open issues include access-violation crashes after a few seconds on some Windows PCs (#32, #33).

---

## killzonehd: gustavomorinaga/project-vekta v0.8.1 (Killzone HD, PS3)

**Verdict: low-medium. Add as `killzonehd`.** No other Killzone is in the catalog. The brief said "no GitHub release found", but there are 13 releases. They are all marked prerelease, which is why `releases/latest` finds none. Each has a CI-built Windows zip. The zip is a build kit, not a game. It holds the port's source, the patched ps3recomp, and a hash-pinned toolchain (llvm-mingw, CMake, Ninja, Python, SDL2, FFmpeg). The game is lifted and compiled on your PC from your own copy. The catalog already has many such compile-on-first-run entries (`relink-s2`, `cadence`, `aoc`, `pw2`, `soulsilver`, `jak1`), so this fits. Not low, because the project is one month old, written by one person with AI agents, and pre-release only.

- **Who:** gustavomorinaga (Gustavo Morinaga), an account from 2019-02 with 45 public repositories and 282 followers. The repository was created 2026-10-30 and has 141 stars, 1 fork and 129 commits: 126 by the author, 2 by dependabot and 1 by undecuple (author of Project Pyrrhus and Project Helghast, the Killzone 2 and 3 ports this one is modelled on). MIT licence. The README says: "developed by one person with AI coding agents, with the maintainer reviewing" (`docs/AI.md`). It has CodeQL, CI and a release-check workflow.
- **Releases:** v0.1.0 (2026-10-31) to v0.8.1 (2026-12-03), every one a **prerelease**. All assets were uploaded by `github-actions[bot]` from `release.yml`. The v0.8.1 run succeeded on commit `4cbb1aad`, which is the v0.8.1 tag. **`gh attestation verify` passes** for the Windows zip: it carries a Sigstore build-provenance attestation from `release.yml@refs/tags/v0.8.1` at that commit.
  - Each release has `-setup.exe` (an Inno Setup installer of the same folder), `-windows.zip`, `-linux.tar.xz`, `-source.tar.gz` and `SHA256SUMS`.
  - A separate `deps-ffmpeg-n9.0.2-57-gd838f9f9ae` release holds the FFmpeg mirror. It is not a prerelease, so the entry needs `releaseTag` as well as `prerelease: true`.
- **Asset:** `project-vekta-0.8.1-windows.zip`, 213,197,329 bytes, SHA-256 `c41a06c0...10904d9b`, equal to GitHub's digest and `SHA256SUMS`. Names have been `project-vekta-<x.y.z>-windows.zip` since v0.5.x, so the regex is `^project-vekta-[\d.]+-windows\.zip$` (it excludes the setup .exe). About 350 downloads.
- **Package:** 12,001 files, 697 MB unpacked, under one top folder `project-vekta-0.8.1\`.
  - `Project Vekta.exe` (134 KB, unsigned): a stub that runs `work\toolchain-cache\python\pythonw.exe tools\release\launch.py --root <dir> --build-if-needed`.
  - `scripts\run.cmd`, `prepare.cmd`, `play.cmd`, `support.cmd`: each calls the bundled Python on a `tools\release\*.py` script.
  - `tools\`, `port\kz1hd\` (the port's C/C++), `re\` (function seeds, EU address map), `third_party\` (FSR 3.1 headers, minimp3, rl_achievements), `work\ps3recomp-patched\` (the recompiler at its pinned commit, with the port's patches), `manifest.json` (file list), `recomplauncher.json` (a manifest for another launcher; ignored).
  - `work\toolchain-cache\`: llvm-mingw 20261006 (352 MB), CMake 4.4.4, Ninja 1.13.2, embedded Python 3.13.16, SDL2 2.32.10, Vulkan-Headers, glslang 16.6.0, zlib, FFmpeg n9.0.2 (LGPL shared DLLs).
- **Matches the tag:** the 442 files under `port/`, `tools/`, `third_party/`, `re/`, `docs/` and the top-level docs equal tag v0.8.1, byte for byte (git blob SHA-1). The five files not in git are the four generated `.cmd` scripts (read: each only runs the bundled Python) and `recomplauncher.json`.
- **Toolchain pinning:** `tools\release\toolchain.json` pins every download by URL, version and SHA-256, and `work\toolchain-cache\fetched.json` records the same nine hashes.
  - I checked them upstream: the llvm-mingw `ucrt-x86_64.zip` (`317492c4...`) and `ninja-win.zip` (`07fc8261...`) equal GitHub's own release digests.
  - `python.exe` is signed by the Python Software Foundation and `cmake.exe` by Kitware.
  - FFmpeg comes from the project's own mirror release, uploaded **by hand** by the author. Its stated source, a BtbN autobuild, has rolled off, so I could not compare it.
- **Scans:** `Project Vekta.exe` and `work\toolchain-cache\ffmpeg\bin\avcodec-63.dll` scanned one at a time: no threats.
- **Game code or assets:** none in the zip. The build lifts the game's own `EBOOT.elf` into C++ and compiles `work\build-win\KZ1HD.exe` on your PC. That built exe holds game code, but it is never part of a release file, so `archive` stays at its default. The ps3recomp EDAT reader carries the EDAT format's fixed public keys. The game archive's own key comes from your game at run time.
- **Network:** none by default.
  - The game links no socket or HTTP code. The Recomp Achievements SDK only talks to RecompLauncher over a local pipe, and only when `RL_SESSION` is set.
  - `version_check.py` is **off by default** in the zip. It is one anonymous GitHub API call a day when it is on. The entry sets `KZ_VERSION_CHECK=0` to force it off.
  - NVIDIA DLSS is downloaded from NVIDIA's GitHub only after you accept its licence. The entry passes `--dlss decline`, so the build uses FSR 3.1.
  - **The disc route** (`--disc`, used by this entry) downloads the official RPCS3 0.0.43-20640 from RPCS3's GitHub, pinned by size and SHA-256. If Windows can't unpack the .7z, it also downloads `7zr.exe` 26.00 from 7-Zip's GitHub, also pinned. RPCS3 is then run headless only to install the Trilogy disc's Killzone HD package into `work\prep\disc` and decrypt `EBOOT.BIN`. Its settings go to `work\prep`.
  - The scripts read the registry only to find 7-Zip and your shell folders (to look for RPCS3). No registry writes, no admin, no services.
- **Saves and settings:** the zip install is portable: `work\vfs\` holds `gamedata\` (saves), `kz1hd_pc.ini` (settings) and `kz1hd_keys.ini` (bindings). Logs: `work\play.log`, `work\logs\` (build and older play logs, `sessions.jsonl`), crash reports in `work\crash\`. Paths you gave are kept in `work\paths.env`. Only the setup.exe install moves saves to `%APPDATA%\Project Vekta`; this entry doesn't use it. The support package goes to the Desktop and is never sent.
- **Disk:** about 0.7 GB for the folder. The disc route adds about 3.2 GB (`work\prep\disc`) and about 3.1 GB (`work\edat-cache`), plus the build. Plan for about 10 GB free. The first build takes 5 to 30 minutes.

### Dump needed

- **US (this entry):** a folder copy of the **Killzone Trilogy** disc (US, `PS3_GAME\PARAM.SFO` title `BCUS98116`) as the game reads it. That means a decrypted copy, with `PS3_EXTRA\...\DATA000.PKG` (3,182,645,568 bytes, SHA-256 `94e8db93...4f50179`). A raw encrypted `.iso` is refused; mount or extract a decrypted one to a folder. Recompendium identifies a `PS3_GAME\PARAM.SFO` folder as `ps3-dump` with its `TITLE_ID`, so `ids: ["BCUS98116"]` plus `ext: ["dir"]` matches it.
- **Other routes, without a ROM entry:** Play runs `Project Vekta.exe`, which on the first start opens `run.cmd` in a console. That finds an RPCS3 install with the game (the US Store copy NPUA80856, or the Trilogy's installed package) or asks for the folder.
- **What the build checks:** after install the files must be `PARAM.SFO` `352712c4...`, decrypted `EBOOT.elf` 19,706,080 bytes `c81aa91e...` and `data_ps3.psarc` `341f3c61...` (`docs/GETTING-FILES.md`). A different EBOOT is refused.
- **Not used:** the European editions (NPEA00418 and the BCES-01743 disc) work in the port but are not US dumps.
- **Owner's files:** there is no `ps3` folder in the ROM folder, so this tile stays ready for when a dump exists.

### Entry decisions

- `prerelease: true` because every release is one; `releaseTag: "^v\\d+\\.\\d+\\.\\d+$"` keeps the `deps-ffmpeg-*` release out.
- The ROM setup runs the bundled Python exactly as `scripts\prepare.cmd` does: `launch.py --root %GameDir% --prepare --game %ROM% --dlss decline`. A `--game` that is a disc folder is taken as `--disc`. It is headless and prints `progress` lines. It is done when `work\build-stamp.json` exists, which is the `done` file the project's own launcher manifest names.
- After an update the overlay leaves the old build and `build-stamp.json` in place. `launch.py` sees the stamp names another version and rebuilds in its own console window before the game starts. `afterUpdate` says so. `preserve: ["work\\vfs"]` guards saves and settings (the zip ships nothing there today).
- `alternativeTo`: none, since Killzone HD is not in the catalog.

**Couldn't verify:**
- that the FFmpeg mirror equals BtbN's original build (it rolled off upstream);
- that the disc route works with a Trilogy disc copy made here (no PS3 dump on this PC);
- that Recompendium's setup run copes with a 5 to 30 minute headless build (other compile entries do the same);
- gameplay; Windows is "verified" only on the maintainer's machine.

---

## earthbound-companion: rages4calm/earthbound-companion v1.0.41 (EarthBound)

**Verdict: low-medium. Add as `earthbound-companion`, `alternativeTo: earthbound`.** EarthBound is already in the catalog as Phase Distorter. Companion is a different port: it is built on the BrianPugh C port of ebsrc, not on Phase Distorter. It adds a second edition (MaternalBound Redux), an MSU-1 soundtrack, a randomizer and RetroAchievements, and it calls itself feature-complete at 1.0.

- **Who:** rages4calm (CJ), an account from 2014 with 22 public repositories and 12 followers. The repository was created 2026-10-04 and has 61 stars, 5 forks and 254 commits, all by the author. It is written with AI agents: `AGENTS.md` is an agent brief, and the README links "R.A.I.D. Retro AI Development", a Discord for AI-assisted recomp work. Licence: GitHub shows NOASSERTION. `LICENSE.md` is MIT-style for the author's own code; the Redux and CoilSnake adaptation files are GPL-3.0. `LEGAL.md` says plainly that the native engine comes from upstream trees (Herringway/ebsrc, BrianPugh/earthbound) that have no licence, so the right to redistribute it is "unresolved".
- **Releases:** stable Windows tags v1.0.0 to v1.0.41, five in the last two days. Linux, macOS and Android builds go out as separate `v0.5.0-ports-preview.N` prereleases, which have no Windows asset. Every v1.0.41 asset was uploaded by `github-actions[bot]` (workflow "Package verified Windows candidate", run on commit `7b75241a`). That workflow builds only the .NET launcher in CI. The native engine is a hand-built `native-candidate.exe` that the author uploads to the draft release and passes in by SHA-256. The two setup helpers, `librashader.dll` and `SDL2.dll` are copied from the v1.0.37 package, which is itself pinned by SHA-256 in the workflow. So the engine and helpers can't be traced to public CI.
- **Package:** `EarthBound-Companion-Windows-v1.0.41.zip`, 128,774,482 bytes, SHA-256 `65dc11cb…7301469`, equal to GitHub's digest. One top folder, `EarthBound Companion\`, holding:
  - `EarthBound Companion.exe` (72 MB, the .NET 8 single-file launcher);
  - `Game\earthbound.exe` (2 MB, the native engine), `Game\ebtools-setup.exe` and `Game\redux-setup.exe` (PyInstaller helpers that build game data from the ROM), `Game\librashader.dll`, `Game\SDL2.dll`;
  - `Play Original.cmd` and `Play Redux.cmd` (one line each: start the launcher with `--play-original` or `--play-redux`);
  - docs, `Licenses\`, four sample `Mods\*.ebmod.json` profiles, three `.slang` shaders and a `recomplauncher.json` (ignored).
  
  `SDL2.dll` is byte-identical to the official SDL 2.32.10 mingw build. Nothing is signed. Defender scanned the launcher, the engine and both helpers one at a time and found no threats.
- **Game code or assets:** no ROM, asset pack, music or saves are in the zip. But the engine is compiled from the ebsrc-derived C port of the game's code, like Phase Distorter, so **`archive: false`**.
- **Network:**
  - **Updater:** `UpdateService.cs` checks `api.github.com/repos/rages4calm/earthbound-companion/releases` when the launcher opens (default on). It installs only when you press Install update. It accepts only HTTPS from GitHub hosts and refuses a download unless it matches GitHub's SHA-256 digest. It is off when `RECOMPLAUNCHER=1` is set or a `recompdata` folder exists. **The entry sets `RECOMPLAUNCHER=1`.**
  - **Setup downloads:** `redux-setup.exe` fetches `codeload.github.com/ShadowOne333/MaternalBound-Redux/zip/897d0083…` and refuses it unless its SHA-256 equals the pinned `DB4E9FB8…`. The MSU-1 soundtrack (164 PCM files, about 1.3 GB) comes from `archive.org/download/earthbound-msu-1-pack/` (or two ia*.us.archive.org mirrors). Each file is checked against an embedded size + MD5 + SHA-1 manifest before it is kept. A local `msu-sources.json` can add HTTPS mirrors.
  - **RetroAchievements:** `earthbound.exe` imports WinHTTP, and its only URLs are retroachievements.org. It logs in only after you sign in under Achievements. The password is sent once; the username and token are stored in `UserData\settings.json`.
  - No telemetry. The only processes it starts are its own engine and helpers, plus a browser for the "Create an account" link. No registry writes, services or admin.
- **Saves and settings:** the Windows build is portable: its data root is the exe's folder (`HostRuntime.DataRoot = AppContext.BaseDirectory`).
  - `UserData\settings.json` (settings and RetroAchievements token), `UserData\ContentProfiles\` and `UserData\Seeds\` (Redux and Story Shuffle saves), `UserData\Backups\`, and the setup logs in `UserData\`;
  - `Game\assets.pak` (built from your ROM), `Game\saves\`, `Game\screenshots\`, `Game\settings.dat`, `Game\earthbound.ini`, `Game\game.log`;
  - `msu\` for the soundtrack.
  
  All of these are in `preserve`.

### Dump needed and hand-over

EarthBound (USA) SNES, SHA-1 `d67a8ef3…` / SHA-256 `a8fe2226…`, `.sfc` or `.smc` with or without a 512-byte copier header. That is the same dump as the `earthbound` entry, and the owner has it (`EarthBound.sfc` in the ROM folder matches).

The GUI takes no ROM argument. A headless `--setup-rom <rom> [--with-msu]` / `--setup-redux <rom>` exists, but it is a WinExe with no visible progress while it downloads 1.3 GB, so the entry does not use it. The `roms[]` entry only shows the dump as found. On first start you pick the ROM in Companion's own setup window.

**Couldn't verify:**
- that `earthbound.exe` and the helpers match the public patch and scripts, since they are built by hand outside CI;
- the upstream engine's licence status (the project says it is unresolved);
- gameplay.

---

---

## ffta-gbarecompx: james2doyle/ffta-recomp v2.3 (Final Fantasy Tactics Advance)

**Verdict: low-medium. Add as `ffta-gbarecompx`, `alternativeTo: ffta`.** FFTA is already in the catalog as Jorge262007/FFTARecomp, which recompiles the game from your ROM on every launch. This one is a different project on a different framework. The GBA code is recompiled ahead of time by the author, so the exe already holds the game code. It adds widescreen, LCD shaders, save states and cheats, but it takes the USA ROM only.

- **Who:** james2doyle (James Doyle), an account from 2012 with 396 public repositories and 280 followers. The repository was created 2026-10-09 and has 62 stars, 4 forks and about 457 commits (451 by the author, 6 by Xarishark).
  - **AI:** heavily AI-assisted. It has `AGENTS.md` and `.agents/`, and the README links the author's "Recomp + AI: 5 Months Later" post and the R.A.I.D. (Retro AI Development) community.
  - **Licence:** PolyForm Noncommercial 1.0.0 (GitHub shows NOASSERTION). The framework is `james2doyle/gbarecompx`, a fork of mstan/gbarecomp under the same licence, pinned as a submodule at `f2a1e0ef`.
- **Releases:** v1.5 to v2.3 since 2026-10-12. v2.3 came out on 2026-12-02 from commit `c6202597` ("release: prepare v2.3").
  - The release object is created by `github-actions[bot]`, but `release.yml` only makes an empty draft. It says the binaries are "built and verified on the maintainer's machine" and attached with `tools/publish_release.py`.
  - Every asset was uploaded by `james2doyle` by hand, each release with a `SHA256SUMS-<tag>.txt`. CI does not build them.
- **Package:** `FFTARecomp-v2.3-windows-x64.zip`, 41,010,510 bytes, SHA-256 `9a81ce40…7c23c62`, equal to GitHub's digest and to the release's SHA256SUMS. One top folder holding:
  - `FFTARecomp.exe` (104 MB, static MinGW build, unsigned, no DLLs);
  - `game.toml` (the recompile/runtime config);
  - `bios\emibios_gba_bios.bin`, `assets\img\boxart.png`, two mod manifests in `mods\packages\` (widescreen margins, cheats);
  - README, LICENSE, THIRD_PARTY_ATTRIBUTION, `LICENSES\` and a `recomplauncher.json` (ignored).
  
  Defender scanned the exe and found no threats.
- **BIOS:** `emibios_gba_bios.bin` is coolbho3k/emibios at `c4d5d71`, a clean-room LGPL replacement, not a Nintendo dump. Its SHA-256 `2a6c04d3…549e753` equals the `bios.sha256` pin in the upstream repository at that commit.
- **Game code or assets:** the exe is the game's ARM code translated ahead of time. It also bundles the retail US box art from Justme488/3-D-Box-Art, which the project marks as "provenance unknown". So **`archive: false`**.
- **Network:** none outward.
  - The exe imports `WS2_32` but only `socket`, `bind`, `listen`, `accept`, `recv` and `send`: no `connect`, `getaddrinfo` or `sendto`.
  - In the gbarecompx source, sockets are only in `src/debug/tcp_debug_server.cpp` and `cosim.cpp`. Both bind `127.0.0.1` and run only with `--tcp`, a `debug.ini` file or developer oracle flags, none of which the release or the entry uses.
  - The netplay code in the framework has no network transport in this build.
  - No URLs except a GCC one, no update check, no telemetry.
- **Process launching (the "self-heal" path):** the framework is built with `GBARECOMP_SELFHEAL_RECOMPILE_DEFAULT=ON`. If the game reaches code the author's build did not cover, `overlay_compile.cpp` tries to compile that code at run time:
  - it emits C, runs `C:/msys64/mingw64/bin/g++.exe` (or `GBARECOMP_HEAL_CXX`) or a `tcc` from `overlay_toolchain\` or PATH;
  - it loads the resulting DLL from a `recomp_cache\` folder.
  
  The release ships no `overlay_toolchain\` and no shim headers, and neither compiler exists on this PC. So in practice that path fails and nothing runs, and the project claims zero misses on its tested routes. But it does mean the exe will start an external compiler if one sits at that fixed path. `tinyfiledialogs` may also start PowerShell for its file dialog. That isn't used when the entry passes `--rom`.
- **Saves and settings:** everything is beside the exe:
  - `saves\ffta_us.sav` (resolved relative to `game.toml`);
  - `config.ini`, `keybinds.ini` and `rom.cfg`.
  
  Save states are written next to the ROM by default (`<rom>.state1-9`). The entry passes `--state-dir %GameDir%` so they land in the game folder and never in the ROM folder.

### Dump needed and hand-over

Final Fantasy Tactics Advance (USA, AFXE) `.gba`, SHA-1 `4ac05441f4de70a4ec3dd932116346c61b8783d9`, 16,777,216 bytes (`game.toml [identity]`). The game checks the hash at launch, so Europe is refused (the `ffta` entry also takes Europe). The owner's `Final Fantasy Tactics Advance.gba` matches.

The entry passes `--rom %ROM%`. That skips the launch screen and reads the ROM in place.

**Couldn't verify:**
- that the hand-built exe matches tag v2.3 and submodule `f2a1e0ef` (no CI build to compare);
- gameplay.

---

---

## gt5: mathewdouglas/Project-Tourline-5 v0.3.4 (Gran Turismo 5, PS3)

**Verdict: low-medium. Add as `gt5`.** It would be the catalog's first PS3 game. There is no Gran Turismo 5 or GT5 Prologue entry yet (the GT5P projects it grew from, sp00nznet/GT5P and mathewdouglas/Tourline-Prologue, are not in the catalog). The code is clean. The risk comes from the hand-built 230-240 MB engine exes, a four-week-old repository and a setup that downloads and drives RPCS3, although that download is pinned and checked.

- **Who:** mathewdouglas (Mathew Douglas), an account from 2018 with 12 public repositories and 7 followers. The repository was created 2026-11-05 and has 68 stars, 1 fork and about 636 commits: 531 by the author and 105 by sp00nznet, carried over from the GT5P history. MIT licence. The README says it is "developed with AI coding agents", and `AGENTS.md` is 166 KB.
  - It is built on sp00nznet/ps3recomp, pinned in `config/ps3recomp.json` at `5244db92` plus a local patch.
  - It continues mathewdouglas/Tourline-Prologue (created 2026-10-31), which was split from sp00nznet/GT5P.
- **Releases:** 24 tags in three weeks (v0.1.0 on 2026-11-10 to v0.3.4 on 2026-11-30). Every asset was uploaded by hand by `mathewdouglas`. The only workflow, `no-game-files.yml`, checks that no game files are committed; it builds nothing. No SHA256SUMS file. The v0.3.4 zip has about 900 downloads.
- **Package:** `project-tourline-5-v0.3.4-windows-x64.zip`, 225,028,656 bytes, SHA-256 `9c0eb8db…0f275`, equal to GitHub's digest. No top folder. It holds:
  - `tourline5.exe` (1 MB launcher and setup);
  - `gt5.exe` (244 MB, the 01.04 engine) and `gt5_211.exe` (228 MB, the experimental 2.11 engine). Their SHA-256s equal the pins in `pt5-release.ini` and `release.ini`;
  - `pt5_upscale_dlss.dll` (the port's DLSS bridge);
  - five `.cmd` shortcuts, each one line running `tourline5.exe` with `--setup`, `--choose-storage`, `--open-data`, `--copy-104-save` or `--verify-disc`;
  - `assets\glyphs\` (Kenney button icons, CC0), `licenses\`, `START-HERE.txt`, `CHANGELOG.md` and a `recomplauncher.json` (ignored).
  
  The port's own exes and DLL are unsigned. Defender scanned `tourline5.exe`, `gt5.exe`, `gt5_211.exe` and `pt5_upscale_dlss.dll` one at a time and found no threats.
- **Bundled third-party files:**
  - `avcodec-61`, `avutil-59` and `swresample-5` are byte-identical to the BtbN FFmpeg 7.1 LGPL shared build named in `FFmpeg-SOURCE.txt` (whose archive SHA-256 also matches).
  - `SDL2.dll` is byte-identical to the official SDL 2.30.9 win32-x64 release.
  - `dxcompiler.dll` and `dxil.dll` are validly signed by Microsoft, and `nvngx_dlss.dll` and `nvngx_dlssg.dll` by NVIDIA.
  - The VC++ runtime DLLs are Microsoft-signed.
- **Game code or assets:** `gt5.exe` and `gt5_211.exe` are the game's PPU code (and lifted SPU jobs) translated to x64, so **`archive: false`**. No disc data, keys or firmware are shipped. The decrypted executable (`input\EMAIN.ELF`) only ever lands in the user's storage.
- **Network:**
  - **Setup only:** `tourline5.exe` imports WinHTTP and contains exactly three URLs:
    - the RPCS3 build `rpcs3-v0.0.43-20583-9b8974d3_win64_msvc.7z` from RPCS3/rpcs3-binaries-win. Its pinned SHA-256 `67c7df34…` and size 37,216,199 equal the official asset's GitHub digest;
    - `7zr.exe` 26.06 from ip7z/7zip, pinned `e80db2da…`, equal to the official digest;
    - the project's GitHub "new issue" page.
    
    A download that doesn't match is deleted and setup stops. RPCS3 is unpacked to `<storage>\tools\rpcs3` with Windows' own `tar.exe`, run portably (`--allow-any-location --installpkg`, then `--decrypt`), and its install dialog is clicked by UI Automation. It is deleted after a successful setup.
    
    Switches: `PT5_RPCS3_DOWNLOAD=0` (use your own rpcs3.exe), `PT5_KEEP_RPCS3=1`, `PT5_RPCS3_AUTOCLICK=0`.
  - **Engine:** `gt5.exe` imports a full Winsock set for ps3recomp's PS3 network libraries (cellHttp, sys_net, NP). `cellNetCtl` reports **offline** unless `PS3_NET_ONLINE` is set, and the PSN-replacement client needs both `PS3_NET_ONLINE` and `PSNR_SERVER`. The launcher sets neither. The GT5 patch leaves cellNetCtl and the psnr client alone. Its `sceNp.c` change only adds a network-time call, which answers "offline" unless you are signed in. So nothing goes online.
  - **Crash reporter:** it writes a ZIP to `logs\reports` with user and PC names removed. "Report this on GitHub" only opens a browser page; nothing is uploaded.
  - No updater, no telemetry.
- **Saves and settings:** all under the selected storage, default `%LOCALAPPDATA%\ProjectTourline5`:
  - `setup.ini`, `disc-check.ini`, `input\EMAIN.ELF`, `gamedata\` (installed data and saves), `gt5p_settings.toml`, `shadercache\`, `logs\`, `backups\`, and per-version `targets\BCUS98114-v211\`.
  
  It does not need admin and writes no registry. `storage.ini` and a `selected-storage` junction under `%LOCALAPPDATA%\ProjectTourline5` record a relocated storage folder. `PT5_USER_DIR` could point storage at the game folder instead; the entry leaves the default, which upstream tests.

### Dump needed, how PS3 dumps work in Recompendium, and the hand-over

- **The dump:** Gran Turismo 5 **USA BCUS98114, disc v02.00** (Redump "Gran Turismo 5 (USA) (En,Ja,Fr,Es,Pt) (v02.00)"). It must be an extracted and **decrypted** folder holding `PS3_GAME` with `INSDIR\DATA000.PKG` (the 01.04 update, 201,251,408 bytes, SHA-256 `cba10faf…`) and the full `USRDIR\GT.VOL`.
  - Setup checks GT.VOL and the movies (18.4 GiB) against a SHA-256 list built from the Redump dump.
  - Files pulled from an encrypted ISO have the right sizes but the wrong bytes, and are refused with a clear message.
  - The disc's own 01.00 executable, other regions and 2.17 are refused.
  - The optional 2.11 target needs all 21 official update PKGs (01.05 to 02.11). The entry doesn't set that up.
- **Recompendium today:** no catalog entry has `console: "PS3"`, but the ROM scanner already knows PS3 folder dumps. `identifyDir` in `src/server/roms.ts` marks a folder holding `PS3_GAME\PARAM.SFO` as `ps3-dump` and reads its `TITLE_ID` as the header ID. A spec with `ids: ["BCUS98114"]` and no `ext` matches it, the same way PS4 folder dumps work in `tlg`/`gow3`. A GT5 Prologue dump (BCUS98158) won't match: its ID differs. `art.ts` already maps `ps3` to libretro's PlayStation 3 thumbnails.
- **Hand-over:** `provide.setup` runs `tourline5.exe --recomplauncher-prepare --game %ROM%` until `%LOCALAPPDATA%\ProjectTourline5\setup.ini` exists. That is the non-interactive route the project built for RecompLauncher: no pickers, progress on stdout, and on failure it writes stderr plus `logs\setup.err` and keeps the previous setup. Play then starts `tourline5.exe`, which remembers the disc folder.
  - If storage is moved with Change storage.cmd, `setup.ini` moves too, and this preparation runs once more on the next Play (about 30 s).
  - The disc folder must stay in the ROM folder: the game reads GT.VOL from it during play. It is never written to.
- **The owner:** has no PS3 folder in the ROM folders checked by name (there is no `ps3` folder).

**Couldn't verify:**
- that the hand-built `gt5.exe`, `gt5_211.exe` and `tourline5.exe` match tag v0.3.4 (no CI build; a source build needs the decrypted ELF);
- how much disk the game's first-boot install uses in storage;
- the RPCS3 auto-click and setup on a real disc;
- gameplay.

---

---

## blueorb (not added): Louka2b/BlueOrb `latest` (Pokémon Alpha Sapphire, 3DS)

**Verdict: medium. Not added (still skipped, as in groups 28, 31 and 37).** Nothing that caused the skip has changed. Every push still replaces the single rolling `latest` release, and the app installs that build over itself on start, on by default. The recompiler and runtime are still cloned unpinned from someone else's repositories, and there is still no licence.

- **Who:** Louka2b, an account from 2023-02 with 23 public repos and 5 followers. The repository was created 2026-11-24 and has 1 star, 1 fork and 25 commits, all by the owner. It has **no licence** (the GitHub API returns 404 for it). The last commit is `af88e47` (2026-11-28, "Fix ORAS Co-op overworld tracking..."), with nothing pushed since. Comments are in French. The exe embeds a picture whose metadata says it was made with Google's generative AI (C2PA "Created by Google Generative AI").
- **Releases:** one rolling `latest`, published 2026-11-28 00:55 by `github-actions[bot]` from `af88e47`. `update-manifest.json` names the same commit. The CI workflow deletes the previous release and tag on every push to `main`, so there are no versions to pin and no older builds. That rules out a stable `asset`.
- **Package:** `BlueOrb-Windows-x64.exe`, 24,602,112 bytes, SHA-256 `76709adc160eb1de288cbe77a33be1a85b31c599d483addf641f1a745da8c507`. That equals GitHub's digest and the manifest's. It is a single unsigned Rust exe. Defender found no threats. Its imports are `ws2_32` (co-op sockets: bind/listen/connect/sendto), Media Foundation (camera), OpenGL/wgpu, `CreateProcessW` and `SendInput`.
- **Game code:** none in the release. The app builds the game on your PC from your dump: 3dsrecomp translates `code.bin` and the 145 CROs to C, and Zig 0.17.0 compiles them. Zig is downloaded on first use from ziglang.org or a mirror and checked against a pinned SHA-256.
- **Unpinned upstream code (unchanged):** `tools/blueorb/src/standalone.rs` still runs `git clone --depth 1` of `https://github.com/fearkov/3dsrecomp.git` and `.../zakuro.git` at build time, with no commit pin. 3dsrecomp still has no licence; zakuro is MIT. Both were last pushed 2026-11-24.
- **Network:**
  - **Self-update, automatic by default (unchanged).** At start it fetches `update-manifest.json` from GitHub. If the commit differs, it downloads the exe, checks it only against the SHA-256 in that same manifest, and writes `apply_update.bat`, which `cmd.exe` runs hidden to swap the exe and restart. `enhancer.rs` still patches zakuro's settings so `auto_update` defaults to true.
  - Co-op: UDP LAN discovery and direct IP joining.
  - Discord Rich Presence is on by default (local IPC). It also uses GameTDB cover and PokeAPI sprite URLs.
  - No telemetry found.
- **Saves:** under `%APPDATA%\zakuro` / `%APPDATA%\3dsrecomp`, with tools in `%LOCALAPPDATA%\zakuro\tools`. That is unchanged from group 28.
- **Dump needed:** Pokémon Alpha Sapphire **Rev 2**, decrypted `.3ds`/`.cci` (`CTR-P-ECLA`, title `000400000011C500`; `blueorb.toml` names the USA Rev 2 dump). `code.bin` must have SHA-256 `b7f9ce60…301b7c16`. The ROM folder holds `Pokemon Alpha Sapphire (Europe) (En,Ja,Fr,De,Es,It,Ko) Decrypted.3ds` (1,930,887,168 bytes). That is not the US dump, and with no "Rev 2" in its name it probably fails the `code.bin` check. Not checked: the dump wasn't read.

**What would change the decision:** versioned releases, the two upstream repositories pinned to commits, a licence, and an update that asks first or can be turned off before the first start.

**Couldn't verify:** what 3dsrecomp and zakuro held when this build was made; the macOS and Linux builds; gameplay.

---

## skypc (not added): AiODillen/SkyPC v0.6.9-alpha (Pokémon Mystery Dungeon: Explorers of Sky, DS)

**Verdict: low-medium (provenance), as in group 28. Not added (still held): it still builds only from the European dump.** The Radar's "no GitHub release found" is wrong. SkyPC is distributed as GitHub releases, but all 13 are marked prerelease, so `releases/latest` answers 404. The latest is v0.6.9-alpha (2026-12-03), and it has a Windows zip. So it is not source-only. The blocker is the region.

- **Who:** AiODillen, an account from 2018. The repository was created 2026-11-24, but its history goes back to 2026-11-05 as a fork of FFCCEOT-Recomp. It has 416 commits, 1 star and 0 forks, under GPL-3.0-or-later. The README says "Made with heavy use of AI" (Claude Code and Codex). CI (`build`, `copyright-guard`) passes on `main` but publishes nothing.
- **Releases:** v0.4.0-alpha to **v0.6.9-alpha**, 13 releases, all prereleases, all uploaded by hand by AiODillen, each with `SHA256SUMS.txt`. Tag `v0.6.9-alpha` is an annotated tag on commit `34bd69e0`, the commit `SOURCE.txt` names. melonDS is the submodule at `7d8dea42`. The release notes say the Windows build is cross-built and "this version has not been run on Windows". An entry would need `"prerelease": true` and the asset regex `^SkyPC-[\d.]+-alpha-Windows-x64\.zip$` (or without `-alpha` later).
- **Package:** `SkyPC-0.6.9-alpha-Windows-x64.zip`, 94,313,648 bytes, SHA-256 `993f46d87b52cd170dda4e62c9edafe9a4a544a53adf1b62092f89f3aa90bd1c`. That equals GitHub's digest and `SHA256SUMS.txt`. It has 322 files in one top folder:
  - `skypc.exe` (16.8 MB, unsigned) and `skypc.pdb`;
  - `toolchain\bin\clang.exe` and `lld-link.exe` with clang's headers and libs;
  - `recomplauncher.json`, `README.txt`, `SOURCE.txt`, `LICENSE`, `NOTICE.md` and `licenses\`.

  It holds no game data. Defender found no threats in `skypc.exe`.
- **Imports and strings of `skypc.exe`:** d3d11/dxgi/OpenGL, `dbghelp` (local minidumps), `WSOCK32`/`WS2_32`/`IPHLPAPI` (melonDS Wi-Fi through libslirp and the local multi-instance link), `ShellExecuteW` (link buttons) and `CreateProcessW` (the bundled clang at setup). No WinHTTP import and no `api.github.com` string.
- **Update check:** still off. `game/src/update_check.cpp` at the tag still has `kReleasesUrl = ""` ("SkyPC has no repository yet"), even though the repository now exists. The code would only notify. Its `--no-exe-icon` option means that by default the setup writes the game's icon into `skypc.exe`. An entry would need `fingerprintPath`, as Skate 3 has.
- **Game code:** none in the zip. Your ROM is copied to `<data>\game\cfie.nds`, translated to C and compiled with the bundled clang (about a minute).
- **Saves:** `%APPDATA%\SkyPC\ExplorersOfSky`: `settings.ini`, `saves\cfie.sav`, `logs\`, bug dumps and the built game. A `portable.txt` beside `skypc.exe` moves all of it into `data\` beside the exe.
- **Dump needed:** `common/src/known_roms.cpp` at the tag still lists one dump only: `Pokemon Mystery Dungeon - Explorers of Sky (Europe) (En,Fr,De,Es,It).nds`, `C2SP`, SHA-1 `c838a5adf1ed32d2da8454976e5b1a1aa189c139`, CRC32 `5d2537e9`. The README, every release note and the shipped `recomplauncher.json` say USA (`C2SE`) and Japan are planned but not supported. The owner keeps US dumps only. No Explorers of Sky dump was found in the ROM folders by name.

**How it would be added (once a USA dump is supported):** install the prerelease zip (`prerelease: true`). Add a setup step that creates `portable.txt`, plus `setup: skypc.exe --setup-only --setup-rom %ROM%` until `data\game\manifest.ini` exists. Set `fingerprintPath` because of the icon rewrite, and `archive: false` only if the built game ends up inside the install folder (it does with `portable.txt`; the zip itself has no game code).

**Couldn't verify:** that the hand-built `skypc.exe` is exactly `34bd69e0`; the bundled `clang.exe`/`lld-link.exe` against LLVM's release (not compared; too large); the Windows build at all (the author hasn't run 0.6.9 on Windows).

---

## obiwan: The128ReBits/obiwan-pc-port v0.4.1 (Star Wars: Obi-Wan, Xbox)

**Verdict: low-medium (provenance). Not added: the only Windows release file is an installer that compiles the game on your PC and needs Visual Studio 2022 Build Tools installed system-wide (admin).** Recompendium can't install from a bare installer exe (the same gap `pgr2` has), and the build has nothing it could unpack and launch. The code itself looks clean: no update check, no telemetry, no network in the game.

- **Who:** The128ReBits, an account created 2026-10-24 (1 follower, 7 repositories), with a YouTube channel, ModDB, Ko-fi and Patreon. Repository created 2026-11-25: 3 stars, 0 forks, 88 commits by the one author, GPL-3.0 (the runtime under `work\xboxrecomp-claude-completo9` is MIT from sp00nz's xboxrecomp, with LGPL-2.1+ xemu-derived APU/NV2A files). **Heavily AI-written:** 47 of the 88 commits carry a Claude co-author trailer, folders are named `*-claude-completo*`, and a Codex task log sits in the repository root. Based on soltros/obiwan-recomp. Notes and UI are mostly Spanish. Status: "pre-alpha", playable.
- **Releases:** 7 releases since 2026-11-25. v0.4.1 (2026-12-03) is the latest full release; v0.4.5 appeared as a prerelease on 2026-12-04. Every asset is uploaded by hand by `The128ReBits`; no workflows, never run on GitHub Actions. v0.4.1 has `Instalar-Obi-Wan.exe` and `SHA256SUMS.txt`; earlier ones only the exe or nothing (`-source` tags).
- **Package:** `Instalar-Obi-Wan.exe`, 19,629,568 bytes, SHA-256 `c55e6dbc...1b7213a9c`, equal to GitHub's digest and to `SHA256SUMS.txt`. It is an unsigned MSVC GUI stub (`setup_obiwan.c` in the repository) with one 19 MB ZIP resource. The ZIP holds the repository's own source and scripts, SDL2 2.32.10 source, and an embeddable Python 3.12 (`python.exe`, `python312.dll`, `libcrypto-3.dll` carry valid Python Software Foundation signatures) with capstone 5.0.9 (`capstone.dll` unsigned). No game data and no generated game code. Defender scanned the installer: no threats.
- **What the installer does:**
  1. asks for the folder (default `%LOCALAPPDATA%\Programs\Star Wars Obi-Wan PC`) and the ISO, and checks `default.xbe` inside the ISO by SHA-256;
  2. if Visual Studio 2022 Build Tools with the C++ workload is missing, it asks first, downloads `https://aka.ms/vs/17/release/vs_BuildTools.exe`, refuses to run it unless it is signed by Microsoft Corporation, and runs it elevated (`runas`; several GB);
  3. runs `tools\instalar_obiwan.py` with the bundled Python: copies the game files from the ISO to `private\game\usa`, translates the game's code to C and compiles `Obi-Wan.exe` (about 4 GB, about 15 minutes);
  4. creates Start menu and desktop shortcuts and an "Installed apps" entry (`HKCU\...\Uninstall\ObiWanPCPort`). Uninstall keeps saves, profiles and extracted files.
- **Game code:** nothing in the release; the C translation of the game is generated on your PC from your own XBE.
- **Network:** the installer contacts only Microsoft's Build Tools URL (and only after you agree). Clicking the credit links opens YouTube/ModDB/Ko-fi/Patreon. The runtime and settings tool contain no socket, HTTP or update code (the only `ws2_32` mention is a comment in the recompiler's lifter). No telemetry, no Discord.
- **Saves and settings:** settings and profiles in `%LOCALAPPDATA%\ObiWanRecomp-dev`; extracted game files under the install folder. Runtime switches are `RECOMP_FIX_<NAME>` variables (on by default).
- **Dump needed:** Star Wars: Obi-Wan for the original Xbox, **USA**, as an .iso. `default.xbe` must be 4,710,400 bytes with SHA-256 `3511048a815085f78a8f1c298355b0c887a9d1040e211f888f39376cf101da53` (`work\obiwan-claude-completo\manifest.json`, which also hashes all 8,383 game files). Europe and Spain are refused for now.

**What would make it addable:** a portable zip with a prebuilt runtime plus a setup step that builds from the user's dump without a system-wide compiler install (as `black` does with a bundled clang/lld), or a supported install of bare installer exes in Recompendium.

**Couldn't verify:**
- that the hand-built installer stub matches `tools\setup_obiwan.c` (no CI);
- capstone.dll against the official 5.0.9 wheel;
- gameplay (needs MSVC and a build).

---

## tnrp: thebabyhippo303/nimbus-recompilation-project alpha-2.4.1 (TNRP / Nimbus, 16 games: GameCube, GBA, PSP, PS2)

**Verdict: medium. Not added.** Nothing in the binaries looks like malware, and Defender found nothing. The risk is everything around them. The runtime is closed source with no licence, hand-built and unsigned. The download ships pieces of the games it claims not to ship: RAM save states and executable images. You must accept Terms of Use before it starts, and it contacts its servers when it starts. Its "Find My Files" searches the whole PC and reads browser preference files. And 5 of the 16 games need a non-US dump.

The Radar marked it RISKY for "no source code, only a release download; no license". That is correct, and the findings below add to it.

- **Who:** thebabyhippo303, an account from 2021-12 with 7 public repositories and 3 followers. The README names "Animorph Allocations" and "one person in Tennessee". The repository was created 2026-11-02 and has 47 stars, 0 forks and 51 commits: 42 by the author and 9 by `AAL-TNRP-TRIBA`, the same group's other account. **No licence.** The repository holds only `README.md`. The README says "Release distros only" and gives a long section on why the code stays closed. It ends "Made with AI assistance." A sister project, TriBA (3 GBA Zelda ports), lives at `AAL-TNRP-TRIBA/TriBA`.
- **Releases:** 14 releases in a month (alpha-1.4 on 2026-11-04 to alpha-2.4.1 on 2026-12-01; the README also lists 1.0 to 1.3), none marked prerelease. **Every asset was uploaded by hand** by `thebabyhippo303`, and the repository has no workflows (0 Actions runs). Each release has a `SHA256SUMS`, a `release.json` and a copy on a Cloudflare R2 bucket (`pub-c43e1e02....r2.dev`). alpha-2.4.1 is a Windows-only hotfix: Linux and Android stay on alpha-2.4.
- **Asset:** `Nimbus-Alpha-2.4.1-Windows-x64.zip`, 598,799,390 bytes, SHA-256 `4f62b269...e719cd8e`, equal to GitHub's digest and to `SHA256SUMS`. 179 files, 1.36 GB unpacked, under one top-level folder. Asset names follow `Nimbus-Alpha-<ver>-Windows-x64.zip` (regex if ever needed: `^Nimbus-Alpha-[\d.]+-Windows-x64\.zip$`).
- **Package:**
  - root: `nimbus.exe`, a byte-identical `nimbus-launcher.exe` (the 2.4.1 fix), `nimbus-voice.exe` (Opus voice chat), `netplay.ini`, `games.tsv`, `package.json`, `README-Windows.txt`;
  - `lib\`: `nimbus-ui.exe` (21.5 MB, the Library UI), SDL3, Dawn `webgpu_dawn.dll`, libc++/libunwind, dav1d, libpng, zlib;
  - `runtime\<GAMEID>\`: `core.dll` (9 to 121 MB each: the recompiled game code), `host.dll` or `nimbushost-ps2.exe`, `renderer.dll`, signed `.ticket` files, `at3p_me.dll` (ATRAC3plus) for four PSP games;
  - `profiles\` and `quick-versus\`.

  Nothing is Authenticode-signed, although the README's pipeline says "PACKAGE & SIGN". Defender scanned `nimbus.exe`, `lib\nimbus-ui.exe`, `nimbus-voice.exe` and one `nimbushost-ps2.exe`, one at a time: no threats. The third-party notices list only permissive libraries (Aurora, Dawn, SDL3, ImGui, Monocypher, OpenH264, LZMA SDK, UnRAR and others). No emulator code is credited.
- **Game code and assets: it ships them, despite the README's "includes no copyrighted game assets".**
  - `quick-versus\<GAMEID>\` holds a ready-made save state for 15 games: `duel.sgs`, `start.nps2` or `rr2-wireless-menu.nps`, 0.8 to 70 MB each, with memory cards and saves. I decompressed the Budokai 2 one (`GZ3E70\duel.sgs`, zlib). It is a 75.6 MB RAM snapshot of the running game, holding the game's own strings and the Dolphin SDK libraries linked into it. That means game code and loaded assets.
  - `runtime\ULUS10537`, `NPJH50107` and `NPHG00087` hold `psp_exe.bin.z`, 0.8 to 1.3 MB each, starting `NPEX` and otherwise encrypted. The README for those games says "starts with the bundled executable image" or "a bundled companion file". These are the games' executables.
  - Every `core.dll` is the recompiled game code.

  If it were ever added, it would need **`archive: false`**. The bundled snapshots are also a takedown risk for the project.
- **Network:** much more than any entry in the catalog has.
  - The exes import Winsock (`ws2_32`, `iphlpapi`) and no HTTP library. All traffic goes to the project's own servers: 22 hard-coded relays on port 28700 (DigitalOcean and Vultr; `201.79.28.165`, which looked residential, is DigitalOcean by RDAP), a lobby on 157.230.231.22:28701, and a shared `relay_key` in plain text in `netplay.ini`.
  - Online play, friends, parties with **voice chat**, tournaments and a **cloud save service** (tag, PIN, recovery code, synced saves up to about 16 MB per profile) are built in.
  - The Terms of Use say Nimbus "may check which of them it can reach when it starts", which shows them your IP. The UI has `servers-pinged`.
  - Netplay sends your machine's hostname as your name unless you set one (`netplay.ini` comment).
  - No update check or self-updater was found.
- **Terms of Use gate:** `nimbus.exe` will not start a game until you accept Terms of Use and a Privacy Notice on screen (or run `nimbus.exe --accept-terms` once). You pick an age band; under 13 turns online features off. The terms cap liability at US$20 and set Tennessee courts for disputes. A launcher tile can't accept these for the owner, and it shouldn't.
- **File access ("Find My Files"):** it looks in Downloads, the Desktop, Documents and OneDrive. To find your browser's download folder, it **reads Chrome, Edge, Brave and Chromium `Preferences` and Firefox `prefs.js`** for the `default_directory` and `browser.download.dir` keys. It can then search "THE REST OF THE COMPUTER (1 MIN AT MOST)" across every drive letter. Only the download-folder keys appear in the strings, but with closed source I can't verify what else it reads. Each import **copies** your dump (several GB for PS2/GC discs) into a `NimbusProjectDBZ` project folder (`--project-dir` or `NIMBUS_PROJECT_DIR` moves it). Launcher settings live in `%LOCALAPPDATA%\Nimbus\launcher`, user data in `nimbus\package\user`.
- **Other strings checked:** `nimbus-ui.exe` imports `ExitWindowsEx`, `AdjustTokenPrivileges`, `SetSuspendState`, `SetFileSecurityW` and reads `Software\WinRAR\Paths`. These all come from the bundled RARLAB UnRAR library (its shutdown-after-extract option, NTFS ACLs, WinRAR path lookup), not from Nimbus itself. `nimbus.exe` uses `CreateProcessW` to start the UI and the per-game hosts, and `LoadLibraryExW` for the per-game DLLs. A "Components" menu lets you replace or roll back core, host and renderer DLLs. Only signed or "reviewed" components may go online, but any DLL can be loaded offline.
- **Saves:** each game keeps its own memory card or memory stick under the Nimbus data folders. The launcher also copies them into `NimbusProjectDBZ\saves\<GAMEID>\` with a `history\` folder each time it starts.
- **Windows build quality:** `games.tsv` marks 14 of the 16 games `WINDOWS-UNQUALIFIED` / `unverified-windows`. `README-Windows.txt` still says the package holds "three Windows cores". Alpha 2.3.5 and 2.4 would not start from `nimbus-launcher.exe` (missing SDL3.dll), which is what 2.4.1 fixed. It needs an x86-64-v3 CPU, Vulkan and the VC++ x64 runtime.

### Dumps it needs (from README and games.tsv)

| Game | Console | ID | Region |
|---|---|---|---|
| DBZ: Budokai | GameCube | GD7E70 | USA |
| DBZ: Budokai 2 | GameCube | GZ3E70 | USA |
| DBZ: Sagas | GameCube | GZEE70 | USA |
| DBZ: Supersonic Warriors | GBA | AZJE (AZJE70) | USA |
| DBZ: Taiketsu | GBA | BDBE (BDBE70) | USA |
| DBZ: Tenkaichi Tag Team | PSP | ULUS10537 | USA |
| DBZ: Shin Budokai | PSP | ULUS10081 | USA |
| DBZ: Shin Budokai – Another Road | PSP | ULUS10234 | USA |
| DBZ: Infinite World | PS2 | SLUS-21842 | USA |
| Super Dragon Ball Z | PS2 | SLUS-21442 | USA |
| DBZ: Budokai Tenkaichi 3 | PS2 | SLUS-21678 | USA |
| Ridge Racer 2 | PSP | UCES-00422 | **Europe** |
| Naruto Shippuden: Ultimate Ninja 5 | PS2 | SLES-55605 | **Europe** |
| Gundam vs. Gundam NEXT PLUS | PSP | NPJH-50107 | **Japan** |
| Bleach: Heat the Soul 7 | PSP | NPHG00087 | **Asia** |
| Yu Yu Hakusho Forever | PS2 | SLPS-25499 | **Japan** |

Accepted formats: ISO/GCM/RVZ/WIA/CISO for GameCube; ISO/CSO/ZSO for PSP (also zip or 7z for Ridge Racer 2); a disc image for PS2; `.gba` for GBA. No hashes are published; games are matched by the ID inside the file.

### One entry or several

If it were ever added, the closest pattern is `eden` with `xc3`/`xcde` (one install, several game tiles) or `pikmin` with `pikmin2`:

- one owner entry, `tnrp` (the launcher itself, `exePath: nimbus.exe`, `archive: false`, `roms: []`);
- up to 11 US-dump entries with `sharesInstall: "tnrp"`. `nimbus.exe` has `--game <ID>`, `--iso FILE` and `--rom FILE`, so each could pass `["--game", "GZ3E70", "--iso", "%ROM%"]`.

That direct launch is untested. A Budokai Tenkaichi 3 tile would be `alternativeTo: "bt3"` (Tenkaichi3Decomp is already in the catalog). The non-US five could only be reached through the launcher's own Library. I'm not proposing any of it now, so `entry.json` is `notAdded`.

**Couldn't verify:**
- what the closed-source code actually does with the browser preference files and the whole-PC search;
- what it sends to the lobby, relays and cloud;
- whether `psp_exe.bin.z` is decrypted with a key derived from your disc or one built into the exe;
- that these hand-built binaries match anything (there is no source);
- gameplay, or that it runs on Windows at all (14 of 16 games are marked unverified on Windows by the author).
