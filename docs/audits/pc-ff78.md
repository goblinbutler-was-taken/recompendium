# FF7 and FF8 (Steam PC) mod stacks audit: 7th Heaven, Junction VIII, FFNx and their catalogs (2026-11-04)

Static analysis only. Nothing was run, and nothing under any Steam library was touched (neither game is installed on this PC). Downloads are in `<scratchpad>\audit-ff7\` and `<scratchpad>\audit-ff8\`; shallow clones of the sources at the release tags are in `<scratchpad>\src-ff78\`. I listed the big mod archives without downloading them, using HTTP range requests and my own reader for the IRO format (`<scratchpad>\tools\iro-remote-list.mjs`, which follows `AppWrapper/IrosArc.cs`). Imports and strings came from the existing `pe-imports.mjs` and `dino-strings.mjs` helpers.

| Component | Verdict | Key findings |
|---|---|---|
| 7th Heaven 4.6.0 (FF7 manager) | **Low–medium (manager design)** | CI-built on GitHub-hosted runners from the public tag; the release asset is the CI output. Unsigned Inno Setup installer, per-user, no admin. But: on by default it registers an `iros://` handler and `.iro` file types machine-wide through an elevated `reg.exe`. A web link can then make it download and activate a mod with no prompt from 7th Heaven itself. Its "this mod contains code" warning only appears when 7th Heaven runs elevated. Self-update asks but isn't hash-checked. |
| Junction VIII 1.5.0 (FF8 manager) | **Low–medium (same design)** | A fork of 7th Heaven by the same maintainer; same CI, installer, registry, URL-handler (`iroj://`) and updater behaviour. |
| FFNx 1.25.1 (renderer/driver for both) | **Low** | CI-built from the tag; no networking code of its own (WS2_32/TLS imports come from bundled FFmpeg). No updater, no telemetry. Ships Valve's signed `steam_api.dll` (as `FFNx_steam_api.dll`). |
| Catalogs (7th Heaven: Qhimm + Sega; Junction VIII: Tsunamods) | **Low–medium for the mods below; Medium as a whole** | GitHub repos changed through PRs, built by CI into release XMLs. **No hash fields**; downloads come from fan hosts and Google Drive (39 of 118 links for FF7). Mods may carry `hext` machine-code patches or load DLLs/programs. |
| Echo-S 7 1.24, SYW Unified, Cosmo Memory | **Low–medium (contents only listed)** | Echo-S 7: 23,178 files, data plus six small, commented `hext` patches; no DLL or EXE. 4.34 GB, so not downloaded or scanned. |
| FF8: OST-RF 1.2, Echo-S 8 Demo 0.1, Ragnarok 2.13 | **Low** | OST-RF and Echo-S 8 are data only. Ragnarok was downloaded: data plus one 125 KB `hext` patch of `ff8_en`; Defender clean. |
| FF8: FFVIII Reloaded 1.0 | **Low risk, but don't use it on an English game** | Its own `mod.xml` says "only french for the moment", and its archive replaces 2,652 field text files. Ragnarok's `mod.xml` forbids it. |

**Add them: yes**, as `ff7` and `ff8`. Entries are in `<scratchpad>\entries-pc-ff78.json` and pass `validate-entries.mts` (only the expected "no roms[] spec" warnings).

---

## Which FF7 should you buy or use?

- **Steam app ids:**
  - **39140** is the original Steam release, now named "FINAL FANTASY VII – 2013 Edition". It is no longer sold: the Store API returns no price for it. Owners keep it.
  - **3837340** is the 2026 re-release (released 2026-02-24), now the only `FINAL FANTASY VII` on sale ($11.99).
  - People who already owned the old Steam version got the new one free and kept the 2013 Edition. New buyers get only 3837340. Saves are not compatible between the two (Gematsu, RPG Site and others).
