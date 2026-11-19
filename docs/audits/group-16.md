# Group 16 audit: lod, haloce-opence (and haloce compared)

Static analysis only. Nothing downloaded was run, installed or loaded, and nothing under `recomps\` was touched. Downloads and extracts are in `<scratchpad>\audit-<slug>\`. The scripts I wrote for this audit are in `<scratchpad>\g16scripts\`:
- `ed25519-verify.js`: checks a release's `SHA256SUMS.sig` against a raw Ed25519 public key with Node's `crypto`;
- `identify.mts` and `match.mts`: run the launcher's own `identifyFile` / `matchRom` on the user's dumps (read-only).

The user's dumps were only listed and their headers read.

| Slug | Verdict | Built by | Signed? | Network | Self-updater | Entry |
|---|---|---|---|---|---|---|
| lod | **Low** | GitHub-hosted CI (`ubuntu-latest`); `github-actions[bot]` uploads straight into the release | no exe at all (Java); all 95 bundled jars byte-identical to Maven Central / JitPack | GitHub release-list check at every start; Discord RPC (local IPC); first-run JDK download from corretto.aws | notify at start, installs only when you click; **no hash check** | yes |
| haloce-opence | **Low–medium** (network/privacy defaults) | GitHub-hosted CI (`windows-2025`), published by the public workflow; **zip byte-identical to the CI artifact**; Ed25519-signed SHA256SUMS | no; SDL3 byte-identical to official 3.4.16 x86 | public MQTT brokers, STUN, UPnP, master server, HWID HMAC to hosts, Sentry (asks); **no stats uploads** | on by default, asks; **HTTPS only, no hash or signature check** (the entry turns it off) | yes, **replaces haloce** |

**Defender.** I ran `MpCmdRun -Scan -ScanType 3 -DisableRemediation` on both downloads and both extracted trees (the Severed Chains zip and its 541 files; the OpenCE zip, SHA256SUMS, symbols zip and the 17 extracted files). Every scan reported "found no threats".

**Stargazers.** The REST stargazer listing returns 404 for OpenCE (hidden, as for the group-9 repos), so I couldn't sample accounts. Severed Chains' 586 stars over five years, 59 forks and 199 open issues look organic.

---

## 1. lod: Legend-of-Dragoon-Modding/Severed-Chains release-3.0.0 (The Legend of Dragoon, PS1)

**Verdict: low.**
- The release is uploaded by CI on a GitHub-hosted runner, and every file I could check traces to public sources: the game classes to the tag, the 95 libraries to Maven Central / JitPack, and the data files to git.
- No telemetry. The network use is a GitHub update check (no off switch, only notifies) and a first-run Java download from Amazon.
- The two weak spots: neither the JDK download nor the in-game updater checks a hash. The entry leaves updates to Sync.

**What it is.** The game's code was rewritten by hand into Java ("not an emulator, but assembly code disassembled and rewritten in Java. AI was not used"), on LWJGL 3.4.3 (OpenGL, OpenAL, SDL), with a modding API. It is AGPL-3.0 (the GitHub API shows no licence, but `LICENSE` is the AGPL v3 text).

**Dump**
- **All four US discs, as raw .bin (2352-byte sectors).**
- `Unpacker.getIsoReader` reads the primary volume descriptor at sector 16 of every file in `isos\` and wants system ID `PLAYSTATION` and volume IDs **`SCUS94491`, `SCUS94584`, `SCUS94585`, `SCUS94586`** (discs 1-4). It names the European (SCES-03043…03047 ×4 languages), Japanese (SCPS-10119…10122) and Asian (SCPS-45461…45464) discs as "wrong region" and refuses them.
- There is no hash check. A `.cue` is never read: it is too small to hold sector 16, so it is skipped.
- **The user's set fits:** `Legend of Dragoon, The (USA) (Disc 1-4).bin`, single-track `MODE2/2352`. I read their PVDs: the volume IDs are exactly the four above. The launcher reads them as PS1 serials `SCUS-94491`, `SCUS-94584`, `SCUS-94585` and `SCUS-94586` from both the .bin and the .cue. With `ext: ["bin"]` each spec picks the .bin (`match.mts`).

**Handover.**
- There is no CLI, env or picker. The game polls `isos\` (beside `launch.bat`) once a second until all four discs are there.
- It does this **at every start**, not just the first: `unpack()` always waits for the four readers before checking what is already unpacked. So the discs must stay in `isos\`.
- The first start unpacks and patches everything into `files\` (and writes `files\version`). An unpacker-version bump deletes and redoes it.
- The entry copies each disc into `isos\` with `copyTo` (about 2.4 GB, once).

**Java.**
- **No JRE is bundled.** `launch.bat` checks for `jdk25\bin\java.exe`. If it isn't there, it runs PowerShell `Invoke-WebRequest` for `https://corretto.aws/downloads/resources/25.0.0.36.2/amazon-corretto-25.0.0.36.2-windows-x64-jdk.zip`, `Expand-Archive`s it, and renames it to `jdk25`.
- That is HTTPS to Amazon's official host, pinned by version but **not checksum-checked**.
- It then runs `jdk25\bin\java … -cp "lod-game-<commit>.jar;libs/…" legend.game.MainWindows`.
- The exe has to be `launch.bat`, because the jar name carries the commit hash and changes every release. The launcher runs `.bat` files through hidden `cmd /c`, so the first Play shows no window during the roughly 200 MB download.
- On a Java failure the hidden window sits at `pause` until it is stopped.
- Minor upstream bug: `-Xmx2G -ea` come after the main class, so they reach the game as program arguments, not JVM options.

