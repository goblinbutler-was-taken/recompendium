# Audit group-1: sc2 (Ring Out) and smg (Nebula)

All analysis was static. Nothing under `recomps\` was run, loaded or modified. The only programs I executed were official tools I had hash-verified, run on files in my scratchpad: mstorsjo's clang (llvm-mingw 20260616) to rebuild a 7 KB launcher from public source, plus Defender and `gh`.

---

## 1. sc2: Soulcalibur II "Ring Out" v1.6.10 (jackpoison-prog/RingOut)

**Verdict: LOW RISK.** The red flags are real, but every one I could check came back clean:

- Everything verifiable in the 242 MB bundle is byte-identical to official upstream releases.
- The launcher rebuilds from public source.
- Every script is benign.
- I found no network, persistence or download-and-run behaviour beyond stock Dolphin features, which are off by default.

What I could not prove are the two MSVC-built binaries (`moderngekko-run.exe` and `dolrecomp.exe`), which come from the private repo. Every check I could make on them is consistent with the public source.

### Provenance
- **Owner account and commits:**
  - The account was created 2026-07-26 and has 1 public repo and 6 followers.
  - The repo has 229 commits, all by "Jack Poison" or jackpoison-prog, all unverified.
  - It works as a one-commit-per-release mirror.
- **Actions and CI:**
  - The public repo has 0 Actions runs.
  - All 4 v1.6.10 assets were uploaded by `jackpoison-prog`, not by github-actions[bot].
  - `windows.yml` confirms the real repo is private.
  - The "scrub the repo name" step only trims `__FILE__` build paths (`/d1trimfile`) so the private repo's name doesn't leak. It is not code hiding. All 462 embedded source paths exist in the public tree at v1.6.10.
- **Integrity:**
  - The archive SHA-256 is `37ac3adc…` and matches GitHub's asset digest.
  - The installed folder equals the zip exactly: 11,603/11,603 files, no extras, no changes.
  - Setup has **never run**: there is no `game\`, no `work\` and no `g*_recomp.dll`.
- **Public text files:** all 113 shipped text files match git blobs at tag v1.6.10:
  - `setup.ps1`, `RingOut.ps1` and `RingOut.cmd`
  - `gc-art.py`
  - all 105 `module-src` files (CMake, C, `gen_module_tables.py` and profiles)
  - the shaders and `GRSEAF.ini`

  `CREDITS.txt` differs only by the appended FFmpeg section, which `package-windows.ps1` adds.

### Bundled third-party tools (all byte-identical to official)
I downloaded each official archive to `audit-dl\sc2\` and compared every file by SHA-256.

| Component | Official source | Result |
|---|---|---|
| llvm-mingw 20260616 ucrt-x86_64 (clang 22.1.8) | mstorsjo release, uploaded by github-actions[bot], sha256 `b9b68a4d…` | 7,285 files match. 2,197 absent files are exactly the trim list in `package-windows.ps1`: lldb/clangd/tidy and the arm/i686 triples. |
| CMake 4.4.4 windows-x86_64 | Kitware release `bace36e9…` | 4,145 files match. The 5 exes are Kitware-signed. |
| ninja 1.13.2 | ninja-build `07fc8261…` | match |
| Python 3.11.9 embeddable amd64 | python.org | 34 files match. 28 are PSF-signed. |
| ffmpeg.exe `n9.0.2-29-g6dfaba896f-20261020` lgpl | BtbN `autobuild-2026-10-20-13-08`, uploaded by github-actions[bot] | exact match `501ec04f…` |
| VC++ redist DLLs (bin\ and tools\) | Microsoft-signed 14.44.35211 | valid signatures |

- In total, 11,465 of 11,465 toolchain files are accounted for: **0 differ and 0 are unexplained.**
- `toolchain\python\bin` (Python 3.14) and `busybox\` are part of llvm-mingw itself and match.

### The 3 unsigned project binaries
- **`RingOut.exe` (17,920 bytes): reproduced.**
  - I rebuilt it from public `dist/.../launcher/RingOut.c` with the official clang 22.1.8 and the exact flags in `package-windows.ps1`.
  - The result is identical except for the 4-byte PE timestamp.
  - What it does:
    - It opens a file picker.
    - It runs `powershell.exe -NoProfile -ExecutionPolicy Bypass -File setup.ps1 "<iso>"`. The bypass is process-scoped.
    - It then runs `bin\moderngekko-run.exe`.
  - It imports only CRT, kernel32, user32 and comdlg32.
- **`dolrecomp.exe` (327 KB, MSVC):**
  - 926 of its printable strings were checked. All but 14 appear in the public DolRecomp source; the 14 are CRT/linker/manifest strings.
  - It imports CRT and kernel32 only, with no sockets.
  - It contains `wit.wiimm.de` and `gametdb.com`. Both are used only by the upstream `--setup` mode, which asks Y/N and shells out to `curl.exe`. `setup.ps1` never passes `--setup`.
  - The `extract` command can fall back to running a `wit` that the user installed themselves. It never downloads one.
- **`moderngekko-run.exe` (13.2 MB, MSVC LTO+PGO; a Dolphin fork plus SDL3, imgui, cubeb, curl and mbedtls):**
  - 13,694 strings were checked and 96% appear verbatim in the public tree.
  - I reviewed all 547 remaining strings by hand. All of them are macro or concatenation expansions: shader-generator templates, assert text, `%I64d` from PRId64, MSVC STL, Windows SDK and api-ms DLL names. None is a URL, command or path the source doesn't explain.
  - The version string is `RING OUT - Ver 1.6.10`.
  - PE timestamps run in a coherent CI sequence: runtime 21:30:56Z, dolrecomp 21:31:09Z, launcher 21:31:49Z on 2026-10-20, about 6 h before the release.
  - **Imports:** ws2_32, crypt32 and secur32 (Dolphin netplay, curl, mbedtls). It does not import wininet, winhttp or urlmon.
  - **Process launches:** the only one is `_popen("ffmpeg -v error -i \"<movie.afs>\" -f rawvideo -pix_fmt argb -")`. It runs a bare `ffmpeg`, resolved from the CWD that RingOut.exe sets to the game folder.

### Scripts (read in full)
- **`RingOut.cmd`:** launches `RingOut.ps1` with a process-scoped `-ExecutionPolicy Bypass`.
- **`RingOut.ps1`:**
  - It takes a single-instance lock and opens a disc picker.
  - It runs `setup.ps1` through `Start-Process powershell -ExecutionPolicy Bypass -NoExit`.
  - It then runs `bin\moderngekko-run.exe --user-dir userdata --game game`.
- **`setup.ps1`:**
  - It compiles a probe C file in `%TEMP%` and checks the ISO header.
  - It runs `tools\dolrecomp.exe extract` and then `dolrecomp --gamecube main.dol` with per-disc flags.
  - It runs cmake and ninja over `module-src` with the bundled clang, then copies the result to `bin\g<ID>_recomp.dll`.
  - It runs `python gc-art.py`. That script uses only the standard library and turns the disc banner and save icon into PNG/ICO.
  - It re-points the icon of "Ring Out.lnk" on the Desktop and in Start Menu\Ring Out, but only if those shortcuts target this folder.
  - It copies shaders to `userdata\Shaders`.
  - It starts the game once for 10 frames to warm the shader cache. Set `RINGOUT_NO_SHADER_WARMUP=1` to skip this.
  - It makes no network calls, sets no Run keys or scheduled tasks, and does no download-and-run.
  - If the bundled tools are missing it falls back to clang/cmake/ninja/python on PATH.
  - One thing to know: its error text tells users to "restore/exclude this folder" from AV if clang gets quarantined.
- **Build-time code:** the module CMake runs only `gen_module_tables.py` (pure parsing plus FNV hashes) and `llvm-profdata show`. It has no `file(DOWNLOAD)` and no ExternalProject.

### Domains in the binaries
- **`RingOut.exe`:** none.
- **`dolrecomp.exe`:** `wit.wiimm.de` and `www.gametdb.com`, only in the unused `--setup` mode.
- **`moderngekko-run.exe`:** all stock Dolphin or library strings.
  - `analytics.dolphin-emu.org`: Dolphin analytics. `Analytics.Enabled` defaults to false, CI builds with `ENABLE_ANALYTICS=OFF`, and a no-op shim header ships with it.
  - `lobby.dolphin-emu.org`, `stun.dolphin-emu.org` and `ip.dolphin-emu.org`: Dolphin netplay lobby and traversal. RingOut's netplay is direct IP only (`NetTraversalConfig direct{}`, user-initiated `--netplay-host`/`--netplay-join`).
  - `*.wc24.wii.com`: WiiConnect24 emulation, Wii only.
  - `gitlab.com/.../rtl_bt`: Bluetooth-passthrough firmware fetch. It is Wii only and asks first.
  - `dolphin-emu.org` and `wiki.dolphin-emu.org` (docs links), `github.com` (imgui FAQ), `curl.se` (doc text) and `libusb.info`.
  - `limadriver.org`, `msdn.microsoft.com`, `memtest86.com` and `sourceware.org` (message text).
  - `sega.com` and `all.net`, which are Triforce dummy data. The 192.168.29.x and 10.0.1.x addresses are Dolphin's BBA/Triforce tables.

### Signatures and Defender
- **Signatures:** `RingOut.exe`, `moderngekko-run.exe`, `dolrecomp.exe`, `ffmpeg.exe`, all llvm-mingw binaries, ninja and busybox are unsigned. CMake is signed by Kitware, Python by the PSF, and the VC++ DLLs by Microsoft.
- **On-demand Defender scan** of `recomps\sc2` with `-DisableRemediation` and signatures 1.461.165.0: **no threats**.
- There are no past detections for sc2 or RingOut in `Get-MpThreatDetection`.

### Couldn't verify
- Byte-reproducibility of `moderngekko-run.exe` and `dolrecomp.exe`. They are MSVC PGO builds from a private repo with no public CI logs, so there is no hash attestation.

### Mitigations
1. **Firewall:** block outbound and inbound for `recomps\sc2\bin\moderngekko-run.exe` unless you use netplay. The game needs no network. Hosting netplay listens on a port.
2. **First run in Windows Sandbox (optional):** setup compiles and also launches the runtime once.
3. **Defender exclusions:** don't add any, even though setup's error text suggests one if clang gets quarantined. Re-extract instead.
4. **Analytics:** leave Dolphin `Analytics.Enabled` off. It is off by default.

---

## 2. smg: Super Mario Galaxy "Nebula" v1.0.1 (keepvaibin/nebula). NOT installed

**Verdict: MEDIUM. Don't run it yet.**

- **Defender flags it:** a fresh on-demand scan detects the hand-uploaded `Nebula-Setup.exe` as **Trojan:Win32/Yomal!rfn**. The detection is on its embedded `Nebula.exe`, the launcher.
- **The code itself looks clean:**
  - The source and installer logic are fully public.
  - Every embedded text and source file matches tag v1.0.1.
  - Every download is pinned by SHA-256 to official Microsoft, LLVM-mingw, Kitware and ninja files.
  - Updates are user-initiated and checked against an RSA-3072 signature.
- **The evidence leans towards a false positive (details below), but I can't prove that.**
- **Every executable the user ends up running is a prebuilt binary:** made by hand on the developer's PC, unsigned, with no CI.

### Provenance
- **Repo:** created 2026-10-06, 317 stars, 723 commits.
- **Commit authors:**
  - **Correction to the games.json note:** most commits are not by "claude".
  - 702 are authored by "Vaibhav Shukla <keep.vaibin@gmail.com>" and 3 by "Vaibhav". That email isn't linked to the GitHub account, which is why the contributors API lists only `claude`.
  - Only 18 commits are by Claude <noreply@anthropic.com>.
- **Owner account:** keepvaibin, created 2023-01-12, with 5 public repos.
- **CI and uploads:** there are no workflows and 0 runs. Every release asset was uploaded by `keepvaibin`.
- **Tag and assets:**
  - Tag v1.0.1 points to commit `f02780de1d` (2026-10-16). `main` has moved past it: the 10-21 commits add Discord Rich Presence and achievements.
  - I downloaded `Nebula-Setup.exe` (35,131,392 B, `93d2542d…`) and `.sig` (`7f51c113…`) to `audit-dl\smg\release\`. Both match GitHub's digests.
- **Setup PE facts:**
  - .NET Framework 4 (v4.0.30319), x64, IL-only, built 2026-10-16 21:03:49Z.
  - Version info: "Nebula Setup", product version 1.0.1, company "keepvaibin".
  - **Not Authenticode-signed:** there is no security directory.

### What the Setup embeds
I extracted the 22 manifest resources by parsing the CLI metadata. Nothing was loaded or run.

- **Matches the public source at the tag:**
  - `toolchain.json`, `runtime-env.json`, README, LICENSE, THIRD-PARTY-NOTICES and the two shader-cache seeds all match byte for byte.
  - `source-manifest.json` names repo keepvaibin/nebula, commit `f02780de…` and 817 files. All 817 SHA-256s match the public tag zipball, and that list is the whole tree.
  - The embedded `nebula-source.zip` matches the manifest (817/817).
- **Prebuilt binaries:**
  - `NebulaRuntime.exe` (the game) and `avx2/NebulaRuntime.exe`.
  - `nebula-recomp.exe`, the Rust recompiler. Its strings include `C:\Users\vaibh\.cargo\...`, so it was built on the developer's PC.
  - `Nebula.exe` (launcher) and `NebulaSettings.exe`.
  - `galaxy_ppc_float`, `galaxy_softfloat` and `galaxy_dsp_alu` `.lib` files, in SSE2 and AVX2 builds.
  - All of these are unsigned and can't be reproduced from public CI.
- **So "compiles the game on your PC" covers only part of it.** Only the game modules (`RMGE01_game.dll`, `RMGE01_home_button.dll` and `RMGE01_dsp.dll`) are compiled locally. The runtime and the tools are the developer's own binaries.

### What the installer does (from `installer/src`, read in full for Setup)
- **Program.cs:**
  - Flags: `--update`, `--apply-update`, `--uninstall`, `--rollback`, `--input PATH`, `--root PATH`, `--source ZIP|DIR`, `--jobs N`, `--desktop-shortcut`, `--unattended`, `--remove-user-data` and `--accept-build-tools-license`.
  - `--unattended` runs the engine with no UI.
  - It refuses to download the compiler unless `--accept-build-tools-license` is passed. That flag accepts Microsoft's C++ Build Tools licence for you.
- **Toolchain.cs and toolchain.json:**
  - **Microsoft payloads:** 55 files from `download.visualstudio.microsoft.com`: 4 VC 14.44.17.14 VSIX, 11 Win11 SDK 10.0.26100 MSIs and 40 CABs.
    - I downloaded the pinned VS 17.14.41 `VisualStudio.vsman`; its SHA-256 matches the pinned `f0a50ea1…`.
    - All 55 entries (sha256, url and size) appear exactly in Microsoft's manifest.
  - **Other pinned tools:**
    - llvm-mingw 20260922, `e3ad77d1…`, matching GitHub's bot-uploaded digest.
    - CMake 3.31.6, `d163cd3a…`, matching Kitware's SHA-256 file.
    - ninja 1.12.1, `f550fec7…`, matching my own download.
  - **Verification:** each download is rejected if its SHA-256 doesn't match.
  - **How they are unpacked:**
    - The MSIs are unpacked with `%SystemRoot%\System32\msiexec.exe /a <msi> /qn TARGETDIR=...`. That is an administrative extract with no elevation; the manifest requests `asInvoker`.
    - The zip and VSIX files are extracted with a path-traversal guard (`SafeJoin`).
  - **Build environment:** builds get an isolated PATH, INCLUDE and LIB.
- **SourceTree.cs:**
  - It uses the embedded source zip. Only if that fails does it fetch `https://codeload.github.com/keepvaibin/nebula/zip/<commit>`. That download isn't hash-pinned, but every file is then checked against the embedded 817-file SHA-256 manifest, and extra files are rejected.
