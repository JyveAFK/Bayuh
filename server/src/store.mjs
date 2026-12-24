// Keeps every story in one file, and writes the public part of it as small files for the page.
import { mkdir, open, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readPack, usePacks } from '../../web/js/pack.js';

export const CHUNK = 10; // panels in one file

async function replaceFile(path, text) { // a reader never sees half a file
  await writeFile(`${path}.new`, text); await rename(`${path}.new`, path);
}

/** What the public may see. Listed one by one, so nothing private can slip through. */
const panel = ({ id, date, region, language, says, source, url, scene, drawn, satire }) => ({ id, date, region, language, says, source, url, ...(satire ? { satire: true } : {}), ...(drawn ? { drawn } : { scene }) });

export async function writePublic(dir, stories, packs = []) {
  const live = stories.map((s, i) => [s, i]).filter(([s]) => s.status === 'live')
    .sort(([a, i], [b, j]) => (a.date < b.date ? -1 : a.date > b.date ? 1 : i - j)).map(([s]) => panel(s));
  await mkdir(dir, { recursive: true });
  await replaceFile(join(dir, 'packs.json'), JSON.stringify(packs)); // before the panels that need them
  const files = Math.ceil(live.length / CHUNK);
  for (let i = 0; i < files; i++) await replaceFile(join(dir, `${i}.json`), JSON.stringify(live.slice(i * CHUNK, (i + 1) * CHUNK)));
  await replaceFile(join(dir, 'index.json'), JSON.stringify({ files, panels: live.length }));
  for (const f of await readdir(dir)) if (/^\d+\.json$/.test(f) && parseInt(f, 10) >= files) await rm(join(dir, f));
  return live.length;
}

/** Lets one program at a time change the stories, so that a look run by hand never undoes a save made on the screen. */
async function locked(path, work) {
  for (let tries = 0; ; tries++) {
    try { await (await open(path, 'wx')).close(); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const age = Date.now() - (await stat(path).catch(() => null))?.mtimeMs;
      if (age > 30_000) await rm(path, { force: true }); // left behind by a program that was stopped
      else if (tries > 200) throw new Error('The stories are being changed by another program. Try again.');
      else await new Promise((done) => { setTimeout(done, 50); });
    }
  }
  try { return await work(); } finally { await rm(path, { force: true }); }
}

export class Store {
  constructor(data) { this.file = join(data, 'stories.json'); this.publicDir = join(data, 'tapestry'); this.data = data; this.stories = []; this.packFile = join(data, 'packs.json'); this.packs = []; this.last = Promise.resolve(); }
  /** Opens the saved stories. Only a missing file means a new tapestry: a damaged one stops here and is left alone. */
  async open(seedFile) {
    await mkdir(this.data, { recursive: true });
    await this.change(() => {}, seedFile);
    return this;
  }
  has(id) { return this.stories.some((s) => s.id === id); }
  find(id) { return this.stories.find((s) => s.id === id); }
  /** Reads the newest stories, lets `work` change them, and saves. If `work` throws, nothing is saved. */
  change(work, seedFile) {
    const next = this.last.then(() => locked(`${this.file}.lock`, async () => {
      await this.read(seedFile);
      let answer;
      try { answer = await work(this.stories); } catch (e) { await this.read(seedFile); throw e; }
      await replaceFile(this.packFile, `${JSON.stringify(this.packs)}\n`);
      await replaceFile(this.file, `${JSON.stringify(this.stories, null, 1)}\n`);
      await writePublic(this.publicDir, this.stories, this.packs);
      return answer;
    }));
    this.last = next.catch(() => {});
    return next;
  }
  async read(seedFile) {
    const text = async (path) => { try { return await readFile(path, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; return null; } };
    const [stories, packs] = [await text(this.file), await text(this.packFile)];
    if (stories === null && !seedFile) throw new Error('The stories are missing.');
    this.stories = JSON.parse(stories ?? await readFile(seedFile, 'utf8'));
    this.setPacks(JSON.parse(packs ?? '[]').map(readPack));
  }
  setPacks(packs) { this.packs = packs; usePacks(packs); }
  /** The stories as they are on disk now, in case another program has changed them. */
  async refresh() { await this.last; await this.read(); return this.stories; }
  add(story) { return this.change(() => { if (!this.has(story.id)) this.stories.push({ ...story, added: new Date().toISOString() }); }); }
}
