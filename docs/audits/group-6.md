# Group 6 audit: smas, mmx4, mmx5, sotn-xbla

Static analysis only. Nothing was run, loaded or installed. Downloads and extracted copies are in `<scratchpad>\audit-<slug>\`.

## What applies to all four

- **Release integrity.** Every downloaded asset's SHA-256 equals the GitHub API `digest`. mmx4's also equals its `SHA256SUMS.txt`, and mmx5 v0.1.0-alpha's equals the hash printed in its release notes.
- **Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on each `audit-<slug>` folder (the zips plus every extracted file) reported "found no threats" for all four.
- **Stars.** GitHub's stargazer endpoints returned 404 (REST) or 0 (GraphQL) for every repo this session, even for large public repos, so I couldn't sample stargazers. I used forks, watchers and issue authors instead.
- **Tooling.** I used the existing `pe-imports.mjs` and `dino-strings.mjs`, plus a new read-only `g6scripts\dump-strings.mjs` that writes every ASCII/UTF-16 string to a file. Source was compared using shallow clones at the exact pinned commits.
- **Game code.** All four executables contain statically recompiled game code (mmx5 also ships it as cache DLLs). Every entry is therefore `"archive": false`.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater |
|---|---|---|---|---|---|
| smas | **Low–medium** (provenance) | TanookiStudios by hand (Mac cross-build), no CI | no | none: `socket`/`bind` only (UDP port probe) | none |
| mmx4 | **Low–medium** (provenance) | mstan by hand, no CI | exe no; bundled Python PSF-signed | opt-in netplay only (lobby, STUN, UPnP, ipify) | none |
| mmx5 | **Low–medium** (provenance) | mstan by hand, no CI | exe and 100 cache DLLs no; Python PSF-signed | none outbound (loopback debug listener) | none |
| sotn-xbla | **Low–medium** (updater / mod catalog) | github-actions[bot] (hosted), artifacts byte-identical | no | WinHTTP to api.github.com (updater) and Firestore (mod catalog), on demand | **on by default**; asks first, checks SHA-256 digest, runs downloaded build |

None of the four shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks, pastebin/telegram strings or unknown hosts. None is packed (normal MinGW/MSVC section layouts).

---

## 1. smas: TanookiStudios/SuperMarioAllStarsRecomp v0.2.0

**Verdict: low–medium (provenance).** The code is clean. The risk is a brand-new account that builds by hand.

**Provenance**
- The owner `TanookiStudios` (display name "Maddie Thomas") was created 2026-10-04, 23 days ago. It has 11 repos, all from October: ports (Super Punch-Out, Top Gun, VPW64 and others), a "Decomp Buddy" set-up tool with 47 stars, and small utilities.
- This repo was created 2026-10-20 under PolyForm Noncommercial. It has 18 commits, all by the owner and **all 18 co-authored by Claude**.
- It has 56 stars, 0 forks and 2 watchers. Three issues come from three different users and look organic (a widescreen request and two bug reports). I couldn't sample stargazers (see above).
- **No CI.** The repo has no workflows. `tools/make_windows_zip.sh` cross-compiles the Windows build on the author's Mac with Homebrew mingw-w64; the exe carries `GCC: (GNU) 16.2.0`. The README says so too ("cross-built on a Mac").
- The tag v0.2.0 is commit `5a98f15b` (12:35:41Z), and the assets were uploaded at 12:36:29Z. The Windows exe changed between v0.1.0 and v0.2.0; every other file in the zip is identical.
- The engine is pinned in `setup.sh`/`framework_pins.txt`: mstan/snesrecomp `a6be9756` and mstan/recomp-ui `af7a6d95`, plus local patches in `patches/`. These are the same frameworks as the installed mmx and smrpg ports.

**What's in the exe**
- It is unsigned. 797 of the 799 function names in `recomp/symbols.toml` appear in the exe, which also carries DWARF sections (not stripped). So the exe holds the native translation of the ROM's code, generated locally by `tools/regen.sh` and not in the repo. It can't be rebuilt without the ROM.
- `tools/release_scan.py` (read in full) refuses to package any .sfc/.srm or generated .c file, a byte copy of the ROM, or any of seven 32-byte ROM samples. So the zip ships no raw ROM data, but it does ship translated game code. Hence `"archive": false`.
- Imports are the same set smrpg.md documents for this framework:
  - SDL3 (static), OpenGL, d2d1/DWrite, comdlg32/SHELL32 pickers and `ShellExecuteW` (the "Leave a Tip" link);
  - ADVAPI32 registry *read* only, and dbghelp (crash reports);
  - `CreateProcess*`, `_popen` and `system`;
  - **WS2_32 `WSAStartup`, `socket`, `bind`, `closesocket`, `htonl`, `htons` only**: recomp-ui's UDP free-port probe. There is no `connect/send/recv`, wininet or winhttp.
- **Strings.** The only real URLs are tanookistudios.com/SupportMe, plus library and docs links (imgui FAQ, redumper, gcc, Microsoft PIX) and two framework URLs explained below. The Discord/lobby/netplay strings are recomp-ui UI text; the CMakeLists says "Netplay is not built into this target", and there are no socket imports to back it.
- **Dormant codegen wizard.** The framework's "Generate & rebuild" host (`snesrecomp/host/snesrecomp_codegen_host.c`, read) is linked in. It contains:
  - `curl.exe … api.github.com/repos/TechnicallyComputers/retcomm-toolchains/releases/latest`;
  - an unpinned, unhashed download of a cmake/clang toolchain;
  - `cmd.exe /C rmdir /S /Q`;
  - PowerShell `Tee-Object` build logging.
  
  It only wires itself up when `discover_project_root` finds `snesrecomp/snesrecomp_cli.py` plus `recomp/bank00.cfg` within 8 folders above the cwd or the exe, or `SNESRECOMP_PROJECT_ROOT` is set. The release zip has neither, so in a normal install the wizard stays dark and this code can't run. `CreateProcess`/`_popen`/`system` are otherwise used by tinyfiledialogs (the `where powershell.exe` fallback dialogs).

**Dump and hand-over**
- The ROM must be **Super Mario All-Stars (USA) (Super Mario All-Stars - 25th Anniversary)**, the 2010 Wii re-release cart image, with no header:
  - CRC32 `1cb2fe8e`;
  - SHA-1 `79c1e471d54a9ae0a291f982774e04970a998b85`;
  - SHA-256 `411c7036…3c61`;
  - 2 MiB, LoROM.
  
  These values are from `rom_identity.txt`. **The plain 1993 cart and the "+ Super Mario World" cart are refused.** It is a US release, but a different file from the classic cart; the user's ROM folder has no SMAS dump yet.
- The host looks for the ROM in this order: its launcher, the command line, `smas.sfc` beside the exe, `rom.cfg`, then a picker. It checks SHA-256/CRC32. The entry uses `copyTo: smas.sfc`.
- Settings are `config.ini`, `keybinds.ini` and `smas.ini` (cheats and voice mutes, written to the cwd), all next to the exe. The battery save is `saves\save.srm`.

**Scripts:** none ship (only LICENSE, notices, fonts, images, `gamecontrollerdb.txt` and an empty `mods\preloaded\packages`).

**Updater:** none.

**Couldn't verify:** that the exe matches the public source plus a clean regen. That would need the ROM and the author's toolchain, and there is no CI.

**Mitigations:** none needed for the network. If you want extra assurance, firewall-block `SuperMarioAllStars.exe`.

---

## 2. mmx4: mstan/MegaManX4Recomp v1.0.15

**Verdict: low–medium (provenance).** This is the same hand-built, no-CI model as the installed mmx/smrpg. The netplay surface is opt-in.

**Provenance**
- The owner `mstan` (Matt Stanley) is a 2013 account with 150 repos and 185 followers. This is the author of the installed `mmx`.
- The repo was created 2026-07-06 under MIT. It has 111 stars, 4 forks, and 84 issues/PRs from 19 distinct authors. Contributors: mstan 377, TechnicallyComputers 1, claude 1.
- Releases are frequent (v1.0.10 to v1.0.15 in two days), all **uploaded by mstan by hand**. The repo has no Actions runs. The Four-Player "spike" builds are separate prereleases.
- **Traceability is better than usual.** `BUILD_INFO.json` records `source_commit fee60472`, framework `9868d30c` (RetroPortingToolKit/psxrecomp), recomp-ui `b964eabe`, recomp-net `e5305930` and `executable_sha256 d0a845b6…`.
  - That SHA-256 equals the shipped exe.
  - The tag v1.0.15 (`c404f1de`) is a merge commit one ahead of `fee60472` with **no file changes**.
  - The tag's submodule pointers equal the recorded framework and recomp-ui commits.
  - The generated C is not public, so the exe can't be reproduced.

**Binaries**
- `MegaManX4Recomp.exe` (64 MB) is unsigned, with 8,193 `func_800xxxxx` symbol strings (the recompiled SLUS_005.61).
- Its imports include the full WS2_32 set (connect/send/recv/sendto/getaddrinfo…), IPHLPAPI (`GetAdaptersAddresses`, `GetIpForwardTable`), bcrypt (hashing and random), ADVAPI32 registry reads, `CreateProcess*`, `ShellExecuteA/W` and dbghelp.
- **The network endpoints are all netplay:**
  - `ws://netplay.retcomm.net:8765`, the lobby. It is **plain WebSocket, not TLS**, with Discord sign-in at `/auth/discord/start|poll`.
  - `api.ipify.org:80`, a public-IP lookup.
  - `stun.l.google.com:19302`.
  - UPnP SSDP `239.255.255.250` plus SOAP `AddPortMapping`/`DeletePortMapping`, or NAT-PMP, which **opens a port on your router while you host**.
  
  In recomp-ui at `b964eabe`, `np_connect_and_list`, the ipify lookup and lobby refresh run only from `draw_netplay`, which is reached only by switching to the Netplay view (`LNG_VIEW_NETPLAY`). Nothing connects at startup.