**Locations:** all relative to the working folder (beside `launch.bat`):
- `saves\`;
- `config.dcnf` (global settings) and `config\` (presets);
- `mods\` (mod jars);
- `isos\` and `files\` (the unpacked game);
- `debug.log` (log4j2, overwritten each run);
- `jdk25\`.

**Provenance**
- The org and repo were both created 2021-08-29. **LordMonoxide** (2010 account, 27 followers) has 3,278 of 4,545 commits. The other contributors are theflyingzamboni 588, avionanx 123, Illeprih 100, LatchGameDev 99, Ink230 98, Zychronix 97, warblgarbl 81 and more.
- None of the last 100 commits before the tag carry an AI co-author.
- `release-3.0.0` (commit `ab5dfe5b`) was built by run **38989949433**, "Create Release" (`publish-release.yml`, `workflow_dispatch` by LordMonoxide), on a **GitHub-hosted `ubuntu-latest`** runner from 01:13:48 to 01:16:11 on 2026-10-17.
- The workflow cross-builds every platform with Gradle and JDK 25 (Temurin). `ncipollo/release-action` uploads the zips straight into a draft release, so there is no artifact to compare. The six assets were uploaded by `github-actions[bot]` at 01:15:33–01:16:03, inside the run.
- My download's SHA-256 `164716cb…` equals the GitHub digest.
- The workflow also runs a "meta scraper" (`Severed-Chains-Metadata-Utility`) that uploads script metadata to the project's wiki with repository secrets. That is a build-side step; nothing from it ships except `patches\meta\*.csv`, which are in git.
- `devbuild` is a rolling, non-prerelease tag whose assets are replaced on every push (last 2026-11-02). The entry's `releaseTag: "^release-\\d"` keeps Sync on proper releases.

**What's in the zip (541 files, 134 MB)**
- `lod-game-ab5dfe5b….jar` (1,316 classes). **Every class has a same-named source in the shipped `-sources.jar`.** All 1,318 files in that sources jar equal the git blobs at the tag, except `Version.java`, which CI rewrites with `sed` (build number, commit, `release` channel, timestamp).
- `updater.jar`: a fat jar.
  - Its 8 `legend/core` entries are byte-identical to the game jar's.
  - Its 54 DLLs are byte-identical to those in Maven Central's `javafx-graphics-21.0.1-win.jar`.
  - The rest is JavaFX, log4j and org.json classes.
- `libs\`: **95 jars, every one byte-identical to its published artifact.**
  - 94 from Maven Central: 49 found by SHA-1 search, 45 checked against `repo1.maven.org` `.sha1` files. They include LWJGL 3.4.3 and its natives, JavaCPP/FFmpeg 8.0.1, OpenCV, Tesseract, JavaFX 21.0.1 and log4j 2.26.1, plus the project's own `org.legendofdragoon:mod-loader`, `script-recompiler` and `mogul-dabas`.
  - `discord-game-sdk4j-v1.0.0.jar` matches JitPack's SHA-1 and MD5. It is pure Java (the Discord IPC protocol), with no native library.
  - All native code in the package comes from these jars. There is no exe.
- **439 data and support files** (gfx, lang, patches, `gamecontrollerdb.txt`, `log4j2*.xml`, `README.md`, `LICENSE`, `credits.txt`, `gpu-optional-setup.bat`, `launch.conf`) are byte-identical to git at the tag. The exceptions:
  - `launch.bat` differs only by Gradle's templating (`compiled="true"`, the jar list);
  - `isos\help.txt`, `mods\help.txt` and `patches\meta\config.conf` are generated by CI (a default settings dump).

**Network and process use (source at the tag)**
- `Updater.java`: one GET of `https://api.github.com/repos/Legend-of-Dragoon-Modding/Severed-Chains/releases` per start, release builds only, with **no setting to turn it off**.
  - It picks a tag starting with the build's channel or `release`, published after the build time, and shows "Update Available" on the title screen.
  - Nothing is downloaded until you click it.
