# Security audit: group-2 (skate3, sm64coopdx, lostodyssey)

All checks were static. Nothing was run. Nothing under `recomps\` was changed. Defender settings were not touched.

Defender used signatures 1.461.165.0 and engine 1.1.26090.9. Every scan used `MpCmdRun -Scan -ScanType 3 -DisableRemediation`.

| Project | Verdict | One-line reason |
|---|---|---|
| skate3 v2.0.2 | **Low risk (false positive is very likely)** | Public source, no malicious code paths. It is a hand-built, unsigned release. Defender flags only the zip, never the extracted files. A first-run self-patch with hidden PowerShell looks like malware to heuristics. |
| sm64coopdx v1.5.1 | **Low risk** | The exe is provably the CI build of the tag. The "no source" updater is actually built from the public `coop-deluxe/coopdx-updater` repo. The updater runs only after you click to confirm an update, but it does not verify what it downloads. |
| lostodyssey v1.0.6 | **Low risk** | Strong CI provenance via `github-actions[bot]` and a matching artifact digest. All third-party DLLs are vendor-signed. The self-updater asks before installing but does not hash-check the zip. Log upload is opt-in only. |

---

## 1. skate3 (mchughalex/skate3recomp v2.0.2)

**Verdict: low risk. The Defender hit is almost certainly a false positive.** The release is unsigned and hand-built, so you are trusting one developer, not a CI pipeline.

### Files and signatures

The install `recomps\skate3\` contains two files, both **NotSigned**. Their VersionInfo says "Skate3Recomp project 2.0.2".

| File | SHA-256 |
|---|---|
| `skate3.exe` | `088b3d37…1999` |
| `rexruntime.dll` | `54cb035a…daa2` |

Both are byte-identical to the entries in `_archive\skate3\v2.0.2@2026-07-24\Skate3Recomp-Windows.zip`. The zip holds only these two files.

### Provenance

- **Asset uploaded by hand.** The uploader is `mchughalex`, not `github-actions[bot]`.
- **No CI exists.** The repo has no `.github/` directory and no workflows, so no CI log hash is possible.
- **The zip matches GitHub's digest.** Its SHA-256 `b9785b9f3ba6f8180268dc5ea26ed2ec7b64af46a4c04219a33236c64bc65a17` equals the API `digest` and `release.json`. That proves only that the file is what the author uploaded, not that it came from the tagged source.
- **Timeline:**
  - Tag `v2.0.2` points to commit `f6e0ae87`; the last commit was 20:49Z.
  - PE timestamp: 2026-07-24 21:08:45Z.
  - Upload: 21:20:54Z.
  - The timeline is consistent, but a local build can't be reproduced. Building also needs the game's XEX.
- **Owner account.** The account dates from 2017, has 2 public repos and 42 followers, and is the sole contributor (227 commits). The repo was created 2026-06-04 and has 1.7k stars.
- **Source is fully public.** That includes the submodule `mchughalex/rexglue-skate3`; commit `7eb0faf` exists publicly.

### Defender analysis (`Trojan:Win32/Suschil!rfn`)

- **Only the zip is flagged.** Re-scanning today, the zip is still detected. The install folder, with the **same bytes extracted, is clean**.
- **Detection history.** `Get-MpThreatDetection` shows about 11 hits, all on the zip only. Paths were `C:\Recomps\_downloads\…` and `recomps\_archive\skate3\…`.
- **Interpretation.** A detection that follows the archive and not the code is the pattern of a reputation, hash or cloud-ML verdict on a rare, unsigned file. It is not a match on malicious code.
- **No packing.** Section entropy is normal: `.text` 5.92 for a 96 MB section. There is no UPX or packer, no overlay, and no high-entropy blobs.

What in the binary plausibly drives the heuristic. All of these are legitimate when checked against source:

- **Unsigned 100 MB exe, low prevalence, hand-uploaded.**
- **First-run self-modification** in `src/skate3_win_icon.cpp`. This is the most malware-like behaviour:
  - It copies its own exe and writes icon resources (`BeginUpdateResource`/`UpdateResource`).
  - It **renames the running exe into `%TEMP%\skate3-pre-icon-<pid>.old`** and sets it **Hidden**.
  - It swaps in the patched copy.
  - It then spawns `powershell.exe -NoProfile -WindowStyle Hidden -Command "Wait-Process -Id <pid>; Remove-Item -LiteralPath '<that file>' -Force"` with `CREATE_NO_WINDOW`.
  - Purpose: putting the game's own tile icon into the exe for Explorer. It is benign but reads like a dropper.
  - Side effect: **after the first run with game data, `skate3.exe`'s hash will change**, so the launcher's `installedExeSha256` will no longer match.
- **Imports a spyware heuristic might weigh:**
  - `GetAsyncKeyState`: debug hotkeys and mouse/keyboard input.
  - `PrintWindow` plus GDI capture plus `GdipSaveImageToFile`: the screenshot feature in `skate3_screenshot.cpp`.
  - WinHTTP: the title-update download.
  - `CreateProcessW`: restart and the icon helper.
  - `MoveFileExW`, `SetFileAttributesW`.
- **`rexruntime.dll`:**
  - `AdjustTokenPrivileges` enables `SeIncreaseBasePriorityPrivilege` in the D3D12 provider (Xenia-derived).
  - `BCrypt*` handles Xbox crypto.
  - `ShellExecuteW` and `WS2_32` are also imported.

### Network

- **One endpoint in the exe:** `https://xboxunity.net/Resources/Lib/TitleUpdate.php?tuid=21774`.
  - Source: `src/skate3_title_update_installer.cpp`.
  - It is the `skate3_title_update_url` cvar, which can be overridden in `skate3.toml`.
