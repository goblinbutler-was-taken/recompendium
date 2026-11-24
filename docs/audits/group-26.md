# Group 26 audit: packaging changes (NX2navi, Snap Recomp)

Re-audited 2026-11-24 after both projects changed how they package their Windows release. nx2navi-s2: medium, marked discontinued (merged into Triforce). newsnap: low-medium, updated to the self-contained SnapRecomp.exe.

## Part: Group 26 audit: packaging changes (NX2navi, Snap Recomp)

Audited 2026-11-24. Static analysis only: nothing downloaded was run, loaded or installed. Downloads went into new folders under `<scratchpad>\audit-26\<slug>\`; they were hashed, listed, extracted with Windows `tar.exe` (the Snap payload after carving it out of the exe with a read-only script), parsed with read-only scripts (PE imports and strings with `pefile`, file and tag comparisons with `gh api`), and the Ed25519 signature was checked with Node's `crypto`. `MpCmdRun -Scan -ScanType 3 -DisableRemediation` found no threats in either folder.

Both projects were audited at an older version than the one installed (NX2navi v0.7.1, group 18; Snap Recomp v1.0.0, group 20); the nightly sync then installed NX2navi v0.9.2 and Snap Recomp v1.2.0 without a re-audit. This part covers what changed up to the new releases, focused on install, update, download and network code.

| Slug | Installed | Latest | Verdict | New packaging | Entry |
|---|---|---|---|---|---|
| nx2navi-s2 | v0.9.2 (`NX2navi-Setup-0.9.2.exe`) | v0.12.0 (2026-11-15) | **Medium** as an update (the handover code alone is low; it leads to an unaudited, self-updating installer with no hash checks) | not a build at all: a 3.3 MB launcher-update zip that turns NX2navi's launcher into a door to **Triforce**, a different project | mark **discontinued**, stay on v0.9.2 |
| newsnap | v1.2.0 (`SnapRecomp-Builder-v1.2.0-win-x64.zip`) | v1.4.0 (2026-11-21) | **Lowâ€“medium** (unchanged) | one `SnapRecomp.exe`: native setup stub + zip payload (builder, python.org Python, NSTool); setup until built, then a launcher for the build; portable | rewritten: exe, setup step, portable saves, renamed repo |

---

### 1. nx2navi-s2: tangerineturtle1/NX2navi v0.12.0

**Verdict: medium as an update; don't take it. Mark the entry discontinued and keep v0.9.2.** NX2navi has ended: "NX2navi and Triforce have merged and go on as Triforce" (the README, 2026-11-16). v0.12.0 is not a game release. Its five Python files are small, standard-library only, equal the tag and are careful (it checks the Triforce Setup it carries against a pinned SHA-256 and changes nothing of NX2navi). What it does is replace NX2navi's launcher with a window whose main button starts **Triforce Setup**: unsigned, not CI-built, from a different author on a self-hosted Forgejo, where every release is a prerelease. On start it updates itself and downloads about 280 MB of "Triforce tools" **with no hash or signature check I could find**. Triforce would need its own audit before being offered.

**Releases.** v0.9.2 (2026-11-12) was followed by v0.10.0, v0.10.1 (uploaded by **epicmeme546**, a contributor, not the owner), the previews 0.10.2-rc1/3/4 and 0.11.0-rc4, then **v0.12.0** (2026-11-15 04:53, full release, uploaded by tangerineturtle1). Its only assets: `NX2navi-app-0.12.0.zip` (3,333,988 bytes, SHA-256 `45c9c50dâ€¦4fb57e1793`) and `NX2navi-update.json` (773 bytes, `b96bceccâ€¦a96bf5`). Both equal GitHub's digests and the hash in the manifest. There is **no Setup exe and no runtime zip**, so it can't install anything new: it only works as an update for a launcher that is already installed. Tag `v0.12.0` = commit `62cc3b1` ("Add release 0.12.0, the handover of installed launchers to Triforce"), which adds only `handover/` and release notes.

**What's in it** (22 files): `launcher\start.pyw`, `handover.py`, `cli.py`, `selftest.py`, `NOTICE.txt`, `VERSION`, art PNGs, and `launcher\triforce\TriforceSetup.exe` with `setup.json`. **All five text files equal `handover/bridge/` at the tag** (CRLF aside). The tag deliberately does not hold the art, the Setup exe or the zip (`handover/README.md`, "In the repository").
- `start.pyw` keeps the stub's rollback contract: if the window fails to start it exits with code 86 and `NX2navi.exe` goes back to `app\previous.txt`.
- `handover.py`: **Get Triforce** starts the installed Triforce Setup (HKCU `...\Uninstall\Triforce` or `%LOCALAPPDATA%\Programs\Triforce`), else copies the bundled one to `%TEMP%\TriforceSetup\` and starts it after checking its size and SHA-256 against `setup.json`. **Play NX2navi** starts an `ocarina.exe` that is already built (`game_dir` from `data\launcher.json`, else `<launcher>\game`). It never writes `launcher.json`, the game folder or the saves. `--uninstall` removes what the old launcher's uninstall removed, and deletes the game folder only after a second, separate Yes.
- **Update behaviour changed (worse).** `check_in_background` asks `api.github.com/repos/tangerineturtle1/NX2navi/releases?per_page=20` **once an hour**. When it finds a newer version with an `NX2navi-update.json`, it **downloads and stages it with no question asked**, and the stub starts it next time. Only `auto_check: false` (Check for Updates at Start) stops this; **`auto_install` (Install Updates Automatically) is ignored**. Downloads are https only, size and SHA-256 come from the same hand-uploaded manifest, zip paths are checked, and nothing is signed. The README says this on purpose: "Whoever publishes NX2navi's releases can so replace this window" on every PC. And releases have come from two accounts.
- `TriforceSetup.exe` (635,904 bytes, SHA-256 `59fba57aâ€¦66e7eb2e`). It is **byte-identical to the v0.3.6 file on git.triforceproject.com** (I downloaded it separately and compared), but it is **not Authenticode-signed**. It is a .NET Framework WPF app (imports only `mscoree`), "GPL-3.0-or-later", product Triforce v0.3.6. Its strings show:
  - an update check against `https://triforceproject.com/api/v1/repos/triforce/downloads/releases?limit=1` (Forgejo API; the newest release, prereleases included);
  - the Setup updating itself ("Setup updated to â€¦"), and a "Triforce-Tools.zip" download ("264 MB, once. Updates come the same way");
  - an optional NVIDIA DLSS download after a licence prompt, `cmd.exe`, and an HKCU uninstall entry.
  - It references **no hashing or signature type at all** (no `System.Security.Cryptography`, no SHA): only `HttpClient` and `ZipFile.ExtractToFile`. So its downloads appear to rely on TLS alone. It also has a `HOOKSHOT_NO_UPDATE_CHECK` switch.