- `SelfUpdater` / `UpdaterApplication`: clicking starts `jdk25\bin\java -jar updater.jar <url> <dir> <pid>`.
  - It downloads the asset's `browser_download_url` over HTTPS (redirects followed) with **no hash or signature check**, extracts it to a staging folder and copies it over the game.
  - It never touches `saves`, `mods`, `isos`, `files`, `jdk25`, `config.dcnf`, `launch.conf` or `updater.jar`, and it removes jars the new release no longer has.
  - The entry relies on Sync instead.
- `DiscordRichPresence`: always on when the Discord client runs. It uses local IPC only; the large image is `legendofdragoon.org/discord-int/disco.png`, fetched by Discord.
- **Searches across the source:**
  - `ProcessBuilder` appears only in `SelfUpdater`;
  - no sockets, `Runtime.exec` or registry access;
  - no webhook, pastebin or telegram strings.
- The other URLs are About-screen links (Discord, YouTube channel, wiki, GitHub).
- **Mods** (`mods\*.jar`) load as full-trust Java through the mod loader. None ship.

**Scripts (both read)**
- `launch.bat`: described above.
- `gpu-optional-setup.bat`: an interactive menu that only runs `reg add/delete "HKCU\Software\Microsoft\DirectX\UserGpuPreferences" /v <jdk25\bin\java.exe>`, Windows' per-app GPU preference. It is optional and never run automatically.

