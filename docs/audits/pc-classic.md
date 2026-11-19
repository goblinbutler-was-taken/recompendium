# PC classics audit: Morrowind (OpenMW), KOTOR 1 and 2, Dark Forces (The Force Engine), Daggerfall Unity, Jedi Academy and Jedi Outcast (OpenJK) (2026-11-04)

Static analysis only. Nothing downloaded was run. Archives were listed and unpacked with Windows `tar.exe`, and the OpenMW NSIS installer with 7-Zip (extraction only). Downloads are in `<scratchpad>\audit-<slug>\`. Imports and strings came from the existing `pe-imports.mjs` and `dino-strings.mjs` helpers. Sources were read from shallow clones (OpenJK, The Force Engine, umo) or through the GitHub/GitLab APIs (OpenMW, Daggerfall Unity, the KOTOR community patches).

None of these games is installed on this PC: no Steam appmanifest or GOG registry key matched. So nothing was checked against a real install. Store ids come from Steam's `appdetails` API and GOG's catalog and `api.gog.com/v2/games` APIs. Several are also hard-coded in the ports themselves: OpenMW looks for GOG `1435828767` and `Steam App 22320`, and TFE for Steam `2292260`/`32400` and GOG `1853348102`/`1421404433`.

| Slug | Verdict | Key findings | Entry |
|---|---|---|---|
| morrowind | **Low** for OpenMW; **Low–medium** for the MOMW tooling | The Windows installer was uploaded by GitHub Actions 5 s before the hosted job finished. OpenMW has no network code. umo's shipped `.py` files are byte-identical to GitLab master, and its CI publishes the SHA-256. Nexus downloads are hash-checked against Nexus' own data. Hosts without a hash are trust-on-first-use. | yes |
| kotor | **Low** (Play runs the stock exe); mods unverified | Play runs `swkotor.exe` and nothing else. K1CP has no GitHub release assets (tags only). Its HoloPatcher `INSTALL.exe` is on DeadlyStream behind a login, so it wasn't downloaded. | yes |
| kotor2 | **Low** (Play runs the stock exe); mods unverified | Same as KOTOR. TSLRCM 1.8.6 comes from Workshop item 485537937 or DeadlyStream. TSLCP 1.6.3 (2026-08-26) requires TSLRCM. | yes |
| darkforces | **Low–medium** (provenance) | Hand-uploaded by luciusDXL (1.22.420) and jerethk (1.30.000 prerelease); no Windows CI; unsigned. **No network imports at all.** SDL2.dll is byte-identical to the official 2.30.6. It auto-detects Remaster and classic installs on Steam and GOG. | yes |
| daggerfall | **Low–medium** (provenance) | Hand-uploaded by maintainer KABoissonneault. The 2025 security re-release carries a Unity-signed patched `UnityPlayer.dll`. No URLs except documentation. Mods can ship C# that DFU compiles and runs. | yes |
| jediacademy | **Low** | Every file in the release zip is **byte-identical to the CI artifact** of the run that published `latest`. The SP exe has no socket imports. It runs from its own folder with `+set fs_cdpath`. | yes |
| jedioutcast | **Low** | Same CI run and same proof. It's a **separate zip** (`OpenJO-windows-x86_64.zip`), so it can't share jediacademy's install. | yes, own install |

Defender (`MpCmdRun -Scan -ScanType 3 -DisableRemediation`): **no threats** on every download and extracted folder. That covers TFE 1.22.420 and 1.30.000 (zips and extracted), the DFU zip and extracted files, the OpenJK and OpenJO zips and extracted files, the OpenMW installer and its extracted payload, `umo-win.zip` and its extracted files, and the MOMW Tools Pack zip and its extracted files.

The entries in `<scratchpad>\entries-pc-classic.json` **validate** against the current `schema.ts` (`store` and `setup` are in it now). The only warnings are the expected "no roms[] spec", plus "no repo/asset" for the two KOTOR tiles.

---

## 1. Morrowind: OpenMW (OpenMW/openmw) + Modding-OpenMW lists

**What it needs**
- The Elder Scrolls III: Morrowind GOTY. Steam **22320**. GOG: the store page is pack `1440163901`, which contains game **`1435828767`**. That inner id is the one GOG Galaxy writes to the registry, and the one OpenMW checks. The English version is needed for most mods.
- OpenMW 0.51.0 (2026-06-19, latest stable; the MOMW lists now require 0.51). 0.52.0 RC1 is a prerelease from 2026-11-01.

**Provenance**
- The project dates from 2009, GPL-3.0, 6.7k stars, 1,160 forks; development happens on GitLab, with GitHub as a mirror plus release CI.
- `release.yml` runs on `openmw-**` tags. It calls `windows.yml` (hosted `windows-2022`), which installs NSIS via choco and pulls prebuilt vcpkg deps from `gitlab.com/OpenMW/openmw-deps`, **checked against a SHA-512 in that manifest**. It then builds with MSVC/Ninja, packages with CPack NSIS, and creates the draft release with `softprops/action-gh-release`.
- `OpenMW-0.51.0-Windows-x64.exe`: 73,331,347 bytes, SHA-256 `56f6ccda…a8f9ce7`, which matches GitHub's digest.
  - Uploader: `github-actions[bot]`, at 2026-06-05 01:23:20.
  - Run 26988396744 (tag commit `f4bec414`): the Windows job on GitHub-hosted `windows-2022` completed at 01:23:25.
  - The run's artifacts have since expired, so there is no byte comparison. The timing and uploader still tie the file to that hosted run.
  - The Linux tarballs were uploaded by maintainer Capostrophic, not the bot. That doesn't matter here.
- **Unsigned** NSIS installer, `requireAdministrator` manifest. 12 of 118 PE files inside are signed: the Qt DLLs (The Qt Company) and `redist\vc_redist.x64.exe` (Microsoft, 14.44.35211).

**What the installer does** (CPack defaults read from `CMakeLists.txt`, payload listed with 7-Zip)
- It asks for admin and installs to `$PROGRAMFILES64\OpenMW 0.51.0` unless `/D=` is given.
- It runs the bundled VC++ x64 redistributable, adds Start-menu shortcuts and an HKLM uninstall entry, and offers "Run openmw-launcher.exe" on the finish page.
- Payload (507 files):
  - `openmw.exe`, `openmw-launcher.exe`, `openmw-wizard.exe`, `openmw-cs.exe`;
  - the tools: `openmw-iniimporter`, `openmw-essimporter`, `openmw-navmeshtool`, `bsatool`, `esmtool`;
  - OSG, Qt6, FFmpeg, ICU, SDL2, OpenAL and LuaJIT DLLs, plus `resources\`.
- No Bethesda data is included.
- It **never writes to the Morrowind folder**. OpenMW reads `Data Files` in place. User files go to `Documents\My Games\OpenMW`: `openmw.cfg`, `settings.cfg`, `saves\`, `openmw.log`, `launcher.cfg`.

**Binaries**
- `openmw.exe` imports OpenAL, FFmpeg, SDL2, OpenGL, MyGUI, lua51, ICU, `SHGetKnownFolderPath` and `CreateProcessW` (its crash catcher re-launches itself). **No ws2_32, wininet or winhttp.**
- Its only URLs are the GitLab issue tracker and readthedocs. The launcher and wizard add only SVG namespaces and docs links.
- The wizard reads the registry (`RegOpenKeyExW`/`RegQueryValueExW`) to find installs (`components/files/windowspath.cpp`):
  - `HKLM\SOFTWARE\Bethesda Softworks\Morrowind\Installed Path`;
  - `HKLM\SOFTWARE\GOG.com\Games\1435828767`;
  - `HKLM\…\Uninstall\Steam App 22320\InstallLocation`.
- Lua mods run in OpenMW's sandboxed Lua API, which has no `io`/`os`.

**Exe: `openmw-launcher.exe` vs `openmw.exe`**
- Use the launcher. On its first start (no data in `openmw.cfg`) it runs the wizard. The wizard finds the Steam or GOG install, imports `Morrowind.ini` with `openmw-iniimporter`, and writes the content list.
- The launcher is also where data directories and plugin order are shown, and the MOMW configurator expects it.
- `openmw.exe` could be Play once everything is configured: it skips the launcher and reads `openmw.cfg` directly. But it has no first-run path, so the launcher is the safer default.

**Recommended mod lists** (modding-openmw.com/lists)
- **I Heart Vanilla** (24 mods): vanilla plus fixes and QoL.
- **I Heart Vanilla: Director's Cut** (38): adds Tamriel Rebuilt and related mods.
- **Graphics Overhaul** (380): the big visual list; tens of GB, mostly from Nexus.
- Others: Just Good Morrowind (84), Just Beautiful Morrowind (120), Morrowind Starter Pack (115), Expanded Vanilla (459), Total Overhaul (630), Starwind: Modded (77).

**How MOMW installs them (umo + MOMW Tools Pack).** The site's Windows automatic guide, verbatim commands:
1. Download the MOMW Tools Pack (`gitlab.com/api/v4/projects/modding-openmw%2Fmomw-tools-pack/jobs/artifacts/master/raw/momw-tools-pack-windows.zip?job=make`) and extract it, e.g. to `C:\games\momw-tools-pack-windows`. Create `C:\OpenMWMods`; the site advises against Documents, Program Files or the Steam library.
2. `.\umo.exe setup`. This authorises umo for your **Nexus API key** in the browser (the key is stored in umo's `config.json`), and asks for the mod-list and cache folders.
3. `.\umo.exe install --sync i-heart-vanilla`. Without Nexus Premium, a browser tab opens per file and you click "Slow download".
4. `.\momw-configurator.exe config --verbose --run-navmeshtool --run-validator i-heart-vanilla`. It asks for `openmw-iniimporter.exe`, `openmw-navmeshtool.exe` and `Morrowind.ini`, then writes the load order and data paths into `openmw.cfg` and the required settings into `settings.cfg`.

**umo audit** (gitlab.com/modding-openmw/umo, GPL-3.0, created 2024-06, active: last commit 2026-11-02, 7 forks)
- **Distribution.** There are no tagged releases since 0.5 (2024-11). The download link is the **rolling GitLab CI artifact of master**, `umo-win.zip` from job `build_win`, which runs on GitLab SaaS Windows runners.
  - CI pins the CPython nupkg by SHA-256, `pip install`s umo, builds a Rust launcher, and publishes `umo-win.zip.sha256sum.txt`.
  - My download (50,094,693 bytes, SHA-256 `7b1c10ff…3f74d`) **matches the CI-published hash**.
- **Contents.**
  - The PSF-signed embeddable `python.exe`, `pythonw.exe` and `python312.dll`;
  - an unsigned Rust `umo.exe` and pip console-script stubs;
  - site-packages: pycurl, requests-style helpers, pydantic, rich, typer, bs4, pycryptodomex (for MEGA), wand and plyer;
  - umo's own `.py` sources. Its metadata says `umo-0.11.3.post1.dev7+g4e1cf57e6`. **All 47 umo `.py` files are byte-identical to `src/` at commit `4e1cf57`**, the current master. So the logic is plain, readable Python.
- **The README admits** the Windows binary "will sometimes be flagged as some kind of malware" (umo issue #49). Defender found nothing here.
- **Downloads** (`dl.py`, `handlers.py`):
  - **Nexus.** It uses the API key. Premium accounts get direct links; free accounts go through `nxm://` links from the browser. Files are checked against the **SHA-256 from Nexus' virus-scan data**. For files too large for that, it does an **MD5 lookup through the Nexus API**, and the file is deleted if no match is found.
  - **GitLab packages.** It uses the package's `file_sha256`.
  - **MOMW-hosted files.** It uses `.sha256sum.txt`/`.sha512sum.txt` sidecars when present.
  - **GitHub archives** (by commit or release), Google Drive, MEGA, tamriel-rebuilt.org and baturin.org: **no published hash**. The first download's SHA-256 is recorded in umo's cache and later downloads are compared with it (trust on first use).
  - HTML responses are rejected.
  - The mod list, with its URLs and post-install actions, comes from `modding-openmw.com`. The actions are a fixed set: extract, move, delete, and `tes3cmd clean` (from the tools pack). It never runs anything a mod ships.
