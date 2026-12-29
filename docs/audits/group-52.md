# Group 52 audit: Radar Wants (nightly run, 2026-12-29)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Shadow of the Colossus (Awakening of Mono) | **low-medium** | held | Four-day-old, single-contributor GPL C++ port of the PS2 game's own code, built, attested and uploaded by GitHub Actions (unsigned; digest matches, Defender clean), with no updater or telemetry in 1.0.0 and only a loopback test co-op layer; it ships disc-keyed encrypted game-over images and text and would need archive off, but it accepts only the European disc SCES-53326, so it is held (the US disc is already covered by sotc). |
| Skate 2 (ReXGlue Recomp) | **low-medium** | add (`skate2-recomp`) | Young one-author ReXGlue recompilation, hand-built and unsigned with no CI; no network, updater or telemetry of its own; needs one exact extracted default.xex revision (region not stated); exe is recompiled game code so archive is off; alternative to skate2. |
| Mario Party 1, 2 and 3 combined (Mario Party Trinity: Recompiled) | **low-medium** | add (`marioparty-trinity`) | AI-written GPL N64Recomp program by the n64hub team behind the single Mario Party ports that plays all three USA ROMs as one game; there is no CI, so every release is hand-uploaded, unsigned and unattested (digest matches, Defender clean); its update check asks before downloading and SHA-256-checks the archive, and stays off when RECOMPLAUNCHER_DATA is set (as the entry does); netplay (ntfy.sh, UPnP) is hidden behind MPNET_ONLINE=1 and its engine source wasn't in the checkout. |
| Final Fantasy X (FFX Recomp) | **low-medium** | held | Source-available ps2-native-recomp port that compiles the game on your PC from your own disc with a bundled LLVM-MinGW; ships no game code, and its once-a-day GitHub version check only shows a notice (update_check = off turns it off). Releases are hand-uploaded from a one-month-old account, the attestation output was empty and the launcher exe was never scanned. Held because only European (SCES-50490 to 50494) and Japanese International (SLPS-25088) discs work, not the USA SLUS-20312. |

---

## awakening-of-mono: awakening-of-mono/awakening-of-mono v1.0.0 (Shadow of the Colossus, PS2)

**Verdict: low-medium. Held.** The project looks clean. CI builds the releases from public GPL source, there is no updater or telemetry in 1.0.0, and the only network code is a co-op layer for local testing. It is held because it accepts **only the European disc, SCES-53326**. The README, `AGENTS.md` and the first-start docs all say the US disc (SCUS-97472) is refused, and the owner keeps US dumps only. The catalog already has this game as `sotc` (GenissonEmilio/ShadowOfTheColossusPC, US disc).

- **Who:**
  - The owner is the organisation `awakening-of-mono`, created 2026-12-18, with 2 public repositories and 7 followers.
  - The repository was created 2026-12-25, four days before this audit. It has 138 stars, 3 forks, a GPL-3.0 licence, and was last pushed 2026-12-29.
  - It has 36 commits on `main`, all from one contributor, `cylfox`. That is very few commits for "10,686 functions ported", so history was likely squashed before publishing.
  - The README states no AI use. `AGENTS.md` (also loaded by `CLAUDE.md`) sets rules for "people and coding tools", so coding agents were used.
  - It has a website, docs site, Discord, subreddit and GameBanana page. Its CI is strict: actions are pinned by hash, pip installs use `--require-hashes`, and a clang-format check runs.
- **Releases:**
  - There are six releases in four days: v1.0.0-rc.1, v1.0.0 (2026-12-25), then v1.1.0-rc.1 to rc.4 (to 2026-12-27). Only v1.0.0 is a full release.
  - Every asset was uploaded by `github-actions[bot]`. `release.yml` builds Windows, Linux and Android on a `v*` tag, writes `SHA256SUMS.txt`, makes a GitHub build-provenance attestation, then publishes. Manual runs only build test packages.
  - Picked asset: `awakening_of_mono-1.0.0-windows-x86_64.zip`, 237,020,898 bytes, SHA-256 `9ba1f820…850dc78`, equal to GitHub's digest. It has about 740 downloads.
  - The exe is not signed (the README says so). The `gh attestation verify` output was empty, so the attestation could not be confirmed here.
