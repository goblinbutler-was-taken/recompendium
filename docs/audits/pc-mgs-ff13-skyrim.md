# PC mods audit: MGS Master Collection (MGSHDFix, MGSM2Fix), FF XIII trilogy (NovaFix), Skyrim SE (Wabbajack + Nordic Souls)

Audited 2026-11-04. Static analysis only: nothing downloaded was run, opened or loaded. Archives were listed and unpacked with Windows `tar.exe`, and everything sits in `<scratchpad>\audit-mgs\`, `<scratchpad>\audit-ff13\` and `<scratchpad>\audit-skyrim\`. None of these games is installed on this PC (no matching `appmanifest_*.acf` in any Steam library), so no game folder was looked at. Steam app ids, install folders, launch commands and current build ids come from the public SteamCMD info API (`api.steamcmd.net`). Imports and strings came from the existing `pe-imports.mjs` / `dino-strings.mjs` helpers.

| Slug(s) | Component | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|---|
| mgs2, mgs3, mg-msx | MGSHDFix 5.0.4 | **Low** | CI (`github-actions[bot]`) | ASI loader self-signed (FusionFix); fix unsigned | update check only (GitHub, GitLab fallback) | none: notice only | yes, `archive: false` |
| mgs1 | MGSM2Fix 3.7.3 | **Low** | CI; release = Actions artifact, byte for byte | ASI loader self-signed; fix unsigned | update check only; debug port off by default | none: notice only | yes |
| ff13, ff13-2, ff13-lr | NovaFix 1.0.2 | **Low–medium** (new, one author, hand-uploaded) | Kartin8 by hand; CI builds exist but differ | unsigned | **none** (no Winsock/HTTP imports) | none | yes, with a 4 GB patch caveat |
| skyrim | Wabbajack 4.3.2.1 + Nordic Souls 3.2.3 | **Low–medium** (the list's ~1,700 third-party archives aren't auditable) | CI, signed in CI | **validly signed** (SSL.com, Timothy Baldridge) | Nexus, WJ CDN/mirror/proxy, GitHub, metrics | the bootstrapper silently auto-updates; the launcher installs the full app instead | yes |

Defender (`MpCmdRun -Scan -ScanType 3 -DisableRemediation`) found no threats in any of the three download folders (zips plus extracted files).

GitHub's stargazer listing is broken, so organic interest was judged from issue authors and forks.

---

## 1. Metal Gear Solid Master Collection Vol. 1

### Which fix covers which game

| Steam app | Id | Install folder | Steam launches | Current build | Fix |
|---|---|---|---|---|---|
| METAL GEAR SOLID - Master Collection Version | 2131630 | `MGS1` | `METAL GEAR SOLID.exe` | 20872173 (2026-02-13, patch 3.0.0) | **MGSM2Fix** |
| METAL GEAR SOLID 2: Sons of Liberty - MC | 2131640 | `MGS2` | `launcher.exe` | 21578573 (2026-02-13) | MGSHDFix |
| METAL GEAR SOLID 3: Snake Eater - MC | 2131650 | `MGS3` | `launcher.exe` | 22192289 (2026-03-17) | MGSHDFix |
| METAL GEAR & METAL GEAR 2: Solid Snake (MSX) | 2131680 | `MG and MG2` | `launcher.exe` | 20367927 (2025-10-21) | MGSHDFix |
| MGS MASTER COLLECTION Vol.1 BONUS CONTENT | 2306740 | `MGS Master Collection Bonus Content` | `MGS MC1 Bonus Content.exe` | 19411164 | MGSM2Fix (NES MG / Snake's Revenge) |

- **MGSHDFix does not support MGS1.** Its README lists only MG1/MG2 (MSX), MGS2 and MGS3, and points MGS1 and the Bonus Content to **nuggslet/MGSM2Fix**. So `mgs1` gets its own install (MGSM2Fix), and `mgs3` plus an optional `mg-msx` tile share `mgs2`'s MGSHDFix install. No GOG release exists for any of them.
- Both fixes find game code by signature scans (the CI even rejects patterns ending in a wildcard byte), so they target the current Steam builds rather than a pinned hash. MGSHDFix 5.0.4 was released today, against the builds above.
- The game exes for MGS2/MGS3/MG are `METAL GEAR SOLID2.exe`, `METAL GEAR SOLID3.exe` and `METAL GEAR.exe` beside `launcher.exe` (from `kGames` in `common.hpp`). The ASI loads into both the Konami launcher and the game; with "Skip Launcher" on, the copy in `launcher.exe` starts the game exe itself with `-region … -lan … -launcherpath launcher.exe`.

### MGSHDFix (ShizCalev/MGSHDFix) 5.0.4

**Provenance**
- Repo created 2023-10-25, MIT. 888 stars, 22 forks, 47 open issues; 30 distinct authors in the last 100 issues. Originally Lyall's (194 commits), maintained by `ShizCalev` (2013 account, 639 commits) since early 2025; gibletto 123, emoose 16, Jacky720 11, cipherxof 11. Featured by IGN, PC Gamer, Digital Foundry, RPS. Also on Nexus (MG1/2 mod 9, MGS2 mod 49, MGS3 mod 139).
- `MGSHDFix_5.0.4.zip` (17,074,076 bytes, SHA-256 `79c9f51b…cc818c`) matches GitHub's digest. It was uploaded by `github-actions[bot]` from `create_release.yaml` run 41868605123 (`workflow_dispatch`, hosted windows-latest) on commit `c973f7f`, which is the `5.0.4` tag. The workflow builds with MSBuild, creates a **draft** release, uploads the same zip to Nexus, and someone then publishes the draft. There's no separate Actions artifact to byte-compare.
- The Ultimate ASI Loader is pulled in CI from ThirteenAG's latest release and copied twice as `winhttp.dll` and `wininet.dll`. Both are **byte-identical to `dinput8.dll` in Ultimate-ASI-Loader v10.0.2** (`Ultimate-ASI-Loader_x64.zip`, CI-built 2026-10-27). They carry ThirteenAG's self-signed `CN=FusionFix` signature (status UnknownError: untrusted root, as expected).

**Package (what the zip holds)**
- Root: `winhttp.dll`, `wininet.dll` (7,467,688 bytes each), `UltimateASILoader_LICENSE.md`.
- `plugins\`: `MGSHDFix.asi` (5.6 MB, unsigned), `MGSHDFix Config Tool.exe` (8.3 MB, unsigned, wxWidgets + SDL3), `SMAA.hlsl`, license and README.
- `logs\MGSHDFix_Game.log` and `logs\MGSHDFix_Launcher.log`: these are copies of `README.md` (the workflow does `Copy-Item README.md dist/logs/...`), placeholders the game overwrites.
- No settings file is shipped: `plugins\MGSHDFix.settings` (INI format) is written by the Config Tool. Without it the ASI opens a console saying "File not found … run the MGSHDFix Config Tool".

**Imports and strings**
- `MGSHDFix.asi`: WinHTTP (update check), `CreateProcessW` (the launcher skip, read in `dllmain.cpp`), `ShellExecuteA` (opens a Nexus/GitHub page from a "missing bugfix mod" warning), `OpenProcess` / Toolhelp process enumeration (log/warning checks), `VirtualProtect`/`FlushInstructionCache` (safetyhook), HID (DualShock 2/3), `steam_api64`, bcrypt hashing, registry. No `WriteProcessMemory`, `CreateRemoteThread`, Winsock, Run keys or scheduled tasks.
- URLs/hosts: github.com/ShizCalev/MGSHDFix, gitlab.com mirror, codeberg.org (parser only), api.github.com, discord.gg invite, nexusmods.com pages, an NVIDIA support article. No webhooks or paste sites.
- **Registry writes** (source read: `windows_preferred_gpu.cpp`, `windows_fullscreen_optimization.cpp`): per-exe HKCU values only, `Software\Microsoft\DirectX\UserGpuPreferences` = `GpuPreference=2;` (dedicated GPU) and `…\AppCompatFlags\Layers` += `DISABLEDXMAXIMIZEDWINDOWEDMODE`. Each tracks its state with a marker file and removes the value when the setting is turned off. These are the same values Windows' own Graphics settings and the exe's Compatibility tab write. Nothing in HKLM.
- The ASI embeds a lot of Konami game text (typo-fixed and restored dialogue in several languages, the MG2 retranslation). So the entry uses **`archive: false`**.
- Config Tool: GUI toolkit imports, WinHTTP (update check), registry (its own settings), `ShellExecuteW`/`wxLaunchDefaultBrowser` (Nexus/GitHub links), `CreateProcessW`/pipes (wxWidgets' `wxExecute`).

**Updater** (read: `src/resources/version_checking.cpp`, `ConfigTool/updater.cpp`)
- GETs `api.github.com/repos/ShizCalev/MGSHDFix/releases?per_page=100` (fallback `gitlab.com/api/v4/projects/ShizCalev%2FMGSHDFix/releases`) with a 5 s timeout, at most once per cache TTL, skipping drafts and prereleases.
- If newer: the game prints a console notice; the Config Tool shows a message box pointing at the Nexus page. **It never downloads or runs anything.** It can be turned off (MGSHDFix Internal tab). If both hosts fail it shows one "Is your firewall blocking…" box.
- Telemetry: none found. The User-Agent is `MGSHDFix/<version>`.

**Install and undo**
- Official step: extract the zip into the game folder, set Internal Resolution and Internal Upscaling to Default/Original in the Konami launcher, run the Config Tool once. Users upgrading from very old versions must delete `d3d11.dll`/`dxgi.dll` (not relevant to a fresh install).
- Undo: delete `winhttp.dll`, `wininet.dll`, `UltimateASILoader_LICENSE.md`, `plugins\` and `logs\` (Steam's Verify integrity won't remove them: they aren't game files). Turn the GPU/fullscreen-optimization options off first if you want the HKCU values removed.

### MGSM2Fix (nuggslet/MGSM2Fix) 3.7.3

**Provenance**
- Repo created 2023-11-07, MIT. 399 stars, 9 forks, 27 open issues, 63 issue authors overall. Owner `nuggslet` (2021 account, 66 of the last 100 commits); ShizCalev 23, TideGear 10. Derived from MGSHDFix's structure.
- `MGSM2Fix_3.7.3.zip` (8,564,890 bytes, SHA-256 `0dabbe0b…4aa80`) matches GitHub's digest, uploaded by `github-actions[bot]`. Tag `v3.7.3` → commit `97172f5`, built by `workflow_dispatch` run 34405645404. **All seven files are byte-identical to that run's `MGSM2Fix-run-3.7.3` artifact.**
- `d3d11.dll` and `dinput8.dll` are **byte-identical to Ultimate-ASI-Loader v9.7.4** x64 and x86 `dinput8.dll` (the latest loader on the release date).

**Package**: `d3d11.dll` (x64 loader), `dinput8.dll` (x86 loader), `MGSM2Fix64.asi`, `MGSM2Fix32.asi` (both unsigned), `MGSM2Fix.ini`, `README.md`, `LICENSES.txt`. One package serves many M2 engine titles; the README says to extract all of it into `steamapps\common\MGS1`.

**Imports and strings** (`MGSM2Fix64.asi`): WinHTTP (update check), `ShellExecuteA` (opens the fix's GitHub page from an "outdated/wrong fix" message box, after OK/Cancel), HKCU AppCompatFlags write (opt-in `DisableWindowsFullscreenOptimization`, off by default), `OpenProcess`, `VirtualProtect`. URLs: the fix's and MGSHDFix/MGSPatriotFix GitHub pages, api.github.com, codeberg.org, gitlab.com. Socket strings belong to the Squirrel debugger (sqdbg), **`[Squirrel Debugger] Enabled = false` by default** (port 27615). No Winsock import is statically linked.

**Updater**: the same notify-only checker (GitHub → Codeberg/GitLab), `CheckForUpdates = true` by default, console notice only. It never downloads.

**Install and undo**: extract into the game folder. Undo: delete the seven files. Config in `MGSM2Fix.ini`.

**Verdicts**: MGSHDFix **Low**; MGSM2Fix **Low**. Both CI-built, long-lived, widely used, open source, with notify-only update checks and stock ASI loaders.

### Launcher entries

- **`mgs2`** owns the MGSHDFix install: `repo` ShizCalev/MGSHDFix, `asset` `^MGSHDFix_\d+\.\d+\.\d+\.zip$` (excludes the `nightly` prerelease, whose zip has a four-part version, and the per-game Nexus zips that aren't on GitHub). Stable tags are plain `X.Y.Z`; the workflow can also make game-suffixed tags such as `5.0.2-MGS2`, but none exist and the asset name would still match.
- **`mgs3`** and **`mg-msx`** use `sharesInstall: "mgs2"`, each with its own `store.steam`. `%GameInstall%` is resolved per tile and `%GameDir%` points to the owner's folder (`recomps\mgs2`), so the same setup line works for all three.
- **exePath** is `%GameInstall%\launcher.exe`, the same as Steam's launch. Steam must be running (the MC exes use steam_api). `fingerprintPath` is `plugins\MGSHDFix.asi`, because the exe is outside the launcher's folder.
- **setup**, run instead of the game until `%GameInstall%\plugins\MGSHDFix.settings` exists:

  ```
  %SystemRoot%\System32\cmd.exe /d /c xcopy %GameDir%\* %GameInstall% /e /i /y /q && "%GameInstall%\plugins\MGSHDFix Config Tool.exe"
  ```

  That copies the whole release (`winhttp.dll`, `wininet.dll`, the license, `plugins\`, `logs\`) into the game folder, then opens the Config Tool so you save `MGSHDFix.settings`. Next Play starts the game. Closing the Config Tool without saving just repeats the copy next time (harmless). Node quotes each argument with spaces (e.g. `MG and MG2`), and `cmd /c` keeps the line as is because it doesn't start with a quote.
- **`mgs1`**: `repo` nuggslet/MGSM2Fix, `asset` `^MGSM2Fix_\d+\.\d+\.\d+\.zip$` (excludes `_preview`), exePath `%GameInstall%\METAL GEAR SOLID.exe`, setup `%SystemRoot%\System32\xcopy.exe %GameDir%\* %GameInstall% /e /i /y /q` until `%GameInstall%\MGSM2Fix64.asi` exists. Config: `MGSM2Fix.ini`.
- **Updates.** `setup` only runs until its `unless` exists, so a new release reaches `recomps\<slug>` but not the game folders. `afterUpdate` gives the manual re-copy. The same small launcher change suggested in ff9-mods.md would fix this for every drop-in: re-run `setup` once after an update (for example with a launcher-side marker), or let `setup` take a second, launcher-side `unless`.
- Saves: `mgs2_savedata_win` / `mgs3_savedata_win` / `mg12_savedata_win` in the game folder, per the fix's save-folder check. Not confirmed on disk.

**Couldn't verify**: that `MGSHDFix.asi` corresponds to `c973f7f` (no artifact to compare; the bot upload ties it to that run); the real save locations; whether `MGS1` is a 64-bit exe (both loader bitnesses are copied, as the README says); end-to-end behaviour of the `cmd /c xcopy … && …` line in the launcher's `spawn` (reasoned from Node's quoting rules, not run).

---

## 2. Final Fantasy XIII trilogy: NovaFix (Kartin8/FF13NovaFix) 1.0.2

### Games

| Steam app | Id | Install folder | Steam launches | NovaFix goes next to | Build |
|---|---|---|---|---|---|
| FINAL FANTASY XIII | 292120 | `FINAL FANTASY XIII` | `FFXiiiLauncher.exe /boot` | `white_data\prog\win\bin\ffxiiiimg.exe` | 463513 |
| FINAL FANTASY XIII-2 | 292140 | `FINAL FANTASY XIII-2` | `FFXiii2Launcher.exe /boot` | `alba_data\prog\win\bin\ffxiii2img.exe` | 479888 |
| LIGHTNING RETURNS: FINAL FANTASY XIII | 345350 | `LIGHTNING RETURNS FINAL FANTASY XIII` | `LRFF13.exe` | `LRFF13.exe` (root) | 6942799 (2021-07-12) |

One `d3d9.dll` covers all three. It detects the title and checks an "exact build contract" for each exe (PE timestamp/size/hash fingerprint); an unknown exe logs "Unsupported executable: game fixes disabled". Only the latest Steam builds are supported (plus the Asian XIII-2 exe since 1.0.1); Microsoft Store builds aren't. No GOG release.

### Provenance (it's new, so this is the main risk)

- Repo created **2026-09-01**, GPL-3.0, 40 commits, **all by `Kartin8`** (a 2021 account with 2 public repos and 3 followers). 86 stars, 2 forks (SukiSunako, wretchededen), 8 issues from 7 different people (kamperemu, cyanea-bt, KainXVIII, godstriker8, MarioTainaka, Illynir). The author answers them with crash-dump analysis, and testers are credited (Dendonflo, Surihix, BtEtta and others from the FF13 modding scene). It's mentioned alongside the XIII-2 Audio Fix on Nexus. Activity looks organic, but the project is two months old and has one developer.
- Releases v1.0.0 (2026-09-13), v1.0.1 (09-15), v1.0.2 (10-21), **all uploaded by Kartin8 by hand** (`d3d9.dll` plus `NovaFix.v1.0.2.zip`). The zip's `d3d9.dll` equals the bare asset (SHA-256 `1e2c96f2…b6a458`, 2,053,632 bytes, unsigned, PE32), and both match GitHub's digests. The zip entry is dated 2026-10-14; the tag (commit `3eccd1b`) is 2026-10-21.
- `build.yml` builds on every push (MSVC on windows-2022, plus llvm-mingw cross-builds) but **doesn't publish releases**. I downloaded the MSVC artifact of the tag's own run (39582502004). **It is not byte-identical** to the release DLL: 40,639 bytes differ across 15,356 runs, starting with the Rich header (a different MSVC build). But:
  - the file size and all six section sizes are identical, and `.rsrc` and `.fptable` are byte-identical;
  - the import tables are identical;
  - the printable-string sets differ only in MSVC's anonymous-namespace hashes (`?A0x…`), which depend on the build path.

  So the release is very likely the same source built on the author's own PC, but it **isn't reproducible** and can't be tied to a CI run.

### Imports and strings

- **No networking**: no ws2_32, wininet, winhttp or urlmon import, and no URL other than an ImGui FAQ link. No update checker of any kind.
- `CreateProcessW` + `OpenProcess` + `rundll32.exe`: read `src/runtime/restart.cpp`. For settings that need a restart, it starts `rundll32 "<d3d9.dll>",NovaFix_RestartHelper` hidden, passing the command line in environment variables. The helper waits up to 8 s (max 60 s) for the game to exit, terminates it if it hangs, and relaunches the same command line in the same folder. Benign.
- `SuspendThread`/`GetThreadContext`/`SetThreadContext`/Toolhelp thread enumeration: MinHook's standard thread freeze while patching. `VirtualProtect`/`FlushInstructionCache`: in-memory hooks. `docs/HOOKS_AND_PATCHES.md` lists every IAT/vtable hook and RVA patch; nothing is written to the exe on disk.
- `LoadLibraryW`: the optional renderer chain (`dxvk.dll`, `ReShade\d3d9.dll`, `d3d9_chain.dll`) and **any `.dll`/`.asi` dropped in `addons\`**, loaded alphabetically. Normal for a proxy, but anything placed there runs in the game.
- `CreateHardLinkW`/`CopyFileW`/`ReplaceFileW`: save checkpoints (rotating recovery copies) and atomic writes.
- `ShellExecuteW`, `PlaySoundW` (menu sound cues), `SHGetKnownFolderPath`, Get/WritePrivateProfileString (`NovaFix.ini` next to the DLL). No registry writes in the source.
- It detects FF13Fix / FF13Fix PLUS and disables overlapping features, but the README says not to combine them.

**XIII-2 Steam Cloud layer (biggest behavioural risk).** `src/game/steam/` replaces the Steam Remote Storage interface that XIII-2's `sgw.dll` uses with NovaFix's own "local-first" implementation: a local save catalog, a mirror with checkpoints, background upload and delete reconciliation, and a shutdown guard. It fixes real Steam Cloud save crashes, but it is two-month-old code sitting between the game and your saves. The README itself says "Back up the complete save directory before replacing any live file." I found no setting to turn it off.

**The 4 GB patch dependency.** The README and the bundled README.txt say the game is "likely to CRASH before even reaching gameplay" without a Large-Address-Aware patch. They recommend applying it once with **Nova Chrysalia**, the LR Research Team mod loader. That loader is distributed **only through their Discord** (the Datalog wiki gives no download link, and there's no official GitHub release), so it **was not audited**. Other 4 GB patchers either need FF13Fix or trip Steam DRM (issue #9 asks for a standalone patch; it's still open). The launcher can't do this step; the notes tell the user.

**Install and undo**: copy `d3d9.dll` next to each game exe (Linux: `WINEDLLOVERRIDES="d3d9=n,b"`). Undo: delete `d3d9.dll`, `NovaFix.ini`, `NovaFix.log`, crash dumps and `addons\`. Steam's Verify doesn't remove these files (they aren't game files) but does restore the exe if a 4 GB patch changed it.

**Verdict: Low–medium.** No network, no updater, no persistence, a readable source tree whose CI build matches the release in everything but compiler noise, and an author who engages with issues. What keeps it above Low: it's new, has a single developer, the binary is hand-uploaded and not reproducible, there's the XIII-2 save layer, and the (unaudited) 4 GB-patch prerequisite.

### Launcher entries

- **`ff13`** owns the install: `repo` Kartin8/FF13NovaFix, `asset` `^NovaFix[.-]v?\d+(\.\d+)*\.zip$` (v1.0.0 used `NovaFix-v1.0.0.zip`, later ones `NovaFix.v1.0.2.zip`). `fingerprintPath` is `d3d9.dll`.
- **`ff13-2`** and **`ff13-lr`** use `sharesInstall: "ff13"`, each with its own `store.steam`.
- **exePath** mirrors Steam's launch: `%GameInstall%\FFXiiiLauncher.exe` with `/boot`, `%GameInstall%\FFXiii2Launcher.exe` with `/boot`, and `%GameInstall%\LRFF13.exe`. Steam must be running.
- **setup** (XIII shown; XIII-2 uses `alba_data\prog\win\bin`, LR the game root), run until the marker exists:

  ```
  %SystemRoot%\System32\cmd.exe /d /c copy /y %GameDir%\d3d9.dll "%GameInstall%\white_data\prog\win\bin\d3d9.dll" && copy /y %GameDir%\CHANGELOG.txt "%GameInstall%\white_data\prog\win\bin\NovaFix_CHANGELOG.txt"
  ```

  `unless` is that `NovaFix_CHANGELOG.txt`, not `d3d9.dll`, so an existing FF13Fix `d3d9.dll` doesn't count as installed and gets overwritten, as the README says. NovaFix.ini can't be the marker because it only appears after the game runs. After an update, deleting the marker re-runs the copy and keeps `NovaFix.ini` (`afterUpdate` says so).
- Config: `NovaFix.ini` beside the DLL (F10 in game). Logs in the same folder; add-ons in `addons\`. Save locations weren't confirmed, so `savesDir` is left empty.

**Couldn't verify**: Nova Chrysalia (not obtainable outside Discord); whether the 4 GB patch is needed for LR as well as XIII/XIII-2; exactly what `FFXiiiLauncher.exe /boot` shows outside Steam; the save folders.

---

## 3. Skyrim Special/Anniversary Edition: Wabbajack + a modlist

### Which list

From the live Wabbajack gallery (all 234 lists in `mod-lists/repositories.json`; 117 for Skyrim SE):

| List | Version | Download | Installed | Archives | Tags |
|---|---|---|---|---|---|
| **Nordic Souls** (Geborgen) | 3.2.3 (2026-10-09) | 122.5 GB | 188.4 GB | 1,736 | Official, AE, Creation Club, SimonRim, NeverNude, Performance |
| Winds of the North (colinswrath) | 4.2.2 | 49.5 GB | 58.5 GB | 704 | Official, AE, CC, SimonRim, Vanilla Plus, Performance |
| Legends of the Frost (Phoenix) | 3.3.4 | 43.1 GB | 60.9 GB | 616 | Official, Lightweight, AE |

**Recommendation: Nordic Souls.** It is an official (Wabbajack-vetted) list, explicitly "modernize Skyrim while staying true to it", "beautiful yet performance-friendly", with a SimonRim (light) gameplay layer and both an ENB (Rudy) and a Community Shaders profile. It has been maintained since 2022 (Nexus mod 77497) and is very popular. If 312 GB is too much, **Winds of the North** is the lighter vanilla-plus alternative (same SimonRim base, ~108 GB total).

**Nordic Souls requirements (from its README)**
- **Anniversary Edition upgrade (paid) with every Creation Club item downloaded** (start the game once from Steam and accept the CC download). Steam version only, **English only**, game outside Program Files.
- **Game version pin: Skyrim SE 1.7.104** ("the latest version"). The current public Steam build is 24914197 (updated 2026-08-27). **Don't use Verify integrity**: it pulls a different Rare Curios version and the install fails.
- **Blocking Steam updates**: Steam has no "never update". Set Properties > Updates to "Only update this game when I launch it", and never launch Skyrim from Steam. The list uses **Stock Game**: a copy of the game in `<list>\Game Root`, plus Root Builder, so a Steam update leaves the installed list alone. It only breaks a reinstall or list update until the author catches up. Making `appmanifest_489830.acf` read-only is a known hack; I don't recommend it (it fights Steam).
- **Nexus Premium**: "technically" optional, but without it you click "Slow download" in a browser for each archive (over 1,200 mods, 1,736 archives). In practice, Premium.
- **Space**: ~123 GB downloads + ~189 GB install + ~30 GB temp on the system drive. Downloads can go to another drive and be deleted afterwards.
- Other README asks: VC++ and .NET 8/10 runtimes, a 20 GB fixed pagefile, a 10 GB NVIDIA shader cache, **a Defender folder exclusion for the list**, the Steam overlay off. The pagefile and the Defender exclusion are system settings the user would make; I'd skip the exclusion unless MO2's VFS actually gets quarantined.
- **What you play**: `<list>\ModOrganizer.exe` with the executable "**Play Nordic Souls**" (SKSE from `Game Root`, via MO2's VFS). MO2 accepts `moshortcut://:<executable>` for a portable instance, so Play runs `ModOrganizer.exe "moshortcut://:Play Nordic Souls"`: straight into the game, with the last-used profile. Adding `-p "Nordic Souls - Community Shaders"` would force a profile; I left it off so the ENB/CS choice stays in MO2.
- Updating the list: re-run the install from Wabbajack into the same folder. Mods you add survive only with a `[NoDelete]` prefix. Uninstall: delete the folder.

