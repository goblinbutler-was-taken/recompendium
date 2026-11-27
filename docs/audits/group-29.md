# Group 29 audit: Fire Emblem: Fortune's Weave moves to metrist38/fefw-recomp

### fefw-s2: metrist38/fefw-recomp v0.5.0 (continuation of Goldoire/fefw-recomp)

Audited 2026-11-27. Static analysis only: nothing downloaded was run, loaded or installed. The v0.5.0 Windows zip, `fefw-recomp-install.py` and `fefw-recomp-install.desktop` went into a new, empty folder under `<scratchpad>\audit-29\`, with helper scripts in a separate folder. All three equal GitHub's asset digests. The zip was listed with Windows `tar.exe`, and only the exes, DLLs, scripts and configs needed were extracted. Shipped files were compared with the tag's git blobs through `gh api` (CRLF-insensitive). PE imports and strings were read with a read-only stdlib parser (`python -I`), and signatures with `Get-AuthenticodeSignature`. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on the zip found no threats.

**Verdict: low-medium. Re-point `fefw-s2` to this repository, using the proposed entry.** This is the project the catalog already has. The repository holds Goldoire's full history, keeps the same layout, exe names and settings folder, and credits Goldoire in its README. Its provenance is better than the original's: since v0.2.1 every package has been built and uploaded by GitHub Actions from the tagged commit, and every shipped script equals the tag. Three things keep it from Low:
- the launcher and runtime are unsigned;
- the maintainer is a pseudonymous account created on 2026-11-14;
- the network surface has grown since group 18: the game itself now checks for releases, the launcher can download vendor upscaler DLLs, and it has an opt-in crash-report upload to the maintainer's own server.

| | Goldoire/fefw-recomp v0.1.6/0.1.7 (group 18) | metrist38/fefw-recomp v0.5.0 |
|---|---|---|
| Built by | Goldoire by hand (no CI) | GitHub Actions `Release` workflow on the tag commit, GitHub-hosted runners |
| Launcher network | release check (curl) | release check, plus vendor upscaler downloads (SHA-256-pinned, on click) and opt-in crash reports |
| Game network | none | release check (WinHTTP, `api.github.com` only, notify only) |
| Shipped scripts = tag | yes (46 files) | yes (92 files) |
| Game data | none | none |

**Who is behind it.** The project changed hands in three steps:
- **Goldoire** made the original repository, and every release up to v0.2.0. On 2026-11-14 its README said "This will probably be the final update ... Anyone is free to continue the work", and the repository was deleted on 2026-11-15. The account still exists (from 2021).
- **This repository** was created on 2026-11-10 as **aidankinzett's fork**. aidankinzett is the Linux/Proton contributor named in group 18: commits "Linux: build fefw.exe on Linuxâ€¦", "CI: the launcher follows this fork's releases", and "Merge branch 'Goldoire:master'".
- It was then **transferred to `metrist38`**, an account created 2026-11-14 13:50 with 1 repository and no profile details. `repos/aidankinzett/fefw-recomp` redirects to it, with the same repository id. 30 minutes after the account was made, it published v0.2.0, "a mirror of the final update of the original repo".

`metrist38` is not Goldoire. It is most likely aidankinzett under a new pseudonymous identity: the early Linux commits appear twice, with identical trees, once under aidankinzett's address and once under the mail alias now linked to `metrist38`. That is unproven.

**History and community.**
- 901 commits:
  - metrist38: 539
  - stephenjayakar: 115 (ported from his fork)
  - Goldoire: 100
  - moistman7: 33
  - Kompas9: 31
  - `claude`: 30
  - Stellarznith, aidankinzett, XiONDiGiTaL (EmblemWeave) and others: the rest
- **264 commits carry a Claude co-author trailer**, so the project is heavily AI-assisted.
- Goldoire's history is in the repository. For example, `501f7c0` (EmblemWeave's pin) and the "Release 0.1.6" commit are both there, and Goldoire's early commits appear twice (two copies of the history were merged).
- 479 stars, 47 forks, GPL-3.0. The newest 100 issues/PRs have only 10 authors, mostly the maintainer's own PRs. Win64 zips across all releases have about 56,000 downloads.
- The README credits Goldoire, the forks ported in (ObeliskChamber, stephenjayakar, Kompas9), EmblemWeave's settings panels, and nxrecomp / pokopia-recomp as the base.

**Releases.**
- v0.2.0 (2026-11-14) to **v0.5.0 (2026-11-27 09:32)**, all full releases.
- v0.2.0 and v0.3.0 were uploaded by metrist38 by hand; every other version's assets come from `github-actions[bot]`.
- Nine older Linux-only releases are tagged with bare commit hashes (`8bdaca6`, â€¦), and there is a `moved-to-upstream` tag; neither has a Windows zip. The entry pins `releaseTag` to `^v\d+\.\d+\.\d+$` anyway.
- v0.5.0 assets:

| Asset | Bytes | SHA-256 |
|---|---|---|
| `fefw-recomp-0.5.0-win64.zip` | 165,687,575 | `ab814996â€¦0cdd7dae` |
| `fefw-recomp-install.py` (SteamOS) | 42,847 | `c577c38dâ€¦c1766101` |
| `fefw-recomp-install.desktop` (SteamOS) | 1,083 | `9baec4d9â€¦64cde2f5` |

The release also has a Linux tarball, a Decky plugin zip and a symbols zip. Those were not downloaded.

**CI.**
- `.github/workflows/linux-release.yml` ("Release") is started by hand (`workflow_dispatch`).
- Run 45971830753 ran on `master` at `efd4aa6`, which is the `v0.5.0` tag commit ("Release 0.5.0").
  - Its `windows` job (windows-2022) builds `fefw_rt.dll` with LLVM 23.1.5 (SHA-256-pinned) and packs the zip with `make-release.ps1`.
  - Its `linux` job uploaded all six assets at 09:32:36â€“48, seconds before the run ended.
- The run's `win64` artifact is 165,687,743 bytes. That is exactly the release zip plus 168 bytes, the size of the stored-zip wrapper around one file with that name. I did not download the artifact (outside this audit's download scope), so this is a size match, not a byte comparison.
- **Caveat.** The workflow can be dispatched from any branch, `publish` defaults to on, and it re-uploads with `--clobber` to the release named by the version in `tauri.conf.json`. A feature-branch run 9 minutes later (`feat/fsr-fg-cross-family`) did not touch v0.5.0: the asset times are unchanged. But a later branch run could replace a published zip under the same tag. Recompendium would see the SHA-256 change.

**Package contents** (19,992 entries, one top-level folder `fefw-recomp-0.5.0\`):
- `fefw-launcher.exe` (Tauri), `fefw_rt.dll` (the runtime), `renhdrum.dll` (new: HD Rumble);
- `recomplauncher.json` (a manifest for launchers);
- `tools\build` (fefw_build.py, nxrecomp, SDK sources, `fefw_rt.lib`, Zig), `tools\python` (embeddable + 4 wheels), `tools\spirv_harness` (.NET 10 shader translator), `tools\shaders\extract_corpus.py`;
- fonts, locales, licences.
- **No game code or data**, so `archive` stays at its default.

**Checks I ran.**
- **Shipped sources:** all 92 files **equal the v0.5.0 tag**. That covers `fefw_build.py`, `dump_hashes.json`, `nso_unpack.py`, `recomp\nxrecomp\â€¦`, `games\fefw\*`, SDK headers and sources, the zstd copy, `extract_corpus.py`, `recomplauncher.json` and `renhdrum.dll`.
- The two SteamOS installer files equal `installer/` at the tag.
- `tools\build\zig\zig.exe` is **byte-identical to the v0.1.7 install's**. Group 18 checked that Zig 0.17.0 against ziglang.org, and `make-release.ps1` still pins it by SHA-256.
- `tools\python`: python.exe and python313.dll are **PSF-signed** (3.13.17).
  - `make-release.ps1` downloads the embeddable zip without a hash pin, and the wheels by `pip download`. Only capstone is version-pinned (5.0.9); lz4 4.4.5, zbic 1.0.1.post1 and zstandard 0.25.0 are whatever was current.
  - The README says zbic is "installed by pip at setup, not included here". That is out of date: zbic is bundled, and setup installs nothing.
- `renhdrum.dll` (915,456 bytes) **equals the digest of trzz1214/RenHDrum's v0.6.0 release asset** (`1e266ce9â€¦a6026`). The project (Apache-2.0/MIT, 78 stars) is from 2026-10. The DLL imports only kernel32, ntdll and one synch API set.
- Signatures: `fefw-launcher.exe`, `fefw_rt.dll`, `renhdrum.dll`, `zig.exe` and the spirv_harness assemblies are **not signed**.

**Binaries.**
- `fefw-launcher.exe` (4.8 MB): **no network DLLs**. It runs Windows' own `System32\curl.exe` and `tar.exe` (`update.rs` `system_tool`). Registry use is read-only (`RegOpenKeyExW`/`RegQueryValueExW`/`RegGetValueW`). Other notable imports are `CreateProcessW` and `ShellExecuteW`.
  - Its URL strings match the source: `api.github.com/repos/`, the pinned AMD/Intel/NVIDIA URLs, `fefw-reports.metrist38.workers.dev`, and `git.ryujinx.app` (source checkouts only).
  - `uv`, `git`, `cmd.exe /d /c recomp\scripts\build_game.cmd` and `powershell -ExecutionPolicy Bypass` appear only in `run_steps` for a repository checkout. A package takes `run_package_steps`, which runs only the bundled Python, the shader harness and `fefw.exe --prepare-shaders`, with no downloads.
- `fefw_rt.dll` (13 MB): **new: imports WINHTTP** (`WinHttpOpen/Connect/SendRequest/ReadData`). The only host in its strings is `api.github.com`, which matches `runtime/src/diag/update_check.cpp`. It has no Winsock import, no registry writes and no `WriteProcessMemory`. As before, it imports `CreateProcessW`, `ShellExecuteW`, `OpenProcess`, `SetWindowsHookExW` (SDL), Media Foundation and dbghelp.

**Network.**
1. **Launcher release check (each start).** `curl.exe` GET `api.github.com/repos/metrist38/fefw-recomp/releases/latest`. To turn it off, untick the check on the **About** page (`skip_update_check` in `launcher.json`).
2. **Game release check (each start; new).** A background WinHTTP GET to the same URL; it only logs and shows a notice. `[update] check = 0` in `fefw.ini` (F1 > Game) turns it off. The launcher's About switch also writes that key when `fefw.ini` doesn't set it.
3. **Update (on click).** Unchanged in design: curl download, **GitHub's `sha256:` digest required**, `tar.exe`, old files moved to `update\old` with rollback, player files untouched. Integrity only, not authorship; the uploader is now CI.
4. **Upscaler files (on click, after a licence prompt; new).** Downloads, each **SHA-256- and size-pinned** in `fetch.rs`:
   - FSR 3: three DLLs from `GPUOpen-LibrariesAndSDKs/FidelityFX-SDK` tags v2.4.0 / v1.1.4 (raw.githubusercontent.com);
   - XeSS: `libxess.dll` from `intel/xess` v3.0.2;
   - DLSS: four or nine DLLs read by HTTP range requests out of NVIDIA's `Streamline` v2.14.16 release zip.

   They go into `upscalers\fsr|xess|streamline`.
5. **Crash/performance reports (opt-in; new).** After a run with a crash, freeze, non-zero exit or heavy stutter, the launcher uploads a zstd-compressed JSON to **`https://fefw-reports.metrist38.workers.dev`**, a Cloudflare Worker run by the maintainer.
   - It contains the log head and tail, crash files, `fefw.ini` settings, GPU, OS and frame-rate figures.
   - Paths, the user name, host name and Steam IDs are scrubbed, and the exact JSON is kept in `fefw_last_report.json`. Uploads are rate-limited.
   - It is **off unless you accept a one-time prompt** (`send_reports` in `launcher.json`, default false, re-read after each run). Answer No if you don't want data leaving the PC.
