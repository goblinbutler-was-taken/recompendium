# Disc-console emulators for Windows: Dolphin, PCSX2, DuckStation, PPSSPP (2026-11-06)

Static analysis only. Nothing downloaded was run.
- Downloads are in `<scratchpad>\audit-dolphin\`, `<scratchpad>\audit-pcsx2\`, `<scratchpad>\audit-duckstation\` and `<scratchpad>\audit-ppsspp\`.
- Archives were extracted with Windows' own `tar.exe`, the same extractor the launcher uses. That covers both .7z files.
- Imports and strings came from the `pe-imports.mjs` and `dino-strings.mjs` helpers.
- The Dolphin manifest check used a small Node script, `<scratchpad>\tools\dolphin-manifest-verify.mjs`.
- Source was read at the exact released tags (`2609a`, `v2.8.2`, `latest`, `v1.20.4`) through the GitHub contents API.
- Every web request carried an honest script User-Agent.

| Emulator | Build audited | Verdict | Release host | Key findings |
|---|---|---|---|---|
| **Dolphin** (GC/Wii) | 2609a, 2026-10-08 | **Low** | dolphin-emu.org (own CDN + update API) | **All 2,691 files in the .7z match Dolphin's ed25519-signed update manifest.** I verified that signature with the public key from the source. Unsigned PE, built on Dolphin's own buildbot. Analytics are opt-in, and it asks at first start. **Discord presence is on by default.** The updater asks first and verifies signed hashes. **Needs a new release source**: no GitHub releases and no mirror. |
| **PCSX2** (PS2) | v2.8.2 stable, 2026-09-04 | **Low** | GitHub `PCSX2/pcsx2` | **All 238 files are byte-identical to the CI artifact** of the release run. Unsigned. No telemetry. The updater asks first but has no hash check. Works with the launcher today. |
| **DuckStation** (PS1) | rolling `latest`, 2026-10-25 (0.1.12442) | **Low** | GitHub `stenzek/duckstation` | **The release zip is byte-identical to the CI artifact** (same SHA-256). Unsigned. No telemetry. **CC BY-NC-ND 4.0 since 2024-09-01**: unmodified redistribution is allowed. The updater asks first but has no hash check. Works with the launcher today. |
| **PPSSPP** (PSP) | v1.20.4, 2026-05-16 | **Low** | GitHub `hrydgard/ppsspp` (+ ppsspp.org) | Windows x64 zip on GitHub Releases, built by GitHub Actions (CI artifacts expired). ppsspp.org's zip is a different, **Authenticode-signed** build. Portable by default. No telemetry. The update check only shows a message. **Master is now heavily AI-assisted** (67 of the last 100 commits co-authored by Claude); 1.20.4 itself predates that. |

Defender (signatures 1.463.163.0) found no threats in any of the four folders. None of them downloads BIOS, firmware or game files on its own.

**Ranking**
1. **Add DuckStation, PCSX2 and PPSSPP now.** All three are on GitHub with SHA-256 digests on every asset, so the entries work with the launcher as it is.
2. **Add Dolphin once the launcher can read Dolphin's update API** (sketch below). It is the best-verified of the four, but nothing it publishes is GitHub-shaped.

---

## Release-source summary

| Slug | `repo` | `source` | `releaseTag` | Asset | Regex |
|---|---|---|---|---|---|
| dolphin | — | **needs `dolphin` kind** | — | `dolphin-2609a-x64.7z` (20.0 MB) | `^dolphin-\d{4}[a-z]?-x64\.7z$` |
| pcsx2 | `PCSX2/pcsx2` | — | — | `pcsx2-v2.8.2-windows-x64-Qt.7z` (25.7 MB) | `^pcsx2-v[\d.]+-windows-x64-Qt\.7z$` |
| duckstation | `stenzek/duckstation` | — | `^latest$` | `duckstation-windows-x64-release.zip` (74.0 MB) | `^duckstation-windows-x64-release\.zip$` |
| ppsspp | `hrydgard/ppsspp` | — | — | `PPSSPP-v1.20.4-Windows-x64.zip` (20.4 MB) | `^PPSSPP-v[\d.]+-Windows-x64\.zip$` |

I tested each regex against the real asset names. It excludes the `-symbols` archives, installers, the SSE2 and ARM64 builds, and Dolphin's dev builds.

### What Dolphin would need

`dolphin-emu/dolphin` on GitHub has **tags only, no releases**. GitHub issues are also off; Dolphin uses bugs.dolphin-emu.org. I found no GitHub mirror that republishes the builds. Dolphin's own endpoints:

- `GET https://dolphin-emu.org/update/latest/<track>` returns JSON. Use track `beta` for numbered releases or `dev` for master builds. Track `stable` is the legacy 5.0 track and returns HTTP 500 here.
  ```json
  {"shortrev": "2609a", "date": "2026-10-08T00:57:28.587Z", "hash": "409881c3...1628",
   "changelog_html": "...", "artifacts": [{"system": "Windows x64",
   "url": "https://dl.dolphin-emu.org/releases/2609a/dolphin-2609a-x64.7z"}, ...]}
  ```
  There is no `tag_name`, no `assets[].name/size/browser_download_url` and no digest. So neither `source.json` nor `source.forgejo` can read it: `toReleaseInfo` would throw on the missing `assets`.
