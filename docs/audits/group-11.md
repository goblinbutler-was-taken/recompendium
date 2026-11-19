# Group 11 audit: bluedragon, forzahorizon, bt3, gt4

Static analysis only (2026-10-27). Nothing downloaded was run. Archives were listed and extracted with Windows `tar.exe`. Each game's downloads are in `<scratchpad>\audit-<slug>\`.

## What applies to all four

- **Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on each audit folder (downloads plus extracted files): **no threats** in any of the four.
- **Tooling.** `<scratchpad>\scripts\pe-imports.mjs` (imports) and `dino-strings.mjs` (URLs, domains, IPs, keywords). I also wrote a read-only .NET single-file bundle lister, `<scratchpad>\g11-scripts\netbundle.mjs`.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| bluedragon | **Low** | GitHub Actions (hosted); CI artifact byte-identical to the asset | exes unsigned; Microsoft DXC/D3D12 DLLs signed | update.reblue.dev manifest only | on by default, **asks first**, SHA-256 from the manifest | yes |
| forzahorizon | **Low** | GitHub Actions (hosted); CI artifact byte-identical; source payload equals the tag | launcher unsigned; 224/226 bundled .NET DLLs Microsoft-signed | api.github.com, pinned toolchain downloads | asks first, GitHub SHA-256 digest | yes |
| bt3 | **Low** | GitHub Actions (hosted); CI artifact byte-identical | unsigned; SDL3.dll byte-identical to the official 3.4.12 mingw build | api.github.com; matchmaking/STUN only when you go online | asks first, SHA-256 **and Ed25519 signature** | yes |
| gt4 | **Medium** (provenance) | **moesuito by hand**, no CI at all | everything unsigned, installer too | api.github.com; downloads a second hand-built binary (gt4-gs) | on; silent elevated install on the installer channel | **no** |

None of the four shows signs of malware: no stealers, persistence beyond what is described below, miners, encoded payloads, webhooks, pastebin/telegram strings or unknown hosts.

---

## 1. bluedragon: zolaware/reblue v1.3.1

**Verdict: low risk. Add it.**

