# Group 44 audit: Radar Wants (nightly run, 2026-12-11)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Captain Toad: Treasure Tracker (SuperTreasure) | **low-medium** | add (`captaintoad`) | Six-day-old MIT Switch recompilation from the Super3D author, on the same runtime. Your 1.4.2 exefs/romfs are rebuilt locally with a bundled Python, clang and shader toolchain, and no game code ships. The zip matches GitHub's digest and Defender found nothing, but it is hand-uploaded and unsigned (no CI or attestation) and likely AI-assisted. Its GitHub self-updater installs only on a click (SHA-256 checked, unsigned) and turns off with SUPERTREASURE_MANAGED; Nextendo online play is opt-in. |

---

## captaintoad: vfjoo888/SuperTreasure v0.1.0 (Captain Toad: Treasure Tracker, Switch)

**Verdict: low-medium. Add as `captaintoad`.** It is new to the catalog: no other Captain Toad entry exists. It is the third port from the author of `sm3dw` (Super3D), on the same runtime and with the same package layout. The code looks clean. The risk comes from provenance: the repository is six days old, has a single author, and its release was built and uploaded by hand.

- **Who:** vfjoo888, an account created 2026-01-04 with 3 public repositories (SuperWonders, Super3D, SuperTreasure) and 17 followers. The repository was created 2026-12-05. It has 55 stars, 1 fork, 67 commits (all by the author) and an MIT licence. The README credits the author's SuperWonders and Super3D and valentderah's totk-pc-recomp. The updater is credited to Savage Wind (MIT). There is no AI disclosure. `docs/nvn/WINDOWS-PORT.md` and `WINDOWS-PLAN.md` read like instructions for a coding agent ("Commit messages carry no AI attribution"), so the work is likely AI-assisted.
- **Releases:** there is one release, v0.1.0 (2026-12-09, not a prerelease). It has a Windows zip, a Linux AppImage and a Linux tar.gz, all uploaded by hand by `vfjoo888`. The repository has no workflows (`.github` holds only issue templates) and no Actions runs. `gh attestation verify` returned 404 (no attestation). The zip has about 376 downloads.
- **Package:** `SuperTreasure-v0.1.0-Windows-x64.zip`, 149,095,381 bytes, SHA-256 `7608aaa2…94953d3`, equal to GitHub's digest. It has one top folder, `SuperTreasure\`, with 6,140 files:
  - `SuperTreasure.exe` (the game; it only plays, and without the built game code it shows a "Game setup required" box) and `SuperTreasure-launcher.exe` (the same runtime, opening the launcher);
  - `libc++.dll`, `libunwind.dll` and `renhdrum.dll` (RenHDrum 0.5.0, DualSense HD rumble; the notices say it is the upstream release, unmodified);
  - `update.ini`, `VERSION`, `supertreasure-manifest.txt` (a size + SHA-256 list of every file) and `recomplauncher.json`, a manifest for a different launcher. It is plain configuration with no instructions, and Recompendium ignores it;
  - `game-build\`: the kit that builds the game from your dump. It holds a private Python 3.12 (python-build-standalone, with capstone 5.0.9, fontTools, lz4 and zstandard), LLVM-MinGW clang 23.1.5 with lld, `translator\spirv_harness.exe` (a self-contained .NET shader translator, from the author's SuperWonders) and `ninja.exe`, plus LunarG-signed `glslc.exe` and `spirv-cross`. It also has the recompiler scripts (`recomp\`, `setup_game.py`, `gamebuild.py`) and headers.

  Only the vcruntime DLLs (Microsoft), `zlib1.dll` (PSF) and the LunarG shader tools are signed. The game exes, Python, clang and capstone are unsigned. Defender scanned `SuperTreasure.exe`, `SuperTreasure-launcher.exe` and `spirv_harness.exe` one at a time and found no threats. A spot check shows the shipped `setup_game.py` and `gamebuild.py` match `tools\` at the tag, line for line.
- **Game code or assets:** none ship. The game code is recompiled on your PC into `data\game\supertreasure_game.dll`, and the shaders are translated into `data\`. The only image in the repository is the project's own icon. The fonts are Noto and Nunito (OFL). So `archive` stays at its default, as for `sm3dw`.
- **Network:**
  - **Self-updater** (`runtime/src/launcher/updates.cpp`, WinHTTP). When the launcher opens, it asks `api.github.com` for the releases of the repository named in `update.ini` (set to vfjoo888/SuperTreasure). It installs only when you click "Update now".
    - The download is accepted only from GitHub hosts. It is checked against GitHub's SHA-256 and then file by file against the manifest. No release key is set (`pubkey=` is empty), so there is no signature check.
    - The install swaps files with a journal so it can roll back. After the update, it relaunches `wonder-launcher.exe`/`wonder.exe` (left over from SuperWonders), a name this package doesn't have.
    - The updater turns itself off when `SUPERTREASURE_MANAGED` is set (or `RECOMPLAUNCHER`). The entry sets `SUPERTREASURE_MANAGED=Recompendium`.
  - **Nextendo online:** a third-party service at `nextendo.network`, used with OAuth PKCE (browser plus a `127.0.0.1:47823` callback) and a session heartbeat. It is off by default (`g_enabled = false`) and starts only when you enable it and sign in from the F1 menu. Its tokens are stored in `data\nextendo.ini`.
  - **Discord Rich Presence:** on by default, over the local named pipe only.
  - No telemetry. The runtime emulates the game's `nn::socket` calls.
  - Other activity: `ShellExecute` opens release notes, the OAuth page and folders. `CreateProcess` runs the build kit and the system `tar.exe`. There are no registry writes, services or admin rights in the runtime source. The registry APIs in `spirv_harness.exe` come from the .NET runtime library.
- **Saves and settings:** everything goes in `data\` beside the exe (`NX_DATA_ROOT`, which the entry sets):
  - saves in `data\user\save`, settings in `data\pc-settings.ini` and the picked folders in `data\launcher.ini`;
  - the log `data\nx.log`, mods in `data\mods`, and the copied RomFS and built game code.

  The launcher also writes a copy of the picked folders to `%LOCALAPPDATA%\SuperTreasure\launcher.ini`. That is the only thing written outside the game folder. The launcher can import `GameData.bin` saves from Eden and Ryujinx.
- **First run:** `SuperTreasure.exe --play` can't set up the game, so the entry's `setup` runs `SuperTreasure-launcher.exe` until `data\game\supertreasure_game.dll` exists. In the launcher, pick the exefs and romfs folders (and the DLC folder, optionally), then press **Set up game files**. It copies the RomFS, translates the shaders and recompiles the code (about 15 minutes, several GB). The DLC (Special Episode, Shifty Shrine) installs from the launcher without a rebuild.
- **Dump needed:** Captain Toad: Treasure Tracker for Switch (title 01009BF0072D4000), as decrypted, extracted `exefs\` and `romfs\` folders of **version 1.4.2**, meaning the base game with the 1.4.2 update applied. NSP/XCI files are not read.
  - The exefs must hold `main`, `sdk` and `main.npdm`. The program ID is checked, and so is `main`'s build ID (`41EAE379C103E9A512CFA931BA400E938B3B7C55` = 1.4.2). Version 1.0.0 (32-bit) is refused.
  - The romfs is checked only for `ShaderData\*.szs` and `SystemData\StageList.szs`.
  - It is one worldwide title, so a US dump fits.

**Couldn't verify:**
- that the hand-built exes and toolchain match the tag (there is no CI build to compare);
- that the unsigned Python, clang, capstone, ninja and `renhdrum.dll` binaries equal their upstream releases (the prepared file list stops after about 1,500 of the 6,140 files, so it has no hashes for the top-level files);
- that game-side sockets stay closed when Nextendo is off;
- gameplay, and whether the first-run setup works with Recompendium's `NX_DATA_ROOT` (nothing was run).