- `HEAD` on the .7z gives `Content-Length` (20037671), an ETag and Last-Modified.
- `GET https://dolphin-emu.org/update/check/v1/<track>/<git-hash>/win` is what Dolphin's own updater calls. It returns `old`/`new` manifest URLs and a content store.

**Smallest launcher change that fits:** add a third kind, `source: { dolphin: "beta" }`, and map the response like this:
- `tag` = `shortrev`
- `name` = `"Dolphin " + shortrev`
- `publishedAt` = `date`
- `url` = `https://dolphin-emu.org/download/`
- `prerelease` = (track !== `"beta"`)
- `assets` = `artifacts.map(a => ({ name: basename(a.url), url: a.url, size: 0 }))`. Optionally fill `size` with a HEAD request.

The existing version compare works with this:
- `"2609"` → `"2609a"` → `"2612"`: the numeric part ties on hotfixes, so it falls back to `installedReleaseDate`.
- `"2609-191"` for dev builds.

**Optional, stronger integrity check (recommended).** Each release has a signed per-file manifest:
- URL: `https://update.dolphin-emu.org/manifest/win/<hash[0:2]>/<hash[2:4]>/<hash[4:]>.manifest`, where `hash` comes from the response above.
- Format: gzip. Lines are `relative/path<TAB><first 16 bytes of SHA-256, hex>`, then a blank line, then base64 ed25519 signatures.
- Public key, from `Source/Core/UpdaterCommon/UpdaterCommon.cpp`: `2ab3d1dc6ef507f6a06c7c54df54f44280a6288b6d7014b54c3495204dd4d35d`.
- After extracting, the launcher could check every file. That is exactly what I did here, and it is stronger than a SHA-256 of the archive, which Dolphin doesn't publish.

---

## 1. Dolphin (GameCube + Wii)

**What it is**
- GPL-2.0-or-later, by the Dolphin Emulator Project. Long-time core contributors include lioncash, JosJuice, leoetlino, AdmiralCurtiss and others.
- Very active: the last 100 commits ran 2026-10-06 to 11-06, by 21 authors. The GitHub repo has 3,381 forks.
- Releases come roughly every quarter, named YYMM: 2603, 2606, 2609, plus `a` hotfixes. The latest is **2609a (2026-10-08)**. The latest dev build is 2609-191 (2026-11-06).
- Windows x64 (also arm64). It is the reference GC/Wii emulator, and most of both libraries are playable. I didn't re-read the per-title wiki ratings this session, and the 2609 progress report returned 403 to my fetch.
- No AI-assist markers in the last 100 commits.

**Provenance**
- Built on Dolphin's buildbot: the PDB path is `C:\buildbot\release-win-x64\build\...`. Not GitHub Actions, so there is no public artifact to compare with.
- **However:** the 2609a Windows manifest that Dolphin's updater uses lists 2,691 files. It has **one ed25519 signature, which verifies** against the public key in the source. **Every one of the 2,691 files from the downloaded .7z matches it**, including `Dolphin.exe` (`17b01a86…`), and nothing is missing or extra.
- The .7z SHA-256 is `bbfd13bf…0f76`. Dolphin doesn't publish an archive hash.

**Binary**
- `Dolphin.exe` (22.7 MB) and `Updater.exe` are unsigned. `DolphinTool.exe` ships too.
- Bundled DLLs: only Qt6 (Core/Gui/Svg/Widgets). Everything else is linked statically.
- Imports are what you'd expect: input (dinput8, hid, bthprops for Wii Remote passthrough), networking (ws2_32, iphlpapi, bcrypt/crypt32/secur32 for SSL), OpenGL, WinRT (Windows.Gaming.Input).
- It needs the VC++ 14.51 runtime. `build_info.txt` names it, and this PC has 14.51.36247.