- **System changes.** `umo setup` writes `HKCU\Software\Classes\nxm` and `…\momw`, the protocol handlers pointing at umo. That's per-user, but a standing change: remove those keys to undo.
- **No self-updater and no telemetry** in the source. The only hard-coded hosts are modding-openmw.com (with a `--beta` switch to beta.modding-openmw.com), the GitLab/GitHub APIs, Nexus, and the mirrors named above.
- **The tools pack** (`momw-tools-pack-windows.zip`, the rolling CI artifact of job `make`): 107,258,983 bytes, SHA-256 `f3b22619…31c7e3`.
  - It contains umo (the **umo `.py` sources are byte-identical to tag `0.11.3`**, and `umo.exe` is identical to the one in `umo-win.zip`), `momw-configurator.exe`, `openmw-validator.exe`, `delta_plugin.exe`, `s3lightfixes.exe`, `gocoverify-windows-amd64.exe`, `merged_lands.exe`, `tes3cmd.exe` (a packed Perl script), `wraithguard-toolkit.exe` (39 MB) and `7zmo.exe` with `7z.dll`.
  - **Every exe except the Python runtime is unsigned.** These tools **run on your PC** during configuration (the configurator, validator, delta_plugin, s3lightfixes, merged_lands, tes3cmd).
  - I didn't compare them against their sources. `momw-configurator.exe` imports only kernel32, user32, comctl32, advapi32 (token and SID lookups) and gdi32; any networking would be statically linked, so the imports alone don't rule it out.
  - **Defender: no threats**, on the zip and the extracted files.

