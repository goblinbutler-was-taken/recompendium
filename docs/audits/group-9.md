# Group 9 audit: khdays, soulsilver, haloce

Static analysis only. Nothing downloaded was run, installed or loaded, and nothing under `recomps\` was touched. Downloads and extracts are in `<scratchpad>\audit-<slug>\`. The parsers I wrote for this audit are in `<scratchpad>\g9scripts\`:
- `inno_carve.py` and `inno_extract.py`: an Inno Setup 6.7 header/chunk decoder that reverses Inno's x86 call filter. All 1054 files it extracted from the KH installer match the SHA-256 recorded in the installer's own file table.
- `pyi_extract.py`: a PyInstaller CArchive lister.
- `pe_carve.py` and `u16strings.py`.

Each ran with `python -I`.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| khdays | **Low–medium** (provenance) but **not addable**: EU dump only | Yokimitsuro **by hand** (CI builds only the asset library) | no (MS runtime and PSF Python signed) | update check to api.github.com; matchmaking via the maintainer's server 212.227.76.27 (on by default) | **on by default**: asks, checks size + SHA-256 from the GitHub API, runs the new installer elevated | no |
| soulsilver | **Low** | GitHub-hosted CI; release exe **byte-identical** to the run's artifact | setup exe no; all 64 bundled DLL/pyd signed (PSF/MS) | setup: api.github.com, plus pinned Google NDK/SDL2 downloads for Android only; game: none on PC | setup only: asks, checks SHA256SUMS.txt, replaces itself | yes (no asset: build by hand) |
| haloce | **Low–medium** (network/privacy defaults) | GitHub-hosted CI (`windows-2025`), published by the org's release workflow | no; SDL3 byte-identical to official 3.4.16 | heavy: stats reporting, public MQTT brokers, STUN, Discord, crash reports (ask) | **on by default**: asks; Ed25519-signed manifest + SHA-256 | yes |

**Defender.** I ran `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on every download and every extracted tree: the KH installer and studio zip and the 1054 files extracted from the installer, the SoulSilver setup exe and its 1789 PyInstaller members, and the Halo zip and its 12 files. Every scan reported "found no threats".

**Stargazers.** The REST stargazer listing returns 404 and GraphQL returns `totalCount: 0` for all three repos (the listing appears to be hidden now), so I couldn't sample star accounts. Star counts: 215, 118 and 111.

---

## 1. khdays: Yokimitsuro/khdays-port v0.1.4 (Kingdom Hearts 358/2 Days, DS)

**Verdict: low–medium on security (hand-built, unsigned), but don't add it.** v0.1.4 only accepts the **European** cartridge. US support is an open, unmerged PR.

**Dump**
- `tools/supported_roms.json` lists one ROM: "358/2 DAYS (Europe)", game code **YKGP**, ROM version 0, SHA-256 `1ecf5e7a41a2ae48e7c5fd3f678e5a79e854d843f1a1fa3a952a41b14e51ec4f` (header-free `d9e103c6…`).
- The installer refuses any other file, even with `/VERYSILENT /ROM=`, before it installs anything.
- PR #26 (open, by sonofskywalker3, 2026-10-22) adds the North American release, **YKGE**, SHA-256 `3cbbe3f1…`. It moves the US overlay table and static module 0x20 bytes so they match the EU build the port is compiled against. The US cart has English and French text only.
- Revisit when that PR lands.