### Wabbajack (wabbajack-tools/wabbajack) 4.3.2.1

**Provenance**
- Repo created 2019-07-21. 1,010 stars, 202 forks, 98 open issues. Founder `halgari` (Timothy Baldridge) has 3,326 commits; erri120 650, tr4wzified 600, Noggog 485, EzioTheDeadPoet 275. It's the standard tool for this.
- Release 4.3.2.1 (2026-10-18) came from `release.yml` run 39131604719 (`workflow_dispatch`) on commit `fc18ab3`, which is the tag. Every asset was uploaded by `github-actions[bot]`.
- The workflow signs in CI with SSL.com CodeSignTool, makes a draft, uploads to Nexus (site mod 403), publishes, and posts to Discord.
- **`Wabbajack.exe` (bootstrapper, 34.5 MB) and the app's `Wabbajack.exe`/`cli\wabbajack-cli.exe` inside `4.3.2.1.zip` have valid Authenticode signatures**: `CN=Timothy Baldridge` (SSL.com Code Signing Intermediate CA RSA R1, valid 2025-12-23 to 2026-12-23, SSL.com timestamp). Both embed version `…+fc18ab3cc8e1…`.
- In the zip, `7z.dll` (7-Zip 26.01) is **catalog-signed by Microsoft Windows** (its hash is in a Windows catalog), and `texconv.exe`/`texdiag.exe` are signed by "Microsoft 3rd Party Application Component". `7z.exe` and `innoextract.exe` are unsigned upstream builds.