- Triforce itself: releases by `dafiremanzzzzz`; source repo `git.triforceproject.com/triforce/source`, created 2026-11-14 (0 stars). The current release is v0.7.1 (2026-11-23), with a 39.7 MB `TriforceSetup.exe` and `Triforce-Tools*.zip` of about 288 MB. All prereleases.

**Changes v0.7.1 â†’ v0.9.2 (installed, never audited).** The launcher's network code barely moved: `feed.py` only gained rate-limit wording, and the 0.7.1 toolchain pins, `winsys.py` and `settings.py` defaults are the same apart from cosmetic additions. The new modules are local only: `mods.py` unpacks mods with tar, `steam.py` writes Steam shortcuts and can restart Steam when you ask, `gameart.py` builds art with the local clang and dav1d. `auto_check` and `auto_install` still default to True.

**Entry change (entries-patch.json):** `discontinued` set, so sync stops asking upstream and keeps v0.9.2. `notes` and `afterUpdate` rewritten. `asset` unchanged: it still names the archived v0.9.2 setup. If you'd rather drop the tile, removing the entry loses nothing either.

**Couldn't verify:** Triforce at all (not in scope: a new project that needs its own audit); whether Triforce Setup checks its downloads in some way the strings don't show (no decompiler used).

---

### 2. newsnap: finalpantasy/new-pokemon-snap-recomp v1.4.0

**Verdict: lowâ€“medium, as before. Update it, using the steps below.** The packaging is now one self-contained setup-plus-launcher exe. Its Ed25519 signature checks against the **same public key** the v1.0.0â€“v1.2.0 builders shipped (`eea49256â€¦da9b18`). The exe equals GitHub's digest. The setup stub matches its tagged source. All shipped scripts equal the tag. The two bundled third-party pieces (Python, NSTool) are byte-identical to upstream. The tool pins did not change. What keeps it from Low is unchanged: hand-built, no CI, not code-signed, and the runtime is prebuilt objects plus a .NET shader translator that can't be tied to the source.

