# Group 17 audit: recompia (vs pokopia), dkb (Switch 2)

Audited 2026-11-09. Static analysis only. Nothing downloaded was run or loaded. Downloads went into `<scratchpad>\audit-<slug>\`, one folder per game. They were only listed, extracted with Windows `tar.exe`, hashed and parsed by read-only scripts. Both projects are about a week old.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| recompia | **Low–medium** (network surface, inherited hand-built DLLs) | GitHub Actions from the tag | no (Python, FSR 3, Streamline, .NET parts vendor-signed) | launcher: GitHub release list on every start; public-IP lookup on the internet-host page; Link Play P2P/relay when you host or visit in game | yes: asks, SHA-256 against the release's `SHA256SUMS.txt` | written; **replaces `pokopia`** |
| dkb | **Low** (security); very early as a game | GitHub Actions from the tag (zip = artifact) | no (Python PSF-signed) | **none** on Windows | none | written |

**Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in any of the four folders: each game's download and its extracted files.

**The user's dumps.** There is no `switch2` folder under `a ROM folder`, and nothing named Pokopia, Bananza or `.nup` anywhere in the ROM folders. The user owns neither game yet.

**What changed since group 14.** `drakolordx7/switch2-recomp` (the repo the `pokopia` entry tracks) now returns **404**, and so does its old name `pokopia-recomp`. drakolordx7's account went from 13 public repos to 4. The `pokopia` tile can no longer be updated.

---

## 1. recompia: Dittobyte/Recompia v0.9.0

**Verdict: low–medium. Add it, and it should replace `pokopia`.** It is the same port: its history starts with drakolordx7's first 8 commits (`183c5db` "Initial public release…" through `2c29515`), then about 980 more by featureJosh, jerbanpls and others. It takes the same dump with the same hashes, the same launcher settings file and the same save layout. Unlike the original, every release is built by GitHub Actions. What keeps it from Low is a larger network surface (a release check on every launcher start that can't be turned off, unencrypted Link Play) and a few third-party DLLs that still come from the original author's hand-built zip.

**Releases.** v0.9.0 (2026-11-09 16:55, stable) is the latest; v0.9.1-beta.1 (23:07) is a Testing prerelease. There have been 23 releases since 2026-11-03: 0.2.0, 0.3.0, 0.4.x, 0.5.0, 0.6.x, 0.7.x, 0.8.x, 0.9.0, plus betas. Each release has `PokopiaRecomp-<v>-win64.zip` (180 MB), a Linux `.tar.gz` (the same package with an AppImage launcher, running the game through Proton) and `SHA256SUMS.txt`.

**What it needs**
- **Pokémon Pokopia (title `0400A3A01EE4C000`) with update 2.0.1a** (`2.0.1 (update 655360)`). `tools\build\dump_hashes.json` pins the SHA-256 of all five ExeFS files (main `8a8ce87b…3a8336f`, build ID `76a489f3…`) and the RomFS size (36 files, 7,246,052,773 bytes). These are the same pins drakolordx7's v0.2.0 used.
- **As folders:** a folder holding `base\` and `updates\<version>\`, each with `exefs\` (main, sdk, subsdk0, rtld, main.npdm) and `romfs\`. That is the layout the Switch 2 dumpers write. If the update's `romfs` holds only changed files, the launcher fills in the rest from `base`.
- **Or as one `.nup`** (the a55uka/nup container that Eden and Eglantine load). The launcher unpacks it into `nup_dump\`, checking the table-of-contents SHA-256 and every file's SHA-256. DLC goes to `nup_dump\aoc\`.
- **NSP/XCI are no longer read.** drakolordx7's `nx_extract.exe` NSP+keys path is gone. No keys are used. It is one worldwide title, so a US dump fits.
- **Handover:** `PokopiaLauncher.exe` (Tauri), then pick the dump, then Set up. Set up runs `tools\build\pkp_build.py` with the bundled Python and Zig: it checks the hashes, lifts and compiles `pkp.exe` (about 7 minutes), then translates the shader cache (1–2 hours, about 26 GB, can be paused). There is no CLI for the dump. `--play` starts the game without the window once it is set up; `Play.bat` does the same.
- **Where things live:** everything is beside the launcher: `save\` (plus `save-backups\` and `rollback-backups\`), `pkp.ini`, `controls.ini`, `profiles.json`, `pkp.log`, `setup.log`, `pkp_crash/freeze/fatal.txt`, `shader_cache\` and `build\`. Launcher settings are in `%APPDATA%\org.pkp-recomp.launcher\launcher.json`, the same identifier drakolordx7's launcher used. Mods are a romfs-shaped folder chosen in Settings (`[fs] romfs_mod`); there is no default folder.
- **Requirements:** Windows 10/11, Vulkan 1.3, 16 GB RAM, about 14 GB free with packed shaders (31 GB loose).

**Provenance**
- `Dittobyte` is an organisation created 2026-11-07 with one repo and one public member (jerbanpls). The repo itself was created 2026-11-02 21:44, the day drakolordx7's went up, and moved under the organisation later; `featureJosh/pokopia-recomp` redirects to it (repo id 1443519371). Most likely it started as featureJosh's fork and became the network root when the original was deleted.
- Maintainers: **featureJosh** (account from March 2025, 730 commits) and **jerbanpls** (2022, 198 commits, the Linux side), plus `claude` (27 commits), drakolordx7 (8), `mistral-vibe` (7) and 8 others with 1–4 each. The README says it is "developed primarily with AI", with every commit reviewed by featureJosh. GPL-3.0. It has 485 stars and 20 forks, 122 issues and 267 merged PRs. Link Play speaks the protocol of `xFractals/pokopia-native` (MIT, created 2026-11-02, 481★).
- **CI:** `.github/workflows/release.yml` builds `pkp_rt.dll` (clang-cl), the Tauri launcher, and the shader translator (`dotnet publish` of Ryubing's shader code at a pinned commit). It then runs `make-release.ps1` and publishes the release as `github-actions[bot]`. v0.9.0 is run 42657339666 (workflow_dispatch on `main` at `2ca6372`, the commit tagged v0.9.0). Its "Checksums" step prints `d4c9047d…63090c35 *PokopiaRecomp-0.9.0-win64.zip`, the SHA-256 of the downloaded asset, which also equals GitHub's digest and `SHA256SUMS.txt`.
- **The catch:** `make-release.ps1` starts from the previous release's zip (`BASE_RELEASE: v0.8.2`), which supplies the "unchanged third-party payload": Zig, the embedded Python, FSR 3/Streamline, the astcdec DLLs, fonts, icons and licences. It then adds what CI built. So that payload descends from drakolordx7's hand-built v0.1.1. I compared it with drakolordx7's v0.2.0 (audited in group 14):
  - `tools\build\zig\`: all 7,328 files are byte-identical to ziglang.org's `zig-x86_64-windows-0.17.0.zip` (a trimmed subset).
  - `tools\python\`: identical to drakolordx7's, which matched python.org 3.13.15 and the PyPI wheels (capstone 5.0.9, lz4 4.4.5). zstandard has been dropped.
  - FSR 3 (AMD-signed) and Streamline (NVIDIA-signed) are unchanged.
  - **`astcdec-avx2/sse2/sse4.1-shared.dll` are byte-identical to drakolordx7's hand-built, unsigned copies.** CI builds astcdec too, but `make-release.ps1` doesn't use that output. They import only KERNEL32 file/CRT functions.
  - Gone from the package: `nx_extract.exe`, `oozx.dll` and `game.toml`. That is three fewer unverifiable binaries.

**Binaries** (all unsigned unless noted)
- **`pkp_rt.dll`** (13 MB, CI-built) now imports **WS2_32** and IPHLPAPI `GetAdaptersAddresses` (Link Play), unlike drakolordx7's. Its other imports: `CreateProcessW`, `ReadProcessMemory` (only on `GetCurrentProcess()`), `OpenProcess(SYNCHRONIZE)` (only to wait for a pid), registry reads only (`RegGetValueA`, `RegQueryValueExW`), `ShellExecute` and BCrypt random. Its strings hold no URLs other than an imgui FAQ link and a Microsoft PIX page, and no IPs except 0.0.0.0 and 127.0.0.1.
- **`PokopiaLauncher.exe`** (Tauri/Rust, CI-built) imports Winsock (ureq + rustls), no WinHTTP. The domains in its strings are `api.github.com`, `ipv4.icanhazip.com` (and `api.ipify.org` in source), `discord.gg` (a Join Discord link) and crates.io paths.
- **`tools\spirv_harness\`** (CI-built .NET 10 self-contained): Ryujinx.Graphics.Shader, Spv.Generator, AmpereDecoder, Gommon and MsgPack are unsigned; the .NET runtime files are Microsoft-signed.
- No packers.

**Shipped scripts:** all 52 shipped source and script files equal the v0.9.0 tag (CRLF aside). That covers `pkp_build.py`, `dump_hashes.json`, `fetch_dlss.py`, `extract_corpus.py`, the `nxrecomp` lifter, the SDK headers, `Play.bat` and `BUNDLED_TOOLS.txt`. `Play.bat` only sets `NXRT_FS_SAVE_DIR` and starts `pkp.exe --log pkp.log`. `make-release.ps1` refuses to package anything named like game data (`.nso/.nca/.nsp/.xci/.nup/.bin`, exefs, romfs, `pkp.exe`, saves).

**Network: everything it can contact**
1. **Release list (launcher, every start).** `store.js` calls `get_releases` from the cache and then with `refresh=true`. That is one `GET https://api.github.com/repos/featureJosh/pokopia-recomp/releases?per_page=…` (it redirects to Dittobyte/Recompia). There is no setting to turn it off; the Stable/Testing channel only filters the list.
2. **Self-update (launcher, on click).** It downloads `SHA256SUMS.txt` and then the zip from `github.com/featureJosh/Recompia/releases/download/<tag>/`, hashes the zip as it streams, and unpacks it with the system `tar` into `.update\staged`. Then it swaps files with backups and rollback, and never touches `save`, `pkp.ini`, `shader_cache`, `build` and similar. It is HTTPS-only and asks first. But the checksum comes from the same release, so it proves integrity, not authorship. **Update through this launcher instead;** an in-app update would change `PokopiaLauncher.exe` behind its back.
3. **Public IP (launcher, Link Play page).** One HTTPS GET to `api.ipify.org` (or `ipv4.icanhazip.com`), made only while the page shows an internet host, so the host has an address to give visitors.
4. **Link Play (game).** The default mode is "Automatic (LAN)", but nothing happens until you choose **Local connection** in the in-game PC menu (unlocked after Environment Level 2).
   - **Invite Others to Visit** (`cmp_host_open`) listens on **TCP + UDP 47600 on every interface**, or a system-picked port if 47600 is taken. In LAN scope it accepts links only from loopback, RFC 1918 and link-local addresses. It also registers a DNS-SD/mDNS service through Windows' `DnsServiceRegister`.
   - **Visit a Friend** browses DNS-SD.
   - The LAN sweep (probing the subnet on 47600) and the small built-in mDNS responder run only where `DnsService*` is missing (Wine/Proton).
   - Windows Firewall asks the first time you host; the docs say to allow Private networks only.