- **Package:** one top-level folder holding:
  - `awakening_of_mono.exe` (37 MB, NotSigned) and its `awakening_of_mono.pdb` (243 MB);
  - `README.txt`;
  - `assets\`: 4 achievement coin PNGs, encrypted game-over images (`gameover\*.bin`, about 170 MB) and encrypted text packs (`text\*.bin`), six OFL fonts with their licences, and licence files for every bundled library (SDL2, bgfx, imgui, Lua/sol2, mbedtls, libdatachannel/libjuice/usrsctp, monocypher, dav1d, libavif and others).

  It ships no DLLs and no third-party tools. It needs the VC++ 2015-2022 x64 runtime. Defender scanned the exe and found no threats.
- **Game code or assets:**
  - The exe is a function-by-function C++ port of the game's own code ("each function is read from the binary and ported"). Like other decomp-class ports, it carries the game's logic, so `archive: false` would apply.
  - The game-over images and text packs are XChaCha20-Poly1305 ciphertext. Each key is a BLAKE2b hash of a texture or block on the user's disc (`NICO.DAT`, `XAB`; see `tools/build_gameover_pack.py`).
  - The build script calls the images "approved PNGs". They are likely redrawn or upscaled versions of the game's own game-over backgrounds, and the text packs likely hold the game's subtitle text.
  - They can't be read without the PAL disc. Still, this is game-derived content shipped in encrypted form, while the README says the repository holds none of the disc's files. This was not counted as a red flag, but it backs `archive: false`.
- **Network:**
  - The exe imports `WS2_32`, `IPHLPAPI` and `bcrypt`, and bundles libdatachannel (WebRTC) and mbedtls. These serve online co-op, which at 1.0.0 is a development step only:
    - it starts only when `AOM_NET_HOST` or `AOM_NET_JOIN` is set;
    - it binds to `127.0.0.1`;
    - it swaps offers through files in a folder;
    - no signaling, STUN or TURN server is named in the source (`docs/online_protocol.md` says "nothing wired to the game").
  - The only URL in the source is `https://github.com`, for crash reports. After a crash the game asks at the next start. Only when you choose **Report** does it open the browser on a prefilled GitHub new-issue page. Options > General > Crash Reports = Off stops the prompt.
  - "Open in browser" uses `SDL_OpenURL`, or the default browser's command through `CreateProcessW`. The only other process launch is the Mods page's "Restart Now", which starts the same exe again.
  - It reads `SOFTWARE\Microsoft\Windows NT\CurrentVersion`, for the OS name in crash reports. It writes nothing to the registry.
  - 1.0.0 has no update check and no telemetry. From v1.1.0-rc.1 on, each release carries `update.json` and `update.json.sig`, so 1.1.0 likely adds a signed update check. Re-audit it when it ships.
  - Mods are Lua with full access to game memory and functions. The project warns that a mod can do harm.
