# Group 32 audit: Radar picks of 2026-11-27 (batch 3)

Audited 2026-11-27, static analysis only: nothing downloaded was run, loaded or installed. Every download was checked against GitHub's asset digest and its main binaries were scanned one at a time with `MpCmdRun -Scan -ScanType 3 -DisableRemediation`. Done in four parts (I to L).

Decisions at merge: Platinum uses the upstream port cybervisi0n/pokeplatinum (low) as `platinum` instead of the Radar pick xgcModding/platinum (low-medium: an uncredited fork whose Lua mod API can call native code and load DLL mods). F-Zero X: the Radar pick `fzerox-recomp` (USA ROM only) is the main tile and G-Diffuser (`gdiffuser`, needs the 64DD Expansion Kit disk and IPL) is its alternative.

# Group 32, part I: FireRedLeafGreenRecomp and RubySapphireRecomp (mstan, gbarecomp)

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. Each Windows package went into its own new, empty folder under `<scratchpad>\audit31\I\`, was checked against GitHub's asset digest, listed and extracted with Windows `tar.exe`, and its main exe was scanned on its own with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats). Same author, engine and package layout as `emerald` (group 31, part F), whose structure the entries copy.

| Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|
| mstan/FireRedLeafGreenRecomp v0.0.8 | Pokémon FireRed (GBA) | low | add | `firered` |
| mstan/FireRedLeafGreenRecomp v0.0.8 | Pokémon LeafGreen (GBA) | low | add | `leafgreen` |
| mstan/RubySapphireRecomp v0.0.11 | Pokémon Ruby (GBA) | low | add | `ruby` |
| mstan/RubySapphireRecomp v0.0.11 | Pokémon Sapphire (GBA) | low | add | `sapphire` |

## firered + leafgreen: mstan/FireRedLeafGreenRecomp v0.0.8 (two new entries)

**Verdict: low. Add as two entries, `firered` and `leafgreen`, both `archive: false`.** One repository and one release, but a separate zip and a separate exe per game (`add_gba_variant()` builds one target each), so two independent installs; no `sharesInstall`. Neither game is in the catalog.

- **Who:** mstan (account from 2013, author of `emerald` and `mksc`), R.A.I.D. project, written with AI (`CLAUDE.md`). Repository from 2026-06-22, 42 stars, 6 forks, 46 commits (mstan 43, elripalda 3). PolyForm Noncommercial 1.0.0 plus `PERMISSIONS.md` (GitHub shows `NOASSERTION`).
- **Releases:** v0.0.1 (2026-06-23) to v0.0.8 (2026-11-01), all hand-uploaded by mstan; no workflows. Since v0.0.6 each release has `SHA256SUMS.txt` and `BUILDINFO.json` (title, engine, UI and ARM-core commits, build profile, each exe's SHA-256). Every release so far is Windows-only, so a plain `^v\d+\.\d+\.\d+$` tag filter (unlike Emerald, which had an Android-only v0.1.8). Downloads of v0.0.8: FireRed 2,473, LeafGreen 678.
- **Package:** `FireRedRecomp-windows-x64-v0.0.8.zip`, 63,984,492 bytes, SHA-256 `04f678d7…ad8947`; `LeafGreenRecomp-windows-x64-v0.0.8.zip`, 63,970,383 bytes, `67579734…5d9346`; both equal GitHub's digests and `BUILDINFO`. No top-level folder, 127 entries each, identical apart from the exe: `FireRedRecomp.exe` / `LeafGreenRecomp.exe` (161 MB; SHA-256 `25fd2f6e…f3cf0` / `2c0fbfa0…bb4`, equal to `BUILDINFO`), SDL2 and MinGW runtime DLLs, fonts and images, one bundled mod (`pokemon-gen3.enhancement.widescreen`, Adaptive Overworld), `overlay_toolchain\` (TinyCC for mod overlays), a short README, licence.
- **Game code:** the exe holds the game's ARM code statically translated to C and compiled (function names from `pret/pokefirered` appear as `gf_*` symbols); the generated C is gitignored. That is recompiled game code in the release asset, so `archive: false`.
- **Network:** imports only `WS2_32`. No update check, no telemetry, no URL other than GitHub help links (imgui FAQ, redumper, a toolchain page in the shared launcher UI). Netplay (Link Cable): LAN and Direct IP; online lobbies with optional Discord sign-in, but unlike the Emerald build no lobby host is compiled in (no `retcomm.net` or `ws://` string, and the CMake file sets none), so the online lobby needs a server address (`lobby_url`) set by the player. A localhost TCP debug port (FireRed 19852, LeafGreen 19862) is for development.
- **Diagnostics:** new since Emerald v0.1.7: a local replay recorder for bug reports (up to an hour of checkpoints) writes `diagnostics\replays\` and session JSON beside the exe. Local only; Diagnostics setting or `GBARECOMP_DIAGNOSTICS=0` turns it off. Not preserved (not player data).
- **Input:** FireRed (USA) v1.0 / rev 0, `BPRE`, SHA-1 `41cb23d8dccc8ebd7c649cd8fbb58eeace6e2fdc`; LeafGreen (USA) v1.0, `BPGE`, SHA-1 `574fa542ffebb14be69902d1d36f1ec0a4afd71e`. The v1.1 (Rev 1) dumps (`dd5945db…`, `7862c67b…`), cleaned, trimmed and patched ROMs are refused. Plus the retail GBA BIOS (`gba_bios.bin`, SHA-1 `300c20df…`), which is recompiled and run.
- **Saves and settings:** as Emerald: `<rom>.sav` beside the ROM given, so `provide.copyTo` `firered_usa.gba` / `leafgreen_usa.gba` keeps the save in the game folder. `config.ini`, `keybinds.ini`, `rom.cfg`, `bios.cfg`, `runtime_prefs.ini`, `imgui.ini`, `mods\state.toml`, `recomp_cache\` and the `.sav` are preserved. `--rom` not passed (the repo's own `recomplauncher.json` passes `--rom {game}`, but that skips the game's launcher and its saved display settings, as with `emerald`/`mksc`).
- **State:** in-development preview. Boots through the BIOS into gameplay; untested paths interpreted, then JIT-compiled and cached. Adaptive Overworld starts off in a fresh extraction (Mods > Adaptive Overworld > Fit to screen).

**Couldn't verify:** that the hand-built exes are exactly the listed commits; where save states go; whether a default lobby host is assembled at run time; gameplay.

## ruby + sapphire: mstan/RubySapphireRecomp v0.0.11 (two new entries)

**Verdict: low. Add as two entries, `ruby` and `sapphire`, both `archive: false`.** Same layout as FireRed/LeafGreen: one repository and release, a separate zip and exe per game. Neither game is in the catalog.

- **Who:** mstan, as above. Repository from 2026-06-22, 30 stars, 4 forks, 52 commits (mstan 49, elripalda 3). PolyForm Noncommercial 1.0.0 plus `PERMISSIONS.md`.
- **Releases:** v0.0.2 (2026-06-23) to v0.0.11 (2026-11-11), all hand-uploaded by mstan, no workflows; `SHA256SUMS.txt` and `BUILDINFO.json` since v0.0.7. All Windows-only so far. Downloads of v0.0.11: Ruby 909, Sapphire 431.
- **Package:** `RubyRecomp-windows-x64-v0.0.11.zip`, 59,669,302 bytes, SHA-256 `95318a7e…5c86`; `SapphireRecomp-windows-x64-v0.0.11.zip`, 59,736,258 bytes, `12b0377a…b21d`; both equal GitHub's digests and `BUILDINFO`. No top-level folder, 130 entries each, identical apart from the exe: `RubyRecomp.exe` / `SapphireRecomp.exe` (SHA-256 `2928661a…ffb2` / `d9fb62de…4711`, equal to `BUILDINFO`), SDL2 and MinGW DLLs, assets, two mods (Adaptive Overworld; Absolute RTC, MIT, off by default), `overlay_toolchain\` (TinyCC), `CaptureDiagnostics.cmd`, README, licence, `PERMISSIONS.md`.
- **`CaptureDiagnostics.cmd`:** read in full; harmless. It finds the one `*Recomp.exe` beside it, sets `RECOMP_INPUT_REPORT` to a local file and runs the exe with `--launcher`, writing `launcher-diagnostics.log` and `controller-input.jsonl` beside the game. No network.
- **Game code:** recompiled game code in the exe, as above, so `archive: false`.
- **Network:** same as FireRed/LeafGreen: `WS2_32` only, no update check, no telemetry, no lobby host compiled in (`lobby_url` must be set for an online lobby); LAN and Direct IP netplay. Localhost debug ports Ruby 19872, Sapphire 19882. Same local replay recorder (`GBARECOMP_DIAGNOSTICS=0` turns it off).
- **Input:** Ruby (USA) Rev 1, `AXVE`, SHA-1 `610b96a9c9a7d03d2bafb655e7560ccff1a6d894`; Sapphire (USA) Rev 1, `AXPE`, SHA-1 `4722efb8cd45772ca32555b98fd3b9719f8e60a9` (the No-Intro "(USA, Europe) (Rev 1)" dumps, v1.1). **Not v1.0 and not Rev 2**, unlike FireRed/LeafGreen which want v1.0: the owner should check which revision their dumps are. Plus the retail GBA BIOS.
- **Saves and settings:** unlike FRLG and Emerald, this repo's CMake gives each game its own file names: `config_ruby.ini`, `keybinds_ruby.ini`, `rom_ruby.cfg`, `bios_ruby.cfg` (and `_sapphire`). Shared names: `runtime_prefs.ini`, `imgui.ini`, `mods\state.toml`, `recomp_cache\`. Save `<rom>.sav` beside the ROM given, so `provide.copyTo` `ruby_usa.gba` / `sapphire_usa.gba`. Since v0.0.10 the game's launcher imports a raw 128 KiB cartridge save (wrong sizes rejected) and keeps the old one as `<save>.bak`; both are preserved.
- **State:** in-development preview, same self-healing JIT. Adaptive Overworld is on with Fit to screen for fresh installs.

**Couldn't verify:** that the hand-built exes are exactly the listed commits; where save states go; whether a default lobby host is assembled at run time; gameplay.

---

## Part J

| Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|
| xgcModding/platinum | Pokémon Platinum (DS) | low-medium | add | `platinum` |
| cybervisi0n/pokeplatinum (compared, not a Radar pick) | Pokémon Platinum (DS) | low | optional alternative (entry in J-alt-entries.json) | `pokeplatinum` |

### xgcModding/platinum: Pokémon Platinum PC port with Lua mods

**Who and what.** The account is xgcModding: created 2026-09-15, it has one repo and one follower. The repo was created 2026-09-24 and has 25 stars, 2 forks, **no licence** and 10 commits: an initial code drop, then fixes up to 2026-10-27. The README says the port is AI-assisted and that the author did not do the decompilation. It is a pret/pokeplatinum source tree that pulls in cybervisi0n's libntr/libntrwifi/libntrdwc/libntrsystem through meson wraps, so it is built on **cybervisi0n/pokeplatinum** (see below). The README does not link that upstream and claims the upstream repo "contains the full decompiled game with assets", which is wrong: the upstream ships no assets and extracts them from your ROM. The upstream README also says cybervisi0n is not affiliated with any forks.

**Release.** Tags 0.1, 0.2 and 0.3, all uploaded by hand (uploader xgcModding). The Windows asset for 0.3 is `platinum-windows-0.3.zip` (43,107,157 B). Its SHA-256 `8c0cde3f…03d9b` matches GitHub's digest. It contains one top folder `platinum/` holding:
- `main.exe` (117.8 MB, with the COFF symbol table kept for the mod loader)
- SDL2, libffi-8, libenet-7 and the MinGW runtime DLLs
- `game.ini`, an empty `sim_config.ini`, and `firmware.bin` (1,584 B, synthetic and almost all zeros: no Nintendo firmware)
- `mods/` with 13 Lua mods and their `.ini` settings
- licences for Lua and libffi only

Defender found nothing in main.exe.

**Game code and assets.** main.exe is the compiled decompilation, which is game code, so the entry is `archive: false`. No assets ship. File > Import ROM… checks the header (`POKEMON PL` plus game code `CPU*`; there is special handling for Spanish `CPUS`) and extracts the data into `<exe dir>\assets`. There is no command-line ROM option, so the launcher cannot hand the ROM over and the import is a manual one-time step. The README says US and Europe both work. The upstream supports only US executable code, so CPUE is preferred.

**What the Lua mods can do.**
- **Lua sandbox:** `lua_mod.c` opens only the base, table, string, math and utf8 libraries. It removes `dofile` and `loadfile` and loads scripts as text only. There is no `io`, `os` or `package`/`require`, so Lua has no direct file or network access. The only file read is `game.read_file`, for files next to the script.
- **The game API makes that limit meaningless:** `mods/LUA.md` describes it as a generic libffi bridge. `game.symbol(name)` resolves any engine symbol from the exe's COFF table, and other calls read, write and copy raw memory and create native callbacks or hooks. LUA.md itself says this API "is not a sandbox for running untrusted code".
- **Native DLL mods:** `mod_loader.c` still `LoadLibrary`s native `.dll` mods found in `mods\`.
- **Conclusion:** treat a third-party mod like an exe. The 13 bundled mods are small, readable Lua that only change game rules.

**Network.**
- No update check and no telemetry.
- The original Nintendo WFC, GTS and Battle Tower HTTP code is compiled in. Its `nintendowifi.net` URLs are dead and it only runs if you choose Wi-Fi in game.
- ENet is used for the libntr LAN simulation, and only with `--net-host` / `--net-client`. The `sim_config.ini` in the repo has `ServerIp=127.0.0.1`; the one in the release is empty.

**Saves and settings.** All in the exe folder (startup sets the working directory to the exe folder): `save.bin`, `game.ini` (video, FPS, speed, camera, bindings), `sim_config.ini`, `imgui.ini`, `firmware.bin` (the import writes its Wi-Fi config header) and `mods\<mod>\<mod>.ini`. All of these and `assets` are in `preserve`.

**Lure signs.** None of the hard ones: downloads are free, the source is public and matches the shipped mod layout and strings, there is no password and no "executor". The weak signs are a fresh single-repo account, an uncredited copy of someone else's port, hand-built binaries, AI-assisted code and no licence.

**Verdict: low-medium. Add.**

### Alternative: cybervisi0n/pokeplatinum (compared)

**Who and what.** A fork of pret/pokeplatinum: account from 2022, 159 stars, very active (pushed 2026-11-28, five releases in November). It is built on cybervisi0n's own libntr suite (MIT). The README says no AI was used and that AI pull requests are rejected. It has a Discord.

**Release.** The latest is v0.2.4 (2026-11-22), uploaded by hand. `release_win64.zip` (42,873,931 B) matches its SHA-256 digest `b610a754…81212`. It is a flat zip: main.exe (118.4 MB), SDL2, ENet and MinGW DLLs, `firmware.bin`, `language.csv`, and `header.bin`, which is the 352-byte CPUE ROM header, Nintendo logo bytes included. Defender found nothing in main.exe. It also contains compiled game code, so the entry is `archive: false`.

**Features and limits.**
- US ROM code (CPUE01) only; other regions only swap in their text.
- A first-run dialog extracts the ROM into the exe folder.
- An F1 or ` settings and debug menu, 60 FPS and up to 20x 3D upscaling.
- LAN or internet local multiplayer, and Wi-Fi through the Poke Classic Network (beta), both opt-in.
- No update check. Saves go to `save.bin` (compatible with emulator and DS saves) and settings to `sim_config.ini` / `sim_config_prj.ini`, all in the exe folder.
- No Lua mods.