**Releases.** v1.2.0 (2026-11-17) shipped the builder zip **and** a first `SnapRecompSetup.exe`. v1.3.0 (2026-11-18) and **v1.4.0 (2026-11-21 14:59)** ship only `SnapRecomp.exe` and `SnapRecomp.exe.sig`. v1.4.0: 64,182,921 bytes, SHA-256 `a5380a68â€¦b57e1bbd` = GitHub's digest; `.sig` 287 bytes. Tag `v1.4.0` = `3a0c18c`. There are 139 commits since v1.2.0, all by finalpantasy, 125 with an AI co-author trailer. **The repository was renamed** to `finalpantasy/new-pokemon-snap-recomp` (the old name redirects). It has no workflows. It has been **GPL-3.0 since v1.2.0** (MIT up to v1.1.0).

**What SnapRecomp.exe is.** It is a **self-contained builder/installer that becomes the game's launcher**. It doesn't install system-wide and doesn't download the game.
- The PE is a 426,496-byte native stub (clang/lld, MSVC CRT, GUI subsystem). After it come a 63.7 MB zip and a 16-byte trailer (size + `SNPSET01`), as `builder/release_setup.py` builds it.
- The stub's imports are kernel32, user32, gdi32, gdiplus, shell32, ole32, comctl32 and comdlg32. **It has no network DLL** and no registry writes. 91 of its 116 long UTF-16 strings appear verbatim in `setup/setup_main.cpp` at the tag; the rest are CRT strings and two built-up strings.
- On start it unpacks the payload with Windows `tar.exe` into `<exe folder>\setup\app\1.4.0\`. Then:
  - while no build exists, it is the setup wizard, driving `python -I builder\snap_builder.py setup â€¦` with the bundled Python;
  - **once `work\out\SnapRecomp.exe` and its `config.json` exist next to it, it starts that build with the same arguments** (in a job object, waiting for it). `--setup` forces the wizard, and `--repair` re-runs it with the saved choices.
- **Portable:** setup, tools, cache, game data and work all go in the exe's folder (`snapbuild/paths.py`). Only an unwritable folder falls back to `%LOCALAPPDATA%\SnapRecomp\setup`. Shortcuts are off unless ticked, and no "Apps" entry is made.
- Payload (558 files, 150 MB):
  - `builder\`, `recomp\`, `scripts\`: **all 78 files equal the v1.4.0 tag** (CRLF aside).
  - `python\`: python.org **3.14.6 embeddable**. All 32 binaries are validly PSF- or Microsoft-signed and byte-identical to the pinned copy already pinned by v1.2.0. Only `python314._pth` differs: no `site-packages`.
  - `offline\nstool-v1.9.2-win_x64.zip`: **byte-identical to jakcron/nstool's v1.9.2 release** (downloaded and compared) and to the pin.
  - `prebuilt\`: SDL3.dll is the same as v1.2.0's (the official 3.4.20). The 160 `.obj` (154 changed, 6 new: aim, evprobe, hotfn, hdfx, motionaa, retarget) **can't be tied to the source**. `shader_harness\`: only `ShaderHarness.exe/.dll` changed.
  - No game data.

**Does it still build from the user's dump?** Yes, on the PC, from your files. The wizard takes either:
- a folder with the extracted `main`, `sdk` and `romfs` (found up to a few levels deep, so `â€¦\New Pokemon Snap 2.0.1` with `exefs\` and `romfs\` works; the game reads the RomFS in place); or
- the base NSP/XCI plus the 2.0.1 update with **your `prod.keys`**. These it unpacks with the bundled NSTool into `<root>\game\`; the keys are read in place and only key names are inspected (`gamesrc.inspect_keys`). This path came in with 1.1/1.2's setup.

`versions.json` (build IDs, code hashes, RomFS listing) is unchanged since v1.2.0.

**Toolchains: downloaded, and pinned.** The pins in `versions.json` are identical to v1.2.0's:
- LLVM 23.1.5, Ghidra 12.1.2, SwitchLoader 1.6.1, Temurin 21.0.9 and xwin 0.10.0, all from their official GitHub releases;
- NSTool 1.9.2, python.org 3.14.6 and the PyPI wheels.

How they are fetched:
- `fetch.py` streams each file over https only, checks the SHA-256 and size, and refuses unsafe archive paths.
- **Change:** the wizard now gives one consent for all of it (`downloads_ok: true, accept_ms_license: true` once you go ahead), not the old per-file terminal prompts.
- Without Visual Studio Build Tools, setup runs xwin to fetch Microsoft's CRT and SDK from Microsoft's servers. Those files are checked by xwin against Microsoft's manifest; the project pins only xwin itself.
- A tool that has no `.installed\<key>-<sha12>` marker is unpacked again from a hash-matching archive in `<tools>\downloads`, and **that archive is then deleted** (`ensure_tool`).
- The tools folder is `SNAP_TOOLS_DIR`, else `<root>\tools`, else an old `%LOCALAPPDATA%\SnapRecomp\tools`.

**What the .sig verifies, and against which key.**
- The `.sig` is JSON `{format:1, version:"1.4.0", sha256, size, signature}`.
- The signature is Ed25519 over `"snaprecomp-release-v1\n1.4.0\n<sha256>\n64182921\n"` (`update.py signed_message`).
- I verified it with Node's crypto against `builder\update_pubkey.txt` = `eea49256252aec6716f926a04bf162f6ba5a78796b7eb2d77bb4faf80bda9b18`. That key is the same in the v1.2.0 builder and in the new payload. **The signature is valid**, and the sha256 and size in it match the file.
- It proves the exe came from the holder of the key that signed the earlier releases. It says nothing about what the code does.

**Updater (changed).**
- It still uses GitHub only (`api.github.com`, `github.com`, `*.githubusercontent.com`), with a generic User-Agent, no token, https only and redirects checked. URLs follow the rename. Stable is the default channel; Testing is opt-in.
- It now accepts a `SnapRecomp.exe` release: it checks the signature, refuses downgrades, and unpacks the payload into `work\updates\versions\<v>`.
- It backs up saves (newest 3), rebuilds, swaps `out\` only after the checks pass, and **replaces the exe you start** (`SNAP_TOP_EXE`; the running one is renamed to `.old`).
- The 1.2.0 updater can't read one-exe releases, so a built 1.2.0 launcher won't offer this update.
- The daily check is unchanged (24 h, notify only).

**Game network: unchanged in kind.** WinHTTP appears only in `host_launcher_upscalers.obj` (vendor upscalers after licence acceptance, pinned). ws2_32 appears only in `ui_ui_extras.obj` (localhost gallery). Discord presence uses a local pipe only and stays idle without an app id (`SNAP_DISCORD_APP_ID`). No new network imports or URLs appear in the 154 changed objects.

**Saves.**
- A one-exe build is portable: `pipeline.promote` writes `work\out\portable.txt` after the switch. From then on the game keeps `APPDATA`/`LOCALAPPDATA` in `work\out\portable_data\Roaming|Local`.
- On the first portable start, `host/portable.cpp snap_portable_adopt` **copies** `%APPDATA%\SnapRecomp` (minus shader caches and backups) into `portable_data\Roaming\SnapRecomp`. It does this only if that folder doesn't exist yet, and **leaves the original untouched**.
- Later rebuilds move `portable_data` across with renames.
- As seen from here, `%APPDATA%\SnapRecomp` doesn't exist, so there seem to be no saves yet. If you have played, copy that folder somewhere first anyway.

**Entry change (entries-patch.json):**
- `repo` (renamed), `asset` `^SnapRecomp\.exe$`;
- `exePath` and `fingerprintPath` `SnapRecomp.exe` (the top exe is what the game's updater replaces, and it equals the release file, so self-updates are recognised);
- `env.SNAP_TOOLS_DIR` = `%RecompsRoot%\..\data\snaprecomp\tools`;
- `setup` = `SnapRecomp.exe --setup` unless `work\out\portable.txt`;
- portable `savesDir`/`modsDir`/`logsDir`, `configFiles` plus `setup\settings.json`, new `afterUpdate` and `notes`.
- `preserve: ["work"]`, `releaseTag` and `roms` are unchanged.

The merged entries and the whole library validate with `src/shared/schema.ts` (zod 4.6.7, via tsx). A deliberately broken patch was rejected, which shows the check works.

**Couldn't verify:** the prebuilt objects and shader harness against the source (no reproducible build); that the stub binary is exactly the compiled tagged source (strings and imports match); the wizard's behaviour when run over an existing 1.2.0 `work\` folder (read from the code, not run); gameplay.

