# Group 21 audit: ReLink, Pokemon Stadium, A Link Between Worlds, Mother 3, Contra, Power Rangers, Resident Evil, RE2 Claire, Midnight Club 3

Audited in parallel parts, one per batch of projects. Static analysis only: nothing downloaded was run or loaded. Each
part below keeps its own summary table and per-project sections.

Added to games.json: relink-s2, pokestadium, albw, contra, mmpr-movie, re1. Held (medium): mother3 (unchecked self-updater), re2-claire (unchecked toolchain download), mc3-redub (unchecked MSYS2 install into C:\msys64).

## Part: Group 21a audit: Project ReLink (OoT Switch 2), Kyujo (Pokémon Stadium), World Across (A Link Between Worlds)

Audited 2026-11-16. Static analysis only: I downloaded the release assets and read them (archive listings, hashes,
signatures, strings, text files compared with the tagged source). Nothing downloaded was run, loaded or installed.

| Slug | Project | Release | Risk | Your dump | Blocker |
|---|---|---|---|---|---|
| relink-s2 | pixl27/ProjectReLink | v0.7.8 | low-medium | **yes**: the same `.nup` your Hookshot tile uses | none (needs about 60 GB free while it builds) |
| pokestadium | clearmoon247/Kyujo | 0.1.0 | low-medium | **no**: yours is Europe Rev 1; the port needs USA v1.0 | needs the USA v1.0 ROM |
| albw | PaceTea/world-across | v0.1.4 | low-medium | **partly**: yours is the Europe dump, which works only through the US entry points it carries over (new in 0.1.4) | only the opening plays |

Proposed entries for all three are in `entries-21a.json`.

---

#### 1. relink-s2: pixl27/ProjectReLink v0.7.8 ("Ocarina of Time (Project ReLink)")

**Verdict: low-medium. You can add it.** It is a third static recompiler of the Switch 2 Ocarina of Time, after Hookshot and NX2navi. The code base comes from Hookshot through Longshot (GPL-3.0-or-later).
- **Provenance:** GitHub Actions builds every release from the tagged commit. All 776 source and tool files in the zip equal tag v0.7.8.
- **Hand-made parts:**
  - the **Python** part: the binaries are PSF-signed, but the pip wheels inside can't be checked;
  - the **cpm** part: Vulkan headers plus FFmpeg static libraries from a third-party build, linked into the game;
  - the **play profile**.

  The maintainer uploads these to the `builder-parts` release by hand, and CI bundles them as uploaded. Hookshot's builder has the same weakness.
- **Network:** the only call is an update check to `api.github.com` at game start, which the entry turns off. There is no telemetry.
- **Your dump:** your `.nup` fits.