**Tamriel Rebuilt**
- Since Aug 2026 (TR 26.08 "Poison Song") it's on GOG as a **free one-click add-on**: pack `1080870817`, game `1942758597`. GOG's release is OpenMW-based and bundles a few QoL mods, and it needs the GOG Morrowind.
- For Steam owners, use the Director's Cut list (umo fetches it from tamriel-rebuilt.org) or Nexus mod 42145.
- I didn't check how GOG's package lays out OpenMW, and the launcher entry doesn't cover it.

**Launcher entry**
- `repo` is `OpenMW/openmw`, with `asset` `^OpenMW-[0-9.]+-Windows-x64\.exe$`. That rejects `-RC1` names and the macOS/Linux files. The bare `.exe` is installed as itself, because bsdtar can't read NSIS.
- **`setup`** is `%SystemRoot%\System32\cmd.exe /d /c for %I in (%GameDir%\OpenMW-*-Windows-x64.exe) do %I /D=%GameDir%\OpenMW`, with `unless` `OpenMW\openmw-launcher.exe`.
  - `cmd.exe` is used because Node can't `CreateProcess` a `requireAdministrator` exe (ERROR_ELEVATION_REQUIRED). cmd falls back to ShellExecute, which shows the UAC prompt.
  - The `for` loop is used because the installer's file name carries the version.
  - Each token is a separate argument with no quotes, so this assumes the launcher root has **no spaces**.
  - `%I` has no closing `%`, so the launcher's `expandEnv` leaves it alone.
  - `/D=` presets the folder in the normal, visible installer.
