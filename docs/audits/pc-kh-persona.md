# PC mods audit: Kingdom Hearts (OpenKH + Panacea, Re:Fined) and Persona 3 Reload / 4 Golden / 5 Royal (Reloaded-II) (2026-11-04)

Static analysis only. Nothing downloaded was run, and no game folder was touched. Neither collection nor any Persona game is installed on this PC: there is no matching `appmanifest_*.acf` in the three Steam libraries, and no Epic manifest. The only trace is old Steam saves in `%APPDATA%\SEGA\P3R\Steam` (2024). Downloads are in `<scratchpad>\audit-kh1525\` and `<scratchpad>\audit-p3r\`. Imports and strings came from the `pe-imports.mjs` and `dino-strings.mjs` helpers, and source was read at the released commits.

| Component | Verdict | Key findings |
|---|---|---|
| OpenKH Mod Manager + Panacea (release2-1806) | **Low–medium (mods are unverified code)** | Uploaded by `github-actions[bot]` from run 39766498839 on hosted `windows-latest`, at the tagged commit `b67a7434`. Panacea's PDB path is the runner's (`D:\a\OpenKh\…`). Panacea is a `DBGHELP.dll` proxy and has no network code. The updater asks first but doesn't hash-check. Mods are git clones of a branch head and may ship native DLLs and Lua with `os`/`io`. Defender: clean. |
| LuaBackend (optional, v1.9.1-hook) | **Low–medium** | CI-uploaded. The Mod Manager downloads it from the latest GitHub release with no hash check. It opens Lua's `os` and `io` libraries for scripts. Its Discord-RPC code can register an HKCU `discord-<id>` URL handler. |
| Kingdom Hearts II Re:Fined (Codeberg) | **Low–medium (provenance)** | No releases. `ReFined.KH2.dll` and 7 module DLLs are hand-built (PDB path on the author's PC), unsigned, and committed to the mod repo. Their imports are clean: no sockets or HTTP, Discord only via the genuine Discord-signed `discord_game_sdk.dll`. Discord status is on by default. Only KH2 is released. |
| Reloaded-II 1.31.0 | **Low–medium (unverified mod code)** | `Release.zip` is **byte-identical** to the CI artifact of the tag's run. It injects into the game by design (`dll_syringe`: `CreateRemoteThread`/`WriteProcessMemory`). The self-updater asks first and checks integrity with xxHash64 from the same package, so it isn't an authenticity check. Mod and dependency downloads (GameBanana, GitHub, NuGet) are not hashed. It registers R2 link handlers in HKCU at each start. Defender: clean. |
| Persona Essentials 2.9.5 / P3R Essentials 1.3.0 / Unreal Essentials 2.0.3 | **Low–medium** | CI-uploaded (`github-actions[bot]`). Managed DLLs with no URLs or process-launch strings. Their update metadata names GitHub releases, plus (Persona Essentials and Unreal Essentials) a **plain-HTTP** NuGet feed `http://packages.sewer56.moe:5000`. |

**Entries: yes**, `kh1525` + `kh28` (sharing one OpenKH install) and `p3r` + `p4g` + `p5r` (sharing one Reloaded-II install). They are in `<scratchpad>\entries-pc-kh-persona.json`, and all 5 validate against the current schema; `store` and `setup` are already in it.

---

## 1. Kingdom Hearts HD 1.5+2.5 ReMIX / 2.8: OpenKH