**Release.** v0.7.8 (published 2026-11-16 05:12 UTC, not a prerelease). It is the 17th release since 2026-11-13, and a new one comes out several times a day. All three assets were uploaded by `github-actions[bot]`:
- `ProjectReLink-v0.7.8-Windows-x64.zip`: 318,591,975 bytes, SHA-256 `09fb5a14be6df5f5487fb7fdefde79a0c5db457b4b67d60b957df978880a3b8d` (equals GitHub's digest). It holds 11,732 files: ReLink.exe (the .NET 9 WPF launcher) and its runtime, `recomplauncher.json` at the root, and `tools\` with Python, llvm-mingw, the cpm headers and libraries, `nx2\` (lifter and build scripts), `host\`, `gpu\`, `third_party\`, `work\` (the play profile) and `version.txt` = `v0.7.8`.
- `ReLink-Setup.exe`: 113,152 bytes, SHA-256 `9926a250…6c873023`. The copy inside the zip is byte-identical.
- `relink-setup.txt`: 1,208 bytes. It lists six parts, each with a SHA-256, for the stand-alone setup.

**What it needs**
- **Dump:** The Legend of Zelda: Ocarina of Time (Switch 2), program `0400486024DEC000` with update v131072, build `e0f3ccfa` (`make_game.py` `BUILD_ID`). It takes a `.nup` or a folder with `exefs` and `romfs`, and no keys. This is exactly Hookshot's and NX2navi's requirement.
  - **Your `the ROM folder Legend of Zelda Ocarina of Time [0400486024DEC000][v131072].nup` (25,622,267,860 bytes) fits.** It is the file your `ootr-s2` tile already matches.
  - The builder checks the `.nup`'s own SHA-256 table of contents, so I did not hash the 25 GB file. No SHA pin is published.
- **Handover (from `recomplauncher.json` and `docs/releasing.md`):**
  1. `tools\python\python.exe -I tools\nx2\make_game.py --game <.nup> --out <install>\game --progress-lines` builds the game in 10 to 45 minutes. It needs about 60 GB free while it runs and keeps about 4 GB of objects under `%LOCALAPPDATA%\ReLink`, which it deletes at the end unless `RELINK_KEEP_BUILD_FILES=1`.
  2. Then it starts `game\bin\relink-game.exe`.
  3. After an update, `make_game.py --update <install>\game` rebuilds from the game files the folder keeps, so the `.nup` is not needed again.
- **The first game start** prepares shaders and pipelines (about 16 minutes on the author's PC). It does that again after a GPU driver update or a renderer change.
- **Where things live:** all in `game\`:
  - `user\save` (saves);
  - `relink_options.ini` (the in-game Insert/F1 menu);
  - `relink_env.txt` (switches);
  - `language.txt` (en-US by default);
  - `relink_log.txt`;
  - `mods\<name>\romfs` (mods);
  - `mods\00-dump-repair`, made automatically since 0.7.2.
- **Requirements:** Windows 10/11 x64, AVX2, Vulkan 1.3 with mesh shaders (RTX 20+, RX 6000+, Intel Arc; only NVIDIA was tested by the author), 16 GB RAM, 8 GB VRAM recommended.

**Provenance**
- `pixl27` ("One") is an account from **2017-12** with 52 public repos and 8 followers. The repo was created 2026-11-13 and has 333 stars, 17 forks and 70 open issues. Of its 109 commits, 104 are by pixl27, plus a handful from four others. There are no AI co-author trailers.
- **Licence:** GPL-3.0-or-later. NOTICE.md credits Hookshot (NotRexed), Longshot, Eden/suyu and TOTKPort's renderer.
- **CI:** the `Windows` workflow (run 43808293358) ran on tag `v0.7.8` → `02e606c`. Its actions are pinned by SHA. It builds `ReLink-Setup.exe` (from `launcher/setup/setup.c`, with llvm-mingw) and the .NET launcher, packs the parts, and its release job uploads the setup, the list and the RecompLauncher zip. The `vulkan` job also checks that the renderer compiles.
- **I verified:**
  - all 776 `.py/.c/.h/.cpp/.sh/...` files in the zip's `tools\nx2`, `host`, `gpu`, `scripts` and `tools` equal the tag after line-ending normalization;
  - `recomplauncher.json` equals the tag;
  - llvm-mingw is pulled by SHA-256 `552191b5…` = mstorsjo's official `20261104` digest.
- **Not built by CI:**
  - `ReLink-python-bd3464ba2b48.zip`: python.org's embeddable 3.12. Its binaries are PSF-signed and valid. Its site-packages hold capstone 5.0.9, lz4 4.4.5, numpy 2.5.4, unicorn 2.1.4 and zstandard 0.25.0; those wheels are unsigned and unchecked.
  - `ReLink-cpm-9465e0b00eb8.zip`: Vulkan-Headers v1.4.345, SPIRV-Headers, VMA v3.3.0, and **FFmpeg 9.0.2-av1-1 static libraries from Takoroka's ffmpeg-av1 build**, which are linked into the game.
  - `ReLink-profile-0f033f7a3154.zip` and `relink-seed.txt`: addresses, counts and pipeline hashes, no code.

  pixl27 uploaded all four by hand to the `builder-parts` prerelease (the profile 11 minutes before the tag). The tag's run used them through the `SEED_LIST` variable, so the zip carries them as uploaded.
- **third_party:** `amd_fidelityfx_vk.dll` is AMD-signed and valid, and the VC++ runtime is Microsoft-signed. `SDL2.dll`/`SDL3.dll` are unsigned; `release_parts.py` fetches them from libsdl-org's releases with a size and SHA-256 pin.
- `ReLink.exe` and `ReLink-Setup.exe` are unsigned. Issue #50 reports a VirusTotal ML hit (`Wacatac.B!ml`) on `ReLink.exe`, the WPF launcher, which this entry never runs.

**Network: everything it can contact**
1. **Game, at every start:** one HTTPS GET to `api.github.com/repos/pixl27/ProjectReLink/releases/latest` (`host/hos_update.c`, 2.5 s timeouts). Only when the folder's `relink_version.txt` names a different tag does it show a Yes/No/Cancel box.
   - Built this way, the folder has `version=v0.7.8` and no `builder=` line, so Yes only opens the releases page in your browser. Nothing is downloaded.
   - `RELINK_NO_UPDATE_CHECK=1` turns the check off, and the entry sets it.
2. **make_game.py:** no network, except `--fetch-ngx-sdk` (the NVIDIA DLSS option). That downloads NVIDIA's DLSS SDK files from `raw.githubusercontent.com/NVIDIA/DLSS/<pinned commit>`, each SHA-256 pinned. The entry never passes it.
3. **ReLink.exe and ReLink-Setup.exe** (not used by this entry):
   - the GitHub releases API, plus the parts it names from this repo's `builder-parts`, each SHA-256 checked;
   - the llvm-mingw zip from mstorsjo's releases;
   - a Discord invite link button;
   - desktop and Start-menu shortcuts.

   No telemetry. I found no Discord RPC, sockets or registry writes in the game's `host/`.

**What it installs:** nothing system-wide. No admin, no registry, no Defender exclusions. The build writes `%LOCALAPPDATA%\ReLink` (object cache and `build_times.json`) besides the game folder. Uninstall = delete both.

**Gameplay:** playable. The author measured 54 to 60 fps through Hyrule Field, Kakariko, the Market and the first dungeons on an RTX 3060 Ti. Boss fights and sessions over half an hour are untested by the author. The 70 open issues are mostly GPU problems:
- AMD and Intel crashes or hangs (RX 6600 start-up hang at pipeline compile, RX 570, Arc 140V);
- device-lost on some RTX 50 cards;
- shadow and texture artifacts;
- crashes at Lake Hylia and in water;
- high RAM and VRAM use.

It has features Hookshot lacks (item wheel, item cycling, FoV, a 30 fps smooth cap, a travel/teleport page in cheats). It has no ExeFS mods.

**Note:** the README advertises "Get it on RecompLauncher", meaning `recomplauncher.com`. That is a different product of the same name, and `recomplauncher.json` is its format, not this launcher's `games.json`. I only used it as documentation.

**Couldn't verify:**
- the pip wheels and the FFmpeg static libraries against their upstream builds;
- gameplay;
- that `make_game.py --update` keeps `user\` (the README says saves, settings and mods are kept).

---

#### 2. pokestadium: clearmoon247/Kyujo 0.1.0 ("Pokémon Stadium (Kyujo)")

**Verdict: low-medium. You can add it, but it can't play here: your dump is the European Rev 1 and Kyujo accepts only USA v1.0.** It is a native port of the Pokémon Stadium decompilation (team-hippodrome/pokestadium, pret). It is built on your PC from public source with a pinned llvm-mingw; the download holds no binaries at all.
- **Provenance:** the kit was zipped by hand from a private commit. It differs from the public tag in a handful of strings and a developer menu page.
- **Author:** an unnamed account with no other activity.

**Release.** 0.1.0 (tag `0.1.0`, published 2026-11-15 09:21 UTC) is the only release. One asset, uploaded by `clearmoon247`:
- `Kyujo-windows-x86_64.zip`: 614,154 bytes, SHA-256 `e42dc01c17718e2150cf8c1279dab68309b21a8ba7e8c78959550c07fe102aa3` (equals GitHub's digest).

The README and RELEASING.md call the asset `Kyujo-Setup-Windows.zip`; the real name differs. The zip is a setup kit with no binaries:
- `Setup.bat` and `setup\Setup.ps1` (434 lines);
- `setup\components.json`, `BUILD-INFO.txt` and `kit-files.sha256`;
- `README-SETUP.txt`;
- `app\` with the port's C sources, 40 patches for the decomp, the decomp file manifest and Python build tools.

**What it needs**
- **Dump: Pokémon Stadium (USA) v1.0 (`NPOE`), 33,554,432 bytes**, as `.z64`/`.n64`/`.v64` (the setup converts it to `.z64`).
  - `rom_tool.py` requires MD5 `ed1378bc12115f71209a77844965ba50`.
  - The game re-checks SHA-1 **`ed7bef5a306f88c0a6e96b15e71fee2ef32058f3`** (`host_rom.c`, from the decomp's `yamls/us/header.yaml`).
  - USA Rev 1/Rev 2, Japan and every European version are listed and refused.
- **Your dump:** `a ROM folder Stadium.z64` is header `NPOP`, version byte 1, MD5 `31ee2de8e65e30f5934c450dbaa924f0`, SHA-1 `9470f899ad0107677b7dfd24e1dd567723a5f84f`. That is **Pokémon Stadium (Europe) (Rev 1)**, which the kit's own table names and marks unusable. **Not owned in the right version.** (`Pokemon Stadium 2.z64` is a different game.)
- **Handover:** `powershell -NoProfile -ExecutionPolicy Bypass -File setup\Setup.ps1 -Rom <rom> -NoLaunch`, with no prompts once `-Rom` is given. The steps:
  1. It refuses a kit path over 100 characters.
  2. It downloads llvm-mingw 20240619 (142,797,010 bytes) and checks SHA-256 `810703594a7e…d265e7`. I downloaded the official zip from mstorsjo's release: **identical**.
  3. It downloads `team-hippodrome/pokestadium` at commit `8efced606b` as GitHub's archive zip and checks every needed file against `app\port\decomp-manifest.txt` (SHA-256 and size).
  4. It builds `work\build\kyujo.exe` (32-bit) with the kit's Python and clang, then checks the PE.
  5. It copies the exe to `Game\kyujo.exe`, writes `Game\kyujo.cfg` (`game_rom=<path>`) and makes `Play Kyujo.lnk` in the kit folder.

  About 0.6 GB while building; a few minutes.
- **Where things live:** `Game\kyujo.sav` (save), `Game\kyujo.cfg` (settings and ROM path), `Game\kyujo-log.txt`. Logs of the build are in `work\logs\`.

**Provenance**
- `clearmoon247` is an account from **2013-02** with 0 followers and 3 public repos: a 2016 PHP repo, `pokestadium0` (a fork of the decomp, 2026-11-01) and Kyujo. The repo was created 2026-11-15 and has 5 stars, 0 forks and 0 issues.
- **History:** one squashed "Initial commit" (= tag `0.1.0`, 294 files) by "Dan B. Cooper <noreply@example.invalid>", an obvious pseudonym. Then three README-credit edits by clearmoon247.
- **Licence:** GPL-3.0-only for the port. The decomp has no stated licence; the kit says the built exe must not be shared. I found no AI markers.
- **No CI** (`.github` has only issue templates). The release zip was uploaded by hand.
  - `BUILD-INFO.txt` says it was built 2026-11-14 21:41 -0500 from "port commit `b2f84605…`". That commit is not in the public history.
  - **Compared with tag `0.1.0`** (ignoring line endings and copyright lines): 136 of 146 kit files are identical. The kit's copyright lines read "Kyujo contributors", the tag's "Dan B. Cooper".
  - The 10 that differ: `host_main.c`, `host_audio.c`, `missing.c`, `host_window*.c`, `host_trace.c`, `platform.h`, `host_menu.c`, `build_shell.py` and `NOTICE.md`. The kit says "Kyujo" or "the supported game" where the tag names Pokémon Stadium, and it adds a "Move animation test" page to the in-game menu, which the tag keeps behind an environment variable. `Setup.ps1` differs only in the copyright line and a dialog title.
  - **Nothing in the differences touches files, network or processes.**

**Network:**
- **Setup only:** the two GitHub downloads above over HTTPS (`System.Net.WebClient`, 3 retries). Both are checked: the toolchain zip by SHA-256, the decomp per file against the manifest.
- **The game (`app\src`):** no network on Windows. The only sockets are AF_UNIX/X11/PulseAudio in the Linux-only files.
- **Windows API use:** `LoadLibrary` of winmm, xinput and user32 for timers, pads and message boxes. `CreateProcessA` only re-launches itself (`host_restart`).
- No updater, no telemetry.

**What it installs:** nothing system-wide. No admin, no registry, no Defender exclusions. `-ExecutionPolicy Bypass` applies only to that PowerShell process. Everything stays in the kit folder, plus a `.lnk` inside it.

**Gameplay:** the author says the whole game runs: menus, battles, Game Boy Tower with your own GB ROMs and saves, Transfer Pak, saves, a settings menu and pads.
- **Known issues:** small gaps in Game Boy Tower battle sound, an occasional black frame in battle camera cuts, slow loading.
- There are no issues or outside reports yet (30 downloads), and the Windows setup is called "new" in the notes.

**Couldn't verify:**
- the build itself (no USA dump, and I don't run things);
- gameplay;
- the identity behind the pseudonym;
- that the kit's private commit `b2f84605` matches anything public beyond the file comparison above.

---

#### 3. albw: PaceTea/world-across v0.1.4 ("A Link Between Worlds (World Across)")

**Verdict: low-medium on security, and very early as a game: only the opening plays.** It is a static recompiler of A Link Between Worlds (ARM11 → C) with its own 3DS kernel, GPU renderer and DSP mixer. The launcher builds `game.dll` from your dump with a bundled Python and GCC.
- **Network:** none at all.
- **Bundled toolchain:** Python and its runtime are PSF/Microsoft-signed; gcc, as and ld are signed by w64devkit's author.
- **Concerns:**
  - `WorldAcross.exe` and `SDL3.dll` are unsigned and uploaded by hand, with no CI;
  - the account is a year old and quiet;
  - all 9 commits are co-authored by Claude.

**Release.** v0.1.4 (published 2026-11-15 13:14 UTC) is the newest of five releases (0.1.0 to 0.1.4, all 2026-11-14/15), all uploaded by `PaceTea`:
- `World-Across-Windows.zip`: 32,376,581 bytes, SHA-256 `cf18efaa17802b5721f6f3af819f5975f64661feb2cb9fe8276bfd061757ab1d` (equals GitHub's digest).
- `World-Across-x86_64.AppImage`: 42,641,912 bytes (Linux, not inspected).

The zip has one top folder `World-Across-Windows\` with:
- `WorldAcross.exe` (577,038 bytes, unsigned) and `SDL3.dll` (3,821,568 bytes, unsigned, version 3.4.20);
- `fonts\` (Fira Sans), `licences\` (with SOURCES.txt), README.txt and LICENSE.txt;
- `kit\`:
  - `tools\` (extract_rom.py, find_functions.py, recompile.py);
  - `glue\`, `include\`, and `entries\` (US entry points);
  - `python\`: Python 3.14.10 embeddable plus capstone 5.0.9; `capstone.dll` is unsigned;
  - `gcc\`: w64devkit 2.11.0's GCC 16.2.0, as and ld.

**What it needs**
- **Dump:** a **decrypted** `.3ds`/`.cci` of A Link Between Worlds. Encrypted images are refused.
  - The builder knows `CTR-P-BZLE` (USA), `BZLP` (Europe), `BZLJ` and `BZLK`.
  - Only the US release has its own entry-point list. Since 0.1.4 other releases get the US list carried over by layout ("the European one, say"), which is less tested.
  - No hash is pinned.
- **Your dump:** `a ROM folder of Zelda, The - A Link Between Worlds (Europe) (En,Fr,De,Es,It) Decrypted.3ds` (748,580,864 bytes). That is the **European** release. Under the "US/English only" rule it is the English EU cart, and there is no USA dump. It should build, but the routes the author checks are US-only.
- **Handover:** `WorldAcross.exe <card.3ds>` (or `ALBW_ROM`). The path is remembered in `%APPDATA%\albw-port\card`. On Play, the launcher builds the game for that card once ("a few minutes", about 4 GB of RAM):
  1. `kit\python\python.exe -E -X utf8` runs extract, find-functions and recompile;
  2. `kit\gcc` compiles `%LOCALAPPDATA%\albw-port\build\game.dll`.

  If the game reaches untranslated code it stops, notes the address, and the next start rebuilds with it.
- **Where things live:**
  - `%APPDATA%\albw-port\settings` (launcher settings) and `card`;
  - `%APPDATA%\albw-port\saves\` (journaled save archives);
  - `%APPDATA%\albw-port\last-run.log`;
  - `%LOCALAPPDATA%\albw-port\build\` (game.dll, build.log).
- **Requirements:** Windows 10+ x64, and Vulkan for the GPU renderer (the CPU draws without it).

**Provenance**
- `PaceTea` is an account from **2025-10** with 1 follower and 3 public repos (a Docker exercise, `rom-cli`, this). The repo was created 2026-11-13 and has 1 star, 0 forks and 0 issues.
- **History:** 9 commits, all by PaceTea, **all with "Co-Authored-By: Claude Opus 5.5"**. Licence: MIT.
- **No CI;** the release assets were uploaded by hand.
- **Matches the tag:** the kit's `extract_rom.py`, `find_functions.py`, `recompile.py`, `albw_game_glue.c` and `entries\CTR-P-BZLE.txt/.starts` are byte-identical to tag v0.1.4 (`cc95144`).
- **Bundled binaries:**
  - signed by "Python Software Foundation": `python.exe`, `python3.dll`, `python314.dll`, `libffi-8.dll`, `_ctypes.pyd`;
  - signed by Microsoft: `vcruntime140*.dll`;
  - signed by "Christopher Wellons", the w64devkit author: `gcc.exe`, `cc1.exe`, `collect2.exe`, `as.exe`, `ld.exe`;
  - unsigned: `capstone.dll`, from the PyPI wheel (not checked).
- **SDL3.dll** is not byte-identical to SDL 3.4.20's official MinGW DLL (5,385,103 bytes). That fits `tools/make_windows_package.sh`, which strips it with `x86_64-w64-mingw32-strip`. I did not strip-and-compare.

**Binary.** `WorldAcross.exe` imports only kernel32/kernelbase, the UCRT `api-ms-win-crt-*` set, `SDL3.dll`, `libgcc_s_dw2-1.dll` and `game.dll` (loaded at run time). It has no ws2_32, WinHTTP, WinINet, shell32 or advapi32 (registry) imports. `CreateProcessA` (with `CREATE_NO_WINDOW`) runs only the kit's Python and gcc (`albw_platform.c`, `albw_builder.c`). The only URLs are manifest schema strings.

**Network:** none. There is no update check, telemetry or Discord. FSR 3 and DLSS are not in the Windows build.

**What it installs:** nothing system-wide. No admin, no registry, no Defender exclusions. It writes `%APPDATA%\albw-port` and `%LOCALAPPDATA%\albw-port`.

**Gameplay:** the README: "the opening is playable".
- **Works:** title, file select, name entry, Link's house, Gulley's dialogue, walking, the bottom-screen map, the item menu, saving at the weather vane and loading again.
- **Beyond that:** "Most of the game has never been played here". The game stops at untranslated code and the launcher rebuilds with the address on the next start, so progress means repeated stop/rebuild cycles.
- **Missing:** cube maps, DSP reverb and compressor, frame generation.
- There are no issues or outside reports (8 downloads of the Windows zip).

**Couldn't verify:**
- `WorldAcross.exe` against source (no reproducible build);
- `SDL3.dll` byte-for-byte after strip;
- the capstone wheel;
- that the European dump builds and runs;
- gameplay.

---

## Part: Group 21b audit: Mother 3 (Mother3PC), Contra Recompiled, Power Rangers: The Movie recomp

Static analysis only. I downloaded the Windows release assets, hashed them, listed and extracted them with
`C:\Windows\System32\tar.exe`, and read their strings. Nothing downloaded was run, loaded or installed. Your dumps
were only read and hashed, never copied.

| Project | Verdict | Dump owned | Entry |
| --- | --- | --- | --- |
| mother3: xXGhostPantsXx/Mother3PC v2.0.0 | **Medium** | Yes: English-patched ROM (exact), Japanese ROM (exact) and GBA BIOS | Not written |
| contra: gabbycat4/ContraRecomp v1.0.0 | **Low–medium** | Yes: `Contra.nes` (exact) | `contra` |
| mmpr-movie: emanuelcnjunior/Mighty-Morphin-Power-Rangers---The-Movie-Recomp v0.2.1 | **Low–medium** | Yes: `Mighty Morphin Power Rangers The Movie.smc` (exact once its header is stripped) | `mmpr-movie` |

All three are PolyForm Noncommercial and built on mstan's recompilers (gbarecomp, NESRecomp, SNESRecomp) and
recomp-ui. None installs anything system-wide, needs admin, adds Defender exclusions or writes the registry.

---

#### 1. mother3: xXGhostPantsXx/Mother3PC v2.0.0 ("MOTHER 3 Recomp")

**Verdict: medium. Don't add for now.** It's a continuation of josiahg2502-glitch's Mother3Recomp. What keeps it at
Medium:
- **An unchecked self-updater**, on by default. At every launcher start it reads a manifest from the repo's `main`
  branch. If you accept an update, it downloads an exe from whatever URL the manifest names. The only checks are that
  the file starts with `MZ` and is at least 500 KB. A hidden batch file then swaps it in and starts it. This is the
  same pattern that got SymphonyRecomp and others rated Medium.
- **A hand-built, unsigned 85 MB exe** packed from the author's own working folder. It can't be tied to the tag.
- **It ships game code.** The exe embeds the whole recompiled game (about 96,000 functions in 64 shards) and the
  recompiled GBA BIOS. The repo's own docs say generated code "stays private". The zip also ships a 1080p bezel
  rendered from the ROM.

I found nothing malicious. If you still want it, the original josiahg2502-glitch/Mother3Recomp v1.0.8 (127 stars,
no updater in that version as far as I know) would be the thing to audit instead.

**Release.** v2.0.0 (published 2026-11-15 23:12, not a prerelease) is the only release. Every asset was uploaded by
xXGhostPantsXx:
- `Mother3Recomp-Windows-x64.zip`: 36,308,862 bytes, SHA-256 `598b79b5121a13b28efab8b08635483124c61622677c1cc921cc75577eb2a741` (equals GitHub's digest).
- `Mother3Recomp-Linux-x86_64.zip`: 2,858,811 bytes.
- `Mother3Recomp-macOS.zip`: 23,784,334 bytes.
- `Mother3Recomp-Android.apk`: 51,962,384 bytes.
- `Mother3Recomp-iOS.ipa`: 21,184,681 bytes.

The Windows zip has one top folder, `Mother3Recomp-Windows-x64\`, which holds:
- `Mother3Recomp.exe` (85,011,986 bytes, unsigned, MinGW, not stripped), `mother3_bezel.dll` (an SDL dynamic-API
  hook for the bezel), `SDL2.dll`, and MinGW's `libgcc_s_seh-1.dll`, `libstdc++-6.dll` and `libwinpthread-1.dll`;
- `assets\` (fonts, launcher images, box art), `game.toml`, `LICENSE`, `CREDITS EDIT.md`, `Licenses\`;
- **the packager's own working files**:
  - `rom.cfg` and `bios.cfg`, which point at `C:\Users\<packager>\OneDrive\Desktop\Mother3PC_v2.0\...` (these fail
    on your PC and the game asks again);
  - `config.ini` (fullscreen, scale 6, widescreen, and a Discord client ID), `keybinds.ini`, `input.ini`, `update.ini`;
  - `recomp_coverage_A3UJ.json`, `recomp_master_misses_A3UJ.toml.frag`;
  - `recomp_cache\306fb887…\…\00000008_B05933FF_a.c` (a generated "self-heal overlay" stub);
  - `bezel_cache\m3_bezel_1080p.raw` (8.3 MB, rendered from the ROM: map and character sprites);
  - empty `bin\`, `rom\`, `saves\` and `diagnostics\replays\` folders.

**What it needs**
- **Dump: MOTHER 3 (Japan, game code `A3UJ`) with the English fan translation v1.3.** It accepts it two ways:
  - **Pre-patched (the native path):** English v1.3, SHA-1 `306fb8874533b0fd0796208faa8bed2db4ae77fb`, MD5 `78852690de6ef51af56883c3823ea0e1`.
    The exe's code was compiled from exactly this image (`game.toml [identity]`). The English + HQ Audio image
    (SHA-1 `4ffe71ce5c5e1e8d9be5fbd09968b60787169b21`) is also known.
  - **Japanese ROM plus patch:** the Japanese ROM, SHA-1 `4f0f493e12c2a8c61b2d809af03f7abf87a85776`, then the
    translation's UPS patch picked in the launcher. The patch isn't included. The patched result is saved in
    `mods\rom-patches`. Picking the Japanese ROM and answering Yes plays it untranslated. Other patches
    (Spanish and so on) run on the slower interpreter.
- **A retail GBA BIOS**, SHA-1 `300c20df6731a33952ded8c436f7f186d25d3492` (16 KiB). It's required: `[bios] hle = false`.
  The README says so too (the APK wrongly calls it optional).
- **Your dumps** in `a ROM folder` cover all of it:
  - `Mother 3 (Japan) English Patch.gba`: SHA-1 `306fb887…`. This is exactly the pre-patched English v1.3 the exe
    was built from. It's the file to use.
  - `Mother 3 (Japan).gba`: SHA-1 `4f0f493e…`, the exact Japanese ROM it expects.
  - `gba_bios.bin`: SHA-1 `300c20df…`, the right BIOS.

  Both ROM files report game code `A3UJ` (the patch keeps it), so an entry would have to match on SHA-1, not on ID.
- **Handover:** the first launch shows file pickers for the BIOS and the ROM, and remembers them in `bios.cfg` and
  `rom.cfg`. CI also uses `--rom`, `--bios`, `--no-launcher` and `--window`, but `--rom` skips the game's own
  launcher. The shipped `rom.cfg`, `bios.cfg` and `config.ini` would have to be deleted or kept from overwriting
  your choices.
- **Where things live:** all beside the exe: `saves\mother3_en_v13.sav` (flash save), `config.ini`, `keybinds.ini`,
  `input.ini`, `update.ini`, `mods\`. Signing in to Discord adds `discord_auth.ini` and `discord_session.ini`.

**Provenance**
- **Owner.** `xXGhostPantsXx`'s account was created 2020-10 but has 1 public repo and 2 followers. The repo was
  created 2026-11-13 and has 18 stars and 0 forks. Its history copies josiahg2502-glitch's (to v1.0.8 on 2026-10-28),
  then 20 commits by the owner on 2026-11-13 to 15, plus one macOS/iOS commit by another user.
- **AI.** The README says "AI was used to assist in the coding".
- **Base port.** josiahg2502-glitch's account was created 2026-10-09. Mother3Recomp has 127 stars, and v1.0.8 is
  hand-uploaded.
- **Licence.** `LICENSE` is PolyForm Noncommercial with "Copyright (c) 2026 Matthew Stanley" (gbarecomp's). The
  project states no licence of its own.
- **Not built by CI.** The only workflows are Linux-only and `workflow_dispatch`/PR-triggered, with one run ever.
  The release was uploaded by hand.
  - The exe is dated 2026-11-13 00:22 and reports build `2026.11.13-rc1`. Tag `v2.0.0` (`2c94bd64`) is two days
    later. So the binary can't be tied to the tagged source.
  - The exe's embedded paths are the packager's local tree (`C:/Users/<packager>/OneDrive/Desktop/Mother3PC_v2.0/...`).
  - Dependencies are pinned in `dependencies.lock.json`: gbarecomp `e353848c` plus a 3,527-line local patch,
    recomp-ui `41c88ffe` plus a patch, and rcheevos (Android only).
- **Third-party binaries in the repo, not the zip:** TinyCC (`overlay_toolchain\tcc\tcc.exe`, `libtcc.dll`). The
  runtime calls `tcc.exe` through `CreateProcess` to self-heal missed code. That fails quietly here because the zip
  has no `tcc.exe`.

**Binary.** `Mother3Recomp.exe` imports:
- WINHTTP (the updater and Discord OAuth);
- WS2_32 (the OAuth loopback callback);
- bcrypt, `CreateProcessA/W` (the update batch file and tcc), `ShellExecuteW` (opens the browser);
- SDL2, OpenGL, d2d1/DWrite (recomp-ui) and comdlg32.

It contains `gf_tfunc_08000000`… (about 96,000 `func_08xxxxxx` symbols), `recompiled_000.cpp`–`063`,
`dispatch_table.cpp` and `bios_recompiled`. That is the whole game and the BIOS, translated and compiled in.

**Network: everything it can contact**
1. **Updater** (`src/m3_updater.cpp`).
   - **When:** the shipped `update.ini` sets `manifest_url=https://raw.githubusercontent.com/xXGhostPantsXx/Mother3PC/refs/heads/main/manifest.txt`,
     so every launcher start fetches it (WinHTTP, redirects always followed).
   - **The prompt:** if `latest_version` > 2.0.0, Play first shows an update prompt. "Update" downloads `download_url`.
   - **The download:** any URL; plain HTTP isn't refused. It writes `Mother3Recomp.new.exe`. A hidden
     `cmd /c _apply_update.bat` then moves it over `Mother3Recomp.exe` and starts it.
   - **No hash or signature check.** Its only checks are the `MZ` header and a 500 KB minimum size.
   - **Today** the manifest says `latest_version=2.0.0`, `download_url=https://github.com`, so nothing is offered.
     But the `main` branch can change at any time, independently of releases.
   - **Turning it off:** clearing `manifest_url` in `update.ini`.
2. **Discord Rich Presence:** over the local Discord pipe (`\\.\pipe\discord-ipc-N`), on by default with client ID
   `1570322072373170177` from `config.ini`. It does nothing without a Discord client.
3. **Discord OAuth2 sign-in ("Playtester auth"):**
   - It runs only when you press Sign in, and only if `discord_auth.ini` has a `client_id`. The file is created
     empty, so it's **inert as shipped**.
   - When used, it listens on `127.0.0.1:48912` for the callback and talks to `discord.com` (scopes
     `identify guilds.members.read`).
   - It stores the access and refresh tokens in plain text in `discord_session.ini`.
   - `require_playtester=1` would gate Play behind a Discord role.
4. **Debug server:** gbarecomp's TCP debug server defaults to port 0 (off). This build sets
   `GBARECOMP_DEFAULT_DEBUG_PORT=19893`, but `tcp_port` still starts at 0, and the local patch doesn't touch it.
5. **RetroAchievements:** Android only, not in the Windows build.

**What it installs:** nothing outside its folder, no registry, no admin. The updater rewrites its own exe.

**Gameplay state:**
- The base port played through on desktop; its known issues are desktop F11 crashes and Android performance.
- v2.0.0 claims audio and refresh-rate fixes, widescreen, mouse controls and an updater.
- Its one issue (#1) is an Android "ROM SHA-1 mismatch" with a Japanese ROM that worked in earlier versions.
- v2.0.0 is a day old.

**Couldn't verify:** that the exe matches any public commit; gameplay; whether the bundled `rom.cfg`/`bios.cfg`
paths cause any error beyond a re-prompt; what any future manifest will point at.

---

#### 2. contra: gabbycat4/ContraRecomp v1.0.0 ("Contra Recompiled")

**Verdict: low–medium (provenance). Add it.** On the evidence alone this release would rate Low:
- GitHub Actions built it from the tag, and the release zip is **byte-identical to the Actions artifact**;
- the bundled SDL2 is the official build;
- the game has no HTTP code, no updater and no telemetry.

What keeps it at Low–medium:
- the account is seven weeks old and the repo a day old, with a burst of NES "recomp" repos in a week (part of the
  AI-driven R.A.I.D. community around nesrecomp);
- the engine is the author's own six-commit fork of mstan/nesrecomp;
- like every NES/SNES recomp, the exe contains Contra's translated program code, generated in CI from the author's
  ROM, which is stored as repo secrets.

**Release.** v1.0.0 (published 2026-11-15 09:59, not a prerelease) is the only release. Both assets were uploaded
by `github-actions[bot]`:
- `ContraRecomp-Windows-x64.zip`: 5,028,677 bytes, SHA-256 `3a673c6ecdf08311d705e2009253e29216e17b23a9a5f9a2fd7908bcfd7afecb`.
  This equals GitHub's digest **and the `ContraRecomp-Windows-x64` artifact of run 43701720438** (downloaded and hashed).
- `ContraRecomp-x86_64.AppImage`: 5,868,024 bytes.

The zip has one top folder, `ContraRecomp\`, which holds:
- `contrarecomp.exe` (5,609,472 bytes, SHA-256 `a6265950…c6ae658`, unsigned);
- `SDL2.dll` 2.30.0: SHA-256 `df6be1cd…`, the same as **libsdl-org's official `SDL2-2.30.0-win32-x64.zip`**
  and the copy vendored in nesrecomp;
- eight Microsoft-signed VC++ runtime DLLs;
- `assets\` (recomp-ui fonts and images), `README.txt`, `licenses\` (10 files).

`README.txt`, `LICENSE` and `NOTICE` equal the tag's files (apart from line endings).

**What it needs**
- **Dump: Contra (USA), NES, `.nes`.** The game checks SHA-256 `d41e28b1a33b3b6768e7c39c9fdfb1fda4b49940542d14085911fabd399e1ca9`
  of the data after the 16-byte iNES header, so the header can vary.
  - Your `a ROM folder` (131,088 bytes) matches it exactly.
  - Its whole-file SHA-1 is `c9ea66bb7cb30ad5343f1721b1d4d3219859319b`, with header `4E 45 53 1A 08 00 21 00…`.
    The entry uses that SHA-1, because the launcher hashes `.nes` files with the header. Another header falls back
    to name matching, and the game still checks the data.
- **Handover:**
  - The ROM can be the first argument, `contrarecomp.exe <rom>`. That's what the entry does (`provide.args`).
  - The game's recomp-ui launcher still opens first; press Play there.
  - It remembers the ROM in `rom.cfg`.
  - `NESRECOMP_NO_LAUNCHER=1`, or the launcher's own skip setting, goes straight in.
- **Where things live:** all beside the exe:
  - `config.ini` (every setting and binding, made on first run);
  - `rom.cfg`;
  - `saves\` (save states, `.cycstate`; Contra has no battery save).

  There's no log file. Crash and startup logs exist only in builds made with `NESRECOMP_STARTUP_DIAGNOSTICS`,
  which is off in CI.
- **Settings to know:** on a high-refresh monitor, set Pictures per second to 240 or 180 and VSync Off with
  FreeSync/G-Sync. VSync starts On.

**Provenance**
- **Owner.** `gabbycat4` (display name Gabbycat) has an account **created 2026-09-30**, 15 public repos and 0
  followers. Since 2026-11-09 those are mostly Wii controller hacks and NES recomps: DD2, BOS, NG2, Ninja Gaiden
  and Contra.
- **This repo** was created 2026-11-15 and has 3 stars and 1 fork.
- **History:** 9 commits in one day, by `salemkitty <salemkitty@localhost>`, with no co-author trailers.
- **Licence:** PolyForm Noncommercial 1.0.0.
- **CI:** `release.yml` runs on tag `v1.0.0` → `2b305115`. Run 43701720438 had three jobs:
  - **windows** (windows-2022, VS 2022): restores the ROM from 8 secrets and checks its SHA-256, then runs
    CMake/MSBuild. It deletes the ROM, fails if any `.nes` is in the package, and zips with 7z.
  - **linux:** builds the AppImage.
  - **release:** `gh release create` with the two artifacts.
- **Submodules at the tag:**
  - `nesrecomp` → **gabbycat4/nesrecomp `826fbbf0`**, a fork of mstan/nesrecomp. It's upstream `4f11ad15`
    (2026-11-09) plus 6 commits by the same author: in-between pictures, an emulation thread, window sizing, a
    VSync menu row and Linux core pinning.
  - `recomp-ui` → mstan/recomp-ui `3c641560`.
- The issue tracker has one open issue: an offer of a recomplauncher.com profile and badge.

**Binary.** `contrarecomp.exe` imports:
- WS2_32: the cycle host's TCP debug server;
- `CreateProcessW` and `ShellExecuteW`: tinyfiledialogs and "open folder";
- SDL2, OpenGL, d2d1/DWrite, comdlg32.

It has **no WinHTTP/WinINet**. The only URLs are documentation links (retcomm-toolchains, redumper, imgui) in recomp-ui's shared UI text. The netplay lobby and Discord sign-in strings are also recomp-ui UI text. NESRecomp's netplay (`NESRECOMP_ENABLE_NET`) is off by default, and Contra doesn't enable it.

**Network**
- **Loopback debug server only.** `cyc_tcp.c` binds `127.0.0.1`, and only when you pass `--tcp PORT`, set
  `NESRECOMP_CYC_TCP`, or a `debug.ini` sits beside the exe (port 4370). It can read and write RAM and save states,
  so don't create `debug.ini`.
- No updater, no telemetry, no Discord.

**What it installs:** nothing outside its folder, no registry, no admin.

**Gameplay state:**
- v1.0.0. The README describes the game as running cycle-accurate "exactly as on a NES, slowdown included".
- The commits record "Konami-code routes, 100% native on both routes" and a harvested full 2-player play-through.
- No player issues yet.

**Couldn't verify:** gameplay; the six fork commits beyond reading their titles and the network-relevant files;
that the CI build is reproducible (it needs the author's ROM secrets, though your ROM is the same data).

---

#### 3. mmpr-movie: emanuelcnjunior/Mighty-Morphin-Power-Rangers---The-Movie-Recomp v0.2.1

**Verdict: low–medium (provenance). Add it if you want the tile, with `archive: false`; expect an early build.**
In its favour:
- the exe has no HTTP code and no updater;
- it keeps everything in `%LOCALAPPDATA%\PowerRangersMovieRecomp`;
- v0.2.1 is the author's own clean-up after a flagged v0.2.0 installer. That installer ran the game hidden, and its
  exe carried a toolchain downloader and rebuild module. v0.2.1 removes both and ships no installer.

What keeps it from Low:
- it's **hand-built on the author's PC with no CI**;
- the exe **contains the game's recompiled code**;
- its framework submodule `emanuelcnjunior/snesrecomp-tmnt4` **returns 404** (private or deleted), so nobody can
  rebuild it;
- the zip's `LEIA-ME.txt` is older than the tag's;
- gameplay is only verified **to the title screen**.

**Release.** v0.2.1 (published 2026-11-16 14:57, not a prerelease) is the latest. v0.2.0's installer asset is gone
from the release. All files were uploaded by emanuelcnjunior:
- `Power-Rangers-The-Movie-PC-v0.2.1-Windows-x64.zip`: 4,585,854 bytes, SHA-256 `56d1963b0713188b60cd1586715547f75f4251df4dd5890a1787ebdfae9466d8`.
  This equals GitHub's digest, the `.sha256` sidecar and `SHA256SUMS.txt`.
- `….zip.sha256` and `SHA256SUMS.txt` (117 bytes each).

The zip has no top folder. It holds:
- `MightyMorphinPowerRangersTheMovieSNESRecomp.exe`: 11,610,624 bytes, SHA-256 `b7f89cf3…18b4a5`, unsigned. This
  matches the project's own `docs/security-audit.md`.
- three Microsoft-signed CRT DLLs;
- `assets\`, `licenses\` (20 files), `mods\preloaded\packages\.gitkeep`;
- `manifest.json` (per-file SHA-256s, consistent with the files);
- `recomplauncher.json` (equal to the tag's);
- `LEIA-ME.txt` (Portuguese).

**What it needs**
- **Dump: Mighty Morphin Power Rangers - The Movie (USA), SNES.** It must be 1,572,864 bytes, **with no copier
  header**: SHA-256 `c706b70097c679f6f0ced6f77a30620807d0b2555fc3c683c0ec2fc791176039`, SHA-1 `82fbe365bc96fe3f03c3eb12e1620910b15f01f9`, CRC32 `E3EF6201`.
  - The game checks the size and SHA-256 itself, and **refuses a headered file**.
  - Your `a ROM folder Morphin Power Rangers The Movie.smc` is 1,573,376 bytes (it has a
    512-byte header). With the header stripped it matches exactly.
  - Its whole-file SHA-1 is `a26514dd…`. The launcher's matcher strips the header first, so it matches `82fbe365…`.
- **Handover (retail Windows build):**
  - The game looks for a verified copy at `%LOCALAPPDATA%\PowerRangersMovieRecomp\Mighty Morphin Power Rangers - The Movie (USA).sfc`.
    If it's missing, it opens a file picker and imports what you pick there. `--import-rom <file>` does the import
    without a window (exit code 2 means the wrong ROM).
  - The entry uses `provide.copyTo` to that path. The launcher strips the header when copying to a `.sfc`, which
    matches the format the game wants.
  - On Play, the recomp-ui launcher opens first; `--no-launcher` skips it.
- **Where things live:** everything in `%LOCALAPPDATA%\PowerRangersMovieRecomp\`:
  - `config.ini` (written with its defaults on first run: fullscreen, VSync, keys F1/F2/F6/F10/F11);
  - `saves\` (5 save-state slots plus Quick Save; the USA cartridge has no battery save);
  - `hd-packs\`;
  - the imported ROM.

  `POWER_RANGERS_USER_DATA` moves it. Nothing is written beside the exe.

**Provenance**
- **Owner.** `emanuelcnjunior` (Emanuel Júnior) has an account created 2023-11-23, 17 repos and 1 follower. The repos
  are mostly Cypress test exercises, then since 2026-10 the recomps TMNT IV (7 stars) and Doom Troopers, plus a
  recomp-ui fork.
- **This repo** was created 2026-11-13 and has 0 stars and 0 forks. It has 10 commits, two of them with no linked
  GitHub user.
- **Licence:** PolyForm Noncommercial, "Copyright (c) 2026 Matthew Stanley" (the framework's).
- **No CI:** no workflows, and the Actions run count is 0. `installer/build.ps1` builds with VS 2022 on the author's
  PC (`-DPOWER_RANGERS_RETAIL_WINDOWS=ON -DSNESRECOMP_SETUP_HOST=OFF`), stages the files, checks a deny-list, and
  zips with `Compress-Archive`.
  - The exe's embedded paths are the author's tree (`C:\Users\<author>\Desktop\temp\…\build\_deps\sdl3-src\…`).
  - The ROM-derived code in `src/gen/` is git-ignored but compiled into the retail exe.
- **Submodules** (`framework_pins.txt`):
  - `snesrecomp` → `emanuelcnjunior/snesrecomp-tmnt4@8c5219b4`: **404**, not public;
  - `recomp-ui` → `emanuelcnjunior/recomp-ui@5aece1f2`: a public fork of RetroPortingToolKit/recomp-ui, "Add SNES
    quick save and load hotkeys".
- The zip's `LEIA-ME.txt` is the installer-era wording, while the tag's says RecompLauncher. So the zip was staged
  from a tree slightly older than the tag commit.

**Binary.** `MightyMorphinPowerRangersTheMovieSNESRecomp.exe` (MSVC, SDL 3.4.10 static) imports:
- WS2_32 and `CreateProcessA/W`: the project's own audit doc attributes these to "launcher/netplay infrastructure";
- `ShellExecuteW`, comdlg32, shell32, dbghelp;
- SDL3's usual DLL probes (d3d12, vulkan, the GameInput DLL, `steam_api64.dll` for the Steam controller).

It has **no WinHTTP/WinINet**. The netplay-lobby, "Generate & rebuild" and toolchain-download strings are recomp-ui's
shared UI. Without an HTTP library and without the excluded `snesrecomp_codegen_host.c`, the exe can't download
anything. CMake says "Netplay is not built into this target".

**Network:** none that I can find. There's no updater and no telemetry. I can't fully rule out a LAN/UDP path in the
private framework (the imports allow sockets), but nothing reaches it without the lobby, which isn't built in.

**What it installs:** no installer in v0.2.1, nothing system-wide, no registry, no admin. v0.2.0's Inno installer
was per-user (HKCU uninstall key) and is no longer published.

**Gameplay state:**
- Per the README, Windows x64 boots to the title screen with video, audio and keyboard working.
- `docs/test-report-v0.2.1.md` covers packaging only: 12 of 12 ROM-import tests and 4 of 4 CTests pass. It says
  in-app testing is still pending.
- **Whole-game compatibility is "not yet established".**
- The Select-as-HD-toggle fails on a DualShock 4 (use F6/F10).
- No issues filed.

**Couldn't verify:** the framework source (404); that the exe matches any source; gameplay past the title screen;
whether the WS2_32 import has any path you can reach.

---

#### Files

- Entries for the two low–medium projects: `entries-21b.json` (`contra`, `mmpr-movie`). Both validate against
  `src/shared/schema.ts` (`Game.safeParse`). `mmpr-movie` has `archive: false`. `contra` keeps the default, like the
  mstan SNES recomps already in `games.json`.
- Mother 3 is left out (Medium).

---

## Part: Group 21c audit: Resident Evil (REcomp), Resident Evil 2 Claire, Midnight Club 3 ReDUB

Audited 2026-11-16. Static analysis only: release assets were downloaded, hashed, listed and read (strings, PE imports, embedded archives), and nothing downloaded was run, loaded or installed. Your dumps were read and hashed in place and not copied anywhere.

| Slug | Project | Verdict | Your dump |
| --- | --- | --- | --- |
| re1 | jmingardi/REcomp v0.0.4 | **low-medium** (provenance) | **Yes**: `ps1\Resident Evil\Resident Evil.bin` is the exact image it pins |
| re2-claire | alexbeavs-ps1-ports/resident-evil-2-claire-recomp v0.1.0 | **medium** (first-run toolchain download) | **No**: your disc 2 is the original 1998 Claire disc (SLUS-00592), not Dual Shock Ver. (SLUS-00756) |
| mc3-redub | dea7hsmiless/Midnight-Club-3-ReDUB v0.1.1 | **medium** (hand-uploaded, installs MSYS2 system-wide) | **No**: your `xbox` folder holds only Halo |

Only re1 goes into `entries-21c.json`.

---

#### 1. re1: jmingardi/REcomp v0.0.4 ("Resident Evil Recompiled")

**Verdict: low-medium (provenance). You can add it. Your disc is the exact image it pins.** The release is built by GitHub Actions from the tagged commit. The game code compiled into it, however, comes from a **private** repository of generated C that nobody else can check. The exe has no outbound network code: netplay is compiled out, and the only socket use is a debug listener on 127.0.0.1 that is off by default. It's an early experimental build. The author has checked that it boots, reaches the title screen, starts a game as Jill, goes through the first door into the dining room, and opens the inventory. Full campaigns and memory-card save/load haven't been tested.

**Release.** Both releases are **prereleases**: v0.0.4 (latest) and v0.0.3. The workflow never marks a release "latest", so the entry needs `prerelease: true`.

v0.0.4 was built 2026-11-16 16:46 as a draft and published by hand at 18:13. Its assets, all uploaded by `github-actions[bot]`:
- `Resident-Evil-Recompiled-0.0.4-Windows-x64.zip`: 14,126,095 bytes, SHA-256 `bfa690de17461fa49c5ac27f71da8e24b70574ebcb396a75103d39e8ae893e14` (equals GitHub's digest and the `.sha256` file).
- `Resident-Evil-Recompiled-0.0.4-Windows-x64.zip.sha256`.
- `resident-evil-recomp-source-0.0.3-dev.zip`: 111,467 bytes, SHA-256 `3c15bdb5…cf5a0a`, plus its `.sha256`. The source version is deliberately separate from the package version.

The zip has one top-level folder, `Resident-Evil-Recompiled-0.0.4-Windows-x64\`; the installer already unwraps this. It holds:
- `Resident_Evil_Recompiled.exe`: 32,772,096 bytes, SHA-256 `b75d1e969ca8bf0497c351413081cf8a5bbed03481c15067d232bdb1980a60c5`, unsigned, `asInvoker`;
- the app-local VC++ runtime DLLs;
- `bios\openbios.bin` (MIT OpenBIOS);
- `game.toml` and `settings.toml`;
- `mods\bundled\*` (13 manifests);
- `assets\`, `licenses\`, `README.txt`;
- `release-manifest.json`, with SHA-256 of every payload file; the exe hash matches;
- an optional `Run Resident Evil.cmd`.

**What it needs**
- **Disc: Resident Evil (USA) PS1, SLUS-00170, single-track MODE2/2352, as .cue + .bin.** `game.toml` pins the data track:
  - size 680,379,504 bytes
  - SHA-1 `dddb34b5928925d8025e5a5bad9d200a0e4f09b7`
  - MD5 `2b591b7a746d751062b1acf0d622204b`
  - CRC-32 `133e3e0b`

  The README says it "currently accepts only the exact measured image revision". Director's Cut (SLUS-00551) and other regions aren't supported.
- **Your dump matches.** `a ROM folder Evil\Resident Evil.bin` is 680,379,504 bytes, SHA-1 `dddb34b5…0e4f09b7` and MD5 `2b591b7a…0622204b`, with boot file `SLUS_001.70`.
- **Your .cue is broken.** `Resident Evil.cue` says `FILE "Resident Evil (USA).bin"`, but the bin beside it is named `Resident Evil.bin`. Anything that opens the .cue, including this port's own disc picker, can't find the track.
  - The launcher's matcher still picks the **.bin** (serial match), so the entry passes the .bin with `--disc`. PSXRecomp accepts a bare .bin offline; its netplay text says only netplay needs the full .cue.
  - If the port refuses the bare .bin, fix the dump yourself: rename the bin to `Resident Evil (USA).bin`, or edit the cue's FILE line. I changed nothing.
- **BIOS: none needed.** The bundled OpenBIOS is used, and the README says no retail BIOS is required. Your SCPH-1001 (below) isn't needed.
- **Handover.** The exe started with no arguments opens the recomp-ui launcher; the author tested exactly that on the CI build. Its argument list includes `--disc`, `--game`, `--bios`, `--memcard-dir`, `--launcher` and `--no-launcher`. As with mmx4/mmx5 (same framework), `--disc <path>` should fill the launcher's Disc row; then press Play.
- **Where things live** (all beside the exe):
  - `settings.toml`, `keybinds.ini`, `input.ini`, `mods\state.toml`;
  - memory cards in `saves\` (`memcard_dir = "saves"`);
  - the optional `.cmd` writes `last-run.log`.
- **Requirements:** Windows x64 and OpenGL 3.3.

**Provenance**
- `jmingardi`: account from 2013-12, 3 public repos, 0 followers. The repo was created 2026-11-15 and has 0 stars, 0 forks, 0 issues and 10 commits, all by jmingardi.
- The docs read as agent-written: very long status and QA records.
- **Licence:** none for the project's own files ("has not yet been selected"). PSXRecomp is PolyForm Noncommercial 1.0.0, recomp-ui is MIT.
- **CI:** `Windows release pipeline` run 43909756566 (push to main, success) built from `d1132d79` = tag `v0.0.4`.
  - Actions are pinned to full SHAs.
  - The job checks out **`jmingardi/REcomp-build-inputs` (private)** with a read-only deploy key, at a commit and SHA-256 held in repo variables. That repo holds the generated C of the game and its overlays.
  - `PROJECT_STATUS.md` names the pinned bundle: commit `2fa1c61e…`, SHA-256 `76f9949e…`.
  - The job then compiles with PSXRecomp `b263b855` (RetroPortingToolKit/psxrecomp plus 4 local patches) and recomp-ui `3c641560`, runs 12 selected tests, and attaches the zip to a draft.
  - `release-manifest.json` records `source_base_commit d1132d79`.
- **Gap:** the translated game code can't be checked against anything public. It's derived from the disc, so the author keeps it private on purpose. It also means the exe contains game code, so builds stay out of git/LFS (`archive: false`).

**Binary**
- **Imports:**
  - WS2_32 by ordinal: socket, bind, listen, accept, recv, send, select, setsockopt, ioctlsocket and WSAStartup/Cleanup. **No connect, no sendto/recvfrom, no getaddrinfo.**
  - No WinHTTP or WinINet.
  - ADVAPI32: registry reads only (RegOpenKeyEx/RegQueryValueEx, SDL device lookup). No registry writes.
  - SETUPAPI (controllers), CreateProcessW/_popen (overlay compiler, see below), ShellExecuteW (opening links).
- **Strings:**
  - "This build has no netplay: it was built without the netplay library." The netplay UI strings are dead text.
  - `psxrecomp: debug server LISTENING on 127.0.0.1:%d`, behind the bundled `psx.integration.debug-server` mod (default off, port 4370). The README says "No debug server is built into the candidate".
  - The recomp-ui toolchain pages mention `github.com/TechnicallyComputers/retcomm-toolchains`, but the exe has **no curl.exe, api.github.com or PowerShell download command**. That's link text only.
  - The overlay JIT tier wants `tcc/tcc.exe` and `python/python.exe` beside the exe. The zip ships neither, so any uncovered overlay code stays interpreted ("overlay gaps -> interpreter"). The 12 declared overlays are compiled in.
- **System changes:** no updater, no telemetry (`PSX_FPS_TELEMETRY` is a local frame-time log), no installer, no admin, no Defender exclusions, no registry writes.

**Gameplay** (`qa/QA_REPORT_2026-11-15.md`, README):
- Checked: boot/FMV, title menu, Jill selection, the opening door, dining-room movement and camera cuts, inventory, keyboard rebinding, SDL virtual pads.
- Not verified: full campaigns, physical controllers on fresh PCs, and original memory-card save/load. CI doesn't play-test each build.
- Optional "60 FPS Motion" is experimental and off by default.
- No issues filed.

**Couldn't verify:** the private generated-code bundle; that a bare `.bin` passed with `--disc` is accepted by this build's disc check (the .cue route needs your cue fixed); gameplay past the first rooms.

---

#### 2. re2-claire: alexbeavs-ps1-ports/resident-evil-2-claire-recomp v0.1.0

**Verdict: medium. Don't add it yet. Your disc is the wrong version anyway.** The release zip is CI-built from the tag, and it carries no game code: it's a PSXRecomp "setup host". On first run, its Generate & rebuild wizard turns your disc into C and compiles the game on your PC. What keeps it at medium:
- To compile, the wizard runs `curl.exe` to download **`cmake-clang-v1-windows-x64.zip` (about 209 MB, compilers and a CPython) from `RetroPortingToolKit/RetroPorting-Toolchains` releases/latest**. That download is **neither pinned to a version nor checksummed**, and its contents then run on your PC.
- It installs that pack into a shared per-user cache, `%LOCALAPPDATA%\retcomm\toolchains\cmake-clang-v1\`, outside the game folder.
- The setup README also says "Install Python 3" (it looks for a system Python).
- The release has had no play test.

**Release.** v0.1.0 (2026-11-15 23:29, not a prerelease) is the only release.
- Uploaded by `github-actions[bot]`:
  - `resident-evil-2-claire-0.1.0-windows-x64.zip`: 47,746,644 bytes, SHA-256 `e79b42d4f2fabb6797e489a17c2ea5bbf7746678740b7b4adeaff8e6452ff4fb` (equals GitHub's digest and `SHA256SUMS.txt`);
  - zips for Linux, macOS arm64 and macOS x64.
- Added by hand by `Alexbeav`: `SHA256SUMS.txt` (440 bytes) and `RELEASE-MANIFEST.json` (3,686 bytes). The manifest records run 43774198233, source `db585503`, `native_setup: not_run`, and an "authority" line quoting chat approvals.
- The zip is flat (3,796 entries):
  - `Resident_Evil_2_Claire.exe`: 36,471,818 bytes, unsigned, `asInvoker`;
  - `psxrecomp\recompiler\build\psxrecomp-game.exe` and `psxrecomp-bios.exe`;
  - the full psxrecomp and recomp-ui source trees (`psxrecomp_cli.py` and tools);
  - `game.toml`, `mods\bundled`, an empty `cache\SLUS-00756\`, and `README-SETUP.txt`.

**What it needs**
- **Disc: Resident Evil 2 – Dual Shock Ver. (USA) (Disc 2), Claire, SLUS-00756, .cue with 2 tracks.** Track 1 is pinned:
  - size 671,284,320 bytes
  - SHA-1 `945edb866baa827d0d24ee08adbfd7bef76742a6`
  - MD5 `8fdd0878…a432248e`
  - CRC-32 `c1f62279`
  - `require_cue = true`, boot exe SHA-256 `1664e7c6…`

  Leon (SLUS-00748) is a separate repo, `resident-evil-2-recomp`, with separate saves.
- **Your RE2 dumps are the original 1998 release**, so neither fits:
  - `a ROM folder Evil 2 (Disc 1)\…` boots `SLUS_004.21` (Leon);
  - `…\Resident Evil 2 (Disc 2)\Resident Evil 2 (Disc 2) (Track 1).bin` (627,927,552 bytes) boots `SLUS_005.92` (Claire).
- **Your RE2 cues are broken too.** For example, the Disc 2 cue names `Resident Evil 2 (USA) (Disc 2) (Track 1).bin`, but the files are named `Resident Evil 2 (Disc 2) (Track N).bin`.
- **BIOS: retail SCPH-1001 required** (524,288 bytes, SHA-256 `71af94d1…1e99d3`). OpenBIOS is not used for this title. **You have it twice, and both match:**
  - `a ROM folder Fantasy 9\CSR\ps1 bios file\SCPH1001.BIN`
  - `a ROM folder`
- **First run:** run the exe, pick the disc and BIOS, then the wizard:
  1. generates the C;
  2. downloads or locates cmake/clang (system cmake/ninja on PATH also works, or `RETCOMM_TOOLCHAIN_DIR` / a local `cmake-clang-v1-*.zip`);
  3. builds `build-release\` with PGO and relaunches.

  `--diagnostic` and `--collect-diagnostics` exist.

**Provenance**
- `alexbeavs-ps1-ports` is an organisation created 2026-09-21: 134 repos (mass-produced "<game>-recomp" kits), 38 followers. Its maintainer `Alexbeav` has an account from 2014.
- The repo was created 2026-11-15 and has 3 commits, 0 stars and 0 issues. The README states "substantial AI assistance".
- `project-manifest.toml` says `status = "source_prepared_unqualified"` and `private_only = true`. `AGENTS.md` says not to publish "without Alex's later authorization and manual test". The manifest's chat quote is the stated approval.
- **Licence:** PolyForm Noncommercial 1.0.0.
- **CI:** `Release builds` (workflow_dispatch by Alexbeav) run 43774198233 on `db585503` = tag `v0.1.0`.
  - The Windows job uses MSYS2 MINGW64 (`msys2/setup-msys2@v2`, tag-pinned, not SHA).
  - Framework: Alexbeav's fork of psxrecomp at `578bd3b` ("pin I 0.1.23"; fork of RetroPortingToolKit/psxrecomp) and recomp-ui `5302f1f`.
  - SDL3 and the Linux Vulkan packages are SHA-256 pinned in the workflow.

**Binary and network**
- **Setup exe imports:**
  - WS2_32 listen-only, no connect;
  - no WinHTTP/WinINet;
  - registry reads only;
  - CreateProcess/_popen (curl, cmd, python, cmake, robocopy, `mklink /J`).
- **Downloads (from `psxrecomp\host\psxrecomp_codegen_host.c`, shipped in the zip):**
  - `curl.exe -fsSL https://api.github.com/repos/%s/releases/latest` (update check, 15 s cap);
  - `curl.exe -fsSL --retry 3 -o … https://github.com/RetroPortingToolKit/RetroPorting-Toolchains/releases/latest/download/cmake-clang-v1-windows-x64.zip`;
  - **no hash check** on the zip. It's extracted with tar, then `bin\cmake.exe --version` must pass.
  - `RETCOMM_TOOLCHAIN_SKIP_UPDATE` and `PSXRECOMP_TOOLCHAIN_READONLY` can turn this off.
  - That repo's assets are CI-built (`github-actions[bot]`). The current v1.0.14 zip has SHA-256 `28da9742…6d2b4d`, 209,497,009 bytes.
- **Dead netplay:** `ws://netplay.retcomm.net:8765` is in the strings, but `PSX_NETPLAY` is OFF in CMakeLists and there's no connect import.
- **System changes:** no Defender changes and no admin request. It writes outside its folder only to `%LOCALAPPDATA%\retcomm\toolchains`.
- The game exe built on your PC can't be inspected in advance.

**Gameplay:** "a build of this title … played every recorded route … to its end, without a crash. That check compares memory, not the picture, and is not a play test. No setup run and no play test was made from these exact packages." In short: unverified.

**Couldn't verify:** what the unpinned toolchain zip will contain on the day you run setup; the game exe it builds; gameplay; whether a Dual Shock disc 2 dump exists anywhere else on your PC (none in your ROM folders).

---

#### 3. mc3-redub: dea7hsmiless/Midnight-Club-3-ReDUB v0.1.1 ("Midnight Club 3: ReDUB")

**Verdict: medium. Don't add without your yes, and there's nothing to play it with anyway (no Remix dump).** The project is a Windows-focused repackage of laureladastra/mcdub3-nx (MIT, 122 stars) and sp00nznet/xboxrecomp. The source is public and the game is built on your PC, which is good. Against that:
- The download is a **hand-uploaded, unsigned .NET launcher** from a two-year-old account with 1 repo and 0 followers.
- The tags don't match the uploads.
- Its first build **installs MSYS2 system-wide into `C:\msys64`**. It downloads `msys2-base-x86_64-latest.sfx.exe` (latest, no checksum), runs `pacman -Syuu` twice, installs about 190 packages, and may edit `C:\msys64\etc\pacman.conf`.
- It also downloads SDL2 2.32.10 with no checksum.
- It runs its PowerShell scripts with `-ExecutionPolicy Bypass`.
- It creates a desktop shortcut.

**Release.** v0.1.1 (published 2026-11-15 06:54) is "latest"; v0.1.0 came out 2026-11-13. All assets were uploaded by `dea7hsmiless`:
- `ReDUB.Launcher.exe`: 9,427,456 bytes, SHA-256 `bcca13f43b6d2c402f90b76549d3455b5c9a02ac7caca98e3af476bfb64f743b`, unsigned .NET (`asInvoker`).
- `Midnight-Club-3-ReDUB-Linux-OpenGL-WIP-v0.2.1.tar.gz` (16,618,001 bytes) and `SHA256SUMS-v0.2.1.txt`. These were added to this release 15 hours later; the sums file covers only the Linux tarball.
- v0.1.0 had `ReDUB.Launcher.exe` (6,860,800 bytes) and `ReDUB-source-review.zip`.
- **Tags:** `v0.1.0` and `v0.1.1` both point to `6a180858` (2026-11-15 06:44). But v0.1.0's exe was uploaded 2026-11-13 19:24, before that commit existed, so the tag was moved.
- No release workflow exists. The CI workflows are upstream's Switch/Android builds.
- The 6 latest commits are web-UI "Add files via upload".

**What the launcher is.** A C# WinForms app (`.portable/Launcher.cs`, compiled with the .NET Framework `csc.exe`). Inside it is `ReDUB.Source.zip`, which I carved out: 618 files, dated 2026-11-14 22:44, with a `launcher-source-manifest.json` of SHA-256s. It unpacks the setup sources beside itself and starts `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .portable\Build.ps1`, hidden. The launcher's own strings contain no URLs.

`Build.ps1` then:
1. copies the extracted disc folder to `game-remix\`, or exports `MC3_SOURCE_ISO`;
2. installs MSYS2 to `C:\msys64` if missing (as above);
3. downloads SDL2;
4. lifts the XBE to C and compiles `work-remix\build-windows-x86_64\dist\mcdub3remix.exe` with MSYS2 clang;
5. makes desktop and library shortcuts.

The optional Vulkan/DLSS path fetches NVIDIA DLSS SDK files from `raw.githubusercontent.com/NVIDIA/DLSS/<pinned commit 9981c635>` with **per-file SHA-256 checks** (`tools/windows/dlss-sdk.json`).

`tools/windows/now_playing.ps1` reads and controls Windows media sessions (PC Music). No telemetry or updater was found.

**What it needs**
- **Dump: Midnight Club 3: DUB Edition Remix, original Xbox, USA or Europe**, as a full ISO/XISO or the extracted folder with `default.xbe`. `src/main.c` checks the whole `default.xbe` by FNV-1a 64:
  - USA `0xb9644e6610d2f14a`
  - EUR `0x4438fd3ef9473ce0`

  The non-Remix DUB Edition, PS2 and Switch dumps are refused.
- **Your dumps:** `a ROM folder` has only `Halo (USA).iso`, and `the ROM folder` has no Xbox folder. **No match.**
- **Also needed:** about an hour for the first build; MSYS2 (about 500 MB plus packages); OpenGL 3.3; internet.

**Provenance**
- `dea7hsmiless`: account from 2024-11, 1 public repo, 0 followers.
- The repo was created 2026-11-13 and has 4 stars. It isn't flagged as a fork, but its history merges upstream mcdub3-nx (laureladastra's commits).
- **Licence:** MIT.
- There are 3 open issues (Linux AppImage, 120 fps, a vibration to-do), with no bug reports.

**Gameplay:** Upstream mcdub3-nx is at v1.1.0, with real-time races. The README calls ReDUB's Windows build experimental, with a known unresolved GPU pushbuffer warning in long sessions, and says multiplayer and the full career are not validated.

**Couldn't verify:** that the launcher's embedded source equals the repo at the tag (the tag moved, and the zip is dated before the tagged commit); what the latest MSYS2 base and packages will be when it runs.

---

#### Your PS1 BIOS
- `a ROM folder Fantasy 9\CSR\ps1 bios file\SCPH1001.BIN` and `a ROM folder` both have SHA-256 `71af94d1e47a68c11e8fdb9f8368040601514a42a5a399cda48c7d3bff1e99d3`, which is retail SCPH-1001.
- re1 doesn't need either (it bundles OpenBIOS). re2-claire would.
