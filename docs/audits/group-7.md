# Group 7 audit: nsmbwii, nsmbu, strikerscharged, warioshakeit

Static analysis only (2026-10-27). Nothing was run, loaded or installed. Each download went into its own folder under `<scratchpad>\audit-<slug>\`, was hashed against the GitHub API `digest`, extracted with Windows `tar.exe` and compared with the source cloned at the release tag. The tools were read-only parsers written for this audit: PE imports, string/URL scan, .NET single-file bundle lister and tree comparers.

## What applies to all four

- **Downloads.** Every asset's SHA-256 equals its GitHub `digest`. For nsmbu and strikerscharged it also equals the release's checksum file and the hash printed in the CI log.
- **Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on each `audit-<slug>` folder (downloads plus extracted files) reported "found no threats" for all four.
- **Stars.** Stars couldn't be sampled. The stargazer API now returns 404 (REST) or 0 (GraphQL) for these repos. Issue and PR counts and contributor history were used instead.
- **Region.** All four take the US dump the user owns.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Game code in the build |
|---|---|---|---|---|---|---|
| nsmbwii | **Low–medium** (provenance) | **WitherBlitz by hand**; every CI run fails | exe unsigned; dxil MS-signed | LAN/Tailscale netplay sockets, local Discord pipe, Wii SO/SSL HLE | none on Windows | **yes**: the translated game code is in `NSMBW.exe` |
| nsmbu | **Low** | github-actions[bot] on hosted runners; the CI log prints the zip hash | exes unsigned; Python PSF-signed | none in `NSMBU.exe`; setup downloads llvm-mingw (SHA-256 pinned) | none | no (CI guard); built locally |
| strikerscharged | **Low–medium** (updater) | github-actions[bot] drafts the release, the maintainer publishes it; the CI log prints the zip hash | exe and game DLLs unsigned; DXC and d3dcompiler MS-signed | WinHTTP to api.github.com (updater); local Discord pipe | **on by default**, asks first, SHA-256 plus per-file hashes, restarts into the new build | compiled decompilation (game DLLs) |
| warioshakeit | **Medium**: don't add yet | **santiagovalencia109 by hand**; no CI | launcher and translator unsigned | updater (raw.githubusercontent / github.com) | **on by default**: pulls the unpinned `main` branch with **no hash**, then rebuilds with PowerShell `-ExecutionPolicy Bypass` | no; built locally |

None of the four shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks or unknown hosts.

---

## 1. nsmbwii: WitherBlitz/NSMB-Wii-Multiplayer-Recompilation v0.2.2

**Verdict: low–medium (provenance).** The code looks clean. The exe is hand-built, can't be reproduced, and carries the game's translated code.

**Dump**
- New Super Mario Bros. Wii, USA `SMNE01`, **revision 1 only**. `game_folder.cpp` reads `sys/boot.bin` and refuses any other ID or revision.
- It takes **no disc image**. It needs Dolphin's "Extract Entire Disc" output (`files\` + `sys\fst.bin`). It asks for that folder with a folder picker on first start and stores it as `dvd_root` in `Config.toml`.
- A folder named `game` beside `NSMBW.exe` wins over the saved one. There is no CLI argument.
- The launcher can only identify the SMNE01 disc. It can't hand the dump over, because extracted Wii folders aren't a recognised folder dump and `copyTo` copies files only.

**Provenance**
- The owner `WitherBlitz` is a 2021 account with 7 repos and 7 followers. The repo was created 2026-10-07 under GPL-3.0.
- 136 stars, 9 forks, 18 issues, 1 PR. Contributors: WitherBlitz 141, then patchzyy 103, theofficialgman 28 and others, carried in from the WiiCompiled history.
- The README says the port was "entirely coded by Claude Opus 5.5". It also asks for testers for an unrelated Play Store app and for CashApp tips.
- **All 46 Actions runs failed or were cancelled**, including every `Package installers` run on the release tags. The assets were uploaded by `WitherBlitz` by hand: tag v0.2.2 points at `e913f0f4`, and the assets were created 2026-10-21 01:15.
- The 0.2.2 zip's `README.txt` still says 0.2.1.

**Binaries**
- `NSMBW.exe` (81 MB) and `compat\NSMBW-compat.exe` are unsigned, with no packer. Their sections are normal plus DWARF debug info.
- Imports:
  - WS2_32 (full socket set) and IPHLPAPI, used by LAN play.
  - Secur32 Schannel (`InitializeSecurityContextA`, `EncryptMessage`), used by WiiCompiled's Wii SSL emulation (`hle/net/network_ssl.cpp`).
  - `CreateProcessW`, used to start `compat\NSMBW-compat.exe` on CPUs without AVX2 and to run `tailscale.exe status --json` with `CREATE_NO_WINDOW`.
  - `ShellExecuteW` and `SDL_OpenURL`.
  - Registry *read* only, and dbghelp for crash symbols.
  - No WinINet, WinHTTP or URLMon.
- Strings: the only URLs are an LLVM git URL and an ImGui FAQ link.
  - IPs `10.0.1.30` and `8.8.8.8` are the fallback address in `network_socket.cpp:105`.
  - The `nas.`/`naswii.`/`gamestats.gs` names are WiiCompiled's Nintendo WFC host table, which NSMBW never uses.
  - Discord Rich Presence uses only the local `\\.\pipe\discord-ipc-` pipe.
  - Every networking and process string I checked traces to the public source at the tag (`netplay_lobby.cpp`, `netplay_start.cpp`, `host_cpu_baseline.cpp`).
- The exe embeds NSMBW symbol names (for example `UpdateKinopioGame__6dWmLibFv`). It *is* the game's code translated to x86-64, which the README states.

**Bundled DLLs**
- `webgpu_dawn.dll`, `dxcompiler.dll` and `dxil.dll` are **byte-identical** to `dawn-windows-amd64.tar.gz` of theofficialgman/dawn-build v20260603.191052. That build was made by github-actions[bot], and its hash `13be9cff…` is pinned in `AuroraDawnProvider.cmake`.
- `dxil.dll` is Microsoft-signed.
- `libc++.dll` and `libunwind.dll` are identical to the llvm-mingw files in the installed sc2 toolchain, which an earlier audit proved official.
- SDL3 3.4.4, libpng and zlib are built from the pinned source tarballs, so there is no binary to compare.

**Scripts and data**
- There are no scripts in the zip.
- `wii_bootstrap\` is Dolphin's default WiiConnect24 tree, and `dsp_coef.bin` is Dolphin's free DSP ROM.

**Updater:** none on Windows. Android has an opt-in one.

**Data:** everything lives in `Documents\MarioWiiSaveData`.
- `Config.toml`, `NAND\` (saves), `Logs\` and `Netplay\hosts.txt`.
- On its first start, the game copies in the newest `UserData\Config.toml` it finds next to the exe, in sibling folders of `recomps\`, or in `%LOCALAPPDATA%\WiiCompiled`. None exists today.
- A user-created `portable.txt` (in the exe's folder or up to four folders above it) switches to `UserData\` beside the exe.

**Couldn't verify:** that `NSMBW.exe` matches the public source plus a clean translation. That needs the game, and CI never succeeded.

**Entry:** written. It is `"archive": false` because the exe contains translated game code.

---

## 2. nsmbu: nsmbu-recomp/nsmbu-recomp v0.7.2

**Verdict: low risk.**

**Dump**
- USA `00050000-10101d00`, ideally at 1.3.0 (title version 64), or the base disc (v0, which can't use mods). The USA NSMBU + NSLU pack `00050000-1014b700` also works. Europe is also supported; Japan isn't.
- It accepts any of:
  - an extracted `code/content/meta` folder, which is used in place;
  - a Cemu `.wua`, which needs no keys;
  - a `.wud`/`.wux` plus its disc key and the common key, with an optional `update\` folder. Keys can be typed in or read from `IMAGE.key` / `common.key`.
- The meta.xml product code is `WUP-P-ARDE`.
- The dump is handed over through a picker in the setup window. setup.py has `--game-dir`/`--image` options, but the GUI isn't documented to forward them, so the entry doesn't use them.
- `tools\recomp\builds.py` pins the RPX SHA-256 per build. USA 1.3.0 (`red-pro2.rpx`) is `ebd147ce4cdedb563db3ac6278186ca5dea282ad315271925b8bb5ac16c7dc8e`.

**Provenance**
- The org `nsmbu-recomp` was created 2026-10-15. The repo is older (2026-10-08, so it was transferred) and is MPL-2.0, forked from the Wind Waker HD recompilation.
- Contributors: IrishBruse (2015 account) 403, lschaupp (2015) 170, and six others. 90 stars, 16 issues, 16 PRs, 552 Actions runs.
- Release run 40594425668 (tag push v0.7.2, `56c4fe71`, actor IrishBruse) ran on **GitHub-hosted** windows-latest, ubuntu-22.04(-arm), macos-15 and ubuntu-24.04 runners.
- The publish log prints `720e2216…  NSMBU-v0.7.2-windows-x86_64.zip`. That equals SHA256SUMS.txt, the asset digest and my download.
- CI builds the runtime against placeholder stub code. `tools/release/guard.py` fails the job if an artifact contains game code, game files, shader caches or key-like strings.
- The Windows job also asserts:
  - no script hosts in the zip;
  - no `powershell` or `ExecutionPolicy` string in `NSMBU.exe`;
  - no winhttp, wininet, urlmon, ws2_32 or bcrypt import;
  - a valid PSF signature on the bundled Python.

**Binaries**
- `NSMBU.exe` (launcher plus setup window), `tools\bin\nsmbu-extract.exe` and `sdk\runtime\SDL3.dll` are unsigned.
- `tools\python\*` (embeddable 3.13.16) is all **PSF-signed**, and the VC runtime is Microsoft-signed.
- `NSMBU.exe` imports `CreateProcessW` (it starts the built game with `--game`/`--save` and `CREATE_NO_WINDOW`), `ShellExecuteW` and registry *reads*. It has no networking imports.
- Strings: only the project's GitHub issue/repo URLs and ImGui/SDL/PIX documentation links. libcrypto/libssl match the PSF copies shipped by unicorn.

**Scripts:** every `tools\*.py`, the JSON build maps and the `sdk\include` headers are byte-identical to the tag. I read the network and process parts of `setup.py` in full:
- `download()` uses urllib with a User-Agent only.
- The download is checked against the SHA-256 in `toolchains.json` and deleted on a mismatch. The only pin Windows uses is llvm-mingw 20260922 from github.com/mstorsjo, `e3ad77d1…`.
- Subprocesses are only the extractor, the compiler and the built game.
- `Setup in a console window.bat` just runs `NSMBU.exe --console-setup`.

**Updater:** none. An update changes `sdk\manifest.json` version, which makes `NSMBU.exe` reopen setup to rebuild.

**Data:** with `portable.txt`, everything is in `data\` beside the exe:
- `data\bin\nsmbu.exe` (the built game) and `data\nsmbu\save`;
- `data\nsmbu\settings.ini`, `controls.json`, `mods\` and `logs\`;
- `data\setup.log`.

**Couldn't verify:** byte-for-byte reproduction of the CI binaries. They are CI-built from public source but I didn't rebuild them.

**Entry:** written.

---

## 3. strikerscharged: previouslevelgames/recharged v1.0.16

**Verdict: low–medium.** Provenance is good. The reason it isn't Low is the on-by-default self-updater, which runs the build it downloads (after integrity checks).

**Dump**
- USA `R4QE01` **revision 1**, or Europe R4QP01 revision 1 or 2.
- `src/platform/game_release.cpp` pins the main.dol SHA-1 of each: USA `e96d2298067b70652752145b4e63644e6e1b1560`.
- It reads `.iso`, `.rvz` and `.wbfs` live through nod. WIA and CISO aren't listed, so the entry's `ext` is limited to those three.
- Handover: `recharged.exe --disc <image>` "goes straight into the game" (docs/SETTINGS.md), using the settings in `recharged.ini`. The entry passes `--disc %ROM%`. Without arguments, `recharged.exe` opens its own launcher.

**Provenance**
- The org was created 2026-10-16. The repo is older (2026-10-02, transferred) and is CC0.
- Contributors: yannicksuter (2010 account, also the author of mscharged-decomp) 959, GoldenPalazzo 5. 109 stars, 76 issues, 33 PRs, 222 runs.
- "Build binaries" run 40521177097 (push to `stable`, `edd80312`) cross-built Windows with llvm-mingw on hosted ubuntu-26.04. Its "draft release" job printed `12915350…  recharged-1.0.16+gedd803128c11-windows-x86_64.zip`, which equals SHA256SUMS, the digest and my download.
- The maintainer published the draft five minutes later. Assets are by github-actions[bot].
- Test builds of open PRs are published as prereleases. The launcher's Sync uses `releases/latest`, so it ignores them.

**Binaries**
- `recharged.exe`, `recharged_game_us.dll`, `recharged_game_eu.dll` and libc++/libunwind/libwinpthread are unsigned.
- `dxcompiler.dll` and `dxil.dll` (DXC v1.9.2609) and `d3dcompiler_47.dll` (SDK 10.0.26100.7705) are **Microsoft-signed**. They equal the SHA-256s pinned in `tools/windows_graphics.json`, and d3dcompiler also equals the copies in sms and silenthill.
- `recharged.exe` imports:
  - WinHTTP (the updater);
  - WSA socket functions from the Rust std used by the nod reader. The game's Wii socket backend `src/net/so.c` is not built on Windows (`cmake/Network.cmake` returns early for WIN32);
  - `CreateProcessW` (relaunch after an update) and `ShellExecuteW`.
- Strings:
  - `api.github.com/repos/…/releases?per_page=30`;
  - a Discord invite in the credits text (the Mario Strikers community hub);
  - Dawn and Chromium bug links;
  - a local `discord-ipc` pipe.
- `recharged_game_us.dll` holds only the game's own dead WFC ranking string (`GET /OnlineRankingSimulator/Rankings.py…`).

**Updater** (`src/launcher/update_check.cpp`, `update_service.cpp`, `update_install.cpp`)
- It checks at every start (`[launcher] check_updates = true`), offers only non-prerelease builds on the release channel, and asks before installing.
- It needs the asset's GitHub digest or a SHA256SUMS entry, and refuses without one. It checks the size, then every file against the package manifest's SHA-256, rolls back on failure, and restarts the new `recharged.exe`.
- That is integrity only, no signature. The launcher's `--disc` launch skips this UI, so it only runs when you open Recharged's launcher yourself.

**Game data**
- No disc assets are shipped. `robot_goalie.map` is texture coordinates only. `initial_pipeline_cache.db` is renderer configurations.
- The game DLLs are the mscharged-decomp source, which is reconstructed original game code, compiled. I set **`"archive": false`** to keep that off GitHub.
- Note: the existing decomp-based entries (`strikers`, `melee`) don't set this flag. Decide on one rule for all of them.

**Data:** beside the exe: `recharged.ini`, `data\nand` (saves), `data\pipeline_cache.db`, `data\launcher\`, `texture_packs\`, `logs\recharged.log`, `screenshots\`.

**Mitigations:**
- Set `[launcher] check_updates = false` in `recharged.ini` and let Sync update it.
- Discord status (`[discord] rich_presence`) is on by default but talks only to a local Discord client.

**Couldn't verify:** reproduction of the CI binaries.

**Entry:** written, with `"archive": false`.

---

## 4. warioshakeit: santiagovalencia109/Wario-Land-Shake-It-Native-PC v0.2.0

**Verdict: medium. Don't add yet.** I found nothing malicious, and every third-party file checks out. But the updater pulls whatever is on the `main` branch, with no hash, and builds and runs it. The two programs that do the work were built by hand, can't be reproduced, and come from a four-day-old repo.

**Dump**
- Wario Land: Shake It! USA `RWLE01`. `tools\build-wario.ps1` and `DiscImport.cs` require main.dol SHA-256 `053BE60DDE84C8042F45ED2F4BA80C17EFB2D20FEDF95A414C2C7E37D336912A`.
- It takes `.iso/.wbfs/.ciso/.rvz/.wia/.gcz`, which the bundled nodtool extracts (4.4 GB) to a folder you pick, or an extracted `sys\` + `files\` folder.
- The dump is chosen with a picker in WarioLauncher. There is no CLI handover.
- The build copies main.dol into `game\` in the install folder.

**What the 253 MB zip is**
- A source distribution plus build tools, but no game binary:
  - the WiiCompiled-derived `runtime\`, `aurora\` and `fw\translator` source;
  - pre-extracted dependency sources (`fw\Dependencies`);
  - llvm-mingw, CMake and Ninja (`toolchain\`);
  - a prebuilt translator, `nodtool.exe` and `WarioLauncher.exe`.
- Pressing Install runs `powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-wario.ps1`, which translates main.dol and compiles `Play\WarioRecomp.exe` (15–45 minutes, about 3 GB).

**Provenance**
- The owner is a 2015 account with 13 repos and 2 followers. The repo was created 2026-10-23.
- It has **3 commits** by one author. 70 stars, 2 forks, 5 issues, 0 PRs.
- **No workflows, no Actions runs.** Both assets were uploaded by the owner by hand. The separate `WarioLauncher.exe` asset is identical to the one in the zip.
- The zip's source equals the repo HEAD `071ccae` file for file (1,214 files, line endings aside). The only extras are icons, the notices file and the two prebuilt .exes.

**Bundled third-party files: all checked against upstream**
- `toolchain\llvm-mingw`: all 5,788 files byte-identical to the official `llvm-mingw-20260616-ucrt-x86_64.zip`, whose hash equals the pin.
- `toolchain\CMake`: 4,030 files identical to official CMake 4.3.3. The three extra VC runtime DLLs are Microsoft-signed.
- `toolchain\Ninja\ninja.exe`: identical to official 1.13.2.
- `Play\Tools\nodtool.exe`: identical to encounter/nod v2.0.0-alpha.10.
- `fw\Dependencies\dawn_prebuilt`: 27/27 identical to the pinned theofficialgman/dawn-build package.
- `fw\Dependencies` sources: abseil, fmt, freetype, imgui, libusb, libpng, sqlite, tracy, xxhash, zlib and zstd are identical to their upstream archives.
  - SDL 3.4.4 differs in one file, `SDL_hidapi_wii.c`: a 31-line WiiCompiled patch that rebuilds a Wii Remote joystick after an extension change. It is benign.
  - The `cppwinrt` headers, which are generated, were not compared.

**Hand-built, unsigned, not reproducible**
- `WarioLauncher.exe` (302 KB, .NET Framework 4.8).
  - Its strings match `launcher\*.cs`: github.com, raw.githubusercontent.com, the nod release URL, `powershell.exe` and `taskkill`.
  - It starts the build script hidden, the game, explorer and notepad, and writes a desktop shortcut when you ask.
- `toolchain\translator\Translator.Cli.exe` (35 MB, .NET 8 self-contained single-file, "Mario Kart Wii Static Translator" 0.5.0).
  - Its bundle holds the .NET runtime plus `Translator.Cli.dll`, `Translator.Core.dll`, `YamlDotNet.dll` and `WiiCompiled.Setup.Common.dll`.
  - The app assemblies reference `HttpClient`. In source that is used only when an input path is a URL (`Program.cs:294`), plus `NodToolProvider` and `RetroWfcPayload` (`rwfc.net`, Mario Kart Wii only) in Setup.Common.
  - The translator runs on your machine with your user rights during every full build.

**Updater** (`launcher\Updater.cs`, `tools\build-wario.ps1`)
- **On by default** (`auto_update` in `Play\UserData\launcher.ini`). At every start it fetches `raw.githubusercontent.com/<repo>/main/version.json`, and offers the update if that version is newer.
- On "Download and update" it downloads **`archive/refs/heads/main.zip`**, an unversioned branch snapshot that isn't tied to any release, with **no hash, size or signature check**.
- It overwrites the install's files, including `tools\*.ps1` and the runtime source, then offers a rebuild. The rebuild **executes those downloaded PowerShell scripts with `-ExecutionPolicy Bypass`** and compiles the downloaded code.
- If `version.json` names a newer launcher, both the launcher and `build-wario.ps1` (on every build) download `releases/download/v<launcher>/WarioLauncher.exe`. Their only checks are "starts with MZ, over 100 KB". The new launcher then replaces the running one.
- `update_repo` can be changed in `launcher.ini`.
- So one push to `main` reaches every user who clicks Yes. That is the same kind of risk that rated sotn Medium.

**Game data:** none is shipped. The README's claim checks out. Translated code is generated locally into `generated\`.

**Data:** `Play\UserData`: `Config.toml` (`dvd_root`), `launcher.ini`, saves in `NAND\title\00010000\52574c45\data` (backups in `SaveBackups\`), and `Logs\`. Build logs are in `build-logs\`.

**What would change the rating:**
- CI-built releases.
- An updater that installs tagged release assets with a hash check, instead of the `main` branch.
- Or the launcher being able to preset `auto_update = false` and never running the in-app updater. The entry schema can't write that file today.

As it stands, I'd only run it with `auto_update = false` in `Play\UserData\launcher.ini` and without ever pressing "Check for updates".

**Entry:** not written.

---

## Overall
- **Add:**
  - nsmbu (Low).
  - strikerscharged (Low–medium). Turn off its own update check, or just launch it through the launcher's `--disc` handover.
  - nsmbwii (Low–medium, provenance). It is `"archive": false`, and its dump must be extracted with Dolphin first.
- **Don't add yet:** warioshakeit (Medium). The third-party files are clean, but the on-by-default, unverified `main`-branch updater runs downloaded PowerShell and code, and the release is hand-built from a 3-commit, four-day-old repo. Re-audit when it gains CI or a verified, release-based updater.
