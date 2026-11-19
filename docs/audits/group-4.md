# Group 4 audit: ob64, fable2, unicorn, tlg, sotn

Static analysis only. Nothing was run or loaded, and nothing under `recomps\` was modified.

## What applies to all five

- **Install integrity.** Every installed file is byte-identical (SHA-256) to the entry in the archived release zip. ob64 has 11 files, fable2 12, unicorn 302, tlg 1413 and sotn 51. No files are missing or extra. Each archived zip's SHA-256 matches its `release.json` and the GitHub API `digest` of the release asset.
- **Defender.** I ran `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on each install folder. All five reported "found no threats". `Get-MpThreatDetection` holds 13 entries, all for Skate 3 (`Suschil!rfn`) and BlueWake (`Tecabans.STV!cl`). None involves a group-4 game.
- **Tooling.** I wrote my own static parsers: PE imports, the ECMA-335 metadata tables (AssemblyRef/TypeRef/MemberRef/ImplMap/#US), the .NET single-file bundle, and the PyInstaller CArchive/PYZ. Each ran with `python -I` against copies extracted into `scratchpad\g4\extract\`. Nothing was imported or reflection-loaded.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater |
|---|---|---|---|---|---|
| ob64 | **Low risk** | github-actions[bot] (hosted runners) | exe unsigned; MS runtime DLLs signed | none (no socket/HTTP imports) | none |
| fable2 | **Medium** (provenance) | **himdo by hand**, no CI | all 4 native binaries unsigned; launcher bundle 445/447 MS-signed | Winsock in rexruntime (Xbox net emulation), no hardcoded hosts | none |
| unicorn | **Low–medium** | github-actions[bot], CI log prints matching SHA-256 | exe/vwport unsigned; Python PSF-signed | launcher only: api.github.com | **ON by default**, SHA256SUMS check, runs downloaded exe |
| tlg | **Low risk** | github-actions[bot], SHA256SUMS matches | launchers/probe unsigned; Python PSF, Qt Company signed | launcher only: api.github.com (on demand) | OFF by default, SHA256SUMS/digest required, runs downloaded exe |
| sotn | **Medium** (updater) | github-actions[bot] (hosted) | all 41 unsigned (ReadyToRun strips signatures) | sotn.dll HttpClient → api.github.com | **ON by default, no hash or signature check**, runs downloaded exe |

None of the five shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks or unknown hosts.

---

## 1. ob64: lfarroco/ogre-battle-64-recomp v0.8.3

**Verdict: low risk.**

**Provenance**
- The owner `lfarroco` is a 2013 account with 58 public repos. The repo was created 2026-08-24. Contributors: lfarroco (217 commits) and one other (1). There is no license (`license: null`).
- Tag v0.8.3 points at commit `e338e4ca` ("game speed toggle"). Release workflow run 38556221216 (event `push`, tag v0.8.3) built every platform on **GitHub-hosted** runners: windows-2022, macos-14 and ubuntu-24.04. None was self-hosted.
- Its "Attach" job finished at 11:59:19. The asset was created at 11:59:15 by `github-actions[bot]`. An earlier `workflow_dispatch` run (10:09) only produced the draft; the tag run re-uploaded with `--clobber`. That explains the "re-uploaded under the same tag" pattern: it is CI overwriting its own draft, not a hand swap.
- The log prints no SHA-256 of the zip. It only shows a 17M size and the artifact-zip digest. The GitHub asset digest `d9c26958…` equals the archive's.
- **Not fully public.** The generated C (`RecompiledFuncs`, `Bank*Funcs`, `RspFuncs`) and the packaged `.nrm` example mods come from the private repo `lfarroco/ogre-recomp-private` (`files.tar.gz`), fetched with the `OGRE_DATA_TOKEN` secret. CI checks that the bundle records public commit `e338e4ca`, and the log confirms it.

**Binaries and signatures**
- `ogrebattle64.exe` and `dxcompiler.dll` (DXC 1.7.0.4147, "Out Of Band") are unsigned.
- `dxil.dll`, `msvcp140*.dll` and `vcruntime140*.dll` are validly signed by Microsoft.
- Imports of `ogrebattle64.exe`: d3d12, dxgi, dxcompiler, D3DCOMPILER_47, SHELL32 (`ShellExecuteW` and drag-drop, the usual SDL), ADVAPI32 (registry *read* only), user32/gdi32/winmm/setupapi.
- **No ws2_32, wininet, winhttp or urlmon**, and no network DLL names in its strings.

**Strings and domains**
- `ogrebattle64.exe` contains no URLs at all.
- The README links github.com/lfarroco/ogre-battle-64-decomp and libsdl.org.
- DXC carries khr.io, github.com/KhronosGroup and github.com/Microsoft issue links. The MS DLLs carry microsoft.com PKI URLs.

**Scripts and mods**
- There are no scripts.
- `mods\*.nrm` are zips of `mod.json` plus a MIPS `mod_binary.bin` and symbols: guest N64 code, all `enabled_by_default: false` (EXP overflow, item randomizer, skip boot logos). They contain no native DLLs.

**Updater:** none.

**Couldn't verify:** the private generated code, i.e. that the exe corresponds to public source plus a clean recompile.

**Mitigations:** none needed. Optionally firewall-block `ogrebattle64.exe`; it has no network code.

---

## 2. fable2: himdo/Fable-2-Recomp 1.5.0

**Verdict: medium.** This is a provenance and verifiability concern. I found no malicious indicators.

**Provenance**
- The owner `himdo` is a 2013 account. The repo was created 2026-08-30 under the MIT license. Contributors: himdo 135, Locme 9, claude 7, and others.
- **The asset was uploaded by hand by `himdo`**. The repo has no workflows and no Actions runs at all.
- `rexruntime.dll` embeds the build path `D:/projects/hacking/Windows/Fable 2 Rexglue/thirdparty/rexglue-sdk/...`, so it was built on a developer PC.
- The recompiled game code is generated locally from the retail XEX and isn't in the repo, so `fable_2.exe` (110 MB) can't be reproduced from public source.

**Signatures**
- `fable_2.exe`, `rexruntime.dll`, `rexgpu-xenos.dll` and `Fable2Launcher.exe` are all unsigned.

**Fable2Launcher.exe (.NET)**
- It is a .NET 8.0.31 self-contained single-file WPF app. The bundle has 449 entries: 443 are signed "CN=.NET" (Microsoft), 2 "Microsoft Windows" (D3DCompiler_47_cor3, vcruntime140_cor3), and **2 are unsigned app assemblies**, `Fable2Launcher.dll` and `X360ExtractCore.dll`. Their source is public in `launcher/` and `tools/x360extract/`.
- **Fable2Launcher.dll AssemblyRefs:** PresentationCore, PresentationFramework, System.Collections, **System.Diagnostics.Process**, System.Linq, System.Runtime, System.Security.Cryptography, System.Text.Encoding.Extensions, System.Text.Json, System.Text.RegularExpressions, System.Threading, System.Xaml, WindowsBase, X360ExtractCore.
- **No System.Net\*, no HttpClient, no sockets, no P/Invoke** (ModuleRef/ImplMap are empty).
- `Process::Start` with `ProcessStartInfo` (FileName, WorkingDirectory, ArgumentList, UseShellExecute) launches `fable_2.exe --game_data_root=`.
- SHA256/IncrementalHash validates `default.xex` against hard-coded hashes (GOTY US/EU `88c4ef2e…`, German, French and others).
- **X360ExtractCore.dll AssemblyRefs:** System.Collections, System.Linq, System.Memory, System.Runtime. It does pure ISO/GDFX/STFS parsing.
- The scary keyword hits on the outer exe (`DownloadFile`, `WebClient`, `WriteProcessMemory`, `VirtualAllocEx`, `urlcache`) all come from the bundled Microsoft .NET/WPF runtime, not the app code.

**Native code**
- `rexruntime.dll` imports the full WS2_32 set by ordinal (accept/bind/connect/send/recv/socket…). It implements Xbox `NetDll_*` (system-link emulation) that `fable_2.exe`'s guest code calls.
- XLive is stubbed (strings like "CXLiveFriends::Enumerate … unimplemented").
- It also imports bcrypt (XeCrypt emulation), `CreateProcessW` and `ShellExecuteW`.
- No hard-coded hosts, only library and doc URLs: ocornut/imgui, dearimgui.com, devblogs.microsoft.com/pix, xenia.jp/faq, streams.videolan.org (an ffmpeg message) and github.com/microsoft/DirectXShaderCompiler.
- In `fable_2.exe`, `certutil -hashfile` / `Get-FileHash` appear only as help text. The exe imports no process-creation API.

**Lua (data\scripts\recomp\)**
- F5.lua, getPlayerPos.lua, modifyMoney.lua and modifyMoralityPurity.lua are **byte-identical to the repo at tag 1.5.0** (the git blob SHA-1s match).
- I read all four completely. They form an F5 cheat menu inside the game's own LuaPlus VM: register a per-frame script, `GUI.DisplayMenuBox`, `Money.Modify`, `Debug.SetHeroMorality/Purity`, and show the player position.
- They use no `os`, `io`, `require` or sockets. `loadfile` only reads from the game VFS, and the script comments say io is disabled.

**Config:** `fable2_config.toml` and `fable2_build.json` hold input, patch and perf toggles only.

**Updater:** none.

**Couldn't verify:** that `fable_2.exe` and the rexglue DLLs match any public source, since there is no CI and no reproducible build. Network behaviour of the system-link emulation can't be determined statically.

**Mitigations:**
- Firewall-block `fable_2.exe`, inbound and outbound; nothing in single-player needs it.
- If you want extra assurance, run it once in Windows Sandbox.

---

## 3. unicorn: hachi23/unicorn_overlord_pc v1.2.0

**Verdict: low–medium.** The code is clean. The risk is its on-by-default updater that runs downloaded code.

**Provenance**
- The repo was created 2026-10-13 (10 days old) under GPL-2.0. The owner `hachi23` is a 2021 account with 4 repos and 4 followers. Top contributors: deadinside28 (2025 account) 142, FelipePrado0 68, hachi23 68.
- **65 of the last 100 commits carry `Co-Authored-By: Claude`.**
- The Build run 39387081748 (push, tag v1.2.0, commit `88404b6e`) ran on hosted windows-latest and ubuntu-22.04 runners. All assets were uploaded by `github-actions[bot]`.
- **The CI Publish log prints `acdea09c…  Unicorn-Overlord-PC-windows.zip`.** That equals the SHA256SUMS asset, the GitHub digest and the archive.
- The source is fully public, including a source tarball attached to the release.

**Signatures**
- Unsigned: `Unicorn Overlord.exe` (the PyInstaller launcher), `_internal\runtime\bin\vwport.exe`, and in `_internal` tcl90/tcl9tk90/libtommath (MSVC builds from python.org 3.14), vulkan-1.dll ("Dev Build", MSYS2) and zlib1.
- Signed: python314.dll and 18 .pyd files by the Python Software Foundation, and the VC runtime by Microsoft.

**Frozen Python (Unicorn Overlord.exe)**
- PyInstaller 6.22.3 with Python 3.14.8 (`licenses\python\versions.json`).
- The bootloader `.text` SHA-256 is `67bdc7f5…`, **identical to both tlg launchers**, which points to the stock PyInstaller bootloader.
- CArchive: pyimod01–04, pyiboot01_bootstrap, pyi_rth_inspect/_tkinter/pkgutil, and the entry script `unicorn_launcher`.
- The PYZ holds 172 modules: stdlib plus PIL (3).
- **App modules:** `vw_launcher`, `updates`, `diagnostics`, `patches`, `prepare`.
- The URL strings in the frozen app modules match the repo source: only `api.github.com/repos/{REPOSITORY}/releases` and the TROUBLESHOOTING link.

**Shipped scripts (`_internal\runtime\run.py` + `scripts\*.py`)**
- All 13 are identical to the repo at v1.2.0.
- Read completely: run.py, updates.py, mods.py, diagnostics.py, game_profiles.py, prepare_cache.py, graphics_options.py, and the frozen vw_launcher.py.
- Checked by imports and every file/OS call: prepare.py, link_libc.py, link_modules.py, patches.py, content_profile.py, save_backup.py.
- What they do:
  - Parse the PS4 eboot and modules and write `boot*.bin`, `content.bin` and `patches.bin` into `data\out`.
  - Build a mod overlay of links (junctions and hard links, never writing through to the dump).
  - Back up saves.
  - Write local logs, plus a diagnostics zip that is redacted and previewed, and only saved when you click.
- None of them uses `exec`, `eval`, sockets, the registry or persistence.
- The shipped `__pycache__\patches.cpython-314.pyc` header matches patches.py (size 9768, CI build time).

**vwport.exe**
- WS2_32 imports are only `WSAStartup/Cleanup`, `hton*/ntoh*` and `inet_pton/ntop`. **There is no socket, connect, wininet or winhttp**, and no network DLL names appear in its strings.
- `sceNet*` and `sceHttp*` strings are PS4 HLE stub names. The PSN libraries are linked natively but, per game_profiles.py, "answer as signed out".
- Domains: imgui/dearimgui, dejavu.sourceforge.net, devblogs.microsoft.com, streams.videolan.org (all library text).

**Updater (scripts/updates.py + vw_launcher.check_for_update)**
- **On by default.** At every start, before the game, it does a GET of `https://api.github.com/repos/hachi23/unicorn_overlord_pc/releases?per_page=30`.
- It only considers clean `vX.Y.Z` tags newer than `VERSION`, so the rolling "latest" pre-release is ignored, but it does not exclude pre-releases with a version tag.
- It asks before doing anything (Update now / Later / Skip).
- It downloads the zip and `SHA256SUMS` from the **same release** and rejects a hash mismatch. That gives integrity only; there is no signature. Zip paths are checked against escaping the target folder.
- It then **launches the downloaded `Unicorn Overlord.exe --finish-update`**, which moves the old program files to `.update-old`, copies the new ones in (skipping `data\`) and restarts.
- **So yes, it runs downloaded code.** It is as trustworthy as the hachi23 GitHub account.
- It is disabled by `check_updates=0` in `data\vw.ini` or by the environment variable `VW_UPDATES=0`.

**Other notes**
- The exe also runs any script passed to `--script <file>` or `--run`, and a `vwport.exe` placed beside the program overrides the bundled one (`VW_PROBE`). These are local-tamper vectors, not remote ones.
- The first-run install of the dump into `data\game` uses **hard links** when it's on the same drive, so those are the same files as your dump.

**Couldn't verify:** runtime behaviour, and that vwport.exe exactly matches source (CI-built, but not reproduced).

**Mitigations:**
- Create `recomps\unicorn\data\vw.ini` containing `check_updates=0`, or launch it with `VW_UPDATES=0`, or turn the setting off in-game. Let the launcher's Sync handle updates.
- Firewall-block `Unicorn Overlord.exe`. Only the updater uses the network; the game (vwport.exe) has no socket code.

---

## 4. tlg: HayatoG/tlg_pc v2026.10.22-3232792

**Verdict: low risk.**

**Provenance**
- The owner `HayatoG` is a 2016 account with 66 repos and 169 followers. The repo was created 2026-10-13. There is no license file (`null`), though the files carry GPL-2.0 SPDX headers. Contributors: HayatoG 129, and three others with 1–2 each.
- 68 of the last 100 commits are co-authored by Claude.
- Build run 39710178901 (push to main, commit `3232792d`) ran on hosted ubuntu-24.04 and windows-latest runners. All assets were uploaded by `github-actions[bot]`.
- The `SHA256SUMS` asset says `08c92e94…  tlg-windows-x86_64.zip`, which equals the archive. The CI log lists the zip at 113657792 bytes, which also matches.
- The workflow's "Delete older builds" step deletes previous Actions runs, so older CI evidence is pruned. It also posts each release to a Discord webhook from CI; that is a CI secret and nothing client-side.
- The source is public. The game needs the user's PS4 dump plus an optional `libSceNgs2.sprx` in `system_lib\`.

**Signatures**
- Unsigned:
  - `The Last Guardian.exe` and `The Last Guardian (classic).exe` (PyInstaller).
  - `Play The Last Guardian.exe`, a 158 KB MinGW stub that only runs `"The Last Guardian.exe" --play`.
  - `out\tlg-probe.exe` and `out\tlg-gpu-capabilities.exe`.
  - The 100 MSYS2 CLANG64 DLLs in `out\` (ffmpeg, SDL3, glib, gnutls and so on, normal for MSYS2), `_iced_x86_py.pyd`, and the `libcrypto/libssl-3-x64` copies.
- Signed: python312.dll and the .pyd files (PSF), PySide6/Qt (The Qt Company Oy) and the VC runtime (Microsoft).

**Frozen Python (The Last Guardian.exe)**
- Python 3.12, with the same bootloader hash as unicorn.
- CArchive: pyimod01–04, pyiboot01, pyi_rth_inspect/pkgutil/pyside6/_tkinter/multiprocessing, and the entry script `tlg_launcher_qt`. The PYZ holds 254 modules.
- **App modules:** tlg_launcher_qt, tlg_launcher, tlg_run, tlg_patches, tlg_vulkan, update_install, userdata, savemanager, shader_cache, preset_share, padsettings, logtail, advanced_table, backports_table, prepare, mod_patches, save_backup, iced_x86 (40), and `qt.*` (app, backend, controls, gfxlogic, graphics, logic, releases, report, rowsmodel, saves, selftest, support, updater, updates).
- The "classic" exe (tkinter, 227 modules) has **no updater modules**.
- Every URL in the frozen app modules matches the repo source: api.github.com/repos/HayatoG/tlg_pc/releases/latest, github.com/HayatoG/tlg_pc (releases and issues/new), discord.gg/UMkdMYZh9g, buymeacoffee.com/hayatog, github.com/sponsors/HayatoG and youtube.com.

**Shipped scripts (scripts\*.py)**
- All 12 are identical to the repo at the tag.
- **They run on every launch.** `tlg_run.prepare` runs prepare.py, link_modules.py, content_profile.py and tlg_patches.py, then isa_rewrite.py, via the frozen interpreter's `--script`.
- They parse the eboot/ELF, link modules, apply frame-rate and cheat patches (shadPS4/GoldHEN XML), and rewrite instructions with iced-x86 (the red-zone and ISA tables). They write only into `out\`.
- mods.py builds a link overlay and refuses replacements of `eboot.bin`, `sce_module` and `sce_sys`.
- None of them imports anything network- or subprocess-related, and none uses exec, eval or base64 payloads. (base64 only formats a digest.)
- Read fully: mods.py, plus the launcher's updater, releases, updates and update_install (excerpts), report and tlg_run (sections). The binary patchers were checked by imports and every write call.

**tlg-probe.exe:** like vwport, its WS2_32 imports are byte-order and `inet_*` only, with no host sockets. `sceHttp*` and `sceNet*` are HLE stub names.

**Updater (qt/releases.py, qt/updater.py, update_install.py)**
- **Off by default** (`check_updates_on_open` is False). Otherwise it runs only on "Check for updates": one GET of `api.github.com/repos/HayatoG/tlg_pc/releases/latest`, sending only a User-Agent.
- Downloads happen only after confirmation. URLs must start with `https://github.com/HayatoG/tlg_pc/releases/download/`, and redirects are HTTPS-only.
- The size must equal the API's, and the SHA-256 must match SHA256SUMS or the API digest. With neither it **refuses** ('unverified'). That is integrity only, not a signature.
- Zip and tar members are path-checked.
- On Windows it extracts to a staging folder, writes a journal, backs up saves, and runs the **staged (downloaded) launcher** with `--apply-update`. That process swaps the files in place and keeps a rollback copy. So it runs downloaded code, but only after you click.

**report.py:** "Report a problem" is local. It collects hardware details (registry CPU name, vulkaninfo), redacts your username and hostname, and either copies the text, saves a zip, or opens a pre-filled GitHub issue URL in your browser when you click. It never sends anything itself.

**Couldn't verify:** runtime behaviour, and that the CI-built binaries match source byte-for-byte.

**Mitigations:**
- Leave the in-app update check off.
- Optionally firewall-block `The Last Guardian.exe`; tlg-probe.exe needs no network.
- The plain-text `scripts\*.py` run with full user rights on every launch. Treat the folder as code: don't let other tools or users write to it.

---

## 5. sotn: BlackLabelHQ/SymphonyRecomp v0.5.1b

**Verdict: medium.** The updater downloads and runs a new exe with no hash or signature check, and mods are compiled C# with full trust.

**Provenance**
- The org `BlackLabelHQ` was created 2026-07-03, the same day as the repo, which has no license. The main contributor `flafmg` (2022 account) has 87 commits; DerpPrincess has 37 and MottZilla 20.
- flafmg created the tag on commit `16859f39`. The Release run 32205062613 (push, tag) ran on hosted ubuntu-latest. Its upload log shows `SymphonyRecomp-v0.5.1b-windows-x64.zip` uploaded 01:33:46–49, matching the asset `created_at` and the uploader `github-actions[bot]`.
- The log prints no SHA-256 of the zip. The GitHub digest `8fed0ee8…` equals the archive.
- **Private input:** CI checks out `BlackLabelHQ/SymphonyDiscSource` (private, with the `DISC_SOURCE_PAT` secret, so I got a 404), and runs the recompiler over it to generate the game code in CI. That generated code isn't public.
- The submodules `BlackLabelHQ/RecompOne` and `SymphonyRecompMods` are public.

**Signatures:** all 41 .exe/.dll files are unsigned, including Microsoft.CodeAnalysis (Roslyn). That is expected, because `PublishReadyToRun=true` recompiles every assembly and drops the signatures. It also means no binary here can be checked by signature.

**.NET assemblies**
- **sotn.dll AssemblyRefs:** ImGui.NET, RecompOne.Runtime, SixLabors.ImageSharp, StbImageSharp, System.Collections, System.Console, **System.Diagnostics.Process**, **System.Formats.Tar**, **System.IO.Compression(.ZipFile)**, System.Linq, System.Memory, **System.Net.Http**, System.Numerics.Vectors, System.Runtime, System.Text.Json, System.Text.RegularExpressions, System.Threading(.Thread). There is **no System.Security.Cryptography** and no P/Invoke.
  - APIs used: `HttpClient` (GetStringAsync, GetAsync), `ZipFile.ExtractToDirectory`, `TarFile.ExtractToDirectory`, `File.Copy/Move/Delete`, `Directory.Delete`, `Process.Start`, `Process.GetProcessById/WaitForExit`.
  - URLs: `https://api.github.com/repos/BlackLabelHQ/SymphonyRecomp/releases/latest` and `https://github.com/BlackLabelHQ/SymphonyRecomp/releases/latest`.
- **RecompOne.Runtime.dll AssemblyRefs:** ImGui.NET, **Microsoft.CodeAnalysis + .CSharp 5.6**, **MonoMod.RuntimeDetour**, NVorbis, NativeFileDialogNET, Silk.NET (Core, GLFW, Input.Common, Maths, OpenAL, OpenGL, OpenGL.Extensions.ImGui, SDL, Windowing.Common), StbImageSharp, System.Collections(.Concurrent/.Immutable), System.Console, System.Diagnostics.Process, System.IO.Compression(.ZipFile), System.IO.FileSystem.Watcher, System.Linq, System.Memory, System.Numerics.Vectors, System.Runtime, System.Runtime.InteropServices, **System.Runtime.Loader**, System.Security.Cryptography (SHA256, used for the disc check), System.Text.Json, System.Threading(.Thread). P/Invoke goes only to `cimgui!igDockBuilder*`.
  - Mod loading uses `CSharpSyntaxTree.ParseText`, `CSharpCompilation.Create` with `WithAllowUnsafe`, `Compilation.Emit`, `AssemblyLoadContext.LoadFromStream` and `MonoMod Hook`. **Mods are C# source compiled and run with full trust.**
- The other dependencies (Silk.NET, MonoMod, Mono.Cecil, ImageSharp, NVorbis, Roslyn, SDL2 2.30.8, GLFW 3.4, OpenAL Soft 1.23.1) carry only their own project URLs (github.com/dotnet/Silk.NET, MonoMod, SixLabors, roslyn and so on).
- `sotn.exe` is the standard .NET apphost.

**Updater (misc/AutoUpdater.cs at the tag, consistent with the sotn.dll strings and API refs)**
- **Checks on startup by default** (`AutoUpdateEnabled` defaults to true) against `releases/latest`, which skips pre-releases.
- It offers **any tag different from the current one**, so it can also offer a downgrade.
- It picks the first asset whose name ends in `windows-x64.zip`.
- After you click Install, it downloads to `%TEMP%\SymphonyRecomp-update` over HTTPS. **It does no hash, size or signature verification.**
- It extracts the archive, **starts the downloaded `sotn.exe --apply-update`**, and that process copies everything over the install folder (skipping settings.json, interface.ini, *.sav, disc\ and mods\) before relaunching.

**Scripts and mods**
- There are no .ps1, .bat or .py files in the install.
- `mods\blackout\source\Blackout.cs` and `mods\shaders\source\ShaderMod.cs` (first-party, by DerpPrincess and flaffy) use only RecompOne game-memory and render APIs and read local shader files. They use no network or process APIs.
- The `mod.json` and `settings.json` files are metadata only.

**Couldn't verify:** the private disc-source input and the generated code. There's no hash in the CI log, and every assembly is unsigned.

**Mitigations:**
- Turn off Updates > "Check on startup" before first use and let the launcher's Sync update it.
- Firewall-block `sotn.exe`. The .NET runtime runs inside the apphost process, so blocking `sotn.exe` blocks the updater.
- Only install third-party mods whose `.cs` you've read: a mod is native-equivalent code.

---

## Antivirus context
None of the group-4 games has ever been flagged by this machine's Defender. The only historical detections are Skate 3 (`Trojan:Win32/Suschil!rfn`, `_archive\skate3\…` and `_downloads`) and BlueWake (`Tecabans.STV!cl`), which belong to other groups. All five group-4 folders scan clean with signatures current today.

## Overall
- Safe to run with the mitigations above: ob64, tlg and unicorn (with its updater turned off).
- Run, but disable the updater first and firewall it: sotn.
- fable2 carries the most "trust the uploader" risk. It is a hand-built, unsigned 110 MB exe with no CI and no reproducible build, though nothing in it looks hostile. Firewall-block `fable_2.exe`, and use Windows Sandbox for the first run if you want certainty.