**Provenance**
- The owner is the org `zolaware` (created 2026-03-25). Lead `tomcl7` is a 2012 account. Contributors: tomcl7 183, Graine25 6, RC0ld 5, GABRIELNNK 1. BSD-3-Clause. Created 2026-02-07, 862 stars, 195 commits.
- Tag v1.3.1 is commit `85aae686` ("bump v1.3.1"). The Release run 37321044275 (push of the tag, actor tomcl7) built on **GitHub-hosted** windows-latest and ubuntu runners. The publish job attached the assets as `github-actions[bot]`.
- **The run's `reblue-win-amd64` artifact (still downloadable) contains `reblue-1.3.1-win-amd64.zip` with SHA-256 `bf638798…`, byte-identical to the release asset and to its GitHub digest.**
- **Not fully reproducible.** CI clones the private `zolaware/reblue-assets` repo with a secret token (it holds the game's `default.xex`). The codegen runs against it on the runner, so the recompiled code is never public. Same situation as the other ReXGlue ports.
- Newer builds exist only as nightly prereleases (`nightly-v1.3.1-…`, 2026-10-09). The launcher ignores prereleases, and the asset regex excludes `-dev-` names.

**Binaries**
- `reblue.exe`, `reblue_vk.exe` and `rexruntime.dll` are unsigned. `dxcompiler.dll`, `dxil.dll` and `D3D12\D3D12Core.dll` carry valid Microsoft signatures.
- `reblue.exe` imports:
  - WINHTTP (the update check);
  - ADVAPI32 registry create/set/delete (the install record, below);
  - SHELL32 `ShellExecuteW` (SDL/URL opening) and `CreateProcessW` (restarting itself after an update or profile change, `platform/reboot.cpp`).
- `rexruntime.dll` imports:
  - WS2_32 by ordinal (Xbox system-link emulation, as in fable2 and skate3);
  - bcrypt (XeCrypt);
  - `AdjustTokenPrivileges` (large pages).
- No packer.
- The zip does **not** ship the VC++ runtime (`MSVCP140`/`VCRUNTIME140` imports), so it needs the system redistributable.

**Strings and domains**
- `reblue.exe` contains exactly one real host, `https://update.reblue.dev`, plus Microsoft schema/PIX URLs and `retrousb.com` (an SDL controller name).
- The hundreds of `*.us/*.de/*.fr` hits are i18n keys such as `cancel.us`.
- `rexruntime.dll` has only library and documentation URLs: imgui, implot, DirectXShaderCompiler, xenia.jp/faq, streams.videolan.org, sdl.app.

**Updater and content (src/platform/updates.cpp, content_sync.cpp)**
- `bd_update_check` is **true by default**. On start it GETs `<update.reblue.dev>/manifest/stable.toml`.
- A newer build is **only offered**. The title-screen prompt has to be accepted before `BeginApply` downloads anything.
- The zip is checked against the manifest's SHA-256 (`Package::Fetch`). That hash comes from the same server, with no signature. The zip is staged in `.update\`, must contain `reblue.exe`, and is swapped in on the next launch with rollback.
- Content packs named by the content manifest are hash-checked the same way and also wait for the prompt.
- Turn all of this off with `bd_update_check = false` in `profiles\default\reblue.toml`.

**Installer behaviour**
- The first run opens a wizard that asks for each of the three discs. Each disc is validated by the presence of `bd_disc_N.xml`; there is no image hash, only a size:marker fingerprint. ISOs and Games on Demand packages (title-ID checked) are accepted.
- The wizard copies the files to `game\`.
- The default install root is the exe's own folder, where `CopyProgramTo` is a no-op. Choosing any other folder copies the program files there and restarts from that copy.
- A normal install writes `HKCU\Software\Zolaware\reblue\Install`. **Portable** mode writes `.reblue_install` beside the exe instead.
- Nothing goes in Run keys, services or scheduled tasks. "Create desktop shortcut" is optional.

**Data locations:** `profiles\<name>\reblue.toml` and `profiles\<name>\saves`, `mods\`, `dlc\`, `logs\` (50 MB budget) and `cache\`, all under the install root.

**Game data:** none in the zip. The exe holds recompiled code only; the game's files are read from `game\` (copied from your discs). Like skate3, unleashed and lostodyssey, it doesn't need `"archive": false`.

**Dump:** all three US/EU ("Global") retail discs as `.iso`. Asia/JP isn't supported yet. No published hash. Launcher matching is by name, one spec per disc. A single "blue dragon" name would reject "Disc 2"/"Disc 3" files because of the sequel-number filter in `matchRom`.

---

## 2. forzahorizon: arcanite24/pinyon-shift v0.7.1

**Verdict: low risk. Add it.** Released 2026-10-28 01:23Z. The launcher is the deliverable, and it compiles the game locally.

**Provenance**
- The owner `arcanite24` (Brandon G. Neri) is a 2013 account with 121 repos and 101 followers. Contributors: arcanite24 1787, rodolfogallo 2. BSD-3-Clause. Created 2026-08-25 (9 weeks old), 934 stars.
- `AGENTS.md`/`CLAUDE.md` in the repo, plus the commit cadence, show heavy AI-assisted development.
- Tag v0.7.1 is commit `9494adad`. "Launcher release" run 40614133906 ran on **hosted** windows-latest, ubuntu and macos runners, and `gh release create --verify-tag` attached the assets as `github-actions[bot]`.
- **The run's `PinyonShift-Launcher` artifact contains `PinyonShift-Launcher.zip` with SHA-256 `c904a630…`, byte-identical to the release asset.**
- **`pinyon-shift-source.zip`** (the scripts, host code and config the launcher builds from) has 407 files:
  - 406 are byte-identical to a checkout of the tag (`.ps1` files with CRLF, per `.gitattributes`);
  - the 407th is `config/source-provenance.json`, written by `package-launcher.ps1`. It records commit `9494adad`, `dirty: false`.

**Binaries**
- `PinyonShiftLauncher.exe` is a .NET 8.0.32 self-contained single-file WPF app with 449 bundle entries.
- Of the 226 top-level DLLs, 222 are signed "CN=.NET" and 2 "Microsoft Windows". Only the app (`PinyonShiftLauncher.dll`) and `SDL3.dll` are unsigned; SDL3 is built in CI by `tools/wheel-setup/build-sdl.ps1`.
- App strings:
  - `api.github.com/repos/` (update check), github.com issue/docs links, and GPU driver pages (NVIDIA, AMD, Intel);
  - `HKCU\…\RunOnce` and `shutdown.exe` (below);
  - `System.Net.Sockets` (Android Wi-Fi sharing).
- No other hosts.

**What setup does (tools/provision-toolchain.ps1, config/release-toolchain.json)**
- Downloads are **SHA-256-pinned** and come from official sources only:
  - CMake 3.31.10, Ninja 1.13.2 and xz 5.8.3;
  - MinGit 2.55.0.5 and LLVM 20.1.8;
  - extract-xiso 2.7.1 and python.org 3.13.15 embeddable.
- ShiftGlue (arcanite24's ReXGlue fork) is fetched at the pinned commit `8e32080b`. `Assert-PinyonDownloadHosts` restricts the hosts.
- If VS 2022 C++ Build Tools are missing, it downloads `vs_BuildTools.exe` from aka.ms. The bootstrapper must carry a **valid Authenticode signature by Microsoft Corporation**, and it runs elevated after one UAC prompt. That is a system-wide install.
- If the installer needs a reboot (exit code 3010), the launcher asks first. After an OK, a non-portable install writes the one-shot `HKCU\Software\Microsoft\Windows\CurrentVersion\RunOnce\PinyonShiftResumeSetup` and runs `shutdown /r /t 5`. Portable installs write nothing.
- The disc image must match an exact SHA-256 and size (`config/supported-dumps.json`); extracted folders are checked file by file.

**Other network use**
- Launcher self-update (`launcher/Shared/LauncherUpdate.cs`): one GitHub API request per start. The update is **offered** ("Update to x.y.z"), downloaded only from github.com, and **checked against the GitHub SHA-256 digest**. `PINYON_SHIFT_UPDATE_CHECK=0` turns it off.
- A crash creates a sanitized diagnostic ZIP and opens a **prefilled GitHub issue in the browser**. Nothing is uploaded automatically.
- Android "Share on Wi-Fi" starts a `TcpListener` on port 47615/47616, protected by a six-digit code and locked after 10 wrong tries. It runs only while you use that panel.
- The game's "telemetry out" is UDP to `127.0.0.1:5300` (SimHub dashboards), **off by default**.

**Data locations:** with `--portable` (or `portable.txt`), everything is under `data\` beside the launcher, including source, tools, build and logs. Saves and settings are in `data\source\<version>\.local\preview\`. Otherwise everything goes to `%LOCALAPPDATA%\PinyonShift`.

**Game data:** none shipped. The game is extracted and compiled locally, so the default `archive` is fine.

**Dump:** USA retail disc MS-2505, title 4D5309C9. ISO: 8,738,846,720 bytes, SHA-256 `83DFC7D0B58B804232385DE6F794D9ACB92B89A37CF13DA14B824B286C824490`.

**Rival port, FH1-ReImagined/ForzaHorizon1-ReImagined (v0.2.0):**
- also CI-built and also builds from your disc;
- but it is 17 days old, ships only an NSIS `Setup.exe` (no zip for this launcher), updates itself, and is built around online play through its "Forza Live" server.

Pinyon Shift is the better fit: a portable zip, offline apart from its update check, and longer history.

---

## 3. bt3: z3xox/Tenkaichi3Decomp v0.1.39

**Verdict: low risk. Add it.**

**Provenance**
- The owner `z3xox` is a 2020 account. Nine contributors: z3xox 828, Victorgonl 30, valenvivaldi 11, JosephLlacchua 8, Renzo-MGRR 7, piapenia 6 and others. AGPL-3.0 (earlier code also MIT). Created 2026-10-06, 607 stars, 112 forks.
- Tag v0.1.39 is commit `979210ac`. The `release` run 40602800628 ran on a hosted ubuntu-22.04 runner. Everything is built in a Docker container (`port/release/Dockerfile`: Ubuntu 22.04, LLVM, mingw-w64; Windows is cross-compiled).
- **The run's `Tenkaichi3Decomp-windows-x64` artifact is byte-identical to the release zip (`e3da60d3…`).**
- The tag build embeds an obfuscated `BT3_BUILD_KEY` secret, which signs matchmaking requests, so the exe can't be rebuilt bit-for-bit from public source. A `.sig` (Ed25519, key secret `UPDATE_SIGNING_KEY`) is attached for the updater.

**Binaries**
- `Tenkaichi3Decomp.exe` and `Tenkaichi3Decomp-setup.exe` are unsigned, GUI subsystem, with no packer.
- **`SDL3.dll` is byte-identical to `SDL3-devel-3.4.12-mingw.tar.gz` from libsdl-org's release** (SHA-256 `49DB5008…`).
- Game imports:
  - WS2_32 (UDP: socket/bind/sendto/recvfrom, netplay) and WINHTTP (updates, matchmaking);
  - SHELL32 `ShellExecuteW` (opening the release page) and `CreateProcessA` (the game restarting **itself** for online sessions, `net.c`);
  - clipboard functions.
- No registry or injection APIs.
- Game strings:
  - `api.github.com` and `github.com/z3xox/Tenkaichi3Decomp/releases/latest`;
  - the matchmaking worker `odd-surf-0af7.bt3decomp.workers.dev`;
  - `stun.cloudflare.com` and `stun.l.google.com`;
  - imgui links and documentation IPs (192.0.2.x, 203.0.113.x).
- The many `*.xyz` hits are shader swizzles.
- The setup has only imgui links. It launches the game once for a headless self-test (`BT3_GS=none`).

**Updater (port/src/gs/net_update.c)**
- One GET of `releases/latest` per start. A newer build is announced; **Update now** and **Restart now** are your choice and never run during online play.
- The zip must match GitHub's size and SHA-256 **and** an Ed25519 signature (Monocypher) against the public key compiled into the exe.
- Install is two-phase (`.new`, then rename with `.old` rollback). It never writes saves, settings, gamedata, mods, textures, songs or stages.
- Turn it off with F1 > Misc > "Check for updates".

**Online (opt-in)**
- Quick Match and lobby codes go through a Cloudflare Worker. Its source is in `port/matchmaking`; `BT3_MATCH_URL` overrides it.
- The worker receives the profile name and reachable addresses and keeps them for at most 10 minutes. Play is peer-to-peer over UDP, with a Cloudflare TURN relay when needed. "Host/Join by Address" uses neither.

**Install (port/setup/native.cpp)**
- `Tenkaichi3Decomp-setup --install <iso>` works headless.
- It requires SHA-1 `caee6c22…` for SLUS_216.78 (laid out from 0x100000) and `4f910969…` for BIN/DBZP.BIN, so only the unmodified USA disc is accepted.
- It unpacks into `gamedata\` (about 4 GB), writes `gamedata\.installed`, then runs the self-test. A European SLES-54945 disc is optional, for languages.

**Game data:** the release exe is data-stripped (`gPortDataStripped`): the data tables the decompilation still keeps as assembly are filled from your disc at start, and `.dat`/`.mem` are address lists. It is compiled decompiled C with no original assets, so the default `archive` is fine.

**Scripts:** none shipped. `README.txt` and the folder notes are plain text.

---

## 4. gt4: moesuito/gt4-staticrecomp (stable v1.2.5, prerelease v1.3.0-rc6)

**Verdict: Medium (provenance). Don't add yet.** No malicious indicators.

**Provenance**
- The owner `moesuito` is a 2019 account with 33 repos and 23 followers. Contributors: moesuito 785, Kaezzey 9, JulioHeroZ 8, gustavocanepa 3, WiseBR3000 3. Created 2026-10-01 (26 days old), 358 stars. The license shows as NOASSERTION (README says MIT).
- **51 of the last 100 commits carry `Co-Authored-By`** (AI tooling, which the README also says).
- **The repo has no workflows and no Actions runs. Every asset is uploaded by `moesuito`**, and `SHA256SUMS` comes from the same hand.
- The release notes say the 1.2.5 exe "reuses the immutable slice1200 build". The recompiled `gt4.exe` (97 MB) and `gt4-spec2.exe` (105 MB) are produced from the game's own ELF on the developer's machine, so they **can't be reproduced or traced to public source**.
- The game needs `gt4-gs.exe` (a GPL PCSX2-GS fork). The launcher downloads it from `moesuito/gt4recomp-gs`, also **hand-uploaded**, and checks it only against that release's own `SHA256SUMS`. No pinned hash in the launcher.

**Binaries (rc6 portable zip, the only zip build)**
- `GT4Recomp.exe` (Rust/Tauri, needs WebView2), `game\gt4.exe`, `game\gt4-spec2.exe` and both `SDL3.dll` copies are unsigned. The VC runtime DLLs are Microsoft-signed.
- `gt4.exe` imports no networking. It uses `CreateProcessW` plus a job object (to start gt4-gs) and bcrypt hashing. It contains no URLs and no build paths, and its `.data` is only 60 KB.
- The launcher has `api.github.com/repos/`, WebView2 and Spec II/pcsx2 links, plus `ws2_32` (Rust TLS client). No unknown hosts.
- `GT4Recomp-Setup-1.2.5.exe` is an unsigned NSIS installer. Its SHA-256 `556e7725…` matches `SHA256SUMS`, and the rc6 zip `d94479da…` matches too. bsdtar can't read the installer.

**Why Medium and not Low–medium:** this is fable2's situation plus more:
- a 26-day-old, single-author, AI-driven project;
- no CI, unsigned binaries that can't be reproduced;
- a second hand-built native binary pulled at first run;
- on the installer channel, updates that install silently after one admin prompt.

RetroAchievements needs an account. SMRPG and EarthBound were Low–medium only because they had no network or updater code at all.

**It wouldn't install here anyway.** The launcher follows `releases/latest`, which is v1.2.5, and v1.2.5 ships only the NSIS installer (Program Files, per-machine). The portable zip exists only in the 1.3.0 release candidates.

**Revisit when:** 1.3.0 final ships `GT4Recomp-1.3.0-portable.zip` **and** the builds move to CI, or at least to signed builds with provenance. Then the entry would be roughly: exe `GT4Recomp.exe`, asset `^GT4Recomp-[\d.]+-portable\.zip$`, preserve `user`, `data`.

**Dump:** Gran Turismo 4 USA **v2.00**, SCUS-97328, a plain `.iso` (about 5.3 GB; the launcher keeps a copy). The serial doesn't tell v1.00 from v2.00, so check the version. Spec II 1.10 (SCUS-97436) is optional in 1.3.0.