### Store versions
- **Steam:** KINGDOM HEARTS -HD 1.5+2.5 ReMIX- is app **2552430**, and KINGDOM HEARTS HD 2.8 Final Chapter Prologue is app **2552440**. These are the 2024 Steam releases. The ids are hard-coded in OpenKH (`steam://rungameid/2552430|2552440`, `steam_appid.txt`) and match PCGamingWiki. Steam folders: `steamapps\common\KINGDOM HEARTS -HD 1.5+2.5 ReMIX-` and `…\KINGDOM HEARTS HD 2.8 Final Chapter Prologue`.
- **Epic** (the 2021 release) is fully supported by OpenKH itself. It finds the install from `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\*.item` (by `LaunchExecutable`) and launches through `com.epicgames.launcher://apps/…?action=launch&silent=true`. **The launcher's `store` field has no Epic option**, so `%GameInstall%` wouldn't resolve for an Epic copy. The tile still works, because Play only opens the Mod Manager. Only the `%GameInstall%` config-file shortcuts break.
- **Version tolerance.** Panacea finds the game functions by byte-pattern scans (`OpenKH.cpp` `Hook(…, pattern, mask)`), not by fixed offsets, so game patches usually don't break it. Mod Manager setup wants the worldwide release; Re:Fined says Japanese support is "underway".
- **Saves** (PCGamingWiki): `Documents\My Games\KINGDOM HEARTS HD 1.5+2.5 ReMIX\Steam\<id>` and `…\KINGDOM HEARTS HD 2.8 Final Chapter Prologue\Steam\<id>`. The Epic copies use `Documents\KINGDOM HEARTS HD …\Epic Games Store\<id>`. OpenKH doesn't touch them.

### Provenance
- **Repo.** `OpenKH/OpenKh` dates from 2018 and is Apache-2.0, with 102 forks. The last 100 issues and PRs come from 47 distinct authors, which looks organic. The project is well known (the documentation lives at openkh.dev).
- **Releases.** `.github/workflows/dotnet.yml` builds on every push to `master`. It runs on hosted `windows-latest`: `dotnet` build, then `msbuild` for Panacea, then `prepare-release.ps1` and the zip. `marvinpinto/action-automatic-releases` then publishes **two** releases with the same `openkh.zip`: a moving `latest` and a numbered `release2-<run>`.
  - `release2-1806`: `openkh.zip` is 80,525,177 bytes, SHA-256 `ae4c8b69…cb8d64`. That matches the GitHub digest and is identical to `latest`.
  - Uploader `github-actions[bot]`, run 39766498839 (push, success). The tag points at `b67a7434`, the run's `head_sha`.
  - The workflow uploads no artifact, so there's nothing to byte-compare. The bot upload from the tagged run is the evidence.
  - `OpenKH.Panacea.dll` embeds the PDB path `D:\a\OpenKh\OpenKh\OpenKh.Research.Panacea\Release\OpenKH.Panacea.pdb`, which is the hosted-runner layout.
  - `GET /releases/latest` currently returns `release2-1806`, not the moving `latest` tag. If it ever returns `latest`, the installed version just shows as "latest"; the bytes are the same.
- **Committed prebuilt DLLs.** `OpenKh.Research.Panacea\Dependencies\` holds BASS (`bass.dll`, un4seen, closed source), `bass_vgmstream.dll`, the vgmstream ffmpeg builds, libatrac9, libcelt, libg719, mpg123, speex and vorbis. CI copies them into the zip as-is, unsigned. The zip's copies have the same sizes as the committed ones (I compared sizes only, not hashes).
- **Signatures.** 28 of the 394 PE files are signed (Microsoft/.NET Foundation/BouncyCastle/SkiaSharp NuGet DLLs). Everything OpenKH-built is unsigned.
- **Requirements.** The tools are framework-dependent .NET 8 (`Microsoft.NETCore.App` + `WindowsDesktop.App` 8.0), so the .NET 8 Desktop Runtime x64 must be installed.

### Layout and what Play runs
- The zip has one top folder, `openkh\`, which the launcher's `contentRoot` strips.
- At the root:
  - `OpenKh.Launcher.exe`: a tool menu. "Open Mod Manager", update check.
  - `OpenKh.Tools.ModsManager.exe`: byte-identical to the launcher exe. It's a compatibility shim: started under that name, `LegacyInstallationMigration.TryStartModManager` forwards to `Apps\OpenKh.Tools.ModsManager.exe`.
  - `Apps\` holds the Mod Manager, about 40 editors and CLI tools, and the native DLLs.
- **Storage is the install folder.** `OpenkhInstallation.Directory` is the parent of `Apps\`. It holds `mods-manager.yml`, `mods-KH1|KH2|BBS|ReCoM|KH3D.txt`, `collection-mods-*.json`, `presets\`, `mods\<game>\<owner>\<repo>` (git clones), `mod\<game>\` (the built output Panacea reads), and `data\` (extracted game data, optional and large). The entry preserves all of these.
- **The Mod Manager has no command-line options.** `App`/`MainViewModel` read no args, so there is no "launch with mods" flag. **Play opens the Mod Manager.** You pick the game, then Build and Run.
  - Steam: Run appends `quick_launch=<kh1|kh2|bbs|Recom|kh3d>` to `panacea_settings.txt`, starts `steam://rungameid/2552430` (or `2552440` for `kh3d`), and closes itself.
  - Panacea then patches the collection menu, `LaunchGame(QuickLaunch)`, so the game goes straight into the chosen title.
  - If "Launch games directly" (`steam_appid.txt`) is on, it runs the game exe instead, with the game folder as working directory.