**Bootstrapper vs. app**
- The release `Wabbajack.exe` is only a bootstrapper (`Wabbajack.Launcher/ViewModels/MainWindowViewModel.cs`). On **every start** it reads `api.github.com/repos/wabbajack-tools/wabbajack/releases` (or the Nexus file list if you're Premium), and if the newest version folder is missing, **downloads the release zip and unpacks it without a hash or signature check and without asking**, then starts it.
- The app, when run from that layout, also updates the bootstrapper (`LauncherUpdater.cs`), and that path does check the SHA-256 against GitHub's asset digest.
- **So the entry installs the full app zip (`^\d+\.\d+\.\d+\.\d+\.zip$`) instead.** Run from a folder that isn't version-named, the app sees itself "outside of standard install folder" and updates nothing. Updates then go through this launcher, which checks the digest and archives each build.
- Its `downloaded_mod_lists\` (the .wabbajack file, ~1 GB for Nordic Souls) and `logs\` sit beside the exe: **preserve** both. Settings and the encrypted Nexus/Steam tokens live in `%LOCALAPPDATA%\Wabbajack`.

**Downloads and hash checking**
- A modlist records an xxHash64 and size for every archive. `DownloadDispatcher.DownloadWithPossibleUpgrade` accepts a download only when its hash equals the list's (or the list has none). Otherwise it falls back to `mirror.wabbajack.org`, then to "upgrades" via binary patches from `patches.wabbajack.org`.
- Sources: the Nexus API (OAuth login; Premium for direct links), Wabbajack's CDN (`authored-files.wabbajack.org`, which also holds the list itself), a proxy for MEGA/Google Drive/MediaFire (`proxy-v2.wabbajack.org`), allow-listed HTTP hosts (`opt-out-lists/ServerWhitelist.yml`, `allow-lists/allowed-mirrors.yaml`), game files from your own install, and Bethesda CC content.
- **Optional Steam login**: 4.x can log in to Steam (SteamKit2: username/password plus Steam Guard, refresh token stored) to fetch the exact game-file versions a list needs. That's your call; nothing in the flow above needs it if the game is at 1.7.104.
- **Telemetry**: `Client.SendMetric` GETs `build.wabbajack.org/metrics/<action>/<subject>` with a per-install `x-metrics-key`. I found no opt-out. If that server answers 403/500 the app exits, which acts as a remote kill switch.
- What a list installs, ~1,700 third-party archives including native SKSE plugins, ENB's `d3d11.dll` and Root Builder, **can't be audited here**. Integrity is per-hash, and trust rests on the Nexus hosts and the list author.

**Verdict: Low–medium.** Wabbajack itself is Low: long-lived, CI-built, signed, with hash-verified downloads. The stack is Low–medium because the bootstrapper silently auto-updates (avoided here), there's metrics with no off switch, and a large unaudited third-party mod payload runs native code in the game.

### Launcher entry (`skyrim`)

- `store.steam` 489830. `repo` wabbajack-tools/wabbajack, `asset` `^\d+\.\d+\.\d+\.\d+\.zip$` (excludes the bare bootstrapper and the Linux tarballs). `fingerprintPath` `Wabbajack.exe`; `preserve` `downloaded_mod_lists`, `logs`.
  - `archive` stays true: the app holds no game data. It's 172 MB per release, and there were six releases on 2026-10-15 to 18, so the archive repo will grow quickly.
- The MO2 folder is user-chosen, so **exePath is `%SKYRIM_MODLIST%\ModOrganizer.exe`**, with args `moshortcut://:Play Nordic Souls` and workingDir `%SKYRIM_MODLIST%`. The user sets a user environment variable `SKYRIM_MODLIST` (e.g. `D:\Modlists\Nordic Souls`) and restarts the launcher. Until then, Play refuses with "Unknown env var" (the launch route checks exePath before setup). Writing the literal path into exePath works too.
- **setup** `Wabbajack.exe` (from `recomps\skyrim`) until `%SKYRIM_MODLIST%\ModOrganizer.exe` exists. The first Play opens Wabbajack to install the list into that folder; every Play after that opens MO2 straight into the game.
- To update the list later, run `recomps\skyrim\Wabbajack.exe` directly (Play goes to MO2 once it exists).

**Couldn't verify**: the list's contents (not downloaded, 123 GB); the exact MO2 executable title on disk (taken from the README: "Play Nordic Souls"); whether saves are profile-local; how many archives fail without Premium.

---

## Validation

`validate-entries.mts` on `<scratchpad>\entries-pc-mgs-ff13-skyrim.json`: **OK, 8 entries valid** (the current schema already has `store` and game-level `setup`). Warnings only:
- "no roms[] spec" on every entry;
- "no repo/asset" on the `sharesInstall` tiles (`mgs3`, `mg-msx`, `ff13-2`, `ff13-lr`), which update through their owner.
