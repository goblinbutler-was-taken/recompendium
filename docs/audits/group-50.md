# Group 50 audit: Radar Wants (nightly run, 2026-12-25)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Tomodachi Life: Living the Dream (TomodachiLife-recomp) | **medium** | not added | Hand-uploaded, unsigned, no CI; every INSTALL first downloads the unreleased main branch from GitHub with no hash check, overwrites its own scripts and sources and runs them, and the launcher gives no way to turn that off. |
| Halo 2 (Halo 2 Decompiled) | **low-medium** | add (`halo2`) | Three-month-old, mostly AI-agent-built GPL port compiled from a complete byte-matching decompilation of the US 2004 Xbox disc (archive: false, takedown risk). The 32-bit Windows test builds are hand-uploaded prereleases, unsigned and unattested, with self-built FFmpeg Bink DLLs; the zip matches GitHub's digest and Defender found nothing. The only network use is LAN System Link (UDP 31000-31006, firewall prompt at first start), with no updater or telemetry; it copies your disc image to %LOCALAPPDATA%\halo2-port once. |
| Dead or Alive 3 (DOA3 Recomp) | **low-medium** | add (`doa3`) | Single-author xboxrecomp port of the US Xbox disc (title 54430001), built and uploaded by GitHub Actions on every push; the zip matches GitHub's digest and Defender found nothing, but it is unsigned with no attestation and no licence file (MIT claimed). The exe holds the game's translated code (archive: false). Its Check for Updates button swaps the exe with no hash check and no off switch. Online play (STUN, UPnP, direct UDP) runs only when you host or join. The disc image is picked in the game's own first-run window. |

---

## tomodachi-life: josiahg2502-glitch/TomodachiLife-recomp v1.0.3 (Tomodachi Life: Living the Dream, Switch)

**Verdict: medium. Not added.** No Tomodachi Life entry is in the catalog. The port itself looks like real work and nothing in it looks malicious. The problem is its installer. The first step of every INSTALL runs `scripts/update.py`. That script downloads the newest commit of the repository's `main` branch, which is not a release and has no hash check. It writes those files over the installed scripts and sources, then runs and compiles them. Nothing asks the player first. The launcher does not pass the `--no-self-update` flag, and no environment variable turns the step off, so Recompendium can't disable it. Under the brief, an updater that runs unverified code without asking is a pass.