- **Saves and settings:**
  - Everything lives in one data location: beside the exe when that folder is writable, otherwise `%APPDATA%\AwakeningOfMono\data`. `AOM_DATA_ROOT` overrides it.
  - It holds `aom_settings.ini`, `saves\` (co-op saves in `saves\coop`), `aom_records.ini`, `aom_achievements.ini`, `aom_skins.dat`, `aom_unlocks.ini`, `Reports\` (crash reports), `game_data\` (the imported disc data), `module_data.bin`, `characters\`, `texture_packs\`, `fonts\` and `mods\` with `mod_state.txt`.
  - First start: a screen asks for the `.iso` (**Choose file**), checks it and copies what it needs (4.6 GB free needed), then builds Mono. Next it asks for the language and the Control Style. `disc_dir` in `aom_settings.ini` can point at an extracted disc folder instead.
  - Neither a command-line option nor an env var for the ISO was found, so Recompendium couldn't hand the dump over.
- **Dump needed:** Shadow of the Colossus, PS2 **Europe SCES-53326**, as an `.iso`, or an extracted disc folder through `disc_dir`. The game checks the image and refuses the US and Japanese releases, the PS3 collection, demos, and damaged or modified images. No SHA-1 is published.
- **What would change the decision:** support for the US disc SCUS-97472. The project's own rules say no other release will be added, so this is unlikely. If added later, it would be `alternativeTo: sotc` (suggested slug `sotc-mono`), with the pitch: native C++ port with Mono as a playable character, split-screen co-op, Boss Rush, achievements and Lua mods. It would need `archive: false` and `preserve` of the data files beside the exe.

**Couldn't verify:**
- the build attestation (`gh attestation verify` gave no output);
- that a Release run on the `v1.0.0` tag built this zip (the recent runs list only shows later runs);
- what the encrypted game-over images and text packs contain;
- where `msdl.microsoft.com` comes from (a symbol-server string from a bundled library, not in the project's own source);
- the "Malware comments" workflow seen in recent runs, which is not in the tagged source;
- that the US disc is really refused at runtime (judged from the docs only);
- gameplay.

---

## skate2-recomp: christianortel/skate2-recompile-pc v0.1.1 (Skate 2, Xbox 360)

**Verdict: low-medium. Add as `skate2-recomp`.** Skate 2 is already in the catalog as `skate2` (skate6743's Rust rebuild), so this is an alternative entry. The code looks clean: no network code of its own, no updater and no telemetry. The risk comes from how young the project is. It has one author and 7 commits, the binaries are built by hand, and they can't be rebuilt without the game.

- **Who:** christianortel, an account from 2021-04 with 37 public repositories and 8 followers. The repository was created 2026-10-12 (the same day as both releases). It has 94 stars, 3 forks, 7 commits, all by the author, and an MIT licence for the new port code. The last push was 2026-12-27. The docs don't mention AI assistance.
- **Releases:** v0.1.0 and v0.1.1, both published 2026-10-12, not prereleases. Every asset was **uploaded by hand** by `christianortel`. The repository has no workflows and no Actions runs, and there's no attestation (`gh attestation verify` returns 404). Each release has a `SHA256SUMS.txt` and a `Runtime-Source` zip (the source for the patched ReXGlue runtime). The release notes say v0.1.1 only changes the launcher and packaging. The game exe and runtime DLLs are the same as in v0.1.0.
- **Package:** `Skate2-PC-v0.1.1-Windows-x64.zip`, 23,315,343 bytes, SHA-256 `55a1062c…a6bd270`, equal to GitHub's digest. It has no top-level folder and holds:
  - `skate2.exe` (62 MB, the recompiled game), `rexruntime.dll` and `rexgpu-xenos.dll` (the ReXGlue runtime and the Xenos-to-D3D12 GPU plugin);
  - `Launch Skate 2.exe` (176 KB), a small native launcher that only runs `powershell.exe -ExecutionPolicy Bypass -File scripts\Launch-Skate2.ps1` with a frame-rate option and a render-scale option. Its source is in `launcher/src/main.cpp`;
  - `scripts\` (the importer, the launch script and a read-only check of the VC++ runtime), six `.cmd` launch profiles, `Import Game Files.cmd`, and two `.url` shortcuts (Microsoft's vc_redist download and the issue form);
  - docs, `licenses\`, `package-manifest.json` (file hashes).
  
  Every exe and DLL is unsigned. There are no third-party exes and no VC++ runtime DLLs: the user installs Microsoft's VC++ x64 runtime, 14.44 or later. Defender scanned `skate2.exe` and `Launch Skate 2.exe` one at a time and found no threats.
- **Game code or assets:** `skate2.exe` is ReXGlue's C++ translation of the game's PowerPC `default.xex`. That is game-derived code, so **`archive: false`**. The public source leaves out the generated code ("Generated game code stays local"). No game data, screenshots or box art are in the package.
- **Network:** none of its own.
  - `rexruntime.dll` imports `WS2_32` and has Xbox `NetDll_*` and `Curl*Cache*` kernel exports. These are the Xenia-derived emulation of the console's network APIs, standard for ReXGlue. They have no URLs and no update check. The only URLs in the binaries are ImGui, FFmpeg, Xenia and DXC help links.
  - `CreateProcess` and `ShellExecuteW` are in the runtime (SDL/ImGui/ReXGlue). The project's own process launching is the launcher starting PowerShell, and the script starting `skate2.exe`.
  - There's no updater and no telemetry. The scripts download nothing. There are no registry writes, services or admin prompts.
  - No `env` setting is needed.
- **How Recompendium launches it:** the entry starts `skate2.exe` directly, not the PowerShell launcher.
  - `skate2.exe` reads `--game_data_root`. Without it, it uses `game\` beside the exe (`skate2_app.h` `OnConfigurePaths`). It applies the launcher's `rov` render path by itself.
  - The entry's `args` copy the launcher's default profile: synchronous shaders, the idle-clean sync fix, unlimited FPS and 2× render scale. The project warns that unlimited FPS without the sync settings can cause coloured stripes.
  - The dump folder goes over with `--game_data_root=%ROM%`, so nothing is copied. The project's importer would copy all 6.8 GB.
- **Saves and settings:** everything stays beside the exe. `userdata\` holds saves and the profile, `skate2.toml` holds the F4 settings, `cache\` holds shaders, and `logs\` holds logs and `logs\crashes\` (text report + minidump). The zip ships none of these, so updates leave them alone. They're still listed in `preserve`.
- **Dump needed:** an **extracted** Xbox 360 Skate 2 folder holding `default.xex` and `data\`. An ISO has to be extracted first. Title ID `4541087F`, media ID `6ADB5821`, executable version 0.0.0.2. `default.xex` must have SHA-256 `116ba3ee…4a588ae5`. The project's launcher and importer refuse any other revision. No title update is used. The project doesn't name a region.
- **Red flags in the project text:** none. No text tries to direct the audit.

**Couldn't verify:**
- that the hand-built binaries match the tagged source (no CI, and the generated code isn't public);
- which region(s) the required `default.xex` comes from, so whether a US disc matches;
- that Recompendium's folder detection picks up an extracted Skate 2 folder as an Xbox 360 dump;
- that `skate2.exe` started directly with these `args` behaves the same as the PowerShell launcher;
- gameplay (by the project's own account it has been tested on one PC only).

---

## marioparty-trinity: n64hub/mario-party-trinity-recomp v0.2.23 (Mario Party 1, 2 and 3 combined, N64)

**Verdict: low-medium. Add as `marioparty-trinity`.** It is a new entry, not an alternative. It is not another port of one game: it combines the three Mario Party recomps that are already in the catalog (`marioparty`, `marioparty2`, `marioparty3`) into one program, with MP3 as the base, and it needs all three ROMs. The source reads clean. The risk is provenance: a young organisation, AI-written code, and hand-built, unsigned releases. It also has more network code than its siblings: an update checker that asks before it does anything, and hidden netplay.

- **Who:** n64hub, a GitHub organisation created 2026-10-23, with 54 public repos and 11 followers. It is the same group and main maintainer (amazingalek) as the catalog's three Mario Party recomps and F-Zero X. The repo was created 2026-12-03. It has 205 stars, 3 forks, a GPL-3.0 licence and 2,916 commits on main: amazingalek 2,586, Fridolin86 322, Xarishark 7, KonataFB 1. The README says up front that "almost all of the code, documentation and tests" were written by AI agents (Claude), directed and play-tested by people. The repo has a `CLAUDE.md` with working rules for those agents. It is aimed at the project's own contributors, and nothing in it or the README addresses an auditor or launcher.
- **Releases:** releases come very often: the 8 newest (v0.2.16 to v0.2.23) came out between 2026-12-28 17:24 and 2026-12-29 14:46. None is a prerelease. Every asset was uploaded by hand by `amazingalek`. The repo has no CI at all: no Actions runs, and `CLAUDE.md` says "There is no CI". Builds are made on the maintainer's PC with the three ROMs (`tools/release.sh`), and `gh attestation verify` finds no attestation (HTTP 404). `MarioPartyTrinityRecompiled-v0.2.23-windows-x64.zip` is 36,509,144 bytes, SHA-256 `7d28b0f8…db8475f02f`, and it matches GitHub's digest. It had 10 downloads at audit time; earlier versions had up to about 100 each.
- **Package:** the zip has one top folder, `MarioPartyTrinityRecompiled-v0.2.23-windows-x64\`, holding:
  - `MarioPartyTrinityRecompiled.exe` (58 MB, unsigned);
  - `SDL2.dll` (unsigned) and `dxcompiler.dll` (unsigned);
  - `dxil.dll` (validly signed by Microsoft);
  - `recompcontrollerdb.txt`;
  - `assets\`: fonts (Chiaro, Noto Emoji, PromptFont with its OFL licence), SVG icons and one `.rcss`;
  - `recomplauncher.json`: a manifest for another launcher. It was read for reference only.

  Defender scanned the exe and found no threats. The DLLs have the same names and roles as the N64Recomp/RT64 set in the sibling entries. Their strings show nothing unusual: no network DLLs, and only Microsoft/LLVM/Khronos URLs.
- **Game code or assets:** the zip has no ROM, and no pictures, screenshots or box art. Like every N64Recomp port, the exe holds code recompiled from the three ROMs. The guest boards' maps, pictures and music are read from the user's ROMs while it runs. The few new pictures (Daisy and Waluigi Chance Time icons in `src/chance_art.h`) are described as drawn for the project. The catalog's other N64Recomp entries, including the three single Mario Party ports, keep the default `archive`, so this one does too.
- **Network:**
  - **Imports:** the exe imports `WINHTTP.dll` and `WS2_32.dll` (`getaddrinfo`), plus `CreateProcessW` and `ShellExecuteW`. It has no registry or service APIs.
  - **Update checker** (`src/updater.cpp`, `src/update_page.cpp`; the "Check for Updates" setting, on by default):
    - At each start it asks `api.github.com/repos/n64hub/mario-party-trinity-recomp/releases`. Nothing is downloaded until the player presses Update and Restart.
    - It then downloads only over HTTPS and only from this repo's releases. It takes only full releases with a higher version, and refuses a file whose SHA-256 differs from GitHub's listed digest. It also refuses links and paths that leave the folder.
    - Before swapping files it runs the new exe once with `--version` (that is the `CreateProcessW`). A failed swap is rolled back.
    - **Turning it off:** when `RECOMPLAUNCHER_DATA` is set, the program counts as started by a launcher (`Way::Launcher`). It then skips the start-up check, hides the setting and never installs; it only says to update in the launcher. The entry sets `RECOMPLAUNCHER_DATA` to the program's usual data folder.
  - **Netplay and ntfy.sh:** the exe contains `https://ntfy.sh` and a UPnP SOAP envelope, which means port mapping. These come from the netplay code in the shared `mario-party-engine`, a sub-submodule that was not in the source checkout. The Online menu is hidden unless `MPNET_ONLINE=1` is set (`src/launcher.cpp`, `runtime-patches/launcher.patch`, release notes v0.1.56). The entry does not set it.
  - **No telemetry:** there is no telemetry in this repo's source. The start watchdog (`src/start_watch.cpp`) only writes `stuck-start-*.txt`/`.dmp` files locally.
