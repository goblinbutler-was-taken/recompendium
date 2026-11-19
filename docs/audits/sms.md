# Super Mario Sunshine (SMS Launcher): security audit

Audited 2026-10-23. Static analysis only: nothing was run, and the game is not installed. I inspected the release asset in `scratchpad\audit-dl\sms\` (deleted afterwards).

**Verdict: LOW RISK.** The package is built by CI from the public source, and every bundled third-party file matches its official release byte for byte. The main things to watch are behaviour, not malware. It has an opt-in telemetry heartbeat (on by default), a self-updater that this launcher's install method would misuse, and an opt-in download of an unpinned native mod. It also compiles roughly 600 decompiled source files on your PC, using a 766 MB toolchain that it downloads with a pinned hash.

## What was chosen and why
- `chasem-dev/sms-pc-port` is the source-only port (C++ built from the `chasem-dev/sms-english` decomp). Its only release, `hd-cutscenes-ai-v1`, holds 21 hand-uploaded `.smpatch` files: AI-upscaled cutscene deltas that are rebuilt from your own disc. It publishes no game binary.
- `chasem-dev/sms-launcher` is the official end-user frontend for that port. It is an Electron app that downloads tools, clones the port and decomp at pinned commits, and compiles the game locally. Its CI "Game build" workflow compiles the game but deliberately publishes no game binaries. This is the only supported Windows path, so it is the pick.
- Alternatives:
  - `zeranemesis/sms-port` (0 stars) is a PAL-only (GMSP01) fork that ships hand-uploaded Windows zips for a third-party "CubeShelf" frontend.
  - `Astrr00/SMSunshinePC` (3 stars) has no releases.
  - `SomeoneIsWorking/sunbright` (8 stars) is an experimental static recompiler with no releases.
  - `griches/PS5_Sunshine`, `sms-android` and `sms-switch` target other platforms.
  - None of them is better. `sms recomp` finds nothing relevant.

## Asset audited
- `SMS-Launcher-0.1.64-win-portable.exe`, 125,096,273 bytes, SHA-256 `cb15e75e50925db8113bbce6e192e2eea50631c770a0840f118c71649c2a0ba1`. This matches GitHub's asset digest.
- Windows `tar.exe` (bsdtar) unpacks its inner 7z payload directly, so RecompLauncher's sync can install it as an archive.
- Unpacked it contains:
  - `SMS Launcher.exe`
  - the stock Electron 44.4.5 runtime files
  - `resources\app.asar` (11.9 MB)
  - `resources\elevate.exe`
  - `resources\app-update.yml`
  - `resources\scripts\` with three scripts

## 1. Provenance
- Both release and asset were uploaded by `github-actions[bot]`.
- The workflow was "Release launcher on version bump", run 39641779647, publish job 119371323708 on windows-latest. Its log shows `HEAD is now at a41b123`, which is the tag commit for v0.1.64 (a GitHub-verified merge of PR #225). It then shows `building target=portable file=dist\SMS-Launcher-0.1.64-win-portable.exe` and `uploading ... provider=github`.
- The log prints no file hash, so there is no CI hash to match against. `latest.yml` gives the sha512 of the Setup .exe only.
- The packaged source matches the public source exactly. All 60 `src\*` files, the 3 `scripts\*` files and `changelog.json` in the asar match the git blob SHAs of tag v0.1.64. The only difference is that Windows CI checked them out with CRLF line endings.
- Owner `chasem-dev` (Chase Myers) has an account created 2012-07-29, 70 public repos and 47 followers. The repos are new: the port was created 2026-09-24 and the launcher 2026-09-27.
- Contributors: chasem-dev has 573 launcher commits. A handful of others contributed, including TekRantGaming (the Super Mario Eclipse author).
- Development is heavily AI-assisted:
  - `AGENTS.md` and `CLAUDE.md` are in the repo.
  - 19 of the launcher's last 100 commits and 23 of the port's last 100 carry AI co-author trailers.
  - The `claude` account is credited with 131 port contributions.
- The source is public, with one exception: the telemetry and room server `sms-server-api` (a Cloudflare Worker) is in a private repo.
- Build tools: `sms-build-tools-windows-x64-2026-10-05.1.tar.gz` (766 MB) was CI-uploaded by github-actions[bot] and is pinned by SHA-256 `9d02b4b5...` in `src/tool-assets.json`. Its digest on GitHub matches the pin.

## 2. Signatures
Nothing from the project is signed. The CI log shows no `WINDOWS_CSC_LINK` and "signing is skipped".

| File | Authenticode | Notes |
| --- | --- | --- |
| outer `SMS-Launcher-0.1.64-win-portable.exe` | NotSigned | electron-builder NSIS portable stub |
| `SMS Launcher.exe` | NotSigned | Electron 44.4.5 |
| `resources\elevate.exe` | NotSigned | electron-builder helper |
| `d3dcompiler_47.dll` | Valid: Microsoft Windows | |
| `dxil.dll` | Valid: Microsoft Windows | |
| `dxcompiler.dll` | NotSigned | Dawn build, as shipped by Electron |
| `ffmpeg.dll` | NotSigned | as shipped by Electron |
| `vk_swiftshader.dll` | NotSigned | as shipped by Electron |
| `vulkan-1.dll` | NotSigned | as shipped by Electron |

## 3. Bundled third-party code compared with official releases
- **Electron:** `electron-v44.4.5-win32-x64.zip` from electron/electron, whose SHA-256 matched the official SHASUMS256.txt.
  - 69 files are byte-identical, including every DLL, .pak, .bin and locale.
  - `SMS Launcher.exe` differs from `electron.exe` only in `.rsrc` (icon and version info, 11 KB). The `.text`, `.rdata`, `.data`, `.pdata`, `.reloc` and every other section hash identically.
  - So the exe is stock Electron code. Because `.rdata` is identical, the Electron fuses are also the defaults.
- **elevate.exe:** SHA-256 `9b1fbf0c...dc37`, identical to the copy in electron-builder's pinned `nsis-3.0.4.1.7z` (from electron-builder-binaries, whose archive hash matched electron-builder's pin).
- **node_modules** in the asar (23 packages, including electron-updater 6.8.9, builder-util-runtime 9.7.0, tar 7.5.22, three 0.186.1 and js-yaml 4.3.2): every file is identical to the npm registry tarball. The one exception is `package.json`, which electron-builder rewrites.
- The project's own unpinned downloads, made at runtime rather than bundled:
  - **ccache 4.14.2** from github.com/ccache, pinned by SHA-256.
  - The **qashto UHD texture pack** from GitHub.
  - **Super Mario Eclipse** (opt-in) from GameBanana and sms-eclipse.tekrantgaming.com.
  - The texture pack and Eclipse are checked by the port's `tools/mods/get.py`, which hashes its downloads.

## 4. Shipped scripts (read in full)
- `resources\scripts\install-language.py` downloads a language pack zip from the URL the launcher passes (pinned GitHub release URLs in `language-packs.json`). It checks the MD5, rejects any zip entry outside `<code>/files/` or containing `..`, and extracts it to `mods\languages\<code>`. The packs are data (text and pictures), not code. MD5 is weak, but the URL is pinned to the author's release.
- `resources\scripts\texture-progress.py` wraps `urllib.request.urlopen` to print download progress, then `runpy`s the port's own `tools/mods/get.py textures`. It has no network logic of its own.
- `resources\scripts\build-eclipse.sh` configures and builds the Eclipse variant with CMake and Ninja inside the MSYS2 toolchain. Its only network call is a macOS-only `curl` of the official SDL2 2.30.11 dmg from github.com/libsdl-org.
- None of the scripts use download-and-execute, persistence, encoded commands or obfuscation.

## 5. Launcher code (asar, about 60 JS modules; network, process and persistence paths reviewed)
- **Electron hardening:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and `setWindowOpenHandler` returns deny. The renderer has no `innerHTML` or `insertAdjacentHTML`. There is no `eval` or `new Function`.
- **Processes it starts:**
  - git, cmake, make and the compiler from its toolchain, for the build
  - `tar`, to unpack the tools
  - the compiled game
  - `taskkill /T /F`, to stop the game
  - `reg query HKCU\Software\Valve\Steam /v SteamPath`
  - `powershell.exe -NoProfile -NonInteractive -Command <fixed GameCube adapter WMI query>`
  - `steam://exit` and `steam://open/games`, only for "Add to Steam"