**Game data:** none in the zip.
- `gfx\` is the project's own art: a title menu set in a system font, key-item icons, element icons, the logo, a 5 MB `intro.mp4` splash and shaders.
- `patches\` holds script `.diff` files, CSV metadata and one replacement texture (`chester.tim`, a fix for a swapped face).
- The Java is a hand translation of the game's code. That is the same situation as the decomp ports (soh, perfectdark, haloce), and the project has hosted these builds publicly on GitHub since 2021. So the entry keeps the default `archive: true`.

**Couldn't verify:**
- a rebuild of the game jar (that would mean running Gradle's build scripts);
- how big `files\` grows after unpacking;
- in-game behaviour.

---

## 2. haloce-opence: OpenCommunityEdition/OpenCE build-343 (Halo: Combat Evolved, original Xbox)

**Verdict: low–medium.**
- Provenance is the best of any Halo build so far:
  - the public workflow publishes the release itself;
  - the zip is byte-identical to the downloadable CI artifact;
  - SHA256SUMS carries a valid Ed25519 signature.
- The rating comes from the network defaults, which are lighter than ChupathingyCE's but still notable (below), and from an in-game updater that checks nothing beyond HTTPS. The entry turns that updater off.

**Dump**
- An Xbox disc image of Halo: CE, **any version or region**. PAL maps are converted to play like NTSC.
- `port/linux/src/xiso.c` (used on Windows too) reads an **xiso** (partition at 0) or a **full redump ISO**: it tries `0x0FD90000`, `0x02080000` and `0x18300000` for `MICROSOFT*XBOX*MEDIA`.
- No hash is checked.
- **The user's `Halo (USA).iso` (4,699,979,776 bytes) is an xiso**: `MICROSOFT*XBOX*MEDIA` is at offset 0x10000, and nothing is at the XGD partition offsets. It fits.

**Handover**
- If `maps\` is missing at start, a message box offers to extract it.
- If an `.iso`/`.xiso` sits **beside `halo.exe`**, it is used without a picker. Otherwise "Yes" opens a file picker.
- It writes `maps.partial\` and renames it to `maps\` when done (about 2 GB, beside the exe).
- There is no CLI or env option for the image. `HALO_DATA_ROOT` / `paths.data` only point at an already-extracted maps folder.
- The entry matches the ISO by name (so the emulated Xbox tile goes) and leaves the import to the picker. A `copyTo` would leave a second 4.7 GB copy in the game folder.

**Locations (Windows)**
- Beside `halo.exe`: `config.toml`, `brokers.txt`, `masters.txt`, `maps\`, `custom_maps\`, `mods\`, `debug.txt` (the data root's log), `halo.log` (the port's log; a release build has no console), `bans.txt`, `cheaters.txt`, `crashes\`, `player.key` and `pass-*.bin`.
- Saves and profiles: `%APPDATA%\halo`.
- The invite-link key is `%LOCALAPPDATA%\halo-ce-universal.key`.

**Provenance**
- The repo was created 2026-09-26 and moved to the org `OpenCommunityEdition` (created 2026-10-05). Its history starts 2025-11-27 with punpckhdq's decompilation (Xbox build 2342), via bnunu/halo-1. There were 4,908 commits at the tag, which is AGPL-3.0-or-later (CC0 before the licence change).
- Contributors: cybersecurity (MrBruh, 2013 account) 663, jonas 290, bnunu 145, MrMilenko 106, xshxdex98 92, punpckhdq 90 and many more. The repo has 1,957 stars and 288 forks.
- The last 100 commits (2026-10-29 to 11-06): cybersecurity 67, Erik117-debug 16, others 17. **46 carry an AI co-author.** `AGENTS.md` is checked in, and ChupathingyCE's README says both the decompilation and OpenCE "were made with heavy use of generative AI".
- **CI-built and proven:**
  - run **42203711508** (push of `fc9deb0b` to main by cybersecurity, 2026-11-06);
  - the `windows` job ran on a GitHub-hosted `windows-2025` runner at 10:34–10:39;
  - the `release` job zipped the artifacts, signed SHA256SUMS and ran `gh release create build-343` as `github-actions[bot]` at 10:47.
- **All 17 files of `halo-windows-release.zip` are byte-identical to that run's `halo-windows-release` artifact**, which is still downloadable.
- `SHA256SUMS` matches my downloads and the GitHub digests (zip `4804ccee…`). Its `.sig` **verifies (Ed25519) against `deploy/release-key.pub`** (`d04e8b10…9376`, committed 2026-10-26).
- Every successful build of main becomes a release, often several a day, and **only the newest five are kept**: older tags are deleted. The launcher's archive repo covers rollbacks.

**Binaries**
- `halo.exe` (22.8 MB, 32-bit, large-address-aware) and `SDL3.dll` are unsigned.
- **`SDL3.dll` is byte-identical to `lib\x86\SDL3.dll` in the official `SDL3-devel-3.4.16-VC.zip`** (`47d508b4…`).
- `halo.exe` imports:
  - WS2_32, IPHLPAPI, **WinHTTP**, bcrypt (random), WINMM and SDL3;
  - dbghelp `MiniDumpWriteDump`;
  - `CreateProcessW`: the crash helper `halo.exe --crash-report` / `--crash-upload` (`win32_crash.c`) and the updater's relaunch (`win32_update.c`);
  - `OpenProcess` + `ReadProcessMemory`: the crash helper reads the crashed game's module headers (PE debug directories) for the minidump; `win32_p2p.c` checks the PID of the invite pipe's server;
  - **ADVAPI32 registry writes**: `posix_register_url_scheme` writes `HKCU\Software\Classes\halo` and `…\shell\open\command`, **the same key ChupathingyCE writes**;
  - registry reads of `MachineGuid`, and `GetSystemFirmwareTable('RSMB')` for the SMBIOS UUID (the hardware ID).
- **Domains in the exe:**
  - `api.github.com/repos/OpenCommunityEdition/OpenCE/releases/latest`;
  - `github.com/…/releases/download/build-%ld/halo-windows-release.zip`;
  - `master.opencommunityedition.com`;
  - `o4512207906603008.ingest.de.sentry.io`;
  - the brokers `opence.milenko.org`, `broker.emqx.io`, `broker.hivemq.com` and `test.mosquitto.org`;
  - STUN `stun.l.google.com` and `stun.cloudflare.com`;
  - font and SMAA documentation links.
- No webhook, pastebin or telegram strings.

**Network and privacy defaults (port_config.c at the tag)**
- **No stats or telemetry uploads.** There is no equivalent of ChupathingyCE's `report_*` settings.
- `network.online = true`: hosting makes an invite link.
  - Peers meet through **all four MQTT brokers**. Three are public third-party test brokers; `opence.milenko.org` appears to be run by MrMilenko, ChupathingyCE's maintainer.
  - Peers find their addresses through STUN.
  - `network.allow_upnp = true`: it asks the router to forward a port when hosting or when a join is slow.
- `network.host_public = true` and `public_lobby = true`: an Internet game you host starts **PUBLIC** in everyone's server browser. The browser also asks `master.opencommunityedition.com` for its signed list.
- When you join, the host gets your **hardware ID**: an HMAC-SHA-256 of the SMBIOS UUID (else MachineGuid) with the key `"halo-ce-universal hardware id v1"`, the same as ChupathingyCE's. Hosts keep it for bans.
- `network.join_from_clipboard = true`: when the game comes to the front, it joins any invite link it finds on the clipboard.
- `map_share`, `map_seed` and `map_download = true`: Custom Edition maps pass between players, torrent-style. A downloaded map's scripts are limited.
- Voice chat: push-to-talk by default; lobby voice is on when you host.
- Discord: only a game you host shows, with a join secret.
- `crash_reports.upload = "ask"`: Sentry gets a minidump (stacks, registers and the module list, not other memory) plus `halo.log`, and only after you say Yes. It asks once, and Yes means every time.
- Every setting has an env override (`HALO_NET_*`, `HALO_CRASH_REPORTS` and so on). System Link and split screen need none of the internet machinery.

**Updater (port/linux/src/updater.c, win32_update.c)**
- `update.auto = true`. At start, on a background thread, it asks `releases/latest`, then **asks** Yes / No / Do not ask again.
- Yes downloads `halo-windows-release.zip` over HTTPS (WinHTTP, Windows certificate store), unpacks it, renames the old files to `.old` and relaunches.
- **It checks neither SHA256SUMS nor the signature**, so it is weaker than ChupathingyCE's signed-manifest updater.
- The entry sets **`HALO_UPDATE_AUTO=false`** (`config_text_is_false` accepts `false`), so updates come from Sync.

**Scripts:** none shipped. The data files are `gametypes\*.toml`, `brokers.txt`, `masters.txt` (empty, so the built-in master is used), `init.txt.example` and licences.

**Game data:** the zip has no maps, sounds or art from the game.
- The exe embeds the project's own high-res HUD, title and button redraws (SVG-made) and the Overpass and Newtown fonts.
- `halo.exe` is the decompilation compiled. It is the same situation as `haloce`, so the entry keeps `archive: true`.

**Couldn't verify:**
- what passes through the brokers and the master server, beyond the source's description;
- in-game behaviour (nothing was run).

---

## 3. OpenCE or ChupathingyCE (`haloce`): keep one

ChupathingyCE "began as a fork of OpenCE … the code is theirs up to October 9, 2026" (its README). Since then it has its own code, but it still takes OpenCE fixes and stays network-compatible with OpenCE build-334 (network version 41). The two take the disc the same way.

| | **OpenCE (build-343)** | **ChupathingyCE (`haloce`, v0.8.1d installed; v0.9.0b upstream)** |
|---|---|---|
| Provenance | Public `build.yml` publishes as `github-actions[bot]`; **zip byte-identical to the CI artifact**; signed SHA256SUMS verified | Private `ChupathingyCE/command` workflow uploads as MrMilenko; artifacts deleted, matched by PDB path and link time only |
| Activity | 1,957★, 288 forks; about 100 commits in 8 days from several people; a release per green main build, last five kept | 128★, 22 forks; about 100 commits in 2 days, all MrMilenko; three releases on 2026-11-06 |
| Default uploads | **None** | **Stats on by default**: scoreboards and Delta Stats (kills with positions, accuracy, medals) to `stats.chupathingy.org` with your player ID |
| Discord | Only a game you host | Presence `full` (always, with a Join button) |
| Shared with the other | MQTT brokers (three public test brokers plus a MrMilenko broker), STUN, the same hardware-ID HMAC sent to hosts, `halo://` in HKCU, crash reports that ask first | same |
| Only this one | UPnP on; public hosting by default; clipboard join; map seeding; master server | — |
| Updater (both on by default, both ask; the launcher turns both off) | HTTPS only, no hash/signature | Ed25519-signed manifest + SHA-256 (better) |
| Disc | First-start prompt; xiso or full ISO, any region; also auto-uses an `.iso` beside the exe; no CLI | First-start prompt; xiso or full ISO, any region; no CLI |
| Build | 32-bit, OpenGL 4.5; **no Bink video** (skips the few movies) | 64-bit; Bink movies via FFmpeg |
| Extras | 128 players, dedicated servers and a master server, web/Android cross-play, Custom Edition maps, mods | Stats site, its own server browser, the same CE map support |

