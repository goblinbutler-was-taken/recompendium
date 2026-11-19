# Group 19 audit: ports added 2026-11-11 (GameCube, Wii, N64, Switch)

Audited in parallel parts, one per batch of projects. Static analysis only: nothing downloaded was run or loaded. Each
part below keeps its own summary table and per-project sections.

#### Group 19a: colosseum, ttyd (GameCube)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads are in `<scratchpad>\audit-colosseum\` and `<scratchpad>\audit-ttyd\`. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts. Every downloaded asset's SHA-256 equals GitHub's digest.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| colosseum | **Low** | GitHub Actions from a verified merge commit (v0.3.0) | no (Electron's Microsoft DLLs are) | GitHub at start (updates, changelog); a heartbeat every 10 minutes to the author's Cloudflare Worker (on by default, switch); setup downloads (toolchain, source, textures: pinned); online battles through that Worker (opt-in); Discord local IPC | yes: electron-updater, **on by default; run unpacked it would install a second copy**, so turn it off | written (follows stable, not `beta`) |
| ttyd | **Low–medium** (hand-built, all AI-written, wide network surface) | LLCOOLT by hand on his own PC (the Release workflow is self-hosted and was cancelled) | no (MSVC runtime and dxil are Microsoft-signed) | GitHub release check at start (on by default); "paper notes" fetched from the author's relay on entering an area (on by default); Discord local IPC; relay for online co-op, boards and party modes when used | yes: button, or automatic (off by default); SHA-256 from the same release | written, with `"archive": false` (the exes are compiled game code) |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in `audit-colosseum\` (both portable exes, both unpacked apps and asars, the official Electron zip, the npm tarballs) or in `audit-ttyd\` (the zip, its extracted files, and the upstream Dawn, nod and SDL3 packages).

**The user's dumps.** `gcn\Pokemon Colosseum (USA).nkit.iso` (GC6E01, revision 0, 660,795,392 bytes) and `gcn\Paper Mario - The Thousand-Year Door (USA).nkit.iso` (G8ME01, revision 0, 605,339,648 bytes). Both are the right release for these ports. Both are NKit images, and neither port verifies a whole-disc hash:
- **Colosseum accepts an NKit .iso as it is.** Its source says so in as many words (`src/disc.js`: "An NKit .iso isn't here: it's a GameCube image whose file table points at every file (only the junk between them is gone), so the game reads it"). The launcher checks the disc ID, the revision byte and that the image is long enough to hold every file in its file table. The game itself only checks for `GC6E01` and reads through the file table.
- **Paper Cut should accept it, but nothing says so.** It opens discs with Aurora's nod library, which reads a `.nkit.iso` as a plain (short) ISO, and Paper Cut then checks the disc ID and a few marker files through the file table. NKit isn't mentioned in its docs, source or issues, and I couldn't run it. If it is refused or misbehaves, convert the image to a plain ISO first: Dolphin (right-click the game > Convert File > ISO) or NKit's `ConvertToISO.exe`.

---

### 1. colosseum: chasem-dev/colosseum-launcher v0.3.0

**Verdict: low. Add it.** It is the SMS Launcher (audited Low on 2026-10-23, `docs/audits/sms.md`) reworked for Pokémon Colosseum by the same author, with the same release pipeline. The portable exe is built by GitHub Actions from a GitHub-verified merge commit, every source file in the package equals the tag, and Electron and all 23 npm packages are byte-identical to their official releases. The same two cautions as SMS apply: its own updater must be turned off, and a usage heartbeat is on by default.

**Releases.** Stable: v0.1.0 (2026-11-05) to **v0.3.0 (2026-11-08 04:57)**, six in four days. There is also a rolling **`beta`** prerelease (build 0.3.0-beta.125, 2026-11-11 02:58 UTC, rebuilt on every push to `main` and hourly for new game commits) and per-pull-request previews (`pr-108`). All are published by `github-actions[bot]`. Windows assets per release: `Colosseum-Launcher-<v>-win-portable.exe` (124 MB), `Colosseum-Launcher-Setup-<v>.exe`, a blockmap and `latest.yml`. The build tools are separate prereleases (`build-tools-windows-x64-2026-11-05.2`).

**The entry follows stable, like `sms`.** The asset pattern `^Colosseum-Launcher-\d+\.\d+\.\d+-win-portable\.exe$` matches only stable names. To follow Beta instead: `"asset": "^Colosseum-Launcher-.+-win-portable\\.exe$"`, `"releaseTag": "^beta$"`, `"prerelease": true`. I audited both; Beta is the same code plus 17 newer modules (team builder, Game Boy Advance link from an emulator save, Generation 4 data, language packs, Pokémon packs) and is built the same way. Beta is "for testing, so it may break" (README), and it changes several times a day.

