<h1 align="center">Recompendium</h1>

<p align="center"><b>Every native PC port and recompilation of your console games, in one couch-friendly app.</b></p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#safety-and-trust">Safety</a> ·
  <a href="#your-files">Your files</a> ·
  <a href="#building-from-source">Build</a> ·
  <a href="#faq">FAQ</a>
</p>

Fans have rebuilt a remarkable number of console games as native Windows programs: static recompilations like *Zelda 64: Recompiled*, decompilation ports like *Ship of Harkinian*, engine rewrites like *OpenGOAL*. Each lives in its own GitHub repo, with its own release page, its own idea of where your ROM goes and its own update story.

Recompendium is a home for all of them. It's a catalog of 188 projects across 21 consoles, security-reviewed before they're added, with one window to browse it, a big Install button, and a controller-friendly launcher on top. **You bring your own games**: it never ships or downloads ROMs, disc images, BIOS files or keys.

<!-- Screenshot: save one as docs/screenshot.png (the library on the Recomps page works well). -->
<p align="center"><img src="docs/screenshot.png" alt="The Recompendium library: a list of games on the left, the selected game's page on the right" width="900"></p>

## Quick start

1. **Download** the latest release: the installer `Recompendium-Setup-<version>.exe`, or the `Recompendium-<version>-win-x64.zip` (unzip anywhere, run `Recompendium.exe`).
2. **Run it.** The installer needs no admin rights and opens the app when it's done.
3. **Pick your folders** on the welcome screen: where games go, where your own game files are, and (optional) a GitHub token for faster update checks.

Then star the games you care about, press **Install** on a game's page, and **Play**.

## How it works

```
 catalog  ──▶  ☆ star  ──▶  Install  ──▶  your dump  ──▶  ▶ Play
 188 projects  what you     downloads the  found in your   hands the file
 projects      care about   official build ROM folders     over, or builds
                            + checks it    by its content  the game first
```

1. **Browse the catalog.** Every entry knows its project's GitHub repo, which release file is the Windows build, which dump it needs and how to hand it over.
2. **Star** what you care about. *My games* shows what you starred or installed; *All* is the whole catalog.
3. **Install** downloads that project's official release from its own release page, checks it, and unpacks it into the game's folder. Nothing is downloaded until you press it.
4. **Supply your dump.** Point Recompendium at the folders holding your own ROMs, disc images and decrypted game folders. It identifies each file by its contents (exact SHA-1, the game ID inside the file, or as a last resort the file name), so names don't matter, and it tells you when a dump is the wrong version or region.
5. **Play.** Recompendium gives the game its file the way that game expects: as a launch argument, copied into place (converted to the right byte order or with a copier header stripped), through an environment variable, or by running the game's own one-time importer. **Local builders build on your PC:** ports that compile the game from your copy (Ocarina of Time on Switch 2, Super Mario Sunshine, Pokémon SoulSilver, …) run that build on the first Play, and each game's Notes say how long it takes and how much space it needs.

Installed game builds stay pinned. **More → Check for game updates** and the tray's **Check for game updates** show available releases. To install a newer build, open that game's own page and choose **Update game**. Check the project's notes for any new dump or setup requirements first.

## Updating

