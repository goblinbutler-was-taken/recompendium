# FF9 (Steam 2016 PC) mods audit: Memoria, its Mod Manager catalog, Moguri, Echo-S 9 (2026-11-04)

Static analysis only. Nothing was run, and nothing under the Steam library was modified: I only listed and hashed files there. Downloads are in `<scratchpad>\audit-ff9\`. I parsed the patcher payload with my own reader (`<scratchpad>\tools\memoria-payload.mjs`), which follows the format in `Memoria.Patcher/Program.cs`. Imports and strings came from the existing `pe-imports.mjs` and `dino-strings.mjs` helpers.

| Component | Verdict | Key findings |
|---|---|---|
| Memoria (canary build) | **Low–medium** | CI-built: the release asset is byte-identical to the Actions artifact. Unsigned. The project labels canary "not tested by anyone". The network code only contacts GitHub, with a DNS-over-HTTPS fallback. Its updater asks first and checks SHA-256. It replaces game code, so `archive: false`. |
| Memoria stable v2025.07.04 | **Low–medium** | Hand-uploaded, but every binary carries a valid Authenticode signature from a contributor's open-source certificate. **Its Mod Manager catalog was retired on 2026-06-05** and now shows only an "Update Memoria" stub. |
| Mod Manager catalog | **Low–medium for the mods below; Medium as a whole** | Kept on a GitHub branch and changed through PRs. Downloads come from Dropbox, Google Drive, imgur and personal servers, with **no hashes**. A mod can ship C# DLLs, which the game loads with `Assembly.LoadFile`. |
| Moguri Mod 9.0 | **Low–medium (contents unverified)** | Long-standing, co-authored by a Memoria maintainer, and data only by design. The 2.14 GB archive wasn't downloaded. |
| Echo-S 9 (demo) | **Low** | A fan voice-acting demo with human actors. It contains data only, plus one inert, 4-byte-patched copy of the game's own `SdLib.dll`. Defender: clean. |

**Add it: yes**, as `ff9`. It needs a small launcher change (see "Launcher entry").

---

## The user's install (read-only check)

- `E:\SteamLibrary\steamapps\common\FINAL FANTASY IX` is app 377840, buildid 5378074, 9.72 GB. **It's stock.**
  - No `Memoria.ini`, no `Memoria*` file anywhere, no `.bak` files.
  - Nothing in the folder is newer than the Steam files of 2025-09-02, apart from `Settings.ini` and `x64\FF9_Data\output_log.txt`, which the game itself writes.
  - `x64\FF9_Data\Managed` has only the 12 stock assemblies. `Assembly-CSharp.dll` SHA-256 is `2fd5a4b7…39b8d2` (4,036,608 bytes). Its URLs are the stock Square Enix ones.
- Saves: `%USERPROFILE%\AppData\LocalLow\SquareEnix\FINAL FANTASY IX\Steam\EncryptedSavedData`. Memoria doesn't touch them.

## 1. Memoria (Albeoris/Memoria)

**Provenance**
- The repo dates from 2016 and is MIT-licensed. It has 723 stars, 97 forks and about 1,070 commits. Owner `Albeoris` is a 2013 account.
- Active maintainers: Albeoris 281 commits, Tirlititi 261, snouz 148, DV666 88, SamsamTS 66, barkermn01 58 and julianxhokaxhiu 43. The project is well known; Moguri and Echo-S are built on it.
- **Stable v2025.07.04** is the latest non-prerelease, 16 months old.
  - `Memoria.Patcher.exe`: 23,479,904 bytes, SHA-256 `23b9fb8c…073def`, which matches GitHub's digest. 2.2 M downloads.
  - It was uploaded by SamsamTS by hand. `release.yml` now only creates drafts, so this build can't be tied to a CI run.
  - **Every binary inside is signed**, by `CN="Open Source Developer, Martin Barker"` (Certum Code Signing 2021 CA). That is the contributor barkermn01. The signature is valid and DigiCert-timestamped. The certificate expired 2026-05-11, after the signing date.
- **Canary** is a fixed `canary` tag, re-published by `build.yml` on each push to main and on manual runs.
  - The current asset is from 2026-10-31 13:59, built from commit `77ecee87` by `workflow_dispatch` run 41207634058 on hosted windows-latest.
  - `Memoria.Patcher.exe` is 91,631,813 bytes, SHA-256 `1fcff0dc…fdac1d`. **It is byte-identical to that run's `Memoria-Patcher-Win-x64` artifact.**
  - It's unsigned. The patcher is a self-contained .NET 8 single file.
  - The release page warns that canary "may be prone to crashing and is NOT tested by anyone".
- **Not reproducible by outsiders.** CI decrypts `References/Dependencies.7z` with a secret password. It presumably holds the game's original managed assemblies.
  - The repo's `Assembly-CSharp/` is a rewritten copy of the game's own code.
  - The patcher payload ships that rebuilt `Assembly-CSharp.dll` (5.5 MB) plus modified Square Enix event scripts and assets (`*.eb.bytes`, `FF9_Data\EmbeddedAsset\FA\p_fa.mpc`).
  - **So the entry needs `"archive": false`.**

**What the patcher does** (from `Program.cs`, and the payload listed statically: 1,416 files in canary, 1,423 in stable)
- **Finding the game.** It uses `args[0]` as the game folder. With no argument, it uses the current directory if `FF9_Launcher.exe` is there; otherwise it reads HKLM `…\Uninstall\Steam App 377840\InstallLocation`. It checks that `FF9_Launcher.exe` exists. Registry access is read-only.
- **Payload check.** It verifies the `MEMORIA\0` magic in its trailer, then inflates the gzip payload into the game folder.
  - `{PLATFORM}` files go to `x64\` only; x86 is left alone.
  - It deletes `StreamingAssets\Assets\Resources\CommonAsset\` (a Memoria-only folder from older installs; the stock game has none).
- **Replaced, with backups.** An existing `.exe`/`.dll` is renamed to `.bak` before it's overwritten, unless a `.bak` already exists:
  - `FF9_Launcher.exe` becomes Memoria's WPF launcher;
  - in `x64\FF9_Data\Managed`: `Assembly-CSharp.dll`, `UnityEngine.UI.dll` and `XInputDotNetPure.dll`.
  - `Memoria.ini` and `Settings.ini` are backed up as `*.bak`, merged so your values are kept, and the `.bak` is then deleted.
- **Added** (canary):
  - in the root: `FF9_Launcher.exe.config`, `NLog.dll`, `SharpCompress.dll`, `Ae.Dns.Client.dll`, `Ae.Dns.Protocol.dll`, `Licenses\` and `THIRD-PARTY-NOTICES.md`;
  - `Debugger\x64\Memoria.Injection.*`, a proxy/hook DLL that is used only in the launcher's debug mode and isn't placed where the game loads it;
  - in `x64\FF9_Data\Managed`: `Memoria.Prime.dll`, `Newtonsoft.Json.dll` and `System.Runtime.Serialization.dll`;
  - in `x64\FF9_Data\Plugins`: `JoyShockLibrary.dll`, `soloud.dll` and `SaXAudio.dll`;
  - `x64\XAudio2_9.dll` (Microsoft-signed);
  - `StreamingAssets\Data\…` (CSV game data, 963 effect sequences), `StreamingAssets\Scripts\` (`Memoria.Scripts.dll`, 104 C# sources, and a Roslyn-based `Memoria.Compiler.exe` for modders that nothing invokes automatically) and `StreamingAssets\Shaders\`.
  - Stable also ships `Memoria.SteamFix.exe`, `Debugger\x*\Memoria.Debugger.exe` and x86 copies.
- **Optional "Steam overlay fix"** (a launcher checkbox, with a confirmation prompt). It runs `Memoria.SteamFix.exe` elevated (`runas`), which writes HKLM `Image File Execution Options\FF9_Launcher.exe\Debugger` so that Steam's launch is redirected to `FF9_Launcher.fix`. **Leave it off.** It is a system-wide registry hook, and this audit's rules don't allow changing system settings.
- **Reversible?** Mostly. Steam "Verify integrity" restores `FF9_Launcher.exe` and the three replaced Managed DLLs.
  - It doesn't delete Memoria's extra files, the `.bak` files, `Memoria.ini`, `StreamingAssets\Data|Scripts|Shaders` or mod folders.
  - With the stock `Assembly-CSharp.dll` back, those files are inert: the stock code references none of them.
  - Two other ways back: rename the `.bak` files back, or uninstall the game, delete the folder and reinstall.
  - Saves are untouched either way. Uninstalling or reinstalling doesn't affect saves (Moguri FAQ, matching the code).

**Binaries**
- Native DLLs (canary):
  - `SaXAudio.dll`: kernel32, ole32 `CoInitializeEx` and XAudio2_9.
  - `soloud.dll`: winmm and ole32.
  - `JoyShockLibrary.dll`: setupapi device enumeration and HID `DeviceIoControl`.
  - `Memoria.Injection.dll`: `LoadLibraryW`/`GetProcAddress`/`VirtualProtect` and `GetSystemDirectoryW`. That is a DLL-proxy pattern, debug only.
  - None imports ws2_32, wininet or winhttp.
- `FF9_Launcher.exe` (canary) is a .NET Framework WPF exe (mscoree). Its only URLs:
  - `api.github.com/repos/Albeoris/Memoria/releases/{latest,tags/canary}`;
  - `github.com/Albeoris/Memoria/releases/{latest/download,download/canary}/Memoria.Patcher.exe`;
  - `raw.githubusercontent.com/Albeoris/Memoria/mod-catalog/MemoriaCatalog.xml`;
  - `cloudflare-dns.com` and `dns.google`. `ResilientHttpClient` retries via DoH only when the system DNS fails.
  - It also contains `SteamAPI_RestartAppIfNecessary` and `steam_appid.txt`. Since 2026-09-07 the launcher restarts itself through Steam when started directly, for controller initialisation.
- `Assembly-CSharp.dll`: the same Square Enix URLs and IPs as the stock DLL (`an.sqexm.net` help pages, `10.1.0.144`, `203.172.121.116`), plus one `github.com/Albeoris/Memoria/releases` link. `Memoria.Prime.dll` and `Memoria.Scripts.dll` have no URLs.
- No packers. **Defender: no threats** on both patchers and both extracted payloads.

**Updaters**
- **Canary launcher.** At start it shows an update panel (stable and canary channels); installing an update is a click.
  - It downloads `Memoria.Patcher.exe` to a `.pending` file and verifies its SHA-256 against the GitHub API asset `digest`.
  - It then runs it with `-update <launcher> <pid>`. The patcher kills the launcher, re-patches the folder and restarts it.
  - Integrity is checked, but the digest comes from the same host as the file, so this isn't an authenticity check.
- **Stable launcher.** `CheckUpdates` (on by default) compares `Last-Modified` of `releases/latest/download/Memoria.Patcher.exe`. It asks Yes/No, downloads with **no hash check**, and asks again before running the patcher.

## 2. The Mod Manager and its catalog

- **Source.**
  - Canary reads `https://raw.githubusercontent.com/Albeoris/Memoria/mod-catalog/MemoriaCatalog.xml`: the `mod-catalog` branch, 76 mods, last commit 2026-10-30. Changes arrive through PRs, many from mod authors, and there's a catalog validator (#1518).
  - Stable reads `main/Memoria.Launcher/Catalogs/MemoriaCatalog.xml`. Commit `3d9b250e` (2026-06-05) replaced that file with a single "Update Memoria" entry. **The stable build's catalog is therefore dead**, and so is "Check for updates" in stable: `releases/latest` is still v2025.07.04. To use the catalog you need canary.
