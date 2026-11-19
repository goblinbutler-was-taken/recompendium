# Group 3 audit: hand-built Switch recomps (las, botw, letsgo, ssbhd)

The analysis was static only. Nothing under `recomps\` was run, loaded or modified. Scratch work is in `scratchpad\g3\`, and the reference downloads are in `scratchpad\audit-dl\` (the official zig 0.17.0 zip and the official ReShade 6.8.0 installer).

## Bottom line

| Game | Verdict | One-line reason |
|---|---|---|
| las (LASRecomp beta_4) | **Low risk** | Hand-built and unsigned, from a brand-new account. Everything I could check matches the public source and official upstream builds. |
| botw (SavageWindRecomp v0.2.0-alpha.2) | **Low risk** | Same codebase family. It has no network code at all. |
| letsgo (letsgo-recomp v0.6.0) | **Low risk** | Same, plus an optional, button-triggered waifu2x download. That download is SHA-256 pinned to the official asset, and the pin is correct. |
| ssbhd (SkyRecomp v1.0.6) | **Low-medium** | No malicious indicators. ReShade is the genuine official build. The 776 MB precompiled `skygame.dll` can't be reproduced, but its load-time code is stock CRT and it can reach the OS only through 9 CRT kernel32 calls and 8 host-exe functions. The zip was built from a commit one past the tag. |

Facts that apply to all four:
- **Defender:** an on-demand scan (`-DisableRemediation`) of each folder found no threats. `Get-MpThreatDetection` has no past detections touching these folders.
- **Install integrity:** each install is byte-identical to its release zip (every entry CRC-checked, nothing extra or missing). Each zip's SHA-256 equals both `release.json` and GitHub's current asset digest.
- **No hidden payloads:** no install contains a .ps1, .bat, .cmd, .py, .lua, .sh, .vbs or .js file. No non-PE file has an `MZ` header, and all 645 PNGs are valid with no data after IEND.
- **Signatures:** every project exe/dll and every bundled MSYS2/FFmpeg/SDL DLL is unsigned. These are signed and valid:
  - Python runtime files: Python Software Foundation.
  - VC runtime: Microsoft.
  - `amd_fidelityfx_vk.dll`: Advanced Micro Devices.
  - `ReShade64.dll`: self-signed "CN=ReShade, E=info@reshade.me", which is crosire's normal signing; see ssbhd.
- **No direct network APIs:** none of the four main exes imports WinHttp, WinINet or WS2_32. All network access goes through `C:\Windows\System32\curl.exe` started with CreateProcessW. The bundled FFmpeg is built with `--disable-network` and imports no Winsock.

## Shared components

### zig (identical in all four installs)
- I checked ziglang.org `download/index.json` for 0.17.0 `x86_64-windows`:
  - tarball: `zig-x86_64-windows-0.17.0.zip`
  - sha256: `b5663f69581dcf391293fbf16c06cb80d81d806545ce618b4d0bab7f0eb8c428`
  - This is the same SHA pinned in every repo's `tools/fetch_zig.sh`.
- I downloaded that zip, and its SHA-256 matched the index.
- **`zig\zig.exe`** (`f54b14f02a4d7d8ac62a94a0663486eb166bba3745d85b466238c1b93e723d46`) is byte-identical to the official one. So are `LICENSE`, `lib\std\std.zig` and all the shipped libc headers: 143 of 143 files match across the four folders.
- **The only non-official files are `zig\rt\*`:**
  - What they are: `dllcrt2.obj`, `libmingw32.lib`, `zigc.lib`, `compiler_rt.lib`, Windows import libs and `link.rsp`. They are prebuilt by the dev's `tools/zig_slim.sh` and linked into the game DLL that your PC builds.
  - Why I can't verify them: they are CPU-flag-specific build outputs, so they can't be compared byte-for-byte.
  - What I checked: there are no URLs or suspicious strings in them. `dllcrt2.obj` references only `Sleep`. The API names in `libmingw32.lib` are the normal mingw-w64 CRT and libsrc set (plus libuuid GUID names such as IID_IWinHttpRequest). Archive members are linked only when referenced; ssbhd's finished game DLL shows only CRT imports.
  - `link.rsp` is plain lld-link flags.

### Generator exes (PyInstaller, CArchive and PYZ table of contents parsed statically)

| Exe | Python | PYZ modules | Third-party modules | Project modules |
|---|---|---|---|---|
| las `lasgen\lasgen.exe` | 3.12 | 184 | capstone, unicorn, lz4 | gen (entry), lifter, nso, patches, simd_c, analyze |
| las `rando-gen\rando-gen.exe` | 3.12 | 324 | PIL, yaml, keystone, oead, quicktex, evfl, appdirs, packaging, RandomizerCore | las_headless (entry), about 35 `tools/rando/*` modules |
| botw `swgen\swgen.exe` | 3.14 | 209 | capstone, unicorn, lz4 | gen, lifter, nso, patches, simd_c, analyze, layout |
| letsgo `lasgen\lasgen.exe` | 3.12 | 184 | same as las lasgen | same as las lasgen |
| ssbhd `lasgen\lasgen.exe` | 3.13 | 207 (`PYZ-00.pyz`) | same, plus importlib_resources and zipp | same as las lasgen |

- **Network modules:**
  - None of the generators bundles `requests`, `urllib3`, `smtplib`, `ssl`, websocket, discord or telegram modules, and no browser/cookie/wallet paths appear.
  - The stdlib `socket`, `urllib.parse` and `email.*` are pulled in transitively by the stdlib.
  - Only swgen (Python 3.14) also carries `urllib.request`, `http.client`, `ftplib` and `http.cookiejar`. The importers are stdlib `pathlib` (3.14 imports `urllib.request`) and `http.cookiejar`; no project module references them.
- **Source match:** strings recovered from the frozen bytecode of every project module match the public source at the tag. The only unmatched strings are Python qualnames and the C fragments of f-strings, and every `rt_*` hook name in them exists in the source.
- **Subprocess use:** only las `spoiler_view.py`, in a developer test path that runs `las_headless.py`.
- **CFG flag:** in lasgen and swgen, Control Flow Guard is switched off in the bootloader header (DllCharacteristics 0x8160). This is done on purpose by `tools/pe_no_cfg.py` (unicorn's longjmp trips CFG). It is not malicious, but unsigned PyInstaller plus a modified header is the typical antivirus heuristic trigger.

## las: peiikai/LASRecomp beta_4 — LOW RISK
- **Provenance:**
  - The Windows zip was uploaded by hand by `peiikai` (2026-10-15 03:08Z, digest `aa3ef589…`). The repo's Release workflow was created on 2026-10-16, after this release, and no CI run exists on tag commit `fe66f31a`.
  - The owner account was created 2026-10-08 15:46Z and the repo the same day at 22:42Z. The account has one public repo.
  - The repo has 89 commits from 3 contributors (peiikai 86, dvilelaf 2, Tensorlong 1) and 1.7k stars.
  - The source is fully public (runtime/, tools/, third_party/).
- **Source match:**
  - The shipped layout matches the Makefile `dist` target exactly: exe, `.dll.a`, lasgen, rando-gen, the slimmed zig, gamelib-src, icon, font, README, LICENSE and the ldd-copied DLLs.
  - README, LICENSE, gamelib-src files, the font, the icon and the rando JSON data are all byte-identical to the tag.
  - Nothing extra ships.
- **Domains in `lasrecomp.exe`:**
  - `api.github.com/repos/peiikai/LASRecomp/releases?per_page=100`: the update check. It runs System32 curl once per launch. Source `runtime/ui/launcher.mm` only parses `tag_name` values and shows a "newer version" notice; nothing is downloaded or run.
  - `github.com/peiikai/LASRecomp/releases/tag/`: the link that notice opens.
  - Comment/licence strings: iryoku.com (SMAA), github.com/ocornut/imgui and github.com/msys2. `coord.xyz`, `wolframalpha.com` and `gmail.com` are comment noise.
  - Dependency DLLs: ffmpeg.org, streams.videolan.org (FFmpeg), gcc.gnu.org, mingw-w64.org, gnu.org, and sdl.app / retrousb.com (SDL).
- **Notable imports:** CreateProcessW (curl, self-relaunch, lasgen, zig), ShellExecuteW (opening links and folders), and LoadLibraryA (`gamelib.c` loads the locally built game DLL). These match the source.
- **Couldn't verify:** the exe is not reproducible (hand-built, no CI). The `zig\rt` libs (see above).
- **Mitigations:** none needed beyond normal caution. If you want no network at all, block `C:\Windows\System32\curl.exe` outbound while playing; the update check fails silently. A firewall rule on `lasrecomp.exe` does nothing, because curl does the request. Later betas (beta_5 and up) appear to be built by the new Release workflow, so prefer one of those once it ships.

## botw: Revivedx/SavageWindRecomp v0.2.0-alpha.2 — LOW RISK
- **Provenance:**
  - Hand upload by `Revivedx` (2026-10-22 04:55Z, digest `63297bab…`), with no workflows at all. The tag points at `ad95614c`.
  - The repo has 8 commits from 1 contributor and was created 2026-10-16. The owner account dates from 2021.
  - The source is public.
- **Source match:**
  - The layout matches `dist`, including `Savage Wind Configuration.exe`, which is `runtime/platform/windows_config.c`: an 81 KB launcher whose only imports are CreateProcessW, MessageBoxW and the CRT. It starts `savagewind.exe --config`.
  - README, LICENSE, gamelib-src and the icon are identical to the tag.
- **Domains:** there is no update check and no GitHub API URL. The only URLs are iryoku.com (SMAA licence), imgui and msys2, plus the same dependency strings as las.
- **Extra behaviour:**
  - `perfmon.c` loads `pdh.dll` (thermal counters) and NVML for its GPU stats overlay.
  - `swgen.exe` bundles stdlib `urllib.request` and `http.client` only because Python 3.14's pathlib imports them; no project code uses them.
- **Couldn't verify:** the exe is not reproducible. Single-author alpha.
- **Mitigations:** none needed for safety.

## letsgo: raulzrrs/letsgo-recomp v0.6.0 — LOW RISK
- **Provenance:**
  - Hand upload by `raulzrrs` (2026-10-22 15:19Z, digest `7e1aedfc…`), with no workflows. The tag points at `96894fd8`.
  - The owner account dates from 2019 (6 repos). The repo has 2 contributors (raulzrrs 167, Vancete 28) and is public.
- **Source match:**
  - The layout matches `dist`.
  - `amd_fidelityfx_vk.dll` is AMD-signed (valid) and byte-identical to the repo's committed `third_party/fidelityfx/bin` copy.
  - README, LICENSE, gamelib-src and the icon are identical to the tag. `LICENSE-LASRecomp.txt` differs only in CRLF line endings.
  - `swresample-7.dll` comes from the ldd copy step.
- **Domains:**
  - `github.com/nihui/waifu2x-ncnn-vulkan/releases/download/20250915/waifu2x-ncnn-vulkan-20250915-windows.zip`. That is the only network URL.
  - Doc/comment strings: iryoku, imgui, msys2 and schemas.microsoft.com. `ov.xyz` and `pc.c.xyz` are regex noise.
  - There is no update check.
- **The waifu2x download** (`runtime/ui2x.c`) is checked:
  - When it runs: only after you press "Make the 2x images".
  - How it fetches: System32 `curl -fsSL`, then a SHA-256 check against `7425be94b94e4c8f37a1e433ac0e0100c43790e2c37418f4b65d8235adfbdc87`. The same constant is in the shipped exe, and it matches GitHub's digest for that asset. The asset was uploaded by `github-actions[bot]` in nihui's own repo.
  - What it runs: on success it unpacks with System32 `tar` into `cache\waifu2x\` and runs `waifu2x-ncnn-vulkan.exe` on texture PNGs extracted from your game.
  - Weakness: later runs only check that the exe exists and don't hash it again, so anything that replaced `cache\waifu2x\...\waifu2x-ncnn-vulkan.exe` would be run.
- **Antivirus note:** if `lasgen\lasgen.exe` is flagged, the evidence points to a false positive. It is an unsigned PyInstaller bootloader with CFG stripped, and its contents are clean, source-matching modules. Defender itself found nothing.
- **Mitigations:** if you don't need 2x UI images, don't press that button and no network is used at all. If you do, the pin is correct.

## ssbhd: Apolinario-coder/SkyRecomp v1.0.6 — LOW-MEDIUM

### Provenance
- The Linux and macOS assets were built by `github-actions[bot]` (`build-releases.yml`). That workflow has **no Windows job**. The about-2 GB Windows zip was uploaded by hand by `Apolinario-coder`: created 05:55Z, current version 06:02Z on 2026-10-22, current digest `64b4a1d9…`, which equals `release.json` and the local file. Earlier replaced versions can't be inspected through the API.
- The owner account dates from 2025-02 (12 repos). The repo has 35 commits from 1 contributor and was created 2026-10-17.
- **The zip was built from `main` commit `b3e22edb`, one commit after tag `ca2c5d29`.** The shipped CHANGELOG has a "Windows v1.0.6 setup hotfix" entry that exists only on main. That commit is public and benign: a more detailed generator-failure log line in `gamebuild.c`, and the `lasgen.spec` step that clears the CFG bit. All other shipped text files equal the tag after CRLF normalization.

### Extras that `make dist` doesn't produce
- `extracted\skygame.dll` (776,063,488 bytes, sha256 `13d9667ad3e72aac90fd88578de1b4862f181dd4f19c6647bcd553c1927deb16`) and its `.id` file (`5e5bafbb450f894b`).
- `PRECOMPILED-GAME-CODE.txt`, `CHANGELOG.md`, `docs\icon\*`.
- `rando-gen\` is absent, although `dist` expects it; that is harmless.
- `reshade\`, `reshade-shaders\`, `mods\textures\` (568 textures) and the Henriko presets come from `tools/fetch_reshade.py` and `tools/package_visuals.py`, which are public.

### ReShade: genuine
- I downloaded the official `reshade.me/downloads/ReShade_Setup_6.8.0.exe`. Its SHA-256 is `207aea16…`, the same value pinned in `fetch_reshade.py`. Its signer is self-signed "CN=ReShade, E=info@reshade.me", thumbprint `589690208A5E52FB96980C4A6698F50ACD47C49F`, the same signer as the bundled DLL.
- The bundled `ReShade64.dll` (`b2945c29…`, FileVersion 6.8.0.2158) and `ReShade64.json` are **byte-identical** to the copies inside that official installer.
- Windows shows the signature as "UnknownError / untrusted root" only because crosire signs with his own self-signed certificate; the official build looks the same.
- It is enabled only for this process, through `VK_ADD_LAYER_PATH` and `VK_INSTANCE_LAYERS` environment variables (`runtime/nvn/vulkan/device.c`). There is **no registry or implicit-layer install**, so nothing system-wide changes.
- ReShade's own network use is its update check against `api.github.com/repos/crosire/reshade/tags` (WinINet). The odd `tthhl5bi8.cc` string is noise inside the official binary.

### What `skygame.dll` imports and contacts
- Its imports are only: KERNEL32 (critical sections, Sleep, TlsGetValue, GetLastError, VirtualProtect, VirtualQuery), CRT (calloc, free, memcpy, memset, strlen, strncmp, printf internals, onexit/initterm) and 8 host exports from `skyrecomp.exe` (`rt_dispatch`, `rt_svc`, `rt_udf`, `rt_ticks`, `fnprof_hit`, `g_fnprof`, `rt_sky_frame_ms`, `rt_sky_frame_step`). There is no LoadLibrary, GetProcAddress or network import, and no URLs or domains.
- **The game code itself makes no OS calls.**
  - I counted the code references to each import. The kernel32 functions are referenced 1 to 3 times each, all from mingw CRT code (VirtualProtect is the pseudo-relocator).
  - The bulk of the code calls only `rt_dispatch` (139k), `fnprof_hit` (112k), `rt_udf`, `rt_svc` (61), `rt_ticks` and memset/memcpy.
- **No hidden-API tricks:** there is no `gs:[0x60]` PEB access. Disassembly with capstone found all 2,308 `0f 05`, 146 `cd 2e` and 553 `0f 34` byte pairs fall inside other instructions, so there are 0 real syscall, int 2e or sysenter instructions. The two `gs:[0x30]` reads are the stock mingw `_CRT_INIT` startup lock (TEB->StackBase).
- **Nothing unusual runs at load time:** DllMain is the stock `mov eax,1; ret`. The constructor list holds only `__gcc_register_frame`, and the TLS callbacks are the stock `__dyn_tls_init` and `__dyn_tls_dtor`.
- **The symbol table looks like plain generator output:** it has 121,738 symbols: 112,089 `f_<guest-address>` functions, the static cpu.h/simd.h helpers, the mingw CRT and `lasgame_tables`. No unexpected named functions.
- This is consistent with genuine generator output linked with a stock CRT. A determined attacker could still hide logic inside an `f_` function that calls the host API, so this is strong evidence but not proof.

### What `skyrecomp.exe` imports and contacts
- Imports are SDL3, vulkan-1, FFmpeg, shaderc, libstdc++, kernel32/user32/shell32/winmm and the CRT. There are no network imports.
- Domains:
  - `api.github.com/repos/Apolinario-coder/SkyRecomp/releases?per_page=100`: a notify-only update check through System32 curl. It accepts only tags of the form `beta_N` or `vX.Y.Z`.
  - `github.com/Apolinario-coder/SkyRecomp/releases/tag/`: the release page link.
  - iryoku, imgui and msys2 doc strings.
- Other behaviour seen in the source:
  - ShellExecuteA opens the `mods` folder.
  - CreateProcessW opens a **visible PowerShell window** running only `Get-Content -LiteralPath '<skyrecomp.log>' -Wait`, a log viewer (`runtime/platform/windows.c` `open_log_console`). Setting `SKYRECOMP_CONSOLE=0` turns it off. It is harmless, but an EXE spawning PowerShell is a classic antivirus heuristic.
  - CreateProcessW also starts curl, lasgen and zig, and relaunches itself.
  - LoadLibraryA loads `skygame.dll`.
  - The `.id` match is a version check only, not an integrity check.

### Third-party content
- Henriko Magnifico's 4K texture pack: 645 valid PNGs with no trailing data.
- ReShade shaders: `.fx` / `.fxh` text and two JPGs.
- Separately from security, the zip ships recompiled Nintendo code (`skygame.dll`). That is a legal/redistribution issue.

### Couldn't verify
- That `skygame.dll` is exactly what the public generator produces from SSHD v1.0.0. I have no game files, and nothing was built.
- The hand-built exe.
- The two replaced earlier zip versions.

### Mitigations
1. **Best:** before first launch, delete `extracted\skygame.dll` and `skygame.dll.id`. The launcher then reports "Game code not built yet" and builds the DLL locally with the bundled, source-matching lasgen and the official zig. Optionally keep a copy of the shipped DLL and compare SHA-256 afterwards; a match proves it was clean.
   - Note: per games.json, launcher updates put `extracted\skygame.dll` back, so this would need repeating after each update.
2. Otherwise, run it the first time in Windows Sandbox, or with outbound access blocked for `curl.exe` and `skyrecomp.exe`. That second exe is for ReShade's WinINet update check, which runs inside `skyrecomp.exe`. You can also turn ReShade's update check off in `ReShade.ini` (`[GENERAL] CheckForUpdates=0`; this key name is from memory of how ReShade works, not something I checked here).
3. Set `SKYRECOMP_CONSOLE=0` if the PowerShell log window bothers you or your AV flags it.

## Domain inventory (all four)
- **Contacted at runtime:**
  - `api.github.com`: update checks in las and ssbhd, run through System32 curl, notify only.
  - `github.com`: the release-page link in las and ssbhd. In letsgo, the waifu2x download from `nihui/waifu2x-ncnn-vulkan`, SHA-256 pinned and only when you press the button.
  - `api.github.com/repos/crosire/reshade/tags`: ssbhd only, from ReShade's own update check.
- **Strings only, never contacted:**
  - Docs and licences: iryoku.com, github.com/ocornut/imgui, github.com/msys2, ffmpeg.org, streams.videolan.org, gcc.gnu.org, gnu.org, mingw-w64.org, sdl.app, retrousb.com, schemas.microsoft.com, devblogs.microsoft.com, reshade.me, khronos.org, apache.org, scripts.sil.org, forkawesome.github.io.
  - Certificate infrastructure: digicert, sectigo and comodoca hosts in the AMD and ReShade signatures.
  - Regex noise: coord.xyz, wolframalpha.com, gmail.com, acelp.net, tthhl5bi8.cc, ov.xyz, pc.c.xyz.
- **Not found anywhere:** no Discord or Telegram webhooks, no pastebin or raw hosts, no IP literals, no persistence (Run keys, schtasks, Startup folder), no EncodedCommand or base64 loaders, no browser, cookie or wallet paths.