- **InstallEngine.cs:**
  1. Identifies the disc; README says it checks the SHA-1 of `main.dol`.
  2. Runs `nebula-recomp package-content` and `generate`.
  3. Runs cmake and ninja with clang-cl to build the 3 modules.
  4. Calls `LoadLibraryEx` on the freshly built modules to check their exports.
  5. Extracts the prebuilt exes, copies Setup to the install root and writes `install.json` with file hashes.
  6. Keeps one previous version for rollback.
- **Integration (Support.cs):**
  - Start Menu\Nebula shortcuts: Nebula, Nebula Settings, Update Nebula (`--update`) and Nebula Setup. A desktop shortcut is optional.
  - `HKCU\Software\Nebula\InstallRoot` and `HKCU\...\Uninstall\Nebula`.
  - **No Run keys, services, scheduled tasks or elevation.**
  - Uninstall uses a `cmd /c ping & del & rmdir` self-delete of its own setup copy.
- **Updater (the `.sig` scheme):**
  - Only on user action (the `--update` shortcut or the Update button), it fetches `https://api.github.com/repos/keepvaibin/nebula/releases?per_page=30`.
  - It picks a newer `Nebula-Setup.exe` that comes with a `.sig`, prompts you, and downloads both.
  - It then checks an **RSA PKCS#1 v1.5 SHA-256 signature, 3072-bit**. The public key is compiled into Setup; I confirmed it is embedded and identical to `installer/release-public-key.xml`, which hasn't changed since the first commit.
  - It runs `--apply-update` only if the signature verifies.
  - I checked the v1.0.1 `.sig` against that key and it is **valid**.
  - **What the scheme does and doesn't protect against:** it stops a swapped asset or a compromised CDN, but it doesn't protect against the developer or their key. It is not a third-party signature. Non-beta channels can pick up prereleases.