- **Who:**
  - The owner, josiahg2502-glitch, has a GitHub account created 2026-10-09 (11 weeks old). It has 18 public repositories and 51 followers.
  - The repository was created 2026-10-29. It has 134 stars, 11 forks, 310 commits (309 by the owner, 1 by PedroLSCabral) and a GPL-3.0 licence. The last push was 2026-11-06.
  - It says it is built on the runtime and tools of Denkishi/ssbu-recomp. Much of the code still uses SSBU names: `SSBU_*` environment variables, `fighter_sdk\`, `ssbu_game.def`, and "Fights are not affected" in the fonts README.
  - The project makes no AI-assisted disclosure. The pace, about 300 commits in 8 days, suggests heavy assistance.
  - No text in the project tries to instruct an auditor.
- **Releases:**
  - Six tags: v0.1.0-beta (2026-10-29, no assets) to v1.0.3 (2026-11-06). The four 1.0.x releases are not prereleases.
  - Every asset was uploaded by hand by `josiahg2502-glitch`. The repository has no workflow files and no Actions runs, and `gh attestation verify` returns 404.
  - Each release has `Tomodachi-Life-PC-Setup.exe` (an installer) and `Tomodachi-Life-PC.zip`.
  - `Tomodachi-Life-PC.zip` is 4,827,612 bytes with SHA-256 `365a9bc5…eeca4019a`, equal to GitHub's digest. It has about 2,600 downloads.
  - Nothing is signed.
- **Package:**
  - It has one top-level folder, `Tomodachi-Life-PC\`, with 299 files. Most are the project's own sources: `runtime\`, `tools\`, `scripts\` and `launcher\`.
  - Four binaries, all unsigned:
    - `Tomodachi Life.exe` and `Tomodachi Life Launcher.exe` (180 KB each) are small starters that only import `CreateProcessW`.
    - `build\work\TomodachiLauncher.exe` (916 KB) is the real launcher and installer.
    - `build\work\SDL3.dll` (2.8 MB) is also unsigned, and its version is not stated.
  - Defender found no threats in the three exes, each scanned on its own.
  - The fonts in `runtime\fonts_open` are yuzu's open-source replacement fonts (Open Sans, Source Sans Pro, YuzuOSSExtension), saved under the console's font file names. Their sources and licences are documented.
  - The game is built on the player's PC, which takes about 40 minutes and 15 GB.
  - INSTALL downloads these, each checked against a SHA-256 fixed in the code:
    - the python.org embeddable Python 3.13.16 and four PyPI wheels;
    - SDL3, Vulkan-Headers and ImGui;
    - LLVM 9, a repackaged zip on the author's `TomodachiLife-recomp-files` repository;
    - a prebuilt runtime `tomodachi-runtime-94537ac2f4.zip` from that same repository;
    - libopus and FFmpeg.
  - The prebuilt runtime and the LLVM repack can't be tied to the source.
  - Without the prebuilt runtime, the installer offers to install the MSVC Build Tools system-wide through `winget`.
- **Game code or assets:** neither the package nor the repository has any. The game's code is translated and compiled from the player's own dump. The README's screenshots are hosted on a separate repository and not shipped. `archive` could stay at its default.
- **Network:**
  - **Self-update (the blocker):** `install.py` step 1 runs `update.py`, which asks `api.github.com` for the tip of `main` and downloads `codeload.github.com/.../zip/<sha>`. It overwrites every changed file outside `build\`, `deps\`, `config\`, `saves\` and `userdata*\`, deletes files the repository dropped, and restarts `install.py` with the new code. The code it fetches is unreleased branch code with only TLS protecting it. It falls back to `curl.exe` when Python's certificate check fails.
  - `install.py --no-self-update` skips the step. `launcher.cpp` `start_install()` never passes it, and no environment variable or settings file switches it off.
  - **Launcher:** it imports `urlmon` (`URLDownloadToFileW`) for the hash-checked bootstrap downloads. When the install is incomplete, it can also open the GitHub releases page in the browser.
  - **Local Play (Mii exchange):** off by default and opt-in in SETTINGS. It uses the project's own UDP protocol on LAN, or Host/Join room codes over the internet. Host mode uses Google's STUN server (`stun.l.google.com:19302`) and a UPnP port mapping, which can be turned off with `online_upnp = off` or `SSBU_ONLINE_UPNP=0`.
  - No telemetry was found.
  - **Other:** INSTALL creates desktop and Start-menu shortcuts (`--no-shortcuts` skips this). It runs no services and makes no registry writes beyond the shortcuts.
- **Saves and settings:** everything is under `build\` in the game folder (or an install location picked in the launcher and remembered in `build_location.txt`):
  - saves in `build\userdata`;
  - settings in `build\config\graphics.ini`, `controllers.ini` and `launcher.ini`;
  - logs in `build\logs` (`launcher_install.log`, `play_*.log`, `tomodachi_play_crash.txt`);
  - mods in `build\mods`.

  Playing 1.0.4 upgrades a 1.0.0 save one way.
- **Dump needed:** *Tomodachi Life: Living the Dream* for Switch:
  - the base game, title `010051F0207B2000`, as `.nsp`, `.nsz` or `.xci`;
  - optionally update 1.0.4 (`010051F0207B2800`, v262144), as `.nsp` or `.nsz`;
  - your `prod.keys`.

  An extracted `exefs\` + `romfs\` folder also works and needs no keys. Firmware is optional, for the console's own fonts. The launcher finds the files and keys itself in Downloads, Desktop, Documents and emulator folders. The project names no region and gives no hashes.

**Couldn't verify:**
- that the hand-built exes, SDL3.dll, the prebuilt runtime zip and the LLVM repack match the tagged source (there is no CI). The `src\` checkout at the tag held only the root files (README, LICENSE, version.txt 1.0.3), so I read the sources inside the zip instead.
- whether the title ID is one worldwide release, or whether a US dump differs.
- what `main` holds now, i.e. what a fresh INSTALL would pull and run.
- the Setup.exe asset, which was not examined.
- gameplay.

**What would change the decision:** a release whose launcher passes `--no-self-update` by default (or an env var Recompendium can set), or a self-update that only takes tagged releases with a published hash and asks first.

---

## halo2: kirklandsig/halo2-decompiled port-test-windows-2026-12-25d (Halo 2, Xbox)

**Verdict: low-medium. Add as `halo2`.** Not in the catalog yet: no other Halo 2 entry. The source is open, the network code is LAN System Link only, and there is no updater or telemetry. The risk comes from provenance. The project is three months old and built mostly by AI agents. Every build is a hand-uploaded, unsigned test build with no attestation. The exe is compiled from a decompilation of Microsoft/Bungie code, so takedown risk is real.

- **Who:** kirklandsig, an account from 2014 with 16 public repositories and 21 followers. The repository was created 2026-10-01. It has 221 stars, 31 forks, 41,306 commits on main and 20 contributors (39,118 commits by the maintainer; the next are coldspear 574 and andrewnakas 544). Licence is GPL-3.0-or-later (CC0 before 2026-10-27), with an extra permission for linking the Xbox SDK libraries. The README says openly that most of the maintainer's work runs in "automated lanes" driven by Claude, Codex and Gemini. LEGAL.md and PROVENANCE.md explain scope and where names came from. Leaked-symbol names from a third-party dataset were found and removed.
- **Releases:** 15 Windows test builds and 7 Android test builds so far, four Windows builds on 2026-12-25 alone. Every release is a prerelease. All assets were uploaded by hand by `kirklandsig`. No workflow builds or publishes releases: the three workflows are Python tests, a decomp.dev report and the site. `gh attestation verify` returned 404 (no attestation). The zip `halo2-port-windows-x86-2026-12-25d.zip` is 4,006,666 bytes, SHA-256 `90558205…b0b1b6`, equal to GitHub's digest. `built-from.txt` names commit `aadb4ead`, the release's target, and gives a byte-for-byte rebuild command (clang 18 on Ubuntu). Not reproduced. Tags mix Windows and Android builds, so the entry tracks `^port-test-windows-` tags only.
- **Package:** one top folder `halo2-port-windows\` with 15 files:
  - `halo2-port.exe` (7.1 MB, the game) and `check-pc.exe` (366 KB, a diagnostic). Both are unsigned, and Defender scanned each one on its own with no threats found. Their SHA-256s match the ones in `built-from.txt`.
  - `avcodec-62.dll` and `avutil-60.dll`, unsigned. `film-decoder.txt` says they were built by the author from FFmpeg 8.1.4 (LGPL) with only the Bink decoders enabled and `--disable-network`. The tarball is attached to each release (SHA-256 `8155bdaf…0f04bac`). Their strings show nothing beyond FFmpeg's own.
  - `play.cmd` (starts the exe and keeps the console open; skips its `pause` when `RECOMPLAUNCHER` is set), `make-report.cmd` (runs `check-pc.exe --report`), the readme, licences, `version.txt`, `by-hand.txt` (a tester checklist), `what-to-try.txt`.
  - `recomplauncher.json`: a manifest for a different launcher. It was read as data and ignored. It holds no instructions to auditors.
  - It is a **32-bit (x86) build**. It needs 64-bit Windows 10 or later and a Vulkan driver with 32-bit support (current GPU drivers include one). This is the same case as `soldieroffortune` (a win32 zip).
- **Game code or assets:** no game data ships (no maps, XBE, films or art). The exe is the project's matching decompilation (all 11,326 game functions and Havok's 1,436, which compile to the retail bytes) built for the PC, so it holds the game's code in decompiled form. Set **`archive: false`**.
- **Network:** `halo2-port.exe` imports ws2_32 and iphlpapi for System Link only, using UDP ports 31000 to 31006 (31100 to 31106 for a second copy). The transport starts with the game, so Windows Firewall asks at the first start. It does not replace the online service ("nobody signs in, no matchmaking"). `PORT_ONLINE_ADDRESS = off` in settings.txt turns the network off. The only URL in the binaries is the testers' issue on GitHub, printed as text. There is no update check, telemetry or upload. `report.txt` is written locally for the user to send by hand. `CreateProcessW` is used only to restart the exe itself (to hold a single instance), by the launcher part to run the game process, and by `check-pc.exe` to test-start the game. The source has no `RegSetValue`/`RegCreateKey`. `check-pc.exe` reads the Controlled Folder Access and microphone-consent keys to diagnose problems. No admin and no services. Nothing to set in `env`.
- **Saves and settings:** everything goes to `%LOCALAPPDATA%\halo2-port`:
  - `u\` holds profiles and saved games;
  - `z\` and `n\` hold settings, checkpoints and 1.5 GB of map caches;
  - `d\` holds the files copied from a disc image (about 4.5 GB);
  - `settings.txt` and `data-folder.txt` (the remembered copy of the game) are there too.
  
  `HALO2_PORT_ROOT`, or a `drives` folder beside the exe, moves all of this. `log.txt`, `log-before.txt`, `pc-check.txt` and `report.txt` go beside the exe. A new build finds the old data by itself.
- **Dump needed:** Halo 2 for the original Xbox, the 2004 retail disc with no title update, as a disc image (`.iso`, full disc or game partition only; not CSO/CCI/CHD) or as an extracted folder (`maps\`, `default.xbe`, `bink\`).
  - The port loads map build 02.09.27.09809 only, and checks each map's checksum.
  - The project's target `default.xbe` has SHA-256 `03215919bb7163259257d361f4c7bf802a7ab12aa85e2689436369b5c427935d`. No region is named. The game region setting defaults to 1 (North America), so the US disc is the expected one.
  - At the first start the exe takes the image as its argument (or asks), copies the files into `%LOCALAPPDATA%\halo2-port\d` and remembers it in `data-folder.txt`. After that the image isn't needed.
  - The entry hands it over with `provide.args: ["%ROM%"]` until `data-folder.txt` exists.

**Couldn't verify:**
- that the hand-built exe and FFmpeg DLLs come from commit `aadb4ead` and the stated tarball (nothing was rebuilt; no CI);
- that the US disc's `default.xbe` is the project's target hash;
- that Recompendium expands `%LOCALAPPDATA%` in `provide.unless` (if it doesn't, the image is handed over at every start, and the port re-checks it but keeps whole files);
- that the `halo 2` name fallback never picks another dump, such as a Halo 2 map-pack disc;
- gameplay. The README says the first seven campaign levels were finished on easy and the last eight were run only with test help.

---

## doa3: parkerallan/doa3-recomp v1.0.7 (Dead or Alive 3, Xbox)

**Verdict: low-medium. Add as `doa3`.** It isn't in the catalog yet (no other Dead or Alive entry). GitHub Actions builds and uploads every release, and nothing in the code looks malicious. It is low-medium rather than low for four reasons: there is no attestation or signature, the repository has no licence file, the in-game "Check for Updates" button swaps the exe with no hash check, and the exe holds the game's translated code.

- **Who:**
  - parkerallan: an account from 2021-03 with 20 public repositories and 13 followers.
  - The repository was created 2026-07-06. It has 133 stars, 4 forks and 84 commits on `master`, all by parkerallan, the only contributor. Last push 2026-10-24.
  - **No licence file.** The README says "Project code is MIT, following xboxrecomp", but GitHub shows no licence.
  - It is built on sp00nz's xboxrecomp toolkit (vendored under `xboxrecomp/`), whose README says it was "Built with Claude Code". The DOA3 repository makes no AI disclosure of its own.
  - Nothing in the README, the source or the strings tries to instruct the auditor.
- **Releases:**
  - Seven releases, v1.0.1 (2026-10-05) to v1.0.7 (2026-10-24). None is a prerelease.
  - Every release and asset was created by `github-actions[bot]`. `release.yml` runs on each push to `master` on `windows-latest`: it configures with CMake, builds with MSVC, zips only `DOA3.exe` (it fails if anything else got staged), then runs `gh release create` on the pushed commit. The tag is `v<CMake version>.<run number>`.
  - `facts/runs.json` has one successful "Release" run a few minutes before each publish time. The only third-party action is `actions/checkout@v4`.
  - `gh attestation verify` returned 404: there is no attestation. Unsigned.
  - About 5,270 downloads of v1.0.7.
- **Package:**
  - `DOA3-v1.0.7-win64.zip`: 8,222,510 bytes, SHA-256 `4d749122…a6fd4e68`, equal to GitHub's digest.
  - It holds one file, `DOA3.exe`: 23,836,160 bytes, SHA-256 `b01205e1…7001ffe9b`, not signed. Defender found no threats.
  - No DLLs are bundled. The exe imports `MSVCP140`/`VCRUNTIME140`/`VCRUNTIME140_1`, so it needs the Visual C++ 2015–2022 x64 runtime. It also uses `D3DCOMPILER_47`, `d3d11`, XInput, DirectInput 8 and XAudio 2.9, all system DLLs.
  - The following are compiled in from `third_party/`: Dear ImGui, miniz, miniupnpc, and GekkoNet (rollback netcode, with asio).
- **Game code or assets:**
  - The exe is xboxrecomp's x86-to-C translation of the USA `default.xbe` (`src/game/recomp/gen/recomp_*.c`, plus hand-written `recomp_manual.c`), compiled in. So **`archive: false`**.
  - No game data ships. `release.yml` refuses to publish anything but the exe. The README's two images are hosted on GitHub, not in the package.
- **Network:** `WINHTTP`, `WS2_32` and `IPHLPAPI`. The UPnP SOAP strings come from miniupnpc. No telemetry, no registry writes, no services, no admin.
  - **Check for Updates** (Esc menu, `src/ui/doa3_ui.cpp`):
    - It runs only when the button is clicked. Nothing checks at start.
    - It reads `api.github.com/repos/parkerallan/doa3-recomp/releases/latest` over HTTPS. If the tag is higher, it downloads the first `.zip` asset into memory and extracts `DOA3.exe` with miniz.
    - It then renames the running exe to `DOA3.exe.old` and puts the new one in its place. The old file is deleted at the next start.
    - **No hash or signature check.** There is no env var or flag to turn it off. Recompendium should do the updates, and the notes say not to click the button.
  - **Online play** (Esc > Online, `src/online/`):
    - It only runs when you click Host or enter a join code.
    - It opens one UDP socket (port set in `[Online]` of `doa3_settings.ini`).
    - It asks public STUN servers for the public address: `stun.l.google.com`, `stun1`/`stun2.l.google.com` and `stun.cloudflare.com`.
    - When hosting, it also tries a UPnP port mapping on the router.
    - Players swap 8-character join codes that hold their public and LAN addresses, then connect directly (GekkoNet lockstep). There is no lobby or relay server.
  - `ShellExecuteW` is ImGui's default open-link handler. The source has no `CreateProcess`.
  - Debug env vars (`DOA3_*`, `XBOX_LOG_LEVEL`) only change tracing and rendering. None of them touches the network.
- **Saves and settings:**
  - Game saves go to `%LOCALAPPDATA%\DeadOrAlive3`: `TitleData\`, `UserData\` and `Cache\`, plus a `TitleData_netplay` copy used during online matches.
  - Next to the exe: `doa3_settings.ini` (video, logging, movies, online) and `doa3_input.ini` (controller mapping).
  - The extracted disc goes to `assets\`, also next to the exe.
  - Logging is off by default. When it is turned on in the Esc menu, it writes `doa3_log.txt` and `xbox_kernel.log` beside the exe.
  - `assets`, both ini files and `DOA3.exe.old` aren't in the zip. `assets` and the ini files go in `preserve` to be safe.
- **First run:**
  - With no `assets\`, the exe shows a setup window. You pick (or drag on) the disc image and click Add.
  - It checks the image, then extracts every disc file into `assets\` (about 4 GB). The files go to `assets.extracting` first and are size-checked before they are moved over.
  - An "Extract without FMVs" box leaves out the `.sfd` movies.
  - `main()` ignores `argv`, so Recompendium can't hand the image over. The `roms[]` entry only finds and labels the dump.
- **Dump needed:**
  - Dead or Alive 3 (USA) (En,Ja) for the original Xbox, as an `.xiso`, `.xiso.iso` or full redump `.iso` (XGD1 partition offset probed).
  - `xiso_extract.c` checks `default.xbe`: title ID `54430001` (TC-001), USA region, 3,928,064 bytes, and a fixed FNV-1a-64 hash `A2F3BDCB2A5B02D4`.
  - It refuses the European (Microsoft MS-045), Japanese and Korean discs and any modified xbe. A Japan build exists in the source but isn't released.
  - No SHA-1 of the whole image is stated.
- **Couldn't verify:**
  - that `DOA3.exe` is exactly what the CI run built (there is no attestation, and the run's logs weren't fetched);
  - gameplay and online play;
  - that a redump `.iso` (rather than an `.xiso`) passes the partition probe, which the source supports but wasn't run;
  - the licence (MIT is claimed but no licence file exists).