- **Mod transfer from a host is stubbed out**: `psx_lobby_need_mods_can_transfer` returns 0 and `psx_lobby_mod_xfer_start` returns -1. A lobby can't push code to you.
- The strings also hold the retcomm-toolchains URLs of the psxrecomp codegen wizard. As with smas, it needs `game.toml` **and** `psxrecomp/psxrecomp_cli.py` beside the exe; the release has only the former, so the wizard and its unpinned toolchain download stay dark.
- `BUILD_INFO` says `debug_tools: false`. The localhost debug server is behind `PSX_NO_DEBUG_TOOLS`, and it binds `INADDR_LOOPBACK` in any case.

**Bundled toolchain (overlay_toolchain\)**
- At runtime the game compiles code it streams from your disc into native DLLs under `cache\`.
  - `python\` is **byte-identical** to the official `python-3.13.1-embed-amd64.zip` from python.org: 34/34 files, PSF-signed. The `._pth` keeps `import site` off.
  - `tcc\` is **byte-identical** to the official `tcc-0.9.27-win64-bin.zip` from savannah (99/99 files, plus its COPYING).
  - `libgcc_s_seh-1`, `libstdc++-6` and `libwinpthread-1` identify as "GCC 15.2.0 Rev8, Built by MSYS2". They are unsigned, import only KERNEL32/msvcrt/winpthread, and don't byte-match MSYS2's current ucrt64/mingw64 `gcc-libs-15.2.0-8` packages (different build).
  - `psxrecomp-game.exe` and `psxrecomp-bios.exe` are the recompiler. They import only KERNEL32 and the CRT: no network, registry or process APIs.
- **Shipped scripts:**
  - `overlay_toolchain\compile_overlays.py` (8,243 lines) and `bios_module_build.py` are identical, after normalising line endings, to `psxrecomp/tools/` at `9868d30c`. `tools\import_fmv_subtitles.py` is identical to the game repo at `fee60472`.
  - 203 of 204 headers in `overlay_toolchain\include` match psxrecomp. The other one, `overlay_codegen_hash.h`, is generated at build time.
  - Imports and every risky call were checked; I didn't read the 8k-line compiler line by line. They use `subprocess` only to run tcc/the recompiler, 7-Zip/xdelta for the user's own FMV patch, and `ctypes.CDLL` to load and ABI-check the shards they just built.
  - There is no socket, urllib or http use. `base64` only decodes capture blobs.
- `mods\bundled\*` holds only TOML/JSON/TXT manifests and translation catalogs (es, pt-br), with no native code. The Japanese-media mod needs the user's own Rockman X4 (JP) disc.

**Dump and hand-over**
- The disc must be **Mega Man X4 (USA), SLUS-00561**, a single-track MODE2/2352 image:
  - .bin of 592,217,136 bytes;
  - MD5 `1C425B49…`, SHA-1 `26FFE24A79384B24AF7571674251EE575E889B38`, SHA-256 `3ceab06a…613b`.
  
  `game.toml` has `required_disc_sha256`, so modified images are refused. Use .cue/.bin or .chd, not a cooked .iso.
- The game takes `--disc <path>` (`main.cpp`), which seeds the launcher's Disc row. Otherwise it uses `disc.cfg` or a picker. The entry passes `--disc %ROM%`.
- No BIOS is needed: the MIT OpenBIOS is bundled.
- Memory cards, diagnostics and startup logs are in `saves\`. `input.ini`, `config.ini`, `keybinds.ini` and the others sit next to the exe; `cache\` is created locally.

**Updater:** none (no release-check code for the game).

**Couldn't verify:** the private generated code, i.e. that the exe is a clean compile of the recorded commits. Runtime netplay behaviour couldn't be checked either.

**Mitigations:**
- Don't open Netplay if you don't want the lobby, UPnP or ipify traffic. Firewall-blocking `MegaManX4Recomp.exe` is harmless for single-player.
- Treat `overlay_toolchain\` and `cache\` as code; don't let other tools write there.

---

## 3. mmx5: mstan/MegaManX5Recomp v0.1.0-alpha

**Verdict: low–medium (provenance).** It is hand-built like mmx4, and it ships prebuilt native shards. It is also an alpha.

**Provenance**
- The repo was created 2026-07-05. It has 58 stars, 3 forks and 14 issues/PRs from 5 authors. 46 commits are by mstan, and 22 of them carry `Co-Authored-By: Claude`.
- The latest non-prerelease is **v0.1.0-alpha** (tag `c8fde08b`, 2026-09-12; the asset was uploaded 18 s after the commit). The release notes print the zip's SHA-256 (`3e5dfea8…`), which equals the asset.
- `v0.2.0-coop-alpha-debug` (2026-10-09) is a **debug** prerelease with co-op and netplay. Its exe imports the same netplay set as mmx4 (lobby, ipify, STUN, UPnP). It is excluded by the entry's asset regex.
- A "shared-staging-20260903" release, wrongly marked non-prerelease, carries v0.0.2 assets. The regex would match them, but they are older.
- It is hand-uploaded with no Actions, and there is no BUILD_INFO for v0.1.0.

**Binaries**
- `MegaManX5Recomp.exe` (30 MB) is unsigned, with 4,485 `func_800…` symbol strings.
- WS2_32 imports are `socket/bind/listen/accept/recv/send/setsockopt` with **no `connect` and no `getaddrinfo`**. That is the framework's debug server, which binds `INADDR_LOOPBACK` in the psxrecomp source (inferred from the later source; this build has no recorded framework commit).
- The lobby URL string is present but can't be reached without `connect`. There is no IPHLPAPI or bcrypt.
- **`cache\SLUS-01334\…\*.dll`: 100 prebuilt native shards** compiled from the original disc's overlays on the author's PC, with an `AOT_CACHE_AUDIT.json` of their hashes. All 100 are unsigned and import only `KERNEL32!{Critical-section functions, GetLastError, Sleep, TlsGetValue, VirtualProtect, VirtualQuery}` and msvcrt basics. There is no network, file-open or process API. They are game code, loaded in-process.
- The overlay toolchain is the same as mmx4's: Python 3.13.1 embed and TCC 0.9.27 are **byte-identical** to the official zips; `compile_overlays.py` was checked for imports and risky calls.

**Dump and hand-over**
- The disc must be **Mega Man X5 (USA), SLUS-01334** (Redump #7437), single-track MODE2/2352:
  - 582,954,960 bytes;
  - CRC32 `0D0CE609`, MD5 `98C0D278…`, SHA-1 `10709231F857636B5CCD3CD9ACEBC91458DCB5FD`.
  
  These values are from the repo's DISC.md. It is the only USA revision.
- This build doesn't enforce a hash; a wrong serial only warns.
- It takes the same `--disc` and `disc.cfg` hand-over as mmx4. Memory cards are in `saves\`; settings and `input.ini` are next to the exe.

**Updater:** none.

**Couldn't verify:** that the exe and the 100 shards correspond to the public source plus the original disc (no CI, no build record). Gameplay is "not recertified" by the author.

**Mitigations:**
- Optionally firewall-block `MegaManX5Recomp.exe`; it has no outbound code.
- Stay on the stable channel. The co-op debug prerelease adds the full netplay surface.

---

## 4. sotn-xbla: birabittoh/NocturneRecomp v1.4.5 (Castlevania: SotN, XBLA)

**Verdict: low–medium.** It has the best provenance in this group. The concern is the on-by-default updater and the third-party mod catalog. The updater asks before downloading and checks the SHA-256 digest, so it is *not* the unchecked updater that got SymphonyRecomp rated Medium.

**Provenance**
- The owner `birabittoh` (Marco Andronaco) is a 2017 account with 133 repos and 57 followers. The repo was created 2026-06-06 under MIT. It has 393 stars, 23 forks, and 26 issues/PRs from 17 authors. Contributors: birabittoh 194 and one other.
- The tag v1.4.5 is commit `5390d5ec` (2026-08-27; main has continued since, with no newer release). The Release run `33125383651` (push, tag) built on **GitHub-hosted** windows-latest, ubuntu-latest and ubuntu-24.04-arm runners.
- **The run's artifacts are still available, and I downloaded them.** `release-vanilla-windows-x64` and `release-tu-windows-x64` contain zips **byte-identical** (SHA-256) to the release assets `f975efd4…` and `6c670da3…`, uploaded by `github-actions[bot]`.
- **Private input.** CI fetches `default.xex` and the TU packages from a private assets repo (`ASSETS_TOKEN` secret), so codegen runs on copyrighted input that isn't public. That is normal for this kind of project.
- **SDK.** `rexruntime.dll`, `rexgpu-xenos.dll` and `TracyClient.dll` are **byte-identical** to `rexglue-sdk-0.9.0-dev.g7766f97-win-amd64.zip` from birabittoh/rexglue-sdk release `sotn-nightly-20260817-7766f971`. That release was uploaded by github-actions[bot]; the repo is a fork of rexglue/rexglue-sdk, and `.sdk-version` pins it.

**Binaries**
- All four files are unsigned.
- `nocturnerecomp.exe` (37 MB, the recompiled XEX) imports rexruntime, KERNEL32, WINMM, ole32, `SHELL32!CommandLineToArgvW` and the CRT. It has no network imports.
  - Its only URLs are font-licence and certificate-revocation URLs from the embedded PT Serif font's DSIG certificate chain (Thawte/VeriSign).
- `rexruntime.dll` has WS2_32 (by ordinal), **WINHTTP**, bcrypt, `ADVAPI32!AdjustTokenPrivileges` plus registry reads, `ShellExecuteW`, and a `cmd.exe /c` string (the updater helper, below).
- `TracyClient.dll` (the Tracy profiler) **is not imported by any shipped binary**. Profiling is compiled out of Release (`REXGLUE_ENABLE_PROFILING` only for non-Release, and `TRACY_MANUAL_LIFETIME`), so its listener never starts.
- The game source (`src\`) has no sockets, HTTP calls, process launches or `system()`.

**Network features (rexglue-sdk `7766f971` plus src/settings.cpp)**
- **Self-updater (`rex::system::AutoUpdater`).**
  - `auto_update_enabled` **defaults to true**. The check (`CheckAsync`) runs when the F4 settings menu is first drawn, not at startup. It is one GET of `api.github.com/repos/birabittoh/NocturneRecomp/releases/latest` over WinHTTP, looking for the asset with this build's own name format (a vanilla build is only offered vanilla, and TU only TU).
  - Downloading happens only after **"Download Update"** is clicked. The zip is hashed with SHA-256 and compared with the API's `digest`, and **a mismatch is refused** (integrity only, no signature, and it would skip the check if the API ever omitted the digest).
  - The zip is staged into `.pending-self-update\`. Applying it needs a second click (**"Restart & Apply"**). That writes `%TEMP%\rex_autoupdate_<pid>.bat` and runs it with `cmd.exe /c` (`CREATE_NO_WINDOW`). The script waits for the game to exit, `rmdir`/`move`s each staged entry over the install, relaunches the exe and deletes itself.
  - **So it runs downloaded code, but only after two clicks, and only code whose hash GitHub reports for this repo.** Disable it with `--no-auto_update_enabled` (the entry does) or `auto_update_enabled = false` in a .toml.
- **Mod catalog (F1 mod manager, "All" tab).**
  - Opening it runs a Firestore `runQuery` against project `goopie-f3ef6` (public web API key in the binary) for `recompName = nocturnerecomp`. Goopie is a third-party launcher/catalog that the README advertises.
  - Install/Update needs a click. It downloads the mod zip from the catalog's `asset_url` and checks the catalog's SHA-256 **when one is given**.
  - **Mods can be native DLL plugins** (the SDK mod system loads them in-process), so a catalog mod is as trusted as its author and the catalog.
- **Discord Rich Presence** is on by default (`discord_activity`). It uses only the local `\\.\pipe\discord-ipc-N`, sending the current room name and client id `1528401288918728744`. It does nothing if Discord isn't running.
- **No telemetry** beyond those.

**Scripts:** none ship (there's only `shaders\crt.slang`). The repo's `scripts\*.py` are build-side only.

**Dump and hand-over (how an owner gets it)**
- The game needs the **XBLA** release (not the PS1 disc). `default.xex` must have SHA-256 `26a58b074c5dd6185b77a8111a0012866d11cba674b4b0810d79dbf07ad68aa6`.
  - That is one global digital build; I couldn't confirm a separate US-only variant, and none is mentioned.
  - The **vanilla** build (the entry's asset) needs nothing else. The **`-tu-`** build also needs the title-update package, SHA-256 `226420345845a2077ee362ad68e8d444afce549a5eeb7f8c43aebae232fb4b8c`; it extracts that to `update\` and copies `default.xexp` next to the user's `default.xex`.
  - The vanilla build deletes a stale `default.xexp` from the game folder if one is there.
- **Obtaining it from your own console:**
  - A purchased XBLA game lives on the Xbox 360's storage as one extensionless STFS "LIVE" package under `Content\0000000000000000\<TitleID>\000D0000\`. Its title update is under `…\<TitleID>\000B0000\`.
  - If it isn't on the console any more, re-download it from the console's own purchase history (the Xbox 360 Marketplace still serves re-downloads).
  - Move it with a USB drive configured for Xbox 360 storage and read that drive on a PC with an STFS-aware tool (e.g. Velocity or Horizon). Or copy it from the console's hard drive with a SATA adapter and the same tools.
  - No unpacking tool is strictly needed: the game itself parses STFS.
- **Hand-over options:**
  - On first run `GameDataSelector` offers **Select File** (the LIVE package, which it validates, path-checks and extracts to `assets\` next to the exe) or **Select Folder** (an already-extracted folder with `default.xex`, used in place).
  - The `--game_data_root=<dir>` cvar skips the dialog.
  - The chosen path is saved to `nocturnerecomp.toml`.
  - The entry matches an extracted folder (a launcher `x360-dump`) named with "symphony of the night" and passes `--game_data_root=%ROM%`. Without one, the in-game picker handles the package.
- **Where things live:**
  - User data is `Documents\nocturnerecomp\`: `settings.toml`, the per-profile `<XUID>` save and profile data, and `cache\`.
  - Mods are in `mods\` and logs in `logs\` (cwd), both next to the exe.
  - It needs a Vulkan-capable GPU.

**Couldn't verify:**
- that the CI-built exe equals a clean compile (the input xex is private);
- the contents of the Goopie catalog;
- the exact save subfolder layout (inferred from source).

**Mitigations:**
- Keep `--no-auto_update_enabled` (entry args) and let the launcher's Sync update it.
- Only install catalog or third-party mods whose source you've read, since a mod can be a native DLL.
- Optionally firewall-block `nocturnerecomp.exe`. Only the updater and the catalog use the network.

---

## Overall
- Add all four. Each is low–medium, and all are `"archive": false` because they embed recompiled game code.
- smas and mmx5 have the smallest network surface (none outbound). mmx4's is opt-in netplay. sotn-xbla's updater is gated and hash-checked, and is disabled by the entry.
- The biggest "trust the uploader" items:
  - smas: a 3-week-old, single-author, all-AI-co-authored account building by hand on a Mac.
  - mmx5: 100 prebuilt native shards with no CI.
- Dump notes for the user:
  - SMAS needs the **25th Anniversary** cart image, not the 1993 cart.
  - SotN needs the **Xbox 360 XBLA** package, not the PS1 disc.