- **HTTPS.** It uses WinHTTP with `WINHTTP_FLAG_SECURE` when the scheme is https, which it is. The download is capped at 256 MB.
- **Verified.** It parses the STFS package and extracts exactly `default.xexp` (1,701,888 bytes, SHA-256 `eb9ef910…1f4c`) and `data/webkit/EAWebkit.xexp` (4,096 bytes, `5d4a308d…9438`). Size and SHA-256 are pinned in code, and any mismatch fails. Even a malicious server or overridden URL can only deliver those two exact files.
- **Nothing downloaded is executed.**
  - The `.xexp` files are written into `game\` as data patches for the recompiled game.
  - The temp file `%TEMP%\skate3_title_update_download.tmp` is deleted.
  - The curl/`std::system` path is Linux/macOS only.
- **Other strings are inert:** the `rexruntime.dll` URLs are imgui, LLVM, DXC and xenia.jp FAQ links. The `*.xyz` hits in `skate3.exe` are shader swizzle tokens, not domains.
- **No persistence:** no Run keys, schtasks, Startup folder, webhooks or wallet/browser paths.

### Not verified

- That the binary was built from tag `f6e0ae87`: there is no CI, and a reproducible build isn't possible.
- Runtime behaviour.

### Mitigations

- If you want to be strict, run it once in Windows Sandbox or a VM.
- Otherwise, to keep its network use minimal:
  - Add a firewall outbound-block rule for `skate3.exe` **after** Title Update 3 is installed. You can also supply TU3 via the file picker or `SKATE3_INSTALL_TU=<path>` and block it from the start.
  - Expect the one-time exe self-patch and hidden PowerShell on first run. Don't treat that as an infection.
  - Expect the launcher's exe hash check to change after first run.
- Don't add a Defender exclusion for the folder. The extracted files aren't flagged, so none is needed. If the zip keeps getting quarantined, use "Allow" on that one threat only.

---

## 2. sm64coopdx (coop-deluxe/sm64coopdx v1.5.1)

**Verdict: low risk.**

### Files and signatures

| File | Signature | Notes |
|---|---|---|
| `sm64coopdx.exe` | NotSigned | MinGW build. The 24 KB overlay is the normal COFF symbol table (`PointerToSymbolTable` = last section end). |
| `coopdx_updater.exe` | NotSigned | .NET NativeAOT, version 1.0.1.0 |
| `discord_game_sdk.dll` | **Valid, Discord Inc.** | |

All three files match the zip `sm64coopdx_Windows.zip`, whose SHA-256 `2a98c40a…2381` equals the API digest.

The other bundled content is clean:

- **44 Lua mods:** no `os.`/`io.`/`require`/`load`/`dofile`/`popen` calls and no URLs.
- **`.ini` language and palette files:** no URLs.

### Provenance

- **Asset uploaded by hand** by `AgentXLP`, the lead maintainer with 1,033 commits. The org dates from 2023 and has 8+ active contributors.
- **The exe is proven to be the CI build.**
  - CI run `26730490575` (`workflow_dispatch` on tag commit `8cd6e597`) finished 01:40:26Z.
  - Its Windows job printed the annotation `Hash of file '../build/us_pc/sm64coopdx.exe': 11879633110928452971 :: 0XA4DCEF5F96DBED6B`. That is libstdc++ `std::hash`, from `tools/hash_file.cpp`.
  - I reimplemented it in `scratchpad\g2tools\stdhash.ps1`. The installed `sm64coopdx.exe` gives **exactly `0XA4DCEF5F96DBED6B`**.
  - The zip entry timestamps (01:39:54–01:40:04) also match that run.
  - The run's artifacts are deleted and the logs return 410, so the zip itself can't be compared.
- **Prebuilt libraries.** The repo commits prebuilt static libs that get linked into the exe: `lib/coopnet/win64/libcoopnet.a`, `libjuice.a` and `liblua53.a`. Their sources live in other repos; not audited.

### `coopdx_updater.exe`

**It is not sourceless.** The source is the public C# repo `coop-deluxe/coopdx-updater`. The URL is embedded in the binary: `api.github.com/repos/coop-deluxe/coopdx-updater/releases/latest`.

How the shipped binary traces to source:

- **Repo match.** Its git blob SHA `41c1ee9b…` equals `updater/win64/coopdx_updater.exe` at the tag. It was committed by EmeraldLoc at 2026-06-01 01:13:57Z ("Update updater libs").
- **Build-time match.** The PE timestamp is **01:08:54Z**. That falls inside the Windows job of coopdx-updater CI run `26729925303` (commit `d7dc347258`), which ran 01:08:00–01:09:01Z.
  - The artifacts have expired, so I couldn't hash-compare. Strong circumstantial match.
- **It is not the published release asset.** Release 1.0.1.0 `coopdx_updater_windows.exe` is 5,296,640 bytes; the installed one is 5,299,200. Both carry version 1.0.1.0. The later Aug-20 source commit, which adds elevation, is **not** in this binary.

What it does, per source at `d7dc347`, which matches the strings:

1. **Updater-update check.** It GETs `https://api.github.com/repos/coop-deluxe/coopdx-updater/releases/latest` and compares `tag_name` to its own version.
   - If they differ, it just prints "update available" and exits.
   - It never self-downloads.
