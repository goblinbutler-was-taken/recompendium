# Group 43 audit: Radar Wants (nightly run, 2026-12-09)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Mega Man X2 (MMX2 Recomp) | **low-medium** | add (`mmx2`) | snesrecomp port of the USA cartridge by mstan (same design as mmx/smrpg). The zip matches GitHub's digest, Defender found nothing, and there's no update check or telemetry, but it is hand-uploaded and unsigned with no CI run on the tag or attestation, and the build commits in SOURCE.json differ from the tag. The shared launcher asks before downloading a toolchain (hash check not verified). The exe holds recompiled game code and box art ships, so archive: false. |
| Harvest Moon (HarvestMoonSnesDecomp) | **low-medium** | add (`harvestmoon-snes`) | C decompilation of SNES Harvest Moon built and uploaded by GitHub Actions on the tag, no ROM or assets in the zip (but the game's code rewritten in C, so not archived), unsigned and Defender clean, a read-only GitHub update check only when its menu opens with no off switch; young AI-assisted repo, PolyForm Noncommercial. |

---

## mmx2: mstan/MegaManX2Recomp v0.2.4 (Mega Man X2, SNES)

**Verdict: low-medium. Add as `mmx2`.** It isn't in the catalog yet. `mmx` only uses the X2 ROM for an optional weapons mod. The design and author are the same as `mmx`, `smw`, `smetroid` and `smrpg`. It is rated low-medium only because of provenance: the zip was uploaded by hand, it is unsigned, and it has no CI run or attestation. The launcher can also offer a toolchain download, though it asks first.

- **Who:**
  - The author is mstan (Matthew Stanley). The account is from 2013, with 195 public repositories and 236 followers. Mstan also made the `mmx`, `smw`, `smetroid`, `smrpg`, `mmx4`, `mmx5` and `mph` entries.
  - The repository was created 2026-07-27 and last pushed 2026-12-08. It has 58 stars, 2 forks and 119 commits, all by mstan.
  - Licence: PolyForm Noncommercial 1.0.0 (GitHub shows "Other"). `PERMISSIONS.md` adds a grant for donations and advertising, but only while the software stays free.
  - The shipped README has no AI-assisted disclosure. The catalog notes that mstan's sibling ports (`mph`) are part of an AI-assisted project.
- **Releases:**
  - There are eight releases from v0.1.3 (2026-10-03) to v0.2.4 (2026-12-08), none of them prereleases. Every asset was uploaded by hand by `mstan`, not by `github-actions[bot]`.
  - The repository at the tag has no workflow files. The last Actions runs ("Desktop host", which per `docs/SAVE_STATES.md` builds a ROM-free setup host) are from 2026-11-28. No run is on the v0.2.4 tag.
  - `gh attestation verify` returned 404 (no attestation).
  - The zip and exe are unsigned. A `SHA256SUMS` file sits beside the zip.
  - Asset names changed with 0.2.4, from `MegaManX2SNESRecomp-windows-x64-v0.2.2.zip` to `x2-0.2.4-windows-x64.zip`. The asset regex accepts both forms and skips the one-off `snes-unify` x86_64 bundle.
- **Package:** `x2-0.2.4-windows-x64.zip`, 15,105,225 bytes, SHA-256 `99c7daa3…4e29a0d6`, equal to GitHub's digest. It has 84 files and no top-level folder:
  - `MegaManX2SNESRecomp.exe` (39 MB);
  - `SDL3.dll` and `libiconv-2.dll` (MSYS2/MinGW builds, unsigned);
  - `keybinds.ini`, `logging.ini`, `README.md`, `LICENSE` and `SOURCE.json`;
  - `assets\`: fonts, shader presets (HQx, xBRZ, CRT) and UI images, including `img\boxart.tga`;
  - `mods\preloaded\` manifests (Gameplay Diagnostics, Widescreen);
  - `licenses\` for every bundled component.

  Defender found no threats in the main exe. The two DLLs were not scanned.
- **Game code or assets:** the exe holds the ROM's code recompiled ahead of time (generated C from the user's ROM, compiled in). The package also ships the game's box art (`assets\img\boxart.tga`, the `cover` in `title.json`). So `archive: false`. No ROM ships, and the README says nothing ROM-derived is committed to the repository.
- **Network:**
  - The exe imports `WS2_32` (`WSAStartup`). The README ties sockets to a TCP debug server on port 4383 "in the trace build". The engine's sibling `smrpg` uses sockets only to probe a free port. No HTTP library is linked.
  - **Toolchain update (asks first):** the shared recomp-ui launcher can offer "a newer portable cmake/clang pack" from `TechnicallyComputers/retcomm-toolchains`. It gives three choices: Update now (recommended), keep the current install, or use an offline zip. Choose to keep the current install. The release game doesn't need a compiler.
  - The same launcher code has a cover fetch through `curl` or `powershell.exe`. Its trigger and host weren't traced.
  - No env var or flag that turns either of these off was found. The entry sets none.
  - No telemetry was found. Diagnostics stay local ("No upload happens automatically").
  - The exe also has `CreateProcess`/`ShellExecuteW` (relaunch, opening links) and PS1 recomp strings (redumper link) from the shared UI.
  - No admin rights, registry writes or services were found in the strings.
- **Saves and settings:**
  - Everything goes beside the exe: `config.ini`, `keybinds.ini`, `logging.ini`, `rom.cfg`, `mmx2.sfc`, `saves\`, `logs\`, and the Mods page state in `mods\preloaded\state.toml`.
  - Gameplay Diagnostics is on by default. It records inputs and machine checkpoints to `logs\`, up to one hour or 256 MiB per launch, and old sessions are kept until you delete them. `MMX_REPLAY_RECORD=0` turns it off. A read-only install falls back to `%TEMP%\MegaManX2SNESRecomp\logs`.
  - F7 opens save states and F8 opens rewind. States only work with the build that made them.
  - First run: the game's own launcher opens; press Play there. Widescreen is off by default and is turned on from Mods.
- **Dump needed:**
  - Mega Man X2 (USA), SNES, LoROM + Cx4, 1,572,864 bytes headerless.
  - CRC32 `947B0355`, SHA-256 `f3246755…2793a887ed`. The SHA-1 `63707901…` is the one the `mmx` entry already uses for the same cartridge.
  - A copier header is stripped automatically. The game expects `mmx2.sfc` beside the exe, so the entry copies the dump there.
  - No Cx4 firmware is needed: the chip's data ROM is synthesized. An optional `cx4.rom` only cross-checks it.
- **Couldn't verify:**
  - That the hand-built exe matches the tag. `SOURCE.json` names title commit `2c238e38`, engine `72cecbd6` and UI `5faf8cdd`. The v0.2.4 tag points at `2f284a39`, and `framework_pins.txt` pins snesrecomp `07a03f60` and recomp-ui `8e64092d`. The engine and UI sources aren't in this checkout, so the build couldn't be traced or rebuilt.
  - Whether the toolchain download is hash-checked, and what the cover fetch contacts.
  - That `SDL3.dll` and `libiconv-2.dll` equal MSYS2's packages (they did for `smrpg`).
  - The exact saves folder name. It is the engine default in `snesrecomp`, which isn't in this checkout; `saves\` is assumed from the sibling ports.
  - Gameplay.

---

## harvestmoon-snes: RodoLy/HarvestMoonSnesDecomp v1.5.1 (Harvest Moon, SNES)

**Verdict: low-medium. Add as `harvestmoon-snes`.** It isn't in the catalog yet. The only other Harvest Moon is `harvestmoon64`, which is a different game. The release is built in the open by CI, the package is small, and the only network use is a read-only update check. It is not rated low because the repository is seven weeks old, it was made with AI's help, the exe is unsigned, and the update check has no off switch.

- **Who:** RodoLy, an account from 2017-10 with 17 public repositories and 9 followers. The repository was created 2026-10-20 and has 47 stars, 3 forks and 407 commits on `main` (406 by RodoLy, 1 by `claude`). The licence is PolyForm Noncommercial 1.0.0 (GitHub shows "Other"). The README says: "This project was made with the help of AI." The repository used to be RodriLoy/harvestmoonsnesdecomp; the source comment in `native/update.c` and the Android package name `io.github.rodriloy` say so. It is a sister project of RodriLoy/HarvestMoonSNESRecomp and builds on the community disassembly HM-Decomp.
- **Releases:**
  - v1.5.1 (2026-12-09) and v1.5.0 (2026-12-08) are full releases. Each was created by a `Release` run on its tag push, and every asset was uploaded by `github-actions[bot]`. Both runs succeeded.
  - v1.0.0 and the betas are prereleases built by hand-started (`workflow_dispatch`) runs. The v1.0.0 release itself was created by RodoLy, but its assets were uploaded by the bot.
  - `release.yml` cross-builds the Windows exe on Ubuntu with mingw-w64 and strips it. Before building, it fails the run if the tree contains any `.sfc/.smc/.srm/.exe/.dll/.apk` file or generated sources. It writes a `SHA256SUMS.txt` for each release.
  - There is no build attestation: `gh attestation verify` returned 404.
- **Package:** `HarvestMoon-1.5.1-Windows.zip`, 2,551,201 bytes, SHA-256 `f94fd97a…91296512`, which matches GitHub's digest. It has one top-level folder holding:
  - `HarvestMoonNative.exe` (5.9 MB, unsigned, SDL3 linked in);
  - `README.md`/`README.es.md`, `CHANGELOG.md`, `HOW_TO_PLAY.txt`, `LICENSE`;
  - `mods\MODS.md`/`MODS.es.md`;
  - `recomplauncher.json`, a manifest for a different launcher. It was read as data, contains no instructions to us, and is ignored.

  The package has no DLLs and no third-party tools. Defender found no threats in the exe.
- **Game code or assets:** the package has no ROM or graphics. The project says it is all 778 routines of the game rewritten in C, checked byte for byte against the original. So the exe contains the game's logic, reimplemented, plus some data tables (`src/items.c`, `src/events.c` and others). That makes it a decompilation that ships game code, so the entry sets **`archive: false`**. Pictures, text and music are read from your ROM at run time.
- **Network:**
  - **Update check:** `native/update.c` sends one GET over WinHTTP to the fixed address `api.github.com/repos/RodoLy/HarvestMoonSnesDecomp/releases/latest`. It reads only `tag_name` and `html_url` and shows a notice in the game's own launcher. Choosing that notice opens the release page in the browser (`SDL_OpenURL`). It never downloads or runs anything.
  - **When the check runs:** only when the game's launcher screen opens (`launcher_open`). With `--no-launcher` and a valid ROM that screen is skipped at start, so the check happens only if you open the menu in game (Esc / L3).
  - **No off switch:** no env var or flag turns the check off.
  - **Achievements:** the bundled Recomp Achievements library (rcheevos, cJSON) only connects to a local named pipe given in `RL_SESSION`. Recompendium does not set it, so this code does nothing. Its RetroAchievements HTTP code is linked in, but `rl_ra_enable`/`rl_ra_login` are never called.
  - **Other strings:** `CreateProcess`, `ShellExecuteW` and `steam_api64.dll` come from SDL3 (opening URLs and folders, Steam controller support).
  - No telemetry, no registry writes, no services, no admin rights.
- **Saves and settings:** everything stays beside the exe (`SDL_GetBasePath`):
  - `config.ini` (settings, including the remembered ROM path) and `keybinds.ini`;
  - the log `HarvestMoonNative.log`, rewritten each start.

  With `--saves <folder>`, the battery save (`<rom name>.srm`), save states `.st1`–`.st10` and the crop bag's `.bag` go there. The first time, any found beside the ROM are copied over. The entry passes `--saves %GameDir%\saves` and copies the ROM to a fixed name, so the save names stay stable. Mods are IPS/BPS patch folders in `mods\`; the ROM file is never changed.
- **Dump needed:** Harvest Moon (USA) SNES, headerless, 2,097,152 bytes:
  - SHA-1 `a64a5634429a4f5341868a40c220d7be89fda70a` (from `.recomp.json` and the achievements file);
  - CRC32 `f829129e`;
  - SHA-256 `73a3aa87…dc17d4163` (README).

  Europe (CRC32 `d54e1452`) and Japan (Bokujou Monogatari, `d10c3cfa`) also play, but the entry only lists USA. Code-changing mods need the USA ROM. Recompendium copies the ROM to `harvestmoon.sfc` beside the exe, stripping any copier header. That is one of the names the game looks for itself, and the entry also passes it with `--game`. No one-time setup is needed.

**Couldn't verify:**
- that the CI exe is exactly the tagged commit `86a934e0` (no attestation, no rebuild);
- the Europe and Japan SHA-1s (the project gives only CRC32 and SHA-256);
- that `--saves` handles a path containing spaces (the code takes it as one argument, so it should);
- that the in-game update check never fires before the menu is opened (only read in the source, not run);
- gameplay.
