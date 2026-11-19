# Hookshot audit: Ocarina of Time (Switch 2 remake), NotRexed/Hookshot v2.0.11

Static analysis only. Nothing downloaded was run, and nothing under `recomps\` or the user's ROM folders was modified. Downloads and extracted files are in `<scratchpad>\audit-ootr-s2\`.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater |
|---|---|---|---|---|---|
| ootr-s2 | **Low–medium** (provenance, fast-moving) | **NotRexed by hand** (setup exe, its list and the builder parts); github-actions[bot] for the Linux AppImage | setup exe and builder unsigned; .NET runtime Microsoft-signed, Python PSF-signed | api.github.com and github.com release downloads only; Discord local IPC is on `main` for v2.0.12 | builder: only when you press Update, no hash check on the new setup exe, but every part it then downloads is SHA-256-pinned. Game: asks at start (Yes/No), `HOOKSHOT_NO_UPDATE_CHECK=1` turns it off |

No sign of malware: no stealers, persistence, miners, encoded payloads, webhooks, pastebin/telegram strings or unknown hosts. Defender (`MpCmdRun -Scan -ScanType 3 -DisableRemediation`) found no threats in the release assets, the seven downloaded builder parts (all extracted, about 760 MB), or the CI artifact.

---

## What the Windows download actually is

The release's Windows asset `HookshotBuilder.exe` (179,712 bytes) is a **bootstrapper**, built from `builder/setup/setup.c`. It works like this:

1. It downloads `hookshot-setup.txt` from `github.com/NotRexed/Hookshot/releases/latest/download/`. With `--tag <t>` it downloads that tag's copy instead; `HOOKSHOT_SETUP_LIST` overrides the URL for testing. If GitHub returns 5xx, it falls back to the API asset link.
2. **`hookshot-setup.txt` is a plain manifest, not a script.** It has three kinds of line:
   - `tag <tag>`;
   - `part <sha256> <bytes> <dest> <from> <to> <url>`, one per part;
   - `run HookshotBuilder/HookshotBuilder.exe`.

   For v2.0.11 it names eight parts, about 475 MB in all:
   - seven zips from this repo's `builder-parts` prerelease: app, dotnet, python, emsdk, cpm, third_party and wgpu-native;
   - `llvm-mingw-20261104-ucrt-x86_64.zip` from mstorsjo/llvm-mingw's own release.
3. **Each part is SHA-256-checked and size-checked** as it downloads (BCrypt), and deleted on a mismatch. Parts unpack with Windows' own `System32\tar.exe` into `%LOCALAPPDATA%\HookshotBuilder\versions\<tag>.part`, which is renamed to `<tag>` only once complete. Older versions and cached zips are pruned.
4. It starts `versions\<tag>\HookshotBuilder\HookshotBuilder.exe`, a WPF .NET 8 app, and exits.

**The trust root is the manifest.** It comes over HTTPS from a release asset the maintainer uploads by hand. Nothing is signed: neither the manifest nor the setup exe. Anyone able to replace the latest release's `hookshot-setup.txt` could point it at other parts with matching hashes. That is the same exposure as any hand-uploaded release, not a hidden channel.

The second file, **`hookshot-linux.txt`**, is the Linux equivalent, uploaded by `github-actions[bot]`. It lists `part <sha256> <bytes> <dir> <url>` lines for the `linux-parts` prerelease, with `tree`/`file` hints. The AppImage launcher's updater (`builder/linux/linux_update.py`) reads it. It is not used on Windows.

### Does it compile locally?

Yes. The builder runs `nx2/make_game.py` with its bundled Python 3.14.7. That script:
- checks the dump's `exefs/main` build ID;
- unpacks the ZBIC/LZ4 NSOs (`zbic.dll`);
- lifts the ARM64 code to C (`a64emit.dll`, suyu's translator);
- compiles it with llvm-mingw clang;
- links `bin\hookshot.exe` and `hookshot_vk.dll` into the folder you choose, by default `%USERPROFILE%\Games\Hookshot`.

It takes 10–45 minutes and about 60 GB free while building. Build files stay in `%LOCALAPPDATA%\HookshotBuilder` (about 4 GB, and "Free up space" deletes them). The romfs (about 24 GB) is hard-linked into the game folder where the volume allows. The generated C and the exe contain your game's code, and stay on your PC.

The builder GUI takes no dump or output arguments from the command line, only `--update <folder>`, `--tag`, `--launch` and `--repair`. You pick the dump and the output folder in the window.

## Provenance

- **Owner:** `NotRexed`, an account from 2024-08-22. It has 28 public repos and 445 followers, and the bio reads "High school student who likes to port games". The README credits the same author for BlueShell (Mario Kart World) and Skybound (TotK).
- **Repo:** created 2026-11-05, **five days old**, GPL-3.0. It has 1,229 commits, 89 contributors, 574 PRs (333 merged) and 925 issues.
  - Development is **heavily AI-assisted and disclosed**: 64 of the last 100 commits carry Claude co-author or `Assisted-by` trailers, and `docs/design.md` sets that rule.
  - Releases come several times a day: v2.0.0 to v2.0.11 shipped in about 28 hours, plus `-rc` prereleases and some early named tags (`ultrawide`, `low-vram`…).
- **Stars:** about 5,400, growing by about 30 during this audit. **The stargazer list is not available:** REST `/stargazers` returns 404 and GraphQL returns no edges, so I sampled issue authors and forks instead.
  - Issue authors: 96 unique authors in the last 100 issues. 39 accounts were made in 2026 and 21 in the last week, which is normal for people signing up to report a viral project's bugs. 57 are older, back to 2014.
  - The reports are specific: GPU models, driver versions, version regressions and pipeline IDs. NotRexed answers almost every issue in substance.
  - Forks: 484. Of the 100 oldest, 34 were pushed to after forking. 40 sampled fork owners' accounts date from 2010 to 2026, mostly older.
  - **The activity looks organic, not inflated.**
- **CI vs hand.** `.github/workflows/windows-builder.yml` builds the setup exe (llvm-mingw clang) and the builder package (`dotnet publish`) on every tag, as a workflow artifact. Its own release-upload job is **switched off** (`vars.CI_RELEASE_WINDOWS`). The maintainer uploads `HookshotBuilder.exe`, `hookshot-setup.txt` and the `builder-parts` zips **by hand**. The Linux AppImage and `hookshot-linux.txt` are uploaded by `github-actions[bot]`.
- **I compared the release with the tag's CI artifact** (run 42680700311, tag v2.0.11 = `581e83fc`):
  - **`HookshotBuilder.exe`: functionally identical.** It is the same size, and only 6 bytes differ: the PE and debug-directory timestamps. The release copy was compiled 2026-11-09 08:28 UTC, the CI copy at 19:10. `setup.c` was unchanged in between. Its imports match the source exactly: WinHTTP, BCrypt, CreateProcessW, comctl32, SHGetFolderPathW, and VirtualProtect/VirtualQuery from the mingw CRT's pseudo-relocs. Its strings hold only the github.com/api.github.com URLs from the source.
  - **App part** (`HookshotBuilder-app-235fea38ec3c.zip`): 743 of its 854 files are **byte-identical** to CI's. The `tools\` copies of `nx2/`, `host/`, `gpu/`, `scripts/` and `work/` are from v2.0.11. The other files break down as follows:
    - `HookshotBuilder.dll` and its exe were **built locally from commit `8b2e1d3`** (the assembly says 2.0.8, with .NET SDK 8.0.30). No file under `builder/HookshotBuilder/` changed between that commit and v2.0.11, and a strings diff shows only the version and an embedded icon CI adds.
    - 104 stale `tools\tests\*` files (older test versions the builder never runs) and one PNG.
  - **dotnet part:** all 238 PE files are validly signed by Microsoft (.NET 8.0.30 runtime; CI used 8.0.33).
  - **third_party part:** every extracted file is identical to CI's.
  - The python, emsdk, cpm and wgpu-native parts are **maintainer-made**. CI reuses them from the previous release's list.
- **Upstream checks:**
  - **llvm-mingw:** the manifest's SHA-256 `552191b5…` equals GitHub's digest for the upstream asset.
  - **Python:** the core is PSF-signed. Every file of `capstone 5.0.9`, `cffi 2.1.1`, `lz4 4.4.5`, `numpy 2.5.3`, `unicorn 2.1.4` and `zstandard 0.25.0` is **byte-identical to the PyPI win_amd64 wheels** (562 files). Nothing is extra except `INSTALLER`/`REQUESTED` markers, and there are no `.pth` or sitecustomize hooks.
  - **SDL:** `SDL2.dll` (sdl2-compat 2.32.74) and `SDL3.dll` (3.4.20) are **identical to libsdl-org's official win32-x64 releases**.
- **Not verifiable against upstream** (unsigned, hand-built):
  - emsdk's trimmed `clang.exe` / `lld.exe` / `llvm-*` (clang 24.0.0git), and `lld-link.exe` (the same file as lld.exe);
  - `wgpu_native.dll` (v29.0.1.1 with the author's TOTK patches, shipped beside the game);
  - `a64emit.dll` (the lifter, sources in `third_party/a64-kit`) and `zbic.dll` (Atmosphère's zstd, source vendored);
  - `VmaSample_Release_vs2022.exe`, a VMA sample the build never runs.

  Their imports are ordinary CRT and kernel32. None imports a network API. Their only URLs are github.com/llvm, gfx-rs issue links, crates.io and w3.org.

## Network, updater and telemetry

- **Setup exe:** contacts only github.com and api.github.com (see above).
- **Builder (`Updater.cs`):** on start it reads the latest tag (API, then the manifest's `tag` line). **Update** downloads the latest `HookshotBuilder.exe` to `%LOCALAPPDATA%\HookshotBuilder\update` and runs it with `--update <folder> --tag <t> --fetched`.
  - That exe has no hash check of its own, and it then verifies every part against the new manifest.
  - Nothing happens without the button. The builder also refuses a fetched build whose tag differs from the one asked for.
- **Game (`host/hos_update.c`):** at start, a 2.5–3 s WinHTTP GET to `api.github.com/repos/NotRexed/Hookshot/releases/latest`.
  - If the tag differs from `hookshot_version.txt`, a **Yes/No/Cancel** box offers to start the builder with `--update`.
  - `HOOKSHOT_NO_UPDATE_CHECK=1` (environment or `hookshot_env.txt`) disables it.
- **No telemetry, analytics or crash upload.** On `main` (the v2.0.12 candidate), `host/discord_rpc.c` adds Discord Rich Presence. It talks only to the local `\\.\pipe\discord-ipc-N`, on by default with a menu toggle, and sends nothing without a Discord client.
- **Other files:** the README notes some antivirus false positives. To reduce them the builder ships no `.ps1`/`.bat`/`.js` (`make_setup_parts.py` strips them), and the app part contains only four `.sh` files for Linux.

## Dump

- **Program `0400486024DEC000`, update v131072** (a source comment calls it "Ocarina of Time 1.1.1"; the base is v65536). Main NSO build ID **`e0f3ccfa…`** (`e0f3ccfaf50065ae4ea01eb5aeb13b1a45da3348`). The builder rejects any other build: "This version isn't supported. Hookshot needs build e0f3ccfa."
- Accepted inputs:
  - a decrypted **`.nup`** package (base + update; the builder extracts the newest title);
  - **decrypted `exefs` + `romfs` folders** of the updated title.

  **No keys** are read or needed. Language is chosen in the builder (`language.txt` later). There is one global program ID, so a US copy is fine.
- **For ns2jb + OunceCake:** OunceCake's exefs/romfs folders are the right shape. The dump has to come from the console **with the v131072 update installed**, so that `exefs/main` is build e0f3ccfa. A base-only dump fails the check. The builder copies the exefs and hard-links or copies the romfs, and never changes the source.
- **The user's ROM folders** have no `switch2` folder yet, so there is nothing to check. Their N64 OoT (USA) `.n64` still matches Ship of Harkinian by its NZL header ID, so it does not compete with this spec.
- **Hand-over is manual.** In the builder, choose "romfs and exefs folders" (or Browse… to a .nup). It auto-lists `.nup` files only from Downloads, Desktop and Documents. The launcher's `roms[]` spec claims the `switch2\…Ocarina of Time…` folder dump, so the Lichii tile goes away. It cannot pass the path, because the builder takes none on its command line.
- **Requirements:** Windows 10/11, AVX2, Vulkan 1.3 **with mesh shaders** (RTX 20+, RX 6000+, Arc), 16 GB RAM, 8 GB VRAM recommended, and about 60 GB free while building.

## Game folder (default `%USERPROFILE%\Games\Hookshot`)

| Item | Where |
|---|---|
| Launcher stub | `hookshot.exe`: the setup exe renamed, which opens the installed builder in launch mode (Play/Update) |
| The game | `bin\hookshot.exe`, with `hookshot_vk.dll`, `SDL2.dll`, `SDL3.dll`, `wgpu_native.dll` |
| Saves | `user\` |
| Settings | `hookshot_options.ini` (the in-game menu, Insert/F1), `hookshot_env.txt` (switches), `language.txt` |
| Mods | `mods\<name>\romfs\…` (romfs only) |
| Logs | `hookshot_log.txt` (plus `.1`–`.4`) |
| Kept for updates | `.hookshot_exefs\`, `romfs\`, `image.bin` |

## Game data

The release assets contain no game code. The builder's `work\` holds a PGO profile, hot-function and link-order lists, and the icon: hashes and addresses, not code. **The built game folder embeds your recompiled game code and its romfs.** It lives outside the launcher's folder, so the launcher never archives it. The launcher's own install is just the 179 KB bootstrapper, so `archive` can stay at its default.

## Verdict: **Low–medium** (add it)

For:
- The setup exe is source-identical to the CI build.
- Every downloaded part is SHA-256-pinned.
- Third-party pieces match PyPI, libsdl-org, llvm-mingw and Microsoft-signed .NET.
- Its network use is GitHub only, and updates ask first.
- Defender is clean, and the community activity is organic.

Against:
- The release is hand-uploaded and unsigned, and the manifest is its trust root.
- Several hand-built native tools can't be matched to upstream: the emsdk clang/lld, the patched wgpu-native, a64emit and zbic.
- The builder app was built locally from an earlier (C#-identical) commit.
- The project is five days old, heavily AI-assisted, and ships several releases a day. Expect regressions.

## Unverified

- Whether OunceCake's folders include the update. The build ID check will say.
- The emsdk/wgpu-native/a64emit/zbic binaries against their sources.
- Game behaviour on the user's GPU.
- That `hookshot_version.txt`'s update prompt behaves as read. It runs only from the built game.
