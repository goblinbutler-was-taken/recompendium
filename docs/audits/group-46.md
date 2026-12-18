# Group 46 audit: Radar Wants (nightly run, 2026-12-18)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| SSX 3 (ssx3-decomp) | **low-medium** | add (`ssx3`) | Two-month-old, agent-assisted MIT Rust port of SSX 3 whose release is only a CI-built, unsigned build launcher (no attestation, Defender clean); it compiles the game on your PC from your US SLUS-20772 disc with a Rust/MSVC toolchain you install yourself, so no game code ships. It checks GitHub at every start with no off switch, updates itself only on a click (SHA-256 checked), and fetches the tag's source without a hash when you click Update and build. |
| Grand Theft Auto VI (VODKA) | **medium** | not added | Not a port but an Xbox Series compatibility layer for GTA VI forked from the DMCA'd VIctory (kept out since group 38), from a 12-day-old repo with 13.8k stars whose hand-uploaded, unsigned builds have no CI or attestation, whose launcher updater (asks first, checked only against the same release's SHA256SUMS, with a non-GitHub mirror) has no Windows off switch, and which needs a decrypted Xbox Series game folder Recompendium can't hand over; Defender clean. [group-46](group-46.md) |
| Super Mario Galaxy 2 (FaceShip) | **low-medium** | held | Six-day-old GPL Rust static recomp of the US Wii disc (SB4E01) with no game code shipped and hash- or signature-checked downloads, but the only Windows asset is a hand-uploaded, unsigned, unattested setup exe that installs Rust and Microsoft's C++ Build Tools (about 5 GB) and compiles the game on your PC; held until there is a Windows zip Recompendium can extract. |

---

## ssx3: andersfischernielsen/ssx3-decomp v0.1.168 (SSX 3, PS2)

**Verdict: low-medium. Add as `ssx3`.** It isn't in the catalog yet. The only other SSX entry is `ssx`, the 2012 Xbox 360 game, which is a different game. The release is a small build launcher, not the game. It downloads the tagged source and compiles the game on your PC from your own US disc, so nothing from EA ships. The code is clean and CI-built. It is low-medium rather than low because the project is two months old, heavily agent-assisted and unsigned, has no attestation, and the build runs source fetched at run time that isn't pinned to a hash.

- **Who:**
  - andersfischernielsen: an account from 2013 with 79 public repositories and 34 followers.
  - The repository was created 2026-10-15. It has 73 stars, 8 forks, 1,175 commits on `main` and an MIT licence.
  - Contributors: the author (961 commits), brad-richardson (147), four others with 1 to 3 commits each, and the github-actions and renovate bots.
  - `AGENTS.md` holds instructions for coding agents, and PRs get Copilot code review. Development is plainly agent-assisted, though the README doesn't say so.
  - The README says the C++ decompilation DevvyDont/ssx3 was used as a reading aid. The project is listed on PlayPorted.
- **Releases:**
  - Every push to `main` becomes a patch release (`release.yml`). There are 168 tags so far, and up to four came out on 2026-12-18 alone.
  - All assets of the last eight releases were uploaded by `github-actions[bot]`. The Release run on `main` (07:51) succeeded just before v0.1.168 was published (07:54).
  - The asset is `SSX3-Launcher-windows-x64.exe`, 44,740,608 bytes, SHA-256 `0604a372…b5733f`, equal to GitHub's digest.
  - `gh attestation verify` returned 404 (no attestation). The exe is unsigned.
  - All releases are full releases, none prereleases. The Windows asset name never changes.
- **Package:**
  - One bare exe: the launcher (Rust, Rune UI toolkit, x64 GUI). It is not an installer. 7-Zip sees a plain PE with only icon resources.
  - Defender: no threats.
  - It bundles no third-party tools and no toolchain. Rust (rustup) and the MSVC build tools must already be installed, and the launcher only links to rustup.rs.
  - CI runs the launcher with `--smoke-test` before uploading it.
- **Game code or assets:**
  - None in the package. The launcher's art is its own drawing (a three-peaked mountain). The only embedded file is its own icon.
  - The game is built locally by `cargo bundle --iso <your disc>` into `%LOCALAPPDATA%\ssx3-launcher\0` or `\1`. That standalone exe holds recompiled and ported game code plus the disc's data, but it never enters the game folder or a release.
  - A `no-game-material.yml` workflow guards the repository. `archive` stays at its default.
