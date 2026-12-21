# Group 47 audit: Radar Wants (nightly run, 2026-12-21)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Enter the Matrix (Enter the Matrix Remastered) | **low-medium** | add (`enterthematrix`) | Two-day-old, Claude-written MIT XBE Recomp port that builds the game code on your PC from your US Rev 1 Xbox xiso with bundled (unsigned) clang/lld, so no game code ships; the zip matches GitHub's digest and Defender found nothing, but it is hand-uploaded and unsigned with no CI or attestation, and it has no updater or telemetry (Winsock is system-link emulation only); archive: false for an uncredited launcher music track. |

---

## enterthematrix: TheRealAfsan/Enter-the-Matrix-Remastered v1.0.2 (Enter the Matrix, Xbox)

**Verdict: low-medium. Add as `enterthematrix`.** It isn't in the catalog yet (no other Enter the Matrix entry). It is an XBE Recomp port that builds the game code on your PC from your own disc, with no updater and no telemetry. The risk comes from provenance: the repository is two days old, every build is uploaded by hand with no CI or attestation, and the bundled clang and lld-link are unsigned.

- **Who:** TheRealAfsan, an account from 2026-04-21 with 3 public repositories and 5 followers. The repository was created 2026-12-19 and has 96 stars, 3 forks, 15 commits and an MIT licence. Of the commits, 13 are credited to an author GitHub can't link to an account (`noreply`), 1 to TheRealAfsan and 1 to jeremybris (a merged fix for discs without the media patch). The README says "Claude Code (by Anthropic) did much of the coding work on this project".
- **Releases:** three releases in two days (v1.0 on 2026-12-19, v1.0.1 and v1.0.2 on 2026-12-21). Every asset was uploaded by hand by `TheRealAfsan`. There are no workflow files and no Actions runs, and `gh attestation verify` returned 404. No SHA256SUMS. v1.0 and v1.0.1 also carry an optional HD texture pack (three parts, about 1.6 GB each, plus a fix zip); the asset regex leaves those out.
- **Package:** `EnterTheMatrixRemastered-v1.0.2-Windows-x64.zip`, 90,181,284 bytes, SHA-256 `fbbe6e4e…fc430a0b`, equal to GitHub's digest. One top folder, `EnterTheMatrixRemastered\`, holds:
  - `EnterTheMatrix.exe` (6.8 MB, unsigned): the runtime, launcher and settings UI;
  - `compiler\`: `xbe_recomp.exe` (unsigned), `clang.exe` and `lld-link.exe` (unsigned, so not the Microsoft-signed Visual Studio builds that `black` ships; version not checked against an official LLVM release), headers, XDK layout files, `config\game.toml`, `EnterTheMatrix.lib`, the LLVM licence and its own VC++ runtime;
  - `dxcompiler.dll` and `dxil.dll` (Microsoft-signed DXC), the VC++ runtime DLLs (Microsoft-signed);
  - `launcher\music.mp3` (3.5 MB), `assets\README.txt`, README, licence and third-party notices;
  - `recomplauncher.json`: a manifest for a different launcher. It is ignored.

  Defender scanned `EnterTheMatrix.exe`, `clang.exe` and `lld-link.exe` one at a time and found no threats. The zip doesn't match the repository's `game\release.bat`: that script packs no `launcher\music.mp3`, `recomplauncher.json` or `README.txt`. The mp3 isn't in the repository at all.
- **Game code or assets:** the zip has no game code. On first start (or with `--prepare`) `EnterTheMatrix.exe` runs `xbe_recomp.exe`, `clang.exe` and `lld-link.exe` (`CreateProcessW` in `game_code.cpp`) to translate `default.xbe` from your disc and build `EnterTheMatrix.dll` beside the exe. Its log goes to `logs\compile.log`. The launcher music has no credit and no source in the repository. It could be the game's soundtrack or a film track, so the entry sets `archive: false`. The README's screenshots are only in the repository, not in the zip.
- **Network:** no update check, no telemetry and no URLs in the exe.
  - `WS2_32`/`getaddrinfo` come from `runtime\xdk\xnet.cpp`. That file emulates Xbox system link (XNet) on Winsock, and the game only uses it in system-link play.
  - To learn its LAN address it `connect`s a UDP socket toward 8.8.8.8:53. That only picks a route and sends no packet.
  - It resolves a join address only if you type one (F10 / `join_ip` in `settings.toml`).
  - Xbox Live calls fail on purpose.
  - The RecompLauncher achievements library (`ETM_USE_RL_ACH`) is a build option and isn't in this build (no strings).
  - `ShellExecuteW` only opens the game folder in Explorer.
  - Nothing to set in `env`.
- **Saves and settings:** everything is beside the exe.
  - Settings: `settings.toml`. The chosen disc path: `game_path.txt`.
  - Saves: the emulated hard disk in `hdd\`. Achievements: `achievements.json`.
  - Logs: `logs\`. Crash dumps: `CrashDumps\`.
  - `shadercache\`. Textures: `textures\` (dumps, and `textures\replacement` for the HD pack).
  - All of these are in `preserve`. No registry writes, no services, no admin.
- **Dump needed:** Enter the Matrix for the original Xbox, **USA Rev 1**, as an xiso (`.iso`, 5,183,766,528 bytes, SHA-1 `b0c5a9feebef7268e97ba7a32a2b3723785be690` per the README). An extracted folder with `default.xbe` also works. The exe checks the xbe's SHA-1 and refuses other releases (title ID 0x49470022 gets "a different release"). It checks all 2,140 disc files against built-in SHA-1s and reads the image in place every run. The entry's one-time setup runs `EnterTheMatrix.exe --prepare --game %ROM%` (the same headless step the project offers other launchers). That step checks the disc, saves its path to `game_path.txt` and builds `EnterTheMatrix.dll`. Play then starts with `--no-launcher`; F1 opens the settings over the game.

**Couldn't verify:**
- that the hand-built `EnterTheMatrix.exe` and `xbe_recomp.exe` match the v1.0.2 source (no CI build to compare);
- where the unsigned `clang.exe` and `lld-link.exe` come from, and their version;
- where `launcher\music.mp3` comes from;
- that `--prepare` finishes cleanly when Recompendium runs it with no console (it prints progress lines to stdout and exits 0 when ready);
- that the README's SHA-1 is of the whole xiso file Recompendium hashes;
- gameplay.