5. **Internet Link Play (opt-in on the Link Play page).** Players either go through a relay whose address you type, or the host forwards TCP/UDP 47600 and visitors dial its public IP. The room code is checked end to end, **but the game traffic is not encrypted**. "Run a relay here" (or `PokopiaLauncher --host`) listens on **TCP + UDP 47610 on 0.0.0.0** while the launcher is open. No relay is built in, so nothing is contacted unless you enter an address.
6. **DLSS (button).** `fetch_dlss.py` downloads `nvngx_dlss.dll` from `raw.githubusercontent.com/NVIDIA/DLSS/v310.9.16`, checking size and SHA-256 `d00b5b0a…6123e` (unchanged from group 14).
7. **Linux only:** Set up downloads python-build-standalone, two PyPI wheels and Zig at pinned URLs. Not used on Windows.
- **Also:** "Add to Steam" writes a Non-Steam shortcut to `shortcuts.vdf` (after backing it up) only when pressed, and only while Steam is closed. Save import reads Eden/Ryujinx save folders on request. There is no telemetry, no Discord RPC and no crash upload.

**Game data:** none in the zip (enforced by `make-release.ps1`'s check). `pkp.exe` and the shader cache are built on your PC, so the entry keeps the default `archive`.

**Couldn't verify:** the inherited astcdec DLLs against source; that Gommon/MsgPack match their NuGet packages (they were byte-identical to drakolordx7's, which suggests the same NuGet files); the Linux package.