**Online services**, from strings and source:
- `analytics.dolphin-emu.org/report`. The backend only exists when `[Analytics] Enabled=True`, which defaults to False. `PermissionAsked` defaults to False, so a prompt appears at first start, **including in `-b` batch mode**. Answer No.
- The update check (`dolphin-emu.org/update/check/v1/...`) runs only outside batch mode. It shows **Install Update / Remind Me Later / Never Auto-Update**. "Never" sets `UpdateTrack` to empty, which disables it.
  - `Updater.exe` verifies the signed manifest and per-file hashes.
  - It replaces files in place, so the launcher would see an external build. Tell it Never.
- **Discord Rich Presence is on by default** on desktop (`[General] UseDiscordPresence=True`). It talks to the local Discord client, which fetches cover art from `discord.dolphin-emu.org`. Turn it off.
- GameTDB covers (`UseGameCovers`) are off by default on Windows.
- These only run when you use them:
  - netplay traversal and lobby (`ip.`/`lobby.dolphin-emu.org`);
  - RetroAchievements (off);
  - WiiLink / RC24 (off by default, `EnableWiiLink=False`);
  - Broadband Adapter modes.
- **Tools > Perform Online System Update** posts to `fakenus.dolphin-emu.org`, then downloads Wii system titles from Nintendo's CDN. It is user-triggered only. **Don't use it.** Firmware and the Wii Menu should come from the user's own console (BootMii NAND backup).