**What the asset is**
- `KH358-2-Days-Port-Setup-0.1.4.exe` (29.0 MB) is an Inno Setup 6.7.0 installer, and bsdtar can't read it. I decoded it with my own parser.
- It installs to `{commonpf}\Kingdom Hearts 3582 Days`, i.e. `C:\Program Files\Kingdom Hearts 3582 Days\`, as admin. It then runs `icacls "{app}" /grant *S-1-5-32-545:(OI)(CI)M /T` so the Users group can write saves and data there. `/PRIVILEGESREQUIRED=lowest` installs per user without admin (the README says to `%LOCALAPPDATA%\Programs\…`).
- Installed files:
  - `khdays-native.exe` (22.9 MB, the game) and `khdays-server.exe` (the matchmaking server);
  - optionally `khdays-studio.exe` (the mod tool);
  - the MS VC++ runtime DLLs;
  - an embedded CPython 3.13.16 with numpy 2.2.2 and Pillow 11.2.1 in `setup\python`;
  - `installer\*.py`, `tools\*.py` and `tools\hd\*.py`;
  - `mods-examples\` (7 Lua mods) and `port\movies\hd_scenes.txt`.
- During setup the bundled Python runs `setup_steps.py`. It verifies the ROM, extracts `data\extracted\` from it, and optionally builds HD packs from your KH 1.5+2.5 / 2.8 PC copies (Steam or Epic). It can also add a Steam shortcut (off by default, and only while Steam is closed).
- **Launcher fit:** `exePath` could be `%ProgramFiles%\Kingdom Hearts 3582 Days\khdays-native.exe` with no `asset`, and the installer would be run by hand. But the ROM is handed over only inside the installer, and the game updates itself with that installer. So even with US support the launcher would only be a shortcut.

**Provenance**
- The owner Yokimitsuro has a 2015 account (29 repos, 24 followers). The repo was created 2026-07-12 under MIT. Contributors: Yokimitsuro 380 and Disgustor 14, 395 commits in all. The README discloses that it is AI-assisted. The companion `khdays-decomp` was created 2026-06-26.
- **The asset was uploaded by hand.** `build.yml` only builds and tests the `assets/` library ("The native game build … needs the user's game data and is not built here").
- `khdays-native.exe` carries the build path `Z:\KH 3582\Kh3582 Port\build\…`, so it was built on the developer's PC. It can't be reproduced without the ROM.
- The release-notes SHA-256 `0524bd11…` equals the GitHub digest and my download.

**Binaries**
- `khdays-native.exe`, `khdays-server.exe` and `khdays-studio.exe` are unsigned. The MS runtime DLLs are signed (Microsoft). All 30 Python binaries are signed by the Python Software Foundation.
- **khdays-native.exe**
  - Static imports: CRT and KERNEL32. The KERNEL32 set includes `CreateProcessW`, `CreatePipe`, `Process32FirstW/NextW`, `LoadLibrary*` and `TerminateProcess`. ADVAPI32 is registry **read** only.
  - SDL3 is statically linked.
  - WinHTTP, WS2_32 and D3D12 are loaded dynamically; their names and functions appear as strings.
  - URLs: `api.github.com/repos/Yokimitsuro/khdays-port/releases/latest`, `github.com/…/releases/download/` and `…/releases/tag/%s`, plus imgui, PIX and lua.org documentation links.
  - One IP: **212.227.76.27**. The source (`profile.c`, `default_settings.ini`) calls it "the maintainer's public server", the default `[network] server` with `online = on`.
  - No webhook, pastebin or telegram strings.
- **khdays-server.exe** imports WS2_32 and IPHLPAPI. It tries NAT-PMP/UPnP on UDP 35821 only when you run it to host.
- **khdays-studio.exe** imports Media Foundation (local video), the shell and the usual UI DLLs. The installer's copy is byte-identical to the one in `KH-Studio-0.1.4.zip`.

**Scripts:** all 39 shipped scripts and data files are **byte-identical (git blob SHA-1) to the repo at tag v0.1.4**:
- `installer\*.py` and `tools\*.py`;
- `tools\hd\*.py`;
- the `mods-examples` `.lua` and `.ini` files, and `SCRIPTING.md`;
- `hd_scenes.txt`, `LICENSE` and `THIRD_PARTY_NOTICES.md`.

`setup_steps.py` uses `subprocess` to run its own HD tools and `cmd /c rmdir` on its `data\extracted`, plus `SHFileOperationW` (to the Recycle Bin on uninstall). It has no network code.

**Updater (port/host/app/updates.c, update_install_win.c)**
- `check_updates = on` by default. It asks GitHub at most once a day at start.
- Download happens only when you click it in the notice.
- It checks **size and SHA-256 against what the GitHub API lists**. That is integrity only, with no signature.
- It then `ShellExecuteEx`-runs the installer with `/SILENT /NORESTART /AUTOUPDATE /DIR=<game folder>`, which raises a UAC prompt.
- `KHDAYS_UPDATE_SOURCE` overrides the address, for tests.

**Game data:** none in the installer. The exe is the decompilation's C compiled for the PC, the same situation as EarthBound, so it would need `"archive": false`.

**Couldn't verify:** that `khdays-native.exe` matches public source (no CI, needs the ROM to build), and what the multiplayer and matchmaking traffic contains.

**If it is ever added:** set `[network] online = off` and `check_updates = off` in `saves\settings.ini`, install per user with `/PRIVILEGESREQUIRED=lowest`, and use a US build only after PR #26 is released.

---

## 2. soulsilver: ClickingMaster/ssrecomp v0.4.2 (Pokémon SoulSilver, DS)

**Verdict: low risk.** The real caveat is practical: on Windows you build the game yourself with MSYS2, and the author hasn't tested Windows gameplay.

**Dump**
- Pokémon SoulSilver Version **(USA)** `.nds`, game code **IPGE**.
- SHA-1 **`f8dc38ea20c17541a43b58c5e6d18c1732c7e582`**, from `layouts/soulsilver-us.json` and the README. That is pret/pokeheartgold's published hash for the retail US cart. I didn't check it against a No-Intro DAT here.
- `check_rom` only warns on a different hash. `recomp.py` then checks each code section's SHA-1 and refuses a mismatch.
- No other region is supported.

**What the asset is**
- `ssrecomp-setup-windows-x86_64.exe` (17.2 MB) is a PyInstaller 6 onefile with Python 3.12 and Tk. It contains the project's source (782 files under `project\`) plus certifi.
- When run, it copies that source into `%LOCALAPPDATA%\ssrecomp` (or `ssrecomp-data\` beside it with `portable.txt`).
- On **Build**, it recompiles the ROM's ARM9 code into `gen\` (`tools/recomp.py`, `apps.py`, run in-process) and runs `cmake` + `ninja` with the **MSYS2 UCRT64** toolchain it finds at `C:\msys64`, which you install yourself.
- The result is `%LOCALAPPDATA%\ssrecomp\build\ssrecomp.exe`. The SDL2, libpng, zlib, libstdc++, libgcc and winpthread DLLs are copied beside it from MSYS2.
- **Play** runs `ssrecomp.exe <rom> --save %LOCALAPPDATA%\ssrecomp\soulsilver.sav --config %LOCALAPPDATA%\ssrecomp\ssrecomp.cfg`, with cwd set to that folder and output in `game.log`.
- **Launcher fit:** bsdtar can't extract this exe, so the entry has no `asset`. `exePath` is the built exe, and the ROM spec passes the same arguments Play does.

**Provenance**
- The owner `ClickingMaster` account was **created 2026-10-14 05:44, four minutes before the repo**. It has 3 repos and 1 follower, so it is a single-purpose account.
- GPL-3.0. Contributors: ClickingMaster 33 and DarthMDev 11 (macOS work), 44 commits. The README states that nearly all the code is by Claude, and 20 of the last 100 commits carry an AI co-author.
- **CI-built and proven:**
  - The "Setup executables" `workflow_dispatch` run 39110366954 on commit `99ae2d91` (the v0.4.2 tag commit) ran on GitHub-hosted runners (`windows-latest` for this asset) at 08:09–08:11.
  - Its artifact is still downloadable. **Its exe is byte-identical (SHA-256 `b9fdd815…`) to the release asset**, which ClickingMaster uploaded at 08:13 together with `SHA256SUMS.txt` (also listing `b9fdd815…`).
- **Bundled source:** every one of the 782 `project\` files equals the git blob at v0.4.2, after CRLF normalisation from the Windows checkout. The frozen `ssrecomp_setup` module's URLs match `ssrecomp_setup.py` at the tag.

**Binaries**
- The setup exe is unsigned (a stock PyInstaller bootloader).
- All 64 bundled DLL/pyd files are validly signed: python312, the `_*.pyd` modules, libcrypto/libssl and libffi by the PSF; the VC runtime and the api-ms-win-* forwarders by Microsoft.
- **The game exe isn't shipped.** It is compiled on your PC from the verified source. melonDS 1.1 is vendored with the patch listed in `melonDS-ssrecomp.patch`.

**Network**
- The setup's only network use: `api.github.com/repos/ClickingMaster/ssrecomp/releases/latest` (update check at start, shown in the window), and for **Android builds only**, the Google NDK r27c (SHA-1-pinned) and SDL2 2.32.10 (SHA-256-pinned).
- The PC game has no network code: the only GitHub update check in `frontend/main.cpp` is the Android build's.

**Updater:** setup-only.
- It asks first ("Download version … and restart?").
- It downloads the asset and `SHA256SUMS.txt` from the same release and rejects a mismatch. That is integrity only.
- It renames the running exe to `.old`, swaps the new one in and restarts it. You press Build again to rebuild the game.

**Game data:** the release contains none. The locally built exe contains your ROM's code translated to C++. It stays in `%LOCALAPPDATA%\ssrecomp` and is never in a launcher archive (`archive: false` set anyway).

**Couldn't verify:** that the Windows build actually works (the author: "Windows gameplay is untested"), and the No-Intro DAT match for the SHA-1.

---

## 3. haloce: ChupathingyCE/chupathingyce v0.8.0h (Halo: Combat Evolved, original Xbox), new to us

**Verdict: low–medium.**
- The code provenance is good: CI on GitHub-hosted runners, signed updates, official SDL3.
- The rating comes from what it does on the network **by default**: stats uploads, third-party public MQTT brokers, a hashed hardware ID sent to hosts, Discord presence, and a self-updater that is on by default.
- Turn those off in `config.toml` if you only want the campaign.

**Dump**
- An Xbox disc image of Halo: CE, **any region**.
- `port/linux/src/xiso.c`, which the desktop builds use, accepts:
  - an **xiso** (partition at 0);
  - a **full redump-style ISO**: it probes `0x18300000`, `0x0FD90000` and `0x02080000` for `MICROSOFT*XBOX*MEDIA`.
- It doesn't take an extracted folder. "Make the folders" lets you copy the `maps` files in by hand instead.
- On a European disc with `maps_<lang>` folders it takes the system language's, else English.
- No hash is checked. `maps` must contain `ui.map`, or the game says so and quits.

**Handover:** the game's first-start screen. Choose "Xbox disc image" and pick the `.iso`. It copies `maps\` (about 2 GB) and the `bink\` movies into the working folder, beside `halo.exe`. It has no CLI or env option for the image, so the launcher can only match the file by name.

**Locations (Windows)**
- `config.toml`, `maps`, `maps_ce`/`maps_md`/`maps_pc`, `bink`, `data` and `logs\` (debug.txt, halo.log, crash dumps) sit beside `halo.exe`.
- Saves and profiles are in `%APPDATA%\ChupathingyCE`, with `cache\` inside it.

**Provenance**
- The org `ChupathingyCE` was created 2026-10-01 and the repo 2026-09-30 (GPL-3.0). The history goes back to 2025-11-27: OpenCE's decomp port, imported.
- Main maintainer: **MrMilenko** (2018 account, 69 followers). 5,429 commits; contributors include jonas 272, cybersecurity 265, punpckhdq 90 and others. 11 of the last 100 commits carry an AI co-author. The project is well known and active.
- Assets are uploaded as MrMilenko by the private `ChupathingyCE/command` release workflow.
- Run 40067061939, "Build 0.8.0h at 3705fa1a… command-…", built on GitHub-hosted runners (Windows on `windows-2025`) at 05:38–05:43 on 2026-10-24. The assets were published at 05:47.
- The artifacts were deleted after publishing, so I couldn't compare bytes. But:
  - `halo.exe`'s **PDB path is `D:\a\chupathingyce\chupathingyce\build\windows64\halo.pdb`** (a hosted runner);
  - its **link time, 05:40:22, falls inside that run**;
  - the job log copies `halo.exe` and `SDL3.dll` into a 12-file artifact, and the release zip has those same 12 files.
- `SHA256SUMS` lists the zip's SHA-256 `61eb49d9…`, matching the GitHub digest and my download. It also ships `.sig` files.

**Binaries**
- `halo.exe` (22.7 MB, FFmpeg statically linked for Bink) and `SDL3.dll` are unsigned.
- **`SDL3.dll` is byte-identical to the official `SDL3-3.4.16-win32-x64.zip`** (`1f989693…`).
- `halo.exe` imports:
  - WS2_32, IPHLPAPI and **WinHTTP**;
  - bcrypt (random) and CRYPT32 (system cert store);
  - dbghelp (`MiniDumpWriteDump`, for crash reports);
  - `CreateProcessW` (its crash-report helper relaunches itself with `--crash-report` / `--crash-upload`);
  - ADVAPI32 registry **writes**: `posix_register_url_scheme` writes `HKCU\Software\Classes\halo` and `…\shell\open\command`, the `halo://join/…` link handler. That is a persistent change.
  - It also reads `SOFTWARE\Microsoft\Cryptography` (MachineGuid).
