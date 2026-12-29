# Security audits (2026-10-23)

These are static audits of the riskiest projects in the library. Nothing was run. For each project the auditors checked:
- the source at the installed tag;
- release provenance (who uploaded the asset, whether CI built it);
- signatures, imports, and URLs/domains inside the binaries;
- every shipped script;
- bundled third-party tools against their official releases;
- self-updaters;
- a Defender on-demand scan.

Full reports are in this folder: [smm2.md](smm2.md), [group-1.md](group-1.md), [group-2.md](group-2.md), [group-3.md](group-3.md), [group-4.md](group-4.md), [smrpg.md](smrpg.md), [earthbound.md](earthbound.md), [dinoplanet.md](dinoplanet.md), and the 2026-10-27 batch in [group-5.md](group-5.md) to [group-13.md](group-13.md).

## 2026-12-29 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Final Fantasy X (FFX Recomp) | **low-medium** | add (`ffx`) | Source-available PS2 recomp that compiles the game on your PC from a European (English SCES-50490) or Japanese International disc; the US disc doesn't work and no FFX port is in the catalog; only network is a read-only daily GitHub tag check; zip hand-uploaded (CI workflow exists, attestation not verified), one-month-old account, AI-assisted engine. [group-53](group-53.md) |

## 2026-12-29 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Shadow of the Colossus (Awakening of Mono) | **low-medium** | held | Four-day-old, single-contributor GPL C++ port of the PS2 game's own code, built, attested and uploaded by GitHub Actions (unsigned; digest matches, Defender clean), with no updater or telemetry in 1.0.0 and only a loopback test co-op layer; it ships disc-keyed encrypted game-over images and text and would need archive off, but it accepts only the European disc SCES-53326, so it is held (the US disc is already covered by sotc). [group-52](group-52.md) |
| Skate 2 (ReXGlue Recomp) | **low-medium** | add (`skate2-recomp`) | Young one-author ReXGlue recompilation, hand-built and unsigned with no CI; no network, updater or telemetry of its own; needs one exact extracted default.xex revision (region not stated); exe is recompiled game code so archive is off; alternative to skate2. [group-52](group-52.md) |
| Mario Party 1, 2 and 3 combined (Mario Party Trinity: Recompiled) | **low-medium** | add (`marioparty-trinity`) | AI-written GPL N64Recomp program by the n64hub team behind the single Mario Party ports that plays all three USA ROMs as one game; there is no CI, so every release is hand-uploaded, unsigned and unattested (digest matches, Defender clean); its update check asks before downloading and SHA-256-checks the archive, and stays off when RECOMPLAUNCHER_DATA is set (as the entry does); netplay (ntfy.sh, UPnP) is hidden behind MPNET_ONLINE=1 and its engine source wasn't in the checkout. [group-52](group-52.md) |
| Final Fantasy X (FFX Recomp) | **low-medium** | held | Source-available ps2-native-recomp port that compiles the game on your PC from your own disc with a bundled LLVM-MinGW; ships no game code, and its once-a-day GitHub version check only shows a notice (update_check = off turns it off). Releases are hand-uploaded from a one-month-old account, the attestation output was empty and the launcher exe was never scanned. Held because only European (SCES-50490 to 50494) and Japanese International (SLPS-25088) discs work, not the USA SLUS-20312. [group-52](group-52.md) |

## 2026-12-26 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Secret of Mana (Secret of Mana Remastered) | **low-medium** | add (`secretofmana`) | Same author and Builder model as aladdin: a 5-day-old CC0 repo whose hand-uploaded, unsigned release (digest matches, no CI or attestation) builds the native game from your US ROM; LAN play opens UDP only on Host/Join, no update check or telemetry; the exe carries reconstructed game code and a hi-res title painting, so archive is off. [group-51](group-51.md) |

## 2026-12-25 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Tomodachi Life: Living the Dream (TomodachiLife-recomp) | **medium** | not added | Hand-uploaded, unsigned, no CI; every INSTALL first downloads the unreleased main branch from GitHub with no hash check, overwrites its own scripts and sources and runs them, and the launcher gives no way to turn that off. [group-50](group-50.md) |
| Halo 2 (Halo 2 Decompiled) | **low-medium** | add (`halo2`) | Three-month-old, mostly AI-agent-built GPL port compiled from a complete byte-matching decompilation of the US 2004 Xbox disc (archive: false, takedown risk). The 32-bit Windows test builds are hand-uploaded prereleases, unsigned and unattested, with self-built FFmpeg Bink DLLs; the zip matches GitHub's digest and Defender found nothing. The only network use is LAN System Link (UDP 31000-31006, firewall prompt at first start), with no updater or telemetry; it copies your disc image to %LOCALAPPDATA%\halo2-port once. [group-50](group-50.md) |
| Dead or Alive 3 (DOA3 Recomp) | **low-medium** | add (`doa3`) | Single-author xboxrecomp port of the US Xbox disc (title 54430001), built and uploaded by GitHub Actions on every push; the zip matches GitHub's digest and Defender found nothing, but it is unsigned with no attestation and no licence file (MIT claimed). The exe holds the game's translated code (archive: false). Its Check for Updates button swaps the exe with no hash check and no off switch. Online play (STUN, UPnP, direct UDP) runs only when you host or join. The disc image is picked in the game's own first-run window. [group-50](group-50.md) |

## 2026-12-23 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| MOTHER 3 (Mother3Recomp) | **low-medium** | held | gbarecomp static recompilation of the Japan-only GBA MOTHER 3, needing the Japanese ROM (or the English fan-translation v1.3 ROM) plus a GBA BIOS, so no US dump exists; hand-built unsigned releases from a two-month-old account, the exe embeds recompiled game code from a private corpus, Defender clean, with a debug TCP server and a shared toolchain-update string that couldn't be traced. [group-49](group-49.md) |

