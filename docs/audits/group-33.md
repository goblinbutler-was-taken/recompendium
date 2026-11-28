# Group 33 audit: Radar picks of 2026-11-27 (batch 4)

# Part M (group 33)

| # | Project | Game | Verdict | Decision | Slug |
|---|---|---|---|---|---|
| 1 | artesanalintelligence/PLARecomp | Pokémon Legends: Arceus (Switch) | low-medium | skip (catalog already has `pla`; repoint `pla` to GitHub, see below) | - |
| 2 | Cellenseres/Lufia2SNESRecomp | Lufia II: Rise of the Sinistrals (SNES) | low | add | lufia2 |

## 1. artesanalintelligence/PLARecomp (Pokémon Legends: Arceus)

**Already in the catalog** as `pla` (LZ&A Recomp, MrWifi1143 / raulzrrs, GitLab source, group-19). PLARecomp is not a clearly better alternative, so no new entry.

- **Account / repo:** user created 2026-10-14, repo created the next day (2026-10-15); 6 stars, 1 fork, 9 commits, GPL-3.0, last push 2026-11-09. Other repos: a Spanish-language Fortnite clip recorder and two forks (sotn-vita, psyz). One author, no external contributors. Docs and commit messages read as AI-written ("In this session's clone", step-by-step tool chatter); paths like `D:\PLARecomp\...` from the author's machine.
- **What it is:** real source, not an exe-only lure. ~740 files: AOT pipeline built on dougchansan's suyu fork (`mk8-recomp` branch; the "exporter" whose full source ships as `plarecomp-exporter-source-<v>.tar.xz`), a native host `PLA.exe` with `nnshim` (files/saves/input/audio) and `nvnvk` (NVN to Vulkan, with a vendored yuzu/suyu shader_recompiler), mod API, 60fps/unlocked patches, analysis tooling, and the setup program's own source (ImGui/DX11, xz-embedded).
- **Release asset:** `PLARecompSetup.exe` (73.7 MB, hand-uploaded by the author, no CI) with the components (portable LLVM/clang, embedded Python, Qt/SDL2 exporter) appended as a payload. Unsigned. v0.1.6 download SHA-256 4dc2fb58... matches GitHub's digest; Defender: no threats. No game code or assets in the release. The setup is an interactive wizard: pick NSP/NSZ/XCI/XCZ dump + prod.keys/title.keys, it extracts main, recompiles to `recompiled_*.dll` (tens of minutes, several GB temp, 16 GB RAM, ~9 GB output) and assembles a playable folder (`--dest`). The output folder contains data derived from the user's dump (exefs\, romfs.bin 6 GB, DLLs), so it would be `archive: false` anyway.
- **Network:** the "light" setup variant can download missing components over WinHTTP from a `url_base` (sha256-checked against its embedded manifest); the released full setup embeds them. Runtime: `nnshim` only opens a UDP socket bound to 127.0.0.1 for remote input when `remote_port` > 0 (off by default). No update check, no telemetry found.
- **Dump:** title 01001F5010DFA000, base + update 1.1.1 (main build AEE8F150...), keys from your console; looks in %APPDATA%\suyu/yuzu/Ryujinx/... for keys.
- **Saves / settings:** in the built folder: `user\save\`, `PLA.ini`, `user\log\pla.log`, `mods\01001F5010DFA000\`.
- **Why not add:** poor fit for Recompendium (an interactive setup exe that builds the game into a separate folder, not an extract-and-run zip), brand-new single-author account, only tested by the author (RTX 4070 SUPER), last release 2026-11-09. The existing `pla` (LZ&A Recomp v1.4.0, 2026-11-22) is more mature, already integrated and multi-author.
- **Lure check:** none of the usual signs (no password/paid download, real buildable source, GPL source tarball published per release). The fresh account and Pokémon target are the only flags.

### Other Legends: Arceus PC ports (GitHub search)
- **MrWifi1143/PLA-Recomp** (GitHub, created 2026-11-12, 11 stars): the LZ&A author's own releases-only mirror of the existing `pla` project, made for RecompLauncher. Same asset name `LZA-Recomp-PLA-windows-x64-v<ver>.zip` (v1.4.0, 2026-11-22), **with GitHub SHA-256 digests**, which the current GitLab source lacks. **Recommendation:** repoint the existing `pla` entry to `repo: "MrWifi1143/PLA-Recomp"` (drop `source.gitlab`, drop or change `releaseTag`, since GitHub tags are plain `v1.4.0`). Checked: the v1.4.0 zip's SHA-256 37df4a9c... matches its digest and it has the same single `LZA-Recomp-PLA/` folder with `PLARecomp.exe` that `pla` expects (plus a `recomplauncher.json`). See M-alt-entries.json (`pla` with `repo` changed, `source` removed, `releaseTag` `^v\d`, notes updated).
- linuxopt/pla-recomp (29 stars): Linux AppImage repack of LZ&A; not for Windows.
- marcelkimo778-afk/LodeStar-Recomp: 0 stars, repo 2 days old, targets 1.0.0, ships setup exe + `update.json` (update channel). Not worth adding.
- CarlosExabyte/Arceuszada: already rejected in group-19 (no source for its exe).

## 2. Cellenseres/Lufia2SNESRecomp (Lufia II: Rise of the Sinistrals)

Not in the catalog yet.

- **Account / repo:** account from 2015, 20 public repos, 15 followers. Repo created 2026-08-23, 19 stars, 1 fork, 100+ commits, pushed today (2026-11-27). Submodules are the author's own forks: `snesrecomp-platform` (shared host/renderer) and `Lufia2Decomp` (a companion decompilation). Built on mstan's snesrecomp. No AI co-author trailers in commits; heavy tooling and diagnostics scripts. Licence: PolyForm Noncommercial 1.0.0 (source-available, credits snesrecomp).
- **Releases:** three, all prereleases (v0.9.0 to v0.9.2, 2026-09-14 to 09-17), uploaded by github-actions[bot] from `build-release.yml` (manual dispatch). Nothing since September, although the branch is very active, so updates will be rare until a new release is cut. Entry sets `prerelease: true`.
- **Windows asset:** `Lufia2Recomp-windows-x64.zip` (4.97 MB), SHA-256 32dec3d8... matches the digest. One top folder `Lufia2Recomp-windows-x64/` with `Lufia2Recomp.exe` (5.6 MB, unsigned, Defender: no threats), `SDL3.dll`, fonts/UI images, GLSL shader preset, `data/widescreen/lufia2_rooms.l2rooms`. **The CI checks out the ROM from the author's private repo** (`Lufia2SNESRecomp_PrivateContent`, SHA-256 checked) and generates the recompiled code from it at build time, so the exe contains recompiled game code: `archive: false`. The ROM itself is deleted before packaging and the game still reads your ROM at run time.
- **Network:** no URLs, HTTP or update/telemetry strings in the exe; WS2_32 is imported (shared runtime) but no server/socket strings found, and the repo's own source has no network code. Some "downloading toolchain" strings come from the shared launcher UI library and are marked unavailable in this build. Nothing to switch off.
- **Dump:** Lufia II - Rise of the Sinistrals (USA), headerless, 2,621,440 bytes, SHA-1 A89931C1F29B161B8BE717DFAB4A4ADB54B42B84, SHA-256 7C34ECB1... Not present in the owner's ROM folders yet.
- **ROM hand-over:** the game's launcher has no default ROM name; it remembers the picked ROM in `rom.cfg`, and a positional ROM skips the launcher (developer path). Entry uses `provide.copyTo: lufia2.sfc` (the name the README uses) and the note says to pick it once in the game's launcher.
- **Saves / settings:** next to the exe: `saves\save.srm`, `config.ini`, `platform.ini`, `keybinds.ini`, `input.ini`, `imgui.ini`, `rom.cfg`; all in `preserve`.
- **Lure check:** none (CI-built releases, long-lived account, real source, ROM not shipped).
- **Verdict:** low. **Decision:** add as `lufia2`.

Applied: `lufia2` added; `pla` re-pointed to MrWifi1143/PLA-Recomp (same author, GitHub releases with SHA-256 digests; v1.4.0 is byte-identical to the installed build), `source` removed, `releaseTag` ^v\\d.