- **GOG id: 1698970154.** It's the same build family as the 2026 release; 7th Heaven treats Steam re-release, GOG and Windows Store alike.
- **FF8:**
  - The 2013 release is Steam app **39150**. The 2019 Remastered is 1026680, and the Remastered's GOG id is 1086370078.
  - The 2013 FF8 has no GOG release.
- **Recommendation: the 2013 Edition (39140) if it's in your library; otherwise 3837340.**
  - FFNx's README calls the Steam 2013 edition "native support; no game converter required". It lists the 2026 re-release as "manual conversion actions required".
  - The catalog mods were built against the 1998/2013 data, and the 2013 Edition has the longest history with 7th Heaven.
  - The 2026 re-release shipped with an uncapped-30 fps bug that sped up battles, plus audio desync and launcher input problems (Final Boss, PC Gamer). Square hotfixed some of them.
  - **Under 7th Heaven those problems mostly don't matter.** For 3837340, `EnsureRereleaseGameDirectoryIsReady()` copies the bundled 1.02 exe from `ff7\resources\ff7_1.02\ff7_en` to `ff7\workingdir\ff7_en.exe`, then copies `window.bin` and writes `steam_appid.txt` = 3837340. It launches that exe directly, bypassing Square's launcher. The re-release's own new features (3x speed, encounter toggle, autosave) are lost; FFNx has a speedhack and battle toggle instead.
  - 7th Heaven 4.6 supports the re-release, and RPG Site (2026-03-08) reports that Shinra Archaeology Cut is fully compatible with it.
  - The catalog marks 69 of 113 mods `All` and only one mod `Steam` (2013) only; the rest leave the field blank. Unverified: whether every visual mod behaves identically on the re-release data.
- The entry targets 39140. Switching is two field edits (in its notes).

## 1. 7th Heaven (tsunamods-codes/7th-Heaven)

**Provenance**
- Repo created 2021-01-18, MS-PL, 288 stars, 47 forks, 19 contributors. The top contributors are julianxhokaxhiu (627 commits, a 2011 account and also the FFNx author), rodriada000 (336) and TurBoss (113).
- The last 100 issues and PRs come from 27 different authors, so activity looks organic. The org `tsunamods-codes` dates from 2019.
- **4.6.0** (2026-11-01 16:44:45 UTC): `7thHeaven-v4.6.0.0_Release.exe`, 23,646,464 bytes, SHA-256 `443d8f54…ad3a3`.
  - That hash matches GitHub's digest and the release's own `_checksums.txt`, which `7z h` writes in CI.
  - The uploader is `github-actions[bot]`. The asset was published inside job "CICD" of run 41327606757: hosted runner "GitHub Actions 1000002195", `windows-2025-vs2026`, 16:41:27–16:47:30, from commit `257128cb`, which is the tag `4.6.0`.
  - `main-4.6.0.yml` builds with MSBuild, packs with Inno Setup 6.5.3 (installed via winget on the runner), runs a VirusTotal scan, and publishes `.dist/*` directly with `ncipollo/release-action`. No hand upload is possible in that path.
  - Run artifacts aren't kept for releases, so the release asset is the only copy.
- **Unsigned.** The Inno payload (LZMA2, solid) wasn't unpacked: no trusted extractor is installed, and I won't run a downloaded one. So the .NET binaries inside were judged from the public source plus the CI provenance, not byte-for-byte.
- **Not reproducible here.** It isn't needed: CI built it from the tag.

**Installer** (`.iss/installer.iss`)
- `PrivilegesRequired=lowest`, with the default folder `%LOCALAPPDATA%\Programs\7th Heaven`. It registers an uninstaller under HKCU. Desktop and Quick Launch icons are unchecked by default.
- It adds .NET 10.0.14 Desktop Runtime (x86 **and** x64) and the VC++ 2015-2022 redistributable when they're missing. They are downloaded from `builds.dotnet.microsoft.com` and `aka.ms` with **no checksum** (an empty string is passed), then run via `ShellExec`. They elevate themselves, so expect UAC prompts.
  - This PC has .NET Desktop 5–9 but no 10, so the first install will prompt.
