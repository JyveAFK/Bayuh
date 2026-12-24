// Keeps every story in one file, and writes the public part of it as small files for the page.
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const CHUNK = 10; // panels in one file

async function replaceFile(path, text) { // a reader never sees half a file
  await writeFile(`${path}.new`, text); await rename(`${path}.new`, path);
}

/** What the public may see. Listed one by one, so nothing private can slip through. */
const panel = ({ id, date, region, language, says, source, url, scene, drawn }) => ({ id, date, region, language, says, source, url, ...(drawn ? { drawn } : { scene }) });

export async function writePublic(dir, stories) {
  const live = stories.map((s, i) => [s, i]).filter(([s]) => s.status === 'live')
    .sort(([a, i], [b, j]) => (a.date < b.date ? -1 : a.date > b.date ? 1 : i - j)).map(([s]) => panel(s));
  await mkdir(dir, { recursive: true });
  const files = Math.ceil(live.length / CHUNK);
  for (let i = 0; i < files; i++) await replaceFile(join(dir, `${i}.json`), JSON.stringify(live.slice(i * CHUNK, (i + 1) * CHUNK)));
  await replaceFile(join(dir, 'index.json'), JSON.stringify({ files, panels: live.length }));
  for (const f of await readdir(dir)) if (/^\d+\.json$/.test(f) && parseInt(f, 10) >= files) await rm(join(dir, f));
  return live.length;
}

export class Store {
  constructor(data) { this.file = join(data, 'stories.json'); this.publicDir = join(data, 'tapestry'); this.data = data; this.stories = []; }
  /** Opens the saved stories. Only a missing file means a new tapestry: a damaged one stops here and is left alone. */
  async open(seedFile) {
    await mkdir(this.data, { recursive: true });
    let text;
    try { text = await readFile(this.file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    this.stories = JSON.parse(text ?? await readFile(seedFile, 'utf8'));
    await this.save();
    return this;
  }
  has(id) { return this.stories.some((s) => s.id === id); }
  async add(story) { this.stories.push({ ...story, added: new Date().toISOString() }); await this.save(); }
  async save() {
    await replaceFile(this.file, `${JSON.stringify(this.stories, null, 1)}\n`);
    await writePublic(this.publicDir, this.stories);
  }
}
