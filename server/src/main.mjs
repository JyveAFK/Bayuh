// Starts everything: the page, and a look at the news every few hours. `--once` looks once and stops.
import { join } from 'node:path';
import { config } from './config.mjs';
import { runDaily } from './daily.mjs';
import { makeServer } from './serve.mjs';
import { Store } from './store.mjs';
import { fetchDays } from './wikipedia.mjs';

const once = process.argv.includes('--once');
const log = (text) => console.log(`${new Date().toISOString()} ${text}`);
const store = await new Store(config.data).open(config.seed);

let look;
if (config.hasKey) {
  const { makeAsk } = await import('./claude.mjs');
  const { makeWriter } = await import('./writer.mjs');
  const writer = makeWriter(makeAsk({ model: config.model, log }));
  look = () => runDaily({ store, writer, perDay: config.perDay, log, getDays: (days) => fetchDays(days, { contact: config.contact }) });
}

if (once) {
  if (!look) throw new Error('Set ANTHROPIC_API_KEY first: without it no new scenes can be written.');
  await look();
} else {
  makeServer({ web: config.web, tapestry: join(config.data, 'tapestry') })
    .listen(config.port, config.host, () => log(`The tapestry is at http://${config.host}:${config.port}`));
  if (look && config.hours) {
    // One look finishes before the next is planned, so two never run at once.
    const again = async () => {
      try { await look(); } catch (e) { log(`This look at the news failed, and the tapestry stays as it is: ${e.message}`); }
      setTimeout(again, config.hours * 3_600_000);
    };
    again();
  } else log('Not looking for news: ANTHROPIC_API_KEY is not set, or TAPESTRY_HOURS is 0.');
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));