- **Downloads.**
  - Hosts: `modcdn.win` (Moguri), Dropbox (`dl=1`), `drive.usercontent.google.com`, `files.dv-modding.fr`, `download.tsunamods.com`, `hiveworkshop.com`, `i.imgur.com`, GitHub release assets, and `ff9.ffrtt.ru`. Stable also scrapes ModDB's mirror page.
  - **The catalog has no hash or size fields.** The only checks are refusing HTML responses, the extension, an archive-type check, and (canary) `SafeRelativePath` against `..` or rooted entries. Archives are extracted with SharpCompress into `<game>\<InstallationPath>\`.
  - Enabled mods are listed in `Memoria.ini [Mod] FolderNames`. Nothing is executed after installing.
- **Code in mods.**
  - Mods are mostly assets (textures, `.bgx` backgrounds, audio, `.mes` text, CSV data, HLSL shaders, which canary validates).
  - **But a mod may ship `StreamingAssets\Scripts\Memoria.Scripts.<Mod>.dll`.** `ScriptsLoader` loads it with `Assembly.LoadFile`, and it runs with full trust inside the game. Gameplay overhauls (Alternate Fantasy, Trance Seek and the like) use this.
  - I found no path for mods to load native DLLs: Unity loads plugins only from `x64\FF9_Data\Plugins`, and mods install into their own folders.
  - Treat each mod as code from its author and its host. That is why the catalog is Medium as a whole.

## 3. Moguri Mod

- **What it is.** Ze_PilOt and snouz (a Memoria maintainer), version **9.0** (2024-08-11); the official page is `sites.google.com/view/moguri-mod`.
  - It provides HD backgrounds (ESRGAN/Stable Diffusion upscales, hand-polished), about 11k redrawn layer edges, model, world-map and UI textures, and FMVs merged with the backgrounds.
  - The site states the AI use openly.
  - Optional extras: "Moguri 30fps videos" (v8.3, DAIN-interpolated; the site itself calls them "wonky" in places) and "Moguri Alt Soundtrack". There is also "Moguri Mod (2020)", the older background set.
- **How it's installed today.** The official instructions are to run the Memoria patcher, then Mod Manager, then Catalog, then Moguri. ModDB is the fallback.
  - Catalog URL: `https://modcdn.win/MoguriMain.7z`, **2,137,393,467 bytes**, `Last-Modified` 2025-07-15. The FAQ says it needs about 5 GB free.
  - `MoguriVideo.zip`: 2,944,893,689 bytes.
  - The catalog requires Memoria 2024-08-04 or later.