- **Launcher, Nebula.exe and NebulaSettings.exe:** these make no network calls. They only open `github.com/keepvaibin/nebula/releases` in a browser, or start Setup `--update` on click.

### Domains
- **Setup:**
  - `download.visualstudio.microsoft.com` (pinned payloads).
  - `github.com` and its release-asset CDN: llvm-mingw, Kitware CMake, ninja, and Nebula updates.
  - `api.github.com` (update check, user-initiated).
  - `codeload.github.com` (source fallback).
  - `aka.ms` and `go.microsoft.com` (licence link, opened only on click).
  - The remaining hits are schemas.microsoft.com, fsf.org, gnu.org and creativecommons.org licence text.
- **`NebulaRuntime.exe`:** **no URLs or domains**. The `.xyz` hits are shader swizzles.
  - It imports d3d12, dxgi, xaudio2, xinput, hid, winusb, setupapi, bcrypt and dbghelp. There is **no ws2_32 or winhttp**.
  - Of its 4,191 strings of 24+ characters, all but 40 are in the public `runtime/` source; the 40 are CRT/STL/HLSL or compiler strings.
  - Its only `ShellExecuteW` opens `Nebula.exe` next to itself.
- **`nebula-recomp.exe`:**
  - Its crate paths (aes, nod, bzip2, lzma, zstd, rayon, serde, clap and others) are all in Cargo.lock.
  - It has no network crates or socket imports.