- `[Run]` launches 7th Heaven after install, except in silent mode.

**What it changes in the game folder** (`GameLauncher.LaunchGame`, `GameConverter`, `FFNxDriverUpdater`)
- **FFNx.** When settings are first saved, it downloads FFNx from GitHub and extracts it into the game folder:
  - for Steam editions that's `FFNx-Steam-*.zip`: `AF3DN.P` (the FFNx driver, replacing Square's), `AF4DN.P`, `FFNx_steam_api.dll`, `FFNx.toml`, `FFNx.pdb`, and the `ambient`, `lighting`, `music`, `sfx`, `shaders`, `time`, `voice` and `vibrate` folders;
  - for the 1998 PC version it's `FFNx-FF7_1998`.
- **Every launch:**
  - It creates the extra folders: `ambient`, `direct\…`, `lighting`, `mesh`, `music`, `override`, `save`, `sfx`, `shaders`, `time`, `voice` and `widescreen`.
  - It writes `steam_appid.txt` (39140 or 3837340).
  - It sets the **large-address-aware** bit in the game exe in place, backing it up to `7H2.0-BACKUP\<timestamp>\`.
  - It copies its mod loader in as **`dinput.dll`** (AppLoader: a proxy that forwards DirectInputCreateA to System32 and hosts .NET), plus `AppProxy.dll`, `AppWrapper.dll`, `SharpCompress.dll`, `nethost.dll` and a runtime config. It writes `.7thWrapperProfile`.
  - When the game exits, it deletes those DLLs and the `7thWorkshop` folder again.
- **How mods load:** in-process only. AppWrapper hooks `CreateFileW`/`ReadFile` inside the game and redirects them to the mod archives (a virtual file system). The game is started with plain `Process.Start` (UseShellExecute), with no remote-thread injection.
- **"Pirated" check:** before launch it compares SHA-1s of the game exe (three known 2013 hashes and four re-release hashes) and `FFNx_steam_api.dll`. I confirmed the last one is Valve-signed and matches `772AFA31…F30`.
- **Undo:**
  - Uninstall 7th Heaven from Apps, or delete its folder.
  - **Steam > Verify integrity** restores `AF3DN.P`, `AF4DN.P`, the exe and anything else Steam ships.
  - The extra folders, FFNx's extra files, `steam_appid.txt` and `7H2.0-BACKUP` remain; delete them by hand for a fully stock folder.
  - Saves (Steam 2013: `Documents\Square Enix\FINAL FANTASY VII Steam\user_*`) aren't touched.

**Admin, file associations, URL handler** (the user's specific questions)
- **Admin: not needed to run.** The app manifest has no `requestedExecutionLevel`, so it runs as the invoker. Some parts do elevate, each only for its own step:
  - **Registry associations.** All registry writes go through `reg.exe` in a batch started with `runas` (UAC), in `RegistryHelper.CommitTransaction`.
    - `ApplyOptions()` runs on **every General Settings save**.
    - With the defaults, it **adds `HKCR\iros` as a URL protocol** ("7H Catalog Subscription", `"7th Heaven.exe" "%1"`) and **`.iro`/`.irop` file types**.
    - `reg add HKCR\...` lands in HKLM\Software\Classes, so this is machine-wide.
    - The Explorer context menu ("Pack/Unpack IRO") is off by default.
    - With the options off, it still queues `reg delete` for those keys, so expect a UAC prompt on each save. Declining just logs "Error while trying to update registry settings".
  - **DEP.** If the system DEP policy is AlwaysOn or OptOut, launch asks whether to run `bcdedit /set nx OptIn` elevated. If you refuse, the game won't start.
    - That would change a boot setting. This PC's policy is 2 (OptIn), so the prompt won't appear.
  - **PS4 controller support** (off by default) runs `ScpDriver.exe si` elevated, which installs a virtual bus kernel driver. Leave it off.
  - **ReShade with the Vulkan backend** (opt-in) writes `HKLM\Software\WOW6432Node\Khronos\Vulkan\ImplicitLayers`. That is a machine-wide Vulkan layer for every 32-bit Vulkan app. Avoid it.
  - `ulgp` runs elevated only during `ConvertToEnglishInstall` (non-English 1998 installs).
- **The `iros://` handler is the real risk.** `App.ProcessCommandLineArgs`:
  - `iros://mod/<link>` calls `Install.DownloadAndInstall` straight away, with no prompt from 7th Heaven;
  - any other `iros://` link silently adds a catalog subscription;
  - with "Activate Newly Installed Mods Automatically" (on by default), the downloaded mod is activated;
  - `CheckAllowedActivate` shows its "this mod contains code" warning **only if 7th Heaven is running as administrator** (`IsRunningAppAsAdministrator() && WarnAboutModCode`). Run normally, a mod that loads plugins, libraries, assemblies or programs activates silently.
  - So a web page needs only the browser's "Open 7th Heaven?" prompt to put arbitrary code into your next launch. **Untick "Open iros:// links with 7th Heaven" and "Open Mod Files with 7th Heaven" before the first save.**
