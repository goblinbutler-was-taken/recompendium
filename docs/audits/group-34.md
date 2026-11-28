# Group 34 audit: Radar picks of 2026-11-27 (batches 5 and 6)

# Part N (group 34): Xenogears

| Project | Stars | Verdict | Decision | Slug |
|---|---|---|---|---|
| Roman215/Weltall | 225 | low-medium | add | `weltall` |
| opokxeno/xenogears-recomp | 82 | medium | skip (abandoned by its author) | - |
| blizz127/xenogears-decomp-port | 15 | medium | hold (early preview) | - |

Xenogears is not in the catalog yet. Weltall is the clear pick. The other two are not good enough to list as `alternativeTo`.

## Roman215/Weltall (UE5 reimplementation): low-medium, add

- **What it is:** a reimplementation of Xenogears in C++ on Unreal Engine 5.8. It is not an emulator and not a recompilation. `WeltallCore` is engine-free C++ with about 1,300 unit and "oracle" tests, which compare its results with the original code run in an emulated CPU. The README says both discs play start to finish and the author has finished a playthrough.
- **Repo:** MIT licence. The account is 12 years old (2014). The repo was created 2026-10-07 and has only 15 squashed commits, all by Roman215. There are no AI agent files. There are Sponsors and Ko-fi links but nothing is locked or paid. v1.0.0 to v1.0.4 came out in November 2026.
- **Releases:** the author uploads them by hand. There is no CI: `Scripts/release.py` and `package.py` build them on his own machine with UE BuildCookRun (`-nodebuginfo`; the symbols zip stays private). So the binary cannot be matched to the source.
- **What it reads from the discs:** everything (maps, models, textures, music, text, movies), at run time from the images in `Games\`. It scans subfolders and identifies each disc by its contents.
  - Accepted: USA Disc 1 **SLUS-00664** and Disc 2 **SLUS-00669**, or an English undub. The exe also knows SLPS_011.60/011.61, but only for dumping files: Japanese retail discs do not play.
  - Formats: .bin/.cue, raw .img, or .chd made from those (movie audio intact). A 2048-byte .iso plays but its movies are silent. PBP and ECM must be converted first.
  - Disc 2 can be added later. Fan translations patched onto the USA discs also work.
  - There is also a `-Games=<dir>` command-line override.
- **Download:** `Weltall-1.0.4-Windows.zip`, 88.7 MB. SHA-256 6d8a89e3… matches GitHub's digest. The files are at the zip root, with no wrapper folder. It contains:
  - `Weltall.exe` (UE bootstrap)
  - `Weltall/Binaries/Win64/Weltall-Win64-Shipping.exe` (110 MB, unsigned, Defender clean)
  - Engine DLLs: D3D12, XAudio2, Ogg/Vorbis, tbb, dbghelp, NVIDIA Aftermath
  - a 38 MB pak/ucas
  - the author's own text story additions and example Disc 2 mod scenes
  - empty `Games/`, `Assets/` and `Mods/` folders
- **Game data:** none shipped. The cooked manifest lists only engine Slate, fonts, materials and localisation, plus project config, shaders and the AssetRegistry. There are no cooked game assets. `archive` stays at the default (true).
- **Network:** none found.
  - **Crash reporter:** the package has no `CrashReportClient.exe`, so crashes are only written to `%LocalAppData%\Weltall\Saved\Crashes`.
  - **Engine plugins:** the `.uproject` sets `DisableEnginePluginsByDefault: true` and enables only EnhancedInput and XInputDevice, so there are no analytics or online subsystems.
  - **Update check:** none. No source file uses `FHttpModule`, and the exe has no GitHub or API URL.
  - **URLs in the exe:** only stock engine strings (curl.se, the GPU vendor driver pages, google.com in the `HTTP TEST` console command, the CRC datarouter default).
  - **Env var:** none needed.
- **Saves and settings:** `%LocalAppData%\Weltall`. A `Portable` folder beside `Games` moves them next to the exe, so it goes in `preserve` along with Games, Mods and Assets. Save states use F5/F9. The game can import memory cards and emulator saves.
- **Lure signs:** none. The repo has full source, an established account and three platforms (Windows, Linux, Android).
- **Why not low:** the release is built by hand, is unsigned, and has squashed history.

## opokxeno/xenogears-recomp (PSXRecomp static recomp): medium, skip

- **Abandoned:** the README opens by saying the project is abandoned and points readers to the newer ports. It is also alpha, and only the opening has been checked.
- **Account:** created 2026-07-20, two days before the repo. The licence shows as NOASSERTION.
- **Releases:** built by GitHub Actions (github-actions[bot]), last one v0.11.3 on 2026-10-29, all marked prerelease. The Windows zip is 49 MB (hash matches).
- **Game code:** the zip holds a 150 MB `XenogearsRecomp.exe`. That is the game's own MIPS code, recompiled to x64, with disc overlays compiled in at build time. So it **ships game code** and would need `archive: false`. The zip also has the OpenBIOS image, `game.toml` and bundled mods.
- **How it plays:** you pick discs in its own launcher, and paths are saved in `settings.toml` beside the exe. Disc changes need a save, quit and re-select.
- **Decision:** no reason to list it next to Weltall.

## blizz127/xenogears-decomp-port (matching decomp + PsyCross): medium, hold

- **Releases:** uploaded by hand, several a day (v0.7.96-preview on 2026-11-27). The Windows zip is 4.9 MB (hash matches), with a SHA256SUMS file.
- **What's in it:** `runtime/xeno-port.exe`, SDL2 and OpenAL, plus `prepare-data/prepare.py` and `start-windows.py`.
- **Python needed:** you must run Python 3 to extract data from a raw single-track MODE2/2352 Disc 1 BIN into a data folder, then start the game through a Python script. That does not fit the launcher's exe/copyTo model.
- **Game content:** the exe is compiled from the decompiled game code, so it is effectively game code. The author's own follow-up audit found original game data and Sony library transcriptions in the v0.7.93 executables.
- **Gaps:** current builds skip all movies, and testing only reaches Lahan.
- **Decision:** revisit when it is a self-contained release with movies.

---

# Part O (group 34)

| # | Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|---|
| 1 | MnkyArts/ProjectAvalanche | SSX (2012) (Xbox 360) | low | add | ssx |
| 2 | vibecodekun/shantaerecomp | Shantae (GBC, 2002; not Risky's Revenge) | low-medium | add | shantae |

## 1. MnkyArts/ProjectAvalanche (SSX 2012)

Not in the catalog yet (no SSX entry).

- **Account / repo:** account from 2015, 79 public repos, 8 followers. Repo created 2026-10-20, 115 stars, 4 forks, 30 open issues, pushed 2026-11-22. History is squashed "Snapshot" commits (52 total); 22 carry Co-Authored-By trailers and the README says it is "built with help from Claude". MIT licence. Website projavalanche.com, Discord, wiki.
- **What it is:** not a recomp or decomp but a Rust/Bevy **reimplementation**: file formats and behaviour reverse-engineered from the retail Xbox 360 disc (Ghidra), rewritten as new code. No EA code or data in the repo or downloads. Real source tree (launcher, game, dedicated server, master server, movie decoder, vendored crates with a PATCHES.md).
- **Releases:** v0.3.0 to v0.4.2 (2026-11-08 to 2026-11-22), all built and uploaded by github-actions[bot] (`build.yml`), with GitHub SHA-256 digests. Assets: Windows `.zip` and `.tar.gz` (the launcher's own self-update uses the .tar.gz), Linux tar.gz, and server-only zips.
- **Windows asset:** `ProjectAvalanche-windows-x64.zip` (96.1 MB), SHA-256 6CA7B48F... matches the digest. **No top-level folder.** Contents: `Project Avalanche.exe` (launcher, 32 MB), `avalanche-game.exe` (163 MB), `avalanche-movie.exe` (sandboxed movie decoder for mods), `avalanche-server.exe`, `fonts\` (Noto, OFL), README.txt, third-party notices. Unsigned. Defender: no threats on the launcher and the game exe. No game code or assets, so `archive` stays true.
- **Setup:** in its own launcher: SET UP GAME DATA, pick the Xbox 360 ISO, Extract game data (about 4.7 GB) to `%LOCALAPPDATA%\Project Avalanche\GameData`. There is no command-line option for the ISO path (only `--setup` to open that page), so the entry lists the ISO for matching but hands nothing over. `PROJECT_AVALANCHE_HOME` would move the whole data folder (works on Windows too); left at the default.
- **Network:**
  - Launcher update check against `api.github.com/repos/MnkyArts/ProjectAvalanche/releases/latest` at start; it can download and replace its own files (SHA-256 checked). Off with `SSX_NO_UPDATE_CHECK=1` (or `--no-update-check`); entry sets the env var.
  - Online play: public server list from the project's master server (`masterlist.liamrbsn.com`, a personal domain, fixed in the code), LAN discovery, join by address. The HOST page can run a local dedicated server that is listed publicly unless "Listed on the public server list" is switched off; UPnP port mapping is opt-in.
  - Discord Rich Presence via the local Discord app (Settings, Discord turns it off).
  - Optional `avalanche://` link handler (HKCU\Software\Classes\avalanche), only when the user turns it on in Profile.
  - No telemetry found.