- Play is then `OpenMW\openmw-launcher.exe`. `afterUpdate` explains the manual re-install: delete the older installers and `openmw-launcher.exe`, then press Play.
- `archive` stays true: the installer holds no game data.
- **Undo:** uninstall "OpenMW 0.51.0" from Add/Remove Programs (or delete `recomps\morrowind\OpenMW`) and delete `Documents\My Games\OpenMW`. Morrowind itself is never modified. If the tools were used, also remove the umo HKCU protocol keys and `C:\OpenMWMods`.

## 2. KOTOR 1 and KOTOR 2: community patches

**What they need**
- KOTOR: Steam **32370**, GOG **1207666283**. KOTOR II: Steam **208580**, GOG **1421404581**.
- K2 on Steam defaults to the Aspyr build, and has a `legacypc` beta branch with the pre-Aspyr exe. TSLRCM is said to work with Aspyr (user reports, not official). Some newer add-ons (e.g. Schematic Lightsaber Mod 2024) say they target `legacypc`.

**The patches**
- **K1 Community Patch** (KOTORCommunityPatches/K1_Community_Patch). The repo dates from 2019, maintained by DarthParametric (1,127 commits) and JCarter426, last push 2026-05.
  - GitHub has **tags only** (v1.10.0 is the newest; the README says v1.11.0 is "TBA"). It holds `Source/` and `tslpatchdata/`, but **no installer exe and no release assets**.
  - The installable build is on DeadlyStream file 1258: **v1.10.1** (hotfix), 84.95 MB. Since 1.10.0 its `INSTALL.exe` is **HoloPatcher**, not TSLPatcher.
  - It's English only, incompatible with K1R, and uses module injection.
