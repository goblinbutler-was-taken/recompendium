# Group 25 audit: Pokémon X/Y (RE:DEX), Pokémon Sun/Moon (AlolaHawaiCpp), Super Mario RPG (Switch), Aria of Sorrow, THPS2, ScarlettPort

Picked on the Recomp Radar page on 2026-11-24, audited in three parallel parts. Static analysis only: nothing downloaded was run or loaded.

Added: pokexy, pokemon-alola, smrpg-switch, aos, thps2 (all low-medium). Held (medium): ScarlettPort (ZigZagBoi1/ScarlettPort), not playable, setup calls features its bundled runtime lacks, game network left on, one-day repackage of ivall/xcl and Marvisak/VIctory with donation asks.

## Part: Group 25a audit: ScarlettPort (an Xbox Series X|S open-world title) and RE:DEX (Pokémon X and Y)

Audited 2026-11-24. Static analysis only. I downloaded each release asset into its own empty scratch folder and checked it against GitHub's digest. I carved the files embedded in ScarlettPort.exe and extracted RE:DEX's zip with `C:\Windows\System32\tar.exe`. Then I read imports (`dumpbin /imports`), headers, strings and Authenticode signatures, and compared them with each repo's source. I compared bundled third-party tools byte for byte with their official releases. Nothing downloaded was run, loaded or installed.

