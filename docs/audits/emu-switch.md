# Nintendo Switch (1) emulators for Windows: Eden, Ryubing, Citron Neo (2026-11-06)

Static analysis only. Nothing was run. Downloads are in `<scratchpad>\audit-eden\`, `<scratchpad>\audit-ryubing\` and `<scratchpad>\audit-citron-neo\`.
- Imports and strings came from the existing `pe-imports.mjs` and `dino-strings.mjs` helpers, plus a small export lister (`<scratchpad>\tools\pe-exports.mjs`).
- Source was read through each host's API, never raw-file URLs. Eden's raw URLs sit behind a Cloudflare challenge, and I didn't try to get past it.
- I sent every request with an honest script User-Agent.

| Emulator | Verdict | Pick it for | Key findings |
|---|---|---|---|
| **Eden** (stable v0.2.1, nightly 2026-11-03) | **Low–medium** | Default emulator: fastest, most active | yuzu lineage, near-daily commits. **The nightly zip is byte-identical to its GitHub Actions artifact.** The stable build's artifacts have expired, so it can't be tied to a run. Unsigned. The updater asks first and only saves a zip to a folder you choose; it doesn't hash-check. Game network access is off by default. Hosted on Eden's own Forgejo and CDN: **needs a new release source.** |
| **Ryubing** (Canary 1.3.352, stable 1.3.3) | **Low–medium** | Second emulator: accuracy and compatibility | Ryujinx lineage. CI-built on a maintainer-run Forgejo runner, so the artifact can't be independently matched. Unsigned. The updater asks first, then **overwrites the install in place with no hash check**. Discord presence is on by default. Slower development. Hosted on Forgejo behind Anubis: **needs a new release source.** |
| **Citron Neo** (nightly a37026c48) | **Low–medium** | Optional third / fallback; the only one that works with the launcher today | yuzu → Citron lineage. **Its release zip is byte-identical to the CI artifact** (GitHub Actions). No self-updater. Heavily AI-assisted (58 of the last 100 commits are Claude co-authored). Small community, and only a 76-title compatibility list. Hosted on GitHub, so it is likely to be DMCA'd at some point. |

All three: Defender found no threats, and none downloads keys or firmware.

**Ranking**
1. **Add Eden.**
2. **Add Ryubing.**
3. Citron Neo is optional. Its entry works with today's launcher, which makes it a cheap stop-gap until a Forgejo/static-JSON release source exists.

Skip Sudachi, Kenji-NX, the original Citron and Suyu/torzu (reasons below).

---

## The landscape (November 2026)

**Nintendo's 2026 DMCA waves.** I read the notices themselves in `github/dmca`.
- `2026/02/2026-02-12-nintendo.md` named:
  - `eden-emulator/Releases`, `pflyly/eden-nightly` and dozens of Eden re-upload repos;
  - `Kenji-NX/Android-Releases`;
  - several MeloNX repos;
  - `pkgforge-dev/Citron-AppImage`;
  - Ryujinx forks, plus suyu and yuzu mirrors.
- `2026/03/2026-03-27-nintendo.md` named `Eden-CI/Nightly`, `Eden-CI/Master`, `Eden-CI/PR` and many Citron, yuzu and suyu forks.
- As a result, GitHub returns **451** for `eden-emulator/Releases` and `Eden-CI/Nightly`, and **404** for `GreemDev/Ryujinx`, `Ryubing/Ryujinx`, `KeatonTheBot/Kenji-NX` and `sudachi-emu/sudachi`.

**Status of each candidate.** Checked against primary sources where possible.

| Project | Lineage | Status (checked 2026-11-06) | Windows x64 |
|---|---|---|---|
| **Eden** | yuzu → Sudachi → Eden | **Very active.** 100 commits from 2026-09-17 to 2026-11-04 by about 11 authors (PavelBARABANOV, crueter, lizzie, xbzk…). Stable v0.2.1 is from 2026-06-01; nightlies every day or two. Forgejo shows 83 forks, 74 open issues and 116 open PRs. | Yes (MSVC, MinGW-gcc, clang-PGO, Zen 4, arm64) |
| **Ryubing** | Ryujinx → GreemDev fork → Ryubing | **Active but slower.** 100 commits from 2026-05-10 to 2026-11-02 (Babib3l, Max, KeatonTheBot, LotP, _Neo_…). There was a gap from 2026-08-26 to 2026-11-02. Stable 1.3.3 is from 2025-10-11; Canary 1.3.352 is from 2026-11-02, and its win_x64 zip was downloaded 212k times in 4 days. The repo has 37 forks and 15 open PRs. | Yes (.NET 9 self-contained) |
| **Citron Neo** | yuzu → Citron → Citron Neo | **Active.** Commits almost every day in late Oct/Nov 2026 (cheezwiz7899, Ploo, borb, lks; outside PRs from 7eks, bikeborb, HopeSuffers). Last tagged release 2026-04-27; nightly CI daily. The repo was created 2026-03-14 and has 71 forks and 99 open issues. | Yes (clang-cl, "Clangtron") |
| Citron (original) | yuzu → Citron | `git.citron-emu.org` fails the TLS handshake (unrecognised name), and `citron-emu.org` serves an empty page. Effectively dormant; Citron Neo replaces it. | n/a |
| Sudachi | yuzu → Sudachi | The developer stopped in Aug 2025 to work on Folium (iOS); the final build is from July 2025. The GitHub repo is gone. | Stale |
| Kenji-NX | Ryujinx → Kenji-NX | **Android only.** `git.ryujinx.app/Kenji-NX/Android` last released 2.1.0-pr.2 on 2026-02-13. `kenji-nx.com` returns 403. Its desktop work now lands in Ryubing (KeatonTheBot commits there). | No |
| Suyu / torzu / MeloNX / Skyline / Pomelo | various | Archived, dormant, or iOS/Android only. | No |
| Eden-NX2 and other Switch 2 forks | Eden → … | Out of scope here (Switch 2). The launcher already carries Lichii, Eglantine and Orchid. | — |

Most "best Switch emulator 2026" articles are low-quality SEO pages that contradict each other: one claims an "Eden v0.2.2", but none exists, and they disagree on whether Ryubing is "halted" or active. I relied on the hosts' APIs instead. Reddit and the Emulation General wiki blocked automated reads.

---

## 1. Eden

**What it is**
- GPL-3.0, "© Utopia LLC/Eden". The Forgejo repo `eden-emu/eden` was created 2025-07-09. It started as a yuzu/Sudachi fork, and its path code still detects legacy yuzu, Sudachi, Suyu, Citron and Ryujinx folders so it can import their data.
- **AI policy** (CONTRIBUTING.md): AI use is allowed but must be disclosed (`Assisted-by:`). AI-written PR text and issues are banned, as is spam. Two of the last 100 commits are marked AI-assisted.
- **Performance and compatibility:**
  - Eden calls its PGO builds 10–30% faster than the standard ones.
  - Recent master fixes: a BotW performance regression (#4603), TOTK dark squares (#4565), NSZ/XCZ support, VP9 video and NCE fixes.
  - The Eden forge has no open issues for any of the user's eight games.
  - Eden publishes no per-title compatibility list. It points to EmuReady, which only renders client-side, so I couldn't read it.

**Hosting and release source**
- Forgejo at `https://git.eden-emu.dev`.
  - Stable: `eden-emu/eden`, API `https://git.eden-emu.dev/api/v1/repos/eden-emu/eden/releases[/latest]`.
  - **Its assets are `type: "external"` with `size: 0` and no digest.** The URLs point to `stable.eden-emu.dev/<tag>/<file>`, which is Backblaze B2 behind Cloudflare.
