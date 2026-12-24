// Copies the page and its public files into a folder that any web host can serve as it is.
import { cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from './config.mjs';
import { Store, writePublic } from './store.mjs';

const out = process.argv[2];
if (!out) throw new Error('Say which folder to write to, for example: npm run export -- ../site');
const store = await new Store(config.data).open(config.seed);
await mkdir(out, { recursive: true });
for (const f of ['index.html', 'style.css', 'js']) await cp(join(config.web, f), join(out, f), { recursive: true });
console.log(`Wrote ${await writePublic(join(out, 'tapestry'), store.stories, store.packs)} panels to ${out}`);