- `exePath` is `Apps\OpenKh.Tools.ModsManager.exe`, and `fingerprintPath` is `Apps\OpenKh.Tools.ModsManager.dll`: the `.exe` is a stock .NET apphost (152,064 bytes, the same in every tool), so its hash wouldn't change between builds.

### Install flow: what changes in the game folder
From `SetupWizardViewModel.cs`:
1. PC Release, then Steam or EGS. Auto-detect parses `C:\Program Files (x86)\Steam\steamapps\libraryfolders.vdf` for both collection folders, or reads the Epic manifests.
2. Optional: extract game data into `data\` (`GameDataExtractionService`, from the HED/PKG files). It's needed by mods that patch rather than replace files.
3. **Install Panacea**:
   - Copies `Apps\OpenKH.Panacea.dll` to `<game>\DBGHELP.dll`. Under Wine it goes to `version.dll` instead: the code checks for a `winlogon` process.
   - Copies the 13 audio DLLs into `<game>\dependencies\`.
   - Writes `<game>\panacea_settings.txt` with `mod_path=<this install>` and `show_console=False`.
   - Each collection (1.5+2.5, 2.8) is installed separately.
4. Optional **LuaBackend**:
   - Downloads `Sirius902/LuaBackend` latest release asset 0 (`DBGHELP.zip`) with `WebClient`, **without a hash check**.
   - Moves its `DBGHELP.dll` to `<game>\LuaBackend.dll`, writes `<game>\LuaBackend.toml`, and adds the Mod Manager's `kh1|kh2|bbs|Recom|kh3d/scripts` folders to it.
   - Panacea's `HookVersion`/`HookDbgHelp` call `LoadLibrary(L"LuaBackend.dll")` when that file exists in the working directory.
5. Optional "Launch Games Directly (Steam)" writes `<game>\steam_appid.txt` (`2552430` or `2552440`). That's Steamworks' standard developer file, so the exe runs without being restarted by Steam. Steam still has to be running.

Game files themselves aren't modified. Panacea hooks `Axa::CFileMan::LoadFile*`, `PackageFile::OpenFileImpl`, `VAG_STREAM::*` and others in memory, and serves files from `mod\<game>\`.

### Panacea (the proxy DLL)
- **Exports.** `MiniDumpWriteDump`, `GetFileVersionInfoW`, `GetFileVersionInfoSizeW` and `VerQueryValueW`, each forwarded to the real `%SystemRoot%\System32\DBGHELP.dll`/`VERSION.dll`.
- **On attach** it calls `SetDllDirectory(<cwd>\dependencies\)`, installs a crash handler that writes `CrashDump\<date>\*.dmp` in the game folder, and runs `OpenKH::Initialize`. It also makes the exe's code pages writable (copy-on-write) so it can install hooks.
- **Imports.** KERNEL32 (111) plus 4 SHLWAPI path helpers. **No ws2_32/wininet/winhttp, no registry, no `CreateProcess`.** No URLs in its strings.
- **It loads mod DLLs.** `LoadDLLs` calls `LoadLibraryW` on every `*.dll` in `<mod_path>\<game>\dll\` and calls their `OnInit`/`OnFrame` exports. A mod's `mod.yml` can put a DLL there, and that's exactly how Re:Fined ships its engine. So **any mod can run native code inside the game.**

### Mod Manager: network, mod sources, updater
- **URLs in the binary** (the strings match the source):
  - `raw.githubusercontent.com/OpenKH/mods-manager-feed/main/{downloadable-mods.json,deny.txt,featured.txt}`;
  - `api.github.com/repos/{repo}` (default branch);
  - `raw.githubusercontent.com/{repo}/{branch}/mod.yml`;
  - `github.com/{repo}` (LibGit2Sharp clone);
  - the OpenKH GitHub releases;
  - openkh.dev and its Discord links.
  - No telemetry or analytics.
- **Feed.** `OpenKH/mods-manager-feed` (2021, PRs from mod authors, merged by maintainers):
  - about 360 entries: 24 KH1, about 290 KH2, 7 BBS, 4 Re:CoM and 25 DDD;
  - each entry is only an `owner/repo`;
  - `deny.txt` is empty; `featured.txt` lists `OpenKH/mod-template`.
  - **Nothing is pinned, hashed or signed.**
- **Install.** A mod installs by **git clone of the branch head** (`RecurseSubmodules = true`), from GitHub or, with a "platform" field, any git host (Codeberg for Re:Fined). Before cloning it checks that `mod.yml` exists.
- **Mod updates.** `git fetch`, then `reset --hard` to the tracked branch. Updates are counted on start; installing them is a click, or automatic if "Auto-update mods" is on (default **off**).
- **What a mod can contain.** `mod.yml` operations, which are data: copy, binarc, listpatch, bdscript, and so on. The patcher (`OpenKh.Patcher`) has no process, assembly-load or HTTP calls. But a mod can also contain DLLs (above) and Lua scripts for LuaBackend. **LuaBackend opens Lua's `os` and `io` libraries** (`LuaBackend.cpp`), and its `MemoryLib` can `CreateProcessW`. Treat every mod as code from its author.
- **OpenKH self-updater** (`OpenkhUpdateCheckerService`/`…ProceederService`):
  - It lists the GitHub releases matching `^release2-\d+$` and compares the tag with the local `openkh-release` file.
  - The launcher marks an available update on start. Installing asks Yes/No (Mod Manager or launcher).
  - It downloads `openkh.zip` over HTTPS **without a hash or signature check**, extracts it to `%TEMP%`, and runs a generated `.bat`: `taskkill` the OpenKH exes, `robocopy /e` into the install, restart.
  - A migration step can also run a hidden `.bat` that deletes legacy files in the install folder (its own files only).
  - **Leave updating to the launcher's Sync.**
- **Other exes in the zip** (editors, `OpenKh.Game.exe`, `Keystone`, `SharpShell` shell extensions in `Apps\WinShell`). Nothing registers the shell extensions automatically: I found no regasm or ServerRegistrationManager call in the source. `Binarysharp.MSharp` (process-memory library) is used by the PCSX2 injector path, not by the PC flow.
- **Defender: no threats** on `openkh.zip` and the extracted tree.

### Undo
- **Mod Manager:** Setup Wizard, then Remove Panacea. That deletes `DBGHELP.dll`, `version.dll`, the 13 dependency DLLs and `panacea_settings.txt`. Also remove LuaBackend (deletes `LuaBackend.dll`) and delete `steam_appid.txt` there.
- **By hand:** delete `DBGHELP.dll`, `version.dll`, `dependencies\`, `panacea_settings.txt`, `LuaBackend.dll`/`.toml`, `steam_appid.txt` and `CrashDump\` from each collection folder.
- **Steam's Verify integrity doesn't help here:** all of these are extra files and nothing stock is overwritten, so Verify leaves them in place.

## 2. Kingdom Hearts – Re:Fined (KH2)

- **Where it lives.** It moved to Codeberg: `KH-ReFined/KH-ReFined` (source, branch `mother`, created 2026-08-01, 17 stars, 4 open issues). The installable OpenKH mod is a separate repo, `KH-ReFined/Kingdom-Hearts-II` (about 310 MB, 1,258 files). Optional packs are `KH2-VanillaMusic`, `-VanillaHeartless`, `-JapaneseVO`/`German`/`French`/`Spanish` and `KH2-RevertOutfits`.
  - **No releases.** The mod repo *is* the distribution, at the head of `main`.
  - Recent commits are by TopazTK (lead) and CilekliMuz, 2026-11-02 to 11-04 ("fix encounter plus", "fix modules").
  - README status: only Kingdom Hearts II is live (r010826; `mod.yml` says r291026). KH1, Re:CoM, BBS and DDD show "Not Live".
- **Install.** Mod Manager, then Install a New Mod. Set the platform to `codeberg.org` and the repo to `KH-ReFined/Kingdom-Hearts-II`; Re:Fined's wiki has the guide.
- **What it contains.**
  - `mod.yml` copies `engine/ReFined.KH2.dll`, `engine/reFined.cfg`, `engine/discord_game_sdk.dll` and 5 of 7 `engine/modules/ModuleRF-*.dll` into `dll\`. Panacea loads them into KH2.
  - Everything else is data: about 120 KB of `mod.yml`, rootfiles, mapscripts, menus, remastered assets and voice data.
- **Binaries** (downloaded from the raw branch):
  - `ReFined.KH2.dll` (459,264 bytes, unsigned):
    - PDB path `C:\Users\Topaz\Documents\Repositories\KH-ReFined\x64\Release\ReFined.KH2.pdb`, so it was **hand-built** on the author's PC.
    - Imports: KERNEL32 (37: `VirtualProtect`, `LoadLibraryA`, `OpenProcess`, `K32EnumProcessModules`, file APIs), MSVCP/CRT, and `discord_game_sdk.dll!DiscordCreate`.
    - **No sockets, HTTP, registry or `CreateProcess`**, and no URLs. It exports 772 symbols, which is Panacea's in-process API surface.
  - The 7 `ModuleRF-*.dll` (13 to 67 KB, unsigned): only KERNEL32 (`GetModuleHandle`, `LoadLibraryW`/`GetProcAddress`, `VirtualProtect` in 2) and the CRT.
  - `discord_game_sdk.dll` (3,488,768 bytes): a **valid Authenticode signature, Discord Inc.** It talks to the local Discord client.
  - **Defender: no threats.**
- **Defaults** (`reFined.cfg`): `discordRPC = true`, which shows your current KH2 status in Discord if Discord is running. `saveSlot = 99` and a reset combo L1+L2+R1+R2+SELECT.
- **Verdict: Low–medium (provenance).** Long-standing author, and the in-game code has no network or process APIs. But the DLLs are hand-built, unsigned, committed to a mutable branch and updated by `git reset --hard`. I couldn't tie them to the Codeberg source; there is no CI.

## 3. Persona 3 Reload, Persona 4 Golden, Persona 5 Royal: Reloaded-II

### Store versions
| Game | Steam app | Exe added to Reloaded | Reloaded AppId / GameBanana game | Saves (PCGamingWiki) |
|---|---|---|---|---|
| Persona 3 Reload | **2161700** | `P3R.exe` in the Steam folder | `p3r.exe` / 18557 | `%APPDATA%\SEGA\P3R\Steam\<id>\` |
| Persona 4 Golden | **1113000** | `P4G.exe` (the 64-bit build) | `p4g.exe` / 17755 | `Steam\userdata\<id>\1113000\remote\` |
| Persona 5 Royal | **1687950** | `P5R.exe` (`steamapps\common\P5R`) | `p5r.exe` / 16951 | `%APPDATA%\SEGA\P5R\Steam\<id>\savedata\` |

- All three ship **Denuvo** (PCGamingWiki), and modding through Reloaded injection is the standard, working setup.
- The Reloaded community index (`Reloaded-Project/Reloaded.Community`) knows a Steam exe hash for each game. It warns "Only Steam is officially supported" on any other hash. Game Pass/MS Store copies are not recommended by the modding guides.

### Provenance
- **Repo.** `Reloaded-Project/Reloaded-II` (2019, GPL-3.0, 129 forks). The last 100 issues and PRs come from 94 distinct authors; it's very widely used. The main author is Sewer56.
- **1.31.0** (2026-09-23): `Release.zip` is 25,039,658 bytes, SHA-256 `c893da3b…a05f8c`, uploaded by `github-actions[bot]`.
  - **It is byte-identical to the `Loader Build` artifact** of run 35803207698 (`Build and Publish`, push of tag `1.31.0`, `head_sha` `458987f2`, success).
  - `Setup.exe` (the installer) carries a re-upload by Sewer56, but its hash `fb5ede9f…` equals the CI-uploaded `Setup.exe` from 1.30.1. The entry uses `Release.zip`, not the installer.
- **Signatures.** `Reloaded-II.exe` and the Reloaded DLLs are unsigned; 34 bundled third-party DLLs are signed.
- **Requirements.** .NET 9 (`Microsoft.NETCore.App` + `WindowsDesktop.App` 9.0) and the VC++ 2015-2022 runtime. When they're missing, `MissingCoreDependencyViewModel` offers to download them from Microsoft (the .NET release feed via NetCoreInstallChecker, `aka.ms/vs/17/release/vc_redist.*`) and runs them `/install /quiet /norestart` elevated (`runas`), after a prompt.

### How it runs a game
- **Injection, not a proxy DLL.** The launcher starts the game and injects `Loader\X64\Reloaded.Mod.Loader.dll` through the bootstrapper. `runtimes\win-x64\native\dll_syringe.dll` imports `OpenProcess`, `VirtualAllocEx`, `WriteProcessMemory` and `CreateRemoteThread`: that's process injection, which is the product's purpose.
- **steam_appid.txt.** The loader hooks `SteamAPI_RestartAppIfNecessary` and drops `steam_appid.txt` beside the exe (`SteamHook.cs`), so a direct launch isn't bounced through Steam. Steam must be running for Steamworks/Denuvo.
- **Loader IPC.** A per-PID memory-mapped file plus a LiteNetLib client on **loopback** only. The LAN-capable server is the separate, optional `Reloaded.Utils.Server` mod, not installed by default.
- **The game folder is unchanged by default.** Only *Edit App > Deploy ASI Loader* writes into it (done automatically only for MS Store games). That adds Ultimate ASI Loader from `Loader\Asi\UltimateAsiLoader.7z` as the first free proxy name of `version.dll`, `winmm.dll`, `dinput8.dll`, `d3d11.dll`, … plus `scripts\Reloaded.Mod.Loader.Bootstrapper.asi`. It isn't needed for these games.
- **Storage.**
  - Apps, Mods, User and Plugins are created next to `Reloaded-II.exe`, inside `recomps\p3r`; the entry preserves them.
  - **`%APPDATA%\Reloaded-Mod-Loader-II\ReloadedII.json` is global.** It records the launcher and loader paths and the folder locations, and is shared with any other Reloaded copy on the PC. Logs and crash dumps are there too.
  - Every start sets HKCU `Software\Classes\R2`, `R2Pack` and `.r2pack` to open this exe (one-click GameBanana installs).

### Command line (Startup.cs)
- **`--launch <exe> [--arguments "…"] [--working-directory <dir>]`** launches the registered app with its enabled mods, then exits, so **each tile can start its own game.** Notes:
  - **The exe must already be registered.** It looks the app up by exact string equality on the absolute path (`GetAbsoluteAppLocation(x) == applicationToLaunch`), then dereferences `application!`. An unregistered or differently-cased path crashes with a NullReferenceException. The entries therefore use `setup` to open Reloaded-II normally until `Apps\<appid>\AppConfig.json` exists.
  - `--kill <pid>` forces injection (old bootstrappers).
  - Also accepted: `--download <url>`, `--r2pack <file>` and `--r2packdl <url>`.
- `MakeShortcutCommand` itself creates shortcuts of the form `Reloaded-II.exe --launch "<exe>"`, so this is the supported path.

### Mod and dependency downloads
- **Resolvers** (`Sewer56.Update` and Reloaded.Mod.Loader.Update):
  - GameBanana: `gamebanana.com/apiv7`, `api.gamebanana.com/Core/Item/Data`; files are GameBanana file URLs.
  - GitHub Releases: asset plus `*.ReleaseMetadata.json`.
  - NuGet: default feed `https://packages.sewer56.moe/v3/index.json`; an old `http://167.71.128.50:5000` entry is rewritten to it.
  - Each mod's `ModConfig.json` `PluginData` names its own update source and its dependencies' GitHub repos.
  - Missing dependencies are resolved and downloaded in a loop (`ResolveMissingPackagesAsync`). That's how adding any Persona mod pulls in Persona Essentials and its whole tree.