- **Saves and settings:** everything goes in `%LOCALAPPDATA%\MarioPartyTrinityRecompiled`. That folder is separate from the single games' folders and shares nothing with them. It holds:
  - the stored ROMs (`marioparty3.n64.us.1.0.z64`, `marioparty2.n64.us.1.0.z64`, `marioparty.n64.us.1.0.z64`);
  - `general.json`, `graphics.json` and `sound.json`;
  - `saves\` and the `*_*.txt` record files;
  - `mods\`;
  - logs and crash reports.

  `portable.txt` moves all of it beside the exe, and `RECOMPLAUNCHER_DATA` moves it to any folder. With the entry's `env`, nothing is written to the game folder, so `preserve` stays empty.
- **Dump needed:** all three games, USA only, each a 32 MiB ROM. The program checks each one by XXH3 and turns `.v64`/`.n64` into `.z64` order itself:
  - Mario Party (CLBE), SHA-1 `1159bd56730094bfc71be30113e1cfc8bacf34f3`;
  - Mario Party 2 (NMWE), SHA-1 `166eda1c05670d337e2c3f15a5db528ae1e5d6e3`;
  - Mario Party 3 (NMVE), SHA-1 `6beb80ff822b96bcf85dcdb512e8b2b7969d8259`.

  These are the same dumps as the three single entries. The entry copies each one to where Load ROMs would store it in the data folder (`src/launcher.cpp` `stored_path`). Start Game appears once all three are found.
- **Couldn't verify:**
  - that the hand-built exe matches the v0.2.23 tag (there is no CI build to compare);
  - the netplay engine's source, so not whether anything reaches ntfy.sh or opens UPnP when Online is hidden;
  - that SDL2 and the DXC DLLs are byte-identical to the sibling entries' copies;
  - running it, so not that `RECOMPLAUNCHER_DATA` keeps the stored-ROM paths exactly as read in the source, and not gameplay.

---

## ffx: Squall1904/ffx-recomp v1.0.16 (Final Fantasy X, PS2)

**Verdict: low-medium. Held.** It isn't in the catalog yet (no other Final Fantasy X entry). The code looks clean and the update check only reads a version name. It is held because it doesn't work with the USA disc: the README says "The USA version (SLUS-20312) does not work with this build". It needs a European disc (SCES-50490 to 50494) or the Japanese International (SLPS-25088). The verdict is low-medium because the account is one month old, the release zip was uploaded by hand, and the main launcher exe was never hashed or scanned.

- **Who:**
  - Squall1904 opened the account on 2026-11-29. It has 1 public repository and 5 followers.
  - The repository was created 2026-12-14. It has 235 stars, 12 forks and 30 commits on `main`: 27 by Squall1904 and 3 by Xarishark.
  - The licence is "Other": source-available, not open source. You may read, build and play it, and share the official download. Changed builds and commercial use need permission.
  - It is built on the MIT ps2-native-recomp engine.
  - I found no AI-assisted disclosure.
- **Releases:**
  - Eight releases in seven days (v1.0.9 on 2026-12-22 to v1.0.16 on 2026-12-28). None is a prerelease.
  - Every asset was uploaded by hand by `Squall1904`.
  - The `Release zip` workflow (`release.yml`, windows-2025) builds the zip on each `v*` tag and attests it. It only makes a draft release when the tag has none yet.
  - The v1.0.16 tag run succeeded, but it started two seconds after the release was published. So the published zip is the hand-uploaded one, not the CI artifact.
  - `gh attestation verify` printed nothing.
  - `ffx-recomp-1.0.16-windows-x64.zip`: 105,191,852 bytes, SHA-256 `e4fe621f…ef00b05`, equal to GitHub's digest. 581 downloads.
- **Package:** one top folder, `FFX Recomp\`. It holds:
  - `FFX Recomp.exe` (the launcher);
  - `bin\`: `eerecomp.exe` and `vurecomp.exe` (the translators, unsigned), `SDL2.dll` (unsigned), and `dxcompiler.dll` / `dxil.dll` (validly signed by Microsoft);
  - `compiler\`: LLVM-MinGW 20261117 (clang 23.1.6, unsigned). The workflow downloads it from mstorsjo's releases and checks its SHA-256;
  - `sdk\`: the engine's runtime library, headers and the game's disc addresses;
  - `assets\`: its own redrawn letters (OFL fonts), button icons, two Real-ESRGAN weight files (BSD-3), and text tables;
  - `games\ffx\`, `mods\`, README, LICENSE and THIRD-PARTY-NOTICES;
  - a `recomplauncher.json` manifest for another launcher (ignored).
  
  Defender scanned `ld.lld.exe`, `eerecomp.exe` and `vurecomp.exe` one at a time and found no threats.
- **Game code or assets:** none are bundled. The game's code is read from your disc and compiled on your PC the first time you play. The README says the download "holds no picture taken from the game": the help-page controller and the R1/R2 boxes are found on your disc. `archive` can stay at its default.
- **Network:**
  - `FFX Recomp.exe` links WinHTTP. In `launcher/launcher.cpp`, once a day when it opens (or when you click "Check for updates"), it sends a GET to `api.github.com/repos/Squall1904/ffx-recomp/releases/latest`.
  - It reads only the release name and shows "New version". Clicking that opens the releases page in the browser. It downloads and installs nothing.
  - `update_check = off` in `recompdata\launcher.ini` turns the check off (Advanced tab). No env var does it: `FFX_UPDATE_TEST` is for tests only.
  - The bundled Recomp Achievements library has WinHTTP code for RetroAchievements. I didn't see the runtime use it.
  - `eerecomp.exe` and `vurecomp.exe` import only KERNEL32, SHELL32 and the CRT. They have no network code.
  - The launcher starts the built `ps2run.exe` and the bundled compiler (CreateProcess). I saw no registry writes or services, and it doesn't ask for admin.
  - The Recomp Achievements licence asks launchers for written permission before they read its achievement channel. Recompendium would only launch the game.
- **Saves and settings:** everything goes in `recompdata\` beside the exe, or wherever `RECOMPLAUNCHER_DATA` points:
  - `savefiles\ffx.ps2` (the memory card), `ffx.backups`, `states\`, `keys.ini` (keys and options), `achievements.txt` and `logs\`;
  - `launcher.ini` (disc, 50/60 Hz, graphics API);
  - `build\` (`ps2run.exe`, about 540 MB per disc) and `cache\` (compiled effects, HD scenery, up to about 7 GB of HD films, copied Japanese voices).
  
  On first Play it builds the game from your disc. That takes a few minutes, needs about 2 GB free and a CPU with AVX2.
- **Dump needed:** a PS2 `.iso` of Final Fantasy X. Only these discs are accepted:
  - Europe: SCES-50490 English, CRC32 6d78a9ff, 4,598,169,600 bytes; also French, German, Italian and Spanish (SCES-50491 to 50494);
  - Japan International: SLPS-25088, CRC32 cf132e2c;
  - optional, for Japanese voices: SLPS-25050.
  
  The USA disc SLUS-20312 is rejected (exit code 2). The owner keeps US dumps only. It would be addable once SLUS-20312 is supported: the roms entry would then be `ext: ["iso"]` with that ID, and the setup would be `"FFX Recomp.exe" --prepare --program-only --game=<iso> --data <dir>`.
- **Couldn't verify:**
  - the main launcher exe: the script's file list (4,322 files) leaves out `FFX Recomp.exe` and the other top-level files, so it has no hash, signature check, Defender scan or strings. What I say about its network use comes only from the source;
  - that the hand-uploaded zip matches the CI build of the tag (the attestation output was empty);
  - that the bundled button PNGs are the project's own drawings;
  - gameplay.
