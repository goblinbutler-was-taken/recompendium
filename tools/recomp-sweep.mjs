// New-recomp sweep, for catalog upkeep: finds recomp / decomp / native-port repos on GitHub created in the last N days
// that publish a Windows build, minus what catalog/games.json already has and what tools/recomp-sweep-exclusions.json
// keeps out. Writes JSON (an array of candidates) to the given file. Read-only: never downloads or installs anything.
// Every candidate still needs a security audit (docs/audits) before it goes into the catalog.
//   GITHUB_TOKEN=... node tools/recomp-sweep.mjs <out.json> [days=3]
import fs from 'node:fs';

const [outFile, daysArg] = process.argv.slice(2);
if (!outFile) throw new Error('usage: node tools/recomp-sweep.mjs <out.json> [days]');
const days = Number(daysArg ?? 3);
const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
const root = new URL('../', import.meta.url);

const readJson = (p) => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8').replace(/^﻿/, ''));
const lib = readJson('catalog/games.json');
const ex = readJson('tools/recomp-sweep-exclusions.json');
const known = new Set(lib.games.filter((g) => g.repo).map((g) => g.repo.toLowerCase()));
for (const r of ex.repos) known.add(r.toLowerCase());
const skip = new RegExp(ex.keywords, 'i');

const H = { Accept: 'application/vnd.github+json', 'User-Agent': 'Recompendium' };
if (process.env.GITHUB_TOKEN) H.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const get = async (u) => {
  const r = await fetch(u, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r.json();
};

const terms = ['recomp', 'recompiled', 'recompilation', '"static recompilation"', 'decomp', 'decompilation', '"pc port"', '"native port"', 'xberecomp', 'xenonrecomp', 'ps2recomp', 'n64recomp', '"switch recomp"'];
const seen = new Map();
for (const t of terms) {
  for (let page = 1; page <= 3; page++) {
    const q = encodeURIComponent(`${t} created:>=${since} fork:false`);
    const r = await get(`https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=100&page=${page}`).catch(() => ({ items: [] }));
    for (const it of r.items ?? []) seen.set(it.full_name.toLowerCase(), it);
    if ((r.items ?? []).length < 100) break;
  }
}

const out = [];
for (const [name, it] of seen) {
  if (known.has(name) || skip.test(name) || skip.test(it.description ?? '')) continue;
  const rel = await get(`https://api.github.com/repos/${it.full_name}/releases?per_page=5`).catch(() => []);
  const win = rel
    .flatMap((r) => r.assets.map((a) => ({ tag: r.tag_name, name: a.name, size: a.size, url: a.browser_download_url, pre: r.prerelease })))
    .filter((a) => /win|x64|\.exe$|windows/i.test(a.name) && !/linux|mac|android|\.apk$/i.test(a.name));
  if (!win.length) continue;
  out.push({
    repo: it.full_name,
    url: it.html_url,
    stars: it.stargazers_count,
    created: it.created_at.slice(0, 10),
    pushed: it.pushed_at.slice(0, 10),
    owner: it.owner.login,
    license: it.license?.spdx_id ?? null,
    desc: (it.description ?? '').slice(0, 200),
    asset: { tag: win[0].tag, name: win[0].name, sizeMB: Math.round(win[0].size / 1e5) / 10, prerelease: win[0].pre },
  });
}
out.sort((a, b) => b.stars - a.stars);
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`since ${since}: ${seen.size} repos found, ${out.length} new with a Windows build`);
for (const o of out) console.log(`${String(o.stars).padStart(4)}  ${o.repo}  [${o.created}]  ${o.desc}`);