- **Things it writes outside its own folder:**
  - **Add to Steam** (explicit button only): it closes Steam, edits `userdata\*\config\shortcuts.vdf` after backing it up, and downloads artwork from cdn2.steamgriddb.com. It reads `config\loginusers.vdf` to pick the account.
  - **Discord protocol handler:** `app.setAsDefaultProtocolClient('discord-1557924964869480578')` writes an HKCU URL-handler key whenever "Show on Discord" is on, which is the default. That is a persistent registry entry pointing at the exe.
  - It creates no Run keys, scheduled tasks or Startup-folder entries.
- **Network endpoints:**

| Domain | Purpose |
| --- | --- |
| api.github.com, github.com, raw.githubusercontent.com | release and update checks, changelog, tools, source clone, language packs, native mods |
| sms-launcher-telemetry.chasemdev.workers.dev | heartbeat and online count; also the multiplayer room server over WebSocket and HTTPS |
| stun.stunprotocol.org, stun.l.google.com, stun.cloudflare.com | STUN, for multiplayer NAT detection |
| cdn2.steamgriddb.com | Steam artwork |
| gamebanana.com, sms-eclipse.tekrantgaming.com | Eclipse mod (opt-in) |
| discord.gg, apps.microsoft.com | links opened in your browser |

- **Telemetry** (`telemetry.js`) is on by default (`shareUsage !== false`). Every 5 minutes it POSTs the launcher, game and available versions, the platform, arch, channel, whether the game is playing, and a random UUID. It sends no paths, names or disc data. It can be turned off in Settings > Launcher.
- **Multiplayer** (`rooms.js`, `nat.js`) is opt-in. The game opens a UDP port, hole-punches through the room server and falls back to a relay over the room server's WebSocket. When you host or join, internet peers' packets reach the game's netcode, which is the attack surface to be aware of.
- **Native mods** (`native-mods.js`) are opt-in, and the catalog has one entry, `chasem-dev/sms-seamless-episodes`. The launcher downloads that repo's `releases/latest` zip and unpacks it to `%APPDATA%\sms-launcher\native-mods`, and the game loads the DLLs. Nothing pins the hash. This is the one place where code nobody has reviewed runs straight from a moving GitHub release, so don't install mods unless you trust that repo.
- **Changelog:** it fetches `changelog.json` from `main` on raw.githubusercontent and renders it as text. It is not executed.

