# Switch 2 emulators (audit, 2026-11-06)

Group: `emu-switch2`. These are static audits: nothing downloaded was run. Downloads are in `<scratchpad>\audit-<slug>\`, and draft entries are in `<scratchpad>\entries-emu-switch2.json`.

## Summary

**The emulator you remember is Lichii** (spelled *Lichii*, repo `zortos293/Lichii`). On 5–6 Nov 2026, news sites reported it running the Switch 2 *Zelda: Ocarina of Time* remake on PC around launch day. Reports put it at 15–30 FPS in one clip and 20–60 FPS in another, with stutter, washed-out colours and flicker.

Every Switch 2 emulator that runs games today comes from one codebase:

```
yuzu -> Eden (Switch 1, git.eden-emu.dev)
  -> eden-nx2  (Takoroka, Eden Forgejo, 29 Oct 2026: first Switch 2 boot, MKW / DK Bananza)
     -> Eglantine (Djihads80/Eglantine, started by Camille LaVey, 29 Oct): the central fork
        -> Lichii (zortos293/Lichii; first published as zortos293/Eglantine, renamed): OoT remake, Star Fox, Mario Tennis
        |    -> Frizti/Lichii (OoT visual fixes), Kradnah/Firefly (OoT), Lichii-Android, ...
        -> Orchid (MythosOfs/Orchid; started from zortos293/Eglantine, now independent)
        -> SmileyTatsu, selevet, notsapinho, rdenno, ZendNevs, PokeDinner (Eden Forgejo), Droplet (GitLab), dozens more