- **`Nebula.exe` and `NebulaSettings.exe`:** only `github.com/keepvaibin/nebula/releases`.

### Defender and the Yomal!rfn detection
- **What I saw:**
  - The on-demand scan of `audit-dl\smg\release` found **Trojan:Win32/Yomal!rfn** in `Nebula-Setup.exe->17_Nebula.exe`.
  - Real-time protection also quarantined my extracted copy of `Nebula.exe` in the scratchpad (ThreatID 2147927549).
  - The rest of the payload scans clean: both NebulaRuntime builds, nebula-recomp, NebulaSettings, the libs and the source zip.
- **Evidence for a false positive:**
  - `Nebula.exe` and the clean `NebulaSettings.exe` are the same size (236,544 B) and are the same C# Launcher project built twice. They differ only by one method (`OpensSettings` / `set_Visible`) and the literals `--settings` / `Welcome to Nebula` versus `NebulaSettings.exe`.
  - Every C# string literal in both files, apart from version-resource fields, is in the public `installer/src`. They embed the tag commit `f02780de…`.
  - `!rfn` is the same cloud/ML reputation-style suffix as Skate 3's `Suschil!rfn`.
  - The file is new, unsigned, low-prevalence .NET that starts other processes.
- **Not proven:** I did not decompile the IL. A string-free payload hidden in IL can't be ruled out by this method.