- **Self-update** (`UpdateChecker`, "Check for updates" on by default):
  - 5 seconds after start it reads `api.github.com/repos/tsunamods-codes/7th-Heaven/releases/latest` (or `tags/canary`) and **asks Yes/No**.
  - It then downloads the `7thHeaven-v*.exe` asset to `7thWorkshop\temp` with **no hash or signature check**.
  - It writes `update.bat`: `taskkill` 7th Heaven, then run the installer `/SILENT /DIR=<its folder>` and restart. The batch is elevated only if 7th Heaven sits in a system folder.
  - Same host (GitHub) and HTTPS, so this is integrity by transport only.
- **FFNx updater:** same pattern. It reads `julianxhokaxhiu/FFNx` releases `latest` or `canary`, asks Yes/No, and extracts the `FFNx-Steam` or `FFNx-FF7_1998` zip over the game folder. No hash check.
- **Telemetry: none.** The only URLs in the source are the GitHub API (7th Heaven, FFNx, `crosire/reshade` tags), `reshade.me` downloads (only if you install ReShade from settings), catalog and mod hosts, Mega/Google Drive link formats, Microsoft runtime links, and a "support Tsunamods" button (`download.tsunamods.com/?id=15`, opened only on click).

## 2. The 7th Heaven catalogs and the mods you asked for

**How subscriptions work**
- A subscription is an `iros://` URL to a catalog XML. Links are written `iros://Url/https$host/path`, where `$` stands for `://`.
- Defaults (`Settings.UseDefaultSettings`):
  - `iros://Url/https$github.com/tsunamods-codes/7th-Heaven-Catalogs/releases/download/canary/qhimm.xml` ("Qhimm Catalog");
  - the matching `sega.xml` ("Sega Catalog").
  - Add others under General Settings > Catalog Subscriptions (they must start with `iros://`), or through an `iros://` link if the handler is registered.
- The catalog repo (MIT, 113 mod entries, last commit 2026-11-04) holds one `mod.xml` per mod under `mods\qhimm\` and `mods\sega\`.
  - The CI workflow (`main.yml`) concatenates them per folder and runs 7th Heaven's `CatalogValidator`.
  - It then re-publishes the XMLs on the fixed `canary` release tag and on GitHub Pages.
  - Changes arrive by PR: in the last 100 commits, 16 authors and 88 of 100 closed PRs merged (squash). The maintainers include mod authors (chrcoluk, FinalFigue, Bluesun311…).
- **Link types** (`Catalog.LocationType`): `Url`, `GDrive`, `MegaSharedFolder` and `ExternalUrl` (opens a browser).

**Where the downloads come from (current qhimm and sega XMLs, 118 links)**

| Host | Links |
|---|---|
| `qhimm.7thheaven.rocks` | 39 |
| Google Drive (`iros://GDrive/<id>`) | 39 |
| `syw.7thheaven.rocks` | 7 |
| `cosmos.7thheaven.rocks` | 4 |
| `bonez.7thheaven.rocks` | 4 |
| `sega.7thheaven.rocks` | 5 |
| GitHub release assets | 5 |
| other `*.7thheaven.rocks` (tsunamods, strifeisrife, motr, chris) | 6 |
| `gp-mc.net` (Echo-S) | 2 |
| `www.ff8.fr` | 1 |