If you use **v0.4.1 or earlier**, download and run the [first installer with in-app updates](https://github.com/goblinbutler-was-taken/recompendium/releases) by hand once. Quit Recompendium from the tray before running it.

Installer copies check for new Recompendium versions on startup and every six hours. Use **More → Check for updates** anytime or turn off automatic app checks in **Settings**. Recompendium downloads the installer in the background and shows the version and release notes when it’s ready. **Restart to install** becomes available once games, setup and sync have finished. The update keeps your settings and games.

ZIP copies and copies with `portable.txt` link to the release page for manual updates. For a portable copy, extract the new ZIP to a new folder and carry over `portable.txt`, `Data\` and `Games\`, plus `catalog.json` if you added one.

## Features

- **Two-pane library**: games grouped by console, with search, Recent / A–Z sorting, and pages for ports, PC games with mods, and emulators.
- **Controller navigation**: D-pad or stick to move, A to open, B to go back, LB/RB for consoles, LT/RT for pages. Keyboard works the same way.
- **Favorites** and **My games**, so a long catalog stays out of your way.
- **Play time** and last played, per game.
- **Per-game notes**: what dump it needs, first-run steps, known issues and the audit verdict.
- **Update checks only for what you installed**, with the release's checksums shown before you update.
- **Folder shortcuts**: open a game's saves, mods, logs or install folder in Explorer.
- **Save backups**: zip a game's saves (or all of them) in one click.
- **Config editor**: a game's JSON, TOML and INI settings as a form, with a backup before every save and one-click restore.
- **Verify a download**: drop any zip on the window to compare its SHA-256 with the official releases of your games.
- **Your own entries**: **+ Add game** adds any exe to your library.
- **A real app**: its own window and taskbar icon, a tray icon, one instance at a time. Closing the window keeps it in the tray; **Quit** in the tray menu exits.

| | Mouse / keyboard | Controller |
|---|---|---|
| Move | click / arrow keys | D-pad or left stick |
| Open | click / Enter | A |
| Back | Esc | B |
| Console filter | the console menu | LB / RB |
| Page | `[` / `]` | LT / RT |
| Add a game | **+ Add game** | Y / Start |

## Safety and trust

- **Audited entries.** Before a project goes into the catalog it gets a static security review: its source at the release tag, who built and uploaded the release, signatures, the URLs and imports inside the binaries, shipped scripts, bundled third-party tools compared against their official builds, and any self-updater. Most entries (149 of 188) are covered by a written report in [docs/audits](docs/audits/README.md), and their Notes carry the verdict ("Audited 2026-11-18: low-medium …"); the rest haven't had a written audit yet.
- **Official builds, checked.** Installs come from each project's own release page: GitHub, or the project's own host for the few that left GitHub. The download is checked against the SHA-256 that GitHub or the project publishes and thrown away if it doesn't match. When a release publishes no checksum, Recompendium says so.
- **No game files from anyone else.** Recompendium never includes or downloads ROMs, disc images, BIOS files, firmware or keys; your dumps stay where they are and are only ever read. (A few ports' own releases contain recompiled game code; their Notes flag it.)
- **Nothing sneaky on your PC.** It never adds antivirus exclusions, never changes system settings and never needs admin rights. A handful of games' own installers ask for admin; their Notes say so. Games run as their own processes and keep running if you quit Recompendium.
- **Local only.** The UI talks to a server inside the app on `127.0.0.1`, which refuses requests from other websites. Recompendium itself only contacts the projects' release hosts, GitHub's API and the box-art sources (libretro-thumbnails, Wikipedia); no telemetry.

## Your files

| What | Where |
|---|---|
| Your games | The games folder you chose, e.g. `D:\Recompendium\Games`, one folder per game |
| Dumps you drop in | `<games folder>\_roms` (plus any ROM folders you added, which are only read) |
| Save backups | `<games folder>\_backups` |
| The downloaded release of each installed game | `<games folder>\_archive` or `_downloads` (kept so a reinstall needs no download) |
| Settings, installs, play time, favorites, art, logs | `%APPDATA%\Recompendium` |

In `%APPDATA%\Recompendium`: `settings.json` (folders, auto-update), `installs.json` (what's installed and which build), `state.json` (play time and favorites), `my-games.json` (games you added), `github-token.bin` (your token, encrypted for your Windows account), plus caches, `art\` and `logs\`.

Uninstalling Recompendium leaves both your games and this data alone; delete the folders yourself if you want them gone.

### Portable copies and editions

Put an empty `portable.txt` next to `Recompendium.exe` (the unpacked app, e.g. from the zip build) and that folder holds everything: `Data\` instead of `%APPDATA%\Recompendium`, `Games\` as the games folder (fixed; first run only asks for your dump folders), and nothing written elsewhere. Add a `catalog.json` there to replace the built-in catalog, e.g. a Switch 2-only edition. Such a folder can be zipped with its games already installed (run the sync with `RECOMPENDIUM_CATALOG`, `RECOMPENDIUM_DATA_DIR` and `RECOMPENDIUM_GAMES_DIR` pointing into it; leave out `Games\_archive`, `_downloads` and `Data\` caches), moved, or copied to another PC. It never contains dumps or keys.

### Game packs

A game pack is one game, ready to play: a `.zip` holding the game's folder (named after its slug) with a `recompendium-pack.json` inside: `{ "slug", "game": <catalog entry, only needed when the catalog lacks it>, "install": { "installedVersion", ... } }`. Press **Add game pack** (or drop the zip onto the window) and Recompendium unpacks it into the games folder (keeping the saves of a game that's already there), adds the game if it's new and records its version. Packs are how a build that's no longer downloadable (a removed repository, kept in your own archive) reaches another PC, and how one game is sent without the whole app.

## Building from source

You need Windows and [Node.js 22](https://nodejs.org/) or newer.

```powershell
npm ci           # dependencies (Electron included)
npm run dev      # the app with hot reload: Vite for the UI, the server and app recompiled on change
npm test         # vitest
npm run typecheck
npm run build    # compile server + app, bundle the UI into dist/
npm run dist     # build, then package release/Recompendium-<version>-win-x64.zip and the installer
```

`npm run dev:server` runs only the server (UI on `http://127.0.0.1:5173` through `npm run dev:web`). The dev server, the CLIs and the app share `%APPDATA%\Recompendium`; set `RECOMPENDIUM_DATA_DIR` and `RECOMPENDIUM_GAMES_DIR` to use scratch folders instead. Pushing a `v*` tag builds and publishes a release with its `SHA256SUMS` ([release.yml](.github/workflows/release.yml)).

## Project structure

```
catalog/games.json   the catalog: every game, its release, its dumps, its notes (read-only at run time)
src/app/             Electron: the window, tray, single-instance lock, preload bridge, encrypted token store
src/server/          the local API (Fastify): library, installs and updates, ROM matching, launching, configs
src/shared/          the zod schema for the catalog and settings, and the API's types
src/web/             the UI (React + Vite)
tests/               vitest
tools/               dev runner, catalog upkeep (recomp-sweep), Switch / Switch 2 dump helpers
docs/audits/         the security audit reports
assets/              the app icon
.github/workflows/   CI and releases
```

## Adding a game to the catalog

Add an entry to [`catalog/games.json`](catalog/games.json). The fields are defined, with comments, by `CatalogGame` in [`src/shared/schema.ts`](src/shared/schema.ts): at least a `slug`, `title`, `console` and `exePath`; `repo` and `asset` (a regex picking the Windows build) to make it installable; `roms` for the dumps it needs and how they're handed over; `notes` for what a player should know. `npm test` validates the whole catalog. Every new entry should come with an audit in `docs/audits` and its verdict at the end of its notes.

For a port that supports multiple consoles, use a single entry with a `console` value such as `"Switch / Switch 2"`. The first console is the primary category when browsing all games.

Just want a game in your own library? **+ Add game** in the app writes it to `my-games.json` in your data folder instead.

## FAQ

**Why doesn't it include ROMs?**
Because they aren't ours to give, and the ports' authors are careful about the same thing. Recompendium works with the copies you own: you dump your cartridges and discs (or use the files you already have), and it does everything else.

**A project disappeared from GitHub. What now?**
Fan projects sometimes get taken down. Once you've installed a game it keeps working: Recompendium never deletes it, and it keeps the downloaded release file in `_archive` (or `_downloads`) inside your games folder. The catalog marks a project as discontinued when it's gone, and stops asking for updates.

**Windows SmartScreen says it "protected your PC".**
Recompendium isn't code-signed yet, so Windows doesn't know it. Click **More info**, then **Run anyway**. You can check the download first: every release lists its SHA-256 in `SHA256SUMS`, and `Get-FileHash .\Recompendium-Setup-0.1.0.exe` shows yours. Many ports are unsigned too, so antivirus sometimes flags them; Recompendium reports a blocked download and skips it rather than adding an exclusion.

**Do I need a GitHub account?**
No. Without a token GitHub allows 60 update checks an hour, plenty for a handful of installed games. If you install many, Recompendium tells you when GitHub starts rate-limiting, and a free token (no permissions needed) in Settings raises the limit to 5,000.

## Credits

Every game here exists because of the people who reverse-engineered, decompiled, recompiled and ported it. Their projects are theirs, under their own licenses; Recompendium only points at their official releases. Each game's page links its repo: go star it, read its README, and support its authors. Box art comes from [libretro-thumbnails](https://github.com/libretro-thumbnails) and Wikipedia.

The games themselves belong to their publishers. Recompendium isn't affiliated with any of them, or with any of the projects in its catalog.

---

All rights reserved.
