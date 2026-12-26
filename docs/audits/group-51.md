# Group 51 audit: Radar Wants (nightly run, 2026-12-26)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Secret of Mana (Secret of Mana Remastered) | **low-medium** | add (`secretofmana`) | Same author and Builder model as aladdin: a 5-day-old CC0 repo whose hand-uploaded, unsigned release (digest matches, no CI or attestation) builds the native game from your US ROM; LAN play opens UDP only on Host/Join, no update check or telemetry; the exe carries reconstructed game code and a hi-res title painting, so archive is off. |

---

## secretofmana: jeff-strutb/secretofmana v1.2 (Secret of Mana, SNES)

**Verdict: low-medium. Add as `secretofmana`.** It isn't in the catalog yet (no other Secret of Mana entry). It comes from the same author and works the same way as `aladdin` (Aladdin Remastered): a Builder turns your own US ROM into a native game on the nativeshvc engine. The code looks clean. The risk comes from how new it is, the hand-built releases, and a title picture built into the exe.

- **Who:**
  - jeff-strutb (Strut B, LLC), an account from 2022-06 with 18 public repositories and 22 followers. The same author made `aladdin`, which is already in the catalog.
  - The repository was created 2026-12-21. It has 93 stars, 6 forks, 37 commits on `main`, all by the author, and a CC0 licence for the author's own tools.
  - The README says the whole decompilation (about 3,850 routines in each version) was "started and completed December 21, 2026". That pace almost certainly means heavy AI help.
  - There is no AI disclosure. The project's commit hooks and `PLAN.md` actually forbid any tool or AI attribution ("no tool, vendor or workflow vocabulary, no credit trailers").
- **Releases:**
  - One release, v1.2 (2026-12-24, not a prerelease). It has a Windows zip, a macOS zip and a Linux AppImage.
  - Every asset was uploaded by hand by `jeff-strutb`. There are no GitHub Actions runs and no workflows. `gh attestation verify` found no attestation (HTTP 404).
  - The builder README says releases are built on the author's Mac (`builder/build.sh`, with Windows cross-compiled) and published by `release.sh`.
  - The Windows zip has about 340 downloads.
- **Package:**
  - The asset is `SecretOfManaBuilder-1.2-Windows.zip`, 4,063,293 bytes, SHA-256 `294d721e…6aed81c1`, equal to GitHub's digest.
  - It has one top folder, `Secret of Mana Builder\`, holding:
    - `SecretOfManaBuilder.exe` (the Builder, 0.9 MB);
    - `game\windows\secretofmana.exe` (the game without its data, 5.7 MB) and `README.txt`;
    - `game\android.apk` (an unsigned game package; the Builder adds the data and signs it only when you build for Android).
  - Neither exe is signed, and there are no DLLs. Defender scanned both exes one at a time and found no threats.
  - `builder/check_payload.py` checks that the release contains no ROM bytes.
- **Game code or assets:**
  - `secretofmana.exe` is typed C rewritten from the decompiled game code, so it ships a reconstruction of Square's code.
  - The exe also has a high-resolution "painting" of the title scene built in (`native/som/pictures/title.jpg`, built in by `cmake/pictures.cmake`). It is clearly a redrawn or upscaled version of the cartridge's own title art. Its origin isn't stated. `DEPARTURES.md` and `VIEW.md` say openly that it is there, so it doesn't contradict the README's claim that no cartridge data ships, but it is game-derived art.
  - The ROM data itself is converted from your file at build time into `game.dat`.
  - Because of the reconstructed code and the title art, the entry sets `archive: false`.
- **Network:**
  - The Builder imports no socket or HTTP DLLs. It has `CreateProcessW` (used only by the macOS/iOS signing steps in the source) and `ShellExecuteW` (to open the finished game or its folder when you press the button on the result page). It writes no registry keys and installs no services.
  - The game imports `WS2_32` and `IPHLPAPI` for its LAN multiplayer (`NETWORK.md`): UDP on port 41640 to 41643. A socket opens only when you pick **Host** in the pause menu or **Join Game** on the first menu (`session_host`/`session_search` in `src/net/session.c`). Windows Firewall asks the host once.
  - There is no update check, no telemetry and no URL in either exe. Nothing to set in `env`.
- **Saves and settings:**
  - Saved games, settings and `quick.sav` go to `Secret of Mana\save\` inside the game folder. A rebuild moves that folder into the new build.
  - The Builder writes a `.secret-of-mana-builder` marker next to the game, and only replaces a build that has this marker.
  - An Android build (not used here) would keep a signing key in `%APPDATA%\Secret of Mana Builder\`.
  - First run: `SecretOfManaBuilder.exe --rom <ROM> --dest <game folder> --build` checks the ROM by MD5, converts the data, makes the New Game + pictures and writes `Secret of Mana\` (`secretofmana.exe`, `game.dat`). It asks before it replaces an earlier build.
  - The game needs 64-bit Windows 10 with Direct3D 12. The engine strings also mention D3D11 and Vulkan.
- **Dump needed:**
  - Secret of Mana (USA), SNES, 2,097,152 bytes with no copier header, SHA-1 `8133041a363e3cc68cedef40b49b6d20d03c505d` (MD5 `10a89419…`). A file with a 512-byte copier header is accepted.
  - Seiken Densetsu 2 (Japan) is optional and only adds Japanese text. The entry hands over only the US ROM.
- **Couldn't verify:**
  - That the hand-built exes match tag `v1.2` (commit `dc38624f`). There is no CI build to compare against, and the clone is shallow.
  - The nativeshvc engine source. It lives in a separate repository (`jeff-strutb/nativeshvc`) that wasn't in this folder, so the socket code and any fallback save location (`aladdin`'s engine falls back to `%APPDATA%`) were judged only from the import table and this repository's calls into the engine.
  - Where the title painting comes from.
  - Gameplay. The README itself says the game hasn't been played through by hand.