| Slug | Project | Release | Risk | Needs | Blocker |
|---|---|---|---|---|---|
| (held) scarlettport | ZigZagBoi1/ScarlettPort | launcher-v0.1.0 (prerelease) | **medium** | the unpacked Xbox Series X\|S game folder | not playable (the world doesn't render); the shipped runtime is older than the repo and lacks the features the launcher calls; the game's network is left on; needs decrypted Series X\|S files that can't be made publicly |
| pokexy | Recoi1/RE-DEX | v0.1.0 (prerelease) | low-medium (online is opt-in) | the USA X or Y decrypted cartridge dump (exact whole-file SHA-256) | none |

**ScarlettPort is not the dropper it was suspected of being.** It is a plain Rust/egui launcher that matches its source. It embeds an unsigned runtime plus four Microsoft-signed DLLs and has no network code of its own. It is held as medium for other reasons: what it ships doesn't match what it claims, it can't play, and its donation asks are pushy. RE:DEX is added as low-medium.

---

#### 1. scarlettport: ZigZagBoi1/ScarlettPort launcher-v0.1.0 ("ScarlettPort Launcher v0.1.0")

**Verdict: medium. Don't add it.** I found no malware: no downloader, no dropper, no packer, no Defender exclusion, no persistence. It is still not catalog material, for four reasons:
- **It can't play.** By its own account it is 25% done: menus run and the world doesn't render.
- **The release doesn't match its source.** The runtime inside the exe is an older, unsigned, hand-built `xcl.exe`. It lacks the `pipelines` command and the `--precompile` option that the launcher's Setup buttons run.
- **The game's own network is left on.** The launcher never sets `XCL_NETWORK=0`.
- **The repo is a one-day repackage** of two upstream projects, with prominent asks to donate by PayPal **Friends & Family**.
- **Needs:** the unpacked Xbox Series X|S game folder. Series games ship encrypted, and there is no public way to decrypt them.

**Release.** `launcher-v0.1.0` (tag → `c03a5f60`, published 2026-11-24 12:41 UTC, prerelease) is the only release. Its one asset was uploaded by `ZigZagBoi1` at 13:53:59, about 70 minutes after the release was published, so the exe was replaced after the tag. 41 downloads.
- `ScarlettPort.exe`: 38,660,096 bytes, SHA-256 `371e240e7eeb9a2dab7da58d5e9e37be6a775871503d1ae6da03f70b594a5562` (equals GitHub's digest).
- **Unsigned.** Version resource "ScarlettPort launcher" 0.1.0, "ScarlettPort project (MIT)". GUI subsystem, PE timestamp 2026-11-24 13:53:37 UTC.
- **Not packed, no overlay.** Six normal MSVC sections; the last one ends exactly at the file size. No UPX, .NET, PyInstaller, Electron, NSIS or archive.
- The 34 MB `.rdata` holds the files the source `include_bytes!`s (`launcher/src/runtime.rs`). I carved them out by their PE headers:
  - `xcl.exe`: 7,209,472 bytes, SHA-256 `48d9ee007358692b93d91493450831cd30426d3eaaf2ff510161de4bd41c0da4`. **Unsigned**, no version resource, built 2026-11-24 03:58 UTC.
  - `D3D12Core.dll` and `d3d12SDKLayers.dll` (Agility SDK 1.614.1): **Microsoft-signed**, valid.
  - `dxcompiler.dll` and `dxil.dll` (DXC 1.8.2502.11): **Microsoft-signed**, valid.
  - The four Inter fonts and `logo.png` sit at the offsets the source implies.
- Nothing else of any size is embedded.

**Is it a dropper or downloader? No.**
- **Launcher imports:** KERNEL32, USER32/GDI32/opengl32 (egui), ole32/shell32 (the folder picker), `AssocQueryStringW` (opening links in your browser), `CreateProcessW` (to start `xcl.exe`), ntdll pipe calls (reading `xcl.exe`'s output).
- **No network library at all:** no ws2_32, winhttp, wininet or urlmon.
- **URLs in the exe:** only `github.com/ZigZagBoi1/ScarlettPort`, `paypal.me/SalwanStudios` and `ko-fi.com/ziggymar` (buttons), plus Microsoft certificate URLs and library strings.
- **No stealer or persistence strings:** no IPs, webhooks, Telegram, pastebin, browser-credential paths, wallets, Run keys, schtasks, PowerShell or Defender.
- **What it does** (matches `launcher/src` at HEAD `8ddcf2dd`, e.g. "All game files found", `ScarlettCache`):
  - unpacks the five embedded files to `%LOCALAPPDATA%\ScarlettPort\runtime` (and rewrites them when their hash changes);
  - keeps `launcher.json` there;
  - makes a shader cache folder `<fixed drive with the most free space>\ScarlettCache\dxil`;
  - runs `xcl.exe run|shaders|pipelines` hidden, with `XCL_NO_WATCHDOG=1`.
- Both the launcher and `xcl.exe` carry cargo-registry paths from the same Windows user, so they came from the same build machine.

**Does it ask to disable antivirus? No.** The release notes say only "Windows Defender may flag a new unsigned exe; this is a false positive". No exclusion step appears anywhere: exe, scripts, README or docs.

**Do the claims hold up?** Partly.
- **The repo is real code, not a shell.** It holds:
  - `runtime/xcl` (GPL-2.0, upstream `ivall/xcl`: 6.9k stars, created 2026-11-20);
  - `runtime/victory` (GPL-3.0, upstream `Marvisak/VIctory`, "An attempt at running GTA VI on PC": 9.3k stars, created 2026-11-23);
  - the author's patches as plain diffs (`patches/xcl-stack.patch`, 836 KB);
  - PowerShell `setup.ps1`/`play.ps1`, docs, and the launcher.
- **What the runtime does:** maps the console title's x64 exe and its console DLLs into `xcl.exe`, reimplements the console system libraries, and translates the RDNA2 shaders to DXIL. **The game's own code runs natively with your full user rights, unsandboxed.** That is the design, not a hidden feature.
- **The embedded runtime is not the repo's runtime.**
  - `xcl.exe` was built at 03:58 UTC, before the repo existed (created 09:36), from `M:/GTA6/xcl-test` (`build.rs`), a folder outside the repo.
  - It lacks the `pipelines` command, the `--precompile` option, the pipeline journal (`pipelines.bin`) and `XCL_FLAT`. All of these are in the repo's source and advertised in the README.
  - 62 of the source's 142 `XCL_*` switches are absent (many are debug tools).
  - **So the launcher's "Build shaders" (`xcl.exe shaders … --precompile --pipelines --only cs`) and "Build world pipelines" (`xcl.exe pipelines …`) call features the shipped runtime doesn't have.** The "one-click shader precompile" in the release notes can't work as described.
- **Licence mismatch:** `launcher/Cargo.toml` and the exe say MIT; `LICENSE.md` says everything outside the runtimes is GPL-3.0-or-later. The exe also ships a binary built from GPL-2.0 XCL with patches.
- **Progress:** "25%" is the author's own figure. Menus and loading screens draw at 30 fps on an RTX 3060; the world loads and then goes black or the GPU device resets (README "current wall", `docs/STATUS.md`).

**Network: everything it can contact**
1. **The launcher:** nothing. Links open only when clicked.
2. **The game, through `xcl.exe`:** the console title's own network code (libHttpClient, WinHTTP, Winsock) is **left on**.
   - XCL has a kill switch, `XCL_NETWORK=0` (`hle/netoff.rs`, present in the shipped exe). It hooks WinHTTP, WinINet and Winsock for the whole process and allows only loopback.
   - XCL's own comments explain why it exists: a retail game's crash reporter uploaded a 21.5 MB memory dump on a crash. **The launcher doesn't set it.**
   - `docs/STATUS.md` says Xbox Live sign-in fails cleanly. The publisher's other endpoints (crash reporting, telemetry) were not examined and can't be without the game.
3. **`scripts/setup.ps1`** (the source route, not the exe): downloads `Microsoft.Direct3D.D3D12/1.614.1` from nuget.org, pinned by version, not hash.

**What it installs:** nothing system-wide. No admin, no services, no registry writes from the launcher. `xcl.exe` reads two registry values (console mode) for the title. It writes `%LOCALAPPDATA%\ScarlettPort\`, `%LOCALAPPDATA%\XCL\<package>\` and `<drive>:\ScarlettCache\`.

**Account and repo**
- **ZigZagBoi1:** created 2020-06, 71 followers, 6 public repos. Two of them are PS5 firmware "research" repos from 2026-10 whose description says no exploit is demonstrated; one has 548 stars and 71 forks. The others are a chiaki-ng fork, an Unreal MCP server and ScarlettPort.
- **ScarlettPort repo:** created 2026-11-24 09:36 UTC as a "GTA VI native PC port", then renamed with neutral wording.
  - 20 commits in 4 hours, all unsigned, by "Ziggy".
  - **No CI:** no Actions runs, no workflow of its own; only the vendored runtimes have `.github` folders.
  - **55 stars and 2 forks in about 5 hours.** I couldn't list stargazers: the REST and GraphQL stargazer lists came back empty or 404 here, so whether they were bought couldn't be checked.
  - **The forks look organic:** one from a 2023 account (a "GTA6-PC-Native" fork of the first commit, no releases); one from a 2015 account that opened the repo's only two PRs (#1, #2), both real script and input fixes.
  - **Context:** the upstreams themselves gathered 7k to 9k stars in days, so 55 is not out of line.
- **Donations:** the README, launcher and release push PayPal `SalwanStudios` ("please send as **Friends & Family** to avoid holds and fees") and Ko-fi `ziggymar`.
  - Friends & Family gives the sender no buyer protection.
  - The PayPal name differs from the studio named on the account's profile.
  - The money goes to a repackager of two other teams' work.

**What it needs (neutral):** the unpacked Xbox Series X|S game folder (`game_scarlett_master.exe`, `shaders.rpf`, `MicrosoftGame.config`, the `.rpf` world packs). It also needs a D3D12 GPU with SM 6.6 and mesh shaders (RTX 20 / RX 6000 or newer), about 40 GB free for caches, and 32 GB RAM recommended. Series titles are distributed encrypted (XVC), and no public tool decrypts them.

**Couldn't verify:** that `xcl.exe` was built from any published source (it matches neither the tag nor HEAD exactly); what the game itself contacts; gameplay; stargazers.

---

#### 2. pokexy: Recoi1/RE-DEX v0.1.0 ("RE:DEX 0.1.0 (test build)")

**Verdict: low-medium. Can be added.** It is a Rust static recompilation of Pokémon X and Y (3DS ARM11 to C). It builds the game on your PC from your dump with a bundled toolchain, and adds a start screen, a 3D character creator and an **opt-in** shared online world.
- **Provenance:** one squashed commit, no CI, three hand-built unsigned exes.
- **Everything else is byte-identical to upstream or Valve-signed.**
- **Network:** nothing unless you set a world. Online is Steam-only (Spacewar app 480), relay-only and on community-hosted, invite-only servers. There is no official server.

**Release.** v0.1.0 (tag `v0.1.0` on `main`, published 2026-11-24 08:14 UTC, prerelease) is the only release. 8 downloads.
- `RE-DEX-0.1.0-windows-x64.zip`: 90,429,770 bytes, SHA-256 `2d3464794da5f2ec86c9e092ba16562f3b6ecfcfcd3a99247e58ac3c8f07ba82` (equals GitHub's digest).
- One folder `RE-DEX\`, 5,367 files, 355.5 MB unpacked:
  - `redex.exe` (16,243,712 bytes, SHA-256 starting `5ccb8fd5682ca932`): GUI, built 2026-11-24 00:12 UTC;
  - `xr-recomp.exe` (1,020,928 bytes) and `redex-world.exe` (857,600 bytes): console, built 00:09 UTC;
  - all three **unsigned**, no version resource;
  - `steam_api64.dll`, **signed by Valve Corp.**, valid;
  - `licenses\` (the project's LICENSE equals the repo's);
  - `toolchain\` (llvm-mingw clang/lld with headers and libs, ninja, ctrtool, and `functions\x-usa-v0.2.0` / `y-usa-v0.2.0`, identical to the repo's).

**What it needs**
- **Dump:** Pokémon X or Y, **the USA decrypted cartridge image** (`.3ds`/`.cci`). X is title `0004000000055D00` (CTR-P-EKJA), Y is `0004000000055E00` (CTR-P-EK2A). `xr-intake` accepts only these exact whole-file SHA-256s:
  - X `4c153a06a684ef0cfa52d57fb270bc64c8779ea1a686e8a4c1360f6491976837`;
  - Y `0e4278dbfbaf216867ee19922671e8b33a707f13602a5df9d6d5a7210848ba12`.
  - CIA, encrypted, trimmed, edited or other-region files are refused.
  - Europe dumps have the same product codes and title IDs as the USA carts (Pokémon X/Y used worldwide "A" codes), but the files differ, so they are refused too.
- **Handover:** none from the launcher. `redex.exe` with no arguments opens the start screen; "Add your game" picks the file.
  - It unpacks with `ctrtool` into `%APPDATA%\RE-DEX\dumps\<hash>`, runs `xr-recomp` to generate C, then the bundled clang (toolchain `bin` first on PATH) builds `xgame.dll`. That takes a few minutes, at low priority.
  - Play starts a second, **detached** `redex.exe --cci … --build …` and closes the start screen.
- **Where things live:**
  - `%APPDATA%\RE-DEX`: `characters.json`, `characters\<id>\user` (saves, backed up before every launch), `build\`, `dumps\verified.txt`, `logs\start.log` and `logs\latest.log`;
  - `%APPDATA%\redex\settings.toml`.
  - Save import (Citra/Azahar/Checkpoint) copies, never moves.

**Provenance**
- **The account:** `Recoi1` was created 2021-09, has 0 followers and 4 public repos: `LmCoop` (Luigi's Mansion with online co-op, 2026-11, many releases), a fork of `luigis-mansion-recompiled`, and `sjg_client`.
- **The repo:** created 2026-11-24 08:01 UTC. 0 stars, 0 forks, 0 issues.
  - Two commits by the noreply address: `b7db4574` "RE:DEX 0.1.0" (692 files) and `af99ab05` (README Discord link). Unsigned. No CI and 0 Actions runs.
  - The binaries were built about 8 hours before the commit, on a PC with `C:\Users\…` and `D:\Roms-Recomps\PokemonX` paths.
  - `tools/release/make-release.ps1` documents the packaging. `check-release.ps1` refuses game data, saves and `mp-tests` builds. The shipped exes don't contain "MP-TESTS BUILD".
- **Licence:** MIT. It vendors Zakuro (fearkov/zakuro @ fdf67b2, MIT, changes listed in its NOTICE) and muda (MIT/Apache) and uses steamworks-rs 0.13.1. It credits eidos and metaxy (Project Holon) for design.
- **Verified byte for byte:**
  - every toolchain binary and all 5,048 header and library files equal official **llvm-mingw 20261104** (LLVM 23.1.5, ucrt, SHA-256 `552191b5…` = GitHub's digest);
  - `ninja.exe` equals ninja v1.13.2's `ninja-win.zip`;
  - `ctrtool.exe` equals Project_CTR `ctrtool-v1.3.0-win_x64.zip`.
- **Not reproducible:** `redex.exe`, `redex-world.exe`, `xr-recomp.exe`.
  - Their imports and strings fit the source: no HTTP client, URLs only to library issue pages and `github.com/Recoi1/redex` (the wrong repo name).
  - No IPs except 127.0.0.1, no Defender, Run-key or stealer strings (the "wallet" hits are steamworks-rs error names).
  - They contain the known-build hashes.
  - `redex.exe` imports ws2_32 (its TCP client) and delay-loads `steam_api64.dll` (auth tickets, networking sockets, server list, friends overlay, rich presence).

**Network: everything it can contact** (`crates/xr-net`, `crates/redex-world`, `crates/redex-proto`, `docs/multiplayer.md`)
1. **By default, nothing.**
   - `settings.toml`'s `world_address` starts empty ("World: none"). Steam is initialized only when a world is set, on Browse servers, or on a Steam "Join game".
   - Offline play never loads Steam: `steam_api64.dll` is delay-loaded, and offline still runs without it.
   - No updater, no telemetry, no crash upload, no Discord RPC.
2. **Steam (only when online):** the Steam client must be running.
   - `SteamAPI_Init` as **app 480, Valve's public Spacewar test app**, not an app of its own. Steam shows you "in Spacewar", and a friend's "Join game" starts Spacewar when RE:DEX isn't running.
   - Each connection gets a fresh `GetAuthSessionTicket` **bound to the world server's SteamID**. The server checks it with `BeginAuthSession` (anonymous game-server logon) and refuses replays.
   - Rich presence: `status` "In Kalos" and `connect` `steam:<server id>`.
   - Browse servers queries Steam's internet server list for app 480 with tags `redex,v5`.
   - Add friend opens Steam's overlay; with a controller alone it uses Steam's gamepad keyboard.
3. **The world server**, `steam:<SteamID64>` over Steam Datagram Relay: **relay only, with ICE off (`P2PTransportICEEnable=0`), so no IP is exchanged** between you and the server.
   - **What it sends:** your SteamID64 and ticket; a name (16 characters, filtered); your 19-byte outfit; the 3DS title ID; map, position and movement mode (up to 10 Hz); whispers (120 characters); reports; and your up to 8 characters (name and look), which the server keeps per account in `accounts/<key>.bin`.
   - **What others see:** players on your map see your name, outfit and **SteamID64**.
   - **Reports** go to the server's `reports.jsonl`: both IDs, the reason, your note, 30 s of positions and the target's last 20 whispers.
   - **No Pokémon, items or money are on the wire** (a project rule until server-side legality checks exist).
   - A plain TCP `host:port` world takes Steam logins only on localhost (the ticket isn't bound over TCP).
4. **There is no official or built-in server.** Worlds are self-hosted with `redex-world --p2p --allow FILE`.
   - They are **invite-only:** an allow-list of SteamIDs, plus `bans.txt`.
   - A host's server advertises in Steam's list and needs UDP 27016 open for its name to show.
   - Hosting needs nothing from the client side.
5. **Turning it off:** leave World as "none" (the default), or start with `--offline`. Online also turns itself off while dev or test options or game-changing mods are on, or when the dump was edited.

**What it installs:** nothing system-wide. No admin, no services, no registry writes, no Defender exclusions. It starts its own tools (`ctrtool`, `xr-recomp`, `ninja`, `clang`), a second `redex.exe`, and `explorer` to open the save and log folders.

**Gameplay:** first test build. The author's known issues:
- Pokémon-Amie is slow at high internal resolutions;
- soft reset closes the game;
- girl puppets can show flat hair on crowded maps;
- the Lumiose salon is untested with others nearby;
- trades, battles, market and friends list aren't in yet.

The repo is hours old, with no outside reports.

**Couldn't verify:** that the three exes were built from tag `v0.1.0` (no CI, and the build needs the game); what a third-party world server logs beyond the published code; gameplay.


## Part: Group 25b audit: AlolaHawaiCpp (Pokémon Sun / Moon / Ultra Sun / Ultra Moon), SMRPG Recomp (Super Mario RPG, Switch)

Audited 2026-11-24. Static analysis only. I downloaded each Windows release asset into an empty scratch folder, checked it against GitHub's digest, and cloned each repository at its tag. I unpacked the AlolaHawaiCpp zip with `C:\Windows\System32\tar.exe`. I listed its PyInstaller installer, and unpacked the SMRPG installer's zstd payload, with two small parsers of my own that read the archive formats and execute nothing. I read Authenticode signatures, imports (`dumpbin /imports`) and strings. I compared the bundled toolchains with the official MSYS2 packages and PyPI wheels, and the shipped sources with the tags. Nothing downloaded was run, loaded or installed.

SMRPG Recomp released again after the Radar sweep, so I audited **0.52.0-beta**, the build the launcher would install. The sweep saw 0.51.0-beta, whose asset was `SMRPG-Recomp-Instalador-0.51.0-beta.exe`.

| Slug | Project | Release | Risk | Needs | Blocker |
|---|---|---|---|---|---|
| pokemon-alola | 1iokjamfdjoiasd/AlolaHawaiCpp | v0.1.0-alpha (prerelease) | low-medium | a decrypted `.3ds`/`.cci` of Pokémon Sun, Moon, Ultra Sun or Ultra Moon (USA tested) | none |
| smrpg-switch | ElKiro1311/smrpg-recompiled | 0.52.0-beta | low-medium | Super Mario RPG (Switch) 1.0.0 base, extracted `exefs\` + `romfs\` folders | none |

Neither project asks for admin, adds Defender exclusions, writes the registry or installs services in the way the entries run them. Both build the game on your PC from your own dump, so the first Play runs a setup step. Both are almost entirely AI-written: every commit in both repos carries a Claude co-author trailer.

---

#### 1. pokemon-alola: 1iokjamfdjoiasd/AlolaHawaiCpp v0.1.0-alpha ("Pokémon Sun / Moon / Ultra Sun / Ultra Moon (AlolaHawaiCpp)")

**Verdict: low-medium. You can add it, but it's the weaker of the two.** The game's ARM11 code is translated to C on your PC, from your own dump, compiled into a native DLL and run inside a modified Azahar core. The README claims about 98-99 % of the executed code runs natively, with Azahar's interpreter covering the rest. Graphics, sound and the 3DS OS services are still Azahar's.
- **What checked out:**
  - The zip equals GitHub's digest.
  - All 209 files of the bundled GCC are byte-identical to MSYS2's packages.
  - The installer's capstone equals PyPI's 5.0.9.
  - The shipped address lists equal the repo.
  - The Azahar patch touches only core, savestate and Vulkan-renderer files, nothing network-related.
  - The binaries' imports and strings fit the source, and no hosts are built in.
- **Why not "low":** the provenance is very thin.
  - The account is 13 days old and has this one repo.
  - The repo and the release went public in the same minute.
  - There is no CI.
  - The three programs (the 42 MB core, the launcher and the installer) are unsigned, and I couldn't rebuild them. The core needs a full Azahar build at `219d743` plus the 91 KB patch; the installer is PyInstaller bytecode.
- **What argues against a throwaway:**
  - Commits carry a personal Gmail address.
  - The core embeds the author's local build path (`C:/Users/gabri/PORTES POKEMON/...`).
  - The code is consistently Brazilian Portuguese.
  - The source tree is modest but real: about 1.2 MB of frontend and recompiler host, a 50 KB ARM-to-C translator, and the installer. Most of the size is Azahar upstream, which is pulled at build time.

**Release.** v0.1.0-alpha (tag → `9fc480f1`, the initial commit), published 2026-11-23 21:17:59 UTC, flagged prerelease. It's the only release. One asset, uploaded by `1iokjamfdjoiasd` at 21:17:47:
- `AlolaHawaiCpp-v0.1.0-alpha-windows-x64.zip`: 62,453,881 bytes, SHA-256 `8365149612c5662f5c988db80ccfd2b2d716bc0d078a43105484cbc349394fac` (equals GitHub's digest), 8 downloads.

The zip has one top folder, `Pokemon Alola PC\`, with 389 files:
- `Instalador.exe` (14,687,588 bytes, unsigned): a PyInstaller build (Python 3.14, windowed). It holds `instalador.py` plus the modules `extrair`, `gerar`, `recomp`, `recomp2` and `thumb`. Of 241 PYZ modules, everything else is standard library. It also bundles capstone 5.0.9, whose `capstone.dll` is byte-identical to PyPI's wheel. Its strings match `instalador/instalador.py` at the tag.
- `bin\PokemonUltraMoon-Recomp.exe` (42,690,560 bytes, unsigned): the Azahar core plus the frontend. It contains the frontend's own strings (menus, achievements, Discord status). It imports WS2_32, plus the CRT, Win32, CRYPT32, bcrypt and SETUPAPI; there is no WinHTTP, WinINet or urlmon. The only URLs are documentation links, plus the "About" link to azahar-emu.org, which opens only when clicked.
- `bin\Pokemon Alola PC.exe` (1,176,576 bytes, unsigned): the game picker (`porte/launcher/launcher.cpp`). It imports only CRT, KERNEL32, USER32, GDI32, SHELL32 and comdlg32.
- `bin\recomp_desligar*.txt`: lists of functions kept on the interpreter (addresses only). `bin\icones_controle\`: 168 PNG button icons.
- `instalador\extras\extras_*.txt`: three entry-point lists (addresses only), byte-identical to the repo.
- `compilador\`: a GCC 16.2 toolchain. All 209 files are byte-identical to MSYS2 UCRT64 packages: `gcc` 16.2.0-6 (`gcc.exe` = its `cc.exe`, `cc1.exe`, `collect2`, `libgcc.a`, `liblto_plugin`), `binutils` 2.47-4 (`as.exe`, `ld.exe` = `ld.bfd.exe`), and crt/headers/libwinpthread r598, gmp, mpfr, mpc, isl, zlib 1.4, zstd, libiconv 1.19.1 and gettext-runtime. I downloaded those packages from repo.msys2.org to compare.
- `README.txt` / `LEIA-ME.txt` (English / Portuguese).

No game code, assets or keys are included.

**What it needs**
- **Dump:** your own decrypted cartridge dump (`.3ds` or `.cci`, NCSD) of one of these titles. Each has one ID worldwide:

  | Game | Title ID |
  |---|---|
  | Pokémon Sun | `0004000000164800` |
  | Pokémon Moon | `0004000000175E00` |
  | Pokémon Ultra Sun | `00040000001B5000` |
  | Pokémon Ultra Moon | `00040000001B5100` |

  The README says the USA dumps are the tested ones.
- **What the code checks:** the NCSD/NCCH magic, the program ID (one of the four), and the NCCH NoCrypto flag (encrypted dumps are refused). There's no hash check, so another region with the same ID would be accepted but is untested.
- **Handover:**
  - The frozen installer has a headless mode: `Instalador.exe --auto <rom> <dest>`. The entry runs it with `%ROM% %GameDir%` until `Pokemon Alola PC.exe` exists, and sets `INSTALADOR_SEM_ATALHO=1` so it adds no desktop shortcut.
  - In this mode it shows no window, and its output goes nowhere (a windowed PyInstaller exe has no stdout). A failure is silent; the cure is running `Instalador.exe` by hand.
- **What the install does:**
  - copies the dump's main NCCH partition to `jogo\<game>.cxi` (about 3.5 GB);
  - runs `extrair` (reads the ExeFS code and `.cro` modules) and `gerar --generoso --extras ...` (ARM to C);
  - compiles with the bundled `gcc -O1` (up to 8 jobs), then links `momiji_nativo.dll` / `nativo_ultrasun.dll` / `nativo_sun.dll` / `nativo_moon.dll`;
  - copies the core, the launcher, the icons and the per-game list from `bin\`, writes `instalador_origem.txt` and `instalacao.txt`, and deletes `compilacao\`.
  - About 8 minutes per game; 6 GB free during the build, 3.6 GB after.
- **One install, four games:**
  - The entry has one ROM spec (any of the four names), so the launcher sets up the first match only.
  - More games are added from the in-app picker (Install game). It reopens `Instalador.exe`, whose default target is `%USERPROFILE%\Pokemon Alola PC`, so the user must point it at the game folder.
- **Running:** Play opens `Pokemon Alola PC.exe`. It lists the installed games (it checks `jogo\<cxi>` and the DLL), starts `PokemonUltraMoon-Recomp.exe "<cxi>"`, and closes.
- **Where things live:** everything is in `%APPDATA%\Pokemon Ultra Moon\` (the name is fixed for all four games):
  - `config.ini`;
  - `sdmc\` (Azahar's user directory, so 3DS saves and extdata live there);
  - `backups\`, `log\`, `conquistas*.txt`, `capturas\` and `mods\`.
- **Updates:** a release replaces only the setup kit. Deleting a game's DLL and `Pokemon Alola PC.exe` makes Play rerun the installer.
- **Requirements:** Windows 10/11 x64, a Vulkan GPU and an SSE4.2 CPU.

**Provenance**
- **The account:** `1iokjamfdjoiasd` was created 2026-11-11 20:39 UTC. It has no name, bio or followers, and 1 public repo.
- **The repo:** created 2026-11-23 21:17:20 UTC; 1 star, 0 forks, 0 issues. Not a fork.
- **History:** 5 commits, 2026-11-23 21:17 to 22:24:
  - "Initial public release: static recompilation toolkit and PC frontend" (tagged);
  - three README commits;
  - a merge of PR #2 from branch `aviso-projeto-pessoal`.

  The four non-merge commits carry `Co-Authored-By: Claude Opus 5.5`. Only the merge is signed (GitHub's web-flow); it's authored with a personal Gmail address. The README says it's a personal project whose updates may stop without notice.
- **Licence:** GPL-2.0-or-later (Azahar's). `THIRD_PARTY.md` lists Azahar, Unicorn headers, DejaVu, Capstone and GCC/MinGW.
- **No CI, no workflows.** The zip's file dates span 2026-11-20 to 11-23.
- **Base:** Azahar commit `219d743` exists upstream ("core: 3gx: Implement homebrew load flag", 2026-10-08).
- **What I checked:** the toolchain against MSYS2, capstone against PyPI, the extras lists against the repo, and the installer's strings against `instalador.py`. Nothing in the bytecode or strings points to undeclared behaviour.
- **Can't verify:** the core, the launcher and the installer exe come from the tag. None of them could be rebuilt here, and none is signed.

**Network: everything it can contact**
1. **Installer: nothing.** It's frozen with capstone inside. The source's fallback `pip install --user capstone` applies only to the unfrozen script; frozen, `sys.executable` is `Instalador.exe` and capstone imports fine.
2. **Game frontend:**
   - No update check or telemetry.
   - Discord Rich Presence is on by default, but its application ID is empty (`kDiscordIdPadrao = ""`), so it never connects. With an ID set in `config.ini`, it writes to the local pipe `\\.\pipe\discord-ipc-N`.
3. **Azahar core:** it keeps Azahar's emulated 3DS network stack: SOC/HTTP services for the game, multiplayer rooms (`Network::RoomMember`) and the Artic Base client. No hosts are built in, and nothing in the frontend joins a room or starts Artic Base. Nintendo's 3DS online services are shut down.
4. **Menu link only:** "About > Core: Azahar" opens azahar-emu.org in the browser.

**What it installs:** with the entry, nothing outside the game folder and `%APPDATA%\Pokemon Ultra Moon`. Left to its defaults, the installer would add a desktop shortcut "Pokemon Alola PC.lnk", made by a hidden PowerShell `WScript.Shell` call; the entry suppresses it. There are no registry writes, services, admin prompts or Defender exclusions. Uninstall = delete the game folder and `%APPDATA%\Pokemon Ultra Moon`.

**Gameplay:** alpha, called a "test" build in its README.
- **Features:** frame interpolation to 240 fps, 16:9, upscaling, FXAA, photo mode (F9), achievements, save states (F5/F8), and Xbox/PlayStation icons.
- **Language:** English by default, Portuguese optional.
- **No issues filed yet.**

**Couldn't verify:** that the three programs come from the tag; the headless install end to end (not run); untested regions.

---

#### 2. smrpg-switch: ElKiro1311/smrpg-recompiled 0.52.0-beta ("Super Mario RPG (SMRPG Recomp)")

**Verdict: low-medium. You can add it.** It's LAS Recomp, which is already in the library (`las`, see group 18), carried to Super Mario RPG (Switch, 2023). The README says it starts from LASRecomp commit `579fdad`, which exists upstream (2026-11-06). It has the same runtime (kernel, HLE services, NVN → Vulkan) and the same build-on-your-PC model. The release is a single native installer with a zstd payload rather than a zip.
- **What checked out:** almost everything bundled is a verified third-party build:
  - every MSYS2 DLL and all 296 clang headers equal MSYS2's packages;
  - Python is the PSF-signed embeddable;
  - capstone, unicorn and lz4 equal PyPI's wheels;
  - the AMD DLLs are AMD-signed;
  - six DLLs and three fonts equal the LAS install;
  - the generator, the gamelib sources and the installer source equal the tag.
- **Why not "low":**
  - It's hand-built and uploaded, with no CI.
  - The commits use an anonymous `smrpg-recomp <smrpg-recomp@example.invalid>` identity.
  - The new programs are unsigned and couldn't be rebuilt: `smrpg-recomp.exe`, `builder.dll`, `lsfg.dll`, a new FFmpeg build, `libopus` and the installer stub.

**Overlap with `smrpg`:** none. The existing `smrpg` entry is mstan's SNES recomp (`SuperMarioRPGSNESRecomp.exe`, a `.sfc`). This one is the 2023 Switch remake, a different game build, so it gets its own slug, `smrpg-switch`, and is not an `alternativeTo`. The ROM specs can't cross-match: `smrpg` takes `.sfc`/`.smc` files only, and this one takes only dump folders (no extensions listed).

**Release.** 0.52.0-beta (tag → `62a83d09`), published 2026-11-23 15:04:08 UTC, not flagged prerelease, title "in English and Spanish". 0.51.0-beta (tag → `9a61305d`) came 13 hours earlier. Assets, all uploaded by `ElKiro1311`:
- `SMRPG-Recomp-Installer-0.52.0-beta.exe`: 126,683,713 bytes, SHA-256 `99a8fcde6b00bea54a807e60cb83e66f6177ec08264a3ab1765658cdbcc74373` (equals GitHub's digest), 24 downloads.
- `mingw-w64-gcc-16.2.0-7.src.tar.zst` and `mingw-w64-libiconv-1.19.1-1.src.tar.zst`: GPL/LGPL source offers, not needed.
- 0.51.0-beta's `SMRPG-Recomp-Instalador-0.51.0-beta.exe`: 126,645,932 bytes, SHA-256 `3b521ad0...` (not inspected).

The installer is not Inno, NSIS or PyInstaller. It's `tools/installer/installer.c`: a 1,724,825-byte Win32 stub followed by 549 zstd entries (124,927,115 bytes), an index and the magic `SMRPGPK1`. The stub is unsigned and imports only CRT, KERNEL32, USER32, GDI32, SHELL32, ole32 and COMCTL32; it has no network imports and no URLs. The payload holds:
- **`smrpg-recomp.exe`** (4,391,424 bytes, unsigned): the runtime. It imports SDL3, Vulkan, FFmpeg, opus, shaderc, `pdh` and WS2_32 (LiveSplit). It has no WinHTTP or WinINet.
- **DLLs:**
  - Byte-identical to `recomps\las`: SDL3, `libshaderc_shared`, `libstdc++-6`, `libgcc_s_seh-1`, `libwinpthread-1` and `libiconv-2`. The last four also equal MSYS2's `libstdc++`/`libgcc` 16.2.0-7, `libwinpthread` r598 and `libiconv` 1.19.1.
  - Unsigned and new: FFmpeg `avcodec-63`, `avformat-63`, `avutil-61`, `swscale-10` (a newer build than LAS's; the FFmpeg 9.0.2 source ships in `licenses\sources`), `libopus-0` and `lsfg.dll` (`tools/lsfg`; imports only CRT/KERNEL32).
  - Signed by Advanced Micro Devices: `amd_fidelityfx_loader_vk`, `_upscaler_vk` (both byte-identical to the `plza` install) and `_framegeneration_vk`.
- **Fonts:** DejaVu and Baloo 2, byte-identical to LAS, plus BIZ UDPGothic.
- **`builder\`:**
  - `builder.dll` (2,941,355 bytes, unsigned; `game_builder.cpp`, imports bcrypt and libclang-cpp/libLLVM).
  - MSYS2 DLLs, all byte-identical to the packages: `libLLVM-23` / `libclang-cpp` (llvm-libs / clang-libs 23.1.5-1), `libffi-8` 3.8.0, `libxml2-16` 2.15.4, `libzstd` 1.5.7 and `zlib1` 1.4.
  - `clang\include` (296 files, = MSYS2 `clang` 23.1.5-1) and `mingw\` (36 files, = MSYS2 crt/headers r598 and gcc 16.2.0-7's libgcc).
  - `python\`: the 3.12 embeddable. Its DLLs/PYDs are signed by the Python Software Foundation, its vcruntime by Microsoft, and `_socket`/`_ssl`/`_hashlib` are removed (`toolchain.sh`). `site-packages` holds capstone 5.0.9, unicorn 2.1.4 and lz4 4.4.5, all files identical to PyPI's wheels. `gen\` (15 files) is byte-identical to the tag.
- **`gamelib-src\`** (7 files, identical to the tag) and `licenses\`. `licenses\sources\installer-source.zip` holds 17 files, all identical to the tag.

No game files, code or keys are included.

**What it needs**
- **Dump:** Super Mario RPG (Switch, 2023), title `0100BC0018138000` (one worldwide release), **version 1.0.0 with no update**, as **decrypted, extracted `exefs\` and `romfs\` folders**. NSP/XCI aren't read and no keys are used.
- **What the code checks:**
  - `exefs\main`'s NSO build ID must be `e968832cade2ad7cbd85b6c6dfe1d9c1`, the only version in `versions.h`;
  - the title ID in `main.npdm`;
  - that `exefs\sdk` exists;
  - every RomFS file, by path and size (FNV-1a table `romfs_files.h`).

  There's no whole-dump hash.
- **Handover:**
  - The installer has a scripted mode: `--game <dump> --dest <folder> [--no-shortcuts] [--lang en] --auto`. It installs with its window showing progress, then closes (exit 0 = OK).
  - Each release adds a new versioned exe, so the entry runs it through `cmd /d /c for %f in (SMRPG-Recomp-*.exe) do %f ...`, the pattern `nx2navi-s2` uses, with `%ROM%` and `%GameDir%`, until `extracted\lasgame.dll` exists.
  - Old installers are never deleted by sync, so `afterUpdate` says to delete the old one first; otherwise both run in name order.
- **What the install does:**
  - checks the copy fully before writing;
  - puts it into `extracted\` (hard links on the same drive), so no extra space is used, and deleting the game folder leaves the dump intact;
  - unpacks the program;
  - in-process, translates `exefs\main` and `exefs\sdk` with the embedded Python generator, then compiles and links them with clang/lld into `extracted\lasgame.dll` for this CPU (x86-64-v3 with AVX2, else v2/v1).
- **Build size and time:** 10-20 minutes; it needs about 10 GB free (6.4 GB game, 0.45 GB program, 1.4 GB build), or less with hard links. The destination path must stay under 110 characters.
- **Logs:** `install.log` and `build.log`.
- **Running:** `smrpg-recomp.exe --play` boots straight into the game, skipping the start screen.
- **Where things live** (all in the game folder):
  - `save\` (saves) and `larecomp.ini` (settings);
  - `cache\` (shaders) and `lasrecomp.log`.
- **Requirements:** Windows 10/11 x64 and a Vulkan 1.3 GPU; AVX2 recommended.

**Provenance**
- **The account:** `ElKiro1311` was created 2022-11-05 and has 0 followers and 6 public repos:
  - `smrpg-recompiled` and `smrpg-recompiled-android` (both 2026-11-23);
  - `Atrio`, `pedila` (2 stars);
  - forks of `NX2navi` (in this library) and `Wand-Enhancer`.
- **The repo:** created 2026-11-23 01:35 UTC, MIT; 4 stars, 0 forks, 0 issues.
- **History:** 3 commits, one per release plus a README edit, all authored as `smrpg-recomp <smrpg-recomp@example.invalid>`. They are unsigned, and each carries a Claude co-author trailer. The public history is squashed: the first commit is the whole 0.51 tree (751 files, including LAS's randomizer and macOS/Linux parts the README says are unused).
- **No CI, no workflows.** The 0.52 assets were uploaded 3 minutes after the tagged commit.
- **What I checked:** every MSYS2, Python and PyPI component above against upstream; the AMD signatures; 11 files against the LAS and Z-A installs; and the generator, gamelib and installer sources against tag `0.52.0-beta` (all identical).
- **Can't verify:** `smrpg-recomp.exe`, `builder.dll`, `lsfg.dll`, FFmpeg, `libopus` and the installer stub. All are unsigned, and none was rebuilt.

**Network: everything it can contact**
1. **Installer: nothing.** It has no network imports or URLs; the embedded Python lacks `_socket`/`_ssl`.
2. **Start-screen update check, inherited from LAS.** On the start screen, once per launch, it spawns `%SystemRoot%\System32\curl.exe` for `https://api.github.com/repos/peiikai/LASRecomp/releases?per_page=100`. That is the upstream LAS project, not this one; its version string is still `beta_5.4`. It only shows a "newer release" link that opens GitHub in the browser; nothing is downloaded.
   - `--play` skips the start screen, but returning to the title screen may show it, and with it the check.
   - The entry sets `LARECOMP_NO_UPDATE_CHECK=1`, which turns the check off entirely.
3. **LiveSplit (off by default):** a TCP client to `localhost:16834`, configurable as `livesplit_host` in `larecomp.ini`. It only sends timer commands.
4. **Lossless Scaling frame generation (opt-in):** `lsfg.dll` loads `Lossless.dll` from your own Lossless Scaling install; neither the repo nor the installer includes or downloads it.
5. **No telemetry.** Crash and bug reports are manual (attach `lasrecomp.log` to an issue).

**What it installs:** with the entry, nothing outside the game folder.
- Its defaults, which the entry doesn't use, would install into `%LOCALAPPDATA%\Programs\SMRPG Recomp` and add desktop and Start-menu shortcuts (`IShellLink`); the entry passes `--no-shortcuts`.
- It relaunches itself with Control Flow Guard off (a per-process mitigation attribute, not a system setting).
- There are no registry writes, uninstall entry, services, admin prompts or Defender exclusions. Uninstall = delete the game folder (the dump's hard links stay intact).

**Gameplay:** beta.
- **The README claims:** it plays start to finish in everything tested (movies, menus, exploring, battles, saving).
- **Features:** ultrawide to 21:9+, up to 8K internal resolution, HDR, up to 240 fps, FSR 4/3.1/2.3 with frame generation, HD textures, and English/Spanish menus (0.52 translated everything to English).
- **No issues filed yet.** An Android port lives in a separate repo.

**Couldn't verify:** that the unsigned programs come from the tag; the scripted install end to end (not run); how the `cmd` for-loop behaves with several installers present (by design it runs each in name order).

---

**Summary**
- **pokemon-alola:** low-medium. Add it if wanted. The toolchain checks out byte for byte. The core, launcher and installer are unverifiable, from a two-week-old one-repo account, and the headless install is silent.
- **smrpg-switch:** low-medium. Add it. It's LAS Recomp's runtime with nearly every bundled component verified upstream. It's hand-built under an anonymous commit identity, and LAS's read-only update check is turned off by the entry.


## Part: Group 25c audit: AriaOfSorrowRecomp (Castlevania: Aria of Sorrow), THPSource2 (Tony Hawk's Pro Skater 2)

Audited 2026-11-24. Static analysis only. I downloaded the Windows release zips into empty scratch folders, checked them against GitHub's digests, and extracted them with `C:\Windows\System32\tar.exe`. Then I read their Authenticode signatures, imports (`dumpbin /imports`), headers and strings, and compared the shipped files with the tagged source and with each project's own CI artifacts. I also compared the bundled third-party DLLs with their official releases. Nothing downloaded was run, loaded or installed.

| Slug | Project | Release | Risk | Needs | Blocker |
|---|---|---|---|---|---|
| aos | ZNRiver/AriaOfSorrowRecomp | v0.0.1 | low-medium | Castlevania: Aria of Sorrow (USA) `.gba`, game code `A2CE` (not checked by the code) | none (untested on a trimmed dump) |
| thps2 | afcurtis/THPSource2 | v0.7 | low-medium | THPS2 PC files: `THawk2.exe` (Value re-release or the unprotected 2000 exe, by SHA-256) + `ALL.PKR`, plus `Music\`, `med\Movies\` | none |

Neither project asks for admin, writes the registry, installs services or adds Defender exclusions. Neither keeps anything outside its own folder, apart from a temporary copy of the ROM in `%TEMP%` while AriaOfSorrowRecomp runs. Both release zips were byte-for-byte reproduced by CI from the tag, differing only in PE timestamps.

---

#### 1. aos: ZNRiver/AriaOfSorrowRecomp v0.0.1 ("Castlevania: Aria of Sorrow (AriaOfSorrowRecomp)")

**Verdict: low-medium. You can add it.** It is a small, self-contained GBA "AOT recompiler": `recomp-ariaofsorrow.exe` turns the ROM's ARM/Thumb code into x86-64 machine code itself. It then writes a new exe: an embedded runtime stub (GBA bus, PPU, APU, HLE BIOS, an ARM/Thumb interpreter for whatever wasn't translated, Direct3D 11 and Dear ImGui) with the code, the ROM and a footer appended.
- **Toolchain:** it **downloads no toolchain and needs none**. There is no compiler step on your PC at all: the "build" is one sub-second file write. So there is nothing to pin. CI builds the recompiler with the runner's preinstalled clang/CMake/Ninja (unpinned, but that only affects CI).
- **Security:** the code is clean and short (about 6,900 lines of its own plus Dear ImGui 1.91.9). Neither program has socket, HTTP, registry or process-creation code. The shipped exe is a CI build of the tag (see Provenance).
- **Why not "low":** the provenance is very thin, and the port is unproven.
  - The repo was created at 00:24 UTC today and released 28 minutes later.
  - It has 0 stars and 9 downloads.
  - The account is 3 months old, and its only other repos are three forks made the same night.
  - Nothing in the code is specific to Aria of Sorrow: it accepts **any** `.gba`, checks no hash or game code, and there are no screenshots or test reports.
  - The runtime is a small GBA core (a 425-line PPU), so accuracy on this game is unknown.

**Release.** v0.0.1 (tag → `11d7ed4d`, published 2026-11-24 00:52 UTC, not prerelease) is the only release. `AriaOfSorrowRecomp-v0.0.1-windows-x64.zip`:
- 544,193 bytes, SHA-256 `983c60b1bf1da6b5434d5f2cb0b389fda564f123192ad75da3816208114785d0` (equals GitHub's digest);
- **uploaded by `github-actions[bot]`** from run 45300581467, workflow "Create Release (Manual)" (`release.yml`). The author dispatched it on `main` at `11d7ed4`, the tag's commit.

The zip has three files at its root:
- `recomp-ariaofsorrow.exe` (1,142,784 bytes, unsigned, console subsystem). Its PE timestamp (00:52:38 UTC) falls in that run.
- `README.md` and `LICENSE`, identical to the tag.

**What it needs**
- **ROM:** Castlevania: Aria of Sorrow (USA), header title `CASTLEVANIA2`, game code `A2CE`, maker `A4`. It uses `SRAM_F_V102` saves, and the runtime emulates SRAM (64 KB), so saves are supported.
- **What the code checks:** nothing beyond a minimum size of 0xC0 bytes. The title and game code are only printed. The entry matches by game code `A2CE`; no hash is pinned, because the code checks none.
- **Handover:** a `provide.setup` runs `recomp-ariaofsorrow.exe %ROM% -o %GameDir%\AriaOfSorrow.exe` until `AriaOfSorrow.exe` exists. Play then starts that exe.
  - The recompiler copies the ROM to `%TEMP%\aos_recomp_input.gba` while it works and deletes it afterwards.
  - The built exe **contains the whole ROM**. It is made on your PC and is never in a release; don't share it.
- **Updates:** a release only replaces the recompiler. The built exe isn't in the zip, so the overlay keeps the old one. The entry's `afterUpdate` says to delete `AriaOfSorrow.exe` and press Play to rebuild.
- **Where things live:** everything beside the exe:
  - `AriaOfSorrow.sav` (SRAM, named after the exe);
  - `recomp_config.ini` (video, audio, language, key/pad bindings; the F10 menu writes it).
  - Dear ImGui's `imgui.ini` is disabled.
- **Requirements:**
  - Windows x64 with Direct3D 11 and `D3DCompiler_47.dll` (part of Windows).
  - The **Visual C++ 2015-2022 x64 runtime**: both programs import MSVCP140/VCRUNTIME140/VCRUNTIME140_1, despite the README's "zero dependencies".
  - Both programs are console-subsystem (`main`, no `WIN32`), so a console window opens beside the game.

**Provenance**
- **The account:** `ZNRiver` ("Kauã Gabriel") was created 2026-08-28 and has 1 follower and 5 public repos: this one, a profile repo, and the forks `bore`, `openidea` and `rea` (all made 2026-11-24 00:36-00:41).
- **The repo:** created 2026-11-24 00:24 UTC; 0 stars, 0 forks, 0 issues.
- **History:** 7 commits, all by ZNRiver (personal Gmail address), unsigned, in conventional-commit style. Five were committed in the same 2 seconds (00:44:29-30) as a complete project ("feat(runtime)…", "feat(recompiler)…"), then CI tweaks.
- **Licence:** MIT; Dear ImGui is MIT.
- **CI:** two workflows on `windows-latest`. Both use `ilammy/msvc-dev-cmd@v1`, and both use `actions/cache@v4` on `build/` with a loose restore key.
  - `build-release.yml` (push/tag/PR) builds and uploads an artifact;
  - `release.yml` (manual dispatch) builds and publishes with `softprops/action-gh-release@v2`.
  - Third-party actions are pinned by major tag, not SHA.
- **What I checked:**
  - The release exe equals the artifact of push run 45300452504, built at the same commit, except 2 bytes: the PE timestamps of the outer exe and of the embedded stub.
  - The embedded runtime stub (950,784 bytes at offset 0x22000) imports only:
    - d3d11, D3DCOMPILER_47, dxgi via d3d11, WINMM (waveOut), USER32, GDI32, IMM32 and dwmapi;
    - KERNEL32 (VirtualAlloc/VirtualProtect/FlushInstructionCache for the code blob);
    - SHELL32 `ShellExecuteW` (Dear ImGui's default open-URL handler, which the runtime never calls);
    - the VC++ runtime.
  - The recompiler imports only KERNEL32 file APIs and the CRT.
  - String scans of both show no URLs except Dear ImGui's FAQ link.
- **Code execution model:**
  - The runtime reads its own exe, maps the code blob read-write, flips it to execute-read (W^X respected), and calls into it through a dispatch table.
  - Untranslated code (IWRAM/EWRAM, dynamic jumps) runs in the interpreter.
  - It only ever executes code generated from your ROM by the recompiler.

**Network: everything it can contact**
1. **Build: nothing.** No toolchain, package or data is downloaded.
2. **The game: nothing.** It has no socket/HTTP code, no update check and no telemetry. Its only external calls are XInput (`xinput1_4`/`xinput9_1_0`), waveOut and Direct3D.

**What it installs:** nothing outside the game folder (plus the transient `%TEMP%` ROM copy). Uninstall = delete the folder.

**Gameplay:**
- Claimed: an F10 settings menu (or R3), English/Portuguese/Spanish UI, keyboard and XInput rebinding, fast-forward, F5/F7 quick save/load, F8 reset, F11 fullscreen, 3:2 / integer / stretch scaling, nearest/linear filtering, VSync.
- Audio is cycle-locked (280,896 cycles/frame) with dynamic rate control.
- There are no screenshots, issues or reports of it playing Aria of Sorrow.

**Trimmed dumps:** the cartridge is 8 MB, and trimmed dumps drop only the padding. For reads past the end of a trimmed ROM the runtime returns 0, not the cartridge's 0xFF. That is probably harmless but untested.

**Couldn't verify:** that it boots or plays Aria of Sorrow; how a trimmed ROM behaves; the quick-save implementation (no state file is written, so states are probably in memory only).

---

#### 2. thps2: afcurtis/THPSource2 v0.7 ("Tony Hawk's Pro Skater 2 (THPSource2)")

**Verdict: low-medium. Can be added.** It is a decompilation of the 2000 PC release, descended from tritao's OpenTony and rebuilt as a 64-bit Windows program on SDL3 (OpenGL or SDL_GPU) and FFmpeg 8.1.3. It ships with its own ImGui launcher, `THPSource2.exe`. The engine reads only data from your copy: the static tables out of `THawk2.exe` and the files out of `ALL.PKR`. None of the original x86 code runs.
- **Strong provenance for a new repo:** every program in the zip is byte-identical to the CI artifact built from the tag. The FFmpeg DLLs differ only in PE timestamps. `SDL3.dll` is byte-identical to SDL's official 3.4.16 build. CI fetches its toolchain and libraries by SHA-256 pin.
- **Why not "low":**
  - It is a two-day-old repo from an account with no other public work.
  - The binaries are unsigned.
  - The launcher has an opt-out update check, which the entry turns off.
  - The optional texture upscaler downloads and runs a third-party exe, though pinned by SHA-256.
  - The upstream it builds on (OpenTony) states no licence.

**Release.** v0.7 (tag → `bdf18ec0`, published 2026-11-23 22:24 UTC, not prerelease) is the only release.
- **The tag:** `bdf18ec0` is a parentless twin of `main`'s root commit `c059712a` (same tree, same message and time). `main` has since gained a Wine-cleanup CI fix, a licence-text change and README edits, with no program changes.
- **Assets, both uploaded by `afcurtis` by hand:**
  - `thpsource2-win64.zip`: 8,156,075 bytes, SHA-256 `fb84bd181c9635e0843ac21d4393768e936990ed493a9241a2fbafa9ea9b4a01` (equals GitHub's digest and the `.sha256` asset); 25 downloads.
  - `thpsource2-win64.zip.sha256`.

The zip has one top folder, `thpsource2-win64\`, with 20 files:
- `THPSource2.exe`: 4,339,200 bytes, GUI subsystem; the launcher.
- `Build\`:
  - `opentony.exe` (1,698,304 bytes): the first-run preparer and session wrapper;
  - `opentony_spike.exe` (1,477,632 bytes): the game host, "linked at the retail base";
  - `opentony_standalone.dll` (8,541,696 bytes): the reconstructed game;
  - `opentony_spike_video.dll`;
  - `SDL3.dll`, `avcodec-62.dll`, `avformat-62.dll` and `avutil-60.dll`.
- `Licenses\` (10 files) and `README.md`.
- All binaries are unsigned. They link against the Windows UCRT (`api-ms-win-crt-*`, part of Windows 10/11), so no VC++ redistributable is needed.

**What it needs**
- **Game files:** your own PC "Tony Hawk's Pro Skater 2", one of two builds identified by the SHA-256 of `THawk2.exe`:
  - the **Activision Value re-release**: `f2c7ca7cbc31abd8f748bd4afdc1e30aa1a6700ce91893b618450fd16172669c` (on that disc in `SETUP\data`);
  - the **original 2000 release's unprotected exe**: `003152194111a3e564c1a458da2a02cc1187a4f47c147a4126f5d37913cfee8a`, 1,460,224 bytes (the one PARTYMOD and the THPS2 Cumulative Patch use). Its static data is rebuilt at the re-release's addresses from a recipe of address/offset copies (`original_2000_static.inc`), then checked against SHA-256 `608acf3c…`.
  - The 2000 disc's own SafeDisc 2 exe (`bca39d17…`) is **refused**. The import still copies everything else, and you put the unprotected exe into `Data\Game`.
  - Besides `THawk2.exe`: **`ALL.PKR`** (required), plus `Music\` and `med\Movies\` (optional: without them there is no music or no movies).
- **Store support:** the `store` field doesn't fit. THPS2 PC has never been sold on Steam or GOG, so there is no app ID to look up, and `store` would also make the tile a "pc" game, while this is a port. Like the existing PC ports whose engines import data themselves (Daggerfall Unity's wizard, TFE's search), this one uses its own **data-folder handover**:
  - On first start, `THPSource2.exe` asks for an installed game folder, the disc or a copy of it (`SETUP\data`, `SETUP\med`), or a disc image (`.iso`, `.bin`, `.img`, read by its own ISO 9660 reader).
  - It copies the files into `Data\Game`, skipping files already there at the same size.
  - Its first Play runs `Build\opentony.exe --prepare`, which writes `Data\Unpacked\thawk2_static.img` and unpacks `ALL.PKR` (about 200 MB). After that `THawk2.exe` isn't needed.
  - Nothing in the launcher's CLI takes an import path, so the entry has no `roms` spec. A disc-image spec could also wrongly match a PS1 THPS2 `.bin`/`.iso`.
- **Entry:** `exePath` `THPSource2.exe` with `--no-update-check`, which skips the start-up web request for that launch, and so for every launch from RecompLauncher. `--play` would skip its launcher page, but that page is where the import happens.
- **Updates:** the zip carries only `Build\`, `Licenses\`, `README.md` and `THPSource2.exe`. `Config\`, `Data\`, `Saves\`, `Mods\`, `Screenshots\` and `Logs\` aren't in it, so the launcher's overlay keeps them and no `preserve` is needed.
- **Where things live:** all inside the game folder:
  - `Config\THPSource2.ini` (launcher, game options and bindings), `Config\TrickSets.ini` and `TH2_OPT.CFG`;
  - `Saves\` (`*.SAV`, `*.PRK` parks, `highscores.tsv`);
  - `Mods\` (loose files that replace the game's own; `Mods\Music\` for `.bik` songs);
  - `Screenshots\` (F8);
  - `Logs\` (`sessions.txt`, `runs\`, `reports\`, a minidump on hang).
- **Requirements:** Windows 10 1903+ 64-bit (UTF-8 manifest), OpenGL or an SDL_GPU-capable GPU. Vulkan is needed only for the optional upscaler.

**Provenance**
- **The account:** `afcurtis` ("Austin Curtis") was created 2018-02 and has 1 follower and 1 public repo.
- **The repo:** created 2026-11-22 20:23 UTC; 15 stars, 0 forks, 1 open issue (Hangar debris spawning early).
- **History:** 11 commits on `main`, all by afcurtis with the noreply address.
  - The 4 code/CI commits are unsigned.
  - The 7 README edits are GitHub web-UI commits, so they are signed by GitHub.
  - The first commit, "THPSource2: first public release", drops the whole tree: 3,281 files of source, RE notes, Ghidra/GDB tooling and about 200 test files.
  - `AGENTS.md` shows AI-assisted development.
- **Licence:** MIT for THPSource2's own code. It is based on tritao/OpenTony (created 2026-08-25, 1 star), whose repo states no licence; `THIRD_PARTY_NOTICES.md` says so openly. SDL3 and zlib are under the zlib licence, Dear ImGui and PARTYMOD's settings layout under MIT, FFmpeg under LGPL-2.1+ (built without GPL/nonfree/version3), plus the llvm-mingw runtime.
- **CI:** `native.yml` runs on every push. It cross-builds with llvm-mingw on `ubuntu-latest` and uploads `opentony-win64`.
  - Pinned by SHA-256 in `re/config/*.yml`: llvm-mingw 20261006 (`5f9c6ed9…`), SDL3 3.4.16 VC (`1a784cb2…`), FFmpeg 8.1.3 source (`7138d28c…`) and zlib 1.3.1 (`9a93b2b7…`).
  - Run 45278499118 on tag `v0.7` succeeded. Its artifact (`sha256:9057ad29…`, 8,141,766 bytes) holds `thpsource2-win64.zip` (8,156,074 bytes).
- **What I checked:**
  - Release versus that CI zip:
    - `THPSource2.exe`, `opentony.exe`, `opentony_spike.exe`, `opentony_spike_video.dll`, `opentony_standalone.dll`, `SDL3.dll`, the README and all licence files are **byte-identical**;
    - the three FFmpeg DLLs differ in exactly 4 bytes each: the COFF and export-directory timestamps.
    - The release was uploaded 13 s before the CI artifact finished, so the author built it locally, and the build reproduces CI.
  - `SDL3.dll` equals `lib\x64\SDL3.dll` of libsdl-org's `SDL3-devel-3.4.16-VC.zip` (`1f989693…`).
  - Imports:
    - `THPSource2.exe`: CreateProcessW (for `opentony.exe`, `curl.exe`, `tar.exe` and the optional upscaler, all with `CREATE_NO_WINDOW`), ShellExecuteW (its project page, Explorer), MoveFileExW and SDL3.
    - `opentony.exe`: bcrypt (SHA-256), and CreateProcessA for `opentony_spike.exe`.
    - None imports WinINet, WinHTTP, Winsock, the registry APIs or any remote-process APIs.

**Network: everything it can contact**
1. **Launcher start (off in the entry):** one `curl.exe` HEAD of `https://github.com/afcurtis/THPSource2/releases/latest`, not followed. A newer tag only shows a notice with a link. Nothing is downloaded. `--no-update-check` (passed by the entry) or the **Check for updates** box turns it off.
2. **"Upscale textures…" (optional, only when clicked):**
   - downloads `upscayl-bin-20251207-174704-windows.zip` (AGPL, 2,421,760 bytes, SHA-256 `1f0f65c5…`) from github.com/upscayl, plus one model's `.param`/`.bin` from `raw.githubusercontent.com/upscayl/...` (the default is UltraSharp 4x).
   - Every file's SHA-256 is pinned in `upscale_tables.inc` and checked; a mismatch is deleted.
   - It then runs `upscayl-bin.exe` (a third-party Vulkan program) over the dumped textures, into `Data\Upscaler` and `Data\Upscaled` (about 710 MB). Note that the model URLs point at `main`, not a commit, so an upstream change would fail the hash check instead of being used.
3. **"Report on GitHub":** zips the run's logs locally with `tar.exe`, selects the zip in Explorer, and opens the issue form in your browser. Nothing is uploaded for you.
4. **The game: nothing.** No shipped binary imports Winsock, WinINet or WinHTTP, so there is no online play, update check or telemetry in the game itself.

**What it installs:** nothing outside the game folder. There are no registry writes, shortcuts or services. Uninstall = delete the folder.

**Gameplay:**
- **Version and modes:** v0.7, playable through career, single session, free skate and the park editor.
- **Display and controls:** up to 120 fps, any resolution and aspect ratio, fog and draw-distance options, true-colour textures, 4x supersampling, and a free camera on the second stick.
- **Presets:** Enhanced, Original PC and Original PlayStation (CRT).
- **Launcher extras:** Quick Start (speed runs, competitions, trick-set editor), a high-score log, custom soundtracks (RETHAWED packs work), and controller support through SDL.
- **Known issue:** debris in Hangar spawns before the helicopter leaves.

**Needs:** the PC game files. Console versions (N64, PS1 and others) can't be used: the project reads only the PC files.

**Couldn't verify:** the game itself (not run); that the disc-image import handles a `.bin` of a real THPS2 PC disc; the upscaler's third-party exe beyond its pinned hash.