2. **Version check.** It reads `https://raw.githubusercontent.com/coop-deluxe/sm64coopdx/refs/heads/main/src/pc/network/version.h`.
3. **Download.** It downloads `https://github.com/coop-deluxe/sm64coopdx/releases/latest/download/sm64coopdx_Windows.zip` over HTTPS, using .NET HttpClient with the OS trust store.
   - **No hash or signature check.** Trust rests on TLS plus the GitHub accounts of the org maintainers.
4. **Install.** It extracts top-level files over the install, so it overwrites `sm64coopdx.exe` and the DLLs. It refreshes `lang\`, `mods\` and `dynos\` with path-traversal checks.
5. **Records.** It writes `%LOCALAPPDATA%\coopdx-updater\version.txt`.
6. **Runs.** It launches `sm64coopdx.exe --skip-update-check`.
   - With `--game-update` it first copies itself to `%TEMP%\coopdx-updater\` and relaunches from there.

What it does not do:

- No persistence: no Run keys, tasks or services.
- No other domains. The `schemas.microsoft.com`/`w3.org` strings are .NET runtime claims and XML schemas, and "Cookies" is HttpClient.

### How it is triggered

- **Every start,** unless hosting a server, the game does a WinINet GET of the same `version.h` URL via `src/pc/update_checker.c`.
- **Only if the version is newer and `coopdx_updater.exe` exists,** it shows an in-game **confirm dialog**.
- **Only on "yes"** does it `CreateProcessA("coopdx_updater.exe --game-update")` and exit (`src/pc/utils/misc.c`).

### Main exe network

Domains in `sm64coopdx.exe`:

| Domain | Use |
|---|---|
| `raw.githubusercontent.com` | Update check |
| `net.coop64.us:34197` | CoopNet lobby server (`DEFAULT_COOPNET_IP`) |
| `stun.l.google.com` | STUN for NAT traversal, inside the prebuilt libcoopnet/libjuice |
| `mods.sm64coopdx.com` | A link in the host-mods panel |
| `gcc.gnu.org`, `lua.org` | Inert strings |

Also present, all expected:

- Direct-IP play on port 7777 (WS2_32 `bind`/`listen`/`recvfrom`).
- `IPHLPAPI` `GetAdaptersInfo`.
- Discord SDK.
- `SetWindowsHookEx`/`GetAsyncKeyState` from SDL input.
- `ShellExecute` for opening links and folders.

Nothing else was found.

### `--skip-update-check`

Yes, `--skip-update-check` exists: `src/pc/cliopts.c` sets `gCLIOpts.skipUpdateCheck`, which skips `check_for_updates()`. There is no config-file equivalent. `--no-discord` disables Discord.

### Defender

Install folder and zip: no threats.

### Not verified

- The updater exe as a hash match to a CI artifact (the artifacts have expired).
- Contents of the prebuilt `libcoopnet.a`/`libjuice.a`/`liblua53.a`.
- Runtime behaviour.

### Mitigations

- Set launcher args for sm64coopdx to `["--skip-update-check"]` so updates come only through the launcher, which pins hashes. That also means `coopdx_updater.exe` never runs.
- The `games.json` note ("no source there") is wrong. Its source is `coop-deluxe/coopdx-updater`.
- Optionally add a firewall outbound-block rule for `coopdx_updater.exe`.
- Leave `sm64coopdx.exe` network access on if you want online co-op.

---

## 3. lostodyssey (freefrank/LostOdysseyRecomp v1.0.6)

**Verdict: low risk.** This is the best provenance of the three.

### Provenance

- **Uploaded by CI.** The release and every asset were uploaded by **`github-actions[bot]`**, from the `Release` workflow run `39198555052`. That was a push of tag `v1.0.6`, commit `b11c884e`, triggered by actor `freefrank`.
- **CI log chain:**
  - The Windows job built `LostOdysseyRecomp-windows-x64-v1.0.6.zip` and uploaded the artifact with digest `sha256:67b229db…d984`.
  - The publish job downloaded it and **verified that digest**.
  - It listed `dist/LostOdysseyRecomp-windows-x64-v1.0.6.zip` at **153,323,454 bytes** and ran `gh release upload`.
  - The release asset digest `d332c86c…4ce4ec` and size equal the archived zip and `release.json`.
  - The CI never prints the inner zip's SHA-256, but size plus bot upload from that run is a solid chain.
- **`manifest.json`** in the install records `"commit": "b11c884e…"`, `"version": "v1.0.6"`, `"development_build": false`.
- **Owner and history.** The owner account dates from 2011 with 86 repos. `freefrank` has 1,395 commits, and there are several other contributors. The repo was created 2026-09-05.
- **One private part.** CI checks out `freefrank/LostOdysseyRecomp-build-inputs` with a deploy key, sparse-checkout `/default.xex` only. That is the copyrighted game executable needed for recompilation, not code. Everything else is public.
- **Third-party SDKs** are fetched from official GitHub releases (`NVIDIA-RTX/Streamline` v2.14.1, `intel/xess` v3.0.2) and the AMD FidelityFX `PrebuiltSignedDLL`, each with pinned verification scripts.
- **AI and Discord workflows.** The repo has a Claude Code workflow (`claude.yml`) that can be triggered from issues. It has `contents: read` only, so it can't push or tag. The Discord sync workflow is also `contents: read`.

### Signatures

- **`LostOdysseyRecomp.exe` is NotSigned.**
- **Every bundled DLL is validly vendor-signed:**
  - **AMD:** `amd_fidelityfx_dx12`
  - **Microsoft:** `dxcompiler`, `dxil`
  - **Microsoft Windows:** `msvcp140`, `vcruntime140`, `vcruntime140_1`
  - **Intel:** `libxess`, `libxess_fg`, `libxell`
  - **NVIDIA:** `nvngx_dlss`, `nvngx_dlssg`, `sl.*`, `NvLowLatencyVk`
- **Exe structure is normal:** `.text` entropy 6.10. `.rsrc` entropy is 7.99 but only 176 KB (compressed icon/PNG). No packer, no overlay.

### Self-updater

Source is `LostOdysseyRecomp/updater/*.cpp`, and it is all public. Flow:

1. **Startup check.** Each start, `PrepareAtStartup` (`windows_http.cpp`) does an HTTPS GET of `https://api.github.com/repos/freefrank/LostOdysseyRecomp/releases/latest`, with an 8 s cap.
   - It is disabled by **`LO_NO_UPDATE=1`** (any value other than `0`) or `automatic_updates=0` in `settings.ini`.
2. **Asset selection.** It picks only the asset named exactly `LostOdysseyRecomp-windows-x64-<tag>.zip`. Its `browser_download_url` must start with `https://github.com/freefrank/LostOdysseyRecomp/releases/download/`, and up to 3 redirects to GitHub's CDN are allowed.
3. **Consent.** It shows an **Install / Later consent window** with the changelog. Nothing downloads without "Install".
4. **Download.** It downloads to `.update\operation-<pid>-<tick>\download.zip`.
   - **No SHA-256 or signature check** of the zip, even though the API provides `digest`. Integrity rests on TLS plus GitHub, specifically freefrank's account and CI.
   - The expected size is not enforced either.
5. **Staging checks** (`stage.cpp`):
   - The zip must have a single root, a `manifest.json` with `development_build=false` and `version == tag`, and contents exactly matching the manifest allowlist.
   - No `..`, absolute paths, `\` or `:`.
   - It refuses to touch `save/`, `profile/`, `cache/`, `logs/`, `captures/`, `game/`, `settings.ini` and `game-path.txt`.
6. **Apply.** It copies the current exe to `.update\…\LostOdysseyUpdater-runner.exe` and writes `apply-plan.json`. It then launches the runner with `--apply-plan`. The runner validates that paths stay inside the install root, replaces files with rollback, and relaunches `LostOdysseyRecomp.exe`.

The only thing it executes is its own runner copy and then the newly installed game exe.

### Other network and process behaviour

- **Shader-pack download** (`shader_pack_download.cpp`, `pipeline_corpus_download.cpp`).
  - It is offered on first start, from GitHub releases of the same repo.
  - **It is SHA-256 verified** against the index (download, then verify, then `VerifyAll`).
  - It is skippable, and controlled by `LO_SHADER_PACK_DOWNLOAD`/`LO_SHADER_PACK_INDEX_URL`.
- **Opt-in log upload.** It POSTs to `https://lo.dotslash.pro/v1/logs` (`os/log_collection.cpp`, `PRIVACY.md`).
  - Consent defaults to undecided, which means off. It asks once on first run and is stored in `log-collection.ini`.
  - It can be toggled at Settings → System → Log collection.
  - It sends a filtered previous-session error/crash summary of at most 60 KB, with user and computer names scrubbed. Redirects are disabled.
  - It is a Cloudflare Worker run by the developer. The privacy doc says copies are also kept indefinitely in the private build-inputs repo.
- **PowerShell use.** `os/capture_archive.cpp` runs `%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -NonInteractive -Command [ZipFile]::CreateFromDirectory(...)`. That is only for the user-triggered "Capture render state" debug zip.
- **Domains in the exe:**
  - Functional: `api.github.com`, `github.com`, `lo.dotslash.pro`.
  - Inert doc/licence strings: `iryoku.com` (SMAA, including a `gmail.com` author address in the licence header), `devblogs.microsoft.com`, `streams.videolan.org`/`ffmpeg.org`, `GameTechDev/XeGTAO`.
- **No persistence** or credential/wallet strings.

### Scripts

- **`mo2\game_lostodysseyrecomp.py`.** Read in full. It is a Mod Organizer 2 game-definition plugin that only validates mod folder layout.
- **`mo2\lostodysseyrecomp_export.py`** (1,373 lines). Imports and every process, delete and URL call were reviewed. It is an MO2 tool that runs `LostOdysseyRecomp.exe --export-assets …` via `QProcess`, opens Explorer on outputs, and prunes only its own preview/export cache. It has no network calls.
- **Neither runs** unless you copy them into MO2.

### Defender

Install folder and zip: no threats.

### Not verified

- SHA-256 of the inner zip inside the CI artifact. I only matched size, and did not download the 152 MB artifact.
- Runtime behaviour.

### Mitigations

- Set `LO_NO_UPDATE=1` in the launcher's env for this game, or `automatic_updates=0` in its `settings.ini`. Then updates only come from the launcher, which hash-pins them, and the game makes no startup call to `api.github.com`.
- Answer "No" to the log-collection prompt unless you want to help. If declined, nothing goes to `lo.dotslash.pro`.
- The shader-pack download is hash-verified and safe to accept. You can also skip it and compile shaders locally.

---

## Tools and artefacts

All under `<scratchpad>\`:

- `g2tools\scan-strings.ps1` and output `g2tools\strings-g2.txt`
- `g2tools\pe-info.ps1` and output `g2tools\pe-g2.txt` (sections, entropy, imports)
- `g2tools\stdhash.ps1` (libstdc++ `std::hash` reimplementation used to match the sm64coopdx CI hash)
- Fetched sources and logs:
  - `audit-dl\skate3-src\`
  - `audit-dl\sm64-src\`
  - `audit-dl\coopdx-updater-src\d7dc347\`
  - `audit-dl\lo-src\` (includes the `winrel.log` and `publish.log` CI logs)
