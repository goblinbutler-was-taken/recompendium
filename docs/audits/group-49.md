# Group 49 audit: Radar Wants (nightly run, 2026-12-23)

Automated static audit: a script downloaded each release (digest-checked), Defender-scanned the main exes one at a time and dumped their strings; the auditor read those facts and the source with no shell or web access. Nothing downloaded was run. Entries were added only after deterministic checks and the app's schema check.

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| MOTHER 3 (Mother3Recomp) | **low-medium** | held | gbarecomp static recompilation of the Japan-only GBA MOTHER 3, needing the Japanese ROM (or the English fan-translation v1.3 ROM) plus a GBA BIOS, so no US dump exists; hand-built unsigned releases from a two-month-old account, the exe embeds recompiled game code from a private corpus, Defender clean, with a debug TCP server and a shared toolchain-update string that couldn't be traced. |

---

## mother3: josiahg2502-glitch/Mother3Recomp v1.0.8 (MOTHER 3, GBA)

**Verdict: low-medium. Held.** MOTHER 3 was only released in Japan, so there is no US dump. The port needs the Japanese cartridge (A3UJ), either as it is or with the English fan translation v1.3 applied. The owner keeps US dumps only. Nothing in the package looks harmful. It is not low because the account and repo are new, the releases are built and uploaded by hand, the exe can't be rebuilt from the public source, and some network-related strings couldn't be traced to source. If it is added later, the slug would be `mother3`. It isn't in the catalog under any port.

- **Who:** josiahg2502-glitch, an account created 2026-10-09 with 18 public repos and 51 followers. The repository was created two days later, on 2026-10-11. It has 141 stars, 5 forks and 117 commits on `master` (105 by the owner, 12 by `savemosca`). The last push was 2026-10-29, but PRs kept running CI until 2026-12-09. GitHub shows the licence as "Other". The `LICENSE` file is the PolyForm Noncommercial 1.0.0 licence of gbarecomp (copyright Matthew Stanley), the same file as `Licenses/gbarecomp-LICENSE.txt`. The project has no AI-assisted disclosure. It is built on mstan's gbarecomp and recomp-ui, with pinned revisions in `dependencies.lock.json`.
- **Releases:** v1.0.1 to v1.0.8 were published between 2026-10-11 and 2026-10-28, none of them prereleases. Every asset was uploaded by hand by `josiahg2502-glitch`. The only workflow, `linux.yml` ("Linux source build"), runs on pull requests and on manual dispatch. It only uploads a Linux artifact and doesn't publish releases. No run on a release tag appears in the recent runs. There is no attestation (HTTP 404). The exe's strings contain the author's local MSYS2 path (`C:/Users/josia/Desktop/My recomps/Mother3Recomp-src/...`, `C:/msys64/mingw64/bin/g++.exe`), so the Windows build was made on the author's PC. Each release since v1.0.6 has a `SHA256SUMS.txt`. The v1.0.8 Windows zip has about 2,100 downloads.
- **Package:** `Mother3Recomp-v1.0.8-windows-x64.zip`, 36,758,584 bytes, SHA-256 `8f27d1ab…f03d9d`, equal to GitHub's digest. It has one top-level folder holding:
  - `Mother3Recomp.exe` (84.8 MB) and `mother3_bezel.dll` (29 KB, the project's own bezel helper, built from `interposer/mother3_bezel.c`; it imports only SDL2, kernel32 and msvcrt);
  - `SDL2.dll` and the MinGW runtime (`libgcc_s_seh-1.dll`, `libstdc++-6.dll`, `libwinpthread-1.dll`);
  - `game.toml`, `version.txt`, README, CREDITS, `Licenses/`, and `assets/` (fonts, UI images and a `boxart_mother3.tga`).

  Every exe and DLL is unsigned, including SDL2 and the MinGW DLLs. Defender scanned `Mother3Recomp.exe` and found no threats. The Windows zip has no `overlay_toolchain` (tcc) folder, although `tools/package_windows.sh` would add one.
- **Game code or assets:** the exe holds the game's recompiled code. `docs/BUILDING.md` says the "generated game code comes from your own ROM and BIOS and stays private". CI decrypts a private "native corpus" to build it, and an 84 MB exe fits that. The exe also holds the recompiled GBA BIOS. The package also ships `assets/img/boxart_mother3.tga`. The README says the launcher draws everything from the ROM and "no game art ships with the download", so that file should be looked at. If added, set `"archive": false`. The public source can't rebuild the shipped exe; without the corpus it falls back to an interpreter.
- **Network:** the exe imports `WS2_32`. What the strings show:
  - `tcp_debug_server` with `WSAStartup`; `game.toml` sets `debug_port = 19893` (gbarecomp's debug server). Whether it listens by default and on which address isn't clear from the source here.
  - A shared recomp-ui launcher block: "Download toolchain update", "found a newer portable cmake/clang pack. Update now (recommended)…", a link to `github.com/TechnicallyComputers/retcomm-toolchains`, and `launcher_model_skip_toolchain_update`. Its texts are about psxrecomp discs. It asks before downloading, and nothing in this repo's source calls it, but recomp-ui's source isn't vendored here.
  - Other imports: `CreateProcessA/W` ("CreateProcess(compiler) failed", used to build code-changing mods with an external g++/tcc into a cached DLL), `ShellExecuteW` (opening the mods folder or links) and `powershell.exe` (a presence check).
  - RetroAchievements (rcheevos) is built only on Android (`CMakeLists.txt`, `if(ANDROID AND MOTHER3_RETROACHIEVEMENTS)`).
  - No telemetry was found. I found no environment variable that turns anything network-related off; the `GBARECOMP_*` environment variables only cover audio, touch controls and the safe-area insets.
- **Saves and settings:** everything stays beside the exe: `saves/mother3_en_v13.sav` (flash512, with a `.bak` on save import), `mods/` (IPS/BPS/UPS patches, and patched ROMs in `mods/rom-patches`) and the launcher's config. On first run the launcher asks for the GBA BIOS, then the ROM, then optionally a translation patch, through the system file picker. **Change game files** in Settings picks them again. The bezel is built from the ROM on first launch. A Recompendium entry would need `preserve` for `saves`, `mods` and the config.
- **Dump needed:** a GBA `.gba` cartridge dump of MOTHER 3 (Japan, A3UJ). The README gives these SHA-1s:
  - Japanese ROM `4f0f493e12c2a8c61b2d809af03f7abf87a85776`;
  - English fan translation v1.3 `306fb8874533b0fd0796208faa8bed2db4ae77fb` (the ROM `game.toml` is built for);
  - English + HQ Audio `4ffe71ce5c5e1e8d9be5fbd09968b60787169b21`.

  The desktop build also needs a retail GBA BIOS, SHA-1 `300c20df6731a33952ded8c436f7f186d25d3492` (16 KiB). There was never a US release. **What would change the decision:** the owner choosing to keep the Japanese dump (or the fan-translated ROM) for games that never came out in the US, plus a way for Recompendium to hand over the BIOS, or the user picking it once in the port's launcher. It would also help if Windows releases were built by CI.
- **Couldn't verify:**
  - that the hand-built exe matches the v1.0.8 source (the game code comes from a private corpus, so it can't be rebuilt);
  - whether the debug TCP server listens by default, and on which interface;
  - whether the recomp-ui toolchain-update download can ever trigger for this GBA build;
  - the contents of `boxart_mother3.tga`;
  - command-line flags for the ROM and BIOS on Windows (CI uses `--rom`, `--bios`, `--save-path`, `--no-launcher` on Linux);
  - gameplay.
