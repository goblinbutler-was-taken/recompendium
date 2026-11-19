# Group 20 audit: Pokemon White 2, OoT co-op, New Pokemon Snap, Fire Emblem Engage, Luigi's Mansion 3, Splatoon Raiders

Audited in parallel parts, one per batch of projects. Static analysis only: nothing downloaded was run or loaded. Each
part below keeps its own summary table and per-project sections.

Added to games.json: pw2, newsnap, feengage, lm3, splatraiders-s2. Not added: oot-mp-s2 (kept out by the owner after this audit).

### 1. pw2: danicenador/gen5-recomp v0.1.0

**Verdict: low (security). Add it if you want the tile, but nothing can play it yet on this PC: you have no White 2 dump and no MinGW gcc.** The release zip was built by GitHub Actions from the tagged commit, its docs match the tag, and neither the exe nor its source has any network code. As a game it is a day-old v0.1.0. White 2 plays from New Game past the first gym to Castelia City, saves and reloads. Some 3D effects are missing (fog, edge marking, shadow polygons).

**Release.** v0.1.0 (published 2026-11-14 22:32, not a prerelease) is the only release. Assets:
- `gen5-v0.1.0-windows-x64.zip`: 6,191,543 bytes, SHA-256 `6e99468b…5ca669` (equals GitHub's digest).
- `gen5-v0.1.0-windows-x64.zip.sha256`: holds the same hash.

The zip holds `gen5.exe` (18.8 MB, unsigned), `README.md`, two licence files and `docs\` (5 files).

**What it needs**
- **Dump: Pokémon White Version 2, English (game code `IRDO`).** That is the single "USA, Europe" cartridge. `gen5 inspect` sorts dumps three ways:
  - **supported:** English Black 2 (`IREO`) or White 2 (`IRDO`).
  - **experimental** (installs, untested): any other Gen V game or region, such as Black/White or Japanese `IRDJ`.
  - **refused:** everything else.

  There is no SHA-1 check. It reads the 4-byte game code and records the ROM's CRC-32. The author's dump is CRC-32 `95AB5437`, 536,870,912 bytes, revision 0, and every example uses it. I could not confirm the No-Intro SHA-1, so the entry matches on the game code.
- **Black 2 is supported too.** It shares White 2's code but is less tested. Another entry could cover it (`IREO`; install folder `pokemon-black-2\<crc>`).
- **Your dumps:** `a ROM folder` holds Black, Diamond, HeartGold, Platinum and Golden Sun: Dark Dawn. There is no White 2 or Black 2, and `the ROM folder` has no `.nds` files. Your **Pokemon Black** would install only as "experimental" (the README: "Black and White are analyzed but untested").
- **A C compiler.** `install` turns the game's ARM9 code into C and compiles `game.dll` with `gcc -O1 -fwrapv -fno-strict-aliasing`. The default is `gcc` on `PATH`; `--cc=<path>` picks another. **No compiler is bundled.** The docs suggest a portable WinLibs UCRT gcc or MSYS2 UCRT64. I found no gcc on this PC (no `C:\msys64`, nothing on PATH). The llvm-mingw in `recomps\hwaoi-s2\llvm\bin\x86_64-w64-mingw32-gcc.exe` would take the same flags, but upstream hasn't tested it and it belongs to another tile.
- **Handover (`docs/launcher.md`):**
  - `gen5 install <rom.nds> --data-dir=<dir> [--cc=…] [--json]` imports the ROM into `<dir>\pokemon-white-2\<crc32>\`. It keeps a copy as `rom.nds`, translates the code to C and builds `game.dll`. That takes about 200 s on 14 threads and about 1.2 GB.
  - `gen5 run <install>` plays.
  - After a gen5 update, `gen5 status` reports `outdated` and `gen5 update <install>` rebuilds only what changed. `run` does not refuse an outdated install.
- **Where things live:** in the install folder: `save.bin` (the 512 KiB cartridge save), `firmware.bin` (a generated stand-in DS firmware with settings and a Nintendo-range MAC, no real firmware), `pc-settings.json` and `recomp\build\*.log`. `GEN5_STATE_DIR` moves the save and firmware elsewhere, and `GEN5_SETTINGS_FILE` moves the settings. The game logs only to its console.
- **Requirements:** Windows 10+, D3D12 or Vulkan (wgpu), a MinGW-w64 gcc. `gen5.exe` is a console program, so a console window opens beside the game.

**Provenance**
- Owner `danicenador` (Daniel Cenador) has an account from 2022-11 with 12 repos and 0 followers. The repo was created 2026-11-14 and has 0 stars, 0 forks and one contributor.
- History runs from 2026-10-23 (90 commits), **48 of them co-authored by Claude**.
- Licence: MIT OR Apache-2.0.
- **CI:** the `Release` workflow (run 43638952811) ran on tag `v0.1.0` → `439ee1f`. It ran the tests and `cargo build --release --locked`, zipped the result, and uploaded it to a draft release as `github-actions[bot]` (the zip's uploader). The `.sha256` was re-uploaded by hand 4 minutes later, after a commit that only changed its line ending; it holds the zip's hash.
- No artifact is kept, and `Compress-Archive` is not reproducible, so I could not compare bytes with a rebuild.
- All 8 text files in the zip equal the tag's blobs.

**Binary.** `gen5.exe` is Rust on the windows-gnu target, unsigned and unpacked.
- Imports: graphics/input (wgpu, winit, gilrs), audio (cpal), a file dialog (rfd), and `CreateProcessW` (to run gcc).
- **Network:** it does import ws2_32 (from Rust's standard library or a dependency's code). However, the source has no `std::net`, sockets or HTTP, and no dependency has network code on Windows (tokio is only pulled in by `wasm-bindgen-futures`). The only URLs in the exe are wgpu/W3C/Khronos documentation links.
- It has no updater, no telemetry and no Discord.

**Game data:** none in the zip. Everything made from the ROM goes into the `--data-dir` install on your PC. The repo itself has `debug/checkpoints/white2/*` (the author's in-game saves plus the generated firmware stand-in). Those are not in the release.

**Couldn't verify:** gameplay; that llvm-mingw's gcc wrapper builds it; that `95AB5437` is the No-Intro dump.

---

### 2. oot-mp-s2: daurosk/oot-remake-multiplayer v0.11.1 ("OoT Co-op (Longshot)")

**Verdict: medium. Don't add without your yes.** It is online co-op (up to 4 players per the server limits; the README says 16) for the **Switch 2 Ocarina of Time**, built into **Longshot**. Longshot is Team MagicBean's continuation of Hookshot, on their own Forgejo. It is not Ship of Harkinian or the N64 game, and not NX2navi. It takes the same dump as your `ootr-s2` tile. The network code is unusually careful: a join password, encryption, signed punches, rate limits and fuzz tests. What keeps it at Medium:
- a **hand-built, unsigned DLL** loaded into the game, from an owner account created 2026-11-08;
- a ~35 GB game build pulled from a three-day-old third-party fork's infrastructure;
- a host that **opens a UDP port and asks the router (UPnP) to forward it**;
- a kit updater that defaults to "yes" after 10 seconds;
- docs that tell players to add the kit folder to Defender's exclusions when the antivirus removes something.

**What it is.** The release zip is a 4 MB "kit": batch and PowerShell scripts, Python tools, 19 patches for Longshot's source, `hookshot\hookshot_coop.dll` (the co-op module), `server\coop_server.exe`, and the VC++ runtime DLLs (Microsoft-signed). On first start, `Start OoT Co-op.bat` does the following:
1. downloads Longshot v3.0.0-rc.3's build tools and source;
2. applies the patches;
3. builds Longshot from your `.nup` into `<kit>\hookshot\game\` (10–45 min, 60 GB peak, about 37 GB kept);
4. copies the module beside `bin\longshot.exe`;
5. makes a "puppet pack" mod from your own game files (the other players' Link models).

Host and Join are in the game's pause menu (Multiplayer tab). The stage-1 emulator version (Fritchii/Lichii) was dropped after 0.10.1.

**Releases.**
- **v0.11.1** (2026-11-15 07:55) and v0.11.0 are the stable releases. v0.10.1 and v0.1.0-test10 are prereleases.
- `longshot-mirror-v3.0.0-rc.3/rc.4` are prereleases that mirror Longshot's tool zips.
- All assets are uploaded by daurosk. v0.11.1:
  - `oot-coop-v0.11.1-windows.zip`: 4,264,118 bytes, SHA-256 `a8534596…7b61b7a`. `oot-coop-v0.11.1.zip` is the same file under its old name.
  - `Update.bat`: SHA-256 `af264afa…ca1cb9`.
  - a Linux zip and `.sha256` files.

**What it needs**
- **Dump: Ocarina of Time (Switch 2), program `0400486024DEC000` with update v131072, main build `e0f3ccfa(f50065ae)`.** As a `.nup` (or romfs + exefs folders), no keys. This is exactly Hookshot's requirement; the module refuses other builds. **Your `a ROM folder Legend of Zelda Ocarina of Time [0400486024DEC000][v131072].nup` fits.** It does **not** use an existing Hookshot install. It builds its own Longshot, and its saves are separate (`hookshot\game\bin\user\save`). The first build offers to copy saves from a Longshot folder you point at.
- **Handover:** `hookshot-build.ps1 -Game <.nup>` (or a drag-and-drop prompt) writes the path to `hookshot\game-files.txt`. `-Longshot none` skips the one other prompt. After that, `Start OoT Co-op.bat` asks nothing in the normal case. It runs `start.ps1` → `play.ps1 -Hookshot`, which brings the co-op build up to date when the kit changed (a module copy takes seconds, a pin move rebuilds) and then starts `longshot.exe`.
- **Where things live** (all under the kit):
  - `hookshot\game\bin\`: `longshot.exe`, the module and `coop.ini`;
  - `hookshot\game\`: `user\` (saves), `longshot_options.ini`, `longshot_log.txt` and `mods\`. Longshot's `hos_paths.h` puts game files in the folder above `bin\` when `image.bin` is there. The kit's SETUP.md says `bin\user\save`, and its own log finder checks both, so the exact place needs confirming after a build;
  - `hookshot\work\`, `hookshot\tools\` (about 400 MB), `hookshot\downloads\`;
  - `coop-options.ini` and `logs\`;
  - outside the kit: `%LOCALAPPDATA%\OoT-Coop\kits.txt` (a list of kit folders).
- **Requirements:** 64-bit Windows, the VC++ 2015-2022 runtime, a mesh-shader GPU (RTX 20+, RX 6000+), 16 GB RAM, 60 GB free, a kit path of 80 characters or fewer, not in OneDrive. Every player needs the same kit release and their own copy of the game.

**Provenance**
- `daurosk` is an account **created 2026-11-08** (3 public repos, 24 followers). The repo was created the same day and has 180 stars and 19 forks. It has 2,113 commits by daurosk and 9 from four other contributors.
- GPL-3.0. It is openly made by AI agents: `AGENTS.md` ("You are an AI coding agent…"), and CONTRIBUTING describes the maintainer's "AI sessions" and review workers.
- **Scripts equal the source.** The kit's commit `8be150a3` is the parent of tag `v0.11.1` (`06034140`, a merge with no file changes). 66 of the kit's text files equal the tag's blobs. `play.ps1`, `start-server.ps1` and `start-server.cmd` differ only by the `@PORT@`→`27510` template substitution. `Update.bat` carries `update.ps1` verbatim. MANIFEST, VERSION and SOURCE are generated.
- **The binaries are hand-built.**
  - `VERSION.txt` says "built: 2026-11-14 22:24:42 -09:00". The Windows CI job builds and tests but uploads no artifact, and can run on the owner's own PC (`daurosk-pc` self-hosted runner).
  - `hookshot_coop.dll` (4.6 MB) and `coop_server.exe` are unsigned and can't be matched to source.
  - The `Release attest` workflow makes a Sigstore attestation of the zip **as published**. SECURITY.md itself says this "does not protect against someone with write access"; it is not build provenance.
- **Longshot** (`git.magicbean.dev/MagicBeanDev/Longshot`, Forgejo) was created 2026-11-12 and has 97 stars and 102 forks. Its description: "Continuation of Hookshot". The pin is v3.0.0-rc.3 = `0c74253d`; its source zip (SHA-256 `f8be930d…7cced573`) is pinned in `TOOLS.txt` and equals the mirror copy I downloaded.
- **Build tools** come from Longshot's `tools.lock`, whose SHA-256 `ec162218…` is pinned. Each tool is SHA-256 checked and tried from `git-cdn.magicbean.dev` (Cloudflare), then `git.magicbean.dev`, then upstream or NotRexed (now 404), then the co-op GitHub mirror.
  - **llvm-mingw 20261104** = mstorsjo's official zip (digest `552191b5…` matches GitHub's).
  - wgpu-native `a3b3d825…` and emsdk `b4c8fc47…` equal Hookshot builder parts I audited earlier (`docs/audits/hookshot.md`).
  - python `c0eb2e3f…`, cpm `4eeae3a8…` and third-party `f6fabdbd…` are Hookshot v2.1.0's hand-assembled parts (cpm with dav1d added). I did not re-verify them.
- **OOTRR 0.5.0** (REALAZK/ootrr, GPL-3.0, CI-built by `github-actions[bot]`) is downloaded during the build with its SHA-256 pinned (`14ca4fc2…`, which equals GitHub's digest). The game module runs it hidden (`CreateProcessW`, `CREATE_NO_WINDOW`) to make randomizer seeds.

**Binaries.**
- **`hookshot_coop.dll`** imports WS2_32 and IPHLPAPI (sockets, interface list), clipboard read/write, `GetAsyncKeyState`/`GetForegroundWindow` (push-to-talk only while the game has focus), `CreateProcessW` (OOTRR), `BCryptGenRandom`, and `GetUserNameW`/`GetComputerNameW`. The source (`coop_pause_files.cpp`) uses the last two only to make sure your co-op name is **never** your Windows or PC name. Its embedded hosts are `stun.l.google.com:19302`, `stun.cloudflare.com:3478` and SSDP `239.255.255.250` (UPnP); there are no URLs.
- **`coop_server.exe`** has the same network imports plus the relay and STUN options.
- No WinHTTP/WinINet in either, so the game module makes no HTTPS calls.

**Network: everything it can contact**
1. **Kit update check** (every start unless `-NoUpdate`): one GitHub API call for this repo's releases (15 s cap). With `auto_update = ask` (the default), **the update installs by itself if nobody presses a key in 10 s**. It downloads only from this repo's releases over HTTPS and checks the `.sha256`. With `gh` installed and signed in (it is on this PC), it also checks the attestation using the installed kit's own `verify_kit.ps1`. With the launcher's `-NoUpdate`, none of this runs.
2. **Build downloads** (first build, a pin move, or when OOTRR is missing):
   - about 400 MB of tools and the Longshot source from git-cdn/git.magicbean.dev (GitHub mirror fallback);
   - the OOTRR zip from GitHub.

   Everything is SHA-256 pinned, with retries via Invoke-WebRequest, then `curl.exe`.
3. **Longshot itself:** Discord Rich Presence over the local Discord pipe (on by default, idle without a Discord client). No update check or telemetry in the runtime. Its "Save my pipeline list" only writes a zip for you to attach.
4. **Co-op is off until you press Host or Join in the game.** There are no accounts and no central server; nothing is run by the project except the Discord invite link.
   - **Host:** the game runs the co-op server inside `longshot.exe` on **UDP 27510 on every interface** (`server_bind` narrows it, `server_allow` lists who may join). Windows Firewall will ask.
   - By default it also **asks the router via UPnP (and PCP) to forward 27510** with a 10-minute renewed lease, removed on stop (`upnp = no` turns this off).
   - It **asks Google's or Cloudflare's STUN server for your public IP** (`invite = no` turns this off).
   - It **puts an invite code with your public IP, port and the join password on the clipboard**.
   - When a guest's direct connection fails, the host sends a few hole-punch packets, only toward the address in an answer code you paste. Punches are HMAC-signed and expire after 60 s.
   - The `start-server.cmd` path (not the in-game one) also asks `api.ipify.org` for your IP (`public_address_lookup = no` turns this off).
   - **Join:** connects out to the host (or through a local join-helper `coop_server.exe`). It opens no port.
   - **Relay:** off unless `relay =` is set.
   - **Opening the Join page reads the clipboard** and pre-fills it only if the text looks like an invite code.
5. **Encryption:** every session needs a password (random, 100 bits, unless set). The password never crosses the wire; the client answers a challenge, and 5 wrong tries mean a lockout. After that, the traffic is X25519 + XChaCha20-Poly1305 (Monocypher) with replay protection, and there is no plain mode. Anyone holding the code can join and read the session.
6. **The server's limits:**
   - per-player rate limits;
   - every field bounds-checked, and the readers fuzz-tested;
   - no message names an address, file, command or format string;
   - at most 4 players;
   - names with invisible or right-to-left characters are refused.
7. **What other players get:**
   - your IP (it's peer-to-peer), co-op name (random by default), position, pose and gear;
   - item, flag and dungeon progress, and chat;
   - **voice only if you turn it on** (off by default; then open mic or push-to-talk V through Longshot's chosen microphone);
   - the list of mods that differ.

   **The host's save overwrites guests' shared progress** (in a separate co-op save folder). PvP is off by default.
- **Nothing changes the firewall or system settings.** The netsh commands are only printed for you to run. The kit only removes the download mark from its own files (`Unblock-File`). SETUP.md, however, tells players to add the kit folder to **Defender exclusions** when something is removed. Don't.

**Fit beside Hookshot.** It plays the same game from the same dump, so `"alternativeTo": "ootr-s2"` works like `nx2navi-s2`. It never touches `%USERPROFILE%\Games\Hookshot`.

The launcher runs `.bat` files hidden. That is fine for normal starts: no prompts once `game-files.txt` and `longshot-folder.txt` exist, and a hidden "yes" is the right answer to its rebuild question. The proposed entry therefore does the following:
- runs the first build as a ROM `provide.setup` through a **visible** `powershell.exe` (`hookshot-build.ps1 -Game %ROM% -Longshot none`), so its 10–45 minutes show;
- plays through `Start OoT Co-op.bat -NoUpdate`, so the launcher, not the kit, does updates, and the next start re-applies the new module or patches by itself.

The downsides:
- a rebuild after a Sync that moved the Longshot pin runs in a hidden window (minutes, up to 45);
- the launcher sees the batch file exit as soon as the game starts.

**Game data:** none in the kit (`check_content.py` in CI; I found none). The build, the puppet pack and the OOTRR seeds are made on your PC under the kit folder (`recomps\` is git-ignored). The entry keeps the default `archive`.

**Couldn't verify:** the DLL and server against source; Longshot's python/cpm/third-party parts; gameplay; whether the 4-player server limit or the README's 16 is current.

**Also found:**
- **`NotRexed/Hookshot` on GitHub is gone (404, and so is the `NotRexed` user).** Hookshot moved to `git.notrexed.dev/Hookshot/Hookshot` (Forgejo, v2.3.1 on 2026-11-15, still with `HookshotBuilder.exe`). The `ootr-s2` entry can no longer update until it gets `"source": {"forgejo": "https://git.notrexed.dev"}` and `repo: "Hookshot/Hookshot"`.
- Longshot itself has releases (`LongshotBuilder-<v>-windows-x64.zip`, nightlies, rc tags) and ships a `recomplauncher.json` manifest. It could be another `ootr-s2` alternative, after its own audit.

---

### Group 20b: newsnap (vs NewSnapRecomp), feengage, lm3, splatraiders-s2 (Switch 2)

Audited 2026-11-15. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`, one folder per game. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts. All four projects are between two and five days old.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| newsnap | **Low–medium** (hand-built prebuilt runtime objects; CLI-only build) | by hand, no CI | no (.NET runtime Microsoft-signed) | launcher: GitHub release check once a day (can be turned off); vendor upscaler and HD-texture model downloads after you accept their licences | yes: on click, Ed25519-signed | written; **chosen over NewSnapRecomp** |
| (rival) NewSnapRecomp | **Medium** (sends your `gh` token; hand-built PyInstaller launcher and hactool) | by hand, no release CI | no | launcher: GitHub API on start, **with your GitHub CLI token** | yes | not written |
| feengage | **Low–medium** (hand-uploaded; prebuilt runtime exe) | by hand, no CI | no | launcher: GitHub release list at every open (no switch) | yes: on click, SHA-256 from the same release | written |
| lm3 | **Low** | GitHub Actions from the tag (zip = artifact) | no | launcher: GitHub latest release at every start via `curl` (no switch); game loopback only | yes: on click, GitHub digest | written |
| splatraiders-s2 | **Low–medium** (CI-built now, but earlier releases were hand-uploaded) | GitHub Actions from the tag (zip = artifact) for v0.1.4 | no | setup window: GitHub latest release (off with `DKB_NO_UPDATE_CHECK=1`); game none | no (notify only) | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any download or extracted folder (the four releases, the rival's zip and build kit, the two CI artifacts and the reference downloads).

**The user's dumps.** None of the four games is among the dump names: `the ROM folder` has no New Pokémon Snap, Fire Emblem Engage (only Fortune's Weave), Luigi's Mansion 3 or Splatoon Raiders folder, and `a ROM folder` and `\switch2` hold none of them either. `E:\…\switch\prod.keys` exists (useful for Engage and for extracting Snap), but no firmware folder appears anywhere in the ROM folders, which Engage requires.

---

### 1. newsnap: finalpantasy/new-poke-snap-switch-recomp v1.0.0

**Verdict: low–medium. Add it if a command-line-only build is acceptable; otherwise wait.** It is the better-behaved of the two New Pokémon Snap ports: every download it makes is asked for and SHA-256-pinned, updates are Ed25519-signed, and nothing touches your accounts. What keeps it from Low is that the whole runtime (game host, NVN-to-Vulkan, the launcher window) ships as hand-built object files that can't be tied to the source, and the release isn't CI-built. As a launcher entry it is awkward: there is no setup window, so the build is four terminal commands that need a Python 3 and Visual Studio Build Tools 2022 installed by you, and you extract the game files yourself.

**Releases.** One release, v1.0.0 (2026-11-15 17:24), uploaded by finalpantasy: `SnapRecomp-Builder-v1.0.0-win-x64.zip` (45,883,197 bytes, SHA-256 `9eb828e2…5c4b`, equal to GitHub's digest) and its Ed25519 signature `.zip.sig` (287 bytes). The tag `v1.0.0` is commit `ac8464a`.

**What it needs**
- **New Pokémon Snap (title `0100F4300BF2C000`) at 2.0.1 (v262144)**, the base game with update 2.0.1 (`0100F4300BF2C800`) applied. `builder\versions.json` pins main's build ID `DDB900FF…` (shared by 2.0.0 and 2.0.1) and the SHA-256 of the decompressed code of `main` (`98a8aec5…`) and `sdk` (`5cb178e1…`), plus the RomFS: 3,310 files, 7,316,024,056 bytes, a listing hash and 14 sentinel files. A base-only RomFS or an older module is refused before anything slow.
- **Input:** the ExeFS `main` and `sdk` NSO files (compressed or not) and the patched RomFS as a folder. **You extract them yourself**: no NSP/XCI reading, no keys. One worldwide title, so a US dump fits.
- **Handover:** none the launcher can do. `python builder\snap_builder.py check …`, `fetch llvm ghidra switch_loader jdk`, `pyenv`, then `build --main … --sdk … --romfs … --work work`. The build converts the NSOs to ELF, runs Ghidra headless for the function lists (about 13–30 min, 12 GB heap), lifts to C (`recomp/snap_gen.py`), compiles with the fetched LLVM 23.1.5, links with the prebuilt objects and the Windows SDK libraries from VS Build Tools, then smoke-tests: it starts the game hidden and waits for the title screen before switching `work\out\`. Then `work\out\SnapRecomp.exe` is its own small launcher (Play, game folder, saves, upscalers, HD textures, updates); `config.json` beside it records the RomFS folder, which must stay where it is.
- **Where things live:** saves and per-profile `settings.cfg` in `%APPDATA%\SnapRecomp\profiles\` (5 generations of backups), mods in `%APPDATA%\SnapRecomp\mods\`, `input.json`/`window.json` in `%APPDATA%\SnapRecomp\`, tools, a cache of function lists and generated C (under 1 GiB), the shader cache (`nvn_cache`) and logs in `%LOCALAPPDATA%\SnapRecomp\`.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3, Python 3 and VS Build Tools 2022, 16 GB RAM for the Ghidra step, about 13 GB free. Status by its README: "early playable"; all 14 courses ride to the end and photos are scored and saved, but only in scripted runs on a hidden desktop. No human play-through.

**Provenance**
- Owner `finalpantasy` ("Final Pantasy"): account from 2026-05-31, 29 public repos, 0 followers; bio: building tools and native PC recomps with AI. The repo was created 2026-11-11, MIT, 7 stars, 0 forks, no issues. 37 commits, all by finalpantasy and **all carrying an AI co-author trailer**; `AGENTS.md` holds the project's state. The lifter and CPU runtime adapt TotK Recomp and LAS Recomp (MIT); the shader translator is Ryujinx's.
- **No CI** (no workflows). The zip was uploaded by hand.

**What's in the zip** (435 files, 103 MB unpacked)
- `builder\` (Python, 32 files), `recomp\` and `scripts\` (18 files including three Ghidra `.java` scripts): **all 60 shared files equal the v1.0.0 tag** (CRLF aside); `prebuilt\include\cpu.h`/`simd.h` equal `runtime\` in the tag. The two differing READMEs are the release's own copies.
- `prebuilt\obj\` (96 `.obj`, compiled with clang/MSVC ABI): the whole host and runtime, including the launcher window, the upscaler downloader and the mods. **Can't be tied to the source** (no reproducible build). Their import directives: `ws2_32` only in `ui_ui_extras.obj` (a `connect` to 127.0.0.1 to see whether the local photo-gallery server it would start is up; the server script `tools-src\gallery\serve.py` is not shipped, so the button does nothing in a builder build), WinHTTP only in `host_launcher_upscalers.obj` (vendor downloads, https only, hash-checked), `CreateProcess`/`ShellExecute` for the builder, `tar.exe` and opening folders. No other URLs than llvm's.
- `prebuilt\bin\SDL3.dll`: **byte-identical to the official SDL3-3.4.20-win32-x64.zip** (downloaded from libsdl-org's release and compared).
- `prebuilt\shader_harness\` (self-contained .NET 10, 238 files): the .NET runtime files are Microsoft-signed; `ShaderHarness.exe/.dll`, `Ryujinx.Graphics.Shader.dll`, `Ryujinx.Common.dll`, `Spv.Generator.dll`, `Gommon.dll` and `MsgPack.dll` are unsigned builds that can't be verified.
- No game data (the release's `leak_scan.py` checks for module, key and game file names; I found none).

**Network**
1. **Update check (launcher, once a day).** In the background it runs `python -I builder\snap_builder.py update check --startup`, one GET of `api.github.com/repos/finalpantasy/new-poke-snap-switch-recomp/releases/latest` with the User-Agent `SnapRecompUpdater`. It only notifies; Updates > "Turn off the daily check" sets `"update_check": false`.
2. **Update install (on click).** Downloads the new builder zip and `.sig` (redirects limited to github.com hosts, https only), verifies the Ed25519 signature against `builder\update_pubkey.txt` and the signed SHA-256 and size, then rebuilds `out\` from your files with rollback. A signature proves it came from the same key holder, not what the code does. **Update through this launcher instead.**
3. **Tool downloads (build).** `fetch` asks before each file and checks SHA-256 while streaming: LLVM 23.1.5 (llvm-project release), Ghidra 12.1.2 (NSA's release), the Switch loader 1.6.1 (Adubbz), Temurin JDK 21.0.9, python.org 3.14.6 embeddable, and five PyPI wheels (pip, capstone, numpy, lz4, pyelftools), installed with `--require-hashes --no-deps --no-index`.
4. **Upscalers (on request).** FSR is offered at first start, DLSS and XeSS when you tick them. Each vendor licence is downloaded and shown first; files then come from AMD's FidelityFX-SDK, NVIDIA's DLSS and Intel's XeSS GitHub repositories at pinned commits, hash-checked.
5. **HD textures (on request).** Downloads models from GitHub (Real-ESRGAN, Phhofm, TNTwise), Hugging Face (UltraSharpV2), NuGet (DirectML), DirectXTex and PyPI wheels, pinned in `hdtex_pins.json`, after licence acceptance.
- The game has no outbound network code: no telemetry, no Discord.

**Couldn't verify:** the prebuilt objects and the shader harness against the source; the Ed25519 signature (I didn't run its verifier); gameplay.

#### NewSnapRecomp (rival): not chosen

`MatyMeatBoy/NewSnapRecomp` v0.9.14 (`NewSnapRecomp-0.9.14-windows-0c04ac6f.zip`, 303,942,334 bytes, SHA-256 `5120ab0c…724d`). Built on Astral Chain Recomp and TotK Recomp; owner account from 2022 (29 repos), repo created 2026-11-13, 0 stars, 234 commits by one author in two days, **25 releases in 48 hours** (about 300 MB each), all hand-uploaded (the only workflow is a source check). Spanish launcher text.

It is the easier port to use: `NewSnapLauncher.exe` imports NSP/XCI/NSZ/XCZ with your `prod.keys` through a bundled `hactool.exe`, rebuilds the game locally from the bundled build kit (whose llvm-mingw is byte-identical to TotK Recomp's verified copy, and whose runtime is compiled on your PC from shipped source), and it was played by people on AMD and NVIDIA. But:
- **Its updater sends your GitHub credentials.** `newsnap\github_auth.py` takes a token from `GH_TOKEN`/`GITHUB_TOKEN`, from Windows Credential Manager, **or by running `gh auth token`**, and `updater.py` adds it as `Authorization: Bearer` to every request to `api.github.com/repos/MatyMeatBoy/NewSnapRecomp…`, including the automatic check at launcher start (`update_ui.py` `check_stable` after 1.2 s). It was written for when the repo was private. The token only goes to api.github.com (it is stripped on redirects), but the user is logged in with `gh`, so this launcher would silently use their token, and a future self-update could do anything with it.
- `NewSnapLauncher.exe` (PyInstaller, Python 3.12), `hactool.exe` (a build matching none of the hactool copies from earlier audits) and the shader translator `ac_xlate.exe` can't be tied to any source.

Medium on the token alone; **use finalpantasy's.**

---

### 2. feengage: imalti0r/engage-pc-recomp engage-v0.1.0-alpha.15

**Verdict: low–medium. Add it, installed outside its own folder.** The bundled toolchain is byte-identical to verified upstream copies and every shipped script equals the tag, and nothing in the game touches the network. What keeps it from Low: the release is uploaded by hand without CI, and the runtime `engage.exe` (21 MB), the extractor wrapper and the shader translator are prebuilt and can't be tied to the source. It also needs a firmware dump, which the user doesn't have.

**Releases.** Nine releases since 2026-11-11 (alpha.7 to alpha.15), none marked prerelease, each with `Engage-Setup-windows.zip` and `SHA256SUMS`. alpha.15 (2026-11-14 04:19): zip 181,311,500 bytes, SHA-256 `39494ab6…6d68` (equal to GitHub's digest and to `SHA256SUMS`). Tag `engage-v0.1.0-alpha.15` points at `ada04df`, which equals the zip's `SOURCE_COMMIT`.

**What it needs**
- **Fire Emblem Engage (title `0100A6301214E000`) as XCI or NSP, plus update 2.0.0 (`0100A6301214E800`, v327680) as NSP**, or one cartridge XCI that already holds 2.0.0. `tools\engage_inputs.py` checks the module build IDs; other updates stop the build. DLC (`0100A6301214F001` Expansion Pass, `…F002` Order of Heroes) is optional; `title.keys` only if a package has no usable ticket. **prod.keys** is required. One worldwide title.
- **Firmware, required.** The setup form won't start without a firmware folder (`ui.need_firmware`). It must be a folder holding a Switch system update's `.nca` files at its top level (an unpacked firmware dump; the zip must be extracted first; an emulator's `registered\` folder with `<id>.nca\00` subfolders is not found by its scan). `tools\extract_fonts.py` → vendored `extract_shared_fonts.py` (MacNativeGames) reads the NCA headers with your `prod.keys`, picks the system-data titles **`0100000000000810`–`0100000000000814`** (Nintendo extension, Standard, Korean, Traditional Chinese, Simplified Chinese), verifies every NCA FS header, all six IVFC levels and each BFTTF header, and writes the **six shared-font `.bfttf` files** to `<install>\fonts\` with a manifest. The game reads them from there (`engage.ini` `[system] shared_fonts = fonts`). Nothing else is taken from the firmware; any version your keys can decrypt works, and the folder isn't needed afterwards.
- **Handover:** `Engage-Launcher.exe` (a 300 KB C stub that starts the bundled `pythonw -m engage_setup`), Setup / Update, pick the files and an install folder, Install. Steps: check (AVX2/x86-64-v3, Vulkan 1.3 via `hostcheck.exe`, 40 GiB free), extract (`bin\nx_extract\nx_extract.exe`, a LibHac-based NSP/XCI extractor adapted from seedds/nxnative; then the fonts; then pack the RomFS), lift (`recomp\gen.py` with `patches-engage-v200.txt`), compile `engage_game.dll` with the bundled llvm-mingw against the prebuilt `bin\engage.exe` runtime, prepare (self-tests), and it copies its launcher, Python and tools into `<install>\.launcher\`. 20–60 minutes.
- **The install folder must be outside the setup package**: `pipeline.validate_destination` refuses any folder inside it (unlike TotK Recomp's). So the entry can't use `game\`; it uses `%USERPROFILE%\Games\Engage`, which the user may change.
- **Where things live** (install folder): `engage.exe`, `engage_game.dll`, `exefs\`, packed `romfs\`, `fonts\`, `aoc\`, `engage.ini`, `profile\save\` (saves), `logs\engage.log`, `mods\<name>\romfs\` (RomFS mods), `save-backups\`, `.setup-work\` (checkpoints and generated C for updates), `.launcher\`, `Engage-Launcher.exe`, `Play Engage.cmd`. Launcher state: `%APPDATA%\Engage PC Recomp\launcher.json`.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3, 40 GiB. Alpha: opening, first battle, exploration, menus and 4K/DLSS are checked; later chapters are not. DLSS needs NVIDIA's Streamline DLLs (`sl.interposer.dll`, `sl.common.dll`, `sl.dlss.dll`, `nvngx_dlss.dll`) that **you** put in `upscalers\streamline\`; nothing is downloaded.

**Provenance**
- Owner `imalti0r`: account from 2026-09-02, 14 repos (forks of AgentHub, FlClash, Magpie, xc2-recomp, and small tools), 1 follower. The repo (created 2026-11-11, MIT, 6 stars) carries TotK Recomp's full history (valentderah 377 commits and its contributors); the Engage work is about 29 commits by "luotuoaqua" (a foxmail address not linked to a GitHub account) plus the TotK-era contributors. 5 of the last 100 commits have AI co-author trailers. No issues, no workflows.
- **No CI**; uploaded by hand by imalti0r.

**What's in the zip** (6,773 files, 552 MB)
- `llvm\`: all 4,647 files byte-identical to TotK-Setup 0.3.12's (= official llvm-mingw 20261020, group 14).
- `python\`: all 1,262 shared files and every native binary byte-identical to TotK's and DKB's (python.org 3.14.9 and the PyPI wheels); the only differences are two RECORD files and `.pyc` caches. New: **Pillow 13.0.0, all 114 files byte-identical to `pillow-13.0.0-cp314-cp314-win_amd64.whl` from PyPI**.
- `runtime\deps\` (161 files) identical to TotK's; `SDL3.dll`, `libopus-0.dll` and `bin\ninja.exe` identical to TotK's verified copies.
- `bin\nx_extract\`: `LibHac.dll` **byte-identical to the NuGet LibHac 0.19.0 package**; the .NET 10 runtime files are Microsoft's; `nx_extract.exe`/`.dll` (its source is `tools\nx_extract\Program.cs` in the repo, no network code) can't be verified as built.
- `bin\engage.exe` (prebuilt runtime, 21 MB; its hash is recorded in `engage.json` and `setup-inventory.json`), `bin\totk_xlate.exe` (NativeAOT shader translator; differs from TotK's), `bin\hostcheck.exe`, `Engage-Launcher.exe`: unsigned, **can't be tied to the source**. Imports: no network DLLs in any of them. `engage.exe` loads `engage_game.dll`, `vulkan-1`, SDL3, opus, and optionally Streamline/`nvngx_dlss.dll` from `upscalers\streamline\`.
- **All 322 shipped scripts and sources** (`engage_setup\`, `installer\`, `tools\`, `recomp\`, `runtime\`) equal the tag (CRLF aside). No game data: `make_engage_release.py` refuses `engage_game.dll`, `engage.ini` and similar.

**Network**
1. **Release check (launcher, every open).** `engage_setup\updates.py`: one GET of `api.github.com/repos/imalti0r/engage-pc-recomp/releases?per_page=20`. No setting turns it off; Settings → Check for updates repeats it. It runs whenever `Engage-Launcher.exe` opens (the setup and the installed launcher), not when `engage.exe` is started directly.
2. **Update now (on click).** Downloads `SHA256SUMS` and the zip from the release, checks the SHA-256 (same release, so integrity, not authorship), unpacks into a sibling folder and redirects shortcuts to it. **Update through this launcher instead.**
3. **Setup:** nothing on Windows. `build_game.py`'s VMA header fetch only runs when no `vk_mem_alloc.h` is present; the zip ships it in `runtime\deps\include\vma\`.
4. **Game:** no network imports; no telemetry, no Discord.

**Couldn't verify:** the prebuilt `engage.exe`, `nx_extract`, `totk_xlate.exe` against the source; gameplay.

---

### 3. lm3: Zexyen/Hotel-Luigi v0.2.1

**Verdict: low. Add it.** The release zip is byte-identical to its GitHub Actions artifact, built from the tag, with FFmpeg, glslang, SDL3 and the runtime compiled in CI from upstream tags, and every source file in the zip equals the tag. The game models an offline console. The only network use is the launcher's release check at every start.

**Releases.** v0.1.0 and v0.1.2 (prereleases, 2026-11-13), v0.2.0 and **v0.2.1 (2026-11-15 04:31)**, published by `github-actions[bot]` (v0.1.2 by Zexyen, with assets from the bot). Assets: `Recomp-v0.2.1-windows-x86_64.zip` (91,885,340 bytes, SHA-256 `f0285553…a625`), a Linux `.tar.gz` and `.sha256` files.

**What it needs**
- **Luigi's Mansion 3 (title `0100DCA0064A6000`), the build whose `main` has build ID `79e5950ffa85acf6` (nnSdk 7.3.2).** `games\lm3\hlbuild\mod.rs` pins the size, SHA-256 and build ID of `main`, `sdk`, `subsdk1`, `rtld` and `main.npdm`, two RomFS files and the whole RomFS manifest (239 files, 7,551,759,103 bytes). The project never names the version number; the verify step says what differs.
- **Input:** one folder with decrypted `exefs\` (plain NSOs) and `romfs\`, optionally `sysdata\fonts\`. **NSP/XCI/NCA/NSZ/XCZ are refused; no keys.** One worldwide title.
- **Handover:** `hotel-luigi-game.exe` (a 78 KB stub that starts `build\hotel-luigi-game.exe`, the SDL3 + RmlUi launcher). Pick the dump folder, press Build: `build\hlbuild.exe setup --dump <folder>` runs deps, verify, convert (NSO→ELF; the RomFS is **hard-linked** into `targets\romfs` on the same drive, else copied; `--move-dump` exists but the launcher never passes it), mods (`.pchtxt` code mods patched in), tables, lift, compile and link with the bundled clang/lld into `build\game.dll` beside the prebuilt `hotel-luigi-runtime.exe`, then a self-check. Resumable. The game runs as a child of the launcher (`--play` skips the launcher screen).
- **Where things live:** `build\userdata\` (saves), `build\run\hotel-luigi-runtime.log`, `build\logs\` (build steps), `build\cache\` (Vulkan and BC7 caches), `config\graphics.ini`, `config\controllers.ini`, `config\mods.ini`, `mods\`, `targets\` (converted ExeFS, RomFS).
- **Requirements:** Windows 10/11 x64, Vulkan. Status: title, menus, opening cutscene and the lobby play; saves load; nothing after the lobby is checked.

**Provenance**
- Owner `Zexyen` (Kevin Alvarez, "Systems Engineer"): account from 2015-07, 13 repos, 20 followers. Repo created 2026-11-12, GPL-3.0, 1 star. 59 commits by Zexyen plus 1 by `claude`; 32 of the 60 carry AI co-author trailers; 27 closed PRs, no issues. The runtime and lifter come from Denkishi's ssbu-recomp via K0NL's B2recomp and Zexyen's own Witch-Time (`NOTICE.md` lists every copied file).
- **CI:** `.github/workflows/release.yml` on the `v*` tag: cross-builds on Ubuntu with llvm-mingw 20260922 (SDL3 release-3.4.18, FFmpeg n7.1.5 LGPL decoders only with `--disable-network`, glslang 16.6.0, FreeType 2.13.3, the RmlUi launcher, `hlbuild` in Rust, the runtime), trims clang.exe/ld.lld.exe from LLVM 23.1.4's official Windows tarball, `git archive HEAD` for the sources, zips, then tests the zip on `windows-2022` and publishes. v0.2.1 is run 43676400071 on `9323904`, the tagged commit. **I downloaded the `Recomp-v0.2.1-windows-x86_64` artifact; the zip inside is byte-identical to the release asset.** Downloads in CI are by URL and tag, not hash-pinned.

**What's in the zip** (632 files, 240 MB): `build\` (launcher, `hlbuild.exe`, SDL3.dll), `prebuilt\` (runtime exe + pdb, `hl_glslang.dll`, FFmpeg DLLs, `game_shim_eh.o`, `libucrtbase.a`, `manifest.json`), `deps\llvm\` (clang, lld, headers, compiler-rt builtins), `licenses\`, and the source tree. **All 284 files of the tag are in the zip unchanged.** Unsigned. Also shipped (from the repo): the author's `.claude\settings.json` (enables a third-party Claude Code plugin marketplace) and `.mcp.json` (an HTTP MCP server at better-design.com). They do nothing unless someone opens that folder in Claude Code.

**Network**
1. **Release check (launcher, every start, also with `--play`).** `launcher\src\update.cpp` runs Windows' `curl -sSfL --max-time 20 https://api.github.com/repos/Zexyen/Hotel-Luigi/releases/latest`. No setting turns it off (only dev builds skip it).
2. **Update (on click).** `curl` downloads the zip, `hlbuild sha256` compares it with GitHub's `digest` for that asset, `tar` unpacks and the files are swapped (old ones into `build\update\old`, `config\` kept). **Update through this launcher instead.**
3. **Game:** `hotel-luigi-runtime.exe` imports Winsock because `runtime\nnnet_c4a.inc` implements `nn::socket` on it, but as an **offline console**: `Connect`/`SendTo` to anything but 127.0.0.0/8 fail with ENETUNREACH, `Bind` to 0.0.0.0 binds loopback only, DNS names fail, `nifm` never accepts a network request, SSL handshakes stop, `ldn` reports no local wireless. ScareScraper's online and local-wireless modes therefore can't connect to anything (same-screen co-op needs no network).
- No telemetry, no Discord.

**Couldn't verify:** gameplay past the lobby; the version number of the supported build.

---

### 4. splatraiders-s2: Elie-0066/SPR-Recomp-Project v0.1.4

**Verdict: low–medium. Add it.** Release v0.1.4 itself would rate Low: built by GitHub Actions from the tag, byte-identical to the artifact, with DKB Recomp's verified toolchain and sources equal to the tag, and the game has no network at all. It's low–medium because the account is a six-month-old single-repo account, the author calls it "HEAVILY Vibecoded", and **v0.1.1 to v0.1.3 were uploaded by hand** (CI failed on v0.1.3), so a later release may be too. v0.1.5's CI run was in progress during the audit.

**Releases.** v0.1.0 (CI), v0.1.1, v0.1.2, v0.1.3 (hand-uploaded by Elie-0066), **v0.1.4 (2026-11-15 15:18, `github-actions[bot]`)**: `SPR-Setup-0.1.4+2dc9d98-windows.zip` (129,394,535 bytes, SHA-256 `8b41f335…17e5`, equal to GitHub's digest). Tag v0.1.4 = commit `2dc9d98`.

**What it needs**
- **Splatoon Raiders (Switch 2, program `0400380020056000`) with update 65536** (`tools\data\expected-raiders.json`, all five ExeFS SHA-256s, `"verified": true`). Base 1.0.0 (`expected-raiders-base.json`) and unknown updates are built with a warning but are untested.
- **Input:** one `.nup` (it installs the newest update over the base, as Eglantine loads it) or the update's `exefs\` folder plus the complete merged `romfs\` folder. **No keys; NSP/XCI not read.** A RomFS folder is used in place and its path is recorded in the exe, so it must stay there; a `.nup` is extracted into `<install>\romfs` (about 13 GB). One worldwide title.
- **Handover:** `SPR-Setup.exe` (22 KB C stub → bundled `pythonw -m installer.gui`), pick the dump and the install folder (`game\` inside the game folder works; it must be empty or a previous SPR install). Steps: check, data, translator, lift (`main`, `sdk`, `subsdk0`), compile `spr-recomp.exe` with the bundled llvm-mingw, shader census, `--translate-shaders`, `--warm-shaders`, `--selftest`. About 30 minutes on 6 cores, 6 GB work space plus the RomFS. It never starts the game or changes the dump.
- **Where things live** (`game\`): `spr-recomp.exe` and its DLLs, `exefs\`, `romfs\` (from a .nup), `romfs-index.bin`, `seed-nvn2.bin`, `dkb.ini` (settings), `spr-install.json`, `shader-cache\`, `profile\` (saves), `logs\dkb.log`. RomFS mods: the `romfs_mods` setting, no default folder.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3 (tested only on an RTX 3050; AMD unknown), 16 GB RAM and a large page file (about 11 GB committed). Status: opening, character creator, hub and first zone play at about 60 fps; the game's neural-network upscaler is replaced with FSR 1 EASU.

**Provenance**
- Owner `Elie-0066` ("Lyriiie"): account from 2026-05-04, **this is its only public repo**, 1 follower. Repo created 2026-11-13, GPL-3.0-or-later (TotK files MIT), 17 stars, 5 issues (two open: a black screen, textures on a ROG Ally). It is a fork of DKB Recomp with its history: valentderah 371, Lucas-blip-png 286, monsterlag 87, … and Elie-0066 32 commits; 30 of the last 100 commits carry AI co-author trailers.
- **CI:** `.github/workflows/spr-release.yml` on `v*` tags: `check_content.py` → `build_xlate.py` → `make_release.py --game raiders --zip` on `windows-latest`, artifact, then a `publish` job attaches it. For v0.1.4: run 43728920575 on `2dc9d98`. **The artifact's zip is byte-identical to the release asset.** `make_release.py` pins every download by SHA-256 (TotK Recomp's pins).

**What's in the zip** (6,948 files, 444 MB)
- `llvm\` (4,647 files), `runtime\deps\` (161), `bin\SDL3.dll`, `libopus-0.dll`, `ninja.exe`: **byte-identical to DKB-Setup 0.2.0's**, which group 17 traced to official llvm-mingw, SDL3, ninja and MSYS2 packages.
- `python\`: all native binaries and 1,264 files identical to DKB's; the rest are `.pyc` caches and 25 small wheel files (`REQUESTED`, `py.typed`, `.pyi` stubs, empty test `__init__.py`).
- `bin\totk_xlate.exe` (NativeAOT shader translator, built in the same CI job; no network imports, only `aka.ms` doc URLs) and `SPR-Setup.exe` (CI-built stub: `CreateProcessW`, `MessageBoxW`, nothing else).
- Sources: 717 of the 725 shipped files in `installer\`, `tools\`, `recomp\` and `runtime\` equal the tag; the other 8 are `installer\__pycache__\*.pyc` written in CI.
- No game data (`check_content.py` runs before and after packaging).

**Network: checked carefully because Splatoon titles have online modes**
- **Game:** none. The runtime has no Winsock, WinHTTP or WinINet include, and the link line (`LLVM_LINK_LIBS`: psapi, bcrypt, user32, gdi32, dwmapi, imm32, winmm, vulkan-1, SDL3, opus, vpx, zstd) has no network library. `runtime\ov_system.c` overrides `nn::nifm::Initialize`/`SubmitNetworkRequestAndWait`/`IsNetworkAvailable` (a request is always refused, "offline host"), `nn::bcat` (no delivery cache), and the account service's `IsNetworkServiceAccountAvailable` (false, "registration required"). Online play, Nintendo Account features and local wireless can't work; nothing can reach Nintendo's servers. `CreateProcessW` is for self-re-exec and the shader steps; `ShellExecuteW` opens a folder.
- **Setup window:** new in this fork, `installer\update.py` makes one GET of `api.github.com/repos/Elie-0066/SPR-Recomp-Project/releases/latest` when the window opens and only shows a link. `DKB_NO_UPDATE_CHECK=1` turns it off; the entry sets it.
- **Setup:** no downloads on Windows (the VMA header is shipped). No telemetry, no DLSS download.

**Couldn't verify:** gameplay; future releases' provenance (v0.1.5 was building during the audit).

---

### Overall

- **newsnap:** low–medium. Pick finalpantasy's port. It is honest about what it downloads and signs its updates, but its runtime is prebuilt objects, it isn't CI-built, and it is a command-line build with Visual Studio Build Tools and self-extracted files. NewSnapRecomp is friendlier to use but sends the user's GitHub CLI token with its update checks: Medium, not added.
- **feengage:** low–medium. Verified toolchain and sources, a hand-built runtime exe. Needs base, the 2.0.0 update, prod.keys **and a firmware folder** (for the six shared fonts only), and an install folder outside the launcher's game folder.
- **lm3:** low. CI-built with the artifact matched, offline game, a GitHub check on every launcher start.
- **splatraiders-s2:** low–medium. v0.1.4 is CI-built and offline, but the author has uploaded releases by hand before.
- **The user owns none of the four dumps**, and has no firmware folder for Engage.
