# Gran Turismo 4 (GT4Recomp): second, deeper audit

`moesuito/gt4-staticrecomp`, with its renderer `moesuito/gt4recomp-gs`. Static analysis only, 2026-10-28. Nothing downloaded was run. Everything is in `<scratchpad>\audit-gt4-deep\`, and the helper scripts I wrote are in `<scratchpad>\gt4deep-scripts\`:
- `pedeep.mjs`: sections, entropy, TLS, overlay, PDB, flagged imports and keywords;
- `nsis_dump.py`: decodes the NSIS header;
- `rustpaths.mjs`: correlates the binary with the source.

The first audit is [group-11.md §4](group-11.md). I repeated every check myself instead of reusing its downloads.

**Verdict: Low–medium (provenance).** Changed from Medium. Every shipped binary I could check corresponds to public source, and none of them shows bad behaviour. What is still unprovable is the roughly 200 MB of recompiled game code, which nobody but the author can rebuild. This is an "unverifiable" risk, not a "suspicious" one. The entry is drafted, but **the portable zip exists only in prereleases**; see Releases below.

## Releases (checked 2026-10-28)

There is no 1.3.0 final yet. Nothing has been published since the first audit.

| Tag | Kind | Windows assets |
|---|---|---|
| v1.3.0-rc6 (2026-10-26) | prerelease | `GT4Recomp-1.3.0-rc6-portable.zip` (83 MB, sha256 `d94479da…`), `GT4Recomp-Setup-1.3.0-rc6.exe` (NSIS), `SHA256SUMS` |
| **v1.2.5** (2026-10-26) | **latest stable** | `GT4Recomp-Setup-1.2.5.exe` (NSIS, `556e7725…`) and `SHA256SUMS` only. **No zip.** |
| v1.3.0-rc5, v1.2.4 … v1.0.0 | | rc5 has a zip; every stable release is installer only |

- Every asset was uploaded by `moesuito`. The repo has no workflows and no Actions runs.
- All downloads match their `SHA256SUMS` lines and the GitHub `digest`.
- Renderer `gt4recomp-gs`:
  - The latest stable is `gt4gs-v1.2.1`: `gt4-gs-1.2.1-windows-x64.zip` (`7eb7e4a3…`) plus a source zip.
  - Releases 0.1.0 to 0.3.0 were built and uploaded by `github-actions[bot]`. The 0.3.1 run was cancelled, and **every release from 0.3.2 on was uploaded by hand**.

## What the binaries do

### Portable zip (rc6)
- The zip holds `GT4Recomp.exe` (Rust/Tauri 2 launcher), `SDL3.dll`, and in `game\`: `gt4.exe`, `gt4-spec2.exe`, the VC++ runtime, SDL3 and SPIR-V shaders.
- Its game exes are byte-identical to the rc6 installer's payload. Only the launcher differs, because it is built with the `portable` feature.

**Signatures and DLLs**
- `msvcp140`, `msvcp140_atomic_wait` and `vcruntime140` are Microsoft-signed (valid).
- **`SDL3.dll` is byte-identical to the official `SDL3-3.4.18-win32-x64.zip`** from `libsdl-org/SDL`. I downloaded it to compare.
- Everything else is unsigned.

**`gt4.exe` / `gt4-spec2.exe`** (97 / 105 MB of recompiled EE code, built 2026-10-25)
- Imports: user32, gdi32 (1), kernel32, MSVCP/VCRUNTIME, SDL3, XInput, winmm and bcrypt.
- **No networking at all**: no ws2_32, WinHTTP, WinINet or urlmon. Nothing like that is resolved by name either; the only libraries loaded dynamically are `vulkan-1.dll` and `user32.dll`.
- `CreateProcessW` starts `gt4-gs.exe`, and the job object kills it with the game.
- `bcrypt` computes SHA-256: the game refuses a `gt4-gs.exe` that doesn't match `sha256.txt` or `GT4_GS_PROCESS_SHA256`.
- `GetAsyncKeyState` is keyboard play input.
- The binaries contain no URLs, no IPs and no base64 blobs.
- `.text` entropy is 6.3, which is normal compiled code. The only high-entropy section is a 19 KB `.rsrc` (the icon).
- One TLS directory with zero callbacks (the CRT). No overlay, no packer, no .NET.

**`GT4Recomp.exe`** (launcher)
- Imports ws2_32 for ureq/rustls TLS. Hosts in the binary:
  - `api.github.com` and `github.com`;
  - `go.microsoft.com` and `developer.microsoft.com` (WebView2 help);
  - `ko-fi.com/moesuito` and `youtube.com/@Moesuito` (home-page buttons, opened only on click);
  - `pcsx2.net` and the Spec II site (credits);
  - the rest are CA names from the TLS roots.
- No unknown hosts, webhooks, pastebin, telegram or raw IPs.
- The keyword hits are all benign library text: the brotli dictionary, rustls, wry's `--proxy-server` parser, and Rust std's `cmd.exe /e:ON /v:OFF` batch-file guard.
- Nothing for Defender/AV tampering, UAC bypass (fodhelper, eventvwr, ms-settings), schtasks or services, Run keys, WMI, PowerShell, browser or credential paths, wallets or Discord tokens.

### `gt4-gs.exe` (gt4recomp-gs 1.2.1)
- **What "gs" is.** It is the PlayStation 2 Graphics Synthesizer renderer: PCSX2 v2.8.2's GS (the "GSRunner" frontend) in its own process. The game streams GS packets to it over IPC, and it draws them with Vulkan, DX11/12 or OpenGL. The zip has 22 third-party DLLs (freetype, harfbuzz, libpng, zstd, SDL3 3.4.12 and others), all built by the author.
- **Network imports.** WinHTTP is PCSX2's `HTTPDownloaderWinHTTP`, which is used for RetroAchievements (`retroachievements.org`, only when you log in). The `msdl.microsoft.com` string is the crash handler's symbol path.
- **Other imports.** `ReadProcessMemory` is StackWalker (crash dumps). `OpenProcess` has `SYNCHRONIZE`/`QUERY_LIMITED` rights only, to watch the game's PID.
- **Not present.** PCSX2's auto-updater, other hosts, injection APIs and packers. Two TLS callbacks are normal for MSVC C++ statics.
- **Source correlation (strong).**
  - The published source zip equals the public tag `gt4gs-v1.2.1` tree blob for blob: 2,954 tracked files, 0 differences. I computed git blob hashes locally and compared them with the GitHub tree API.
  - All 75 source paths embedded in the exe (`C:\Antigravity\gt4recomp-gs-121\…`) exist in that source.
  - The version string `gt4gs 1.2.1 (PCSX2 v2.8.2, no JIT)` matches the tag's `Main.cpp`.
  - Caveat: `SOURCE.txt` names the commit before the tag (`950a89c`, "Source ref: local"). The tag commit, 4 minutes later, holds the 1.2.1 changes that the binary contains. So it was built from an uncommitted tree that was committed right after.

**How gt4-gs is fetched** (`gs_release.rs`)
1. The launcher lists `api.github.com/repos/moesuito/gt4recomp-gs/releases` and takes the **newest stable release ≥ 1.2.1**. The version is **not pinned to a hash or version in the launcher.**
2. It downloads `SHA256SUMS` and the zip from that release's `browser_download_url`.
3. It checks the zip's SHA-256 and `gt4-gs.exe`'s line, and caps the size at 256 MB.
4. It unzips with `enclosed_name()`, which blocks path traversal, and writes `sha256.txt`.

**On a mismatch** nothing is installed, the previous version stays, and Play shows the renderer error. The sums come from the same release as the binary, so the check guards against corruption, not against the author or a hijacked account.

**When it runs without asking.** Automatically at first setup, or when gt4-gs is missing or below the minimum. A newer gt4-gs release is otherwise *offered* in a popup, not auto-installed.

### Installers (1.2.5 and rc6 NSIS)
- 7-Zip lists the payload. 7-Zip 22 doesn't emit `[NSIS].nsi`, so I decoded the compiled header myself (`nsis_dump.py`).
- **The repo's `installer/gt4recomp.nsi` (read in full, 932 lines) matches the compiled header.** All string literals match, and the side-effecting opcodes are exactly the ones listed below.

| Opcode | What it does |
|---|---|
| 2 × Exec | `explorer.exe "$INSTDIR\GT4Recomp.exe"` (relaunch as the player); the embedded **Microsoft-signed** WebView2 bootstrapper `/silent /install`, only if WebView2 is missing |
| 1 × nsExec | `icacls "$INSTDIR\data" /grant *S-1-5-32-545:(OI)(CI)M` (BUILTIN\Users get Modify on the data folder only) |
| Registry | only `HKLM\Software\GT4Recomp` and the standard Uninstall key; deletes the old per-user `HKCU` keys |
| Shortcuts | Start-menu entries and an all-users desktop shortcut |

- No Run/RunOnce keys, services, scheduled tasks, firewall rules, Defender exclusions or PowerShell.
- The single `Reboot` opcode is MUI2's stock finish-page code. It runs only if a reboot flag is set, and this script never sets one.
- Plugins: stock `System`, `nsExec` and `nsDialogs` (NSIS 3 build stamp). The stub is unsigned, with the normal NSIS overlay.
- Weakness: the icacls grant makes `Program Files\GT4Recomp\data` user-writable, and `data\gs\gt4-gs.exe` and its `sha256.txt` live there. Any non-admin process could swap the renderer. It runs as the player, so this isn't privilege escalation, but the portable layout avoids it entirely.

### The updater, exactly
- **At every start** it fetches the release lists of both repos from `api.github.com` (6-second timeout). An update is **offered in a popup with release notes; it is never installed without the player accepting.** There is "Skip this version" but **no setting to turn the check off.**
- **Installer build:**
  1. downloads `GT4Recomp-Setup-<v>.exe` into `%TEMP%\GT4Recomp-update`;
  2. checks it against that release's `SHA256SUMS`;
  3. starts it with `ShellExecuteEx runas` (a UAC prompt) and `/S /UPDATE /D=<install folder>`, i.e. **silent after that one prompt**.
  The silent flags are used only when the launcher is the registered install.
- **Portable build:** downloads `GT4Recomp-<v>-portable.zip` beside the exe, checks `SHA256SUMS`, and swaps the program files. `user\` and `data\` are never touched. It rolls back on failure and needs no admin.
- **Channel:** a release-candidate build defaults to the **Beta** channel, which offers newer RCs. A stable build defaults to Stable.

## Source correlation (launcher)
- The public repo holds the full launcher (Rust workspace, 7 crates), the installer script and build docs. It does **not** hold the recompiled game code, which is generated from the game's ELF and can't legally be published.
- Every one of the 39 project source paths embedded in `GT4Recomp.exe` (panic locations) exists at tag `v1.3.0-rc6`.
- All 69 registry crates embedded in it are in the repo's `Cargo.lock`. The dependencies have no telemetry, clipboard, keylogging or remote-access crates.
- The binary carries the `GT4Recomp.pdb` name and the public rustc commit. Nothing I found in it is absent from the source.
- The launcher binary isn't reproducibly rebuilt here (that would mean building it), so its equivalence to the source is strong circumstantial evidence, not proof.

## Reputation
- **Owner:** `moesuito` (João Alano), on GitHub since 2019, with 33 repos (AI tooling, an ARMSX2 fork, a Hackintosh EFI from 2023) and 24 followers. It looks like a real hobbyist, not a throwaway.
- **Repo:** 27 days old, 369 stars, 15 forks, 1,162 commits. Of those, 1,122 are by the owner, and **486 carry `Co-Authored-By: Claude …`**.
- **Issues:** 23 issues from 20 distinct non-owner users (24 non-owner accounts across issues and PRs). Most accounts date from 2016–2024; 4 were created in October 2026. They are ordinary game reports (performance, crashes, controllers, a PAL request).
- **No issue mentions antivirus, malware, Defender or SmartScreen.** A web search found press coverage (gamegpu, dsogaming) and no malware reports. VirusTotal's page is JavaScript-only from here and I uploaded nothing.

## Defender
`MpCmdRun -Scan -ScanType 3 -DisableRemediation` on `<scratchpad>\audit-gt4-deep\` found **no threats**. That covers 4,136 files: all downloads, the extracted rc6 zip, both NSIS payloads, gt4-gs and its source.

## Verdict and reasons
**Low–medium (provenance). No evidence of bad behaviour.**

For it:
- The import tables and strings of every exe and DLL are consistent with what the program says it does, and the game exes have no network code.
- The launcher binary corresponds to its public source, and the gt4-gs source zip equals its public tag.
- The installer script matches the compiled installer and does nothing persistent beyond a normal per-machine install.
- SDL3 is the official build, and the Microsoft parts are signed.
- The updater asks first and hash-checks.
- There is a real user base and no AV reports.

Against it (why not Low):
- Everything is hand-built and unsigned, with no CI. The ~200 MB of recompiled game code and the gt4-gs build can't be reproduced by anyone else.
- gt4-gs is fetched unpinned at first setup, verified only by same-release sums.
- The project is a month old, single-author and AI-heavy, with several releases a day.

A compromised owner account could ship a bad build, and the hash checks wouldn't catch it. That is the residual risk.

**Practical answer:** safe enough for a hobbyist, with these mitigations.
1. **Use the portable zip, not the installer.** No admin rights, no HKLM writes, no icacls grant, and no silent elevated updates.
2. **Let our launcher handle updates.** Click "Skip this version" on GT4Recomp's own offers. If you used an rc build, set its channel to Stable.
3. Optionally, after the first run has installed gt4-gs (it needs internet once), add an outbound **Windows Firewall block for `GT4Recomp.exe` and `gt4-gs.exe`**. The game exes have no network code anyway; you lose only update checks and RetroAchievements.
4. To be extra careful, run the first setup once in **Windows Sandbox** (copy the zip and the ISO in) and watch for anything odd before using it on the host.

**Revisit to Low when** builds come from CI (or are signed) and the launcher pins gt4-gs by hash.

## Dump and hand-over
- **Disc:** Gran Turismo 4 **USA v2.00**, SCUS-97328, a plain `.iso` (no CHD/CSO).
  - Size: 5,314,478,080 bytes.
  - SHA-256: `67b6c0075837f3ae1132d608acf2858bf13b2dd62d6eae83dff76df02e4e824f`.
  - `CORE.GT4` and `SCUS_973.28` are pinned too.
- **v1.00 vs v2.00:** v1.00 has the same serial, so our launcher's serial match can't tell them apart. GT4Recomp refuses anything that isn't the pinned v2.00, and also PAL (SCES-51719) and JP discs.
- **Optional:** GT4 Spec II 1.10 (SCUS-97436, a fan mod image).
- **Hand-over:** GT4Recomp's own setup page has a file picker. It copies the ISO to `data\…\disc` (about 5.3 GB extra) and hashes it while copying. There is no CLI argument.
- **Where things live (portable):**

| What | Where |
|---|---|
| Settings | `user\config\settings.toml` |
| Controls | `user\controls.toml` |
| Saves | `user\games\gt4\Saves` |
| Replays | `user\games\gt4\Replays` |
| Disc copy, renderer, logs | `data\` (`data\gs`, `data\logs`) |
| Texture packs | `data\Textures` |

## Entry
Written to `<scratchpad>\entries-gt4.json`: slug `gt4`, exe `GT4Recomp.exe`, asset `^GT4Recomp-\d+\.\d+\.\d+(-rc\d+)?-portable\.zip$`, preserve `user` and `data`, **`archive: false`** (the exes embed recompiled game code). It validates.

**Caveat:** our launcher follows the latest non-prerelease, which is v1.2.5 and installer-only. **The entry won't install anything until 1.3.0 final ships a portable zip**, unless prereleases are allowed for this game.