- **TSL Community Patch** (KOTORCommunityPatches/TSL_Community_Patch): **v1.6.3**, 2026-08-26, tags only on GitHub. DeadlyStream file 1280 states that TSLRCM is **required**.
- **TSLRCM 1.8.6**: considered finished. Two ways to get it:
  - **Steam Workshop item 485537937**. Its own readme says to use the Workshop only if you use no other mods.
  - **The manual DeadlyStream/ModDB package**, which has its own installer. Its readme says "DO NOT INSTALL INTO THE OVERRIDE FOLDER".
- **HoloPatcher/PyKotor.** Open source: OpenKotOR/PyKotor, formerly OldRepublicDevs and NickHugi.
  - The recent patcher tags (v1.80, v1.70-beta1) are **prereleases with no assets**. The 1.60 betas' assets were CI-uploaded; v1.52 was hand-uploaded.
  - So there's **no stable GitHub asset the launcher could use as `repo`/`asset`** for HoloPatcher or the patches.

**Safest install order**
- **K1:**
  1. Clean install (Verify, empty `Override`).
  2. Extract K1CP fully and run `INSTALL.exe` against the game folder.
  3. Install other mods afterwards, in a curated build's order (kotor.neocities.org), always with each mod's own installer.
  4. Exception: mods that hard-overwrite 2DA, TLK or MOD files go before K1CP.
- **K2:**
  1. Clean install, and unsubscribe from Workshop mods.
  2. TSLRCM 1.8.6 (manual).
  3. M4-78EP 1.5 (optional).
  4. TSLCP.
  5. The rest, in the build's order.
