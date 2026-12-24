// Says whether a drawing pack would be accepted: node server/src/check-pack.mjs my-pack.json
import { readFile } from 'node:fs/promises';
import { piecesOf, readPack, usePacks } from '../../web/js/pack.js';
import { checkFit } from './manage.mjs';

try {
  const pack = readPack(JSON.parse(await readFile(process.argv[2], 'utf8')));
  usePacks([pack]); checkFit(pack, []);
  console.log(`“${pack.name}” is a good pack: ${piecesOf(pack).map(([, name]) => name).join(', ')}.`);
} catch (e) { console.error(`This pack would be refused. ${e.message}`); process.exitCode = 1; }