- Nightly: `eden-ci/nightly`. Its Forgejo releases list **no assets at all**; the links appear only in the body.
- **Better source:** static, GitHub-shaped JSON that Eden publishes so update checks don't load its server:
  - `https://stable.eden-emu.dev/latest/release.json`
  - `https://nightly.eden-emu.dev/latest/release.json`
  - Both have `tag_name`, `name`, `published_at`, `body` and `assets[]`, each asset with `name`, `size`, `digest: "sha256:…"` and `browser_download_url`.
  - **The launcher can parse it like GitHub's `/releases/latest`, and it carries a SHA-256 for every asset.** Eden's own updater uses these files. The blog post of 2026-04-24 asks not to spam the Forgejo API.
- **No GitHub mirror with release assets.** Builds run in the public `Eden-CI/Workflow` repo, but they are only Actions artifacts: these need auth and expire.
- **Asset:** `Eden-Windows-v0.2.1-amd64-clang-pgo.zip` (36.9 MB). Regex `^Eden-Windows-.+-amd64-clang-pgo\.zip$`. It matches both stable (`v0.2.1`) and nightly (`07677aa500`) names, but not rog-ally, msvc or arm64.
- Fallback: `^Eden-Windows-.+-amd64-msvc-standard\.zip$`, which Eden recommends if a game shows graphical bugs.