- **Domains:**
  - project: `stats.chupathingy.org`, `chupathingy.org`, `mqtt.chupathingy.org`, `warthog.milenko.org` and `halo.milenko.org` (the old stats site, only migrated from in old configs);
  - map downloads: `maps.halonet.net`, `maps1.halonet.net` and `maps2.halonet.net` (community HaloNet map repository);
  - GitHub: `api.github.com`, `github.com/…/releases/download` and `raw.githubusercontent.com/…/delta-table/legacy.json` (the signed OpenCE compatibility table);
  - **public MQTT brokers** `broker.emqx.io`, `broker.hivemq.com` and `test.mosquitto.org` (from `brokers.txt`);
  - STUN `stun.cloudflare.com` and `stun.l.google.com`; `discord.gg`;
  - font and SMAA documentation links.
- No webhook, pastebin or telegram strings.

**Network and privacy defaults (port_config.c at the tag)**
- `network.report_hosted_games`, `report_joined_games` and `report_events` are all `true`. They send scoreboards and "Delta Stats" (kills with positions, accuracy, medals) to `stats.chupathingy.org` with your player ID.
- `network.browser_url` is `https://stats.chupathingy.org`.
- Internet play finds peers through all four MQTT brokers at once. Three are public third-party test brokers, so lobby and listing metadata passes through infrastructure nobody in the project controls.
- When you join, your machine sends the host its "hardware id": an HMAC-SHA-256 of the SMBIOS UUID, or failing that the MachineGuid. The host keeps it for bans.
- Discord presence is `full`, with a Join button.
- `crash_reports.upload = "ask"`: it asks once, and Yes means always send.
- All of these can be turned off in `config.toml` or Settings > Privacy. System Link and split screen need none of it.