- **Not downloaded** (over the 2 GB limit), so its contents and the absence of DLLs are unverified. It is a visual mod and has no reason to ship scripts. After installing, check `<game>\MoguriMain` for `*.dll`/`*.exe`; there should be none.
- `modcdn.win` also serves Tsunamods' files (download.tsunamods.com redirects there). It looks like a shared modding CDN; that is an inference. No hash is published anywhere.

## 4. Echo-S 9

- **What it is.** A fan **voice-acting** mod by **Tsunamods**, the team behind Echo-S 7 (FF7) and Echo-S 8. The voices are **human actors**, not AI:
  - the cast was recruited via a CastingCall.club project (closed May 2022) and named on fan wikis;
  - a 2022 Qhimm thread has the team saying the roles were "largely been cast";
  - no source mentions AI voices.
- **Status.** Still only the **demo** released in Aug 2023. Reports put it at about 4 hours (the opening section); Tsunamods' Patreon lists "Echo-S 9 Battle Only" as work in progress. Every file in the archive is dated 2023 or earlier; the archive was re-uploaded 2026-07-16.
- **Not in Memoria's catalog.** The catalog's only voice mod is "KupoMail", a different project.
- **Distribution.** `tsunamods.com/echo-s-9` links to Memoria's releases and to `https://download.tsunamods.com/?id=6`, which 307-redirects to `https://modcdn.win/echo-s/ff9/Echo-S 9.7z`.
  - Size 502,483,107 bytes, SHA-256 `e773f06d9ea211b7af6d19a5b844ebbc57a57e64bde286e70ebaa156a78c435e`. No hash is published.
  - The 2023 demo also had an installer that set up Memoria; the current download is the manual 7z.