**Provenance**
- **Built by CI.** The binaries embed `D:/a/Workflow/Workflow/src/...` paths (a hosted GitHub runner). The build string reads "Eden Nightly 07677aa500-master, Clang 23.1.4, 2026-11-03T22:46:41Z".
- **Nightly:** `Eden-CI/Workflow` run 41733273089 ("[Auto] Nightly Builds", hosted windows-latest, job "UCRT64 amd64 clang pgo").
  - Its artifact `Eden-Windows-07677aa500-amd64-clang-pgo.zip` has digest `sha256:6a188a2a98cad620dca47bb514b74cacb3f523d046a8de9cfa3db6286687d120`.
  - **That is byte-identical to the file served by nightly.eden-emu.dev**, and it matches the `digest` in `release.json`.
- **Stable v0.2.1:** "Tagged Release" run 26772387781 (2026-06-01) succeeded, but its artifacts are gone, so the zip can't be tied to it.
  - The zip's SHA-256 is `6c1b53ce325170a026cc0f87098380027dc6170d94ba95f913aab7596fd097cb`, which matches the stable `release.json` digest.
  - Stable `release.json` shows `published_at` 2026-09-13; the assets were re-uploaded when downloads moved to Backblaze.
- **Unsigned** (`eden.exe`, `eden-cli.exe`). The zip holds only `eden.exe` (62 MB stable, 67.7 MB nightly; Qt is statically linked), `eden-cli.exe`, LICENSE and README. **No bundled DLLs.**
  - The PGO build links the system msvcrt (stable) or UCRT (nightly).
  - The MSVC build needs the VC++ 2015–2022 runtime.

**Binary**
- Imports are what an emulator needs: d3d/dxgi (presentation interop), ws2_32/iphlpapi/wlanapi (LDN/local wireless), setupapi/hid (controllers), winmm/avrt (audio), crypt32/bcrypt (TLS and key derivation), and advapi32 registry/token (Qt).
- Exports: `NvOptimusEnablement`, `AmdPowerXpressRequestHighPerformance` (select the discrete GPU), boost.context `*_fcontext`, and the statically linked libopus.
- Notable strings:
  - `sfdnsres.cpp` holds a hostname list that the emulated Switch DNS resolver treats specially: Nintendo, Xbox Live, Battle.net, Epic, Mojang, 2K and WB servers. This stops games from reaching real online services.
  - `web_api_url` defaults to `api.ynet-fun.xyz`, used only for public multiplayer room announce/JWT (`web_service/`). Room code shared by yuzu forks; Citron Neo uses the same host.
  - Discord RPC box art comes from `raw.githubusercontent.com/eden-emulator/boxart`, and only when Discord presence is on.
  - A qlaunch "news" cache.
  - No telemetry endpoint.