## 2026-12-23 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Star Wars Episode I: The Phantom Menace (OpenPhantom) | **low-medium** | held | MIT, open-source in-memory patch set for the 1999 PC game with opt-in co-op through the project's relay and no update check or telemetry; binaries are hand-uploaded and unsigned with no attestation. Held because the zip only patches a game already installed from the original CD by the GUI installer exe, and the game is sold on neither Steam nor GOG. [group-48](group-48.md) |

## 2026-12-21 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Enter the Matrix (Enter the Matrix Remastered) | **low-medium** | add (`enterthematrix`) | Two-day-old, Claude-written MIT XBE Recomp port that builds the game code on your PC from your US Rev 1 Xbox xiso with bundled (unsigned) clang/lld, so no game code ships; the zip matches GitHub's digest and Defender found nothing, but it is hand-uploaded and unsigned with no CI or attestation, and it has no updater or telemetry (Winsock is system-link emulation only); archive: false for an uncredited launcher music track. [group-47](group-47.md) |

## 2026-12-18 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| SSX 3 (ssx3-decomp) | **low-medium** | add (`ssx3`) | Two-month-old, agent-assisted MIT Rust port of SSX 3 whose release is only a CI-built, unsigned build launcher (no attestation, Defender clean); it compiles the game on your PC from your US SLUS-20772 disc with a Rust/MSVC toolchain you install yourself, so no game code ships. It checks GitHub at every start with no off switch, updates itself only on a click (SHA-256 checked), and fetches the tag's source without a hash when you click Update and build. [group-46](group-46.md) |
| Grand Theft Auto VI (VODKA) | **medium** | not added | Not a port but an Xbox Series compatibility layer for GTA VI forked from the DMCA'd VIctory (kept out since group 38), from a 12-day-old repo with 13.8k stars whose hand-uploaded, unsigned builds have no CI or attestation, whose launcher updater (asks first, checked only against the same release's SHA256SUMS, with a non-GitHub mirror) has no Windows off switch, and which needs a decrypted Xbox Series game folder Recompendium can't hand over; Defender clean. [group-46](group-46.md) [group-46](group-46.md) |
| Super Mario Galaxy 2 (FaceShip) | **low-medium** | held | Six-day-old GPL Rust static recomp of the US Wii disc (SB4E01) with no game code shipped and hash- or signature-checked downloads, but the only Windows asset is a hand-uploaded, unsigned, unattested setup exe that installs Rust and Microsoft's C++ Build Tools (about 5 GB) and compiles the game on your PC; held until there is a Windows zip Recompendium can extract. [group-46](group-46.md) |

## 2026-12-12 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Grand Theft Auto: San Andreas (GTA SA PS2 Recompiled) | **low-medium** | add (`gtasa`) | Three-week-old, single-author GPL PS2Recomp port whose release is source only (the Windows, Linux and macOS zips are one hand-uploaded file, no CI or attestation): your US v1.03 disc is recompiled and built locally with SHA-256-pinned llvm-mingw/CMake/Ninja, but libraries are tag-pinned and the Windows FFmpeg DLLs come unhashed from a third-party account; the game has no network code and the update checker is only in its own launcher, which the entry doesn't use; needs Python and Git installed; archive: false (game screenshots). [group-45](group-45.md) |
| Gran Turismo 6 (Gran Turismo 6 PC) | **low-medium** | add (`gt6`) | Five-week-old, single-author GPL launcher that wraps an RPCS3 with GT6 patches, takes a decrypted US BCUS98296 disc and gets firmware and updates from Sony. The zip matches GitHub's digest, Defender found nothing and CI built it on the tag, but it is hand-uploaded and unsigned with no attestation. It checks GitHub at every start with no off switch, updates itself only on a click (SHA256SUMS-checked), and downloads unpinned patch files. Launcher art with the GT6 and Polyphony logos ships, so archive: false. [group-45](group-45.md) |
| Halo 3: ODST (Halo 3: ODST PC Port) | **low-medium** | add (`halo3odst`) | Sister port of halo3 by the same author, built from a decompilation of the US Campaign Disc 1 (archive: false, takedown risk). The zip matches GitHub's digest and Defender found nothing, but it is two weeks old, has no licence, is hand-uploaded and unsigned with no CI or attestation, and bundles a shader pack built outside the repo. Its silent self-updater is turned off with ODST_NO_UPDATE=1. It signs in to the third-party SlopBox Live by default: empty live_server in halo3_odst.ini to stay offline. [group-45](group-45.md) |
| Donkey Kong Country Returns HD (Unbarreled) | **low-medium** | add (`unbarreled`) | DKCR Recomp renamed and re-uploaded by the same author after the old repo was taken down: MIT and LAS Recomp-based, no game code shipped, and the zip matches GitHub's digest with Defender clean. It is hand-uploaded and unsigned with no CI or attestation, from a young account, almost entirely AI-written. The only network use is a read-only GitHub release check, turned off with LARECOMP_NO_UPDATE_CHECK=1. It builds from your 1.0.0 or 1.1.0 exefs/romfs; alternative to dkcr. [group-45](group-45.md) |

## 2026-12-11 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Captain Toad: Treasure Tracker (SuperTreasure) | **low-medium** | add (`captaintoad`) | Six-day-old MIT Switch recompilation from the Super3D author, on the same runtime. Your 1.4.2 exefs/romfs are rebuilt locally with a bundled Python, clang and shader toolchain, and no game code ships. The zip matches GitHub's digest and Defender found nothing, but it is hand-uploaded and unsigned (no CI or attestation) and likely AI-assisted. Its GitHub self-updater installs only on a click (SHA-256 checked, unsigned) and turns off with SUPERTREASURE_MANAGED; Nextendo online play is opt-in. [group-44](group-44.md) |