**Setup**
- Portable mode: `portable.txt` next to `Dolphin.exe` puts data in `<exe dir>\User\`. That is case 1 in `UICommon::SetUserDirectory`.
- Without it, Dolphin uses an existing `Documents\Dolphin Emulator`, then `%APPDATA%\Dolphin Emulator`. The registry keys `LocalUserConfig`/`UserConfigPath` also count.
- The entry creates `portable.txt` on the first Play.
- No BIOS is needed (`SkipIPL=True`). The optional GameCube IPL goes in `User\GC\USA\IPL.bin` (EUR/JAP for other regions).
- Games folder: Config > Paths, or `ISOPath0=` in `Dolphin.ini`.
- Formats, from `Boot.cpp`: `.gcm .bin .iso .tgc .wbfs .ciso .gcz .wia .rvz .nfs .dol .elf`, plus `.wad`, `.json` (Riivolution) and `.m3u`/`.m3u8` for multi-disc.
- **CLI**, from `CommandLineParse.cpp` and `DolphinQt/Main.cpp`:
  - `-b/--batch` hides the main window. It requires `-e`/`-n`, and it forces `RenderToMain=False`.
  - `-e/--exec <file>` boots a file.
  - `-C <System>.<Section>.<Key>=<Value>` sets config on a command-line layer that is never saved. The system for `Dolphin.ini` is `Dolphin`.
  - There is no dedicated fullscreen flag. Fullscreen is `Dolphin.Display.Fullscreen=True`.
  - `-u <dir>` overrides the user folder.
  - **`Dolphin.exe -b -C Dolphin.Display.Fullscreen=True -e "<file>"`**
  - Add `-C Dolphin.Interface.ConfirmStop=False` to skip the stop confirmation.
  - `-C Dolphin.Analytics.PermissionAsked=True` would suppress the analytics prompt and leave analytics off. That is from reading the source; I didn't test it.

**Verdict: Low.** Mature, multi-maintainer project, and the build is cryptographically tied to its signed release manifest. The opt-in analytics prompt and the default-on Discord presence are the only privacy items.

---

## 2. PCSX2 (PlayStation 2)

**What it is**
- GPL-3.0. A large team (refractionpcsx2, lightningterror, TellowKrinkle, stenzek historically, and more).
- The last 100 commits ran 2026-10-07 to 11-06, by 20 authors. 2,413 forks and 809 open issues.
- **Stable v2.8.2 (2026-09-04).** Nightlies v2.9.x arrive several times a day (v2.9.158 on 2026-11-06) as GitHub prereleases.
- Windows x64: one multi-ISA build (`MULTI_ISA_SHARED_COMPILATION`).
- PCSX2's compatibility list says the large majority of the PS2 library is playable. The list renders client-side, so I couldn't read current counts.
- No AI-assist markers in the last 100 commits.

**Choice: stable.** Nightlies would mean a new 30 MB build and archive upload every few hours. The asset regex matches both, so `prerelease: true` switches the tile to nightly. Stable CI builds bake `DEFAULT_UPDATER_CHANNEL "stable"` into `DefaultUpdaterChannel.h` (in `windows_build_qt.yml`), so the built-in updater also stays on stable.

**Provenance**
- The release asset was uploaded by `github-actions[bot]`.
- The "Create Release" run 33890585216 built the Windows artifact `PCSX2-windows-Qt-x64-sha[fd9d310cc]`. The run's final "Upload Artifacts" job is marked failed, but the 7z was attached at the end of that run.
- **I downloaded that artifact: all 238 files are byte-identical to the release .7z's contents.**
- The 7z SHA-256 matches GitHub's digest (`7dfc829c…00b4`). PDB path `D:\a\pcsx2\pcsx2\...`.

**Binary**
- `pcsx2-qt.exe` and `updater.exe` are unsigned.
- Bundled DLLs: Qt6, kddockwidgets, SDL3, FFmpeg (avcodec/avformat/avutil/swresample/swscale, for video capture), shaderc, freetype/harfbuzz, png/jpeg/webp, lz4/zstd/zlib, ryml, plutosvg.
- Imports include d3d11/d3d12/dxgi, OpenGL, winhttp and ws2_32.
- Needs the VC++ 2015-2022 x64 runtime.

**Online services**
- `api.pcsx2.net/v1/<channel>Releases?pageSize=1` is the update check. It runs at every start (`[AutoUpdater] CheckAtStartup=true`) and shows a dialog with Download and Install / Skip / Remind me later.
  - Installing confirms again, then writes the zip and runs `updater.exe`, which overwrites the install in place.
  - **There is no hash or signature check** in `AutoUpdaterDialog.cpp`; it relies on HTTPS from GitHub.
- `api.github.com/.../compare` fetches the changelog.
- These only run when you use them: RetroAchievements, Discord presence (off by default), and on-demand font resources from `github.com/PCSX2/pcsx2-windows-dependencies/releases/download/runtime-resources/` plus Google Fonts metadata for the OSD font picker. I didn't trace exactly which actions trigger those downloads.
- No telemetry or crash reporting endpoints.

**Setup**
- Portable mode: `portable.ini` or `portable.txt` next to the exe, or the `-portable` flag. In `Pcsx2Config.cpp`, **the contents of portable.txt are a sub-path**, and DataRoot = AppRoot + that path.
- The entry writes `portable.txt` containing `user`, so all data lands in `user\` (inis, bios, memcards, sstates, logs …). `user` and `portable.txt` are both in the launcher's default preserve list.
- Without it, PCSX2 uses `Documents\PCSX2`.
- **BIOS:** the user's `scph39001.bin` is a PS2 (USA, SCPH-39001) BIOS: put it in `user\bios`. **`SCPH1001.BIN` is a PS1 BIOS**: it belongs to DuckStation, not PCSX2.
- Games folder: the first-run setup wizard, or Settings > Game List.
- Formats (`VMManager::IsDiscFileName`): `.iso .bin .img .mdf .gz .cso .zso .chd`, plus `.elf`. There is **no `.cue` and no `.m3u`**: load the .bin or convert to CHD.
- **CLI** (`QtHost::ParseCommandLineOptions`):
  - `-batch` exits after shutdown.
  - `-nogui` hides the main window and implies batch.
  - `-fullscreen` / `-nofullscreen`, `-bigpicture`, `-fastboot`/`-slowboot`, `-state N`, `-statefile`, `-elf`, `-bios`, `-portable`, `-datapath`.
  - `--` ends options; the rest is the filename.
  - **`pcsx2-qt.exe -nogui -fullscreen -- "<file>"`**

**Verdict: Low.** The build is reproducible from CI artifacts. The only weak spot is the updater's missing hash check, and the launcher replaces that updater.

---

## 3. DuckStation (PlayStation 1)

**What it is**
- By Stenzek (Connor McLaughlin), who wrote 98 of the last 100 commits (2026-10-31 to 11-06). Next most frequent: PeterDelta.
- 984 forks, 75 open issues; issues are tightly moderated.
- Rolling release under the fixed tag **`latest`**, last re-published 2026-10-25 (exe version 0.1.12442). `preview` is rebuilt on every push (2026-11-06). Occasional versioned tags (`v0.1-12083`, 2026-10-13) lag behind `latest`, by 359 commits in that case.
- Windows x64 SSE4.1 (also SSE2 and ARM64 builds). It is the accuracy and speed reference for PS1; nearly the whole library runs. I didn't check a per-title list.
- No AI-assist markers.
- **Licence change:** commit 7f4e5d55d on **2024-09-01** relicensed it from GPL-3.0 to **CC BY-NC-ND 4.0**.
  - The README says redistributing **unmodified** releases is allowed, but "pre-configured settings and packages are considered modifications".
  - `AutoUpdaterDialog::warnAboutUnofficialBuild()` shows a 10-second nag on unofficial builds.
  - The launcher installs the official zip unchanged and only writes settings at run time, so it stays within those terms. The user's private archive repo keeps the unmodified zip.
- Since 2025, Linux is AppImage only (Flatpak builds were removed 2025-10-16). That doesn't affect Windows.
- **No telemetry.**

**Why `releaseTag: "^latest$"`:** the versioned tags are also non-prerelease. If one is ever created after a `latest` refresh, `/releases/latest` would bounce between tag names. Pinning the fixed tag gives stable tracking, and the launcher already handles fixed tags through `installedReleaseDate`.

**Provenance**
- Asset uploaded by `github-actions[bot]`.
- The "Automated Builds" run 40155924870 artifact `duckstation-windows-x64-release.zip` has digest **`sha256:b55d1cf4…02b7`, the same as the release asset and the file I downloaded**. Size is equal too (73,988,909 bytes): **byte-identical**.

**Binary**
- Unsigned main exe, `updater.exe` and `uninstaller.exe`. The zip doubles as the installer's payload.
- Bundled DLLs: Qt6, SDL3, discord-rpc, dxcompiler/dxil, shaderc, spirv-cross, sqlite3, soundtouch, cpuinfo, freetype/harfbuzz, png/jpeg/webp, zlib/zstd, zip.
- Imports: winhttp, ws2_32.
- Needs the VC++ 2015-2022 x64 runtime.

**Online services**
- The update check runs at every start (`[AutoUpdater] CheckAtStartup=true`, set in `SetDefaultSettings`). It calls `api.github.com/repos/stenzek/duckstation/tags` and `/releases/tags/<channel>`, and shows the same three-button dialog.
  - Downloads come straight from GitHub. **There is no hash check**; it only checks that the zip contains the expected exe name.
  - The channel is `latest` for these builds.
- These only run when you use them: Discord presence (`EnableDiscordPresence` defaults to false), RetroAchievements (off), cover downloads, and a pad-test PS-EXE fetched from the repo.

**Setup**
- Portable mode: `portable.txt` (or a `settings.ini`) next to the exe sets DataRoot = exe dir (`Core::SetDataRoot`).
- Without it, DuckStation uses an existing `Documents\DuckStation`, else `%LOCALAPPDATA%\DuckStation`.
- The entry creates an empty `portable.txt`. The user data folders sit next to the program, so the entry lists them in `preserve`. The zip ships none of those names, so the overlay never touches them anyway.
- **BIOS:** `bios\SCPH1001.BIN` (the US PS1 BIOS). It also accepts PS2 BIOS images, but use the PS1 one.
- Games folder: the first-run wizard, or Settings > Game List.
- Formats (`System::IsDiscPath`): `.cue .bin .img .iso .chd .ecm .mds .ccd .pbp .m3u`, plus PS-EXE/ELF/PSF.
- **CLI**:
  - `-batch` exits after power-off.
  - `-nogui` gives no main window and exits on shutdown.
  - `-fullscreen`/`-nofullscreen`, `-bigpicture`, `-fastboot`/`-slowboot`, `-bios`, `-resume`, `-state N`, `-statefile`, `-exe`, `-setupwizard`.
  - `--` ends options.
  - **`duckstation-qt-x64-ReleaseLTCG.exe -nogui -fullscreen -- "<file>"`**
  - `-batch -fullscreen --` also works, but keeps the main window.

**Verdict: Low.**

---

## 4. PPSSPP (PSP)

**What it is**
- GPL-2.0-or-later, by Henrik Rydgård (hrydgard), with unknownbrackets and others.
- **v1.20.4 (2026-05-16)** is the latest release, but master is 4,586 commits ahead.
- The last 100 commits all land within 2026-11-05/06, and **67 of them carry `Co-Authored-By: Claude Opus 5.5`**. The v1.20.3→v1.20.4 range (398 commits) has none, so the release I audited predates the AI-assisted period. The next release will contain a lot of it.
- 2,734 forks, 958 open issues.
- Windows x64 (and ARM64). It plays nearly the whole PSP library; I didn't check a per-title list.

**Hosting**
- **Yes, Windows builds are on GitHub Releases**: `PPSSPP-v1.20.4-Windows-x64.zip`, uploaded by `github-actions[bot]`. The "Build" workflow's `build-windows (x64)` job built it.
- ppsspp.org's download page doesn't mention GitHub for Windows. It links `https://www.ppsspp.org/files/1_20_4/ppsspp_win.zip`, which has no release API.
- **The two builds differ.** 189 of 192 shared files are identical, but `PPSSPPWindows64.exe` differs:
  - the website build is **Authenticode-signed by "Millionth Line AB"** (Rydgård's company, valid signature) and built locally;
  - the GitHub build is unsigned and carries `D:\a\ppsspp\...` CI paths.
- The site zip also ships the 32-bit exe and a README. The GitHub zip ships `DebugLog.bat`/`InfoLog.bat`.
- The CI artifacts for the GitHub build have expired, so it can't be byte-matched. The GitHub SHA-256 digest matches my download (`fbc9cd2f…ff93`).

**Binary**
- A single static exe: no DLLs, no VC runtime imports. It imports only Windows system DLLs (winhttp, ws2_32, iphlpapi, dinput8, hid, setupapi, opengl32 …), plus `assets\`.

**Online services**
- The update check fetches **`http://www.ppsspp.org/version.json` (plain HTTP)** and only shows "New version of PPSSPP available!". It never downloads or installs anything. `[General] CheckForNewVersion=True` by default.
- Compatibility reporting to report.ppsspp.org is **off by default**: `ReportingHost="default"` makes `Reporting::IsEnabled()` return false.
- Discord presence is off (`DiscordRichPresence=false`), RetroAchievements off, WLAN/ad hoc off (`EnableWlan=false`), UPnP off.
- `metadata.ppsspp.org/infra-dns.json` / `adhoc-servers.json` are only used by the PSP networking code. A bundled copy ships in `assets`.
- The homebrew store (`store.ppsspp.org`) is user-triggered.

**Setup**
- **Portable by default** (`Windows/main.cpp: InitMemstickDirectory`). Without `installed.txt` next to the exe, the memory stick is `<exe dir>\memstick`. Only `installed.txt` (written by the installer) switches it to `Documents\PPSSPP` or the path inside the file.
- Config: `memstick\PSP\SYSTEM\ppsspp.ini`. Saves: `memstick\PSP\SAVEDATA`. States: `memstick\PSP\PPSSPP_STATE`.
- No BIOS or firmware: it emulates the PSP OS at a high level.
- Formats (`Core/Loaders.cpp`): `.iso .cso .chd .pbp .elf .prx`, plus zip/7z/rar homebrew.
- **CLI** (`UI/NativeApp.cpp`, `Windows/main.cpp`):
  - `--fullscreen`, `--windowed`.
  - `--escape-exit`: Esc quits.
  - `--pause-menu-exit`: Exit in the pause menu quits.
  - `--state=<file>`, `--graphics=directx11|vulkan|gles|software`, `--log=`.
  - The first argument without a dash is the boot file. There is no `--` terminator.
  - **`PPSSPPWindows64.exe --fullscreen --pause-menu-exit "<file>"`**

**Verdict: Low.** I'd note the AI-assisted master: watch the next release more closely, though that's not a reason to skip it.

---

## Launch argument templates (`%ROM%` = full path of the dump)

| Emulator | Args |
|---|---|
| Dolphin | `["-b", "-C", "Dolphin.Display.Fullscreen=True", "-e", "%ROM%"]` |
| PCSX2 | `["-nogui", "-fullscreen", "--", "%ROM%"]` |
| DuckStation | `["-nogui", "-fullscreen", "--", "%ROM%"]` |
| PPSSPP | `["--fullscreen", "--pause-menu-exit", "%ROM%"]` |

## Not verified
- Nothing was run, so none of these is confirmed on this PC:
  - the portable-mode switches;
  - the `-C` config override;
  - `-nogui` combined with a first-run wizard;
  - the cmd one-liners in `setup`.
- I didn't check whether PCSX2 and DuckStation also run their startup update check in `-nogui` mode. Dolphin's doesn't run in `-b`.
- Compatibility claims are general, not re-checked per title. PCSX2's list and Dolphin's 2609 progress report weren't readable by my fetches.
- DuckStation has no Wikipedia article image, so its tile art will come from repo art or need a `coverImage`. "Dolphin" alone resolves to the animal on Wikipedia, so its `artName` is "Dolphin (emulator)".