**Updater** (`frontend_common/update_checker.cpp`, `yuzu/updater/update_dialog.cpp`, `common/net/net.cpp`)
- `UISettings check_for_updates` defaults to **true**. At startup it fetches `{nightly|stable}.eden-emu.dev/latest/release.json` and compares the tag (or commit hash) with its own build.
- If they differ, it **asks first**. It shows the changelog and lets you pick a variant. On accept it saves the zip to a path you choose (Save dialog; it offers the exe folder) and then asks whether to open it.
- **It doesn't hash-check, extract or replace anything.**
- Turn it off with `[UI] check_for_updates=false` in `qt-config.ini`.

**Telemetry and online services**
- `airplane_mode` (game network access) defaults to **on**. `enable_discord_presence` defaults to off. No telemetry upload.
- Network use: the update check; public rooms (only when used); the GameBanana-like mod link opens a browser (`eden-emulator/yuzu-mod-archive`).
- **It never downloads firmware or keys.** Firmware is installed from a folder or ZIP (`OnInstallFirmware`, `OnInstallFirmwareFromZIP`).
  - "Gen keys if necessary" derives keys from the user's own dumped files (`prod.keys_autogenerated`).

**Defender:** the whole `audit-eden` folder (3 zips extracted) — no threats.

**Setup**
- Portable mode: a `user\` folder next to `eden.exe` (`PORTABLE_DIR`) takes priority over `%APPDATA%\eden`. The entry's setup step creates it.
- Layout:
  - `user\keys\prod.keys` and `title.keys`;
  - `user\nand\system` (firmware) and `user\nand\user\save` (saves);
  - `user\log\eden_log.txt`;
  - `user\config\qt-config.ini`.
- Keys and firmware from your own console only: Lockpick_RCM for `prod.keys`/`title.keys`; TegraExplorer or NXDumpTool for firmware. Then Tools > Install Decryption Keys and Tools > Install Firmware.
- Games folder: double-click the empty game list, or Settings > General > Game list > Add.
- **CLI** (`core/launch_params.cpp`): `eden.exe -f -g "<file.xci|nsp>"`.
  - A bare path also works.
  - `-u <0-7|name>` picks the user profile; `-c <config>` loads another config file; `-m nick:pw@host:port` joins multiplayer.
  - `-qlaunch` / `-setup` open the firmware HOME / setup applets.

## 2. Ryubing

**What it is**
- MIT-licensed, C# (.NET 9 self-contained single-file, Avalonia 12.1 UI). Ryujinx went offline 2024-10-01; GreemDev's fork became Ryubing.
- Maintainers seen in 2026: GreemDev, LotP, Babib3l, Max, KeatonTheBot (of Kenji-NX), _Neo_ and avan. No AI markers in the last 100 commits.
- **Compatibility:** `docs/compatibility.csv` (the inherited Ryujinx list, mostly 2022–2024 entries) has 3,493 titles: 2,569 playable, 577 ingame, 112 menus, 136 boots, 99 nothing.
  - It is now tracked in the GitHub repo `Ryubing/Compatibility` (issues). Its BotW report (#19, 2026-06) says "a perfectly emulated and fully playable game" on an RTX 3090, apart from some texture flicker.
  - Release 1.3.3 added BotW 1.8.x and TotK 1.4.x support (new audio renderer revision).
- Ryujinx-lineage emulators are generally more accurate (fewer graphical bugs, better audio and services), while yuzu-lineage ones are faster on CPU-heavy games.

**Hosting and release source**
- Forgejo at `https://git.ryujinx.app` (server version `16.0.0-ryu.9`).
  - **Canary:** `Ryubing/Canary`, API `https://git.ryujinx.app/api/v1/repos/Ryubing/Canary/releases/latest`.
  - **Stable:** `projects/Ryubing` (old `ryubing/ryujinx` redirects), API `https://git.ryujinx.app/api/v1/repos/projects/Ryubing/releases/latest`.
  - Assets are real attachments with `size` but **no digest**. Example: `https://git.ryujinx.app/Ryubing/Canary/releases/download/1.3.352/ryujinx-canary-1.3.352-win_x64.zip`.