## 6. Self-updaters
- **Launcher updates** use electron-updater with the GitHub provider: `app-update.yml` points at owner chasem-dev, repo sms-launcher. With `autoDownload` and `autoInstallOnAppQuit` on, it checks 10 seconds after start and then every 30 minutes, unless "Update automatically" is off. It verifies the downloaded `SMS-Launcher-Setup-*.exe` against the sha512 in `latest.yml`. That file comes from the same release, so this is integrity checking, not authenticity. There is no publisher-signature check, because the builds are unsigned. The installer is run silently on quit.
- **Red flag for RecompLauncher:** portable mode switches the updater off, and portable mode is detected from `PORTABLE_EXECUTABLE_DIR`, which only the NSIS stub sets. RecompLauncher runs the unpacked `SMS Launcher.exe` directly, so the updater stays active. It would silently install a second copy into `%LOCALAPPDATA%\Programs` with shortcuts and an uninstall entry. Fix: turn off Settings > Launcher > Update automatically and let RecompLauncher's sync deliver new versions.
- **Game updates** come from the game version pinned in `src/game-release.json` (port commit `ef70f022`, decomp `967436b8`). The launcher checks out those exact SHA-1 commits and verifies them after checkout. Beta and PR channels follow moving branches and are opt-in.
- **Build tools and ccache** are pinned by SHA-256 and re-verified after download.

## 7. Defender
`MpCmdRun -Scan -ScanType 3 -File <audit-dl\sms> -DisableRemediation` reported **no threats**. That scan covered the outer exe, the unpacked app, the unpacked asar and the official comparison copies. Nothing for sms appears in `Get-MpThreatDetection`.

## 8. Copyrighted content
- The release contains **no Nintendo code or assets**:
  - The launcher background art is original art (likely AI-generated, not a Nintendo asset).
  - The Mario model in the customizer is read from your own disc at runtime (`mario-model.js` reads `bmd/ma_mdl1.bmd` from the image).
  - The sms-pc-port tree at the pinned commit has no binaries or game-data files.
- The game itself is compiled locally from the decompilation source, which is downloaded at setup and is not in the asset.
- **`"archive": true` (the default) is fine.** The archived file is just the launcher.
- Caveat: the build directory under `%APPDATA%\sms-launcher` will contain a compiled game, which is decompiled Nintendo code. Don't copy that directory into git or LFS.

## Not verified
- The 766 MB MSYS2 build-tools tarball and its 1.78 GB sources archive. Each was CI-built and is hash-pinned, but neither was downloaded or inspected.
- The decomp and port source that gets compiled (about 600 files): it wasn't reviewed for malicious code, only checked for being pinned and public.
- The private `sms-server-api` Worker, meaning what the server keeps.
- The NSIS stub of the outer portable exe. It isn't used when RecompLauncher installs, because tar unpacks only the inner 7z.
- The UHD texture pack and the Eclipse downloads.
- The `seamless-episodes` native-mod DLLs.
- The exact user-data folder name. It should be `%APPDATA%\sms-launcher`, because the packaged `package.json` has no `productName`; if it isn't, it would be `%APPDATA%\SMS Launcher`.

## Mitigations
1. On first open, before setup, turn off **Update automatically** in Settings > Launcher. Optionally also turn off **Share anonymous usage** and **Show on Discord**.
2. Don't install native mods or use Beta or PR channels unless you trust them. Treat multiplayer hosting as exposing the game to the internet.
3. If you want more isolation, firewall-block `SMS Launcher.exe` after setup completes. Note that setup needs github.com, and the game itself needs no network for single-player.