- **Contents** (7,535 entries, 789 MB unpacked, one folder `Echo-S 9\`):
  - `ModDescription.xml` (Name/InstallationPath "Echo-S 9", category Voice Acting).
  - A mod `Memoria.ini`: `[VoiceActing] Enabled=1`, `AutoDismissDialogAfterCompletion=1`, and `[Hacks] DisableNameChoice=1`, because the voices use the default names.
  - `BattleVoiceEffects.txt`, a Memoria battle-voice script (data, NCalc conditions).
  - 3,275 voice lines (`.ogg` plus `.akb.bytes` each) and 1 `.wav`.
  - 820 replacement field/battle event scripts (`*.eb.bytes`, US) and 69 `.mes` text files.
  - 12 FMV audio tracks, one FMV (`ma/fmv015.bytes`) and one battle scene.
  - **`SdLib.dll`** at the mod root. This is the game's own Square Enix sound library (x64; same size and imports as the stock `x64\FF9_Data\Plugins\SdLib.dll`) with **4 bytes changed**, at 0x3e52 and 0xfc38. It's unsigned, with no URLs. At the mod root nothing loads it. **Don't copy it into Plugins.**
  - No other executable content, and no scripts.
- **Install.** Extract the `Echo-S 9` folder into the game folder, then enable it in Memoria's Mod Manager (installed mods are found by their `ModDescription.xml`). Give it priority above Moguri so its FMV015, text and scripts win.
- **Defender:** no threats, on the 7z and the extracted files.
- **Verdict: Low.** Long-standing team, human-voiced data mod, one inert patched game DLL. The only weaknesses are an unhashed download and the redistribution of game-derived files, which is normal for FF9 mods.

## 5. Other well-regarded mods (recommendations only, not audited)

From the current catalog. For a "remaster" playthrough:
- **Memoria's own options** (no mod needed): 60 fps or higher, widescreen, smoothed camera, anti-aliasing and filtering, the PSX font and PSX battle UI layout, battle speed and swirl skip, analog movement, and an improved audio engine.
- **Moguri Mod 9.0**, then **Playstation Sounds** (DV, v2.3): PSX sound effects, 1,540+ files.
- **One** FMV option at most: Moguri 30fps videos, *or* the Ultimate Remaster 2K/4K Video Pack (v1.0.4, Dropbox; AI-upscaled FMVs). They overlap with each other, and with Moguri's merged FMVs and Echo-S's FMV015.
- **Echo-S 9** (manual), or KupoMail (in the catalog, Google Drive; human voice demo to Lindblum). Don't use both.
- UI: **Kupo UI Suite** or **MistwakeUI**, and **PSX Portraits** or **Anniversary Portraits**.

For a second playthrough (gameplay; these ship C# script DLLs):
- **Alternate Fantasy** 6.8 (Tirlititi, a Memoria maintainer): harder, Beatrix recruitable, restored scenes. **Tantalus** 3.6 requires it, and **The Lost Chapters** says it's compatible.
- **Trance Seek** (DV): a full redesign, now through disc 3. **Playable Character Pack** 1.7 says it isn't compatible with Trance Seek, and has small gaps with Alternate Fantasy.
- **Quality of Lifa** (DV): small toggles; give it the lowest priority.

Unverified: whether Echo-S 9's 820 replaced event scripts conflict with gameplay overhauls that also edit field scripts. They probably do, so keep Echo-S to vanilla-plus runs.

## Recommended install flow

1. In the launcher, apply the schema change below and add the `ff9` entry, then press **Install**. It downloads the canary `Memoria.Patcher.exe` into `recomps\ff9\` (not archived).
2. Press **Play** once. The patcher runs windowless against the Steam folder and finishes in seconds. Press **Play** again. That starts Memoria's `FF9_Launcher.exe`, which restarts through Steam, so keep Steam running.
3. In Memoria's launcher, set the options and leave **Steam overlay fix** off. Then go to Mod Manager, then Catalog, and install **Moguri Mod**. Optionally add **Playstation Sounds** and one FMV pack.
4. Download Echo-S 9 from tsunamods.com. Check that the SHA-256 matches the one above. Extract the `Echo-S 9` folder into the Steam folder, enable it in the Mod Manager, and move it above Moguri.
5. **Undo:** Steam, then Properties, then Installed Files, then **Verify integrity**. Optionally delete the leftover Memoria files and mod folders. Then delete `Memoria.Prime.dll` if you want the launcher's Play to re-patch later.

**Without the schema change**, the same result comes from running the downloaded `Memoria.Patcher.exe` once by hand: it finds the Steam folder through the registry. Then use an entry with no `repo`.

## Launcher entry (`<scratchpad>\entries-ff9.json`)

- **Console `PS1`.** libretro `Sony_-_PlayStation` has `Final Fantasy IX (USA).png`, which the launcher's `bestMatch("Final Fantasy IX")` picks, plus snaps. "PC" has no libretro set and would fall back to Wikipedia's lead image.
- **`exePath`** is the absolute Steam `FF9_Launcher.exe`. Memoria replaces it in place, so the same path is the Memoria launcher afterwards.
- **`repo`** is `Albeoris/Memoria`, with `asset` `^Memoria\.Patcher\.exe$` (the Linux and macOS assets have suffixes) and `prerelease: true`.
  - With `prerelease: true` the launcher picks `canary`, the newest release, which is the only build with a working catalog.
  - The fixed tag's `published_at` never changes (2026-05-18), but the existing digest-based "re-uploaded" check (`rebuilt`) catches new canary builds.
  - A bare `.exe` asset installs as itself; Windows bsdtar refuses it ("Unrecognized archive format").
- **`archive: false`**, because the patcher embeds rebuilt Square Enix code and data.
- **`fingerprintPath: "Memoria.Patcher.exe"`**. The current sync code uses `path.join(gameDir, exePath)` for the fingerprint, which breaks with an absolute `exePath`.

**Why it doesn't validate yet.** `validate-entries.mts` reports one problem: `Unrecognized key: "setup"`. With `setup` removed, the entry is valid, apart from the expected "no roms[] spec" warning. The existing setup route can't serve this game:
- `roms[].provide.setup` only runs when that rom spec **matches a file** (`planRoms` does `continue` on no match). There's no dump here, and `validate-entries` rejects specs with no sha1, ids or names.
- `sync.ts` decides "installed" with `exists(paths.exe.path)`. The stock `FF9_Launcher.exe` already exists, so Install would only say "Installed version unknown" and never download the patcher.

**Smallest schema and launcher change** (described only; no source edited):
1. `schema.ts`, on `Game`: `setup: z.strictObject({ exe: z.string().min(1), args: z.array(z.string()).default([]), unless: z.string().min(1) }).optional()`. "Run this (game-relative or absolute) instead of the game until `unless` exists; for patchers applied to a game installed elsewhere."
2. `roms.ts` `planRoms` (or the launch route): after the rom loop, if `game.setup` is set, `plan.setup` is still empty and `resolveGamePath(..., game.setup.unless)` doesn't exist, set `plan.setup = { exe: resolveGamePath(..., game.setup.exe).path, args: game.setup.args.map(expandForGame) }`. Add the usual "First run: … Press Play again" note.
3. `app.ts` `view()`: `needsSetup ||= !!game.setup && !exists(unless)`. The launch route needs no change: `cwd` is the existing Steam folder, and the patcher gets the path as `args[0]`.
4. `sync.ts`:
   - `exeExists = exists(game.fingerprintPath ? path.join(paths.game.path, game.fingerprintPath) : paths.exe.path)`. A tool installed into its own folder that patches a game elsewhere then counts as installed only once the tool is there.
   - Optional: re-run `setup` once after each update, for example by clearing a launcher-side marker. Otherwise `afterUpdate` tells you to run the patcher again; Memoria's own launcher can also update itself.

**Couldn't verify**
- Moguri's archive contents (not downloaded, over 2 GB).
- The contents of `References/Dependencies.7z` (encrypted), and so whether the rebuilt `Assembly-CSharp.dll` corresponds exactly to the public source.
- Echo-S 9's demo length and its compatibility with gameplay mods.
- The exact working directory where `Memoria.log` lands (the Steam root is expected).
- How long the patcher takes on this PC.