6. **Setup:** none in the package.
7. **Linux only (not used here):** Decky plugin, SteamOS installer (unpinned `decky-installer` script, sudo/temporary password), LSFG-VK.

**What it needs (unchanged).** Fire Emblem: Fortune's Weave, program `04007EF01F8AE000`, **update 131072**. `dump_hashes.json` has the same pins as v0.1.7 (main `616e7d90â€¦98e79a`, build ID `db93b012â€¦`). It takes a folder with `exefs\` + `romfs\`, `base\` + `updates\<version>\`, or a `.nup`. No keys. DLC goes in `dlc\<title id>\romfs`. The CPU floor is lower: SSE4.2 + POPCNT, with FMA3 CPUs getting the faster build. It also needs Vulkan 1.3, 16 GB RAM and about 30 GB free.

**Where things live** (beside the launcher): `save\`, `mods\<name>\` (RomFS, exefs patches and **DLL mods, which run with the game's rights**), `fefw.ini`, `controls.ini`, `fefw.log`, `fefw_crash/freeze/fatal.txt`, `fefw_last_report.json`, `fefw.exe`, `build\`, `shader_cache\`, `pipeline_cache.bin`, `pipeline_keys.bin`, `nup_dump\`, `upscalers\`, `update\`. Launcher settings stay in `%APPDATA%\io.github.goldoire.fefw-launcher\launcher.json`: the Tauri identifier is unchanged, so the saved dump folder and switches carry over.

**Upgrading an existing v0.1.7 install.**
- The exe names and folder layout are the same, so an overlay update works.
- Recompendium's `contentRoot` unwraps the top-level folder, and nothing the zip ships collides with player files.
- After the overlay, the only stale package file is one old .NET DAC DLL (`mscordaccore_amd64_amd64_10.0.125.57005.dll`), which is harmless.
- **What breaks:** the new `fefw_rt.dll` won't run the old `fefw.exe`. The game exits with code 3 ("fefw.exe and fefw_rt.dll are from different releases"), and the launcher's `fefw_build.py --check` asks for **Set up**. That means a full re-lift and compile from the dump, an hour or more, with shaders reused. Starting through `fefw-launcher.exe` (the entry's `exePath`) shows this. Saves, settings, mods and shaders are kept.
- `recomplauncher.json` also offers a headless `fefw-launcher.exe --prepare --game <dump>`. The entry doesn't use it: a `setup` with `unless: fefw.exe` would never re-run over an existing build.

**Entry change (fefw-entry.json):**
- `repo` â†’ `metrist38/fefw-recomp`; `discontinued` removed; `releaseTag` `^v\d+\.\d+\.\d+$` added;
- `preserve` gains the new player files;
- `afterUpdate` and `notes` rewritten;
- `exePath`, `asset`, `roms`, `savesDir`, `modsDir` and `configFiles` unchanged.

It validates with `src/shared/schema.ts` (zod 4.6.7, via tsx) on its own and inside the full catalog. A deliberately broken copy was rejected.

**Couldn't verify:**
- that `fefw-launcher.exe` and `fefw_rt.dll` are exactly the compiled tag source (CI provenance and the artifact size match are strong, but no rebuild or artifact download was done);
- what the Cloudflare Worker does with reports;
- whether `metrist38` and aidankinzett are the same person;
- the .NET shader harness against the Ryujinx source;
- gameplay.
