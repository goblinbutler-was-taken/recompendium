# Group 15 audit: oot3d, mm3d, crystal, mprime2

Static analysis only. Nothing was run or loaded. Each download went into its own `<scratchpad>\audit-<slug>\` folder. There it was listed, extracted with Windows `tar.exe` and parsed by read-only scripts (PE imports and sections, strings, PyInstaller TOC, git blob hashes). The user's dumps were only listed, hashed and read at the header.

| Slug | Verdict | Uploader | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| oot3d | **Low–medium** (provenance) | coccofresco by hand; no CI builds Windows | no (only the AMD, NVIDIA, LunarG and MS DLLs) | game: none. Forge: GameBanana, on request only, SHA-256 pinned | none | written |
| mm3d | **Low–medium** | tgacquin; the zip is byte-identical to the hosted CI artifact | no (bundled Python is PSF-signed) | Azahar's own (multiplayer, Discord RPC, Artic) | none | **not written**: USA 1.1 only, the user's dump is Europe |
| crystal | **Low–medium** | github-actions[bot] | no (MS CRT only) | curl via cmd.exe: update check at every start, plus opt-in cloud saves, mod index, art and fonts | asks, SHA-256-checked Lua payload that overrides the installed build | written |
| mprime2 | **Low** | Odrannnn; all 52 files are byte-identical to the hosted CI artifact of the tag | no (dxil.dll MS) | update check (notify only), Discord IPC (off) | none (notify only) | written |

None of the four shows signs of malware: no stealers, persistence, miners, encoded payloads, webhooks or unknown hosts. Defender (`MpCmdRun -Scan -ScanType 3 -DisableRemediation`) found no threats in any of the four folders, downloads and extracted files included. Every downloaded asset's SHA-256 equals the GitHub API `digest`.

**Stars.** The GitHub API returned no stargazer list for any of the four (empty GraphQL edges), so stars couldn't be sampled. I looked at the issue trackers instead. TriAevum has 76 distinct authors in its last 100 issues/PRs, Dekui has 32 in 46 and MetroidPrime2Port 39 in 88. All three look organic. Gen2Recomped's last 100 are 97 PRs by one collaborator (Roxas2712, a 2018 account); older pages have varied authors.

---

## 1. oot3d: coccofresco/TriAevum v0.8.0-beta.1.2 ("Echoes of Time")

**Verdict: low–medium (provenance).** The code looks clean. The game exe has no network code and there is no updater. Two things keep it from Low. The 550 MB Windows zip is hand-built and hand-uploaded by one developer. And the project is, in its own words, "entirely AI-assisted".

**What it is.** It is an AOT recompilation of the 3DS game into native code. It runs on a runtime built from Azahar (3DS services), Ship of Harkinian/libultraship and NVIDIA NRI (Vulkan), and adds a single-screen UI (a reimplementation of rlgcarrot's SingleScreen), 60/90 fps interpolation, grass, AO and reflections. Every release so far is a prerelease, so the entry sets `prerelease: true`.

**Provenance**
- The owner `coccofresco` is a 2018 account with 5 repos and 35 followers. The repo was created 2026-09-07 under GPL-3.0. It has 647 stars and 33 forks. coccofresco is the only contributor, with 755 commits. **98 of the last 100 commits carry an AI co-author trailer.**
- **All assets were uploaded by hand by `coccofresco`**, along with a hand-made `SHA256SUMS.txt` that matches the GitHub digests (`23c3febe…` for the zip).
- The repo has four workflows: clang-format, macOS, "public UI source" and "release policy". None of them builds or uploads the Windows package. At the tag, "public UI source" passed. "Release policy" ran on hosted runners: its `windows-forge-contracts` and `linux-title-abi` jobs passed, and `policy-and-module` failed at "Test Forge and release policy" (I didn't read the log).
- **The shipped source matches the tag.** The zip carries `source\TriAevum-source.zip`. Of its 3,622 files, 3,583 have git blob SHA-1s identical to tag `v0.8.0-beta.1.2`, and 38 differ only in CRLF line endings. Only its own `SOURCE_ARCHIVE_MANIFEST.json` differs. Four tag files are absent: two notes and two TopScreen resources that ship elsewhere in the zip.
- All 93 files in the zip match the SHA-256s in its own `docs\release-manifest.json`. That shows internal consistency only, since the same person made both.
- **Game code ships precompiled.** `titles\oot3d-eur-project-baseline-16a6b0aa\triaevum_title_aot.dll` (204 MB) is the Europe game's code translated to C++ and compiled. Its translated and build sources ship too, in `source\titles\*-translated.zip` and `*-build.zip` (56 MB). So the build embeds game code, and the entry has `archive: false`.

**Binaries and signatures**
- Unsigned: `TriAevumForge.exe`, `runtime\TriAevum.exe` (120 MB), `triaevum_dlss.dll`, `triaevum_immerse.dll`, both `triaevum_title_aot.dll`, and the `forge\` tools (`oot3d_game_module.dll`, the pipeline-prepare and PICA AOT compiler exes).
- Validly signed: `nvngx_dlss.dll` (NVIDIA), `amd_fidelityfx_vk.dll` (AMD), `shaderc_shared.dll` (LunarG), and the VC runtime (Microsoft).
- **Imports of `TriAevum.exe`:** kernel32, user32, gdi32, opengl32, vulkan-1, dbghelp, shell32 (`ShellExecuteW`), imm32, advapi32, ole32, oleaut32, winmm, setupapi, version and bcrypt. **There is no ws2_32, wininet or winhttp.** `SetWindowsHookExW` is SDL's keyboard hook.
- The title and module DLLs import only kernel32.
- **Strings:** only library and doc URLs (iryoku.com SMAA papers, libultraship, SDL_GameControllerDB, imgui, the microsoft.com manifest schemas) and one gamebanana.com credit. There are no webhook, pastebin, telegram or PowerShell strings.

**Forge (`TriAevumForge.exe`, PyInstaller 6 / Python 3.13)**
- The entry script `forge_entry` dispatches `--play` (the single-entry launcher), `--install-worker` and the GUI.
- Its app modules are `tools.triaevum_release.*` and `tools.oot3d.*`. I read the matching source in the shipped source zip, not the frozen bytecode.
- **Network:** `verified_download.py` fetches HTTPS only. It refuses an insecure redirect and requires an exact size and SHA-256. Its only targets are gamebanana.com: chubbycubby's "OoT3D Vanilla UI/HUD" pack (CC BY-NC-ND, downloaded for your ROM's language when the "Download the HD textures" box is ticked) and the optional Vanilla+ Link remodel (off by default). Both stay in your private data folder; nothing is redistributed.
- **Subprocess:** it only starts its own `forge\` tools and the runtime (`TriAevum.exe --launch-profile …`).
- The `scripts\*.ps1` in the repo are developer and qualification tools. **The Windows zip ships no scripts.**

**Updater, telemetry:** none.

**Dump (US)**
- The supported input is a decrypted `.3ds` or `.cci` of **Ocarina of Time 3D USA (CTR-P-AQEE, 0004000000033500), original or Rev 1**, or Europe (CTR-P-AQEP, original or Rev 1). Japanese, Korean and Taiwanese releases aren't supported.
- Forge checks the extracted parts, not the file hash. For USA these are `.code` `ef210566…`, ExHeader `dbe5fa01…` and RomFS `dd6def65…`. The docs say No-Intro USA 0033 and USA Rev 1 1259 both produce exactly this triplet, so trimmed images work too.
- **The user's `Legend of Zelda, The - Ocarina of Time 3D (USA) (En,Fr,Es) (Rev 1) Decrypted.3ds` is byte-identical to the developer's tested file** (SHA-1 `cc9a07e4c741194ed5c4b55405527fbd069f5861`, SHA-256 `42d2bd23…`, 536,870,912 bytes). Its header reads CTR-P-AQEE / 0004000000033500.
- Like the developer's own file, it keeps the encrypted crypto flag (NCCH flags[7] = 0x00), which Forge's importer tolerates.
- How the USA dump runs: Forge rebuilds the canonical Europe code image from the USA `.code` with a COPY-only recipe of 55,745 offset/length operations (no literal bytes), verified by SHA-256 in and out. It renames `message/us` → `eu` and the hint movies. So **the Europe game logic runs on the USA ROM's own assets and English/French/Spanish text.** The README says USA has been checked through install, title intro and file select, not a full playthrough.

**Handover**
- Forge has its own file picker. The entry runs `TriAevumForge.exe --play`.
- On the first run (no active title) that opens Forge, where you pick the ROM, then Launch game. Later runs start the runtime directly.
- After an in-place update, Forge places the new runtime itself (`place_installed_runtime`, "a package unpacked over the installation brings a new runtime"). That's why the entry doesn't point at `TriAevum.exe`.
- The `roms[]` spec matches the dump by name (`.3ds` names only), so the Azahar tile for it goes away.

**Paths**
- `data\`: the prepared title, settings, and `data\savedata` (saves). The release notes say to carry `data\savedata` over on an update.
- `logs\oot3d_native_game.log`.
- `mods\`: the Vanilla+ archive.
- Everything stays beside Forge (portable). The install is about 1.4 GB, including an 807 MB shader corpus.

**Couldn't verify**
- That the hand-built exe and the 204 MB title DLL equal a clean build of the shipped sources.
- That `--play` behaves on Windows exactly as the source reads (it's the documented single entry; the README itself says to run Forge, then TriAevum.exe).
- Where the settings file lives, so the entry lists no config file.

**Mitigations:** none needed. Optionally firewall-block `TriAevum.exe`; it has no network code. Untick the HD download if you don't want Forge to contact GameBanana.

---

## 2. mm3d: tgacquin/mm3d-dekui v1.1.0 (DekUI)

**Verdict: low–medium.** It is clean and CI-built, but AI-heavy and a single developer. **No entry was written: DekUI supports only Majora's Mask 3D USA v1.1, and the user's dump is the Europe release.**

**What it is.** Single-screen and 60 fps mods for MM3D, running on **a custom fork of Azahar** (`Dekui.exe`, Qt 6/MinGW, with dynarmic and teakra) plus Project Restoration (`code.bps` and a patched `exheader.bin`). It is an emulator with game patches, not a recompilation.

**Provenance**
- The owner `tgacquin` is a 2022 account with 9 repos. The repo was created 2026-10-02 under GPL-2.0 and has 242 stars. All 61 commits are by tgacquin, with no AI trailers. The README says AI was used extensively to locate the UI elements.
- The assets were uploaded by `tgacquin`. **`Dekui-1.1.0-Windows-x64.zip` (SHA-256 `a178af26…`) is byte-identical to the "Dekui Windows" artifact of run 40146542573**, built on hosted `windows-2022` from the tag commit `5cf063eb`.

**Binaries:** `Dekui.exe` and its MSYS2/Qt DLLs are unsigned. The private Python 3.13 runtime under `runtime\python` is PSF-signed. `Dekui.exe` imports the full Winsock set: that's Azahar's multiplayer, Cemuhook UDP and Artic setup. Its URLs are azahar-emu.org, github.com/azahar-emu and library docs. Discord presence is a setting. The 14 setup scripts in `tools\mm3d\*.py` contain no network, subprocess, eval or exec calls.

**Dump**
- `resources\mm3d\supported-rom.json` and the setup scripts hard-code **program ID `0004000000125500` (USA) and one main-partition SHA-256 (`9c756279…`, USA Rev 1)**: "other dumps not yet supported".
- The user's `The.Legend.of.Zelda.Majoras.Mask.3D.EUR.3DS-CONTRAST Decrypted.3ds` reads CTR-P-AJRP / **0004000000125600 (Europe)**, so setup would refuse it.
- It would also fail the probe's NoCrypto check, because its NCCH flags[7] is 0x00. That is the README's "main partition is encrypted despite having the right version" case.
- The game file must sit beside `Dekui.exe`; there is no picker or argument. The user's Europe dump keeps playing through the existing Azahar tile.

---

## 3. crystal: UNDERdecoded/Gen2Recomped v0.8.49

**Verdict: low–medium.** It is CI-built, and the LÖVE runtime is the official one. Two things keep it from Low. Its updater downloads a Lua payload that then runs instead of the installed build, and it has a wide network surface reached by spawning `curl` through `cmd.exe`.

**What it is.** A LÖVE 11.5 re-creation in Lua, a fork of Gen1Recomp (the existing `pokemon-gen1` entry, G1R Deluxe), that decodes game data from your ROM. It is not an emulator and not a recompilation. The same app also imports Red/Blue/Yellow, FireRed/Emerald (alpha), Platinum, HeartGold/SoulSilver and Black/White (pre-alpha), and the Polished Crystal and Prism hacks.

**Provenance**
- The owner `UNDERdecoded` is a 2017 account with 6 repos. The repo was created 2026-08-08 and has 447 stars. Contributors: UNDERdecoded 254, Lokesh-shiva 112, diegolix29 9, claude 3. 8 of the last 100 commits carry AI trailers.
- **Every asset was uploaded by `github-actions[bot]`** from the Release workflow run 41521844964 (push to main `afb1e3cd` = tag v0.8.49, hosted `ubuntu-latest` and `windows-latest`). The published `sha256sums.txt` lists `5f1bc0f1…` for the Windows zip, which equals the download.
- **The runtime is official:**
  - `love.dll`, `lua51.dll`, `SDL2.dll`, `OpenAL32.dll`, `mpg123.dll` and `msvcp/msvcr120.dll` are **byte-identical to love2d/love's official `love-11.5-win64.zip`**.
  - `Gen2Recomped.exe` is LÖVE's `love.exe` with identical `.text/.rdata/.data/.pdata/.reloc` sections. Only `.rsrc` differs (the icon), plus the appended `game.love`: 1,589 entries, 1,430 of them Lua.
  - The build script downloads that runtime from github.com/love2d/love in CI.
- **Licence:** the code inherited from Gen1Recomp is MIT. The Gen 2 files are source-available: you may run and modify them but not redistribute them. The launcher's archive repo is private, so archiving is a personal copy; keep it private.

**Signatures:** everything is unsigned except Microsoft's msvcp120 and msvcr120. The MSIX's `.cer` is the project's own self-signed certificate; the zip doesn't need it.

**Network and processes (Lua, read from the payload)**
- `src/core/HostShell.lua` shells out through `io.popen`/`os.execute` (cmd.exe) to **curl** for every fetch, and to PowerShell for the ROM picker.
- The launcher screen's **update check runs at every start**: `api.github.com/repos/UNDERdecoded/Gen2Recomped/releases/latest`. The sidebar's News page reads `raw.githubusercontent.com/<repo>/main/launcher_news.json` and the recent releases list.
- Everything else runs only when used:
  - cloud saves, by device code to Google Drive (googleapis.com, oauth2) or OneDrive (graph.microsoft.com, login.microsoftonline.com), using OAuth client IDs injected from CI secrets;
  - the mod index (`<owner>.github.io/<repo>/data/index.json`) and mod release checks;
  - box art from libretro-thumbnails and Wikipedia summaries;
  - translation glossaries (PokeAPI CSVs) and Noto fonts;
  - Discord IPC;
  - a direct UDP link between two copies (START > LINK).
- `translation\rom-translate.exe` (42 MB, PyInstaller with CTranslate2) is a local machine-translation engine. It runs only from "Translate a Game".
- No hard-coded IPs except 127.0.0.1, the OAuth loopback redirect.

**Updater (`src/update/*.lua`, docs/updater.md)**
- At every start it shows a banner when a newer release exists. **It downloads only when you click it**: `Gen2Recomped-X.Y.Z.love` from the same release, through a generated `.bat` running curl. It verifies the payload's SHA-256 against that release's `sha256sums.txt` (integrity only, no signature) and its `minShell`.
- On the next start `Boot.run` **mounts that payload over the bundled game and runs it**. So downloaded Lua replaces the installed code until a newer build is installed.
- A hand-placed payload without a sums file is mounted with only a warning.
- **Mods are Lua with full access**, including `io.popen`. The bundled `DRAMATIC_SHAPE` voxel mod carries an unsigned Khronos `openxr_loader.dll` for its VR mode.

**Dump (US):** **Pokémon Crystal (USA)**, Rev 0 `f4cd194bdee0d04ca4eac29e09b8e4e9d818c133` or Rev 1 `f2f52230b536214ef7c9924f483392993e226cfb`. The user's `Pokemon Crystal.gbc` is **Rev 0, accepted**. Their `Pokemon Gold.gbc` (`d8b8a360…`) and `Pokemon Silver.gbc` (`49b163f7…`) also match. Their `Pokemon Prism.gbc` (`c31839cd…`) is not the Prism build it accepts (`75207669…`).

**Handover:** the game's own launcher has a picker and drag-and-drop, and verifies by SHA-1. The import builds a private cache, then the ROM is no longer needed. The launcher passes nothing.

**Overlap with `pokemon-gen1`**
- G1R Deluxe (`bryanthaboi/gen1recomp`) is this fork's upstream. Its entry lists Gold, Silver and Crystal as optional, "Gen 2 in progress", with the same SHA-1s. Gen2Recomped marks all three Stable, and it also plays Red/Blue/Yellow.
- Both entries will claim the same G/S/C dumps; nothing breaks. **Suggestion:** drop the three Gen 2 specs from `pokemon-gen1` so those dumps point at this tile.
- The desktop save folders are separate since this fork moved to `%APPDATA%\Gen2Recomp`. On first start it *copies* G1R's `%APPDATA%\LOVE\pokemon-love2d` progress across and never touches the original.

**Paths:** saves, `options.lua`, the ROM cache, `log.txt`, `mods\` and `updates\` all live in `%APPDATA%\Gen2Recomp`. A `portable.txt` beside the exe moves the saves, options and cache next to it.

**Couldn't verify:** runtime behaviour. Also that `game.love` equals the tag byte-for-byte: it is CI-built from the tag commit, but I didn't diff the 1,589 files.

**Mitigations**
- Ignore the in-app update banner and let the launcher's Sync update it. Or delete `%APPDATA%\Gen2Recomp\updates` if a payload ever lands there.
- Install third-party mods only after reading them.
- Firewall-blocking curl isn't practical; the update check fails quietly offline.

---

## 4. mprime2: Odrannnn/MetroidPrime2Port v0.12.0 ("Echoes Unbound")

**Verdict: low.**

**Lineage.** It is the same author and the same design as the existing `mprime` entry (MetroidPrimePort, "Metroid Prime Unbound"):
- The README links it as "the first game".
- The workflow and source comments refer to "MP1's" `main.cpp`, mods slice and paths.
- Both are native builds of a PrimeDecomp decompilation (here `PrimeDecomp/echoes`) on encounter's Aurora (SDL3/WebGPU via Dawn), with nod as the disc reader and MusyX for audio, using the same `user\` folder and F1 overlay.

It is a separate repo and a separate install.

**Provenance**
- The owner `Odrannnn` is a 2022 account with 9 repos and 50 followers. The repo was created 2026-10-21. Its history includes the upstream decomp's (henriquegemignani 905, encounter 74, Antidote 66 …). The port's own commits are by "Odran" (84 of the last 100) and Samuel Greeley; 16 of the last 100 carry AI trailers. The README says parts were AI-assisted.
- The release assets were uploaded by `Odrannnn` from CI artifacts. **All 52 files in `metroid-prime2-port-0.12.0-windows-x86_64.zip` are byte-identical to the `metroid_prime2_port-windows` artifact of run 42264599486.** That run used the windows workflow on hosted `windows-latest`, on commit `36dd3dc5`, which equals tag v0.12.0. (The artifact also has 5 run-time files in `user\` that the zip omits.)
- The workflow is readable and pins its actions by SHA. It links SDL3, zlib, libpng, nod and OpenSSL statically, then checks the imports and a clean-PATH startup.
- **Game data:** the exe is compiled from the decompilation's C++ (the game code remains Nintendo's, per NOTICE). It contains no disc assets; the button glyphs are Kenney CC0. So, like `mprime`, it can be archived.

**Binaries and signatures**
- Unsigned: `metroid_prime2_port.exe` (61 MB, clang-cl), `webgpu_dawn.dll`, `dxcompiler.dll` and `libusb-1.0.dll`. `dxil.dll` is validly signed by Microsoft. A 145 MB `.pdb` ships too.
- **Imports:**
  - WS2_32: the update check over its own OpenSSL TLS client, the LiveSplit TCP client and the 127.0.0.1 test console.
  - crypt32: certificate checks.
  - advapi32: registry read only.
  - shell32 `ShellExecuteW`: opening the data folder or the release page.
  - kernel32 `CreateProcessW`: Rust std, from the nod-rs reader.
  - dbghelp: crash dumps.
  - setupapi: controllers.
- **Strings:** api.github.com, github.com, devblogs.microsoft.com (PIX), the imgui FAQ, index.crates.io (Rust crate paths), retrousb.com (a controller name) and 127.0.0.1. `cmd.exe` appears only in Rust std's batch-argument message. No webhook, pastebin or telegram strings.

**Update check (`platform/port_update_check.cpp`)**
- **On by default.** One GET of `api.github.com/repos/Odrannnn/MetroidPrime2Port/releases/latest` at launch. It only shows that a release exists, and the only link it opens is a `https://github.com/Odrannnn/MetroidPrime2Port/` page in the browser. **It never downloads.**
- The entry sets `MP2_UPDATE_CHECK=0`.
- Discord Rich Presence goes through the local client's IPC and is **off by default**. LiveSplit is opt-in.

**Dump (US)**
- **Metroid Prime 2: Echoes GameCube USA 1.00, `G2ME01`, revision 0.** PAL `G2MP01` and Trilogy `R3ME01`/`R3MP01` are experimental (the USA code runs on their data).
- It accepts .iso, .gcm, .rvz, .wia, .gcz, .ciso, .wbfs and NKit images.
- At mount it checks the disc ID and revision, then reads the last byte of the 8 files that end last (the "cut short" check). It doesn't hash the image; F1 > System > Disc image > Check disc image hashes it against the G2ME01 chunk table on request.
- **The user's `Metroid Prime 2 - Echoes.iso` is G2ME01, revision 0. It is an NKit image** ("NKIT" at 0x200, 1,455,458,304 bytes).
- Its FST is consistent: all 215 files end inside the file (the last at 1,455,456,956), so the port's FST-based reads and its completeness check should pass. nod and the port's own picker both list NKit.

**Handover:** the first argument (`%ROM%`), or `MP2_DISC`, or a picker that remembers `disc_path`. The disc is read live, not extracted.

**Paths:** everything is in `user\` beside the exe: `settings.cfg`, `controls.toml`, the memory card (Dolphin/PrimeHack import/export), save states, `mods\`, `user_textures\`, `metroid_prime2_port.log` and the caches. An older install with `settings.cfg` in `%APPDATA%\Metroid Prime 2 Echoes` keeps using that folder.

**Couldn't verify:** runtime behaviour, including that the user's NKit image mounts (static reading says it will).

**Mitigations:** none needed beyond `MP2_UPDATE_CHECK=0`, which the entry sets. Keep Discord presence off.

---

## Overall
- Add: **mprime2** (Low), and **oot3d** and **crystal** (Low–medium). Their entries are in `<scratchpad>\entries-group-15.json` and pass the validator.
- Don't add **mm3d**: DekUI only takes MM3D USA v1.1, and the user owns the Europe release. That dump stays on the Azahar tile.
- For crystal, ignore its in-app update banner, and consider removing Gold/Silver/Crystal from `pokemon-gen1`.
- oot3d embeds recompiled game code, so its entry has `archive: false`.