**Recommendation: keep OpenCE (`haloce-opence`) and remove `haloce`.**
- It is the upstream, with the larger and more active community.
- Its releases are provably CI-built and signed.
- It sends nothing by default beyond what internet play needs, while ChupathingyCE uploads match stats tied to a player ID.
- What you lose: the Bink movies (intro and credits; the cutscenes are in-engine) and a 64-bit exe. ChupathingyCE also has the better self-updater, but the launcher disables both.
- Notes on switching:
  - Saves don't carry over (`%APPDATA%\ChupathingyCE` and `%APPDATA%\halo`).
  - Copying `recomps\haloce\maps` into `recomps\haloce-opence\maps` skips the 2 GB re-import.
  - With only one installed, the `halo://` handler stops flipping between the two.
- Both projects are moving fast and leaning heavily on AI. Re-audit at a later build if either changes its network defaults.

---

## Overall
- **lod**: add (entry written). Low risk. Play copies the four US .bins into `isos\`, and the first Play downloads Corretto JDK 25 in a hidden window (run `launch.bat` once by hand to watch it). Ignore the title screen's "Update Available" and let Sync update.
- **haloce-opence**: add (entry written; it sets `HALO_UPDATE_AUTO=false`) and **remove `haloce`** so there is one Halo CE tile. Before going online, consider `network.host_public = false`, `join_from_clipboard = false` and `allow_upnp = false` in `config.toml`.