- **Dump:** SSX (2012) retail Xbox 360 disc as `.iso` (read only). README names no region or hash requirement; US is the safe choice. Optional from your own console: DLC packages (LIVE/CON/PIRS, STFS-hash checked), title update 1.02 or 3.02, level-15 tuner pack/save.
- **Saves / settings:** `%LOCALAPPDATA%\Project Avalanche\Saves\ssxvprofile`, `settings.json`, `game.log`, `DLC\`, `LauncherArt\` in the same folder. Nothing player-owned in the game folder, so `preserve` is empty.
- **Lure check:** none (CI releases with digests, old account, real source, no game data shipped). AI-assisted code is declared openly.
- **Verdict:** low. **Decision:** add as `ssx`.
## 2. vibecodekun/shantaerecomp (Shantae, Game Boy Color)

It is the **original 2002 Game Boy Color Shantae**, not Risky's Revenge and not a GBA game (it boots in GBA mode so the GBA-only extras show). Not in the catalog yet.

- **Account / repo:** account created 2026-09-14, 13 repos (mostly recomp experiments: nesrecomp, mspacmanrecomp, segagenesisrecomp, SuperMarioBrosNESRecomp, plus forks of gbrecompiled, recomp-ui and libretro bits), 1 follower. Repo created 2026-09-25, 12 stars, 2 forks, 36 commits by one author, **every one with a Claude Co-Authored-By trailer**, last push 2026-10-22 (nothing for a month). PolyForm Noncommercial 1.0.0. 11 issues, 10 closed (several by players: bad dumps accepted, IPS patch request).
- **What it is:** real source: mstan's gbrecompiled (author's `shantae` fork, submodule) and RetroPortingToolKit's recomp-ui (fork, submodule), plus game hooks in C (expanded widescreen view with a grown object table, smoother movement, transformation buttons, map screen, day/night clock), lots of differential/coverage check tools. Generated code is not committed; you build it from your ROM.
- **Releases:** v0.1.13 to v0.2.0 (2026-10-10 to 2026-10-22), **hand-uploaded by the author** (no workflows in the repo), GitHub digests present. Windows x64/x86/arm64 zips, Linux tarballs and AppImages.
- **Windows asset:** `shantae-recomp-0.2.0-windows-x64.zip` (85.5 MB), SHA-256 D85E17F1... matches the digest. One top folder `shantae-recomp-0.2.0-windows-x64/` with `shantae.exe` (103 MB, unsigned, Defender: no threats), ANGLE (libEGL/libGLESv2), SDL2, librashader, MinGW runtime DLLs, `assets\` (UI fonts and images) and the RetroArch `shaders\` tree (about 5,500 files). No ROM, but the exe is recompiled game code: `archive: false`.
- **Network:** no HTTP library imported (no WinHTTP/WinINet/curl); no update check or telemetry. The shared recomp-ui code brings ws2_32 sockets and netplay/Discord sign-in UI strings, but the exe reports "netplay disabled in this build". A "portable toolchain" page (links to TechnicallyComputers/retcomm-toolchains, for another console's BIOS rebuild) is shared UI and not used by Shantae. Nothing to switch off.
- **Dump:** Shantae (USA) GBC, No-Intro, SHA-256 1B92E22D5510C51BAB97D23074E4AAD7464D93EB15F7596EF7DA0A5EFA27A19D, CRC32 E994B59B (4 MiB, MBC5). The launcher verifies it and starts nothing else (World/Switch/Limited Run releases are not supported). SHA-1 not published and the owner has no copy yet, so the entry matches by name; add the SHA-1 once dumped. Optional IPS/BPS translation patches (FR/IT/PL/PT-BR, dance-floor fix) are applied in memory from the Mods page.
- **ROM hand-over:** the game's launcher asks for the ROM on first start and remembers it in `rom.cfg`; entry uses `provide.copyTo: shantae.gbc` (the name the repo uses) so the user picks it once beside the exe.
- **Saves / settings:** all next to the exe: in-game saves (`.sav`), save states (`.stateN`), `shantae.ini`, `runtime_prefs.ini` (shader preset, preemptive frames), `keybinds.ini`, `imgui.ini`, `rom.cfg`. None ship in the zip, so updates cannot overwrite them; listed in `preserve` anyway.
- **Lure check:** none of the usual signs (real buildable source, no password/paid download, ROM not shipped, verifies the dump). Flags: brand-new single-author account, entirely AI-written, hand-built unsigned exe, no CI, quiet since 2026-10-22.
- **Verdict:** low-medium. **Decision:** add as `shantae`.