- **No hash or signature check on any mod download.** The only hash use is the community index's xxHash64 of the *game* exe, computed locally. The 1-click handler (`R2:` link) downloads whatever URL it's given and shows a confirmation dialog.
- **Plain HTTP.** Persona Essentials 2.9.5 and Unreal Essentials 2.0.3 list `http://packages.sewer56.moe:5000/v3/index.json` as their NuGet `DefaultRepositoryUrls`, with `AllowUpdateFromAnyRepository: false`. If that resolver is used, updates for those mods go over HTTP; their GitHub resolvers are HTTPS. I couldn't establish which resolver wins at runtime.
- **Base mods checked** (all CI-uploaded by `github-actions[bot]`, managed .NET, no URLs, no process-launch strings, Defender clean):
  - **Persona Essentials** `Sewer56/p5rpc.modloader` 2.9.5: supported apps `p5r.exe`, `p4g.exe`, `p3p.exe`. It depends on shared hooks, SigScan, CriFs V2 Hook (+AWB), the File Emulation Framework PAK/BMD/BF/SPD emulators and the localisation framework.
  - **P3R Essentials** `AnimatedSwine37/p3rpc.essentials` 1.3.0 and **Unreal Essentials** 2.0.3 (UTOC emulator), for `p3r.exe`. Persona Essentials does *not* cover P3R.