**Updater (port/linux/src/updater.c, update_signature.c)**
- `update.auto = true` by default. At start it fetches `releases/latest`, so nightlies and `-debug` pre-releases are skipped.
- It **asks** before doing anything.
- It downloads `updates.json` + `.sig` and checks it with **Ed25519 (Monocypher)** against the keys built into the exe (`update_key.h`). It then installs only the files that list names, with matching size and SHA-256, and relaunches.
- This is the strongest updater in the library so far. It still changes `halo.exe` behind the launcher's back, so set `update.auto = false` and let Sync update it.

**Scripts:** none shipped. `brokers.txt` is data.

**Game data:** the zip has no maps, sounds or art. `halo.exe` is the decompilation's C compiled (it keeps Bungie's original `c:\halo\source\…` assert paths), the same as the other decomp ports (soh, perfectdark, sm64coopdx), which stay archivable. Upstream already hosts this binary publicly on GitHub, so the entry keeps the default `archive: true`.

**Couldn't verify:**
- byte-equality with the deleted CI artifact;
- the `.sig` signatures (no Ed25519 library available offline here);
- the private `command` workflow;
- what the stats and MQTT traffic actually contains beyond the source's description.

---

## Overall
- **soulsilver**: add (entry written). It is low risk, but you have to install MSYS2, build once from the setup program, and accept that Windows is untested upstream.
- **haloce**: add (entry written), then set `update.auto = false` and turn off the reporting, Discord and internet-play options you don't want in `config.toml` before going online.
- **khdays**: don't add yet. It needs the European cartridge (YKGP), comes as an elevated Program Files installer that also updates itself, and is hand-built. Revisit when US support (PR #26) is released.