**Are downloads verified? No.**
- The schema has `DownloadSize` (informational, and stale: Echo-S 7 says 3.15 GiB but the file is 4.04 GiB) and no hash.
- `FileDownloadTask` only checks that Google Drive didn't return an HTML page.
- Treat each mod as code from its author and its host:
  - `hext` folders are text files of raw x86 byte patches that FFNx writes into the running game;
  - a `mod.xml` can declare `LoadPlugins`, `LoadLibraries`, `LoadAssemblies` and `LoadPrograms`, which 7th Heaven loads or starts.

**The mods (listed remotely; not downloaded)**
- **[Tsunamods] Echo-S 1.24** (2026-07-19): full fan voice acting by human actors.
  - Link: `https://gp-mc.net/tsunamods/echo-s-7/latest_full/Echo-s.iro`, 4,335,170,582 bytes, Last-Modified 2026-07-19.
  - 23,178 entries: 19,328 `.ogg`, sound and UI data, 49 `.dds`, 6 `.avi`.
  - No `.dll` or `.exe`. Its `mod.xml` declares none of the code tags, only an FFNx config block.
  - **Six `hext` files.** I read them all: commented byte patches to `ff7.exe`.
    - "Disable Name Change" skips the naming menu.
    - "Aerith" changes "Aeris" to "Aerith".
    - The others cover battle message speed, the opening music, a menu calendar, and a one-byte flag.
  - Too big to download, so Defender didn't scan it.
- **SYW Unified** (Satsuki_Yatoshi et al.): AI-upscaled with manual work. Fields 1.03 (2.4 GB), Battle, Spells, WorldMap, Menus and Fonts, Minigames, and FMV 1.04 (4.2 GB), all on `syw.7thheaven.rocks`.
  - The texture packs are `.iro.7z`, and that host ignores range requests. Contents unverified; they're texture packs by design.
- **Cosmo Memory 1.21** (Bonez, full sound overhaul): 333 MB, 1,610 entries (1,588 `.ogg`), no code.
- **Also popular:** NinoStyle field and battle models (qhimm host), Cosmos FMV 15/30 fps, Finishing Touch, Shinra Archaeology Cut (retranslation; strifeisrife host plus a Google Drive mirror) and Tsunamods Arranged Soundtrack. Not listed.

## 3. FFNx (julianxhokaxhiu/FFNx)

- **Provenance:**
  - Repo from 2019, GPL-3.0, 530 stars, 78 forks, 25 contributors (julianxhokaxhiu 1,770, myst6re 224, tangtang95 157, CosmosXIII 65).
  - **1.25.1** (2026-11-01 22:13:20) was uploaded by `github-actions[bot]` inside run 41355373005 (hosted runner, 22:06:04–22:13:37), from commit `01cccad9`, the tag.
  - `FFNx-Steam-v1.25.1.0.zip`: 66,503,412 bytes, SHA-256 `70e969f3…a5b24`, matching GitHub's digest.
