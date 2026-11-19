# Group 12 audit: black, twotowers (Athelas vs Two Towers Recompiled), pgr, pgr2, amped2

All five are original Xbox ports, and all were audited on 2026-10-27. Static analysis only: nothing downloaded was run. Each download went into its own empty folder under `<scratchpad>\audit-<slug>\`, and my own helper scripts sat in a separate folder.

## What applies to all of them

- **Defender.** `MpCmdRun -Scan -ScanType 3 -DisableRemediation` reported "found no threats" for every download folder, both the archives and the extracted files, including the Amped 2 installer's carved payload.
- **Asset digests.** Every downloaded asset's SHA-256 equals the GitHub API `digest`. Athelas and Amped 2 also publish `.sha256`/`SHA256SUMS` files, and those match too.
- **Stars.** The stargazers API returned 404 this session, so I couldn't sample stargazer accounts. Instead I looked at who files issues and PRs, and the activity looks organic everywhere except Amped 2:

  | Repo | Issues + PRs | Distinct authors | Accounts older than a year (first 10 authors) |
  |---|---|---|---|
  | Black | 87 | 62 | 7 of 10 |
  | Athelas | 29 | 20 | 8 of 10 |
  | TooTawers | 12 | 9 | 5 of 10 |
  | PGR2 | 21 | 10 | 7 of 10 |
  | Amped 2 | 0 | 0 | none |

- **Shared runtime.** Black, both PGRs and the three Athelas ports are built on TGP482's [XboxXBE-Recomp](https://github.com/TGP482/XboxXBE-Recomp). Its disc reader takes an **XISO, or a full redump ISO**: it also probes the game partition at `0x18300000`, past the video partition. Its WS2_32 imports implement Xbox system link (XNet), not anything that phones home.
- **Launcher fit.** The launcher identifies an Xbox `.iso` by name only. No entry below carries a `sha1`; the xbe SHA-1s are in the notes.

| Slug | Verdict | Uploader / CI | Signed? | Network | Updater | Entry |
|---|---|---|---|---|---|---|
| black | **Low–medium** (provenance) | TGP482 by hand, no CI | exe unsigned; VS clang/lld and MS runtimes signed | XNet emulation only | none | yes |
| twotowers: Athelas 1.6.1 | **Medium** (provenance) | Shagg88 by hand. CI builds only ROTK Fix | all own binaries unsigned | GitHub version check (on by default), box art from raw.githubusercontent (on click) | asks first, SHA-256 from the same release | no |
| twotowers: TooTawers 1.9.8 | **Low–medium** (provenance) | Gumpolas by hand, no CI; source zip published | unsigned | **none** (no socket/HTTP imports) | none | **yes** (`twotowers`) |
| pgr | Low–medium, but **PAL only** | github-actions[bot], byte-identical to the artifact | unsigned | WinHTTP builder (tools + git) | builds main on request | no (US disc refused) |
| pgr2 | **Low–medium** | github-actions[bot], byte-identical to the artifact | unsigned | WinHTTP builder (tools + git) | builds main on request | yes (see install caveat) |
| amped2 | **Medium** (provenance, footprint) | Nico-D-eu by hand, no CI | unsigned | winget, pip, GitHub links | none (re-run installer) | no |

---

## 1. black: TGP482/BLACK-XBERecomp V2

**Verdict: Low–medium (provenance). Add it.**

**Provenance**
- The owner `TGP482` is a 2025-02 account with 12 repos and 138 followers. TGP482 also wrote XboxXBE-Recomp, which other ports here build on.
- The repo was created 2026-10-03 and has no licence file. Contributors: TGP482 (168 commits) and Joshhhuaaa (2). It has 781 stars and about 29,000 downloads.
- **The asset was uploaded by hand** by TGP482. The repo has no workflows and zero Actions runs.
- The `V2` tag points at `ac615d8d`, committed 2026-10-18 20:53. Yet `BLACK.exe` was linked on **2026-10-19 at 19:30:02Z** and uploaded at 19:31, so the asset was rebuilt and replaced under the same tag about 22 hours later, with no commits in between. The launcher's `installedSha256` catches this kind of replacement.
- The PDB path is `C:\Users\<dev>\source\repos\BLACK-XBERecomp\out\build\release\BLACK.pdb`, so it was built on the developer's own PC.
- Main is 14 commits ahead of V2.

**What ships: no game code**
- The release zip contains:
  - `BLACK.exe` (5.7 MB);
  - the MS runtime DLLs and `d3dcompiler_47.dll`;
  - a `compiler\` folder: `xbe_recomp.exe`, `clang.exe` 22.1.3, `lld-link.exe`, `BLACK.lib` (the import library for BLACK.exe's 333 exports), `config\game.toml` (symbol addresses), `xdk\5849\layout.toml` and freestanding headers.
- On first start, `app/game_code.cpp` runs `xbe_recomp.exe` on your `default.xbe`, compiles the output with `clang.exe`, and links `BLACK.dll` next to the exe with `lld-link.exe`. Each tool runs through `CreateProcessW` with fixed arguments. So the game code is created only on your PC, and `archive` can stay true.

**Signatures**
- `clang.exe` and `lld-link.exe` have valid signatures from **Microsoft 3rd Party Application Component**, meaning they are Visual Studio's bundled LLVM.
- `msvcp140`/`vcruntime140*` (14.51.36247) are signed by Microsoft, and `d3dcompiler_47.dll` by Microsoft Corporation.
- `BLACK.exe` and `xbe_recomp.exe` are unsigned.

**Imports**
- **BLACK.exe:**
  - d3d12, dxgi and D3DCompile;
  - WS2_32 by ordinal, plus `getaddrinfo`;
  - `CreateProcessW` (the compiler steps, and the runtime's title relaunch, which re-runs itself with the same command line);
  - `ShellExecute`, SDL3 statically linked, `MiniDumpWriteDump`, and ADVAPI32 registry reads only.
  - No WinHTTP, WinINet or urlmon.
- **xbe_recomp.exe:** kernel32 and CRT only.

**Strings**
- The only URLs are iryoku.com links in SMAA licence comments.
- The XNet log strings (`xnet: bind/join/peer`) are Xbox system-link emulation.
- A large list of `Windows.Web.Http.*` / `Windows.Networking.Sockets.*` names is a WinRT interface-name table with no matching imports.
- No webhook, pastebin, telegram or Discord strings, and no IPs.

**Dump and handover**
- Release: Black US, title `45410083`.
  - US `default.xbe` SHA-1 is `c5bfed25449c8212d7a976f15246e87ead57713f`. It is embedded in the exe and matches the XboxArchive/hashes redump record.
  - The Europe xbe (`796ad836…`) is patched into the US one by an embedded `europe.patch`.
  - Any other release gets a "most likely crash, start anyway?" prompt.
- `FindGame` looks only in an **`assets` folder beside the exe** (or up to 6 levels above it) for an extracted `default.xbe`, or for any `*.iso`.
- There is no CLI argument, so the entry uses `copyTo: assets\Black.iso`, a one-time copy of several GB.

**Files**
- `black.toml` beside the exe (settings);
- `hdd\` (emulated HDD; saves in `hdd\E\UDATA`);
- `logs\` (including `compile.log`) and `CrashDumps\`;
- `textures\replacement` and `textures\dumps`;
- `compiler\work\` (build intermediates).

**Scripts:** none shipped. The repo's `build.bat`/`release.bat` are developer tools.

**Updater:** none.

**Couldn't verify:** that `BLACK.exe` matches the public source. There is no CI, and the exe was built a day after the tag.

---

## 2. twotowers: two candidates

### 2a. Shagg88/Athelas 1.6.1 (not chosen)

**Verdict: Medium (provenance). Don't add it.**

Nothing hostile was found. The issue is that the binaries of the current release can't be tied to any public source.

**Provenance**
- The owner `Shagg88` was **created 2026-10-16 15:12**, three hours before the repo, and has 2 repos. Contributors: Shagg88 (145 commits) and `claude` (74). MIT licence, 139 stars.
- **The release tags have no source behind them.** Tag `1.6.1` points at commit `bc12bc23`, "Athelas 1.5.1". Main has had no commits since 2026-10-23, yet 1.6.0 and 1.6.1 were published on 10-25 and 10-26.
- The 1.6.1 `Athelas.exe` contains features absent from that source: the cover carousel, and the libretro box-art download (`/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/` on raw.githubusercontent.com). `launcher/src/main.cpp` at the tag has neither.
- `.github/workflows/build.yml` builds only ROTK Fix (mingw i686), and only for `v*` tags. The `Athelas-*.zip` assets are uploaded by hand.
- The ports' PDBs are `C:\Athelas\source\ports\…\out\build\release\*.pdb`, so they were built locally.

**What ships**
- `Athelas.exe`, a 32-bit ImGui launcher.
- Three prebuilt Xbox ports, all on XboxXBE-Recomp: `TT-Xbox\TwoTowers.exe` (13 MB), `ROTK-Xbox\ROTKXbox.exe` and `FOTR-Xbox\FOTRXbox.exe`. They **embed the translated game code**, so an entry would need `archive: false`.
- ROTK Fix for the PC game: proxy `d3d8.dll`/`dinput8.dll`, `ROTKFix.dll`, the ValarBoons mod, and DSOAL.
- DLSS/Streamline, signed by NVIDIA, and FSR, signed by AMD.

**Bundled DLLs**
- `SDL3.dll` (twice) is byte-identical to the official SDL 3.4.18 mingw i686 build.
- DXVK `d3d8.dll`/`d3d9.dll` are byte-identical to official DXVK 3.1.1 x32.
- The DSOAL and OpenAL source zips are present.

**Network and system**
- `Athelas.exe` imports WinHTTP and bcrypt.
- **On by default at every start:** an HTTPS HEAD of `github.com/Shagg88/Athelas/releases/latest`, reading only the redirect's tag. It can be turned off on the About tab.
- **"Update now" (on click):** downloads the zip plus its `.sha256` from the same release, or scrapes "SHA-256" from the release page. It rejects a mismatch, checks paths against `..`, `:` and leading `/`, swaps files via `.old-athelas` with rollback, and restarts. That gives integrity only, with no signature.
- **"Get box art" (on click):** fetches covers from raw.githubusercontent.com.
- Registry writes go only to `HKCU\Software\Wine\AppDefaults\rotk.exe\DllOverrides`, and only under Wine/Proton.
- `runas` is used only to set up ROTK Fix inside Program Files.
- A hidden `cmd /c for … del` deletes the launcher after its own uninstall.
- The ports import WS2_32 (XNet), and their only URLs are schemas.microsoft.com.

**Dump**
- US Xbox release: TT `default.xbe` SHA-1 `3073f7d710dda0274f2f4b7d9ace4fd91bf544f3`; ROTK `6d4080dc…`.
- Accepts an .iso/.xiso or an extracted folder. You pick it in Athelas, which runs nothing in place.

**ROTK tile:** Athelas did not pass, so no `rotk` tile was written. Note that Athelas plays ROTK (Xbox) from its own separate disc. If a later release publishes its source and passes, `rotk` with `"sharesInstall": "twotowers"` would fit, following the pikmin/pikmin2 model.

### 2b. Gumpolas/TooTawersRecomp 1.9.8 (chosen)

**Verdict: Low–medium (provenance). Add it, with `archive: false`.**

**Provenance**
- The owner `Gumpolas` was **created 2026-10-07 01:00, four minutes before the repo**, and has 1 repo. Contributors: Gumpolas 117, Volverine-Dude 40 (co-op), claude 4, The128ReBits 4. 82 stars.
- **Uploaded by hand**, with no workflows and no runs.
- Unlike Athelas, the public tag matches the release timing: tag `1.9.8` points at `43b7c49a` (2026-10-27 04:44Z), and the release went up at 05:11Z.
- Each release also attaches `TwoTowers-Recompiled-v1.9.8-source.zip` (LGPL relink source). The repo carries the generator (`generate.py`, which pins US xbe SHA-256 `ae2d1b53…`) and `xboxrecomp-0.12.0`. It is a different toolkit from XboxXBE-Recomp, an sp00nznet xboxrecomp derivative.

**Binaries**
- `twotowers_recomp.exe` (14 MB, the game) and `The Two Towers Recompiled.exe` (2 MB, its setup launcher) are both unsigned.
- **Neither imports WS2_32, WinHTTP, WinINet or urlmon.** Their only URL is `github.com/llvm/llvm-project.git` in the compiler ident.
- The launcher uses `CreateProcessW` to start the game, or itself after a language change; bcrypt for the xbe hash; and `SHBrowseForFolder`.
- The game uses `CreateProcessA` and Toolhelp (crash handling and relaunch).

**Bundled DLLs**
- `SDL2.dll` is byte-identical to official SDL 2.30.8 win32-x64.
- `dxvk\d3d11.dll`/`dxgi.dll` are byte-identical to official DXVK 3.1.1 x64.

**Game data in the zip**
- The exe embeds translated game code, which the README states.
- `textures_ultra\ui\` holds **612 DDS files (196 MB): the game's own menus, text and HUD, upscaled 4x**. `e3hud\`, `upgpics\` and `upgitems\` hold crops of the game's artwork and ECTS-demo footage.
- That contradicts "no game data" in spirit. It is the main reason for `archive: false`, and a copyright point rather than a security one.

**Scripts:** none in the zip. **Updater:** none.

**Dump and handover**
- **US only.** The launcher checks the xbe and refuses other regions. US `default.xbe` SHA-1 is `3073f7d7…` (it matches Athelas and the redump record).
- Accepts a full redump .iso (it probes offsets `0`, `0x18300000`, `0x0FD90000` and `0x02080000`), an .xiso, or an extracted folder.
- The handover is GUI only, with no CLI arguments:
  - "Install from ISO…" extracts to `game_files\`;
  - "Use extracted folder…" saves `[Paths] game_dir` in `twotowers_recomp.ini`.
- That is why the entry's exePath is the launcher.

**Files:** all portable, beside the exe:
- `twotowers_recomp.ini`;
- saves in `game_files\UDATA`;
- `twotowers_log.txt`, `shadercache\` and `achievements.txt`;
- an optional user-supplied `GLOS69\` texture pack.

**Why this one:** both are hand-built by brand-new single-purpose accounts. TooTawers publishes source that matches its tags and has **no network code at all**. Athelas's current binaries have no public source and include a default-on update check. Athelas does cover more (ROTK and FOTR), so it is worth rechecking once its source catches up.

---

## 3. pgr: hk21x/pgr1-recomp v1.1

**Verdict: Low–medium on security, but no entry: it needs the PAL disc.**

**Provenance**
- The owner `hk21x` is a 2017 account (8 repos). The repo was created 2026-10-22, MIT licence, 42 commits by hk21x.
- The `Launcher` workflow run 40285213722 (tag v1.1) ran on a hosted windows-2022 runner. I downloaded the run's artifact, and its `PGR1Launcher.exe` is **byte-identical** to the release asset (`b207f8f6…`).

**Region**
- `launcher/game.json`, embedded in the exe, lists **only** `4878c3bd…` "PAL (Europe)". `CheckGame` **refuses** any other xbe ("not one this port supports").
- **A US disc won't be accepted.** The README says the NA release "has not been checked yet".

**Mechanism:** the same builder as PGR2 below.

---

## 4. pgr2: hk21x/pgr2-recomp v1.1.0

**Verdict: Low–medium. Add it; see the install caveat.**

**Provenance**
- The repo was created 2026-10-17, with 172 commits by hk21x and no licence file.
- Workflow `Launcher` run 40402964982 (push, tag v1.1.0, commit `991f691c`) ran on hosted windows-2022 and uploaded with `gh release create` as github-actions[bot].
- **The run's artifact (digest `c0768dff…`, printed in the log) contains a `PGR2Launcher.exe` byte-identical to the release asset** (`08687aee…`, 2,195,456 bytes, also in the log).
- The launcher is built from `sdk/launcher` of `hk21x/XboxXBERecomp` (a fork of TGP482's) at the pinned submodule commit `c678ce04`. The release asset holds no game code.

**Binary:** unsigned. Imports are WinHTTP, d3d11/D3DCompile (ImGui), `CreateProcessW` (in a job object), `CreateHardLinkW` and `ShellExecute`. Its URLs:
- the tool URLs on github.com/llvm, Kitware, ninja-build, git-for-windows and GyanD/codexffmpeg (for the optional music conversion);
- `aka.ms/vs/17/release/channel`;
- `raw.githubusercontent.com/hk21x/pgr2-recomp/main/launcher/toolchain.json`;
- `github.com/hk21x/pgr2-recomp.git`;
- the VS Build Tools licence page.

No telemetry, webhooks or unknown hosts.

**What it does (source at `c678ce04`: core/net.cpp, builder.cpp, plan.cpp, game.cpp, win/*)**

1. **Picks your disc.** You choose an ISO or folder. Its `default.xbe` SHA-1 must be one of the four listed:
   - PAL v2 `676895b8…`
   - **NTSC v5 `ec6e902fc167de349f1dc1838a7441dfff932c62`**
   - the two media-patched copies.

   The ISO is **hard-linked** into `PGR2\play\assets` when it is on the same drive, otherwise copied; a folder gets a junction.
2. **Gets the tools.** After you accept Microsoft's licence (`agreed.txt`), it fetches `toolchain.json` from **main on raw.githubusercontent**, or uses the last saved copy or the built-in one.
   - Every tool is downloaded over HTTPS and **SHA-256-checked**: LLVM 19.1.7, CMake 3.31.12, Ninja 1.13.2, MinGit 2.56.0.
   - The MSVC CRT and Windows SDK packages come from the VS channel manifest, with Microsoft's own hashes. The SDK `.msi` files are only *extracted* (`msiexec /a`, no install).
3. **Builds.** `git clone`/`fetch` + `reset --hard origin/main`, then `cmake --preset release` + build, then the result is copied into `PGR2\play`.
4. **Plays and updates.** Play starts `PGR2\play\PGR2.exe`. At startup it runs `git fetch` to show "Update" (notify only); a rebuild only happens when you press it.

**Residual risk**
- What you run is whatever is on **hk21x's main branch at the moment you build**, not a reviewed tag.
- The hashes come from a mutable file on that same branch, so they give integrity, not authenticity.
- It is a trust-the-account model, comparable to an unsigned updater that asks first. The game source is public, so it is auditable at any time.

**Install caveat (launcher)**
- The asset is a **bare `.exe`**. `installer.ts` always runs `tar -xf`, and bsdtar fails on this PE ("Unrecognized archive format").
- So sync can't install it until bare-exe assets are supported. Until then, place the exe in `recomps\pgr2` by hand.

**Files:** under `PGR2\` beside the launcher:
- `play\` (`PGR2.exe`, `pgr2.toml`, `hdd\`, `logs\pgr2.log`, `achievements.toml`);
- `tools\` and `source\`;
- `launcher.log` and `launcher.json`.

**Couldn't verify:** the locally built `PGR2.exe`, which doesn't exist until you build it. I only checked that the source is public.

---

## 5. amped2: Nico-D-eu/RE-Amped2 v0.2.0 (pre-release)

**Verdict: Medium (provenance and system footprint). Don't add it.**

This one got strict scrutiny, as briefed: about 0 stars and 11 downloads. The code I could check is consistent and not hostile, but there are too many unknowns to recommend it.

**Provenance**
- The owner `Nico-D-eu` is a 2025-03 account with 3 repos and **0 followers**.
- The repo was **created 2026-10-25 20:11**, and the pre-release was published **31 minutes later**. It has 101 commits (imported history back to 2026-09-28) by one author, and **zero issues, PRs, stars or forks**.
- Uploaded by hand: no workflows and no runs. `SHA256SUMS.txt` comes from the same uploader.
- The toolkit fork `Nico-D-eu/xboxrecomp` (of sp00nznet/xboxrecomp) was created the same evening.

**The download**
- `RE-Amped2-Setup.exe` is an unsigned .NET Framework 4.8 WinForms installer (imports `mscoree!_CorExeMain`).
- I carved the embedded `payload.zip` (475 entries; manifest `amped2=d6e8156 xboxrecomp=a4b7922`, with no `+modified`) and compared git blob SHA-1s:
  - **all 57 amped2 files match public commit `d6e8156`**;
  - **all 415 xboxrecomp files match public commit `a4b7922`**.
- `tools\xdvdfs.exe` is **byte-identical** to the official xdvdfs v0.8.3 Windows build.
- `tools\bin\unluac.jar` holds only `unluac/*` classes. I didn't compare it to SourceForge.

**What it does**
- It is a wizard that installs nothing itself, but on consent it uses **winget** to install, system-wide:
  - **Visual Studio 2022 Build Tools** (about 3 GB; asks for admin);
  - **Python 3.13** (user scope);
  - **CMake**;
  - **Microsoft OpenJDK 21**.
- It then creates a venv and runs `pip install` with **unpinned** `capstone>=5,<6`, `numpy` and `pillow`.
- It runs its own `regen.ps1` with `-ExecutionPolicy Bypass`, then builds with CMake.
- It writes `HKCU\Software\REAmped2`, creates junctions with `cmd /c mklink /J`, and adds a desktop shortcut.
- The game is compiled into a folder the installer chooses (`C:\Games\RE-Amped2` by default). It is not a zip the launcher can install: the launcher can't extract or update it.
- Its "RE-Amped2 look" pack (`branding/pack/textures/*.dds`) is made "using assets from Amped 2", and the menu mod decompiles the game's Lua.

**Dump:** the USA or Europe/Australia disc as .iso/.xiso (title `0x4D530041`), checked with xdvdfs.

**Why Medium**
- A brand-new, zero-adoption, single-author release from a hand-built installer.
- It installs several system-wide toolchains and pulls unpinned PyPI packages.
- The launcher can't drive it anyway.

Recheck it once it has CI, some history and users.

---

## Overall

- **Add:** black and twotowers (TooTawers). Both are Low–medium on provenance only.
- **Add with care:** pgr2. It is Low–medium because it builds main on demand, and sync can't install its bare `.exe` asset yet.
- **Don't add:**
  - pgr: PAL-only, and the US disc is refused.
  - Athelas: Medium. Its current binaries have no public source.
  - amped2: Medium.