### Recompia vs pokopia: keep Recompia

| | pokopia (drakolordx7/switch2-recomp) | recompia (Dittobyte/Recompia) |
|---|---|---|
| Repo | **gone (404)**, last version v0.2.0 (2026-11-04) | active; v0.9.0 stable + Testing betas, 23 releases in 7 days |
| Maturity | "opening and first area tested", 9 commits | about 990 commits, 267 merged PRs; saves import, handheld/Steam Deck support, HDR, presets, mods, save backups/rollback |
| Dump | 2.0.1a as base\ + updates\ folders; NSP/XCI + keys "untested" | 2.0.1a as the same folders, or a `.nup`; NSP/XCI dropped; same hash pins |
| Provenance | hand-built and uploaded, no CI | CI-built from tags with logged hashes; only the astcdec DLLs remain from the hand-built base |
| Network | none (DLSS button only) | GitHub release check each start, an optional updater, Link Play LAN/internet (unencrypted), a public-IP lookup for internet hosts, DLSS button |
| Privacy | nothing leaves the PC | GitHub sees your IP at each launcher start; Link Play is off until used in game; LAN hosting answers only private addresses |

Recompia is the clear keeper. The old repo is gone, so `pokopia` will never update again. Recompia is the same code carried forward, with real CI provenance. The only thing `pokopia` does better is having zero network code. Recompia's network use is either opt-in (Link Play, relay, DLSS, the updater) or a plain GitHub API GET.