- **Reachability:**
  - `git.ryujinx.app` was unreachable on 2026-10-27 (and timed out on 2026-10-16, per a GitHub PR elsewhere). On 2026-11-06 it answered.
  - The site is fronted by **Anubis**: browser-like clients get a proof-of-work page, while my script's honest User-Agent got JSON. The launcher should identify itself honestly and must not solve the challenge.
  - `ryujinx.app` (homepage) still timed out. `update.ryujinx.app` (the in-app updater's server, source in GitHub `Ryubing/UpdateServer`) answered.
- **No GitHub mirror with Windows release assets.** The GitHub org `Ryubing` has only Compatibility, Issues, docs, LdnServer, UpdateServer and similar repos.
- **Asset:**
  - Canary `ryujinx-canary-1.3.352-win_x64.zip` (37.8 MB): `^ryujinx-canary-[\d.]+-win_x64\.zip$`.
  - Stable `ryujinx-1.3.3-win_x64.zip`: `^ryujinx-[\d.]+-win_x64\.zip$`.
  - The zips extract to `publish\`, so `exePath` is `publish\Ryujinx.exe`.

**Provenance**
- `.forgejo/workflows/canary.yml` runs on every push to master on `dotnet-greem-ubuntu-latest`, a **self-hosted runner run by the maintainer**. It cross-compiles with `dotnet publish -r win-x64 --self-contained`, zips and 7z's `publish\`, and publishes with `actions/create-release` using `RELEASER_TOKEN`.
- Canary 1.3.352 matches run 1338 on commit `a61a4268` ("fix updater (#197)", 2026-11-02). The release is by `ryubing-ci`.
- No artifact upload, so **the zip can't be independently matched**.
- SHA-256 of the files:
  - Canary zip: `958e1c2e834589f93a460b984f0a49fc5f0587417580fae05d2449533f033218`;
  - stable 1.3.3 zip: `baa93f48b012eefeca339a78a39844599ccd194c109093f354a4b9d1e03a056e`.
- **Unsigned** `Ryujinx.exe` (an apphost/single-file bundle).
- Bundled native DLLs:
  - signed: `libSkiaSharp.dll` and `libHarfBuzzSharp.dll` (Microsoft), `av_libglesv2.dll` (AvaloniaUI OÜ, ANGLE);
  - unsigned: `avcodec-60`/`avutil-58` (FFmpeg for NVDEC video), `OpenAL32`, `SDL3`, `libsoundio`.
  - Stable 1.3.3 ships SDL2 + glfw3 instead of SDL3.

**Binary and strings**
- Host imports are just the .NET apphost (kernel32, advapi32, ole32, CRT).
- Online endpoints in the bundle:
  - `update.ryujinx.app` (updater);
  - `raw.githubusercontent.com/mdqinc/SDL_GameControllerDB/.../gamecontrollerdb.txt` (controller mappings, refreshed on launch since #177);
  - `amiiboapi.com` and `raw.githubusercontent.com/Ryubing/Nfc/.../tags.json` (amiibo data);
  - Discord RPC.
- The `*.baas.nintendo.com` strings are only the issuer and `jku` claims of a fake JWT the emulated account service builds (`ManagerServer.cs`). **No traffic goes there.**
- No telemetry.

**Updater** (`Systems/Updater/Updater.cs`)
- `update_checker_type` defaults to **`PromptAtStartup`**.
- It **asks** (with a changelog link), downloads the `.7z`, extracts it, deletes the old files and moves the new ones into the install folder, then asks to restart.
- **No hash or signature check.** If accepted, it would change `Ryujinx.exe` behind the launcher's back, and the launcher would flag it as an external build.
- Set `"update_checker_type": "Off"` in `Config.json`. There is also a `--hide-updates` CLI switch.

**Telemetry and online services**
- `enable_discord_integration` defaults to **true**: turn it off.
- LDN multiplayer defaults to `Disabled`. When on, it uses Ryubing's LDN server.
- **It never downloads firmware or keys.** It has `--install-firmware <path>` and Actions > Install Firmware, from your own XCI/ZIP/folder.

**Defender:** the whole `audit-ryubing` folder — no threats.

**Setup**
- Portable mode: a `portable\` folder next to the exe (`publish\portable\`), detected by `AppDataManager`. Without it, Ryubing uses `%APPDATA%\Ryujinx`. The entry's setup step creates it.
- `-r <dir>` sets a custom data folder.
- Layout:
  - `portable\Config.json`;
  - `portable\system\prod.keys` and `title.keys`;
  - `portable\bis\system` (firmware) and `portable\bis\user\save` (saves);
  - `portable\Logs`.
- Keys and firmware from your own console (Lockpick_RCM; TegraExplorer or NXDumpTool).
- Games folder: Options > Settings > General > Game Directories (`game_dirs`).
- **CLI** (`Utilities/CommandLineState.cs`): `publish\Ryujinx.exe -f "<file.xci|nsp>"`. The game path is the bare (default) argument.
  - **`-g` means `--graphics-backend`, not game.**
  - Also: `--docked-mode` / `--handheld-mode`, `-p <profile>`, `-i <application-id>` (for multi-title files), `--hide-cursor`, `--hide-updates`, `--install-firmware <path>`.

## 3. Citron Neo

**What it is**
- GPL-3.0. GitHub `citron-neo/emulator` (created 2026-03-14) carries the full yuzu history; bunnei and lioncash top the contributor list.
- Maintainers: cheezwiz7899, xinitrcn1, Ploo and Mythrax-ZS. Site: citron-neo.org.
- **Heavily AI-assisted:** 58 of the last 100 commits (2026-10-14 to 2026-11-06) carry `Co-Authored-By: Claude …`, mostly from contributor "borb".
- Release notes are informal. They focus on Tomodachi Life, firmware 22 support, Vulkan fixes and a "garbage collector" removal.
- Compatibility list: `citron-neo/Citron-Compatability`, only 76 entries.

**Hosting and release source**
- **GitHub**, so it works with the current launcher.
  - `citron-neo/emulator/releases` has dated tags (latest `2026-04-27`).
  - Nightly is in `citron-neo/CI`, re-published under the fixed tag **`nightly-windows`** (others: nightly-linux, -android, -macos).
- Asset `Citron-windows-nightly-a37026c48-x64-clang-cl.zip` (41.8 MB): `^Citron-windows-nightly-[0-9a-f]+-x64-clang-cl\.zip$`, with `releaseTag` `^nightly-windows$`.
- The "Clangtron" build (`-x64-clangtron.zip`) is the other option.

**Provenance**
- `build_nightly.yml` runs daily on GitHub-hosted runners. The clang-cl job runs on windows-2022.
- **Release asset digest `sha256:3404778733d9b107d4c8265799d86d4309c50766b59f64034e8226821ad3913d` is byte-identical to the zip inside run 42097060575's `Citron-Windows-Nightly-ClangCL-x64` artifact** (downloaded with auth and compared).
- Unsigned `citron.exe`, `citron-cmd.exe` and `citron-room.exe`. The bundled Qt 6 DLLs and plugins are all signed by The Qt Company Oy.
- It needs the VC++ 2015–2022 runtime.

**Binary and strings**
- Normal imports (Qt6, ws2_32, crypt32/secur32, setupapi, winmm).
- Online features: GameBanana API (mod browser), SteamGridDB API (cover art), its own compatibility JSON on raw.githubusercontent, and public rooms (`api.ynet-fun.xyz`).
- `enable_telemetry` is a leftover setting; there is no `telemetry_session` source any more.
- **No self-updater:** no release-API URLs, and the only "AutoUpdate" strings are emulated NS service names.
- Same `sfdnsres` blocklist as Eden.

**Defender:** the whole `audit-citron-neo` folder — no threats.

**Setup**
- Portable `user\` next to `citron.exe` (fallback `%APPDATA%\citron`). Same layout as Eden.
- **CLI:** `citron.exe -f -g "<file>"`; `-u <user>`.

---

## The user's Switch library

The launcher already has native ports of all eight (`las`, `botw`, `ssbhd`, `smm2`, `letsgo`, `bayo2`, `hwde`, `mhgu`), so an emulator is mainly for everything else, or for checking a port against the original.

| Game | Ryubing (official list / tracker) | Eden | Best pick |
|---|---|---|---|
| Link's Awakening | ingame (gpu, nvdec; 2023) | no open issues | Eden (faster in its CPU-heavy areas) |
| Breath of the Wild | ingame (gpu, amd/mac bugs; 2024). Tracker 2026-06: "perfectly emulated… fully playable" on RTX 3090. 1.3.3 adds BotW 1.8.x | BotW performance regression fixed 2026-10-30 (#4603) | Either: Eden for FPS, Ryubing for accuracy |
| Skyward Sword HD | ingame (gpu; 2024) | no open issues | Eden |
| Super Mario Maker 2 | **playable** (online broken) | no open issues | Either |
| Pokémon Let's Go Pikachu/Eevee | ingame (**crash**, nvdec; 2024) | no open issues | Eden |
| Bayonetta 2 | **playable** (nvdec, LDN works) | no open issues | Either |
| Hyrule Warriors: DE | ingame (services-horizon, nvdec; 2024) | no open issues | Eden |
| MH Generations Ultimate | **playable** (32-bit; LDN works) | no open issues | Ryubing if you want LDN co-op; otherwise either |

**Unverified:** I didn't run any game. Eden has no readable per-title list. The Eden column only means its forge has no open issues for these titles. The "best pick" column is the usual yuzu-vs-Ryujinx lineage trade-off, not a test.

## Launcher integration

- **Eden needs a new release source.** Best option is a "static release JSON" source that reads `https://stable.eden-emu.dev/latest/release.json` (or the nightly one).
  - It is GitHub-shaped (`tag_name`, `published_at`, `assets[].name|size|digest|browser_download_url`), so the existing GitHub parsing can mostly be reused, and **it gives a SHA-256 to verify.**
  - The Forgejo API at `https://git.eden-emu.dev/api/v1/repos/eden-emu/eden/releases` also works, but it reports `size: 0` and no digest for external assets. Its nightly repo lists no assets at all.
- **Ryubing needs a Forgejo/Gitea source:**
  - `GET https://git.ryujinx.app/api/v1/repos/Ryubing/Canary/releases?limit=…`, or `/releases/latest`;
  - stable is `projects/Ryubing`.
  - Response fields match GitHub's closely: `tag_name`, `prerelease`, `published_at`, `assets[].name|size|browser_download_url`. There is no digest.
  - Send an honest User-Agent and expect occasional outages.
- **Citron Neo works today:** `repo: citron-neo/CI`, `releaseTag: ^nightly-windows$`. The fixed tag needs `installedReleaseDate` (sync writes it), like ProjectCane.
- **Per-game tiles later:**
  - Eden: `args: ["-f", "-g", "%ROM%"]`;
  - Ryubing: `args: ["-f", "%ROM%"]`;
  - Citron Neo: `args: ["-f", "-g", "%ROM%"]`.
  - Use `sharesInstall` pointing at the emulator slug, with `roms[].ids` set to the title ID (e.g. `01007EF00011E000` for BotW).

## Unverified / caveats

- Nothing was executed: portable-folder detection, CLI flags and default settings come from source at the audited commits (Eden `07677aa500`, Ryubing `a61a4268`, Citron Neo `main` on 2026-11-06).
- Eden stable v0.2.1 can't be tied to a CI run (expired artifacts). Ryubing builds can't be matched at all (self-hosted runner, no artifacts).
- Ryubing's in-app "Install Keys" menu wasn't checked. The entry uses the documented folder method (`portable\system\`).
- What exactly `--hide-updates` does in Ryubing wasn't traced past the argument parser.
- Citron Neo's defaults for its GameBanana and SteamGridDB features weren't checked.
- Community standing comes from activity, contributors, forks and download counts. Reddit and the GameTechWiki blocked automated reads, and most web articles on the topic are unreliable SEO pages.
- Everything is DMCA-volatile: hosts and URLs may move again.