```

The projects written from scratch (oboromi in Rust, Pound in C, Voland) don't run any commercial Switch 2 game yet. Several are tiny or AI "vibe" projects (noboromi, rosehip, Ubelisk, NeXo2, Anka, Aurae, ...).

| Rank | Emulator | Verdict | Entry | Why |
|---|---|---|---|---|
| 1 | **Lichii** (`zortos293/Lichii`) | **Low–medium** | `lichii-s2` | The OoT-remake build. It also runs Star Fox, Mario Tennis Fever and the Eglantine set, plus Switch 1 games. CI-built and works on the launcher as-is (`prerelease: true`). Heavily AI-assisted. |
| 2 | **Eglantine** (`Djihads80/Eglantine`) | **Low–medium** | `eglantine-s2` | The central upstream, with the most testers. It runs Mario Kart World, DK Bananza, Splatoon Raiders, Pokopia and Hyrule Warriors: AoI. CI-built. **Its release feed mixes in branch builds and a non-emulator FFmpeg package, so the launcher needs a tag filter first** (see below). |
| 3 | **Orchid** (`MythosOfs/Orchid`) | **Low–medium** | `orchid-s2` | Independent fork from one developer, aimed at AMD GPUs, Mario Tennis Fever, SMB Wonder NS2 Edition, DK and Pokopia. It is the only one with **stable (non-pre) releases**, so `releases/latest` works directly. |
| – | eden-nx2 (Takoroka) | not audited | no | It was the first, but it has one hand-built release (29 Oct) on Forgejo and its forks have overtaken it. |
| – | Frizti/Lichii, Kradnah/Firefly | not audited | no | OoT-only forks of Lichii. Frizti's zips are hand-uploaded and issues are disabled. Lichii build-88 already merged Frizti's performance ports and Dynamic FPS mod. |
| – | PokeDinner, Droplet | not audited | no | Non-GitHub hosts (Eden Forgejo, GitLab). They are per-game labs. Droplet can't load keys or encrypted containers. |
| – | oboromi, Pound, Voland | n/a | no | No commercial Switch 2 game boots. Voland targets Switch 1 for now. |

None of the three audited emulators is Medium or High. All three are **days old**, ship several builds a day, are unsigned, and regress often. Low–medium here means "built in the open by CI from public GPL source with nothing hostile in it". It doesn't mean stable.

## What the user's console must provide

- **Switch 2 games: decrypted dumps.** Every eden-nx2 descendant loads a Switch 2 title as loose **`exefs\` + `romfs\` folders**, with updates in a sibling `updates\<version>\` folder. You point the emulator at `exefs\main`. Eglantine build 135 and later, and Lichii, can also pack a loose dump and its updates into a single **`.nup`** file through "Convert to NUP". This is the emulator's own zstd container, not a Nintendo format.
- **How Switch 2 games get dumped:** through **ns2jb**, the tethered, software-only exploit by pepsipu. It runs on firmware 23.0.1 through SmileBASIC 4, and the PC is needed after every reboot. Reports say it dumps installed titles' decrypted files. I found no published step-by-step dumper, and nothing like Lockpick_RCM exists for Switch 2 keys yet. **Unverified**: the exact dump procedure, and whether any Switch 2 path needs keys at all.
- **Keys and firmware:** the eden-nx2 notes show Switch 2 titles booting "with no keys or firmware installed", because system services are emulated at a high level. `prod.keys` and Switch 1 firmware are still needed for **Switch 1** XCI/NSP files, and the UI asks for keys on first start. They come from your own Switch 1 through Lockpick_RCM (keys) and TegraExplorer or NXDumpTool (firmware). The emulators download neither.
- Hardware: 16 GB RAM is a practical minimum, and a Vulkan GPU with 8 GB VRAM. Single-core CPU speed limits OoT. The VC++ 2015–2022 x64 runtime must be installed: the zips include `vc_redist.x64.exe` but not the DLLs. This PC already has 14.51.

---

## 1. Lichii (`zortos293/Lichii`)

### What it is
- **Lineage:** Eden, then eden-nx2, then Eglantine, then Lichii. It started as `zortos293/Eglantine` (repo created 2026-10-31, not a GitHub fork) and was renamed. The README says it builds on Eglantine, Eden, yuzu and Sudachi. The binary still links `github.com/zortos293/Eglantine` for issues.
- **Maintainer:** zortos293. Contributors include Takoroka (eden-nx2), rdenno, PastaLaPate, Jonas, Duck912 and Kradnah, Eglantine people among them, plus all of the yuzu/Eden history.
- **Activity:** extremely active. The latest release is **build-88** (2026-11-06 09:07 UTC, commit `55532f2`), after builds 83, 75, 70 and others, and pushes continue hourly. There are 171 open issues, 558 forks and many outside PRs, so the project looks organic.
- **Compatibility:** the OoT remake boots and plays, reportedly at 15–30 or 20–60 FPS depending on CPU, with bloom, flicker and black-frame flashes. The non-PGO build is reported better for black screens, and that is the one the entry picks. Build-88 bundles "Dark's Dynamic FPS" mod for OoT, on by default, with a toggle in the game's Add-Ons. Star Fox and Mario Tennis Fever are community-reported. Mario Kart World and DK Bananza come from upstream. Switch 1 games also run.
- **Windows x64:** yes. MSVC 19.44 build (`lichii.exe`, plus the SDL `eden-cli.exe`). Linux and macOS builds also exist.
- **AI-assisted:** **heavily, and declared.** Of the last 100 commits, 44 carry `Co-authored-by: capy-ai[bot]` or `Claude` trailers. The `capy-ai[bot]` account dispatches release builds and merges PRs. The README's crypto-donation section says donations "pay for the AI tools".

### Release host
- GitHub, `zortos293/Lichii`. **Every release is a prerelease**, so `releases/latest` returns 404. `releases?per_page=1` returns the newest build-NN, so set `prerelease: true`.
- Windows asset: `lichii-windows-x86_64.zip` (116 MB). Some builds also have `lichii-windows-x86_64-pgo.zip`, which the regex ignores.
- Regex: `^lichii-windows-x86_64\.zip$`
- An older hand-uploaded release (`nx2-build31-20261101`, assets named `eglantine-...`) is in the list, but it is never the newest.

### Audit
- **Provenance:** `github-actions[bot]` uploaded the build-88 assets. Run `42191093323` of `release-binaries.yml` (workflow_dispatch by `capy-ai[bot]`, branch `nx2`, head `55532f2`) finished at 08:54, and the release went up at 09:07. The exe embeds `55532f2d8142…`, `nx2`, `build-88`, `MSVC 19.44.35229.0` and the runner path `D:\a\Lichii\Lichii\…`. The zip's SHA-256 (`3405860a…0407`) equals GitHub's asset digest. **Matches CI.**
- **Signature:** `lichii.exe` and `eden-cli.exe` are unsigned. Every Qt DLL and plugin has a valid "The Qt Company Oy" signature. `d3dcompiler_47`, `dxcompiler` and `dxil` are signed by Microsoft, and so is `vc_redist.x64.exe` (14.44).
- **PE imports:**
  - Qt6 (Widgets, Gui, Core, Network, Charts) and the MSVC CRT;
  - WS2_32/WSOCK32/IPHLPAPI/wlanapi, for LDN, multiplayer and network-interface listing;
  - CRYPT32/bcrypt/WINTRUST, for TLS and certificates;
  - ADVAPI32: registry *reads* and the event log only;
  - SHELL32: folder pickers, ShellExecute and the tray icon;
  - SETUPAPI and AVRT.

  Nothing about process injection or services.
- **Strings:** the URLs are library and credit links, plus the following:
  - `api.github.com/repos/zortos293/Lichii/releases?per_page=100`: the update check.
  - `api.ynet-fun.xyz`: Eden's default multiplayer lobby (`web_api_url`). It is only contacted when you open the public room browser.
  - `switchiconshowdown.com`, `steamgriddb.com/api/v2`, `en.wikipedia.org/w/api.php`, `bing.com/images`, `raw.githubusercontent.com/eden-emulator/boxart`: icon and box-art search. In source these only run from user-clicked buttons ("Detect icon" in per-game properties, NUP metadata), and only allow-listed hosts are accepted.
  - A list of Nintendo, Microsoft, Epic, 2K, Battle.net and Mojang domains, including `sun.hac.lp1.d4c.nintendo.net`: this is Eden's **DNS blocklist** in the emulated `sfdnsres`, so guest games can't reach those servers. It isn't something the emulator calls.
  - No wallet addresses in the binary (they are only in the README), and no miner or webhook strings.
- **Bundled DLLs:** Qt 6.8.3 (signed), Microsoft D3D/DXC (signed), Mesa `opengl32sw.dll` (Qt-signed), and `vc_redist.x64.exe` (signed installer, never run by the emulator). No unsigned third-party DLLs.
- **Updater** (`src/frontend_common/update_checker.cpp`, `src/yuzu/updater/update_dialog.cpp`):
  - `check_for_updates` defaults to **true**. At start it fetches the GitHub releases list and offers a strictly higher `build-N` that has a Windows asset.
  - It **asks first** (a dialog). On OK it asks where to save, downloads the zip with httplib (15 s timeouts) and offers to open it.
  - It does **not hash-check** and does **not install or replace** anything itself.
  - The entry's notes tell the user to turn it off (Emulation > Configure > General > "Check for updates", stored as `check_for_updates` in `qt-config.ini`) and let the launcher update instead.
- **Telemetry:** none. yuzu's telemetry service is gone, and no telemetry setting or endpoint exists. Discord Rich Presence is off by default.
- **Runtime downloads:** no firmware, key or game download code. There is a "Fetch box art" path that goes to the hosts above when clicked. The GPU driver fetcher exists only in the Android code.
- **Defender:** `MpCmdRun -Scan -ScanType 3` on `<scratchpad>\audit-lichii-s2` found **no threats**.
- **Verdict: Low–medium.** The build is clean and CI-proven. The rating is held back by its age (one week), the unsigned exe, the pace (several builds a day, often regressing), and the dense AI-agent commit flow, which leaves little human review on each change.

### Setup
- **Data folder:** if a `user\` folder exists next to `lichii.exe`, Lichii runs portable (`PORTABLE_DIR "user"`). Otherwise it uses **`%APPDATA%\eden`**, the same folder as Eden for Switch 1, which Lichii deliberately keeps. The entry's one-time setup step creates `user\` so nothing is shared. The first Play only creates the folder: press Play again.
- **Keys:** Tools > Install Decryption Keys > `prod.keys`, which ends up in `user\keys\`. **Firmware:** Tools > Install Firmware (folder or zip), which goes to `user\nand\system\`. Both are needed for Switch 1 titles, and may not be needed for Switch 2 loose dumps.
- **Games folder:** double-click the empty game list, or use File > Add New Game Directory. Point it at your dumps (e.g. `<root>\_roms\Switch 2`). For a Switch 2 loose dump, use File > Load File > `…\exefs\main`, or first use **Convert to NUP** so the dump shows up in the list as one file.
- **CLI:** `lichii.exe -f -g "<path>\exefs\main"` or `-g "<file>.nup"`, which boots straight into fullscreen. `eden-cli.exe -g …` is the SDL-only frontend. Other flags: `-u <n>` picks the user and `-c <file>` an alternate config.
- **Tuning:** `nx2_switches.txt` next to the exe holds the shipped defaults (`EDEN_NX2_SPLIT=2`, `EDEN_NX2_FENCE_BATCH=1`), and an update replaces it. Your own copy goes in the config folder.
- **Paths in the portable folder:** configuration in `user\config\qt-config.ini`, saves in `user\nand\user\save\`, logs in `user\log\eden_log.txt`.

---

## 2. Eglantine (`Djihads80/Eglantine`)

### What it is
- **Lineage:** Eden, then eden-nx2, then Eglantine. It was "started by developer Camille LaVey" and is now run by Djihads80 with PastaLaPate, rdenno, Jonas, Duck912, kraibse and others. Repo created 2026-10-29, not a GitHub fork.
- **Activity:** the busiest of them all. Numbered builds run up to **build-212** (2026-11-04). After that come `v0.1.0-rc1` (titled "DONT USE"), the daily builds (latest **`daily-20261106`**, 07:45 UTC, commit `0ca2032`), and per-branch test builds. There are 318 open issues, 524 forks and a Discord.
- **Compatibility:** Mario Kart World runs at "decent/full speed" depending on hardware (README). Splatoon Raiders runs at variable speed. DK Bananza, Pokopia, and Hyrule Warriors: Age of Imprisonment (build 202 and later, 46–49 FPS median reported) also run. The OoT remake has a dedicated `fix/oot-blackscreen` branch build, but Lichii is the OoT pick. The README says builds 202–212 force-close for some testers.
- **Windows x64:** yes. MSVC 19.44 (`eglantine.exe`, `eden-cli.exe`).
- **AI-assisted:** light. 5 of the last 100 commits carry AI trailers (Claude, CodeRabbit).
- **Data folder change:** the daily build renamed the data folder from `%APPDATA%\eden` to **`%APPDATA%\eglantine`**, with a migration prompt from the legacy `eden` folder. Portable `user\` still wins.

### Release host
- GitHub, `Djihads80/Eglantine`. Everything is a prerelease.
- **Launcher problem:** `releases?per_page=1` currently returns `branch-fix-oot-blackscreen-17ac56ed`, a test-branch build. The feed also contains `9.0.2-av1-mingw-1`, an FFmpeg CI package with no Windows emulator asset, and "DONT USE" RCs.
  - With today's `latestRelease(…, prerelease)`, the tile would jump between branch builds, or fail with "no asset matching".
  - **Fix needed:** a per-game tag filter, e.g. `releaseTag: "^daily-\\d{8}$"` (or `^(daily-\d{8}|build-\d+)$`). It should walk `releases?per_page=30` and take the first tag that matches and has a matching asset.
  - Until then, this entry isn't worth enabling.
- Windows asset: `eglantine-windows-x86_64.zip` (115 MB). The PGO variant is `eglantine-windows-x86_64-pgo.zip`.
- Regex: `^eglantine-windows-x86_64\.zip$`

### Audit
- **Provenance:** `github-actions[bot]` uploaded the assets. Run `42178876626` (`ci`, workflow_dispatch on `nx2` at 07:08) built head `0ca2032`, and the release went up at 07:45. The exe embeds `0ca2032bffc5…`, `daily-20261106` and `D:\a\Eglantine\Eglantine\…`. The zip's SHA-256 (`f9fe8382…d6f7`) equals GitHub's digest. **Matches CI.**
- **Signature, imports, bundled DLLs:** identical in layout to Lichii. The exe is unsigned. The Qt and Microsoft DLLs are signed. The import set is the same.
- **Strings:** the same lobby, blocklist and library URLs as Lichii. There is no `api.github.com` and no Bing/Wikipedia/boxart search. Instead it carries the inherited Eden links (`git.eden-emu.dev`, `nightly.eden-emu.dev/latest/release.json`, Eden Discord/Stoat, nitter).
- **Updater:** the build's update target is still **upstream Eden's nightly feed** (`nightly.eden-emu.dev`, `eden-emu/eden`), not Eglantine's. The strings for the check itself (`Received update`, "is available for download") are missing, so the checker looks compiled out. If a prompt ever appears, it would offer an Eden build without Switch 2 support: decline it. It asks first and doesn't hash-check (same code as Lichii). **Unverified** whether it is active.
- **Telemetry and runtime downloads:** none found. No firmware or key fetches.
- **Defender:** no threats (`<scratchpad>\audit-eglantine-s2`).
- **Verdict: Low–medium.** Clean and CI-proven, with the most community review of the three. The rating is held back by its age, the unsigned exe, and the chaotic release feed.

### Setup
Same as Lichii, except:
- the exe is `eglantine.exe`;
- without `user\`, the data folder is `%APPDATA%\eglantine`;
- on first start it may offer to migrate from `%APPDATA%\eden`. Decline it in portable mode unless you want your Eden data copied.

CLI: `eglantine.exe -f -g "<path>\exefs\main"`.

---

## 3. Orchid (`MythosOfs/Orchid`)

### What it is
- **Lineage:** started from zortos293/Eglantine (the README says so), and is now an independent project. Repo created 2026-11-01, not a GitHub fork.
- **Maintainer:** MythosOfs, who wrote 99 of the last 100 commits. The project has 20 forks and 42 open issues.
- **Scope (README):** Mario Tennis Fever, both Hyrule Warriors, Pokopia, Star Fox, SMB Wonder (NS2 Edition), Yoshi, DK Bananza, Kirby Air Riders, Kirby and the Forgotten Land.
- **Compatibility:** 60 FPS reported in Mario Tennis Fever and SMB Wonder on an RX 9070 XT, and 30–40 FPS in MKW with glitches. v0.8.2 adds a Wonder frame-rate selector. Earlier 0.7.x builds had OoT exposure, fog and vegetation workarounds, but OoT is no longer in the scope list. The fork is AMD-focused, and NVIDIA isn't excluded.
- **Activity:** **v0.8.2** (2026-11-06 19:08 UTC, commit `e6bbb9a`), with 24 releases in 5 days.
- **AI-assisted:** not declared, and no AI trailers. The release notes read machine-written ("18 focused test cases (2,071 assertions)"). **Unverified.**

### Release host
- GitHub, `MythosOfs/Orchid`. **`main` releases are stable (not prerelease)**, so `releases/latest` works and `prerelease` stays false.
- Windows asset: `orchid-v0.8.2-windows-x86_64.zip` (116 MB). There is also a `-pgo` variant.
- Regex: `^orchid-v[\d.]+-windows-x86_64\.zip$`

### Audit
- **Provenance:** `github-actions[bot]` uploaded the assets. Run `42272969054` (`release-binaries`, workflow_dispatch on `main` by MythosOfs, head `e6bbb9a`) succeeded at 18:41, and the release went up at 19:08. The exe was built under `D:\a\Orchid\Orchid\…`. The zip's SHA-256 (`f77ed691…421f`) equals GitHub's digest. **Matches CI.**
- **Signature and DLLs:** 2 unsigned exes (`orchid.exe`, `eden-cli.exe`). 32 Qt files signed by The Qt Company and 4 files signed by Microsoft. It also ships a `licenses\` folder.
- **Strings:** Lichii's set without the art search. It adds `api.github.com` with `/repos/{}/releases?per_page=50`, `/commits?sha=` and `compare`, used by the update checker and the "what changed" view, plus the inherited Eden links.
- **Updater:** the same Eden/Citra-derived dialog. It asks first, saves wherever you choose, doesn't hash-check and doesn't self-install. There is also a "Help > Report a Crash on GitHub" helper that opens a pre-filled issue in the browser. Turn `check_for_updates` off.
- **Telemetry and runtime downloads:** none found. No firmware or key fetches.
- **Defender:** no threats (`<scratchpad>\audit-orchid-s2`).
- **Verdict: Low–medium.** The build is CI-proven and clean. The rating is held back because it is a one-person project of a few days, and the exe is unsigned.

### Setup
- Exe `orchid.exe`. Without `user\` it uses **`%APPDATA%\eden`** (`EDEN_DIR "eden"`), shared with Lichii and Eden, so the entry creates `user\`.
- Keys, firmware, games folder and CLI are the same as Lichii: `orchid.exe -f -g "<path>\exefs\main"`.
- Orchid-only options: `EDEN_NX2_OOT_VISUAL_WORKAROUND=0` disables its OoT fog and exposure hack, and the per-game "Lock to 30 FPS" option applies to DK Bananza.

---

## Not audited (ranked lower)

| Project | Host | Release API | Windows asset | Notes |
|---|---|---|---|---|
| eden-nx2 (Takoroka) | Forgejo `https://git.eden-emu.dev`, `Takoroka/eden-nx2` | `https://git.eden-emu.dev/api/v1/repos/Takoroka/eden-nx2/releases` (works; Gitea-compatible) | `Eden-Windows-nx2-2026-10-29-amd64-msvc-standard.zip` | One prerelease (29 Oct), built locally ("built the way Eden's CI builds"). Boots MKW and DK Bananza with missing meshes. Windows only. Superseded by its forks. |
| PokeDinner (Franseven) | Forgejo `https://git.eden-emu.dev`, `Franseven/PokeDinner-a-Eglantine-Fork` | `…/api/v1/repos/Franseven/PokeDinner-a-Eglantine-Fork/releases` | per tag | Per-game fixes (Splatoon Raiders, Pokopia, DK, initial OoT). Latest 2.7.7 is labelled broken. Asks for a 32 GB pagefile. |
| Droplet (seighttt) | GitLab `https://gitlab.com/seighttt/droplet` | `https://gitlab.com/api/v4/projects/seighttt%2Fdroplet/releases` | v0.1.1 only (v0.1.2 has no binary) | Private online servers (Reservoir) for MKW and Splatoon. Loads decrypted folders and NRO/NSO only. Declared AI-assisted. |
| Frizti/Lichii | GitHub | GitHub | `Lichii-Frizti-v2-Windows-x64.zip` | OoT fork. Assets hand-uploaded by Frizti, issues disabled. Its performance ports are already in Lichii build-88. |
| Kradnah/Firefly | GitHub | GitHub | `firefly-windows-x86_64.zip` | OoT-focused Lichii fork, CI-built, one fork. Kradnah also contributes OoT shader work to Lichii. |
| SmileyTatsu/Eglantine | GitHub (fork) | GitHub | `eglantine-windows-x86_64.zip` | MKW specialist (build-18), small. |
| oboromi / Pound / Voland | GitHub | – | – | From scratch, no commercial game boots. |

Avoid the look-alike download sites that rank high in search results, such as "lichiiemulator.com" and "eglantineemulator.com". They aren't the projects. Repacks are the main malware vector in this scene, so use only the GitHub releases above.

## What's unverified
- Nothing was run, so FPS figures and game lists come from READMEs, release notes and community reports.
- I didn't confirm whether Switch 2 loose dumps need `prod.keys` or firmware in current builds. The eden-nx2 notes say no.
- The ns2jb dump procedure: no primary write-up was read.
- Whether the Eglantine build's update checker is active.
- Whether loose `exefs\` dumps appear in the game list when the games folder is scanned, or only through Load File and NUP.
- Where portable mode reads its user `nx2_switches.txt` from (`user\config\` is assumed).
- Whether the launcher's first-Play `cmd /c mkdir` setup step shows a console window.