- **Network:**
  - The launcher imports WS2_32 and uses `ureq` with rustls. The URLs are `api.github.com/repos/andersfischernielsen/ssx3-decomp/releases/latest`, `codeload.github.com` and `github.com/.../releases/download/`.
  - **Every start** it reads the latest release from the GitHub API. This is read-only, and no env var or flag turns it off.
  - **Update launcher** runs only on a click. It downloads the launcher asset only from this repo's own release URL, checks it against GitHub's published SHA-256 (it refuses without a digest), swaps the exe in place (the old one becomes `.old`) and restarts.
  - **Update and build** also runs only on a click. It downloads the latest tag's source tarball from codeload (TLS only, no hash; links and paths outside the folder are refused) and runs `cargo bundle`. That executes the project's build scripts and fetches crates through cargo (Cargo.lock is pinned and run with `--locked` in CI).
  - **Play** starts the last successful build with its working folder in the launcher's data folder.
  - The game crates have no HTTP or socket crate. There is no telemetry.
  - The strings also show `RegCreateKeyExW`/`RegSetValueExW` and `Software\Classes`, plus ShellExecute. The launcher's own source has no registry code, so these most likely come from the Rune toolkit (see Couldn't verify). `CreateProcessW` is used to run cargo/rustc and the game. Nothing asks for admin and nothing installs a service.