- **Mods are code.** A Reloaded mod is a .NET (or native) DLL loaded into the game with full trust. GameBanana hosts thousands of them per game, uploaded by anyone. Judge them individually.

### Updaters
- **Loader self-update.** On every start, `CheckForLoaderUpdatesAsync` queries GitHub. If there's a newer release it **shows a dialog and waits for your OK**.
  - It downloads `Release.zip` or a delta zip. `Sewer56.Update` checks the extracted files against the package's own `Sewer56.Update.Metadata.json` (xxHash64): integrity, but no authenticity, since both come from the same release.
  - After an update it may install new .NET runtimes elevated.
  - It can't be turned off in settings. **Decline it and let Sync update** `recomps\p3r`; otherwise the exe changes under the launcher, which flags it as an external build.
- **Mod updates** are checked at start and offered in a dialog.
- **Telemetry: none.** The only "phone-home" is a connectivity probe (`clients1..3.google.com/generate_204`, `google.com`, `baidu.com`) before update checks, plus the GitHub-hosted community index.
- **Defender: no threats** on `Release.zip`, the extracted tree and the three base-mod archives.

### Undo
- **Mods:** disable them in Reloaded, or press Play from Steam (vanilla).
- **In the game folder:** delete `steam_appid.txt`, and, only if you deployed it, the ASI proxy DLL and `scripts\Reloaded.Mod.Loader.Bootstrapper.asi`. Steam > Verify integrity covers any game file a mod replaced on disk (Persona mods normally redirect in memory).
- **Remove Reloaded** by deleting `recomps\p3r`, `%APPDATA%\Reloaded-Mod-Loader-II`, `%LOCALAPPDATA%\Reloaded-Mod-Loader-II` and HKCU `Software\Classes\R2`, `R2Pack` and `.r2pack`.

