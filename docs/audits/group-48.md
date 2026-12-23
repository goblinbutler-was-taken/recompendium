# Group 48 audit: Radar Wants (nightly run, 2026-12-23)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Star Wars Episode I: The Phantom Menace (OpenPhantom) | **low-medium** | held | MIT, open-source in-memory patch set for the 1999 PC game with opt-in co-op through the project's relay and no update check or telemetry; binaries are hand-uploaded and unsigned with no attestation. Held because the zip only patches a game already installed from the original CD by the GUI installer exe, and the game is sold on neither Steam nor GOG. |

---

## openphantom: OpenPhantom/OpenPhantom v1.0.1-christmas-beta (Star Wars Episode I: The Phantom Menace, PC)

**Verdict: low-medium. Held.** It isn't in the catalog yet. The code looks clean and is open source. The release zip is only a patch: it goes over a copy of the 1999 PC game that is already installed (the folder with `WMAIN.EXE`). The game itself is installed from the original CD by OpenPhantom's GUI installer exe. Recompendium can't do either step, and the game is sold on neither Steam nor GOG, so there is no `%GameInstall%` to patch.

- **Who:** the OpenPhantom organisation, created 2026-08-04, 1 public repository, 2 followers. The repository was created the same day and has 94 stars, 6 forks, 596 commits on `main` (Chip-Biscuit 568, GToffDev 28) and an MIT licence. It has a website (swopenphantom.org) and a Discord. I found no AI-assistance statement in the README.
- **Releases:** two kinds of tag. `v*` tags are the patch zip (`OpenPhantom-patch-<version>.zip`) and `i*` tags are the installer (`OpenPhantom_Installer.exe`, about 42 MB, plus source archives for DSOAL, OpenAL Soft, FFmpeg, x264 and VLC). Releases run from v0.4.3 / i1.4.3 (2026-09-09) to v1.0.1-christmas-beta / i2.0.1-christmas-beta (2026-12-20). The Christmas beta is not marked as a prerelease. Every asset was **uploaded by hand** (Chip-Biscuit or GToffDev), not by GitHub Actions. The `build` workflow builds the 32-bit patch and runs unit tests on pushes to `main`/`develop`, but it doesn't publish anything. There is no attestation (`gh attestation verify` returned 404). Each release has a `SHA256SUMS.txt`.
- **Package:** `OpenPhantom-patch-1.0.1-Christmas-Beta.zip`, 7,630,603 bytes, SHA-256 `8b981220…c1561d3ae`, equal to GitHub's digest. It has 50 files and no top-level folder:
  - `dinput.dll` (the OpenPhantom loader), `engine_fixes.ini`, `characters.ini`;
  - `mods\`: 34 feature DLLs (fixes, multiplayer, a dev overlay and 9 Christmas mods);
  - `ddraw.dll` (the DxWrapper stub), `dxwrapper.dll` and `dxwrapper.ini`. This is DxWrapper 1.8.8600.25 (zlib), stated to be the unaltered upstream build;
  - `tools\`: `openphantom_convert.exe` plus movie-conversion scripts (`.ps1`, `.bat`, `.py`, `.sh`);
  - licence texts and a readme.

  None of the binaries is signed; the readme says so. Defender scanned `tools\openphantom_convert.exe` and found no threats. All binaries are 32-bit, because they load into the 1999 executable.
- **Game code or assets:** none. The patch changes the retail exe in memory and ships no game data. The README and notices say the same. `archive` could stay at its default.
- **Network:**
  - `multiplayer.dll` imports `WS2_32` and `getaddrinfo`. Co-op runs over LAN, or through the project's relay `relay.swopenphantom.org`. To use the relay it makes one HTTPS request (Mbed TLS 4.1.1) to `/mp-relay/v2/key` to fetch the relay's public key, and seals packets with HACL*. This only happens when the player hosts or joins from the in-game menu, or when `NetRole` / `OBI_NET_ROLE` is set. It is off by default (`NetRole=0`).
  - The import list of `ddraw.dll` names `wininet`, `wsock32`, `dplayx` and others. These are the DLLs the DxWrapper stub can stand in for, not network use.
  - `tools\convert_movies.ps1` downloads a pinned FFmpeg 9.0 build from GitHub (GyanD/codexffmpeg) only when the player runs it. It checks the SHA-256 before extracting.
  - I found no update check and no telemetry. `openphantom_convert.exe` starts FFmpeg with `CreateProcessA`. The loader loads every DLL in `mods\`. No `env` setting is needed.
- **Saves and settings:** everything stays in the game folder. Settings are in `engine_fixes.ini` and `dxwrapper.ini`; the readme says to leave these two out of an update to keep them. The log is `engine_fixes.log` next to `WMAIN.EXE`. The game's own saves stay where the 1999 game puts them.
- **Dump needed:** not a console dump. It needs the original *Star Wars Episode I: The Phantom Menace* PC CD (1999). The GUI installer installs it from the disc (with an InstallShield 3 extractor) and adds DSOAL/OpenAL, VLC and FFmpeg. After that the patch zip goes over the folder. The project names no region or disc hash. Recompendium's `roms[]` can't identify a PC CD install, and no store sells the game.
- **What would change the decision:**
  - a portable build that installs the game from a disc image or a chosen folder without the GUI installer;
  - or Recompendium supporting a patch over a non-store PC install that the user points it at;
  - or OpenPhantom's planned new engine (not started yet).

  If that happens, the asset regex is `^OpenPhantom-patch-[0-9.]+(-[A-Za-z-]+)?\.zip$` and the exe is `WMAIN.EXE`.
- **Red flags in project text:** none. Nothing in the README, notes or strings tries to instruct the auditor.

**Couldn't verify:**
- that the hand-uploaded binaries match the tagged source (CI builds them but doesn't publish them);
- that `dxwrapper.dll` / `ddraw.dll` are byte-identical to the upstream DxWrapper 1.8.8600.25 release;
- the installer exe (not downloaded or audited);
- the relay server's behaviour;
- where the game writes its saves;
- gameplay.
