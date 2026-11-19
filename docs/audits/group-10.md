# Group 10 audit: gow3, infamous-ss (2026-10-27)

Static analysis only. Nothing downloaded was run. Archives were listed and extracted with Windows `tar.exe`. PE imports and strings were read with the shared `pe-imports.mjs` and `dino-strings.mjs` helpers. The PyInstaller launchers were unpacked with a small read-only CArchive/PYZ lister (`<scratchpad>\g10scripts\pyi_dump.py`, run with `python -I`): it decompresses the archive members to files and never imports or executes them.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater |
|---|---|---|---|---|---|
| gow3 | **Low–medium** | github-actions[bot]; the CI artifact is byte-identical to the asset | launcher/probe unsigned; Python PSF-signed | launcher only: api.github.com (when you ask, or at start if you opt in) | **OFF by default**, asks first, **no hash check on Windows**, runs the downloaded exe |
| infamous-ss | **Low** | github-actions[bot] on all 40 releases; SHA256SUMS made in CI | launchers/probes unsigned; Python PSF, Qt Company signed | launcher only: api.github.com (when you ask) | OFF by default; size and SHA-256 required; download URL pinned to the repo |

Neither shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks or unknown hosts. Defender found nothing in either zip or in the extracted files.

---

## 1. gow3: FelipePrado0/SpartanPort windows-v2.7.0

**Verdict: low–medium. Add it, with its updater left off.** The build itself is about as well-proven as anything in the library: a hosted CI run whose artifact is byte-identical to the release zip, public source, stock MSYS2 DLLs and no Sony code. The "medium" half comes from three things:
- the project is three weeks old and moves very fast;
- releases 2.0 to 2.4.1, 2.1.8 and several later test builds were uploaded by hand;
- the Windows self-updater runs a downloaded exe without checking its hash (it is off by default).

**What it is.** It is **not a port or a recompilation**. It is an HLE runner of the original PS4 `eboot.bin`, in the bloodborne_pc family: a fork of Supermedo's Windows fork of deadinside28's `bloodborne_pc`. That is the same family as tlg and unicorn (deadinside28 and FelipePrado0 are also the top contributors to unicorn).
- `scripts/prepare.py`, `link_libc.py` and `link_modules.py` read **your** `eboot.bin` and link **your dump's own** `sce_module/libc.prx` and `libSceFios2.prx` into `out\boot-linked.bin`.
- `bin\spartanport-probe.exe` loads that image and runs it natively on the CPU. Its runtime replaces the PS4 system libraries, and the shadPS4 video core translates the GPU work to Vulkan.

**Organics (stars ≈4,274, downloads ≈560k).**
- **Stars: couldn't sample.** This session's GitHub API returns 404 for the REST stargazer list, and an empty list over GraphQL, for every repo (tlg_pc too). So I could not sample the stargazers.
- **Downloads look organic.**
  - The Windows zips alone add up to about 503k downloads, with the AppImage, macOS and checksum files making up the rest.
  - They spread across releases the way real users behave: 2.7.0 has 81k, 2.6.0 47k, 2.5.0 63k, 2.4.1 50k, and the short-lived test builds hundreds to 1.3k.
  - A ratio of about 120 downloads per star is normal for a popular game port.
- **Issues are real.** There are 486 issues from 396 distinct authors. They are specific bug reports in many languages, for example "game is frozen … after the three judges mission", German voice lines cut off in the intro, Vietnamese and Portuguese reports, and RTSS/HDR device loss. I sampled 20 issue authors: 7 accounts are under 90 days old and 11 have no repos or followers. That is typical of players who sign up only to report a bug.
- **Forks are established accounts.** There are 278 forks. Of 15 sampled fork owners, the median account age is about 5 years, and none has an empty profile.
- **Owner.** `FelipePrado0` is a 2024-09 account with 616 followers, 19 repos and a real-looking full-stack-developer profile. The repo was created 2026-10-08 under GPL-2.0.
- **Contributors.** devLucasEmiliano (2024 account) has 439 commits, FelipePrado0 150, deadinside28 142, and about 27 others have 1–18 each. In total there are 849 commits on `main`.
- The repo carries a `CLAUDE.md`, but recent commit messages don't name an AI co-author. It's listed on Trendshift.