**What it needs**
- **Pokémon Colosseum, North America, GC6E01 revision 0.** `validateRom` (`src/port.js`) refuses GC6P01 and GC6J01 by name, any other game, and any revision other than 0. It then requires the image to be at least as long as the end of the last file in its file table. No hash.
- **Form:** a plain `.iso`/`.gcm`, or an **NKit `.iso`** (see above). CISO, RVZ, WIA and GCZ are refused with a "convert it in Dolphin" message; ZIP/7z/RAR and Wii images are named and refused.
- **Handover:** in the launcher's window, step 2 "Choose disc image" (a file picker filtered to `.iso`/`.gcm`). There is no disc argument; the path is stored as `rom` in `preferences.json`. The only launch argument is `--play` (start the game without the window once it is set up). The disc is read live every time the game runs.
- **Setup (three steps in the window):**
  1. Download setup files: `colo-build-tools-windows-x64-2026-11-05.2.tar.gz` (499 MB, an MSYS2 toolchain) from this repo's releases, checked against the SHA-256 in `src/tool-assets.json` (`a3a916d1…f98f93`, which equals GitHub's digest; uploaded by `github-actions[bot]`). ccache 4.14.2 from github.com/ccache, SHA-256-pinned.
  2. Choose disc image.
  3. Begin setup: shallow-fetch the port at commit `1988204c` from **`git.softwareauralabs.com/chase/pokemon-colosseum`** (the author's own public GitLab) and the decomp `chasem-dev/pkmn-colosseum` at `c2684d5d`, check `git rev-parse HEAD` equals each pin, apply the shipped `port-launcher.patch`, then run the port's `build.sh`. That script downloads llvm-mingw 20250114 from `mstorsjo/llvm-mingw` and checks its SHA-256 (`f63f9657…cbf33`), then compiles the game. The HD texture pack (1,995,371,172 bytes from `chasem-dev/pokemon-colosseum-extras`, SHA-256-pinned, on by default) is downloaded by the shipped `install-textures.py`.
- **Where things live** (run unpacked, so not in portable mode): `%APPDATA%\colosseum-launcher\` holds `preferences.json` (settings, disc path, install ID), `bindings.txt`, `game\` (the checkout and the built game), `build-tools\`, `compiler-cache\`, `game-cache\`, `custom-textures\` (Dolphin-format packs) and `logs\`. Saves are in `%APPDATA%\colo-port\card-a`, crash reports in `%LOCALAPPDATA%\colo-port\crashes`, dated save backups in `%USERPROFILE%\Colosseum Launcher Backups`.
- **Requirements:** 64-bit Windows, an internet connection for setup, several GB of disk (toolchain, build, 2 GB of textures plus 4 GB free while they install), Vulkan or OpenGL.

**Provenance**
- Owner `chasem-dev` (Chase Myers): account from 2012-07-29, 76 public repos, 54 followers. The launcher repo was created 2026-11-05 and has 105 stars, 5 forks, 98 merged PRs and 9 issues. MIT. 258 commits by chasem-dev and 1 by Count-Sheep. `AGENTS.md` is in the repo (AI-assisted, as SMS was); none of the last 100 commits carries an AI co-author trailer.
- **CI:** "Release launcher on version bump", run 42448186985, job `publish (windows-latest)` on image `windows-2025-vs2026`. Its log shows `HEAD is now at 4d8b26d Merge pull request #66 from chasem-dev/release/0.3.0` (the v0.3.0 tag commit, GitHub-verified), `packaging platform=win32 arch=x64 electron=44.4.5`, `building target=portable file=dist\Colosseum-Launcher-0.3.0-win-portable.exe` and `uploading … provider=github`. The same run compiled the pinned game on Linux, Windows and both Mac kinds before publishing. The log prints no file hash, so there is no CI hash to match.
- **Packaged source equals the tag.** All 56 `src\*` files and `changelog.json` in `app.asar`, and the four files in `resources\scripts\`, have the git blob SHAs of tag v0.3.0 (most of them after undoing Windows' CRLF checkout). Only `package.json` differs: electron-builder rewrites it. Beta: 73 of 75 files equal `main` at `49e0f57`; the two that differ are `package.json` and `src/game-release.json`, whose pin the Beta workflow moves to the newest port commit (`76bb76b`).
- **Electron:** the official `electron-v44.4.5-win32-x64.zip` (its SHA-256 matches Electron's `SHASUMS256.txt`). 69 files are byte-identical. `Colosseum Launcher.exe` differs from `electron.exe` only in `.rsrc` (icon and version info); `.text`, `.rdata`, `.data` and the 11 other sections hash the same, so the fuses are the defaults.
- **`resources\elevate.exe`:** SHA-256 `9b1fbf0c…dc37`, the same electron-builder helper matched in the SMS audit.
- **node_modules** (23 packages: electron-updater 6.8.9, builder-util-runtime 9.7.0, tar 7.5.22, three 0.186.1, js-yaml 4.3.2, semver 7.7.4 and their dependencies): every file equals the npm registry tarball of that version, apart from each `package.json`, which electron-builder trims.
- **What is not on GitHub:** the port's source is on the author's self-hosted GitLab (public; project created 2026-10-30; no LICENSE file at its root), and the room and count server `colosseum-server-api` is a private repo (404). The decomp is his fork of `dougchansan/pkmn-colosseum` (MIT).

**Binaries.** Nothing of the project's is signed (CI: "no code signing certificate configured"). Outer portable exe, `Colosseum Launcher.exe` and `elevate.exe`: NotSigned. `d3dcompiler_47.dll` and `dxil.dll`: Microsoft-signed. `dxcompiler.dll`, `ffmpeg.dll`, `vk_swiftshader.dll`, `vulkan-1.dll`: unsigned, as Electron ships them. Windows `tar.exe` unpacks the portable exe's inner 7z directly, so the launcher's installer can take it as an archive, as it does for `sms`.

**Shipped scripts** (read in full; all equal the tag)
- `build-colosseum.sh`: sets three paths, runs the decomp's `configure.py` once, then `exec`s the port's `build.sh`.
- `install-textures.py`: resumable download of the texture zip from the URL the launcher passes, SHA-256 check, then extracts only entries under `mods/textures/<folder>/` by base name (no path can leave the folder).
- `port-launcher.patch`, `port-launcher-libc.patch`: source patches applied to the port checkout (private toolchain, paths with spaces).

**Launcher code**
- Electron hardening: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `setWindowOpenHandler` denies. No `eval`, `new Function`, `innerHTML` or `insertAdjacentHTML`.
- Processes it starts: git, sh, cmake, ninja, python and the compiler from its toolchain; `tar`; the built game; `taskkill /T /F` to stop it; `reg query HKCU\Software\Valve\Steam`; one fixed `powershell.exe -NoProfile -NonInteractive` WMI query for a GameCube USB adapter; `steam://exit` and `steam://open/games` only for Add to Steam.
- Writes outside its folders: **Add to Steam** (button only) edits `userdata\*\config\shortcuts.vdf` after a backup and downloads five images from `cdn2.steamgriddb.com`. No Run keys, tasks or Startup entries. Unlike SMS, it registers **no** `discord-…://` URL handler.

**Network: everything it can contact**

| Host | What | When |
|---|---|---|
| api.github.com, github.com, raw.githubusercontent.com | launcher update feed, release list (channel picker), `changelog.json`, toolchain, ccache, decomp, texture pack | at start and every 30 minutes (updates, if "Update automatically" is on); setup |
| git.softwareauralabs.com | the port's source (git fetch of one pinned commit) | setup and game updates |
| colosseum-launcher-telemetry.chasemdev.workers.dev | heartbeat and online count; room list and rooms for online battles (HTTPS and WebSocket) | every 10 minutes; Online tab |
| cdn2.steamgriddb.com | Steam artwork | Add to Steam button |
| discord.gg | invite link opened in the browser | on click |

- **Heartbeat** (`telemetry.js`): on by default (`shareUsage !== false`). Every 10 minutes it POSTs `installId` (a random UUID made on first run), launcher version, game version, available version, platform, arch, channel and whether the game is running. No paths, names or disc data. With it off, the launcher still GETs `/v1/online` for the count.
- **Online battles** (opt-in, Online tab): the launcher opens a WebSocket to the Worker (`/v1/rooms/…`) and bridges it to the game over a TCP socket on **127.0.0.1** (a system-picked port). There is no peer-to-peer, STUN or UDP: everything is relayed through the Worker, which sees your trainer name, party and IP. The game's own network code (`host/online.c`) only connects to that loopback port.
- **Discord** ("Show on Discord", on by default): local named pipes `\\?\pipe\discord-ipc-0…9` only, client ID 1568804288413835405.
- **Crash reports** are files on disk; nothing is uploaded.

**Self-updater: the red flag for this launcher, same as SMS.** `setupAppUpdater` (`src/main.js`) skips electron-updater only when `PORTABLE_EXECUTABLE_DIR` is set, which only the portable stub does. This launcher runs the unpacked `Colosseum Launcher.exe` directly, `resources\app-update.yml` is present, and `autoDownload` and `autoInstallOnAppQuit` are on. So with "Update automatically" on (the default) it checks 10 seconds after start and every 30 minutes, downloads `Colosseum-Launcher-Setup-<v>.exe`, checks it against the sha512 in `latest.yml` (same release: integrity, not authorship), and installs it silently on quit into `%LOCALAPPDATA%\Programs`. **Fix: turn off Settings > Launcher > Update automatically** on first open; the entry's notes say so. Stable never takes a prerelease; Beta and PR previews are opt-in channels.

**Game data:** none in the asset. The background art is the launcher's own, the Pokédex models are read from the user's disc at run time, and the game is compiled on the PC. So the entry keeps the default `archive`. Two things to know: the built game under `%APPDATA%\colosseum-launcher\game` is compiled decompiled code (keep it out of git/LFS), and the "HD textures" are all 7,498 of the game's textures upscaled 4×, hosted on the author's GitHub and downloaded at setup.

**Option the main agent may want (not in the entry).** Adding `"env": { "PORTABLE_EXECUTABLE_DIR": "%GameDir%" }` would put the unpacked launcher in its own portable mode: electron-updater is never loaded (only a "newer version is out" notice), and all data, the game build and the saves go to `Colosseum-Launcher-Portable\` inside the game folder (which would then need `"preserve": ["Colosseum-Launcher-Portable"]`). That removes the "turn off Update automatically" step. I read this from `src/portable.js` and `src/main.js` but could not run it, and it would put several GB of toolchain and compiled game code inside `recomps\colosseum`, so I left the entry modelled on `sms`.

**Couldn't verify:** the 499 MB toolchain tarball and its 1.4 GB sources archive (CI-uploaded and hash-pinned, not downloaded); the port and decomp source that get compiled (pinned and public, not reviewed for malicious code); what the private Worker stores; the NSIS stub of the outer exe (unused when installed by tar); the texture pack; that the NKit image really plays (the source says it does); Beta's extra modules beyond a URL and process sweep; the user-data folder name (it should be `%APPDATA%\colosseum-launcher`, the packaged `package.json` name, as `%APPDATA%\sms-launcher` is for SMS).

---

### 2. ttyd: LLCOOLT/paper-cut v0.5.0

**Verdict: low–medium. Add it, with `"archive": false`.** Paper Cut is a native port built from a decompilation of the game on encounter's Aurora (the layer under Dusklight), with an enormous feature list. The zip holds no disc data, its five third-party DLLs that have an upstream build are byte-identical to it, and the binaries' imports and strings match the documented features. What keeps it from Low: the exes are built and uploaded by hand from one person's PC, unsigned, by a small account; the whole project is written with Claude (every one of its 53 commits says so) in three weeks; and it has a wide network surface, part of it on by default. The three game exes are compiled from the decompiled game, which is game code, so the build must stay out of git/LFS and the Releases archive.

**Releases.** v0.1.0 (2026-10-26), v0.2.0, v0.3.0, v0.4.0, v0.4.1, **v0.5.0 (2026-11-10 21:18)**. One Windows asset: `papercut-0.5.0-windows-x64.zip` (53,796,124 bytes, SHA-256 `1f0e3537…f65f12`, equal to GitHub's digest and to the release's `SHA256SUMS.txt`). The rest are Android, iOS, macOS and Linux packages and a trailer video.

**Is there a better TTYD port?** No. GitHub searches for Thousand-Year Door / TTYD ports, recomps and native builds find only Paper Cut and its two forks (`Menghini/paper-cut`, `FermataRest/paper-cut`, no releases), plus `hyperdriveguy/pmttyd-ds` (a 2DS port, 0 stars, self-described "slop coded"). `docs/other-recomps.md` and `docs/noteworthy.md` list none.

**What it needs**
- **Paper Mario: The Thousand-Year Door, GameCube:** US `G8ME01`, Japan `G8MJ01` or Europe `G8MP01`. Each has its own build in the zip (`ttyd-us.exe`, `ttyd-jp.exe`, `ttyd-eu.exe`); the disc revision isn't checked. The disc is identified by its ID plus a few marker files looked up in its file table (`portCheckGameDisc`, `port/src/aurora/disc_aurora.c`). **No hash, no size check.**
- **Form:** `.iso .gcm .ciso .gcz .rvz .wia .wbfs .nfs .tgc` (the file dialog's filter; `nod.dll` reads them). **NKit `.iso`:** see the top of this section. nod v2.0.0-alpha.12's ISO reader is a plain sector reader, so it should work; unverified.
- **Handover:** the first argument, or `TTYD_DISC`, is the disc: `Paper Cut.exe "<disc>"` starts `ttyd-us.exe` with the same arguments (`port/windows/papercut_start.c`, 40 lines: `CreateProcessW` and nothing else), which plays it at once if it is a US disc. The entry does this (`provide.args: ["%ROM%"]`), as the other Aurora ports here do. With no argument, Paper Cut's own launcher opens: a disc library (Add a disc image…), settings, mods, a first-start preset picker; F2 in the game returns to it. A disc given by argument is not added to that library.
- **Optional:** your own Paper Mario (N64) ROM, linked in its launcher for the Paper Mario 64 partners and bosses (checked by SHA-1 against the US, Japan, Europe and iQue ROMs); a Japanese disc for one restoration.
- **Where things live:** `%APPDATA%\ttyd\` (`SDL_GetPrefPath(NULL,"ttyd")`): `settings.txt`, `USA\Card A\*.gci` (Dolphin-compatible saves), `mods\`, `replays\`, `disc.txt`, `crash_report.txt` / `last_crash.txt`. An empty `portable.txt` beside `Paper Cut.exe` moves it to `User\` and `Cache\` in the game folder; `TTYD_USER_DIR` and `TTYD_CACHE_DIR` override both. The entry preserves `portable.txt`, `User`, `Cache` and `update`.
- **Requirements:** Windows x64 and a GPU that Dawn supports (D3D12 or Vulkan). The MSVC runtime is in the zip.

**Provenance**
- Owner `LLCOOLT`: account from 2022-09-28, 7 public repos (five are forks), 8 followers. `paper-cut` was created 2026-10-19: 132 stars, 2 forks, 47 issues from many users, MIT. **53 commits, all by LLCOOLT, all unverified, all with a `Co-Authored-By: Claude Opus 5.5` trailer.** v0.5.0 is nine large squashed commits. The game code comes from his own `LLCOOLT/ttyd` ("A matching decompilation … (AI-Assisted)", created 2026-10-10, started from NWPlayer123's work).
- **Not CI-built in any checkable way.** `docs/RELEASING.md`: CI and releases run on two **self-hosted runners** (his Windows PC and his Mac, "both with the disc images the tests need"); the GitHub-hosted workflow is disabled. Release run 42903752902 for v0.5.0 is **cancelled**, like the runs for v0.2.0 to v0.4.1, and every asset's uploader is `LLCOOLT`. So `tools/port/release.py` was run by hand on his PC and the files uploaded with his token. There is no artifact to compare with and nothing is signed.
- `release.py` (in the repo) builds with `-DTTYD_NO_DISC_ASSETS=ON`, searches every packaged binary for bytes of the disc assets it knows, and writes `SHA256SUMS.txt`. I could not check the disc-bytes claim myself (it needs the disc).

**What's in the zip** (49 files, 151 MB)
- **`Paper Cut.exe`** (105 KB, unsigned): imports only `CreateProcessW`, `MessageBoxW` and the CRT; its strings name `ttyd-us.exe` and one error message. It matches `papercut_start.c`.
- **`ttyd-us.exe`, `ttyd-jp.exe`, `ttyd-eu.exe`** (36–39 MB each, unsigned, no packer; plain `.text/.rdata/.data` sections). Imports of note:
  - `winhttp.dll` (HTTP and WebSocket: the update check and the relay), `ws2_32.dll` (sockets: play by address, save transfer, Archipelago), `bcrypt.dll` `BCryptGenRandom`;
  - `advapi32` `RegGetValueW`, `RegSetKeyValueW` (the `papercut://` handler, see below);
  - `shell32` `ShellExecuteW`, `SDL_CreateProcess` (opening folders and links, starting the other region's exe, restarting after an update);
  - `ole32` `CoCreateInstance` and WMI/SAPI strings (`select Name from Win32_Processor`, `SOFTWARE\Microsoft\Speech\Voices`: the weak-PC check and "Read text aloud");
  - `LoadLibraryA/W` (code mods), `dbghelp` (crash reports), clipboard functions (copying a crash report or room code);
  - `nod.dll`, `SDL3.dll`, `webgpu_dawn.dll`, `libpng16.dll`, `zlib1.dll`.
  - Mbed TLS is linked in (relay sealing).
- **Third-party DLLs vs upstream:**
  - `SDL3.dll` (3.4.10): **identical** to `encounter/sdl3-build` v3.4.10 `SDL3-windows-amd64.tar.gz`.
  - `webgpu_dawn.dll`, `dxcompiler.dll`, `dxil.dll`: **identical** to `encounter/dawn` v20260807.225922 `dawn-windows-amd64.tar.gz`.
  - `nod.dll`: **identical** to `encounter/nod` v2.0.0-alpha.12 `libnod-windows-x86_64.tar.gz`.
  - These are exactly the versions Aurora pins at the submodule commit (`51797212`, `cmake/AuroraDependencyVersions.cmake`).
  - `msvcp140*.dll`, `vcruntime140*.dll`, `concrt140.dll`, `vccorlib140.dll` (14.42.34433): Microsoft-signed.
  - `libpng16.dll` (1.6.58) and `zlib1.dll` (zlib-ng 1.3.1): unsigned, built locally, no upstream binary to compare; they import only the CRT and each other.
- **`examples\mods\hello-native\lib\windows-x64\<ID>\hello-native.dll`** (10 KB each, unsigned): sample code mods that import `pouchGetPtr` from `ttyd-us.exe`. They are not loaded unless you install the example.
- **Text:** `docs\MODDING.md`, `docs\LUA_MODDING.md`, `LICENSE.txt` and all 19 example-mod files equal the v0.5.0 tag. `README.md` is the repo's with links rewritten.

**Network: everything it can contact** (defaults read from `portSettingsDeclare` in the source)
1. **Update check, on by default** (General > Check for updates at start): one GET of `https://api.github.com/repos/LLCOOLT/paper-cut/releases/latest` at each start.
2. **Self-update.** "Download and install" fetches `papercut-<v>-windows-x64.zip` from this repo's releases, requires its SHA-256 to match the release's notes or `SHA256SUMS*.txt` (same release: integrity, not authorship; the doc says so itself), unpacks it into `<install>\update\new\` and swaps the files in at the next start, moving the running exe and DLLs aside to `update\old\`. **Install updates automatically** does this without the button and is **off by default**. Either would change the install behind this launcher's back: update through the launcher instead.
3. **Paper notes, on by default** (Multiplayer > Paper notes): on entering an area the game asks the relay for that area's notes (set phrases other players left; no free text) and caches them for 30 minutes. So the relay sees your IP and which area you are in while you play offline. Leaving or rating a note sends two numbers and a place.
4. **The relay**, `wss://papercut-relay.llcoolt.workers.dev` (a Cloudflare Worker; its source is in the repo, `port/relay/src/index.js`): online co-op rooms by code, the room list, leaderboards (uploading and downloading replays), bingo rooms, the daily seed's and the weekly raid's boards. Room traffic is sealed end to end (EC J-PAKE from the code's secret half, then ChaCha20-Poly1305), so the relay sees who met, when and how much, and public IPs, not the game.
5. **Play by address** (opt-in): the host listens on **TCP 47700** and guests connect straight to it; not encrypted. The docs also describe a direct UDP path between the players of a room once its lobby is over.
6. **Discord status, on by default:** local named pipes `\\.\pipe\discord-ipc-0…9` only (application 1567620424886657085).
7. **Opt-in extras:** Twitch chat read anonymously for "crowd control" (`wss://irc-ws.chat.twitch.tv:443`, off by default, a channel you name); an Archipelago multiworld server you enter; save transfer between devices by QR code, which serves the save over HTTP on the local network when you start a transfer; crash notices open a prefilled GitHub issue in the browser on click.
- **Registry:** on every start it writes `HKCU\Software\Classes\papercut` (`URL:Paper Cut invite`, `shell\open\command` = its own exe with `"%1"`), so `papercut://join/<code>` links open it (`port/settings/features/invite.cpp`). User keys only; it stays after the game is removed. It also reads `HKCU\Software\Valve\Steam` for Add to Steam (button), which edits Steam's shortcuts.
- **Mods are code:** "code" mods are native DLLs loaded into the game, and Lua mods run scripts. Nothing is downloaded by the game for either; they are what you drop in `%APPDATA%\ttyd\mods`.
- No telemetry or crash upload was found.

**Game data and game code.** No disc files are in the zip (no disc-sized assets; `release.py` checks for disc bytes). But `ttyd-us/jp/eu.exe` are the game's own code, compiled from the decompilation and extended. The brief's rule applies: **`"archive": false`**, as for the other builds here that carry recompiled game code.

**Couldn't verify:** that the exes were built from the v0.5.0 tag (hand-built, not reproducible here); `libpng16.dll` and `zlib1.dll` against source; `release.py`'s no-disc-bytes check; what the relay Worker as deployed stores (its source is public, the deployment isn't checkable); gameplay; that an NKit image loads; the many optional online modes beyond their documented endpoints.

---

### Overall

- **colosseum:** low. Add it, following stable (v0.3.0), set up like `sms`. CI-built from a verified commit, packaged code equal to the tag, Electron and npm files equal to their official releases, every setup download hash-pinned. Turn off its own "Update automatically" (it would install a second copy), and note the 10-minute usage heartbeat. The user's `Pokemon Colosseum (USA).nkit.iso` (GC6E01, revision 0) is the right disc, and the launcher's source says NKit .iso images are accepted as they are.
- **ttyd:** low–medium. Add it with `"archive": false`. No better TTYD port exists. Hand-built and unsigned, entirely AI-written, with an update check and "paper notes" contacting the internet by default, a `papercut://` handler written to HKCU at each start, and its own in-place updater (don't use it). The upstream DLLs are byte-identical and nothing hostile was found. The user's `Paper Mario - The Thousand-Year Door (USA).nkit.iso` (G8ME01) is the right disc; NKit should load because nothing hashes the disc, but that is unconfirmed, and a plain ISO from Dolphin's Convert File is the fallback.

---

## Part: Group 19b audit: mprime3 (Wii), marioparty, marioparty2, marioparty3 (N64)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`, one folder per game. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts (PE imports, string scan, a tree comparer).

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| mprime3 | **Medium** (provenance: no source at all, plus network code) | the author's PC, uploaded by hand | no (dxil Microsoft-signed, ReShade self-signed) | api.github.com at every start (notice only, can be turned off); RetroAchievements after you sign in; Wii socket/SSL emulation and Discord pipe, both off by default | none | written, **held** (`archive: false`) |
| marioparty | **Low–medium** (provenance) | the maintainer's PC (CI has no ROM), uploaded by hand | no (dxil Microsoft-signed) | **none** | none | written |
| marioparty2 | **Low–medium** (provenance) | same | same | **none** | none | written |
| marioparty3 | **Low–medium** (provenance) | same | same | **none** | none | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the four folders (each zip and its extracted files).

**The user's dumps.** All four are in `a ROM folder` and all four fit:
- `wii\Metroid Prime 3 - Corruption (USA).iso`: RM3E01 revision 0, the only disc Corruption_3 PC accepts.
- `n64\Mario Party.z64` (SHA-1 `1159bd56…34f3`), `n64\Mario Party 2.z64` (`166eda1c…d6e3`) and `n64\Mario Party 3.n64` (`6beb80ff…8259` once in .z64 order): each is exactly the SHA-1 its recomp names in `src/main/main.cpp` and the README.

**Finding the Prime 3 port.** Odrannnn (author of `mprime` and `mprime2`) has no Prime 3 port: the account's seven repos are MetroidPrimePort, MetroidPrime2Port and five forks. `gh search repos` for "metroid prime 3", "MetroidPrime3", "prime 3 corruption", "RM3E01" and the recomp/port variants turns up one PC port, `bonllavier/Corruption_3-PC`. Everything else is trackers, a randomizer patcher, a QoL mod and a Dolphin build.

---

### 1. mprime3: bonllavier/Corruption_3-PC v0.1.6

**Verdict: medium (provenance). Don't add; the user decides.** Nothing I found is malicious, and a good deal checks out. But this is a 157 MB unsigned exe, built on one person's PC, from source that is not published anywhere, and it contains network code (an update check that is on by default, a RetroAchievements sign-in, Wii socket emulation). `nsmbwii`, the other WiiCompiled port in the library, got Low–medium because its strings could be traced to public source. Here there is no source to trace to, which is the same reason Project Gotham Racing 4 was held at Medium.

**Releases.** v0.1.1 (2026-10-25), v0.1.2, v0.1.3, v0.1.5, **v0.1.6 (2026-11-01 23:32 UTC)**. None is a prerelease. Assets: `Corruption_3-PC-v0.1.6-win64.zip` (88,583,374 bytes, SHA-256 `6b1a5135…a0165`, which equals GitHub's digest, the `.sha256` asset and the release notes) and the `.sha256` file. 593 downloads.

**What it needs**
- **Metroid Prime 3: Corruption, Wii USA, game ID `RM3E01`, disc 1, revision 0**, as `.iso`, `.rvz`, `.wbfs`, `.gcz`, `.wia` or `.ciso`. PAL, Japanese and the Trilogy disc are refused ("have different code"). The check is the ID, disc number and revision (`[prime-iso-open] id=RM3E01 disc=0 revision=0`); hashing the image is an opt-in debug switch (`WII_COMPILED_PRIME_VALIDATE_ISO_HASHES`). RetroAchievements hashes the disc itself when you sign in.
- **Handover:** the disc is read live, read-only, and never extracted. There is **no command-line or environment option** for it: the exe's own text says "The game runtime only accepts --skip-intro; use Config.toml". Three ways in:
  1. the first-start dialog (`GetOpenFileNameW`), which saves the path as `[paths] iso_path` in `UserData\Config.toml`;
  2. an image placed in a `game` folder beside the exe;
  3. writing `iso_path` by hand.
  The entry has no `provide`: the user picks the ISO once and the path is kept in the preserved `UserData`. `"copyTo": "game\\Metroid Prime 3 - Corruption (USA).iso"` would work too, at the cost of a second 4.38 GB copy.
- **First start:** it compiles a shipped seed of shader recipes (`initial_pipeline_cache.db`, 36 MB SQLite) in the background: about 17 minutes and up to 9 GB of RAM on the author's i7-4790.
- **Where things live:** the zip ships `portable.txt`, so everything is in `UserData\` beside the exe: `Config.toml` (copied from `Config.default.toml`), `NAND\` (saves, Wii layout), `Logs\` (one folder per run, deleted after four days), `Reports\` (F12 zips: screenshot, log, settings, system summary and your save; written locally and opened in Explorer, never uploaded), `Cache\`, `texture_replacements\` (Dolphin naming), `retroachievements.dat`. Updating is "unzip over the folder"; the entry preserves `UserData` and `game`.
- **Requirements:** Windows 10/11 x64, an AVX2 CPU (x86-64-v3), Direct3D 12 or Vulkan, 8 GB RAM (16 recommended). Keyboard and mouse or a gamepad; a real Wii Remote can't aim yet.
- **State:** a test build. By the README the author has played the Olympus, Norion and Bryyo up to Rundas; the rest is untested.

**Provenance**
- `bonllavier` (Javier Bonilla Mite) is a 2017 account with 49 repos and 10 followers: years of Holberton School coursework, Magento and three.js projects. This is the account's only game project. The repo was created 2026-10-25 under GPL-3.0; 22 stars, 2 forks, 2 open issues, Discussions on, 20 commits, one contributor.
- **The repo holds no source.** Its tree is the README, changelog, licence, third-party notices, `docs\` and one workflow. `docs/development.md` says why: the exe links C translated from the author's disc (the DOL and 74 RELs), "derivative of Nintendo's copyrighted binary", so nothing is uploaded. The host runtime is described as "a modified build of WiiCompiled" (GPL-3.0, `patchzyy/Wiicompiled`, 1,367 stars), but the modifications (the Prime hooks, the update check, the RetroAchievements client, the materials work) are not published either.
- **CI builds nothing.** `.github/workflows/release.yml` checks that the docs exist and that no game or player file is tracked, and drafts a release for a hand-pushed tag. Its one run is from v0.1.1. Every zip is uploaded by `bonllavier`.
- The exe's build stamp is `Nov  1 2026 09:45:29`, its PE link time 2026-11-01 14:46 UTC, and its embedded paths are `G:/gamecube_roms/metroid3_wii/recomp/…/third_party/WiiCompiled/…`: one local build tree, consistent with the docs.
- **VirusTotal**, by the release notes: 0 of 67 engines on the zip and 1 of 70 on the exe (Trapmine `malicious.moderate.ml.score`, a machine-learning score). The exe hash in that link, `3c34d612…f50125`, is the SHA-256 of the exe in the zip. I did not re-query VirusTotal.

**What's in the zip** (99 files, 259 MB; no top-level folder)
- **`Corruption_3 PC.exe`** (164,740,096 bytes, unsigned, version 0.1.6, llvm-mingw build, no packer). It carries the translated game code; its strings include the game's CodeWarrior symbol names (`…__13CWiiConnect24Fv`).
- **`webgpu_dawn.dll`, `dxcompiler.dll`, `dxil.dll` (Microsoft-signed), `libc++.dll`, `libunwind.dll`**: byte-identical to the copies in the installed `nsmbwii`, which group 7 matched to WiiCompiled's pinned builds.
- **`SDL3.dll`** 3.4.4, `libpng16.dll`, `libz.dll` 1.3.2: unsigned, not matched to an upstream file (group 7 found WiiCompiled patches one SDL file for Wii Remotes).
- **`reshade\ReShade64.dll`** 6.8.0.2158, signed with ReShade's self-signed certificate: byte-identical to the copy in the installed `ssbhd`. It is loaded only when `[reshade] enabled = true` (off by default). The shaders are the usual SweetFX set.
- **`dsp_coef.bin` and `wii_bootstrap\shared2\wc24\*`**: byte-identical to Dolphin's free replacements (`Sys\GC\dsp_coef.bin`, `Sys\Wii\shared2\wc24`), compared with the Dolphin build audited earlier. No Nintendo data.
- **`texture_replacements\strap_screen\*.png`**: two start-up screens drawn for the port ("Built for a better PC experience"), replacing the Wii strap screen. Not game art.
- `initial_pipeline_cache.db` (shader recipes), `Config.default.toml`, `Check for updates.ps1`, docs.

**Imports of note**
- **WinHTTP** (update check, RetroAchievements) and **Secur32 Schannel** plus a full **WS2_32** set including `bind`/`listen`/`accept`: WiiCompiled's Wii network devices (`/dev/net/ip/top`, `/dev/net/ssl`, `/dev/net/kd/*`), as in nsmbwii. The exe says "networking is disabled in Config.toml; online play is unavailable" when `[network] enabled = false`, which is the shipped default.
- **CRYPT32 `CryptProtectData`/`CryptUnprotectData`**: the RetroAchievements token.
- **`CreateProcessW`, `ShellExecute`, `SDL_OpenURL`**: restarting itself when the game calls `OSRestart` (`[prime-restart] relaunched pid=`), opening the Reports folder (`explorer.exe`) and web pages. The `cmd.exe /e:ON /v:OFF /d /c` string is Rust's standard library (the `nod` disc reader), not a command it runs.
- `CreateToolhelp32Snapshot`, `Module32First/Next`, `OpenProcess`, dbghelp: the crash handler and waiting for a restarted parent, as far as strings show.
- Registry: read-only (`RegOpenKeyExW`, `RegQueryValueExW`). No service, task or startup strings.

**Network: everything the strings show**
1. **Update check, every start, on by default.** One WinHTTP GET to `api.github.com/repos/bonllavier/Corruption_3-PC/releases?per_page=30` with the user agent `Corruption3PC/<version>`. It compares `tag_name` and shows "A newer build is available" with an "Open download page" button. It downloads nothing. Off with F1 > Info, or `[prime] check_updates = false`. An environment variable `WII_COMPILED_PRIME_CHECK_UPDATES` exists, but without source I could not confirm how it is read, so the entry does not set it. `Check for updates.ps1` does the same from PowerShell and asks before opening the page.
2. **RetroAchievements (F2), off until you sign in.** It is the open rcheevos client (`rc_client_*`) talking to `retroachievements.org/dorequest.php` and `media.retroachievements.org`. The password is typed into the port's own window, "sent once to retroachievements.org over HTTPS and is never saved"; the session token goes to `UserData\retroachievements.dat`, DPAPI-encrypted. This is the part I would not use without source: a sign-in box inside a binary nobody else can rebuild.
3. **Wii network emulation**, gated by `[network] enabled` (default false). The fallback addresses `10.0.1.30` and `8.8.8.8` are WiiCompiled's, as in group 7. `nwc24dl.bin` is Dolphin's default WiiConnect24 task list for servers that closed in 2014.
4. **Discord Rich Presence**, `[discord] enabled = false` by default; the local `\\.\pipe\discord-ipc-` pipe only.
- No other hosts: the URL scan found only GitHub, RetroAchievements and an ImGui FAQ link. No telemetry or crash upload; F12 reports are zips you post yourself.

**Game data:** none in the zip. The exe is the game's code translated to x86-64, so the entry is `"archive": false`, like `nsmbwii`.

**Couldn't verify:** anything about the exe against source, because none is published (also a GPL question: the port distributes a modified GPL-3.0 runtime without its source); the SDL3, libpng and zlib DLLs against upstream; the VirusTotal figures; what `WII_COMPILED_PRIME_CHECK_UPDATES` accepts.

**If the user says yes:** the entry is ready. Suggested use: leave RetroAchievements signed out, turn the update check off in F1 > Info, and leave `[network]` and `[discord]` off.

---

### 2. marioparty: n64hub/mario-party-recomp v0.2.11

**Verdict: low–medium (provenance). Add it.** The whole project is public and the exe has no network, process-launch or registry imports. What keeps it from Low: the release can only be built where the ROM is, so it is built on the maintainer's PC and uploaded by hand, unsigned, by a three-week-old organisation, and the code is AI-written, including large patches to RT64 and the runtime.

**Releases.** 15 since 2026-10-29 (v0.1.0–v0.1.2 are prereleases, v0.2.0 onward stable); **v0.2.11 (2026-11-11 03:47 UTC)**. Assets: `MarioPartyRecompiled-v0.2.11-windows-x64.zip` (24,352,413 bytes, SHA-256 `6f2bffd3…384ca`, equal to GitHub's digest) and a Linux `.tar.gz`. A new build has come out every day or two.

**What it needs**
- **Mario Party (USA)**, 32 MiB, SHA-1 `1159bd56730094bfc71be30113e1cfc8bacf34f3` as a big-endian `.z64`. `src/main/main.cpp` registers the game by the XXH3 of that file (`0x19f905a0cbc9fe8f`) and names the SHA-1 beside it. The runtime byte-swaps `.n64`/`.v64` before hashing. Other regions are refused. **The user's `Mario Party.z64` matches.**
- **Handover:** Load ROM in the launcher window stores the ROM as `<game_id>.z64` in the app folder (`librecomp/src/recomp.cpp`: `config_path / (game_id + ".z64")`), that is `%LOCALAPPDATA%\MarioPartyRecompiled\marioparty.n64.us.1.0.z64`. The entry copies the dump there (`copyTo`), as the Banjo and Dinosaur Planet entries do. A stored file with the wrong hash is deleted at startup. There is no ROM argument. `--boot` starts the game without the launcher menu once a ROM is stored; `--window WxH` sets the window size.
- **Where things live:** `%LOCALAPPDATA%\MarioPartyRecompiled\`: `general.json`, `graphics.json`, `controls.json`, `sound.json`, `mods.json`, `saves\` (4 Kbit EEPROM), `mods\`, `mod_config\`. A `portable.txt` in the working directory moves it all beside the exe (RecompFrontend `file.cpp`). No log file.
- **Requirements:** a D3D12 or Vulkan GPU (RT64) and the VC++ 2015–2022 x64 runtime.

**Provenance**
- **`n64hub`** is an organisation created 2026-10-23 with 38 public repos and no public members. Every commit I saw is by **`amazingalek`** (AmazingAlek / Aleksander Waage), a 2013 account with 23 followers and a history of Outer Wilds, Stardew Valley and Terraria mods. `Fridolin86` has 3 commits.
- **Original work, not a re-upload.** The repo is not a fork; its first commit is 2026-10-26 and it has 190 commits. No other Mario Party N64 recomp exists on GitHub (the only other hit, `jajdp/marioparty-xbox`, is a how-to for this one). The symbols come from the `mariopartyrd/marioparty` decompilation (a submodule, pinned at `26dca4f`). The org's other repos are nine more "AI-written" recomps (Super Mario 64, F-Zero X, Perfect Dark, Rush 2049, Paper Mario and others), 23 forks that build other teams' recomps for the browser, each labelled "AI-written fork … Not upstream's", and the shared pieces (`N64Recomp-browser`, `mario-party-engine`).
- The README says so plainly: "Almost all of the code, documentation and tests in this repo were written by AI agents (Claude), directed and play-tested by a person." GPL-3.0. 41 stars, 2 forks, 2 issues.
- **Submodules are upstream commits plus patches.** `lib/rt64` (`5473732`), `lib/N64ModernRuntime` (`cdf5abb`) and `lib/RecompFrontend` (`b2c5c18`) are real commits in `rt64/rt64` and `N64Recomp/*`. At configure time `N64Recomp-browser`'s `patches/apply.cmake` applies its own patches to them: 655 KB for RT64, 380 KB for plume, 91 KB for the runtime, 77 KB for the frontend. That is the browser support, and it is compiled into the desktop exe too. I scanned the lines all six patches add for sockets, WinHTTP/WinINet, curl, URLs, `CreateProcess`, `ShellExecute`, `system`/`popen` and registry writes: none.
- **CI cannot build the release.** `.github/workflows/ci.yml` ("nothing is deployed or released") builds every library and every object file except the ROM-generated code, on Windows and Linux, and stops before linking. Run 42953936671 on `c8525fb2`, the commit tagged v0.2.11, succeeded.
- **The release is `tools/release.sh` on the maintainer's PC:** recompile from `roms/marioparty.us.z64`, build with clang-cl, zip, boot the zip for 30 seconds, then `gh release create --target <commit>`. The script refuses a dirty tree, a commit not on `origin/main`, or an archive built from another commit. The timeline fits: merge commit 03:37:01, exe link time 03:44:22, asset uploaded 03:47:01 UTC, by `amazingalek`.

**What's in the zip** (36 files, 55 MB, one top-level folder)
- **`MarioPartyRecompiled.exe`** (21.7 MB, unsigned, MSVC runtime). Imports: SDL2, KERNEL32 file and thread functions, USER32, SHELL32 (`ShellExecuteW`, `SHGetKnownFolderPath`), ole32 (file dialog), d3d12/dxgi/dxcompiler/D3DCompiler. **No WS2_32, WinHTTP, WinINet or urlmon; no `CreateProcess`; no registry functions.** Compared with the installed Banjo and Dinosaur Planet exes, the only imports it adds are a few file, lock, CRT-startup and SDL joystick calls. URL strings: only font licence links (`scripts.sil.org/OFL`, `quoteunquoteapps.com`). It contains the flags `--boot`, `--window`, the version `0.2.11` and the source's own error text.
- **`SDL2.dll`** 2.30.3, **`dxcompiler.dll`**, **`dxil.dll`** (Microsoft-signed): byte-identical to the copies in the installed Banjo, Zelda 64, DK64, Goemon and other N64Recomp games.
- **`assets\`** (fonts, icons, `recomp.rcss`), `recompcontrollerdb.txt`, `LICENSE`: all 32 files equal the v0.2.11 tag (28 of them after CRLF conversion).

**Network:** none. **Updater:** none. **Mods:** `.nrm` mods and `.rtz` texture packs, installed by the user; N64Recomp mods can carry native code and are not sandboxed.

**Game data:** none in the zip (CI's `check_repo.py` also refuses ROM data in git). The exe holds the recompiled game code, as every N64Recomp release does; the entry keeps the default `archive`, like `banjo`, `zelda64` and `dinoplanet`.

**Couldn't verify:** that the exe is built from exactly the tagged source (it can't be rebuilt without the ROM, and there is no CI artifact); gameplay.

---

### 3. marioparty2: n64hub/mario-party-2-recomp v0.2.13

**Verdict: low–medium (provenance). Add it.** Same author, same engine (`n64hub/mario-party-engine`), same release script and the same findings as Mario Party.

- **Releases:** 15 since 2026-10-29 (v0.1.0 is a prerelease); **v0.2.13 (2026-11-11 03:51 UTC)**. `MarioParty2Recompiled-v0.2.13-windows-x64.zip`, 25,094,320 bytes, SHA-256 `d5afdaee…ee919` (equals GitHub's digest). 31 stars, 3 issues, 209 commits since 2026-10-26.
- **ROM:** Mario Party 2 (USA), 32 MiB, SHA-1 `166eda1c05670d337e2c3f15a5db528ae1e5d6e3` (XXH3 `0xd2dbfb3b4d7a5e81` in `main.cpp`). **The user's `Mario Party 2.z64` matches.** Stored as `%LOCALAPPDATA%\MarioParty2Recompiled\marioparty2.n64.us.1.0.z64`; the entry copies it there. 4 Kbit EEPROM saves in `saves\`.
- **Provenance:** tag v0.2.13 is commit `20e50b8f`; CI run 42953943863 on it succeeded (same no-ROM, no-link workflow). Merge 03:37:04, exe link time 03:48:28, asset uploaded 03:51:02 UTC by `amazingalek`.
- **Zip:** `MarioParty2Recompiled.exe` (24.1 MB, unsigned) has **exactly the same import list** as the Mario Party exe: no network, process-launch or registry imports, and the same three font-licence URLs. `SDL2.dll`, `dxcompiler.dll`, `dxil.dll`, the fonts and `recompcontrollerdb.txt` are the same files as in the Mario Party zip. All 32 asset files equal the v0.2.13 tag.
- **Network / updater:** none.

---

### 4. marioparty3: n64hub/mario-party-3-recomp v0.2.19

**Verdict: low–medium (provenance). Add it.** The same again. Its README says the repo "started from Mario Party: Recompiled".

- **Releases:** 20 since 2026-10-30, all stable; **v0.2.19 (2026-11-11 03:57 UTC)**. `MarioParty3Recompiled-v0.2.19-windows-x64.zip`, 26,258,976 bytes, SHA-256 `ef36f94e…1f826` (equals GitHub's digest). 30 stars, 9 issues (three "Failed to allocate memory" reports, all closed), 208 commits since 2026-10-26.
- **ROM:** Mario Party 3 (USA), 32 MiB, SHA-1 `6beb80ff822b96bcf85dcdb512e8b2b7969d8259` (XXH3 `0x39f865d6ec68e629`). **The user's `Mario Party 3.n64` matches** (the SHA-1 is of its .z64 order; the launcher's `copyTo` converts it, and the game would too). Stored as `%LOCALAPPDATA%\MarioParty3Recompiled\marioparty3.n64.us.1.0.z64`. 16 Kbit EEPROM saves in `saves\`.
- **Provenance:** tag v0.2.19 is commit `564bd3d7`; CI run 42953950868 on it succeeded. Merge 03:37:08, exe link time 03:54:55, asset uploaded 03:57:03 UTC by `amazingalek`.
- **Zip:** `MarioParty3Recompiled.exe` (27.9 MB, unsigned), the same import list as the other two, the same DLLs and assets; all 32 asset files equal the v0.2.19 tag.
- **Network / updater:** none.

---

### Overall

- **mprime3: medium, held.** The only Prime 3 PC port there is, and Odrannnn has none. It is a docs-only repo: the exe is hand-built from unpublished source, with an update check on by default and a RetroAchievements sign-in. Its third-party files are genuine and Defender is clean, but nothing about the exe itself can be checked. The user's RM3E01 revision 0 ISO is exactly what it wants. The entry is written (`archive: false`, no `provide`: the port only takes the disc through its own picker, a `game` folder or `Config.toml`).
- **marioparty, marioparty2, marioparty3: low–medium, add.** Original AI-written recomps by one maintainer, fully public, with no network code. The releases are hand-built because CI has no ROM. All three of the user's ROMs match the required SHA-1s, and the launcher can hand each over with `copyTo`.
- **For the main agent:** (1) mprime3 needs the user's yes. (2) If it is added, choose between the one-time picker (as written) and a 4.38 GB `copyTo` into `game\`. (3) The Mario Party exes hold recompiled game code like every N64Recomp entry; I kept the default `archive` to match `banjo`/`zelda64`. (4) n64hub publishes a build of each game every day or two, so auto-update will be busy.

---

#### Group 19c: starfox-s2 (SpaceAnimalsRecomp), pla (LZ&A Recomp, chosen over Arceuszada)

Audited 2026-11-10. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-starfox-s2\` and `<scratchpad>\audit-pla\` (release assets in `rel\`, source clones in `src\`, official upstream archives in `upstream\`). They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts (`<scratchpad>\tools-19c\`).

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| starfox-s2 | **Low-medium** (hand-built, one author, a day old) | SerenityG4K by hand (no CI) | no (Python PSF-signed) | launcher: GitHub latest-release check at each start (switch in SETTINGS); **game: none** | yes: on click, checks GitHub's SHA-256 digest, then runs the new release's tool list script | written |
| pla (LZ&A Recomp) | **Low-medium** (hand-uploaded to GitLab, no checksums, release candidate) | MrWifi by hand, cross-built on Linux (no CI) | no (Python PSF-signed) | no update check; LAN local-wireless emulation (UDP 39100) only when a local trade is opened in game; opt-in PKHeX Link (TCP 6000) and Steam relay | none | written |
| Arceuszada | **Medium-high: don't add** | CarlosExabyte by hand | no | exe keeps ZA Recomp's updater (curl + tar, no hash); its links point at a GitHub account that does not exist | yes (unhashed) | not written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the five folders: Star Fox's two zips and their extracted files, LZ&A Recomp's two zips and their extracted files, and Arceuszada's zip with its extracted files.

**The user's dumps.** Names only were read.
- `a ROM folder` holds one file, the Ocarina of Time `.nup`. There is **no Switch 2 Star Fox dump**. The four Star Fox files in the ROM folders are other games: `snes\Star Fox.smc` (1993), `snes\Star Fox 2.smc`, `n64\Star Fox 64.n64` (already used by the Starship tile) and `gcn\Star Fox Adventures.iso`. **None of them is what SpaceAnimalsRecomp needs.**
- `a ROM folder` holds 10 entries (Animal Crossing, Metroid Dread + update, Breath of the Wild, Triangle Strategy, Xenoblade 3 + update, Xenoblade DE, `prod.keys`, a Google doc). **Nothing named Arceus.** The `prod.keys` there is what the pla setup would use.

---

### 1. starfox-s2: SerenityG4K/SpaceAnimalsRecomp v1.0.2

**Verdict: low-medium. Add it.** Everything that can be checked checks out: every shipped script and source file equals the tag, the whole bundled toolchain is byte-identical to its official downloads, and neither the launcher exe nor the game has network code of its own. What keeps it from Low: the repo is one day old with a single author, there is no CI, and the one compiled file in the package (`lanceur.exe`) is hand-built and unsigned.

**Which Star Fox.** It ports **Star Fox for Nintendo Switch 2** (released 2026-06-25, Nintendo's remake of Star Fox 64 / Lylat Wars; the project calls its build "StarFox Remake [recompiled]"). Not Star Fox Zero, not the SNES or N64 games. The launcher and `preparer.py` accept exactly one thing: program **`0400E88025B1A000`** with the **2.0.0 update, v131072**. I found no independent page listing that title ID; it comes from the project's own check (`lanceur.cpp`, `preparer.py`).

**Releases.** v1.0.0 (2026-11-10 01:47 UTC), v1.0.1 (03:30) and **v1.0.2 (16:24)**, none prerelease, all uploaded by `SerenityG4K` a few seconds after the tagged commit. Assets of v1.0.2:
- `SpaceAnimalsRecomp-1.0.2-windows.zip` (150,228,207 bytes, SHA-256 `e7adef37…9a0188`): the full package.
- `SpaceAnimalsRecomp-1.0.2-update.zip` (60,212,483 bytes, `34de4311…022a44`): the same 100 files without the tools, for the launcher's own updater.
- `SHA256SUMS.txt`. Both hashes equal GitHub's digests and my downloads.
The zip unpacks into one folder, `SpaceAnimalsRecomp-1.0.2\` (4,321 files, 485 MB).

**What it needs**
- **Star Fox (Switch 2), program `0400E88025B1A000`, with update 2.0.0 (v131072) inside, as one `.nup`** (about 30 GB), dumped after the update was installed. The launcher looks in the `.nup`'s index for a content of type "patch", version 131072, of that title. `preparer.py` then checks the SHA-256 of the six ExeFS files as the index gives them (main `37466c29…802716`, sdk `f306d21b…`, subsdk0 to subsdk3) and hashes each again as it extracts it. `romfs/data.zip` must be stored uncompressed. Any other version is refused ("Copy not recognized").
- **Nothing else is read:** no NSP/XCI, no exefs/romfs folders, no keys, no decryption. The base content in the `.nup` is not used; everything comes from the 2.0.0 patch content. One worldwide title, so a US dump fits.
- **Handover:** `lanceur.exe` (a borderless window, French or English) > **COPY > choose** (a file dialog for `*.nup`) > **BUILD THE GAME**. A `.nup` lying beside `lanceur.exe` is picked up by itself. The launcher takes no argument or environment variable for the dump, so the launcher here can't hand it over. (`outils\python\python.exe -u recomp\launcher\preparer.py --copie <file.nup>` is the same build without the window, but the launcher then doesn't know the copy for later rebuilds.)
- **What the build does** (`recomp\launcher\preparer.py`), each step skipped when already done for this copy and this version of its code:
  1. check the copy, AVX2, Vulkan, 6 GB free and that the path is ANSI-safe;
  2. extract the six executables to `extracted\patch_v131072\exefs\` and flatten them to `work\*.bin`;
  3. translate ARM64 to C++ and compile it with the bundled GCC (`fullbuild.py`, about 35 minutes on 16 threads, at below-normal priority);
  4. link `recomp\build\full\recomp_main.exe` (static), with the game's icon taken from the `.nup`;
  5. extract 2,308 shaders from `data.zip` and translate them to SPIR-V with the bundled glslang;
  6. run `recomp_main.exe --precompile` (pipelines for this GPU), then **start the game once, windowed and muted with a throwaway save, until frame 600** to collect the 80 shaders it creates at start, and translate those too.
- **At play time** the game reads its RomFS straight out of the `.nup` (opened read-only, never copied): `manifest.txt` records the `.nup`'s full path and the offset of each file. Moving or renaming the `.nup` breaks the game until it is rebuilt.
- **Where things live** (all inside the install folder): `lanceur.ini` (launcher settings, UTF-16: the copy's path, language, volume, threads, `maj_auto`); `recomp\build\full\` with `recomp_main.exe`, `manifest.txt`, `recomp.ini` (game settings), `save\`, `shader_cache\`, `shaders\`, `pipelines.cache`, the logs (`recomp_run.log`, `recomp_run_precedent.log`, `preparation.log`, `precompile.log`, `releve_shaders.log`) and the build objects; `extracted\` and `work\` (the game's executables); `maj\` and `mise_a_jour.log` (its updater). `recomp\build\full\romfs_override\<file>` replaces a game file; there is no mod manager yet. Nothing in the registry or `%APPDATA%`.
- **One thing outside the folder:** if the install path contains a space, the compiler is copied once (about 400 MB) to `C:\ProgramData\StarFoxRecomp\gcc-<id>`, because WinLibs GCC fails to link from such a path. `recomps\starfox-s2` has no space, so this should not happen here.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3, **32 GB RAM** (the game needs about 13 GB of free memory; issue #5: black screen on 16 GB), about 6 GB free while building (a user reports 3.5 GB afterwards). Tested by the author only on a Ryzen 7 9700X + RTX 5070 Ti. One user confirms a full build and play on a 5950X + RTX 5060 Ti (issue #4); an RX 7800 XT runs at 2-3 fps (issue #6). 60 fps is steady, 90/120 are not. Keyboard or one XInput controller.

**Provenance**
- Owner `SerenityG4K`: account from 2021-03-20, 4 public repos, 0 followers, French-speaking. The day before, the same account published `starfox-command-native` (a Star Fox Command DS port, 1 star) with the same launcher design.
- Repo created 2026-11-10 01:46 UTC, GPL-3.0. 29 stars, 0 forks, 8 open issues from 8 different users within a day. 10 commits, all by SerenityG4K; the code arrives as one commit per version, exported from a private tree by `recomp/launcher/depot.py` (which refuses game files, binaries and personal paths). The README states it is "made almost entirely with AI" (Claude Code); all 10 commits carry a co-author trailer.
- **No CI:** no `.github` folder, 0 workflow runs. `recomp/launcher/paquet.py` builds the archives on the author's PC.

**What's in the zip**
- **Sources and scripts:** all 78 files under `recomp\` and `tools\` **equal the v1.0.2 tag** (`6e1506a`, line endings aside). The update zip's 100 files are byte-identical to the same files in the full zip.
- **`outils\gcc\`** (4,093 files, 382 MB): **every file is byte-identical** to the WinLibs archive `winlibs-x86_64-posix-seh-gcc-16.2.0-mingw-w64ucrt-14.0.0-r3.zip`, whose SHA-256 (`3c693050…d4b6a1`) is pinned in `outils.py` and equals GitHub's digest for that asset. It is a subset (the official zip has 11,874 files).
- **`outils\glslang\bin\glslang.exe`:** byte-identical to KhronosGroup/glslang 16.6.0's Windows release zip (pin `82bf434e…4a8d9b` = GitHub's digest, uploaded there by GitHub Actions).
- **`outils\python\`:** python.org 3.13.17 embeddable; 33 of its 34 files are byte-identical to the official zip (pin `9e35319b…ddb38`), the core is PSF-signed, and only `python313._pth` differs (site-packages switched on). zstandard 0.25.0, lz4 4.4.5 and capstone 5.0.7: all 86 files byte-identical to the PyPI wheels at the pinned hashes.
- **`lanceur.exe`** (1,684,710 bytes, SHA-256 `f7f5b208…593b33`, unsigned, built with the same GCC from `recomp/launcher/*.cpp`): the only binary that can't be tied to the source. Imports: kernel32 (`CreateProcessW`, pipes, job objects), user32, Direct2D/D3D11/DirectWrite (its window), Media Foundation (plays the background clips), shell32 (`ShellExecuteW` opens the build log; the file dialog), ole32, dwmapi, winmm. **No Winsock, WinHTTP, WinINet or urlmon, no registry calls**; its only URLs are the manifest schema and a GCC bug-report link.
- **Six gameplay clips:** `recomp\launcher\extraits\extrait_01…06.mp4` (61 MB together; each 8-9 seconds, 1280x560 H.264, video track only). The package notes call them "gameplay recorded by SerenityG4K", added in 1.0.2 so the build no longer records them from your copy. I read their headers only. They are footage of Nintendo's game, not game files.
- **No game code or game files.** The built game, the extracted executables and the shader cache are made on your PC inside the install folder.

**Network: everything it contacts**
1. **Release check (launcher, each start).** `lanceur.exe` runs `python maj.py --verifier`: one GET to `api.github.com/repos/SerenityG4K/SpaceAnimalsRecomp/releases/latest` (8 s timeout, user agent `SpaceAnimalsRecomp-launcher`). On by default; the SETTINGS page turns it off (`maj_auto=0` in `lanceur.ini`).
2. **Update (on click).** `maj.py --installer` downloads the `-update.zip` (only from this repo's `releases/download/`), compares its SHA-256 with **GitHub's own digest** for the asset (or `SHA256SUMS.txt`; refuses without either), and unpacks it with a path check. It then **executes the new release's `outils.py`** to read its tool list and, if a tool changed, downloads it from its pinned URL. After the launcher closes, `maj.py --finir` copies the files in and restarts it. The hash proves integrity, not authorship, and the asset is hand-uploaded. Update through this launcher instead.
3. **Tool downloads** (`outils.py`: python.org, PyPI, WinLibs and glslang on GitHub, each SHA-256-pinned): only in a source checkout, or when an in-app update needs a newer tool. The full zip already has them.
4. **Game:** none. The Switch socket service is a local stub that never connects ("réseau injoignable"), and the link line has no `ws2_32`. No telemetry, no Discord, no crash upload. Online play is on the roadmap, so this can change.

**Game data:** none in the zip apart from the six clips above, so the entry keeps the default `archive`. If recorded gameplay should not go into the archive repo, set `"archive": false`.

**Couldn't verify:** `lanceur.exe` against its source (hand-built); the title ID against an independent source; gameplay; whether a `.nup` from the user's dumper is the container version `tools\nup.py` reads; AMD and Intel GPUs.

---

### 2. pla: mr.wifi1143/LZA-Recomp LegendsA-v1.2.0-rc3 (GitLab), chosen over CarlosExabyte/Arceuszada v1.1.0

**Verdict: low-medium for LZ&A Recomp. Add it. Arceuszada: medium-high, don't add.** There are two Legends: Arceus recomps with a Windows release. Arceuszada (the one proposed) ships an exe with no published source, and that exe carries an updater pointed at a GitHub name nobody owns. LZ&A Recomp's "PL:A Recomp" has its full source, its toolchain matches upstream byte for byte, and it has no update check at all.

#### Arceuszada (CarlosExabyte/Arceuszada v1.1.0): don't add

- **Releases:** 8 from v1.0.0 (2026-11-02) to v1.1.0 (2026-11-08), all uploaded by hand as `.zip` or `.rar`. v1.1.0 is `Arceuszada-v1.1.0.zip` (93,721,202 bytes, SHA-256 `5b7e662e…1800e4`, 218 files). v1.0.0 was a 1.26 GB `.rar` (not downloaded).
- **No source for what it ships.** The repo has 9 commits, all from 2026-11-02 (one "initial-upload" of a built folder, then README edits), and **all seven later tags point at that same commit**. The release notes describe changes in `runtime/gamebuild.c` and `runtime/jump_table_fix.h`; neither file is in the repo. The tree is a copy of a built ZA Recomp folder: `lasrecomp.exe`, `za_backup_orig\lasrecomp.exe`, `zaimport\`, `zaprompts\`, and the author's own `logs\`.
- **It is Hexveil404/PokeZ-ARecomp (the `plza` tile) rebuilt for Arceus with the names removed.** The v1.0.7 notes say so: the build path `…/PokeZ-ARecomp` was stripped and a search for "z-a|za recomp|las recomp|pokez|hexveil" in the exe now returns nothing. The README credits LAS Recomp and PokeZ-ARecomp only as "references"; `LICENSE` is Peiikai's MIT file. The shipped `arceus.ini` still has LAS Recomp's Zelda settings (`cheat_rupees`, `tunic`, `hearts`).
- **The exe's updater points at an account that doesn't exist.** `arceusrecomp.exe` (5.4 MB, unsigned, imports WS2_32) still contains ZA Recomp's self-updater: `curl.exe -fsSL --retry 2 --max-time 1800 -A ArceusRecomp/v1.1.0 -o … \Arceus-Recomp-windows.zip`, then `tar.exe -xf`, with no hash check (as in ZA Recomp, group 18). Its project, issue and release links are `github.com/ArceusRecomp/ArceusRecomp`. **`ArceusRecomp` is neither a GitHub user nor an organisation (404)**, so anyone can register it. I could not find the release-list URL as plain text, so I can't say from static analysis whether the check still runs; if it does, whoever takes that name can offer every copy an "update".
- **Setup is a console script that needs your own Python.** The documented path is `recompilar_arceus.bat`, which calls `python tools\verify_arceus.py` and `build_pla.py` with whatever `python` is on PATH (none is bundled), after you copy your `exefs\` and `romfs\` folders into the game folder.
- **What does check out:** `zig\zig.exe` is the official 0.17.0 (`f54b14f0…3d46`) and 49 of its 99 `zig\` files match the official zip (the other 50 are prebuilt runtime `.lib` files). No game data in the v1.1.0 zip (`exefs\`, `romfs\` and `extracted\` hold only LEIA-ME.txt placeholders).
- **Community:** 100 stars, 1 fork, 23 issues (21 open), nearly all crashes or failed builds. Owner account from 2020-04, 5 repos, with a Patreon link in the README.

#### LZ&A Recomp, branch `LegendsA` ("PL:A Recomp")

**Releases.** On GitLab, tagged per game: `LegendsA-v*` for Arceus, `LegendsZA-v*` for Z-A (a separate Z-A port by the same authors). Arceus: v1.0.0 and v1.0.1 (2026-11-06), v1.1.0 and v1.1.1 (11-09), **v1.2.0-rc1 (11-10 22:56 UTC) and -rc3 (11-11 03:27 UTC; rc2 was withdrawn)**. Each has a full zip and, when the game code didn't change, a small "hotfix" zip with the program only.
- `LZA-Recomp-PLA-windows-v1.2.0-rc3.zip`: 101,500,017 bytes, SHA-256 `53db1aae…9a3889` (my download; **the project publishes no checksum**, and GitLab gives none). Unpacks into `LZA-Recomp-PLA\` (4,503 files, 372 MB).
- `LZA-Recomp-PLA-hotfix-v1.2.0-rc3.zip` (1.9 MB): `PLARecomp.exe`, `lasrecomp.dll.a` and the three plugin files, byte-identical to those in the full zip.
- Both are project uploads by `mr.wifi1143`, attached to the release as links. rc3 is a release candidate; the newest non-candidate, v1.1.1, lacks rc3's fix for a crash about 24 minutes into a new game, so the entry follows every `LegendsA-v` tag.

**What it needs**
- **Pokémon Legends: Arceus (title `01001F5010DFA000`) with update 1.1.1** (title `01001F5010DFA800`; 1.1.1 is the fourth and last update, so title version v262144, which I could not check against a dump). The setup accepts any build whose program ID is Arceus and takes the newest update in the folder, but the frame-rate and timing patches exist only for 1.1.1's main (build ID `aee8f150dda1b5a8`), and the README says other versions won't work.
- **Input, either:**
  - **packages:** the base game (`.xci` or `.nsp`) and the update (`.nsp`) in one folder, with **`prod.keys`** (`title.keys` beside it if the tickets are missing). `runtime/nxpkg.c` reads them itself: it finds `prod.keys` in that folder, then the game folder, `%USERPROFILE%\.switch` and the Eden/yuzu/suyu/sudachi/citron/torzu/Ryujinx key folders, applies the update, and writes `extracted\exefs\` and one `extracted\romfs.bin`. Your dumps are not changed.
  - **folders:** `exefs\` (main, sdk, subsdk0, subsdk1, main.npdm) + `romfs\` already extracted with 1.1.1 applied. No keys.
  - `.nsz`/`.xcz` are refused. One worldwide title, so a US dump fits.
  - The `README.txt` inside the zip is out of date here: it still says packed files are not accepted. The source at the tag and the start screen's own messages say they are.
- **Handover:** `PLARecomp.exe` > **Set up game** > **Select game folder…**. It copies or unpacks the files, then generates the C code (bundled Python: capstone, unicorn, lz4) and compiles `lasgame.dll` with the bundled Zig, using a shipped profile (`gamelib-src\pgo.profdata`, 16.8 MB of LLVM profile counters, no game code). Several minutes on a big CPU, about 25 GB free. Then **Play**; the first start prepares shaders. `--play` (or "Skip the launcher") starts the game directly afterwards.
  - The start screen also honours **`LARECOMP_SETUP_DIR=<folder>`** (set up from that folder at once). The launcher here only substitutes `%ROM%` with a file path, not its folder, so the entry has no `provide`; picking `a ROM folder` once does the same.
- **Where things live** (all beside the exe; on Windows the data root is the exe's folder): `extracted\` (exefs, romfs.bin, the compiled game code), `save\save_0\` (the Switch's own save files; PKHeX opens them), `larecomp.ini`, `cache\`, `mods\<name>\` (LayeredFS-style; the zip brings one, "Lush Foliage", off until switched on), `plugins\`, `lua\` (scripts, if Legends Lua is on), `pokemon\export|import\` (`.pa8` files), `lasrecomp.log`.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3. Status by its README: playable into the open world (Jubilife Village); "only the beginning of the game has been tested", on Linux with an RTX 4090; "the Windows build is tested under Wine".

**Provenance**
- GitLab project `mr.wifi1143/LZA-Recomp`, created 2026-11-06; 4 stars, no forks, no issues, **no CI pipelines**. MIT (`LICENSE`, plus LAS Recomp's). The history is older than the project page: 392 commits from 2026-10-14, first tag `LegendsA-v0.1.0-alpha` on 2026-10-18. Commit e-mails are GitHub no-reply addresses: **MrWifi** (267 commits; GitHub `MrWifi1143`, account from 2020-09, no LZ&A repo there now) and **raulzrrs** (125; GitHub account from 2019-10, 30 followers, the author of `letsgo-recomp`, the `letsgo` tile). It is built on Let's Go Recomp, itself a fork of LAS Recomp. 267 commits carry a Claude co-author trailer; the README says "made largely with AI".
- A separate Linux repackaging exists (`linuxopt/pla-recomp` on GitHub, created 2026-11-11, AppImage only); it credits this project.
- **Packaging:** `tools/windows/make_zip.sh|py` on the author's Linux PC: the exe is cross-compiled with Zig 0.17.0, and the script refuses to finish if anything named `lasgame*`, `.nso/.nca/.nsp/.xci`, `prod.keys`, `exefs` or `romfs` is in the folder.

**What's in the zip**
- **`zig\`** (4,353 files): **all byte-identical** to ziglang.org's `zig-x86_64-windows-0.17.0.zip` (SHA-256 `b5663f69…eb8c428`, equal to ziglang.org's index).
- **`python\`:** python.org 3.12.10 embeddable; 11 files byte-identical to the official zip, core PSF-signed; `python312._pth` adds `Lib\site-packages` and `..\gen`. capstone 5.0.9, unicorn 2.1.4 and lz4 4.4.5: all 82 files byte-identical to the PyPI wheels (hashes equal PyPI's).
- **`SDL3.dll` (3.4.18), `libshaderc_shared.dll`, `libiconv-2.dll` (1.19):** byte-identical to the copies in the installed `las`, `letsgo`, `mprimer`, `mhgu`, `smm2` and `botw` folders (MSYS2 UCRT64 builds, matched in earlier groups).
- **Shipped sources:** `gen\` (7 generator scripts), `gamelib-src\` (headers and entry file) and `mods\Lush Foliage\` **equal the `LegendsA-v1.2.0-rc3` tag** (`0a3bae08`).
- **Hand-built, unsigned, can't be tied to the source:** `PLARecomp.exe` (3.3 MB, `d5863f74…41cd185`), `plugins\steamrelay.dll`, `plugins\steamrelay-helper.exe`, `plugins\legendslua.dll`, and FFmpeg 9.0.2 (`avcodec-63`, `avformat-63`, `avutil-61`, `swresample-7`, `swscale-10`; the notices give the configure line, built with `--disable-network`).
- **Imports:** `PLARecomp.exe` imports WS2_32 (sockets), SDL3, Vulkan, FFmpeg, shaderc, `CreateProcessW` (the code build, `tar.exe` for mod archives), `ShellExecuteW`. No WinHTTP/WinINet/urlmon and **no URLs besides SMAA and imgui documentation links**. `legendslua.dll` imports `ReadProcessMemory`/`WriteProcessMemory` (on its own process). `steamrelay-helper.exe` reads the registry (to find Steam) and loads a DLL by path.
- **No game data.** `mods\Lush Foliage\trees.lft` (1.7 MB) is a list of positions for extra trees, made by the authors; the mod builds its models from your own game files on first use.

**Network: everything it contacts**
1. **No update check, no self-updater, no telemetry.** The runtime sources have no HTTP client and no project URL.
2. **Local wireless (`runtime/services/ldn.c`).** The game's "Nearby" Link Trades and battles are answered by the port: when the game initialises local wireless (`nn::ldn::Initialize`; by the notes, when you open a local trade at Simona's) it binds **UDP 39100 on all of this PC's addresses** (loopback only if that fails; plus 39101 on loopback as a slot marker), broadcasts on the LAN to find other copies, and then carries the game's own UDP sockets between them. Unencrypted and unauthenticated, like a Switch's local wireless. Internet requests from the game are refused ("nothing ever goes to the internet").
3. **PKHeX Link (off by default; Settings).** `pkhex_link = 1` listens on **TCP 6000 on 127.0.0.1**, `= 2` on every interface. It speaks sys-botbase's text protocol: **anyone who can reach the port can read and write the game's memory** (addresses inside the guest window only). Leave it off, or on "this PC".
4. **Steam relay plugin (off by default; Mods page).** Carries local-wireless traffic to Steam friends through Steam's relay: `steamrelay-helper.exe` loads `steam_api64.dll` from your own Steam install and registers as Spacewar (app 480). Only friends' messages are accepted.
5. **Plugins in general.** `plugins\*.dll` are loaded into the game at start. The two shipped ones are opt-in (`plugins_on` in `larecomp.ini`); **any other DLL placed there is on by default**, and the Mods page can install a `.dll`. Legends Lua runs `lua\*.lua` with full access to the game's memory.
6. **Mod archives** are unpacked with Windows' own `tar.exe`.

**Game data:** none in the zip. Setup writes the decrypted game files and compiled game code into `extracted\` beside the exe; the release asset itself carries none, so the entry keeps the default `archive`.

**Couldn't verify:** `PLARecomp.exe`, the plugins and FFmpeg against source (no CI, no artifact); the zip against any published hash (none exists); v262144 for update 1.1.1; whether the game initialises local wireless only when a trade is opened (that is the game's code, not the port's); gameplay on Windows.

##### LZ&A Recomp vs Arceuszada: keep LZ&A Recomp

| | mr.wifi1143/LZA-Recomp (`LegendsA`) | CarlosExabyte/Arceuszada |
|---|---|---|
| Source | complete, MIT, 392 commits, tags match releases | none for the exe; every tag points at one commit of a built folder |
| Lineage | Let's Go Recomp > LAS Recomp, credited | ZA Recomp (PokeZ-ARecomp) with its names stripped |
| Dump | base + 1.1.1 update as XCI/NSP + prod.keys, or folders | exefs + romfs folders copied into the game folder (1.0.0 to 1.1.1 claimed) |
| Setup | start screen, bundled Python and Zig | `.bat` files calling a Python you install yourself |
| Toolchain check | Zig, Python and wheels byte-identical to upstream | zig.exe official; no Python bundled |
| Updater | none | ZA Recomp's unhashed curl + tar updater, links to an unregistered GitHub name |
| Network | LAN trades on demand; PKHeX Link and Steam relay opt-in | WS2_32 imported; not analysable without source |
| Community | 4 stars on GitLab (5 days there), no issue tracker activity | 100 stars, 21 open crash/build issues |
| Hosting | GitLab uploads, no checksums | GitHub, digests |

---

### Overall

- **starfox-s2:** low-medium. Add. It is the Switch 2 Star Fox (2026) and needs a `.nup` of program `0400E88025B1A000` with update 2.0.0 (v131072). **The user has no such dump**; their SNES, N64 and GameCube Star Fox files are different games. Hand-built by one new author, but scripts equal the tag and GCC, glslang, Python and the wheels are byte-identical to upstream. The launcher checks GitHub at start (switchable); the game is offline. Needs 32 GB RAM.
- **pla:** low-medium. Add **LZ&A Recomp's Arceus branch from GitLab**, not Arceuszada. Needs the base game, the 1.1.1 update and prod.keys; **the user has no Arceus dump**. No update check; LAN trades open sockets only on demand; PKHeX Link, the Steam relay and Lua scripting are off by default. The zips are hand-uploaded with no checksum, and it is a release candidate tested mostly on Linux.
- **Arceuszada:** medium-high, don't add: no source for its exe, upstream names stripped, and an updater whose links point at an unregistered GitHub account.