- **Saves and settings:**
  - Launcher data goes in `%LOCALAPPDATA%\ssx3-launcher`: `disc-path`, `installed`, `build.log`, `build.lock`, the two build slots `0\` and `1\`, and a temporary source folder while building.
  - A failed rebuild keeps the previous playable build. Allow about 7 GB plus room for a second bundle.
  - The standalone game keeps `ssx3-mc0.ps2` (memory card) and `ssx3-settings.cfg` (F10 overlay) in `%APPDATA%\SSX3`. `SSX3_MEMCARD` and the other `SSX3_*` env vars override single options.
  - Nothing is written beside the launcher exe except the `.old` file left by its self-update.
- **Dump needed:**
  - SSX 3 (USA), PS2, `SLUS-20772`, Redump "SSX 3 (USA)", as an .iso (about 3 GB). Other regions are refused.
  - The setup checks that `SLUS_207.72` on the disc has SHA-256 `1b49d05ca2793922180851b9e1ce9ae2291d61a7863565ac4e71f12e967af7bc`.
  - The launcher takes the disc from its saved `disc-path`, else `SSX3_ISO`, else `SSX 3 (USA).iso` in its data folder. The entry hands it over as `SSX3_ISO=%ROM%`, which works until the user picks a disc in the launcher.
  - The disc is only read during builds. Play works without it.
- **First run:** install Rust stable with rustup and the MSVC C++ build tools yourself. Then open the launcher, check the disc and click **Update and build**. The first build compiles a lot of code (a long wait), then **Play**.

**Couldn't verify:**
- what the Rune toolkit (git dependency, commit `551fe4e`) writes under `Software\Classes`, or why it uses ShellExecute; its source isn't in the folder;
- that the CI exe is byte-identical to the tag's source (no attestation, no rebuild);
- that a local build succeeds on Windows with a current toolchain;
- gameplay;
- that Recompendium's PS2 ID reader finds `SLUS-20772` in the image.

---

## vodka: skuza-oss/vodka v0.7.7 (Grand Theft Auto VI, Xbox Series)

**Verdict: medium. Not added.** This isn't a port or a recompilation. It is a compatibility layer that runs the Xbox Series build of GTA VI from a game folder you supply. It is a fork of VIctory, by way of larp/CNF-larp and LarpCity. Take-Two DMCA'd VIctory, and the catalog has kept it and its forks out since group 38 (VIctory-NVIDIA, VIctory_sm86) and group 39 (CGBJ). On top of that the account and repository are very young but hugely popular, and the builds are hand-uploaded and unsigned with no CI or attestation.

- **Who:** skuza-oss is an account created 2026-10-17, with 5 public repos and 853 followers. The repository was created 2026-12-06, and in 12 days it has 13,785 stars and 1,613 forks. 354 commits are on `main`, mostly by `skuzadev` (161) and `skuza-oss` (140), with 7 small contributors. The licence is GPL-3.0. `CLAUDE.md`/`AGENTS.md` and an `agent-checks.yml` workflow show AI-agent-assisted development. Its own README admits no AI use, but it doesn't deny any either. The community is on Fluxer and donations go to Ko-fi. An "Anti-malware comment guard" workflow locks spam comments on issues, which points to a repo targeted by malware-link spam.
- **Releases:** 8 tags in 5 days (v0.7.0 on 2026-12-12 to v0.7.7 on 2026-12-17). Every asset was uploaded by hand by `skuza-oss`. No workflow builds or publishes releases: `check.yml`, `linux.yml` and `agent-checks.yml` only test. There is no attestation (`gh attestation verify` returned 404). Each release has `SHA256SUMS.txt`, `VODKA-Setup.exe`, `vodka-win64.zip` and sometimes a Linux tarball. The v0.7.7 zip has about 245,000 downloads.
- **Package:** `vodka-win64.zip`, 24,205,186 bytes, SHA-256 `33adef9b…10961971`, equal to GitHub's digest. It holds 196 files with no top-level folder:
  - `vodka.exe` (36.6 MB, the runtime) and `vodka-launcher.exe` (18.7 MB, Tauri/WebView2 launcher), both unsigned;
  - `shader-replace\` (about 180 replacement DXIL shaders plus layout files);
  - `scripts\get-runtimes.ps1`, `linux\*.sh`, licences, README and CHANGELOG.

  No third-party DLLs ship. Defender scanned both exes one at a time and found no threats.
- **Game code or assets:** the README says none of the game's files, code or assets are included. The replacement shaders are "hand-written or adapted from the layer's own shader translation output", so they are derived from the game's shaders. Not relevant here because nothing is added. If it ever were, it would need `archive: false`.
- **Network:**
  - **Launcher self-updater.** `updater.rs` checks `api.github.com/repos/skuza-oss/vodka/releases` and falls back to a non-GitHub mirror, `git.gtahub.st/skuza/vodka`. It installs only after an "Update & Restart" click. It checks the download's size and SHA-256 against `SHA256SUMS.txt` from the same release, so the same uploader vouches for both, and nothing is signed. On Windows the check is hard-coded to `automatic`. I found no env var or flag that turns it off (only the Linux build is `manual`). It also offers "previous versions" rollback the same way.
  - **Runtime downloads.** "Get Runtimes" and `get-runtimes.ps1` download Agility SDK, DLSS, Streamline, FSR, XeSS and SDL3 from their vendors, and hash-pin them. They also download unofficial DLLs from third-party GitHub accounts: `dashdogy/MFG-Unlocker`, `ShyVortex/dlss-unlocked` (unsigned "openNR"), `sdli1995/dlssg_for_sm86`, and `skuza-oss/vodka-runtimes`. All of these are SHA-256 pinned.
  - **Inside the game.** `vodka.exe` hooks the game's Winsock/WinHTTP calls and blocks them ("HTTP connection blocked", "connect blocked", "bind narrowed to loopback").
  - **No telemetry found.**
- **Admin and system changes:** the launcher's "PC Setup" page can change the pagefile and GPU scheduling through `powershell.exe Start-Process -Verb RunAs`, which shows an admin prompt. It also writes `HKCU\Software\Microsoft\DirectX\UserGpuPreferences` and an NVIDIA driver profile. It can import saves from LarpCity. It loads any `.dll`/`.asi` placed in `mods\`.
- **Saves and settings:** data and cache go to `%LOCALAPPDATA%\larp\data` and `%LOCALAPPDATA%\larp\cache`, or `data\`/`cache\` beside `vodka.exe` if those exist. `vodka-portable.txt` keeps launcher settings beside the exe. `LARP_DATA_DIR` and `LARP_CACHE_DIR` override the locations. Logs are `launcher.log` and `crashes.log`.
- **Dump needed:** an installed Xbox Series copy of GTA VI as a folder (`game_scarlett_master.exe` plus `.rpf` archives). First-person FOV needs build 1.0.2.1. That isn't a dump Recompendium can find or hand over: `identifyDir` has no Xbox Series type, and no region applies. Getting this folder off a retail console isn't possible for most owners.
- **Red flags:** no text in the project tried to instruct the auditor. The red flags are:
  - the DMCA'd lineage;
  - star and fork counts that don't fit a 12-day-old repo from a 2-month-old account;
  - an update path that falls back to a non-GitHub host;
  - hand-uploaded, unsigned builds.

**Couldn't verify:**
- that the hand-uploaded exes match the v0.7.7 source (no CI build, no attestation);
- who runs `git.gtahub.st`, and what it would serve;
- whether the pinned third-party DLLs (MFG-Unlocker, openNR, dlssg_for_sm86) are safe;
- whether the star counts are organic;
- gameplay.

---

## faceship: tangerineturtle1/Faceship v1.0.1 (Super Mario Galaxy 2, Wii)

**Verdict: low-medium. Held.** The source looks clean, and every download it makes is checked. But the only Windows release is a bare setup exe. It installs Rust and Microsoft's C++ Build Tools (about 5 GB), then compiles the game on your PC. Recompendium can't install that as a zip. The Windows exe is also hand-uploaded and unsigned, with no CI build.

- **Who:** tangerineturtle1, an account from 2024-08 with 5 public repositories and 325 followers. The repository was created 2026-12-12, six days before this audit. It has 372 stars, 17 forks, 250 commits on `main` and a GPL-3.0 licence. There are three contributors: epicmeme546 (136 commits), tangerineturtle1 (113) and adriadam10 (1, the Linux AMD driver workaround). No AI-assisted disclosure was found in the README or source. 250 commits in six days is a very fast pace. v1.0.0 shipped as "Starship" and v1.0.1 renamed the programs to FaceShip.
- **Releases:** two releases, v1.0.0 (2026-12-16) and v1.0.1 (2026-12-18), neither a prerelease. In v1.0.1 every asset was uploaded by hand by `tangerineturtle1`: Windows exe, Linux binary, macOS zip and `SHA256SUMS.txt`. In v1.0.0 only the macOS binary and SHA256SUMS were uploaded by `github-actions[bot]`. The repository has only two workflows, a macOS setup build and a Linux toolchain trial. Neither builds the Windows exe, and no run was on the v1.0.1 tag. There is no attestation (404). The downloaded exe matches GitHub's digest. It isn't signed (the README says so).
- **Package:** `FaceShip-Setup-v1.0.1-windows-x64.exe`, 17,480,704 bytes, SHA-256 `adee9373…eae111c`. It is one x64 GUI program with no archive inside, only PE sections and icons. It is the `sb4` tool with the release's source embedded. It unpacks that source into a `FaceShip` folder, extracts your disc, recompiles the game's PowerPC code to Rust, and builds `sb4-launcher.exe` and `sb4-game.exe` with cargo. Defender found no threats. No third-party program ships inside it. Downloaded parts are listed under Network.
- **Game code or assets:** none in the release. The game's code is generated on your PC from your disc. The launcher's look and sound are read from your game files at run time. The HD pack is also built locally. Since nothing from the game ships, `archive` could stay at its default.
- **Network:** the setup exe imports `ws2_32` and uses rustls. It contacts these hosts:
  - `static.rust-lang.org` for `rustup-init`. It asks first and checks the SHA-256 that rust-lang.org publishes.
  - winget, or `aka.ms/vs/17/release/vs_BuildTools.exe`. Microsoft's installer runs only after `Get-AuthenticodeSignature` confirms Microsoft's signature. This is a system-wide install of about 5 GB.
  - crates.io (through cargo and `Cargo.lock`) during the build.
  - Optional parts, each checked against a pinned SHA-1 or SHA-256:
    - SDL 3.4.22 from libsdl-org's GitHub release;
    - the AMD FSR, Intel XeSS and NVIDIA Streamline kits from their makers' GitHub releases (the DLSS DLLs are also checked with WinVerifyTrust before loading);
    - the HD-pack upscaling models from GitHub.

  Setup runs PowerShell to make Desktop and Start menu shortcuts (`--no-shortcuts` turns this off). It starts the launcher at the end (`--no-start` turns this off). The launcher's updater works only in a git checkout: it runs `git fetch` and rebuilds after you click. A setup-made copy just says to run a newer setup. No telemetry was found. With DLSS on, NVIDIA's driver updater contacts NVIDIA (the README discloses this). No text in the project tries to instruct the auditor.
- **Saves and settings:** settings are in `%APPDATA%\sb4-recomp`, along with `setup-folder.txt` and `texture-dump\`. Saves are in `game\nand` inside the FaceShip folder. The setup log is `setup-log.txt` there. The HD pack and kit choices go in `hd\`. Crash reports are kept, but their folder wasn't traced.
- **Dump needed:** the USA Wii disc, game ID `SB4E01`. WIA or RVZ images need nothing else. ISO, WBFS and CISO images also need the Wii common key as a file. A Dolphin-extracted folder works too. The README names no update version or SHA-1.
- **What would change the decision:** a Windows zip or 7z that Recompendium can extract and run setup from inside. Alternatively, a portable build mode that doesn't install the Build Tools system-wide. Even then, the first run needs Rust, the MSVC tools and roughly 15 minutes of compiling.

**Couldn't verify:** that the hand-built exe matches tag commit `4390a82` (no CI build, no attestation); that the embedded source equals the `src` tree; the crash report path; gameplay. Nothing was run.