- **Contents** (216 files): `AF3DN.P` (42 MB, PE32, unsigned), `AF4DN.P`, `FFNx.pdb`, `FFNx_steam_api.dll` (**valid Valve Corp. signature**), `FFNx.toml`, and config, shader and vibration data.
- **Imports:**
  - D3D/DXGI, input (DInput8, XInput, raw input) and winmm;
  - WS2_32, Secur32 and ncrypt/crypt32, which come from the statically linked FFmpeg's network and TLS protocols (vcpkg `ffmpeg`);
  - `WinVerifyTrust` and `MiniDumpWriteDump`;
  - `ShellExecuteW`, which the source uses only to open the FAQ link in the crash dialog when clicked.
  - The source has no socket, HTTP or update code. Its only registry write is the 2000-edition FF8 `Graphics` value under HKLM `Square Soft`, opened but never created.
- **Strings:** only library and documentation URLs (FFmpeg, imgui, x264/x265, msdl symbol paths used by stackwalker for crash symbols). No telemetry.
- **Crash dumps** go to the game's user data folder (`crash.dmp`). Nothing is uploaded.
- **Defender: no threats** (zips and extracted files).

## 4. Junction VIII (tsunamods-codes/Junction-VIII)

- **Provenance:**
  - Repo 2024-10-19, MS-PL, 52 stars, 12 forks, 7 contributors (julianxhokaxhiu 172).
  - It's 7th Heaven's code base renamed for FF8: `iroj://`, `.iroj`/`.irojp`, `J8Workshop`, `J8-BACKUP`.
  - **1.5.0** (2026-11-01 16:45:06): `JunctionVIII-v1.5.0.0_Release.exe`, 16,740,278 bytes, SHA-256 `18b9d4e3…c10fc2`.
  - Uploaded by `github-actions[bot]` inside run 41327619434 (hosted runner, 16:41:35–16:48:13), from commit `b872e0c1`, the tag. It matches the checksums file and GitHub's digest. Unsigned Inno Setup.
- **Same behaviour as 7th Heaven, checked in its source:**
  - per-user installer that pulls .NET 10 and VC++;
  - defaults `OpenIrosLinksWithJ8` and `OpenModFilesWithJ8` (elevated `reg.exe`, HKCR `iroj`, `.iroj`, `.irojp`);
  - `iroj://mod/` links download without a prompt, and the code warning shows only when elevated;
  - the same DEP/`bcdedit` prompt, PS4 driver and Vulkan ReShade layer;
  - self-update and FFNx update that ask but don't hash-check;
  - the same launch-time changes (`steam_appid.txt` 39150, the LAA bit in `ff8_en.exe` with a backup, `dinput.dll` and the wrapper DLLs, removed on exit).
- **Edition support:**
  - Steam 2013 (`ff8_en.exe`, FFNx-Steam as `AF3DN.P`), FF8 2000 and now **Remastered/GOG**.
  - For Remastered it copies an `ff8.exe` in and installs EAX Unified. That's not used here.
  - The Steam 2013 sanity check needs `Documents\Square Enix\FINAL FANTASY VIII Steam\user_*`, so run the game from Steam once first.
- **Catalog:**
  - The default subscription is `iroj://Url/https$github.com/tsunamods-codes/Junction-VIII-Catalogs/releases/download/canary/tsunamods.xml`.
  - The repo has 35 mods, last commit 2026-11-04. 8 authors in the last 100 commits (HobbitDur 34, slimebucker 29, julianxhokaxhiu 16), and 86 of 100 closed PRs merged.
  - Hosts: `modcdn.win` 12, `gp-mc.net` 10, `download.tsunamods.com` (which redirects to `modcdn.win`) 4, Google Drive 5, GitHub 3, `ff8.fr` 2. **No hashes.**

**The FF8 mods you asked for**
- **OST-RF 1.2** (arranged soundtrack):
  - `download.tsunamods.com/?id=18` redirects to `modcdn.win/ost-rf/OST-RF.iroj`, 767,183,977 bytes.
  - 106 entries (103 `.ogg`). No code.
- **Echo-S 8 Demo 0.1** (2024-11; voice acting up to Timber):
  - `?id=20` redirects to `modcdn.win/uprisen/Echo-S 8 Demo.iroj`, 1,317,772,948 bytes.
  - 3,758 entries (3,596 `.ogg`, plus field scripts and text: `.jsm`, `.msd`, `.sym`). No code. It's a demo, so it's incomplete by design.