- Both: if the game is under Program Files, move it to another Steam library first (K1CP's page says so).
- **Undo:** neither patcher can reliably roll back; HoloPatcher's uninstall works only for the last mod installed. Keep `saves\`, delete the folder and reinstall.

**What I couldn't audit.** DeadlyStream serves the file pages to guests, but the download link didn't appear without signing in. I didn't create an account, so **the actual `INSTALL.exe` binaries (HoloPatcher builds) and TSLRCM's installer were not downloaded, hashed, scanned or compared with PyKotor's source.**

**What the launcher can automate.** Only Play: `%GameInstall%\swkotor.exe` / `%GameInstall%\swkotor2.exe`, with `swkotor.ini`/`swkotor2.ini` as config files, `saves\` and `Override\`. The notes give the install order. The launcher downloads and runs nothing third-party, so the entries themselves are **Low**. The mods are user-run installers from DeadlyStream, which I'd rate Low–medium (long-standing community authors; binaries unverified).

## 3. Star Wars: Dark Forces: The Force Engine (TheForceEngine/TheForceEngine)

The repo moved from `luciusDXL/TheForceEngine` to the org; GitHub redirects.

**What it needs**
- Dark Forces data, either:
  - **the Remaster**: Steam **2292260**, GOG game **1853348102** (pack 1801749856);
  - **or the classic DOS release**: Steam **32400** (`dark forces\Game\`), GOG **1421404433** (no longer sold standalone).
- Outlaws isn't playable yet.

**How it finds the data** (`TFE_Settings/settings.cpp`, `gameSourceData.h`, `windows/registry.cpp`)
- Search order:
  1. `<exe dir>\Games\Dark Forces\`;
  2. the **Remaster on Steam**: `HKCU\Software\Valve\Steam\SteamPath`, then `libraryfolders.vdf`, then `appmanifest_2292260.acf`, then `common\Star Wars Dark Forces Remaster\` (also tries a variant with ™ in the folder name);
  3. the **Remaster on GOG**: `HKLM\Software\Wow6432Node\GOG.com\Games\1853348102`;
  4. the **classic** on Steam (32400) and GOG (1421404433);
  5. hard-coded C:/D: paths.
- Each candidate must contain `DARK.GOB`. The registry is only read.
- Otherwise: Settings, then Game, then Browse.
- The result is saved as `sourcePath` in `Documents\TheForceEngine\settings.ini`. The Remaster's own save folder (`Saved Games\Nightdive Studios\Dark Forces Remaster`) is read for its assets.
- There's no command-line data path (the options are `-gDARK`/`--game dark`, `-fullscreen`, `-nosound`, `-skip_load_delay`, replay flags), so the entry relies on auto-detection.

**Provenance**
- Founder luciusDXL, 2,419 commits, account from 2015. Contributors: jerethk 58, mlauss2 48, ifeldshteyn 37, kevinfoley 24. 1.2k stars, 95 forks; 10 distinct authors in the last 40 issues/PRs.
- The only workflow is `ubuntu-gcc.yml`; Windows is commented out. **Every Windows zip is hand-built and hand-uploaded**:
  - **v1.22.420** (2025-09-10, the latest non-prerelease) by luciusDXL: 10,561,878 bytes, SHA-256 `30ee44b2…4eac`, which matches the digest.
  - **v.1.30.000** (2026-11-03, prerelease) by jerethk: 17,444,447 bytes, `0c8ae8d7…a18d`, which matches.
- All PEs are unsigned. The bundled DLLs are byte-identical to the copies committed in the repo:
  - **SDL2.dll is byte-identical to the official SDL2-2.30.6-win32-x64.zip**;
  - SDL2_image.dll (2.6.3) is an MSVC build that **doesn't match** the official mingw release, but its imports are clean (SDL2, CRT and kernel32 only);
  - 1.30 adds the ogg/theora/vorbis DLLs for the Remaster's OGV cutscenes. Their imports are CRT only.

**Binaries**
- `TheForceEngine.exe` imports SDL2, SDL2_image, winmm MIDI, imm32, `RegOpenKeyExA`/`RegQueryValueExA`, `SHBrowseForFolder`, and `ShellExecuteA`/`ExA`.
- **No winsock, wininet or winhttp at all.**
- Strings: `df-21.net` (editor wiki), a tenforums.com link about Controlled Folder Access, `gog.com` and the Steam paths.
- `ShellExecute` is used to open folders and URLs from menus (logs, screenshots, mods, replays, links in docs). The level editor's "test in DOS" launches a user-configured exe.
- No updater and no telemetry.

**Install flow and files.** A portable zip. It writes `Documents\TheForceEngine\` (`settings.ini`, `Saves\Dark Forces\`, `Screenshots\`, log) and creates `C:\ProgramData\TheForceEngine\`. A `settings.ini` next to the exe would switch it to portable mode; the zip ships none. Mods are zips or folders in `<exe>\Mods`, `C:\ProgramData\TheForceEngine\Mods`, or `<game>\Mods`. The game folder isn't written. **Undo:** delete the launcher folder and those two folders.

**Entry**
- `repo` + `asset` `^TheForceEngine-v[0-9.]+\.zip$`; this excludes the `-PDB-` zips.
- `store` is the Remaster. The note says to switch to 32400 for the classic edition.
- `prerelease: false`, so 1.22.420. The note explains when to use 1.30.000.
- `modsDir` is `%ProgramData%\TheForceEngine\Mods`, so updates never collide with the `Mods\TFE\AdjustableHud` the zip ships.

## 4. Daggerfall: Daggerfall Unity (Interkarma/daggerfall-unity)

**What it needs.** Daggerfall's DOS data, free on both stores: Steam **1812390**, GOG **1435829353**.

**Provenance**
- MIT license, created 2015, 3.6k stars, 436 forks; 18 distinct authors in the last 40 issues/PRs. Interkarma (Gavin Clayton) handed releases to **KABoissonneault** (2013 account, 71 repos), who uploads them by hand. There's no `.github/workflows` (Unity builds).
- Current release: **v1.1.1-cve-2025** (2025-10-05).
  - `dfu_windows_64bit-v1.1.1.zip`: 50,240,819 bytes, SHA-256 `b4eb2620…64bd`, which matches the digest.
  - The release notes say that only `UnityPlayer.dll` was replaced, for Unity's Sept-2025 security advisory (the command-line library-loading flaw); the rest is DFU 1.1.1 from 2024-05.
  - `UnityPlayer.dll` (2019.4.40.16762411) has a **valid Authenticode signature from Unity Technologies SF**, timestamped 2025 by DigiCert. `UnityCrashHandler64.exe` and `mono-2.0-bdwgc.dll` are signed by Unity Technologies ApS.
  - `DaggerfallUnity.exe` (Unity's stub), `Assembly-CSharp.dll` and `lib_burst_generated.dll` are unsigned.

**Binaries**
- `Assembly-CSharp.dll` contains one URL, a dfworkshop.net docs link, and no update or telemetry endpoint.
- It contains Mono's `CompileAssemblyFrom*`: DFU compiles mods' C# sources at runtime with the bundled `mcs.dll`. **A mod's scripts run with full user rights.**
- The bundled Managed set is Unity/Mono's stock set (`Mono.WebBrowser`, `Novell.Directory.Ldap` and so on come with the Mono profile, not with DFU).
- Original-game text such as `StreamingAssets\BIOGs\*.TXT` ships in the public repo too. Daggerfall itself is Bethesda freeware, so the zip stays archivable.

**Data path setting**
- There's no auto-detection. On first run, `DaggerfallUnitySetupGameWizard` makes you browse to the folder containing **ARENA2** and validates it (textures, models, blocks, maps, sounds, woods, videos).
- The choice is saved as `[Daggerfall] MyDaggerfallPath` in `%USERPROFILE%\AppData\LocalLow\Daggerfall Workshop\Daggerfall Unity\settings.ini`, which also holds saves, keybinds and `Player.log`.
- Steam's data is at `…\steamapps\common\The Elder Scrolls II Daggerfall\DF\DAGGER` (several guides agree). I didn't confirm the GOG folder layout.
- An empty `Portable.txt` next to the exe moves everything to `PortableAppdata\` and stores the path relative to the exe.
- **Avoid GOG's "Daggerfall Unity – GOG Cut"**: the DFU wiki calls it out of date, pre-modded and unsupported. Its settings.ini must be deleted when you switch.

**Recommended mods** (all on Nexus Mods, no checksums; `.dfmod` files go in `DaggerfallUnity_Data\StreamingAssets\Mods`)
- **DREAM** (lead King of Worms): the audio-visual remaster (HD textures, sprites, the Daggerfall Remastered Music Project and cleaned sounds), in modules, at nexusmods.com/daggerfallunity/mods/5. Its **DREAM-MCP** compatibility patch is mods/911.
- **World of Daggerfall**: the original is archived as mods/181 (re-uploaded March 2026, "don't expect updates"); development continues as the "World of Daggerfall Project" on Nexus. I didn't confirm the current project's page or id.
- Mods can contain scripts (see above), so these are code from their authors.

**Undo:** delete the launcher folder and `AppData\LocalLow\Daggerfall Workshop\Daggerfall Unity`. The game folder is never written.

## 5. Jedi Academy and Jedi Outcast: OpenJK (JACoders/OpenJK)

**What they need.** JA: Steam **6020**, GOG **1428935726**. JO: Steam **6030**, GOG **1428935917**. Plus the VC++ 2015–2022 x64 runtime: the release zips exclude `msvcp*`, `vcruntime*` and `concrt*`, whereas the CI artifacts include them.

**The rolling "latest" release**
- `build.yml`'s `create-latest` job (ubuntu-22.04) runs on pushes to master. It downloads the matrix builds' artifacts (Windows on hosted `windows-2022`), 7-Zips them, and recreates release `latest` through `marvinpinto/action-automatic-releases` (pinned to commit `d68defdd`). Each push gives a new `published_at`, so the launcher sees updates.
- Current: 2026-09-29, from commit `260c59c2`, run 36547383676.
  - `OpenJK-windows-x86_64.zip`: 7,064,516 bytes, `a8872720…e385`.
  - `OpenJO-windows-x86_64.zip`: 2,282,795 bytes, `ba4379dc…c7ad`.
  - Both were uploaded by `github-actions[bot]` and match GitHub's digests.
- I downloaded that run's `OpenJK-windows-x86_64-Release-Non-Portable` and `OpenJO-…` artifacts. **All 16 files of the OpenJK zip and all 6 of the OpenJO zip are byte-identical to them.** The extra MSVC runtime DLLs in the artifacts are Microsoft-signed.
- The org has existed since 2013: 2.3k stars, 745 forks, 30 distinct authors in the last 40 issues/PRs; leads Ensiform, Razish and Xycaleth.
- `v0.0.0` (2023) is an old prerelease and is ignored.

**Binaries**
- `openjk_sp.x86_64.exe` and `openjo_sp.x86_64.exe` import SDL2, winmm, kernel32 file APIs, `SHGetFolderPathA` and `GetUserNameA`. **No sockets.** Strings: only the zlib copyright URL.
- `openjk.x86_64.exe` (JA multiplayer) has the usual Quake 3 networking: WSOCK32, `master.jkhub.org` and `masterjk3.ravensoft.com` for the server browser, and a MOTD request to `update.jkhub.org`. These are text messages, not code updates.
- `EaxMan.dll` and `OpenAL32.dll` are the 32-bit Creative/OpenAL DLLs committed in the repo since the source release. Their hashes match the repo copies. A 64-bit process can't load them, and the x64 build doesn't link the internal OpenAL (`UseInternalOpenAL` defaults off on x64), so they're inert. `EaxMan.dll` has registry write imports, but it never loads here.
- There is no updater.

**Which exes go where**
- The README says to extract into `<game>\GameData\` and run the exe there. That works, but it writes into the Steam folder.
- **The entry instead keeps OpenJK in `recomps\jediacademy` and passes `+set fs_cdpath "%GameInstall%\GameData"`.** From the source:
  - `fs_basepath` defaults to the current directory (`Sys_DefaultInstallPath`), which is the launcher folder.
  - `fs_cdpath` is added as the lowest-priority search path for `base\` (`FS_AddGameDirectory(fs_cdpath, BASEGAME)`), so `assets0-3.pk3` are read from Steam.
  - `Sys_LoadSPGameDll` searches homepath, basepath and cdpath under `fs_game`, `base`, `OpenJK` and the root, so it finds `OpenJK\jagamex86_64.dll` (JO: `OpenJK\jospgamex86_64.dll`) under basepath. The Steam folder's 32-bit `jagamex86.dll` has a different name and isn't picked up.
  - Renderers (`rdsp-vanilla_x86_64.dll`, `rdjosp-vanilla_x86_64.dll`) load from the exe folder (`Sys_LoadDll`).
  - fs_basepath alone wouldn't work: the SP game DLL isn't searched in the exe folder, only under the base/cd/home paths.
- Writes go to `fs_homepath` = `Documents\My Games\OpenJK` (JO: `OpenJO`): `base\openjk_sp.cfg` (JO `openjo_sp.cfg`), `base\saves\`, screenshots and logs. Mods (`.pk3`) go in that `base\` folder.
- **Two tiles, two installs.**
  - The launcher installs one asset per game, and `sharesInstall` tiles skip sync.
  - The JA zip has no `openjo_sp`, so `jedioutcast` gets its own `recomps\jedioutcast` with `asset` `^OpenJO-windows-x86_64\.zip$` from the same release.
  - Making them share would need either a launcher change (several assets per game) or copying OpenJO in by hand.
- **Undo:** delete the launcher folders and the `My Games\OpenJK`/`OpenJO` folders. The game folders are never touched.

---

## Couldn't verify

- **Nothing was launched**, and none of these games is installed here. So these are read from source but untested:
  - the OpenJK `fs_cdpath` layout;
  - the OpenMW `cmd.exe` for-loop setup, including the UAC fallback and whether cmd waits for the elevated installer;
  - first-run detection in TFE, OpenMW and DFU;
  - the launcher's exe fingerprinting for OpenMW, whose exe only appears after setup. It may show up as an "external build" after the installer runs.
- **OpenMW 0.51.0's CI artifacts have expired.** The installer is tied to the hosted run by uploader and timing only, not bytes.
- **The MOMW Tools Pack's own tools** (momw-configurator, openmw-validator, delta_plugin, s3lightfixes, gocoverify, merged_lands, tes3cmd, wraithguard-toolkit, 7zmo) weren't compared against their sources or CI logs. Only umo was traced to source. The pack was listed, hashed and scanned (clean).
- **The K1CP, TSLCP, TSLRCM and M4-78EP installers.** DeadlyStream showed no guest download link, so they weren't downloaded and their bundled HoloPatcher builds weren't checked.
- **The GOG folder layouts** for Daggerfall (where ARENA2 sits), Jedi Academy and Jedi Outcast (assumed `GameData\`, as on Steam), and GOG's Tamriel Rebuilt/OpenMW package.
- **KOTOR II Aspyr save and ini locations** (`saves\`, `cloudsaves\`, `swkotor2.ini` in the game folder) are from memory of the Aspyr layout.
- **The current World of Daggerfall Project page and id**, and the DREAM file sizes.
- **The Steam Workshop TSLRCM version** (1.8.5 vs 1.8.6).