## 2026-12-09 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Mega Man X2 (MMX2 Recomp) | **low-medium** | add (`mmx2`) | snesrecomp port of the USA cartridge by mstan (same design as mmx/smrpg). The zip matches GitHub's digest, Defender found nothing, and there's no update check or telemetry, but it is hand-uploaded and unsigned with no CI run on the tag or attestation, and the build commits in SOURCE.json differ from the tag. The shared launcher asks before downloading a toolchain (hash check not verified). The exe holds recompiled game code and box art ships, so archive: false. [group-43](group-43.md) |
| Harvest Moon (HarvestMoonSnesDecomp) | **low-medium** | add (`harvestmoon-snes`) | C decompilation of SNES Harvest Moon built and uploaded by GitHub Actions on the tag, no ROM or assets in the zip (but the game's code rewritten in C, so not archived), unsigned and Defender clean, a read-only GitHub update check only when its menu opens with no off switch; young AI-assisted repo, PolyForm Noncommercial. [group-43](group-43.md) |

## 2026-12-08 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Skate 2 (Skate 2 Rust Port) | **low-medium** | add (`skate2`) | Seven-week-old, AI-assisted GPL Rust rebuild with hand-uploaded unsigned builds (no CI or attestation); it checks GitHub at every start with no off switch, but only installs an Ed25519-signed, SHA-256-checked update after asking, and goes online only when you choose Online. [group-42](group-42.md) |

## 2026-12-07 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| The Legend of Zelda: Phantom Hourglass (Phantom Hourglass Recomp) | **low-medium** | held | GPL-3.0, CI-built single unsigned exe that compiles the game from your own US dump with its bundled clang. No network on PC, only a bug-report link you click. No attestation; the sister SpiritTracks.exe was the file scanned, not PhantomHourglass.exe itself. not added automatically: asset regex doesn't match the release's file (SpiritTracks.exe). [group-41](group-41.md) |
| Metroid Prime Hunters (MetroidPrimeHuntersRecomp) | **low-medium** | add (`mph`) | ndsrecomp port of the US DS cartridge (AMHE rev 0) by mstan, hand-uploaded and unsigned with no CI or attestation, AI-assisted; Wiimmfi online play only from the game's WFC menu and an asks-first toolchain download in the launcher (hash check unverified); the runner and prebuilt shards hold the recompiled game code and Nintendo box art ships, so archive: false. [group-41](group-41.md) |
| The Legend of Zelda: The Minish Cap (MinishCapRecomp) | **low-medium** | add (`minishcap-recomp`) | gbarecomp static recomp of the USA cartridge by mstan (same layout as emerald): digest matches and no update check or telemetry, but it is AI-written, hand-uploaded and unsigned with no CI or attestation, has opt-in netplay (Discord sign-in for lobbies) and self-heal via a bundled TinyCC; alternative to minishcap, archive: false (recompiled code, retail box art). [group-41](group-41.md) |
| Tony Hawk's Project 8 (Project8Native) | **low-medium** | add (`thp8`) | ReXGlue static recomp of the World/USA-Europe v1.0 disc with no network code, updater or telemetry, but the game, runtime and tools are hand-built and unsigned with no attestation (CI builds only the launcher), the tag moved after release, the Windows build is a Wine-tested preview, and the exe plus 14 bundled shaders are translated from the game despite the package's 'nothing derived' claim (archive: false). [group-41](group-41.md) |

## 2026-12-06 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| A Link to the Past (Relic of the Past) | **low-medium** | held | CI-built MIT Electron launcher around the zelda3 decompilation (WASM), but the latest release's only Windows asset is an unsigned, unattested web-bootstrapper setup exe (a portable zip appears only on occasional full releases), and its asks-first Velopack updater lives in a private package; held until every release has a Windows zip. [group-40](group-40.md) |
| Need for Speed: Carbon (SpeedBreaker: Carbon) | **low-medium** | held | Clean GPL XenonRecomp source with no network code on Windows, but hand-uploaded with no CI, and the Windows zip lives only in separate -windows-beta prereleases that the audit script skipped, so no package was downloaded or scanned; re-run on that zip (USA Collector's Edition disc, archive: false). [group-40](group-40.md) |
| The Binding of Isaac (IsaacRecomp) | **low-medium** | add (`bindingofisaac`) | Static recomp of the Flash game that reads everything from your Steam Isaac.exe; no network, updater or telemetry, but the account and repository are two months old, Windows builds are hand-uploaded and unsigned, and the exe embeds the game's translated code (archive: false). [group-40](group-40.md) |

## 2026-12-05 batch (nightly Radar audit)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Hyrule Warriors: Age of Calamity (AoC Recomp) | **low-medium** | add (`aoc-recomp`) | Hand-built, no attestation; rebased on AgeOfCalamityRecomp with a pt-BR menu, same build from your 1.3.0 NSPs (hash-pinned MSYS2/DLSS, unpinned pacman packages), no network in the game. Alternative to `aoc`; `archive: false` (bundles official key art). [group-39](group-39.md) |
| Grand Theft Auto VI (CGBJ) | **medium** | not added | Repository gone (GitHub 404), so there are no releases, files or source to audit. The Radar says it is a 'private' build of VIctory, which Take-Two DMCA'd, and its 'PortWatch-verified' and performance claims can't be checked. [group-39](group-39.md) |
| Super Mario Odyssey (Odyssey Recomp) | **low-medium** | add (`odyssey-recomp`) | MIT LAS Recomp-based SMO 1.0.0 port with no game code shipped and a matching digest, but a young single-maintainer AI-assisted repo with hand-uploaded unsigned builds and an auto-downloading, unhashed updater (off via ODYSSEY_UPDATE_CHECK=0); added as an alternative to smo. [group-39](group-39.md) |
| Panzer Dragoon Orta (Orta Recomp) | **low-medium** | add (`panzerdragoonorta`) | Prebuilt xboxrecomp port of the US Xbox disc (the exe holds the game's translated code, so it isn't archived), with no network code and portable data, but hand-uploaded and unsigned with no CI, from a young account, mostly written by Claude. [group-39](group-39.md) |

## 2026-12-04 batch (Radar Wants)

| Game | Verdict | Decision | Key findings |
|---|---|---|---|
| Conker's Bad Fur Day (ConkerBFDReloaded) | **Low–medium (provenance)** | add (`conker-reloaded`) | Hand-built, no network code. Classic/Modern modes, widescreen, free camera. Alternative to `conker`; `archive: false` (posters use game screenshots). [group-38](group-38.md) |
| Star Wars: Rogue Squadron (RogueSquadron64Recomp) | **Low–medium (provenance)** | add (`roguesquadron`) | Heavily AI-assisted, hand-uploaded. Multiplayer only when hosting/joining: UPnP (`ROGUESQ_MP_UPNP=0` turns it off) and a Wi-Fi Direct group with a fixed passphrase. [group-38](group-38.md) |
| Disney's Aladdin, SNES (aladdinsvhc) | **Low–medium (provenance)** | add (`aladdin`) | Bit-exact decompilation, CC0, hand-built. One-time build from your USA ROM; after an update delete `Aladdin\Aladdin.exe` to rebuild. [group-38](group-38.md) |
| Mario Kart 8 Deluxe (Racing 8 DX Recomp) | **Low–medium (provenance)** | add (`mk8dx`) | Hand-built, heavily Claude-written, Windows build untested by its author. Uses extracted exefs + romfs with update 4.0.1; `RECOMPLAUNCHER=1` turns off its update check. [group-38](group-38.md) |
| Halo 3 (summers-aaron/halo-3) | **Low–medium (provenance, privacy)** | add (`halo3`) | Hand-built from a byte-matching decompilation (`archive: false`, takedown risk). Silent self-updater turned off with `HALO3_NO_UPDATE=1`. Signs in to a third-party online service by default: empty `live_server` in `data\halo3.ini` to stay offline. [group-38](group-38.md) |
| Shadow of the Colossus (ShadowOfTheColossusPC) | **Low** | add (`sotc`) | CI-built with a passing attestation, built on Celosia. Compiles the game from your SCUS-97472 disc on first start. [group-38](group-38.md) |
| Killzone HD (Project Vekta) | **Low–medium** | add (`killzonehd`) | CI-built, attested, hash-pinned toolchain. A build kit: compiles from a decrypted US Killzone Trilogy folder (BCUS98116). [group-38](group-38.md) |
| EarthBound Companion | **Low–medium (provenance)** | add (`earthbound-companion`) | CI-packaged, engine hand-built; hash-checked self-updater turned off. Alternative to `earthbound`: MaternalBound Redux, MSU-1, randomizer. `archive: false`. [group-38](group-38.md) |
| Final Fantasy Tactics Advance (ffta-recomp) | **Low–medium (provenance)** | add (`ffta-gbarecompx`) | Hand-built with SHA256SUMS; no network. Alternative to `ffta`: ahead-of-time recompiled exe, widescreen, shaders. `archive: false`. [group-38](group-38.md) |
| Gran Turismo 5 (Project Tourline 5) | **Low–medium (provenance)** | add (`gt5`) | Hand-built, 4 weeks old. Needs the decrypted BCUS98114 folder; first setup downloads hash-pinned RPCS3 to install the 1.04 update and decrypt the exe. `archive: false`. [group-38](group-38.md) |
| Pokémon Alpha Sapphire (BlueOrb) | **Medium** | not added | Unchanged since groups 28/31/37: silent self-update on start, unpinned clones, no licence. [group-38](group-38.md) |
| PMD: Explorers of Sky (SkyPC) | **Low–medium** | not added (held) | Accepts only the European dump; re-check when USA (C2SE) is supported. [group-38](group-38.md) |
| Star Wars: Obi-Wan (obiwan-pc-port) | **Low–medium (provenance)** | not added (held) | Installer only, needs admin VS Build Tools. Re-check if a portable zip appears. [group-38](group-38.md) |
| The Nimbus Recompilation Project | **Medium** | not added | No source, ships game content (save states, PSP executables), contacts its own servers at start, Terms of Use gate, drive-wide file scan; 5 of 16 games need non-US dumps. [group-38](group-38.md) |
| VIctory-NVIDIA, VIctory_sm86 (GTA VI) | **-** | not added | DMCA'd by Take-Two (VIctory_sm86 is a fork of the same code); kept out of the catalog. [group-38](group-38.md) |
| TuxBox | **-** | not added | Repository gone. [group-38](group-38.md) |

## 2026-11-07 batch

| Game | Verdict | Key findings |
|---|---|---|
| Animal Crossing: New Horizons (ACNHRecomp) | **Low–medium, not added** | Player is CI-built and holds no game code; the closed-source importer (`nxcore.dll`) builds it from your dump, with no network code found. Needs update 3.0.2/3.0.3. [acnh.md](acnh.md) |
| Pokopia (Recompia) | **Low–medium** | The continuation of the vanished drakolordx7 port (its first 8 commits), CI-built and digest-matched; ~980 commits from several contributors. Link Play listens on 47600 only when hosting; no telemetry. Inherited hand-built astcdec DLLs unverified. Replaces the old Pokopia tile. [group-17](group-17.md) |
| Donkey Kong Bananza (dkb-pc-recomp) | **Low** (very early as a game) | Release byte-identical to its CI artifact; every tool hash-pinned and matching upstream; no network on Windows. Compiles locally from your dump. [group-17](group-17.md) |
| Ocarina of Time Switch 2 remake (Hookshot) | **Low–medium** | A small bootstrapper fetches a hand-uploaded manifest, then 8 SHA-256-checked parts (third-party ones match upstream), and compiles the game locally from your dump. Setup exe matches its CI build. GitHub-only network; the game's update prompt asks first (`HOOKSHOT_NO_UPDATE_CHECK=1` turns it off). Needs program 0400486024DEC000 with update 1.1.1 as exefs/romfs. [hookshot.md](hookshot.md) |
| Tears of the Kingdom (totk-pc-recomp) | **Low–medium (provenance)** | Release zip and runtime libs hand-built (CI only tests PRs), but 40 contributors and every bundled toolchain file matches upstream. No network in the runtime; DLSS download is hash-pinned. Needs base + 1.4.3 update NSPs and prod.keys. [group-14](group-14.md) |
| Metroid Dread (Metroid-Dread-Recomp) | **Low–medium (provenance)** | One author, Claude-assisted, no CI; GCC equals winlibs. Updater asks and checks a same-uploader manifest: turn it off. Needs 2.1.0 as exefs/romfs folders. Replaces the Eden tile. [group-14](group-14.md) |
| Metroid Prime Remastered (primerecomp) | **Low–medium (provenance)** | Brand-new pseudonymous pair, a fork of LAS Recomp; no network imports, no updater (one is announced: re-audit then). [group-14](group-14.md) |
| Pokopia (switch2-recomp) | **Low–medium (provenance)** | Switch 2; 9 commits, hand-built runtime; no network besides a hash-pinned DLSS button. [group-14](group-14.md) |
| Ocarina of Time 3D (TriAevum) | **Low–medium (provenance)** | Hand-uploaded, "entirely AI-assisted"; shipped source matches the tag; no network imports. Ships recompiled game code, so `archive: false`. [group-15](group-15.md) |
| Majora's Mask 3D (mm3d-dekui) | **Low–medium, not added** | An Azahar fork; USA only. [group-15](group-15.md) |
| Pokémon Crystal (Gen2Recomped) | **Low–medium** | CI-built LÖVE app; updater downloads a SHA-256-checked Lua payload on click. Fork of G1R Deluxe; takes over the Gen 2 dumps. [group-15](group-15.md) |
| Metroid Prime 2: Echoes (MetroidPrime2Port) | **Low** | Byte-identical to its CI artifact; same author and design as MetroidPrimePort; update check only notifies (turned off). [group-15](group-15.md) |
| Legend of Dragoon (Severed Chains) | **Low** | CI-built; every bundled jar matches Maven Central/JitPack. First run downloads Amazon Corretto. [group-16](group-16.md) |
| Halo CE (OpenCE) | **Low–medium (privacy defaults)** | The upstream of ChupathingyCE: CI-proven, Ed25519-signed SHA256SUMS, no stats uploads. Hosted games public, UPnP on and clipboard invites by default (see notes). Replaces ChupathingyCE. [group-16](group-16.md) |

## Emulators

| Emulator | Verdict | Key findings |
|---|---|---|
| Lichii (Switch 2) | **Low–medium** | CI-built prereleases, zip digest matches; heavily AI-assisted (disclosed). The one running the Ocarina of Time remake. Update check asks and only saves a zip; lobby server contacted only from the room browser. [emu-switch2.md](emu-switch2.md) |
| Eglantine (Switch 2) | **Low–medium** | CI-built; the central fork. Its feed mixes test builds, so the entry tracks `^daily-\d{8}$` tags only. [emu-switch2.md](emu-switch2.md) |
| Orchid (Switch 2) | **Low–medium** | CI-built stable releases; one developer, AMD-focused. [emu-switch2.md](emu-switch2.md) |
| Eden (Switch) | **Low–medium** | Off GitHub since the 2026 DMCA notices; nightly zip byte-identical to its public CI artifact; release.json carries SHA-256s. Updater asks and only saves a zip. [emu-switch.md](emu-switch.md) |
| Ryubing (Switch) | **Low–medium** | Ryujinx continuation on its own Forgejo (no published hashes; built on a self-hosted runner). Its updater overwrites the install with no hash check: turn it off. [emu-switch.md](emu-switch.md) |
| Dolphin (GameCube/Wii) | **Low** | Every file matches Dolphin's ed25519-signed update manifest. Answer No to usage statistics; turn Discord presence off; never run "Online System Update". [emu-disc.md](emu-disc.md) |
| PCSX2 (PS2) | **Low** | Stable build byte-identical to its CI artifact; no telemetry. Its updater has no hash check: decline it. [emu-disc.md](emu-disc.md) |
| DuckStation (PS1) | **Low** | Rolling `latest` zip byte-identical to CI; licence is now CC BY-NC-ND (unmodified official builds may be redistributed). Updater has no hash check: decline it. [emu-disc.md](emu-disc.md) |
| PPSSPP (PSP) | **Low** | CI-built GitHub release (the signed ppsspp.org build is a different package); portable by default; update check only notifies. [emu-disc.md](emu-disc.md) |
| Azahar (3DS) | **Low** | Zip byte-identical to its CI artifact; decrypted .3ds dumps need no keys. [emu-cart.md](emu-cart.md) |
| melonDS (DS) | **Low** | Built-in FreeBIOS, no updater or telemetry; launched with saves kept in its own folder. [emu-cart.md](emu-cart.md) |
| mGBA (GBA/GB/GBC) | **Low** | SHA-256 matches mgba.io's update manifest; portable as shipped; saves redirected to its own folder. [emu-cart.md](emu-cart.md) |
| Mesen (NES/SNES, MesenCE) | **Low** | Hash matches its update manifest; updater asks, GitHub-only and SHA-256-checked (turned off at launch). [emu-cart.md](emu-cart.md) |
| Rosalie's Mupen GUI (N64) | **Low** | Zip byte-identical to its CI artifact. Its updater has no hash check and copies over the folder: decline it. [emu-cart.md](emu-cart.md) |
| Citron Neo (Switch) | **Low–medium** | Zip byte-identical to its CI artifact; heavily AI-assisted; no updater or telemetry. [emu-switch.md](emu-switch.md) |

## PC games with mods

| Game | Verdict | Key findings |
|---|---|---|
| Final Fantasy IX (Steam) + Memoria canary | **Low–medium** | Canary patcher byte-identical to its CI artifact; only GitHub network (plus DoH fallback); updater asks and checks SHA-256. Stable 2025.07.04's Mod Manager catalog is retired, hence canary. Patches the Steam folder (originals kept as .bak; Verify integrity undoes it). Leave its "Steam overlay fix" off (admin, HKLM IFEO key). [ff9-mods.md](ff9-mods.md) |
| Memoria Mod Manager catalog | **Low–medium (recommended mods) / Medium (catalog as a whole)** | PR-reviewed catalog, but downloads from Dropbox/Drive/personal hosts with no hash check, and mods can ship full-trust C# scripts. [ff9-mods.md](ff9-mods.md) |
| Moguri Mod 9.0 | **Low–medium** | Visual mod (AI-upscaled then hand-polished backgrounds), 2.1 GB from modcdn.win; contents not downloaded. [ff9-mods.md](ff9-mods.md) |
| Final Fantasy VII / VIII (7th Heaven / Junction VIII + FFNx) | **Low–medium** | CI-built from tags. Machine-wide `iros://`/`iroj://` link and file handlers are on by default and let a web link install a mod without a prompt: untick them. Catalog downloads (many on Google Drive) aren't hash-checked and mods can carry byte patches. Self-update asks but doesn't hash-check. [pc-ff78.md](pc-ff78.md) |
| Kingdom Hearts HD 1.5+2.5 / 2.8 (OpenKH) | **Low–medium** | OpenKH CI-built; Panacea is a proxy DLL copied into the game folder by its wizard. Mods are git clones of the newest commit, unpinned, and can ship native DLLs and Lua. [pc-kh-persona.md](pc-kh-persona.md) |
| Persona 3 Reload / 4 Golden / 5 Royal (Reloaded-II) | **Low–medium** | Release byte-identical to its CI artifact; `--launch` starts each game with mods. Mod and dependency downloads aren't signed or hashed; updater asks. [pc-kh-persona.md](pc-kh-persona.md) |
| MGS Master Collection (MGSHDFix / MGSM2Fix) | **Low** | Both CI-built; ASI loaders byte-identical to official builds; update checks only notify. [pc-mgs-ff13-skyrim.md](pc-mgs-ff13-skyrim.md) |
| FFXIII trilogy (NovaFix) | **Low–medium (provenance)** | New, one developer, hand-built (very likely the same source as CI). No network, updater or registry writes. Replaces XIII-2's Steam Cloud save calls; the recommended 4 GB patch tool (Nova Chrysalia) is Discord-only and not audited. [pc-mgs-ff13-skyrim.md](pc-mgs-ff13-skyrim.md) |
| Skyrim SE/AE (Wabbajack + Nordic Souls) | **Low–medium** | Wabbajack is CI-built and signed, every download is hash-checked. The launcher installs the full app, not the silently self-updating bootstrapper. Sends usage metrics (no off switch); the list's ~1,700 mods can't be audited. [pc-mgs-ff13-skyrim.md](pc-mgs-ff13-skyrim.md) |
| Morrowind (OpenMW) | **Low** (umo tooling Low–medium) | Installer uploaded by CI, no network code; umo checks Nexus hashes only. [pc-classic.md](pc-classic.md) |
| KOTOR 1 / 2 | **Low** | Play runs the stock exe; community patches are installed by hand (not audited). [pc-classic.md](pc-classic.md) |
| Dark Forces (The Force Engine) | **Low–medium (provenance)** | Hand-built; no network imports, no updater. [pc-classic.md](pc-classic.md) |
| Daggerfall Unity | **Low–medium (provenance)** | Hand-uploaded; Unity-signed player; mods can run C#. [pc-classic.md](pc-classic.md) |
| Jedi Academy / Outcast (OpenJK) | **Low** | Zips byte-identical to the CI artifacts; single-player exes have no socket imports. [pc-classic.md](pc-classic.md) |
| Echo-S 9 (demo) | **Low** | Tsunamods fan voice acting with human actors; voice lines, scripts and text only (an inert SdLib.dll is ignored). [ff9-mods.md](ff9-mods.md) |

## 2026-10-27 batch

| Game | Verdict | Key findings |
|---|---|---|
| GoldenEye 007 (Project Midas) | **Low–medium (provenance)** | Hand-built in WSL; CI never succeeded. Debug info matches the public source; no network, registry or shell APIs. Ships a few original menu assets, so `archive: false`. [group-5](group-5.md) |
| Jet Force Gemini | **Low–medium (provenance)** | Game exe hand-built; CI only re-checks hashes. Update check only notifies. Opt-in toolchain installer behind a prompt. [group-5](group-5.md) |
| Castlevania: Legacy of Darkness | **Low** | Zip byte-identical to the hosted CI artifact; no network or process APIs. [group-5](group-5.md) |
| Banjo-Tooie | **Low–medium (provenance)** | Brand-new account, hand-built, AI-written; clean imports, no URLs. [group-5](group-5.md) |
| F-Zero X (G-Diffuser) | **Low, not added** | CI-proven, but setup needs the Japan-only 64DD Expansion Kit disk and 64DD IPL. [group-5](group-5.md) |
| Super Mario All-Stars | **Low–medium (provenance)** | 3-week-old account, hand-built on a Mac; no outbound network, no updater. Needs the 25th Anniversary (Wii) ROM. [group-6](group-6.md) |
| Mega Man X4 / X5 | **Low–medium (provenance)** | Hand-uploaded (mstan); bundled Python/TinyCC are official. X4's netplay (plain WebSocket lobby, UPnP) only when opened. [group-6](group-6.md) |
| Castlevania: SotN (XBLA, NocturneRecomp) | **Low–medium** | CI artifacts byte-identical to the release. Updater asks twice and checks SHA-256; the entry disables auto-update. F1 mod catalog is third-party. [group-6](group-6.md) |
| New Super Mario Bros. Wii | **Low–medium (provenance)** | Hand-uploaded, Claude-written; network strings trace to source (LAN/Tailscale, Discord pipe). Needs a Dolphin-extracted disc. [group-7](group-7.md) |
| New Super Mario Bros. U | **Low** | CI-built with SHA256SUMS; CI checks the zip for game code and keys. No network, no updater. [group-7](group-7.md) |
| Mario Strikers Charged | **Low–medium (updater)** | CI-built; updater on by default but asks and hash-checks every file. `--disc` skips it. [group-7](group-7.md) |
| Wario Land: Shake It! | **Medium, not added** | Updater runs an unpinned `main` zip with `-ExecutionPolicy Bypass`; hand-built tools can't be reproduced. [group-7](group-7.md) |
| Super Smash Bros. Ultimate | **Medium, not added** | Installer silently replaces its scripts with the tip of `main` and runs them; public lobby on by default with your Windows user name. prod.keys handling itself is fine. [group-8](group-8.md) |
| Bayonetta 2 | **Low–medium (provenance)** | Hand-uploaded; every bundled tool byte-identical to official releases; sockets limited to localhost. [group-8](group-8.md) |
| Hyrule Warriors: DE | **Low–medium (provenance)** | Hand-built, no network code at all; prod.keys decrypted in memory only. [group-8](group-8.md) |
| Monster Hunter Generations Ultimate | **Low–medium (provenance)** | Hand-uploaded, 9 contributors; Local Wireless listens on port 39500 only while hosting. [group-8](group-8.md) |
| Pokémon SoulSilver | **Low** | Setup exe byte-identical to its hosted CI artifact; the game is compiled locally from your ROM. [group-9](group-9.md) |
| Halo: Combat Evolved (ChupathingyCE) | **Low–medium (privacy)** | CI-built, Ed25519-signed updater. On by default: stats reporting with a player ID, public MQTT brokers for matchmaking, an HMAC of your machine ID sent to hosts, Discord, and a `halo://` handler in HKCU. [group-9](group-9.md) |
| Kingdom Hearts 358/2 Days | **Low–medium, not added** | Europe cartridge only (US support is an open PR); admin Inno installer. [group-9](group-9.md) |
| God of War III (SpartanPort) | **Low–medium** | HLE runner of your own eboot (bbport family), CI-built since 2.5.0, nothing from Sony shipped. Its optional Windows self-updater doesn't hash-check: leave it off. [group-10](group-10.md) |
| inFAMOUS Second Son | **Low** | Every release uploaded by CI with SHA256SUMS; same core as The Last Guardian. [group-10](group-10.md) |
| Blue Dragon (reblue) | **Low** | CI artifact byte-identical to the release; update offers are SHA-256-checked and ask first. [group-11](group-11.md) |
| Forza Horizon (Pinyon Shift) | **Low** | CI-built; compiles the game locally with hash-pinned tools; may install VS Build Tools with one admin prompt. The entry disables its self-update. [group-11](group-11.md) |
| DBZ Budokai Tenkaichi 3 | **Low** | CI-built in Docker; updater checks SHA-256 and an Ed25519 signature; online play opt-in. [group-11](group-11.md) |
| Gran Turismo 4 | **Low–medium (provenance), after a deep second audit** | No evidence of bad behaviour: the game exes have no network code, the launcher matches its public source, gt4-gs.exe is PCSX2 2.8.2's renderer and matches its public tag, and the installer/updater do nothing unusual. Still hand-built and unsigned, and gt4-gs isn't hash-pinned (checked against its own release's SHA256SUMS). The entry uses the portable rc zip (`prerelease: true`); skip GT4Recomp's own update offers. First pass was Medium: [group-11](group-11.md); deep audit: [gt4.md](gt4.md) |
| Black | **Low–medium (provenance)** | Hand-uploaded; builds `BLACK.dll` from your xbe with Microsoft-signed clang. No updater or hosts. [group-12](group-12.md) |
| The Two Towers (TooTawers) | **Low–medium (provenance)** | New account, hand-built, but source zip per release and no network imports. Ships upscaled game textures, so `archive: false`. [group-12](group-12.md) |
| Project Gotham Racing 2 | **Low–medium** | CI-built builder exe; it builds whatever is on main when you run it. [group-12](group-12.md) |
| Athelas (Two Towers / RotK), Amped 2 | **Medium, not added** | Athelas binaries have unpublished features and its tag points at an older commit; Amped 2 is two days old and installs tools via winget with admin. [group-12](group-12.md) |
| PGR (1) | **Low–medium, not added** | PAL disc only. [group-12](group-12.md) |
| ICO | **Low–medium (provenance)** | Now supports SCUS-97113; hand-built, no network, no updater. [group-13](group-13.md) |
| Ratchet & Clank (rac-rs) | **Low–medium** | Source-only release built on your PC with SHA-256-pinned tools. Its update check runs unverified downloads after asking; the entry sets `RAC_NO_UPDATE_CHECK=1`. Closed-source mod loader. [group-13](group-13.md) |
| Project Gotham Racing 4 | **Medium, not added** | Most of the source its CMake builds isn't public; re-audit at v2. [group-13](group-13.md) |

## Earlier audits

| Game | Verdict | Key findings |
|---|---|---|
| Soulcalibur II (RingOut) | **Low** | Hand-uploaded from a private CI. But all 11,465 bundled toolchain files are byte-identical to official llvm-mingw/CMake/ninja/Python/ffmpeg releases, `RingOut.exe` rebuilds identically from source, and every script matches the public tag. Only stock Dolphin domains (analytics off). |
| Super Mario Sunshine (sms-launcher) | **Low** | CI-built from a signed tag; the packaged code equals public source and Electron is byte-identical to the official 44.4.5 build. It compiles the game on your PC from your disc (toolchain SHA-256-pinned), so nothing from Nintendo ships. Telemetry heartbeat is on by default. Turn off its own auto-update; it would install a second copy. [sms.md](sms.md) |
| Super Mario Galaxy (Nebula, removed) | **Medium: don't run yet** | Defender flags the installer (`Trojan:Win32/Yomal!rfn`, a reputation-style detection). Strings and source all match the tag, and downloads are hash-pinned to Microsoft and official mirrors. But most binaries are prebuilt on the dev's PC without CI or a signature. Submit it to Microsoft first, or use Windows Sandbox. Not added. |
| Super Mario Maker 2 | **Low** | `prod.keys` stays local: only the path is saved, hactool runs locally, logs are masked. The installed zip's SHA-256 equals the CI build log. |
| Skate 3 | **Low** | The Defender hit follows only the zip; the identical extracted files scan clean, so it's a reputation false positive. The one network call is xboxunity.net over HTTPS, with hash-pinned Title Update files that are never executed. It patches its own exe icon on first run. |
| sm64coopdx | **Low** | The main exe is proven to equal the CI build. The updater has public source; it asks first and downloads over HTTPS from GitHub, but doesn't hash-check. |
| Lost Odyssey | **Low** | Best provenance (CI bot, digests match). The updater asks first and validates the package structure, but doesn't hash it. Log upload is opt-in. |
| Link's Awakening, Savage Wind, Let's Go | **Low** | Hand-uploaded. The bundled zig is byte-identical to ziglang.org's release. The PyInstaller generators contain only capstone/unicorn/lz4 and public-source modules. The only network use is notify-only update checks via curl (Let's Go also has an optional, hash-pinned waifu2x download). |
| Skyward Sword HD | **Low–medium** | ReShade is the genuine 6.8.0 build. The bundled 776 MB `skygame.dll` imports only CRT functions plus host exports, with no network and no syscalls, but it can't be reproduced. To be sure: delete `extracted\skygame.dll` before the first launch so it builds locally, then compare hashes. |
| Super Mario RPG (SMRPG Recomp) | **Low–medium (provenance)** | Hand-uploaded by mstan with no CI, unsigned, and the exe can't be rebuilt from public source (same as mmx/smw/smetroid). No network code at all (socket/bind only to probe a free UDP port), no updater, no scripts. SDL3 and libiconv are byte-identical to MSYS2's packages; Defender clean. [smrpg.md](smrpg.md) |
| EarthBound (Phase Distorter) | **Low–medium (provenance)** | A new single-purpose account (created hours before the repo) builds the exe by hand, unsigned. But the star history and issues look organic, the exe traces to the public tag (zip byte-identical to the committed one, every symbol in the source), and the ebsrc disassembly credit is real. No network, updater or process-launch code. SDL2 is byte-identical to the official 2.32.10 build; Defender clean. The exe embeds original game code, so it's `"archive": false`. [earthbound.md](earthbound.md) |
| Dinosaur Planet Recompiled | **Low** | Uploaded by the maintainer minutes after a GitHub-hosted Actions run on the tag, and the exe's PDB path and link time place it in that run (the artifact itself has expired). Unsigned, but no network, registry or process-launch code, no updater, no scripts. SDL2 and the DXC DLLs are byte-identical to the official/pinned builds; Defender clean. Needs the unmodified prototype `rom.z64`, not `rom_crack.z64`. [dinoplanet.md](dinoplanet.md) |
| Ogre Battle 64 | **Low** | CI-built; no network code at all. |
| Fable II | **Medium (provenance)** | Built by hand on the developer's PC, no CI. No hosts or bad strings; the Lua is just a cheat menu. Firewall it, or first run in Windows Sandbox. |
| Unicorn Overlord | **Low–medium** | CI-built. Its updater is on by default and checks SHA256SUMS. Turn it off with `check_updates=0` in `data\vw.ini` if you prefer. |
| The Last Guardian | **Low** | CI-built. Its updater is off by default and requires size plus SHA-256. |
| Symphony of the Night | **Medium (updater)** | CI-built, but its updater (on by default) downloads and runs new builds **without any hash or signature check**, and mods are compiled C# running with full trust. Turn off "Check on startup". |

**Defender:** at audit time every audited game folder scanned clean. The only detections were the Skate 3 zip (a reputation false positive), the BlueWake zip (a known false positive) and the Nebula installer (not added).