- **Ragnarok Rebalancing Mod 2.13** (Callisto, 2026-09-21):
  - Google Drive. **Downloaded and scanned:** `Ragnarok Rebalancing Mod v2.13.zip`, 114,384,197 bytes, SHA-256 `737c1405…c387`, containing one `.iroj` (239,353,655 bytes, SHA-256 `039bb535…69914`).
  - 2,314 entries: battle and field data (`.one`, `.dat`, `.jsm`, `.msd`…) plus **one `hext` file**, `Common\hext\ff8\en_nv\Ragnarok_mod_2.1.3.txt` (125 KB of commented x86 patches, e.g. "Prevent magic usage under Confusion", "Angel Wing patch by JWP").
  - Its `mod.xml` has no code-loading tags. It offers Casual, Standard and Lionhard modes, and **`<Forbid>` FF8 Reloaded**.
  - **Defender: no threats.**
- **FFVIII Reloaded 1.0** (Mexico, ported by HobbitDur, 2026-10-03):
  - `modcdn.win/Hobbitdur/ff8_reloaded.iroj`, 681,004,519 bytes, 44,993 entries, all data.
  - **Its `mod.xml`** (decoded from the archive's LZMA entry) has a single Language option, "French", described as "only french for the moment". The release notes say "1.0: Release french version".
  - It replaces 2,652 `.msd` field text files, so an English game would show French dialogue.
  - **Skip it for now.** Pick Ragnarok **or** Reloaded, never both.
- **Telemetry:** none, as for 7th Heaven.
- **Defender:** no threats on the installer, the FFNx zips and the Ragnarok archive.

## Verdicts

- **FF7 stack: Low–medium.**
  - The code is CI-proven and public, and FFNx is clean.
  - The rating comes from the manager's defaults (machine-wide URL handler and file types, silent install-and-activate from links, code warning only when elevated), unhashed self-updates, and unhashed mod downloads from many hosts.
  - All of that is mitigated by unticking the two association options and only installing mods from the default catalogs.
- **FF8 stack: Low–medium**, for the same reasons. Of the requested mods, OST-RF, Echo-S 8 and Ragnarok are fine. FFVIII Reloaded is French-only.

## Launcher entries (`<scratchpad>\entries-pc-ff78.json`)

- **`store`:** `{ steam: 39140 }` for ff7 and `{ steam: 39150 }` for ff8.
  - No `gog` for ff7, because the GOG build uses the re-release layout (`ff7\workingdir\…`), which the 2013-edition config path wouldn't match.
  - FF8 2013 has no GOG version.
- **`repo`/`asset`:** `^7thHeaven-v[\d.]+_Release\.exe$` and `^JunctionVIII-v[\d.]+_Release\.exe$`, stable releases (the `canary` prereleases are excluded).
  - `archive: true`: the installers contain no game data.
  - The launcher installs the bare `.exe` as-is into `recomps\<slug>\` (Windows bsdtar can't open Inno). It never deletes files, so old installers pile up.
- **`setup`:** `%SystemRoot%\System32\cmd.exe /d /c for %f in (7thHeaven-v*_Release.exe) do %f /SILENT /SUPPRESSMSGBOXES /NORESTART /NOICONS /DIR=%GameDir%\7thHeaven`, and the same for Junction VIII.
  - `unless` is `7thHeaven\7th Heaven.exe` (or `JunctionVIII\Junction VIII.exe`).
  - Every argument is a separate token with no spaces or quotes, so Node passes them to cmd unquoted.
  - The setup runs in the game folder, because `workingDir` doesn't exist yet. `%f` survives the launcher's `%VAR%` expansion: there's no closing `%`.
  - **Caveat:** if the launcher folder ever contains spaces, the `/DIR=` token gets quoted by Node. Inno accepts that, but the unquoted `%f` would break. Today's path has none.
  - `/SILENT` (not `/VERYSILENT`) so you see the .NET download progress.
- **`exePath`:** the manager (`7thHeaven\7th Heaven.exe`, `JunctionVIII\Junction VIII.exe`), with `args: []`.
  - The first run needs its settings window.
  - Afterwards, `["/LAUNCH", "/QUIT"]` starts the active profile and exits when the game closes. Both flags are verified in `App.ProcessCommandLineArgs`.
- **`env`:** `APP_LIBRARY_PATH=%GameDir%\library`. The managers read it once, when no library is set, so the 10+ GB mod library lives in the git-ignored `recomps\<slug>\library` instead of `%USERPROFILE%\7th Heaven`.
- **`configFiles`:** `%GameInstall%\FFNx.toml`. `savesDir` is `%USERPROFILE%\Documents\Square Enix\FINAL FANTASY VII Steam` (or `…VIII Steam`). `logsDir` is `7thHeaven\7thWorkshop` (`applog.txt`) or `JunctionVIII\J8Workshop`.
- **`afterUpdate`:** explains that the launcher only downloads the newer installer. Updating happens through the manager's own prompt, or by running that installer by hand.
- **Validation:** `validate-entries.mts` reports "OK: 2 entries valid". `store` and `setup` are in the schema now, and the only warnings are "no roms[] spec".

## Recommended flow (both games)

1. Install the game from Steam (2013 editions; see above) and run it once to the New Game screen.
2. In the launcher, add the entry and press **Install**, then **Play**. The installer runs; accept the Microsoft .NET 10 UAC prompts if they appear. Press **Play** again.
3. In the manager's first settings window:
   - check the game path;
   - **untick "Open iros:// links with 7th Heaven" (or iroj://) and "Open Mod Files with …"**;
   - Save, and decline the UAC prompt for `reg.exe`.
   - It then downloads FFNx.
4. Browse Catalog:
   - **FF7:** Echo-S, the SYW Unified set, Cosmo Memory, NinoStyle models.
   - **FF8:** OST-RF, Echo-S 8 Demo, Ragnarok.
   - Then Play from the manager.
5. **Undo:** uninstall the manager in Apps (or delete `recomps\<slug>`), run Steam **Verify integrity**, and delete the leftover FFNx/mod folders and `7H2.0-BACKUP`/`J8-BACKUP` in the game folder.

## Couldn't verify

- The installers' payloads (Inno LZMA2): provenance is CI-from-tag, but the shipped .NET binaries weren't diffed against a build.
- Echo-S 7 (4.3 GB), the SYW packs and Echo-S 8 / OST-RF weren't downloaded, so Defender didn't scan them. Their contents were listed, except SYW's `.7z` packs.
- Mod-by-mod behaviour on the 2026 re-release data.
- Whether you own the 2013 Edition (neither FF7 nor FF8 has ever been installed or run on this PC).
- The real-world UAC count on first install (it depends on which runtimes are already present).

Sources: [RPG Site on the 2013 Edition rename](https://www.rpgsite.net/news/19464-square-enix-is-releasing-a-new-version-of-final-fantasy-vii-on-steam-current-version-to-be-renamed), [RPG Site on Shinra Archaeology Cut and 7th Heaven support](https://www.rpgsite.net/news/19801-final-fantasy-7-steam-gog-shinra-archaeology-cut-mod-7th-heaven-manager-fully-compatible-new-port), [Final Boss on the launch problems](https://finalboss.io/final-fantasy-viis-steam-return-shipped-broken-and), [Gematsu](https://www.gematsu.com/2026/01/new-version-of-original-final-fantasy-vii-coming-to-pc), [PC Gamer](https://www.pcgamer.com/games/final-fantasy/modders-file-a-square-enix-job-application-after-it-ballses-up-yet-another-ff7-release-let-us-help-you), and the FFNx `docs/how_to_install.md` at tag 1.25.1.
