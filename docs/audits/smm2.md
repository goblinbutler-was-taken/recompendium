# Super Mario Maker 2 (smm2recomp): security audit of `prod.keys` handling

Audited 2026-10-23 at tag **v0.4.8** (commit `5015a1eb`; HEAD differs only in `PROGRESS.md`). The source was read; no binaries were run.

**Verdict: low risk.** Nothing in the source copies, logs, caches or uploads `prod.keys`, and no network path carries key material, console identifiers or your files. It isn't "safe" outright for three reasons:
- a binary can't be proven to match its source (builds aren't reproducible, and there are no attestations);
- GitHub releases are mutable;
- the publisher is an anonymous account created 2026-10-19.

## What the code does with your keys
- **The file:**
  - It suggests a `prod.keys` path from Ryujinx/yuzu/suyu/eden/citron folders and saves only the *path* in `launcher.ini` (`recomp/runtime/ui/launcher.mm`).
  - It validates the file by checking line prefixes, keeping nothing and zeroing its buffer (`check_keys`).
- **During setup:**
  - Setup passes the path to the bundled **hactool**, run locally with `-k <path>`.
  - hactool's output is masked before logging: lines containing "key" and long hex runs are dropped (`recomp/games/smm2/setup.py`, `sysdata.py`).
- **title.keys:** never read. The title key comes from the NSP's ticket and goes on hactool's command line only.
- **No other copies:** no second copy of the keys, and no minidumps. Release packages are checked for key files (`scripts/check_package.py`).

## Network
- **Update check:** only reads `tag_name` from `api.github.com/.../releases/latest`, through `curl.exe`. Turn it off with `update_check=0` or `RECOMP_NO_UPDATE_CHECK=1`.
- **TGRCode** (on by default): course browsing, GET-only to `tgrcode.com/mm2` through a 127.0.0.1-only local server. It reveals your IP and the courses you browse.
- **Nextendo** (opt-in): OAuth sign-in. The game token uses a **fake** serial and a random device id; nothing comes from PRODINFO or a device certificate.
- **Nothing else:** game sockets are deny-by-default, and there's no telemetry, crash upload or Discord RPC.

## Supply chain
- **hactool:** built in CI from SciresM/hactool 1.4.0, with the tarball's SHA-256 pinned and its networking code excluded.
- **Other downloads** (zig, Python, wheels) are hash-pinned. No executables are committed to the repo.
- **This build:** the v0.4.8 Windows zip was uploaded by `github-actions[bot]`. Its SHA-256 `d24d5648…4d66` matches the CI log and **the copy this launcher installed**.
- **Weaker spots:** an unpinned `rustup` install in CI, actions pinned by tag, and unsigned commits.

## Mitigations if you use it
1. **Block the network during setup:** disconnect, use Windows Sandbox, or firewall `smm2recomp.exe`, `python\python.exe` and `hactool\hactool.exe`. Also set `update_check=0`, since the update check uses the system `curl.exe`.
2. **Use a separate copy of `prod.keys`:** put it in its own folder and pick that one. After setup, move it away and clear `keys=` in `launcher.ini`; the keys are only needed again for a fresh NSP/XCI setup.
3. **Check the shipped Python:** `tools/games/smm2/setup.py` and `sysdata.py` in the install folder are shipped as source and hold all the key-handling code. You can diff them against the v0.4.8 tag.