### Couldn't verify
- That the prebuilt `NebulaRuntime.exe`, `nebula-recomp.exe`, `Nebula.exe`, `NebulaSettings.exe` and the 6 `.lib` files were built from this source. There is no CI and they aren't reproducible.
- The full IL behaviour of `Nebula.exe`.

### Mitigations
1. **Don't run it yet.** Submit `Nebula-Setup.exe` to Microsoft at microsoft.com/wdsi/filesubmission as a possible false positive and wait for a verdict or a re-release. Don't add Defender exclusions to get around the detection.
2. **If you go ahead, first run it in Windows Sandbox:**
   - Install with your ISO and watch what it does.
   - Setup needs internet for about 390 MB of Microsoft and LLVM downloads.
3. **On the real PC:**
   - Install per-user with no admin rights. It never asks for them.
   - Firewall-block `NebulaRuntime.exe`, `Nebula.exe` and `NebulaSettings.exe`; the runtime has no network code.
   - Only allow `Nebula-Setup.exe` out while installing or updating.
4. **Updates:**
   - Use only the signed in-app updater, or download by hand and check the `.sig`.
   - Expect v1.0.2+ to add Discord Rich Presence (on main since 10-21), which talks to the local Discord client.
5. **`--unattended`:** in the RecompLauncher context it is fine, but `--accept-build-tools-license` accepts Microsoft's licence on your behalf.

---

### Files
- Report: `<scratchpad>\audits\group-1.md`
- Evidence:
  - `...\scratchpad\g1-sc2-zipcompare.txt`
  - `...\scratchpad\g1-sc2-blobcompare.txt`
  - `...\scratchpad\g1-sc2-toolchaincompare.txt`
  - `...\scratchpad\work-g1\strcov-*.txt`
  - `...\scratchpad\work-g1\strings*\`
- Downloads: `...\scratchpad\audit-dl\sc2\` (official toolchains, ffmpeg, source) and `...\scratchpad\audit-dl\smg\` (release, source, payload, vsman).
- The extracted `Nebula.exe` was quarantined by Defender. Nothing else was touched.