## Launcher entries (`<scratchpad>\entries-pc-kh-persona.json`)

**kh1525** (owner) and **kh28** (`sharesInstall: "kh1525"`):
- `repo` `OpenKH/OpenKh`, `asset` `^openkh\.zip$`.
- `exePath` `Apps\OpenKh.Tools.ModsManager.exe` (the Mod Manager has no launch flag), `fingerprintPath` `Apps\OpenKh.Tools.ModsManager.dll`.
- `store.steam` `2552430` for kh1525 and `2552440` for kh28.
- **No `setup`.** Panacea has to be installed per collection by the Mod Manager's wizard, which also writes `panacea_settings.txt` with the absolute mod path. Copying the DLL with `xcopy` would miss that file, and the wizard is the supported route.
- `preserve` lists all of OpenKH's state files and folders. `configFiles` cover `mods-manager.yml` (YAML, shown as `txt`), `%GameInstall%\panacea_settings.txt` and `%GameInstall%\LuaBackend.toml`.
- `archive` stays true: OpenKH ships no game data. Game data is only extracted locally into `data\`.
- **Play:**
  1. The Mod Manager opens; the first time, it opens its setup wizard.
  2. You choose the game and mods, then press Build and Run.
  3. It starts Steam's `rungameid` straight into that title and closes itself, so the launcher sees the process end at that point.

**p3r** (owner), **p4g** and **p5r** (`sharesInstall: "p3r"`):
- `repo` `Reloaded-Project/Reloaded-II`, `asset` `^Release\.zip$`, `fingerprintPath` `Reloaded-II.dll` (the exe is an apphost).
- `store.steam` `2161700`, `1113000` and `1687950`.
- `args` `["--launch", "%GameInstall%\\P3R.exe"]` (`P4G.exe` and `P5R.exe` for the other two).
- `setup` `{ exe: "Reloaded-II.exe", unless: "Apps\\<appid>\\AppConfig.json" }`, so the first Play of each tile opens Reloaded to add the game and download its base mods.
- `preserve` `Apps`, `Mods`, `User`, `Plugins`, `portable.txt`.
- **Play:** after the first run, Play starts the game directly with mods injected. To change mods, start `Reloaded-II.exe` from `recomps\p3r`.

All 5 entries validate (`OK: 5 entries valid`); the warnings are only the expected "no roms[] spec" and, for the sharing tiles, "no repo/asset".

## Couldn't verify
- Panacea, Re:Fined and Reloaded were not run, so the real Play behaviour is untested:
  - the `--launch` path-equality pitfall with Steam's `libraryfolders.vdf` casing;
  - whether P3R must be added as the root `P3R.exe` or `P3R\Binaries\Win64\…`. The guides and community index say `P3R.exe` from Browse Local Files, and the index raises no wrong-exe status for it.
- Whether Re:Fined's committed DLLs match the Codeberg source (no CI, no release).
- The contents of the closed-source `bass.dll`, and whether the vgmstream DLLs match upstream builds.
- Which resolver Reloaded uses for mods that list both GitHub and the plain-HTTP NuGet feed.
- The size of OpenKH's extracted `data\` for each collection.
- Epic installs: OpenKH supports them, but the launcher's `store` field can't locate them.