**Provenance**
- The tag `windows-v2.7.0` points at `003e42b6` ("bumped version to 2.7.0", #922).
- The "Windows zip" workflow run 39720352735 (`workflow_dispatch` by FelipePrado0 on `main`, at that commit) ran on **hosted** runners: windows-2025 for build and smoke, ubuntu-24.04 for publish. The publish job uploaded the asset at 04:18:13; the asset was created at 04:18:13 by `github-actions[bot]`.
- **The run's artifact (still downloadable) contains `spartanport-windows.zip` byte-identical to the release asset**: SHA-256 `e07df61d…9a9241`, 79,194,182 bytes. That matches the asset's GitHub digest and the `.sha256` file, which `sha256sum` wrote inside CI.
- There are no private inputs: a public checkout with public submodules (imgui, xbyak, miniz, magic_enum, LibAtrac9, FSR-Vulkan) and MSYS2 packages.
- **Earlier history is mixed.**
  - 2.0 through 2.4.1 were uploaded by FelipePrado0 by hand, and 2.1.8 by devLucasEmiliano.
  - CI uploads began with 2.5.0; the 2.2.0 and 2.1.7 AppImages were also uploaded by hand.
  - Several later test pre-releases were still uploaded by hand, the latest on 2026-10-24.
  - The workflow can also re-upload (`--clobber`) the zip of an existing release. The launcher's `installedSha256` would catch that.
- **The asset name changed.** It was `gow3-windows.zip` up to 2.5.0 and is `spartanport-windows.zip` since 2.6.0. The zip still ships `God of War III.exe` and `Play God of War III.exe`, identical copies of the new launchers, so old shortcuts keep working. Test builds are pre-releases, so Sync ignores them.

**Binaries and signatures**
- Unsigned:
  - `SpartanPort.exe` (= `God of War III.exe`), a PyInstaller 3.13 launcher.
  - `Play SpartanPort.exe`, a 121 KB stub that imports only `CreateProcessW`, `WaitForSingleObject` and `MessageBoxW`.
  - `bin\spartanport-probe.exe` (13 MB) and `bin\spartanport-gpu-capabilities.exe` (Vulkan queries only).
  - The 100 MSYS2 CLANG64 DLLs.
- Signed: 23 Python files by the Python Software Foundation, and the VC runtime by Microsoft.
- **Bundled DLLs.** `SDL3.dll`, `avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10`, `swresample-7` and `libcrypto-3-x64` are **byte-identical** to the official MSYS2 packages the CI log installed: sdl3 3.4.18-1, ffmpeg 9.0.2-1 and openssl 3.6.5-1 from repo.msys2.org.
- **Probe imports.**
  - WS2_32 is only `WSAStartup/Cleanup`, `hton*/ntoh*` and `inet_pton/ntop`. There is **no socket, connect, wininet or winhttp**.
  - `sceHttp*` are HLE stubs that fail every request (`runtime_services.c`).
  - `CreateProcessA` is used only by `runtime_restart()`, which re-runs the command in `SPARTAN_RESTART_COMMAND` (set by run.py) for the in-game "Apply and restart".
  - `ReadProcessMemory` is on its own process, to walk the stack in the crash handler.
  - `ShellExecuteW` is the ImGui link opener. pdh.dll is for the CPU/GPU overlay.
- **Probe strings.** Only dejavu.sourceforge.net, github.com/ocornut/imgui, dearimgui.com and schemas.microsoft.com.
- **No packers.** These are ordinary MSVC/clang sections.

**Frozen launcher (SpartanPort.exe)**
- It holds pyimod01–04, pyiboot01, pyi_rth_inspect/_tkinter/pkgutil, the entry script `spartanport_launcher_win`, and a PYZ of 297 modules.
- App modules: button_icons, graphics_options, legacy, mods, patches, prepare, save_backup, spartanport_lang, spartanport_trophies and steam_shortcut. The rest is stdlib, PIL and iced_x86.
- The only URLs in the app code are `api.github.com/repos/FelipePrado0/SpartanPort/releases/latest` and the releases page. Both match `launcher/spartanport_launcher_win.py` at the tag.

**Shipped scripts.** All 32 non-binary files are **identical (git blob) to the tag**: run.py, the 16 `scripts\*.py`, `tools\xvag_voice_swap.py`, `patches\CUSA01623.xml`, the fonts, the images and the READMEs.
- `run.py` and the `scripts\` files run on every launch, through the frozen interpreter's `--run` and `--script` options.
- They parse the eboot, link the modules, apply shadPS4/GoldHEN-style XML patches located by byte signature, rewrite MOVBE/BMI1/LZCNT instructions with iced-x86, back up saves, build a mod overlay, and write only into `out\` and `user\`.
- `mods.py` refuses replacing `eboot.bin`, `sce_module` or `sce_sys`, and it rejects zip entries containing `..`, absolute paths, drive letters or links. It also has a 16 GiB unpack cap.
- `legacy.py` (the rename from gow3_pc) runs PowerShell **once**, only if a desktop `God of War III.lnk` exists. It uses `WScript.Shell` to create `SpartanPort.lnk`, with the paths passed through environment variables rather than spliced into the script. The "Create shortcut" button does the same.
- `steam_shortcut.py` reads `HKCU\Software\Valve\Steam` and edits Steam's `shortcuts.vdf`, but only when you press "Add to Steam".
- `discord_presence.py` sends only local IPC to the Discord client (`\\?\pipe\discord-ipc-N`), with the game name and elapsed time. The launcher sets `SPARTAN_DISCORD=0` unless you turn it on. If you run `run.py` directly without the launcher, it is on whenever Discord is running.
- None of them uses `exec`, `eval`, sockets to the internet, the registry Run keys or persistence. `base64` only formats a digest.

**Updater** (`check_update` / `install_update` in the launcher)
- **Off by default** (`check_updates: False`). Otherwise it runs at start, or when you click Advanced → Check for updates.
- It makes one GET to `releases/latest`, so pre-releases are skipped. It takes the first `.zip` asset, and it asks before installing.
- **On Windows it does not verify the download.** It saves `update.zip` to `%TEMP%\spartanport-update`, extracts it, and **runs the downloaded `SpartanPort.exe --install-update`**. That process copies itself over the install, skipping `user`, `out`, `mods`, the ini/json settings and the log.
- The Linux AppImage path does check the release's `.sha256`.
- So on Windows it is as trustworthy as the GitHub account and the TLS connection. Leave it off.

**Game data:** none shipped.
- The repo has no `.prx`, `.sprx`, `.elf` or game assets.
- `patches\CUSA01623.xml` holds short byte signatures and replacement bytes, the same style as shadPS4's `ps4_cheats` patches.
- The controller-glyph and pause-menu features write patched copies of up to three of **your** game files into the port's data folder.
- So the zip is safe to archive; `archive` stays true.

**What it needs**
- **Dump:** a decrypted PS4 dump folder (`eboot.bin`, `sce_module`, `sce_sys`). Encrypted SELF segments are refused.
- **US build: CUSA01623.** CUSA01715 (EU), CUSA01720 and CUSA01740 (Asia) are also recognised.
- **Update:** tested at 01.00 and 01.02. The built-in patch addresses are written for the **01.02 `eboot.bin`, SHA-256 `d85c8135d330c3b601bf5dc3f1dd86bd6119fb8a9fce372bed2c9785f9a79299`**, but the patches find their sites by signature, so the eboot isn't hash-checked. Merge the update into the base folder, or set an "Update folder" in its launcher (`SPARTAN_PATCH_DIR`).
- **Hand-over:** `SpartanPort.exe --play` with `SPARTAN_GAME_DIR=<folder>`.
  - The variable only seeds the default. A `game_dir` saved in `settings.json` (once you pick a folder in its own launcher) wins.
  - If the folder isn't ready, `--play` opens the launcher window instead.
- **Files:**
  - Config: `settings.json` (launcher) and `spartanport.ini` (game) next to the exe; also `mods.json` and `patches.json`.
  - Saves, shader cache and `last_run.log`: `user\` (saves in `user\savedata\1\CUSA01623`).
  - Mods: `mods\`, as zips or folders.
  - The old `%APPDATA%\gow3-launcher` is read once for migration.
- **Hardware:** an AVX CPU and a Vulkan 1.3 GPU.

**Couldn't verify:** runtime behaviour, and a byte-for-byte rebuild of the probe (CI-built, but not reproduced). Stargazers couldn't be sampled (see above).

**Mitigations**
- Leave Advanced → "Check for updates when the launcher opens" off, and don't use the in-app updater. Let Sync install updates instead, which checks the asset digest.
- Optionally firewall-block `SpartanPort.exe`. The probe has no network code.
- `scripts\*.py` and `run.py` run with full user rights on every launch. Don't let other tools write to the install folder.

---

## 2. infamous-ss: HayatoG/iss_pc v1.0

**Verdict: low risk. Add it.** It's the same HayatoG core and launcher as tlg (rated Low), with equally good provenance.

**Provenance**
- The owner `HayatoG` is a 2016 account (also behind tlg_pc and gr2_pc). The repo was created 2026-10-13. The files carry GPL-2.0 headers, but the repo's license field is empty.
- There are 653 commits on `main`. Contributors: HayatoG 549, batuhankiskac 46, sunnyGeezy 20, Andretuta 14 and others. 53 of the last 100 commits are co-authored by Claude.
- Stars ≈964, forks 67.
- The tag `v1.0` = commit `cde38afd` (2026-10-22). Build run 39736804115 (`workflow_dispatch` by HayatoG on `main`) ran on **hosted** windows-latest and ubuntu-24.04 runners.
- In the release job, `ls` shows `infamous-windows-x86_64.zip` at **122,650,527 bytes**, equal to the asset. `SHA256SUMS` is computed in that job, and its `25cf4c6a…54e4ca` equals both the download and the GitHub digest.
- **All 40 releases** were uploaded by `github-actions[bot]`. The run's artifacts have since been deleted, so the asset can't be compared with an artifact as gow3's was.
- CI posts each release to a Discord webhook from a CI secret. That is CI-side only.
- An "Anti-Spam and Malware Guard" workflow moderates issues and comments (contents: read, issues: write). It suggests fake-download spam on the tracker, which is not a property of the build.
- A newer `beta-rc1` pre-release exists. Sync ignores pre-releases.

**Binaries and signatures**
- Unsigned:
  - `inFAMOUS Second Son.exe` (PySide6 launcher) and `inFAMOUS Second Son (classic).exe` (Tk), both PyInstaller with Python 3.12.
  - `Play inFAMOUS Second Son.exe`, a 183 KB `CreateProcessW` stub.
  - `out\tlg-probe.exe`, `out\tlg-probe-v2.exe` (renderer v2) and `out\tlg-gpu-capabilities.exe`.
  - The 100 MSYS2 DLLs.
- Signed: 99 files by The Qt Company Oy, 25 by the PSF, and Microsoft's.
- **Bundled DLLs.** `SDL3`, `avcodec/avformat/avutil/swscale/swresample` and `libcrypto-3-x64` are **byte-identical to the same official MSYS2 packages** (sdl3 3.4.18-1, ffmpeg 9.0.2-1, openssl 3.6.5-1, as named in this run's log).
- **Probe imports.** Both probes import WS2_32 for byte-order and `inet_*` only, with no socket, connect, wininet or winhttp. The other imports are `CreateProcessA` (restart), `ShellExecuteW` (ImGui), and `GetThreadContext` and `SuspendThread` (the freeze reporter that dumps game threads after 10 s without a frame).
- **Probe strings.** Only dejavu, imgui and schemas.microsoft.com. The `g.IO` hits are ImGui assert text.

**Frozen launchers**
- App modules in the PYZ include infamous_run, infamous_patches, prepare, link_*, mod_patches, savemanager, userdata, shader_cache, precompile, update_install and `qt.*` (app, backend, releases, updater, updates, report, saves and others). The classic exe has no updater modules.
- Every URL in them is the project's own:
  - api.github.com/repos/HayatoG/iss_pc/releases/latest, and the github.com/HayatoG/iss_pc releases and issues pages;
  - discord.gg/UMkdMYZh9g, buymeacoffee.com/hayatog, github.com/sponsors/HayatoG and youtube.com/@hayatog-dev;
  - a contributor's GitHub profile.

**Shipped scripts.** 35 of the 36 shipped non-binary files are identical to the tag: `scripts\*.py`, `tools\xpps\*`, `patches\iss_builtin_intro.xml`, `gpu_v2\*`, the README and LICENSE. The odd one out is `system_lib\LEIA-ME.txt`, a generated two-line note that says no firmware is needed.
- They prepare and link the eboot and modules, rewrite SSE4A/F16C/MOVBE instructions and red-zone accesses, apply XML patches, back up saves, and build the first-run shader job list from **your** `.xpps` packages into a local SQLite.
- `engine_tables.py` holds enums only; its header says "Nothing here holds game bytes".
- Nothing uses subprocess, sockets, urllib, `exec`, `eval`, ctypes or the registry. `base64` only formats a digest.

**Updater** (`qt/releases.py`, `qt/updater.py`, `update_install.py`)
- The README says the Download button only opens the release page. The code does more: it has tlg's confirm-gated installer.
- **"Check on open" is off by default.** It is one GET to `releases/latest` and sends only a User-Agent.
- Asset URLs must start with `https://github.com/HayatoG/iss_pc/releases/download/`, and redirects must stay HTTPS.
- The size must equal the API's, and the SHA-256 must match SHA256SUMS or the API digest. With neither, it **refuses** ('unverified').
- It asks before downloading, installing and restarting. It then runs the staged launcher with `--apply-update` and keeps a rollback copy.

**Game data:** none shipped. The README states "No game code, files or art are distributed here", and the shipped files bear that out. `archive` stays true.

**What it needs**
- **Dump:** a decrypted PS4 dump folder of **CUSA00223 (US), base 1.00 with update 1.07 merged**, about 33 GB.
- **Version check:** `check_game` refuses any `eboot.bin` whose layout isn't 1.07's (entry `0x61dfd0`, image 133,846,143 bytes). It flags a 1.00 `param.sfo` beside the 1.07 eboot (only a warning, but 1.07 mods then won't apply), and it requires `sce_module/libc.prx` and `libSceFios2.prx`.
- **Firmware:** none.
- **Hashes:** no dump hash is published.
- **Hand-over:** `"inFAMOUS Second Son.exe" --play` with `ISS_GAME_DIR=<folder>`. The variable overrides the saved folder.
- **Files:**
  - Launcher settings: `%APPDATA%\infamous-launcher\settings.json`.
  - Data folder: `ISS_USER_DIR`, else the pointer file `%APPDATA%\inFAMOUS-PC\launcher.json`, else `user\`. It holds `tlg.ini`, `savedata`, backups, `mods`, `dlc` and the shader cache.
  - Logs: `out\logs\run-*.log` and `out\last_run.log`.
- **Hardware:** a Vulkan 1.3 GPU with 6 GB of VRAM recommended. Expect 20–30 FPS on an RTX 2060. RX 580/Polaris crashes on Windows (an experimental workaround exists).

**Couldn't verify:** runtime behaviour, and that the CI-built binaries match source byte-for-byte (the artifacts are gone).

**Mitigations:** leave the update check off and let Sync update it. Optionally firewall the launchers; the probes need no network.

---

## Side note for the existing `tlg` entry

`tlg` preserves `out`. But `out\` is where the archive ships `tlg-probe.exe` and its 100 DLLs (the same layout as iss_pc). Because `overlay()` never overwrites preserved paths that already exist, a Sync update would keep the old probe and DLLs. Consider dropping `out` from tlg's `preserve`: its logs and prepared images aren't in the zip, so they would survive anyway. The `infamous-ss` entry here doesn't preserve `out`.