**Migration:** remove the `pokopia` entry. Its `save\` folder uses the same runtime save layout; copy it into Recompia's `save\`, or use Settings > Import. The 26 GB `shader_cache\` can be moved too, but shaders may be re-translated after a version change. Both read the same `%APPDATA%\org.pkp-recomp.launcher\launcher.json`.

---

## 2. dkb: Lucas-blip-png/dkb-pc-recomp v0.2.0

**Verdict: low (security). Add it, knowing it is barely a game yet.** The release zip is byte-identical to its GitHub Actions artifact, every tool it downloads at build time is SHA-256-pinned, every shipped source file equals the tag, and neither the setup nor the game has network code on Windows. As a game it is early: by the README, one hand-played run reached the end of the first stage on an RTX 5060 Ti, it can crash, and AMD and Intel GPUs lose the device.

**Releases.** v0.1.0 (2026-11-08) and **v0.2.0 (2026-11-09 01:24)**, both published by `github-actions[bot]`. Assets: `DKB-Setup-0.2.0+33f8bbc-windows.zip` (129 MB), plus Linux and macOS source packages (preview). There are no prereleases.

**What it needs**
- **Donkey Kong Bananza (title `040074A01BF12000`), base 1.0.0 or update 3.2.0** (title version 458752, the newest). Each is pinned by the SHA-256 of its ExeFS: `expected-dkb100.json` (main `885b4bdd…cdf47`) and `expected-dkb458752.json` (main `6e8a88c7…784e`). Other updates, or a mix, are refused before anything is written. 3.2.0 "installs, boots and held 60 fps for 150 s" but has not been played further. 1.0.0 is the version that was played through stage 1, and the only one with the code patches (resolution and ultrawide).
- **Input:** one **`.nup`** (with 3.2.0 inside, it builds 3.2.0; the CLI's `--nup-package base` builds 1.0.0, the window doesn't offer it), or **decrypted `exefs\`** (main, sdk, rtld, main.npdm) **plus `romfs\`** as a loose folder or a `romfs.bin` + `index.json` pack. **No keys; NSP/XCI are not read.** It is a single worldwide title, so a US dump fits.
- **Handover:** `DKB-Setup.exe` (a 75 KB C stub: `CreateProcessW` of `python\pythonw.exe -m installer.gui`; no other imports of note, no URLs). In the window you pick the .nup or the folders and a destination, which must be empty or a previous DKB install of its own. There is a CLI (`python -m installer --game bananza --nup … --dest …`), but the window is simpler with the launcher. So the entry runs it as a top-level `setup` until `game\dkb.exe` exists, and the user picks `<game folder>\game`. The launcher re-runs it after an update, and the installer resumes on the same folder, rebuilding only what changed.
- **What setup does** (`installer\bananza.py`):
  1. hash the input and check space, AVX2 and Vulkan 1.3;
  2. pack the RomFS (`extract_nup.py --pack` or `dkb_pack_romfs.py`), read it back and verify every file;
  3. prepare the shader translator (the shipped `bin\totk_xlate.exe`);
  4. lift `main` and `sdk` to C (`recomp\gen.py`) with the 1.0.0 patch table, or none for 3.2.0;
  5. compile the whole runtime and the game with the bundled llvm-mingw into `dkb.exe`;
  6. translate about 3 GB of shaders (`dkb.exe --translate-shaders`), then try `--warm-shaders`;
  7. run `--selftest` and delete its own staging.

  Temp work goes in the release's `temp\`. Space: RomFS (about 19 GB) + 3 GB in the destination, plus RomFS + 10 GB of temp at the peak. It never starts the game and never touches the source dump.
- **Where things live** (install folder `game\`): `dkb.exe` and its DLLs, `exefs\`, packed `romfs\`, `romfs-index.bin`, `totk.ini` (settings; the TotK name is kept on purpose), `profile\` (saves), `logs\dkb.log` (+ rotated), `shader-cache\`, `dkb-install.json`. DLC goes in an `aoc-<n>` folder beside the exe. RomFS mods are a `romfs_mods` path setting, with no default folder.
- **Requirements:** an AVX2 CPU, Vulkan 1.3 (NVIDIA recommended), 16 GB RAM plus a large page file (the game commits about 14 GB; setup warns below a 24 GiB commit limit).

**Provenance**
- Owner `Lucas-blip-png` (Lucas Daniel Duarte Cabral) is an account from 2024-07 with 18 repos and 25 followers. The repo was created 2026-11-01 under GPL-3.0 (the TotK files keep MIT). It has 641 stars, 43 forks, 62 issues from at least 39 people and 78 merged PRs.
- It is **built on TotK Recomp's full history** (not a GitHub fork): 370 commits by valentderah, then about 231 by Lucas, 87 by monsterlag, and contributions from the TotK contributors. Most of the code is written by Claude Code, as the README says. It uses Eglantine's Ampere→Maxwell shader lowering (GPL).
- **CI:** `.github/workflows/dkb-release.yml` runs on the `v*` tag: `check_content.py` → `build_xlate.py` → `make_release.py --game dkb --zip` on `windows-latest`. The zip is uploaded as an artifact, and a `publish` job attaches it unchanged. For v0.2.0 that is run 42545168193 on `33f8bbc`, the tagged commit. **I downloaded the `DKB-Setup-windows` artifact; the zip inside is byte-identical to the release asset** (SHA-256 `90b75cd9…7b381`, which equals GitHub's digest).
- `make_release.py` pins every download by SHA-256: python.org 3.14.9 (embeddable zip and installer, for Tcl/Tk), llvm-mingw 20261020, SDL3 3.4.18, ninja 1.13.2 and MSYS2's opus, libvpx 1.17.0, vulkan-headers/loader 1.4.363, VMA 3.4.0 and zstd 1.5.7. A mismatch stops the build. These are TotK Recomp v0.3.12's pins.

**What's in the zip** (6,884 files, 442 MB)
- **`llvm\`**: all 4,647 files are byte-identical to TotK-Setup 0.3.12's `llvm\`, which group 14 matched to the official llvm-mingw 20261020 zip.
- **`python\`** (3.14.9 embeddable with Tcl/Tk; numpy, cryptography, cffi, lz4 and pycparser): all 65 native binaries (`.exe/.dll/.pyd`) and every source file both packages share are byte-identical to TotK-Setup 0.3.12's `python\`, which group 14 matched to python.org and the PyPI wheels. The only differences are `.pyc` caches and RECORD files written in CI, and 25 small wheel files (`py.typed`, `.pyi` stubs, `REQUESTED`, empty test `__init__.py`). fonttools is no longer shipped.
- **`bin\`**: `SDL3.dll`, `ninja.exe` and `libopus-0.dll` are byte-identical to TotK's (official SDL3 3.4.18, ninja 1.13.2 and MSYS2 opus 1.6.1-2). `hactool.exe` is gone, since Bananza doesn't read NSP/XCI.
- **`bin\totk_xlate.exe`** (.NET NativeAOT shader translator, built in the same CI job): no network imports (ADVAPI32 event log and privileges, BCrypt random); its only URLs are `aka.ms` .NET documentation links.
- **Sources:** `installer\` (15), `tools\` (417), `recomp\` (15) and `runtime\` (209) all equal the v0.2.0 tag (CRLF aside). The other 161 files are `runtime\deps\` (Vulkan, VMA, SDL3, opus, vpx and zstd headers and import/static libraries) from the pinned MSYS2 and SDL packages.
- `DKB-Setup.exe` is the only binary compiled specially for the release, from `installer\launcher\launcher.c` with the bundled clang in the same CI job.

**Network**
- **Installer:** none on Windows. The only network code in the shipped Python is `build_game.py`'s VMA header fetch (`raw.githubusercontent.com/…/VulkanMemoryAllocator/v3.4.0`, SHA-256-pinned). It runs only when no `vk_mem_alloc.h` is present, which is the macOS/Linux path; the Windows package ships it in `runtime\deps\include\vma\`. **No DLSS download** (TotK's step isn't in the Bananza profile).
- **Game:** the runtime sources have no Winsock, WinHTTP, WinINet, urlmon or Discord pipe, and the link line (`LLVM_LINK_LIBS`) has no `ws2_32`. `CreateProcessW` is used for self-re-exec and the shader steps; `ShellExecuteW` opens a folder. There is no update check and no telemetry.

**Updater:** none. You update by running the newer setup on the same folder; the launcher's `setup` re-run handles that.

**Game data:** none in the zip (`check_content.py` runs in CI before and after packaging). `dkb.exe`, the packed RomFS and the shader cache are built on your PC into `game\`, so the entry keeps the default `archive` and preserves `game` and `temp`.

**Couldn't verify:** gameplay; the 3.2.0 path past the start; whether the `.nup` the user may get from their dumper is the format version `extract_nup.py` reads.

---

## Overall

- **recompia:** low–medium. Add it and **remove `pokopia`**, whose repo is gone. It is the same port continued with CI-built releases. Its network use is a GitHub release check on every launcher start, an asking, hash-checked updater (use the launcher's updates instead), and Link Play, which stays idle until you host or visit in the game and is unencrypted over the internet.
- **dkb:** low. CI-built, with the artifact verified byte-for-byte, pinned toolchains, sources equal to the tag, and no network. As a game it is a very early preview.
- **The user owns neither dump.** Both want Switch 2 dumps as exefs/romfs folders or a `.nup`; neither reads NSP/XCI, and neither uses keys.