**Verdict: low.** It is the more trustworthy, better-maintained base, but it was not picked on the Radar. A validated entry is in `J-alt-entries.json`, kept out of `J-entries.json` so the merge does not add it automatically.

---

# Part K: F-Zero X (n64hub) and Kirby Air Ride (sonsegajp), with alternatives

Static analysis only: nothing downloaded was run, loaded or installed. Each Windows zip went into its own empty folder under `audit31\K\<name>\`, matched GitHub's asset digest, was listed with Windows `tar.exe`, and only the main exe was extracted and Defender-scanned (`-ScanType 3 -DisableRemediation`). Imports and strings were read from the bytes; source through the GitHub API.

| Game | Project | Verdict | Decision | Slug |
| --- | --- | --- | --- | --- |
| F-Zero X | Zorkats/G-Diffuser v1.2.3 (alternative found) | low-medium (update check on by default; needs 64DD dumps) | **add** (main) | `gdiffuser` |
| F-Zero X | n64hub/f-zero-x-recomp v0.1.16 (Radar pick) | low-medium (AI-written, hand-uploaded) | **add** (as `alternativeTo: gdiffuser`) | `fzerox-recomp` |
| Kirby Air Ride | sonsegajp/Kirby-Air-Ride-Recompiled v1.3.1 (Radar pick) | low-medium offline, medium for online play | **add** | `kirbyairride` |
| Kirby Air Ride (alts) | SeanMott/KAR-Static-Recomp, LeftInWalmart/KirbyAR-Decomp-Public, doldecomp/kar | - | skip (no releases / decomp only) | - |

## gdiffuser: Zorkats/G-Diffuser v1.2.3 (new entry, the better F-Zero X port)

**Verdict: low-medium. Add as `gdiffuser`, the main F-Zero X tile.** A decompilation-based source port (inspectredc/fzerox decomp + Kenix3/libultraship, the Ship of Harkinian / Starship engine), far ahead of the recomp in features and community.

- **Who:** Zorkats, a 2021 account with 42 repos and 31 followers. Repo created 2026-06-20, 338 stars, 11 forks, last push 2026-11-19. 140 commits by the author plus contributors (FeedMana for macOS, izzy2lost and airon-main for Android, NewGBAXL for lighting). MIT (GitHub shows NOASSERTION because of the multi-licence `LICENSES/` folder). Active Discord. No AI disclosure found.
- **Releases:** built and uploaded by **GitHub Actions** (`release-windows.yml` etc.), with a `SHA256SUMS` file. Stable v1.2.0 to v1.2.3 (2026-11-01/04); `v1.3.0-rc1` and a rolling `nightly` are prereleases, which the entry ignores (and the asset regex `^G-Diffuser-v[\d.]+-windows-x64\.zip$` excludes them).
- **Package:** `G-Diffuser-v1.2.3-windows-x64.zip`, 8,127,887 bytes, SHA-256 `fd92ab7998a32a3d6d8adab7e6c1d399d62ed6ef32320ddba8fd0d4a137d5d72`, equal to GitHub's digest. One top-level folder `G-Diffuser\` (unwrapped): `G-Diffuser.exe` (13 MB), `gdx-extract.exe` (asset extractor), `gdx-update.exe` (self-updater), `gdiffuser.o2r` (only MIT Fast3D shaders), `decomp-recipes\` (CC0 YAML describing where assets sit in the ROM, no asset data), `shaders\`, fonts, licences, `gamecontrollerdb.txt`. **No game code or assets**: `fzerox.o2r` is generated locally from your ROM. `archive` stays default.
- **Network:** imports WinHTTP. On launch it asks `api.github.com/repos/Zorkats/G-Diffuser/releases/latest` (stable channel) for a newer build, on by default (`gEnhancements.Updates.AutoCheck`, default 1, in `port/gdx_update_ui.cpp`); the tooltip says so. There is no env var: untick **Check for updates at launch** in F1, or set `CVars.gEnhancements.Updates.AutoCheck` to 0 in `gdiffuser.cfg.json`. The updater only downloads that repo's release assets and applies them with `gdx-update.exe`. Discord Rich Presence is compiled in but off by default. v1.2.3 imports no Winsock; the G-NET LAN/online lobby (`port/gdx_net_*`) arrives in the 1.3 rc/nightly builds. Defender: no threats.
- **Dumps (all three required; setup will not finish without them):** F-Zero X (USA) rev 0, big-endian `.z64`, SHA-1 `5f658e88ffa9de23cba6986a8fd3d3a90d7b4340` (same dump as the recomp); the **English-translated Expansion Kit disk** `baserom.translated.ek.ndd` (SHA-1 `fde9fa6f...`; the retail Japanese disk `7e8badf8...` is recognised but refused), a fan-patched 64DD image; and a **64DD IPL ROM** `N64DDIPLROM.n64` (Japan retail `bf861922...`, or the US prototype `3c5b93ca...` as `64DD_IPL_US_MJR.n64`). PAL and JP cartridge SHA-1s are in the exe but not offered yet (JP is the next planned feature).
- **ROM hand-over:** the first-boot wizard auto-detects those three names beside the exe, so the entry has three `roms[]` with `copyTo` to them (the IPL and disk keep their extensions, so the launcher copies them byte for byte; the cart is converted to `.z64`). The player then clicks **Build game data and continue** once.
- **Data:** always portable (`port/gdx_firstboot.cpp`: "AppData/XDG are never touched"): `gdiffuser.cfg.json`, `imgui.ini`, `gdx_firstboot.cfg`, generated `fzerox.o2r` / `fzerox-disk.o2r` / `n64ddipl.o2r`, `media\` (managed disk copy and its 64DD save journal), `saves\`, `mods\`, `music\`, `exports\`, `logs\`. All in `preserve`.
- **Open issues (13):** cosmetic glitches (#72, #67, #69), slang shaders (#64), Steam Deck/macOS performance; nothing about security.
- **Owner must know:** without the translated Expansion Kit disk and a 64DD IPL dump the game will not start, hence the recomp below as an alternative.

## fzerox-recomp: n64hub/f-zero-x-recomp v0.1.16 (new entry, alternative)

**Verdict: low-medium (provenance). Add as `fzerox-recomp` with `alternativeTo: gdiffuser`.** An N64Recomp + N64ModernRuntime + RT64 + RecompFrontend static recompilation using the same decomp's symbols. README: "Made with AI. Almost all of the code, documentation and tests in this repo were written by AI agents (Claude)".

- **Who:** the n64hub organisation (created 2026-10-23, 21 original repos: the Mario Party 1-3 ports already in the catalog, Excitebike 64, Turok, Rush 2049, Perfect Dark, etc.). Repo created 2026-10-25, 12 stars, 1 fork, 0 open issues, pushed 2026-11-27. Commits: amazingalek 128 (2013 account, the Mario Party maintainer audited in group 19), Fridolin86 40 (2021 account, 0 public repos). GPL-3.0. CI (`ci.yml`) checks the repo but cannot build the game without a ROM.
- **Releases:** v0.1.0 to v0.1.16 (2026-10-26 to 11-18), built on the maintainer's PC by `tools/release.sh` and uploaded by hand (amazingalek; v0.1.11 by Fridolin86). `FZeroXRecompiled-v0.1.16-windows-x64.zip`: 22,689,931 bytes, SHA-256 `1c1e21fa4d6f716e5dd5cafc76b79524e69c3e58b89df637677892415dd4a83e`, equal to GitHub's digest.
- **Package:** one top-level folder (unwrapped): `FZeroXRecompiled.exe` (16 MB), `SDL2.dll`, `dxcompiler.dll`, `dxil.dll`, `assets\` (UI fonts and icons), `recompcontrollerdb.txt`, `LICENSE`. Generated code only, no ROM data, like every N64Recomp port. `archive` stays default.
- **Network:** none. No WinHTTP/WinINet/Winsock/URLMon imports; the only URLs are font licence strings; one `ShellExecute` (opening folders from the UI). Defender: no threats. (There is also a separate browser build at n64hub.com, not involved.)
- **Dump:** F-Zero X (USA) first release `CFZE`, 16 MiB `.z64`, SHA-1 `5f658e88ffa9de23cba6986a8fd3d3a90d7b4340` (librecomp XXH3 `0xb7aa6356aa4e29e9`, `game_id` `fzerox.n64.us.1.0`). Other regions, revisions and the 64DD kit are refused.
- **ROM hand-over:** librecomp stores the validated ROM as `%LocalAppData%\FZeroXRecompiled\fzerox.n64.us.1.0.z64`, so the entry copies it there (Mario Party pattern). `main()` takes only `--boot` and `--window WxH`, no ROM path.
- **Data:** `%LocalAppData%\FZeroXRecompiled\` (`general.json`, `graphics.json`, `sound.json`, controls, `saves\`, `mods\`); `portable.txt` beside the exe keeps it all there. Nothing to preserve in the game folder. The repo's own `recomplauncher.json` manifest confirms these paths.
- **Features:** widescreen with border removal and 16:9 HUD, interpolation to the display's rate, audio and SRAM saves, four-player VS Battle with per-pad assignment, N64Recomp mods (`fzerox`) and texture packs.
- **Why not the main tile:** far fewer features than G-Diffuser (no Expansion Kit, no enhancement menu) and younger, but it needs only the cartridge ROM and has no network code, so it is the fallback if the 64DD dumps are missing.

## kirbyairride: sonsegajp/Kirby-Air-Ride-Recompiled v1.3.1 (new entry)

**Verdict: low-medium offline, medium if you use Online. Add as `kirbyairride`.** A from-scratch PowerPC static recompiler plus its own GameCube runtime (Aurora/WebGPU-Dawn for GX, HLE OS/DSP/AX), same author and design as Sonic Adventure 2 Battle Recompiled. No other Kirby Air Ride PC port has a release.

- **Who:** sonsegajp, a 2019 account with 16 repos and 13 followers (SaturnRecomp 35 stars, SA2B Recompiled, PokeRecomp). Repo created 2026-10-25, 29 stars, 3 forks, 6 open issues, last push 2026-11-03. 23 commits, all by the author and every one `Co-Authored-By: Claude Opus 5.5`, so AI-written. Licence PolyForm Noncommercial 1.0.0. No CI workflows.
- **Releases:** hand-uploaded by the author. v1.2.0 to v1.3.1 (2026-10-26 to 11-03) hold the game zip; `server-1.x` and v1.1.1 hold only `AirRideServer-win64.zip`, so the entry sets `releaseTag` `^v\d` and the asset regex `^KirbyAirRideRecompiled-[\d.]+-windows-x64\.zip$` (excludes `KarMapEditor-*` and `HyruleField-*`). `KirbyAirRideRecompiled-1.3.1-windows-x64.zip`: 76,702,640 bytes, SHA-256 `f84156a476156987640d195cff8db19befad63d197d4e76e06a0de7831773fb9`, equal to GitHub's digest.
- **Package:** one top-level folder `KirbyAirRideRecompiled\` (unwrapped): `kirbyairride.exe` (7 MB, unsigned), `kirbyairride.lib` (import library for linking the module), `webgpu_dawn.dll`, `SDL3.dll`, `dxcompiler.dll`/`dxil.dll`, `libpng16.dll`, `zlib1.dll`, VC++ runtime DLLs, `Kirby Air Ride (8 players).bat` (just `start kirbyairride.exe --8p`), README, licences, and `tools\llvm\clang.exe` + `lld-link.exe` (stated to be the unmodified official LLVM 19.1.5, version string agrees; unsigned, not byte-compared with LLVM's installer). **No game code or data**: `kirbyairride_game.dll` is built on your PC from your disc. `archive` stays default.
- **Setup (docs/SETUP.md):** first start shows Your Disc, then recompiles the disc's `main.dol`/RELs to C++ and compiles/links them with the bundled clang into `kirbyairride_game.dll` (+ `.txt` of what it was built from) beside the exe; a few minutes. It rebuilds after every program update and whenever the disc path, size or date changes, so the launcher always passes the same path. `CreateProcess` is the compiler launch. Defender: no threats on `kirbyairride.exe` or `clang.exe`.
- **Network:** imports Winsock only (no WinHTTP/WinINet), and nothing runs until the player picks ONLINE in Select Mode (`src/runtime/online_menu.cpp`). Then: a TCP/UDP client to the official master server, compiled in as a bare IP `74.208.169.223:25565` (not in the source; `KAR_ONLINE_MASTER` at build time), with accounts (username + password, scrypt/HMAC login, "Remember Me" stores `online_token` in `kirbyairride-settings.ini`), a server browser, lobby chat, STUN to `stun.l.google.com` and `stun.cloudflare.com`, peer-to-peer or relayed lockstep netplay, and a host sending its custom map files to players who lack them. A self-run dedicated server (Python, in the repo and as `AirRideServer-win64.zip`) can replace the official one. No update check, no telemetry, no crash upload. There is nothing to put in `env`.
- **Dump:** Kirby Air Ride (USA) `GKYE01`, `.iso/.gcm/.ciso/.rvz/.wia`, trimmed or not; setup checks the `main.dol` (5,514,016 bytes, SHA-1 `977533bb96e6a16e127946396489be1b4164ac42`), so the entry matches on the disc ID rather than an image SHA-1. Other regions are refused.
- **ROM hand-over:** `--iso <image>` (or a bare path) sets the disc for setup and play; the game keeps reading the image while it runs. It is also remembered in `disc.txt`.
- **Data:** all beside the exe: `kirbyairride-settings.ini`, `saves\MemoryCardA.raw` (Dolphin-format card), `mods\maps\`, `disc.txt`, the built module(s), `setup.log`, `kirbyairride.log`. All player files are in `preserve`.
- **Side downloads (not installed):** `KarMapEditor` (a .NET map editor that reads game files through `kirbyairride.exe --extract`) and `HyruleField-1.3.1.zip`, a City Trial map built from Ocarina of Time's Hyrule Field (via Ship of Harkinian scene data), i.e. redistributed Nintendo assets. Leave them out.
- **Open issues:** #1 City Trial online lag/freeze (fixed in 1.3.1), #2 widescreen culling and lighting flicker offline, #3 X/B swapped on XInput pads, #4 no exit-to-desktop.
- **Alternatives:** SeanMott/KAR-Static-Recomp (2025, 1 star) and LeftInWalmart/KirbyAR-Decomp-Public (Rust + Bevy, 0 stars) have no releases; doldecomp/kar and wowjinxy/KAR are decompilations with no PC build; UnclePunch/KAR-Deluxe is a Dolphin mod pack. Nothing better to propose.

---

# Part L: Chrono engine reimplementations

| Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|
| TemplarServant/BelthasarProject | Chrono Trigger (SNES, USA) | low-medium | add | `chronotrigger` |
| power-pudu/egg-of-time | Chrono Trigger (DS) | low-medium | add | `chronotrigger-ds` (alternativeTo chronotrigger) |
| sp-hy/OpenCross | Chrono Cross (PS1 discs; RDE on Steam) | low-medium | add | `chronocross` |

## TemplarServant/BelthasarProject (Chrono Trigger, SNES)

- **What it is.** A native C re-implementation of the SNES game's engine (field VM, battles, menus, overworld, sound driver), each routine checked against the original ROM running in an embedded LakeSnes core (the zelda3 method). Not a static recompilation and not an emulator at runtime. Preview: one New Game to The End route is graded against the cartridge (166 of 166 legs on the cartridge's clock); the author says it is not yet verified playable start to finish.
- **Repo.** Created 2026-10-11, 66 stars, 712 commits, active (pushed today). Owner account created 2026-04-20 with this one repo. MIT licence. Heavily AI-written: 106 commits by the `claude` account and many "Co-Authored-By: Claude" trailers; the repo ships CLAUDE.md and .claude/ agents and skills.
- **Releases.** Tags `v0.N.0-preview` (prerelease), every asset uploaded by github-actions[bot] (release.yml, built without a ROM). v0.28.0-preview windows zip 55.6 MB, SHA-256 matched the API digest.
- **Zip contents.** One top folder: Belthasar.exe (2.75 MB, unsigned, Defender clean), SDL2.dll, ct_mapedits.dat (the project's own 2 KB map-edit table, also in the repo), README.txt, LICENSE, CREDITS.md, and `setup/`: the oracle ct.exe, a pruned Python 3.13 runtime (548 files) and `setup/kit/` (the repo's Python setup tools, sources and notes). The bundled Python folder also holds `python-3.13.17-amd64.exe` (30 MB), which is the python.org installer left in the CI tool cache that package.py copies; nothing references or runs it. **No game data**: everything game-derived is made on the player's machine. `archive` stays true.
- **Game files read.** Only the ROM: Chrono Trigger (USA), 4,194,304 bytes headerless (copier header stripped), SHA-1 `de5822f4f2f7a55acb8926d4c0eaa63d5d989312` (No-Intro), CRC32 2D206BF7; other regions refused. The setup copies it to `Chrono_Trigger_USA_SNES.sfc` and makes `ct_assets.dat` (graphics, maps, text, tables) from it; at runtime the engine reads only ct_assets.dat. Optional: the Steam release's `resources.bin` (found via libraryfolders.vdf) for the widescreen side margins (`ct_wide.dat`).
- **Setup flow.** Belthasar.exe with no arguments shows its ROM screen; if `Chrono_Trigger_USA_SNES.sfc` is already beside the exe it verifies it and starts the setup itself (launcher_ui.cpp line 236), running `setup\python\python.exe` hidden (CREATE_NO_WINDOW), about 15-20 minutes. The entry uses `provide.copyTo` = that filename, so the first Play goes straight into the setup. On an update, `CtLauncherReady` checks that the data's tables match this build; if not, the ROM screen reruns the setup by itself (in afterUpdate).
- **Network.** None in the game: no WinHTTP/WinINet/Winsock imports, the only URL string is an ImGui FAQ link; src/ and platform/ have no network code. The setup does not download (only the developer tools fetch_saves.py and get_imgui.py use urllib). No update check or telemetry, so no `env` needed.
- **Saves and settings.** All beside the exe: `ct_sram.srm` (8 KB battery save), `ct_settings.ini` (F1 options), `ct_assets.dat`, `ct_wide.dat`. Versions up to 0.5.0 used %APPDATA%\BelthasarProject\Belthasar\ and are copied in once. All in `preserve`.
- **Runtime needs.** The exe imports VCRUNTIME140 and VCOMP140 (OpenMP), which are not in the zip: needs the VC++ 2015-2022 x64 redistributable.
- **Lure signs.** None: open source, CI-built, no locked downloads, ROM-only input with a hash check.
- **Verdict: low-medium.** Not low because of the young single-repo account, the heavy AI authorship and preview quality. **Decision: add** as `chronotrigger`.

## power-pudu/egg-of-time (Chrono Trigger DS), compared with BelthasarProject

- **What it is.** A static recompilation of the Nintendo DS version: the DS ARM9 code (main + 19 overlays, described by dsd symbol/relocation configs) is translated to C on the player's machine and compiled into `game\eggoftime_game.dll`, loaded by a runtime that stands in for the DS hardware. Different game version from Belthasar's SNES original (the DS one adds the Lost Sanctum, Dimensional Vortex and an extra ending), so both are worth listing.
- **Repo.** Created 2026-10-26, 141 stars, 212 commits, very active (pushed today). Owner account created the same day, two repos (this and a save editor). MIT licence. The README states Claude did the reverse engineering and wrote the recompiler, runtime and docs; every recent commit carries a Claude trailer. Ko-fi link, no paywall.
- **Releases.** Stable tags v1.3.0 to v1.5.3 (not prerelease), every asset uploaded by github-actions[bot]. v1.5.3 windows zip 132.7 MB, SHA-256 matched the API digest.
- **Zip contents.** One top folder `Egg of Time/`: Egg of Time.exe (3.98 MB, unsigned, Defender clean), SDL3, FFmpeg (avcodec/avformat/avutil/swscale/swresample, for video cutscene mods), librashader, libcurl, mods\ readmes, and `kit\`: dsd.exe (the ds-decomp tool), embeddable Python 3.11, LLVM/clang (50 files), xdelta3, the recompiler scripts, the runtime as libeggoftime.a + headers, and the dsd configs (addresses and symbol names only, per region). **No ROM, game code or assets.** `archive` stays true.
- **Game files read.** Only the ROM, copied to `rom\CT.nds` (game_build.c: loads the ROM argument, else rom/CT.nds; asks for one if neither). Accepted dumps: USA YQUE SHA-1 `11f9e8204e484eab42181b210c9f214584be75bf` (preferred), Europe YQUP `a6c69d78...`, Japan YQUJ `afc91a3f...`; anything else refused. Optional: the Steam release's files for extended map tiles (opt-in, Connect Steam version, `EGG_STEAM_DIR`). Translation patches in mods\translation are applied in memory at build time.
- **Setup flow.** `provide.copyTo` = `rom\CT.nds`; first Play builds the game (a few minutes, progress bar). On update the build reruns only if the recompiler changed (kit.id); the README's update path is unzip-over-the-old-folder, so `game` and `rom` are in `preserve`.
- **Network.** Strings in the exe: only retroachievements.org URLs; libcurl is there for RetroAchievements, which logs in only after the player enters an account (token in retroachievements.ini). No update check, no telemetry. Steam playing status / ending achievements (commits after v1.5.3, via a 32-bit `egg-steam.exe` helper that loads the player's own Steam copy's steam_api.dll) are opt-in and local-client only. No env needed.
- **Saves and settings.** `rom\CT.sav` (in-game saves), `rom\CT.state` (F5/F7), `eggoftime.ini`, `controls.ini`, `local_achievements.ini`, `eggoftime.log`, all beside the exe.
- **Runtime needs.** UCRT only (part of Windows 10/11); nothing else to install.
- **Lure signs.** None.
- **Comparison.** Egg of Time is the more finished player release (stable versions, endings reported playable, minutes-long build, many mods, RetroAchievements) but is the DS version; Belthasar is the SNES original, more rigorously verified routine by routine, but a preview not yet confirmed playable to the end and with a 15-20 minute setup and a VC++ runtime need. Both sound: propose both, Egg of Time as `chronotrigger-ds` with `alternativeTo: "chronotrigger"`.
- **Verdict: low-medium.** Not low because of the one-month-old account created with the repo and the fully AI-written code. **Decision: add** as `chronotrigger-ds`.
## sp-hy/OpenCross (Chrono Cross)

- **What it is.** A C++20 replacement engine for Chrono Cross (SDL3 GPU API: Vulkan or Direct3D 12), not a recomp or emulator. Its main target is **Chrono Cross: The Radical Dreamers Edition** (Steam): dropped into the RDE folder it reads RDE's `data\cdrom.dat` and related files and uses RDE's Steam saves. It also plays the **original PS1 discs** (USA SLUS-01041/01080, Japan SLPS-02364/02365) from images or a CD drive. The entry uses the PS1-disc mode, which fits the launcher's ROM hand-off; RDE owners can point `[Paths] GameDir` at the install.
- **Repo.** Created 2026-10-17, 42 stars, 270 commits (sp-hy 216, three outside contributors), active. Owner account from 2014, 19 repos, author of CrossFix (an RDE fix mod). GPL-3.0-or-later. No AI trailers, but the repo has an AGENTS.md for coding agents. Side note: one of the owner's other repos (Wand-Enhancer) is DMCA-blocked as of 2026-11-18; it has nothing to do with this project.
- **Releases.** Stable tags (v0.7.6 to v0.8.2 in 5 days). release.yml builds on windows-latest from the tagged commit and runs `gh release create`; uploader github-actions[bot]. Assets: bare `opencross.exe` (18.8 MB) and `XINPUT9_1_0.dll` (101 KB, a proxy that adds an OpenCross button to RDE's own launcher; not needed outside RDE). Both SHA-256 matched the API digests.
- **Contents.** opencross.exe is unsigned, Defender clean, statically linked (no VC++ runtime needed); it loads steam_api64.dll only when Steam is turned on. **No game data**; `archive` stays true.
- **Game files read.** RDE mode: the install's `data\cdrom.dat` etc. Disc mode: the images (`.cue`/`.bin`, `.chd`, `.iso`, `.img`, `.ccd`, `.mds`, `.pbp`, `.m3u`), recognised by contents, the boot executable checked by SHA-256 (USA build `9a5453bf...cdda47`). Optional PS1 BIOS only for the Japanese kanji font. Search order with `Source=auto`: RDE install (GameDir, else the exe folder and 12 parents), then Disc1/Disc2/DiscDir, then images next to the exe, then optical drives. The entry copies the two discs beside the exe (`provide.copyTo`), so no ini is needed and first-launch defaults (16:9, 1280x720) are kept.
- **Network.** At every start (unless OC_QUIET, which also mutes audio and makes the window unfocusable, so unusable) it GETs api.github.com/repos/sp-hy/OpenCross/releases/latest and toasts if newer; the Update tab downloads opencross.exe (+ the proxy) with size and SHA-256 checks and swaps it by rename. No ini key turns the check off, so no `env`; the notes tell the owner to leave updates to the launcher. Opt-in, off by default: multiplayer (wss://opencross-multiplayer.sphy.workers.dev, random PlayerId), the GameFAQs guide overlay (downloads and caches a guide), Steam presence and achievements. No telemetry.
- **Saves and settings.** Disc mode: `%LOCALAPPDATA%\OpenCross\saves\usa` (or `\jp`), changeable with `[Paths] SaveDir`. RDE mode: RDE's own `Documents\My Games\...\Steam\<id>\save.dat`. `opencross.ini`, `achievements.txt`, `opencross.log` beside the exe; mods in `mods\`.
- **Lure signs.** None: open source, CI-built, no locked downloads, the game files stay the player's.
- **Verdict: low-medium.** Established author and clean build pipeline, held back from low by the always-on update check and in-place self-updater. **Decision: add** as `chronocross`.
