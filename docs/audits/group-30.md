# Group 30 audit: Skyward Sword HD gets SkywardRecomp, Minish Cap moves to Project Picori

Audited 2026-11-27, from the catalog health check (dead repositories and better-maintained alternatives). Static analysis only: nothing downloaded was run, loaded or installed. Each Windows package went into its own new, empty folder under `<scratchpad>\audit30\`, was checked against GitHub's asset digest, listed and extracted with Windows `tar.exe`, and its exes were scanned one at a time with `MpCmdRun -Scan -ScanType 3 -DisableRemediation` (no threats). PE imports and URL strings were read from the bytes; source files were read through `gh api`.

## skywardrecomp: Ramasanjaya22/SkywardRecomp v0.8.4 (new entry)

**Verdict: low. Add as `skywardrecomp`; `ssbhd` (SkyRecomp) stays, discontinued, pointing to it.** SkyRecomp's account and repository were deleted on 2026-11-15. This is a separate port of the same game, created 2026-11-16, also derived from LAS Recomp.

- **Who:** Ramasanjaya22, an account from 2021 with 122 public repositories. 26 stars, MIT, active daily (last push 2026-11-26).
- **Releases:** v0.8.1 to v0.8.4 (2026-11-23 to 11-25), every asset uploaded by `github-actions[bot]`, with a `SHA256SUMS` file. `SkywardRecomp-v0.8.4-windows.zip`: 98,375,641 bytes, SHA-256 `b835237a…cede2510`, equal to GitHub's digest. About 1,100 downloads.
- **Package:** one top-level folder `SkywardRecomp\`: `skywardrecomp.exe` (4.2 MB), `skywardextract\` and `skywardgen\` (PyInstaller tools: extraction with `cryptography`, code generation with capstone/lz4), `gamelib-src\` (headers), `zig\`, SDL3, shaderc, FFmpeg, fonts, `recomplauncher.json`.
- **No game code or data.** Unlike SkyRecomp's zip (which bundled a precompiled `skygame.dll` and a third-party texture pack, hence `archive: false`), the game code is generated and compiled locally from the user's dump. So the entry keeps the default `archive`.
- **Same as known copies:** `zig.exe` is byte-identical to the one in SkyRecomp and PrimeRecomp (Zig 0.17.0, checked against ziglang.org in earlier groups); `SDL3.dll`, `libshaderc_shared.dll` and `libiconv-2.dll` equal SkyRecomp's. The FFmpeg DLLs differ (a newer build).
- **Network:** `skywardrecomp.exe` has no Winsock/WinHTTP import among its DLL names; the only network URL is `api.github.com/repos/Ramasanjaya22/SkywardRecomp/releases`, the update check, which `LARECOMP_NO_UPDATE_CHECK=1` turns off (the entry sets it, as the project's own manifest does).
- **Input:** Skyward Sword HD 1.0.0 base (`01002DA013484000`, v0, no update), as `.nsp` + `prod.keys` or a folder with `exefs\` + `romfs\`.
- **Data root:** beside the exe by default (`runtime/paths.c`: `LARECOMP_DATA_HOME`, else the exe's folder). Saves `save\save_0\wiiking2.sav`, backups `backups\`, settings `skywardrecomp.ini`, build output `extracted\`, `generated\`, `input\`; all preserved.
- **State:** work in progress, about 80% by the author; no full playthrough yet.

**Couldn't verify:** that the CI-built binaries are exactly the tagged source (no rebuild); the PyInstaller bundles' contents beyond their file list; gameplay. An existing SkyRecomp save (`wiiking2.sav`) should carry over by copying it into `save\save_0\`, but that was not tried.

## minishcap: re-point to 999sian/tmc, Project Picori v0.9.6

**Verdict: low. Re-point `minishcap`.** Picori is a GitHub fork of MatheoVignaud/tmc (the repository this entry followed), which has had no release since 0.2.0-pre (2026-05-17). Picori: 566 stars (upstream 404), account from 2020, regular releases (v0.9.5 2026-09-28, v0.9.6 2026-10-20), all assets from `github-actions[bot]`. About 6,900 downloads of the Windows x86-64 build.

- **Package:** `tmc-multi-windows-x86_64-v0.9.6.tar.gz`, 26,500,874 bytes, SHA-256 `5e30fc00…a7197498`, equal to GitHub's digest. Contents: `tmc_pc.exe` (85 MB, static MinGW build), `voxel_shapes.json`, `assets\rando\default.logic`. Recompendium's `extractArchive` handles `.tar.gz`.
- **Same files as before:** ROM `baserom.gba` (USA SHA-1 `b4bd50e4…`, unchanged; EU/JP also accepted as `baserom_eu.gba` / `baserom_jp.gba`), save `tmc.sav` (mGBA/VBA-M byte order; older saves are migrated with a `tmc.sav.bak`), `config.json`. The asset cache is now per region (`assets\usa\` …).
- **Network:** imports WinHTTP, Winsock, IPHLPAPI and a static curl.
  - `port/port_update_check.c`: one GET on start to `api.github.com/repos/MatheoVignaud/tmc/releases?per_page=1` (the fork never re-pointed it), notify only; `TMC_NO_UPDATE_CHECK=1` turns it off, and the entry sets it.
  - `port/port_ra_net.c`: RetroAchievements client (retroachievements.org, TLS verified), used only after you sign in to RetroAchievements.
- **Existing install:** the owner's copy holds only the 0.2.0-pre `tmc_pc.exe` (never played), so nothing is lost.

**Couldn't verify:** that the CI build is exactly the tagged source; what the `WebSocket` strings in the exe are used for (not traced to a source file); gameplay.

## Health check: nothing else to change

Metroid Prime (`mprime`) and Metroid Prime 2 (`mprime2`) are already marked discontinued (2026-11-15) and their last builds are in the Releases archive (v0.46.0, v0.16.0). Long-quiet entries (Zelda 64, Starship, Unleashed and others) are mature projects, not dead ones.
