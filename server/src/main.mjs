// Starts everything: the public page, the management screen, and a look at the news every few hours.
// `--once` looks once and stops, so it can be run by hand or by a timer such as cron.
import { join } from 'node:path';
import { config } from './config.mjs';
import { runDaily } from './daily.mjs';
import { makeDesk, makeManager } from './manage.mjs';
import { runReader } from './read.mjs';
import { makeServer } from './serve.mjs';
import { Store } from './store.mjs';
import { fetchDays } from './wikipedia.mjs';

const once = process.argv.includes('--once');
const log = (text) => console.log(`${new Date().toISOString()} ${text}`);
const store = await new Store(config.data).open(config.seed);
const getDays = (days) => fetchDays(days, { contact: config.contact });

if (config.auto && !config.hasKey) throw new Error('TAPESTRY_AUTO needs ANTHROPIC_API_KEY as well.');
let sew = async () => {};
if (config.auto) {
  const { makeAsk } = await import('./claude.mjs');
  const { makeWriter } = await import('./writer.mjs');
  const writer = makeWriter(makeAsk({ model: config.model, log }));
  sew = () => runDaily({ store, writer, perDay: config.perDay, log, getDays });
}

// One look at a time. Claude, if switched on, goes first and takes the finished days, so today is left for it to do tomorrow.
const last = { at: null, error: null, auto: config.auto, hours: config.hours };
let looking = null;
const look = () => looking ??= (async () => {
  try { await sew(); await runReader({ store, getDays, log, today: !config.auto }); last.error = null; } catch (e) { last.error = e.message; throw e; } finally { last.at = new Date().toISOString(); looking = null; }
})();

if (once) await look();
else {
  makeServer({ web: config.web, tapestry: join(config.data, 'tapestry') })
    .listen(config.port, config.host, () => log(`The tapestry is at http://${config.host}:${config.port}`));
  if (config.password) {
    const desk = makeDesk({ store, last, look: () => look().catch((e) => log(`This look at the news failed: ${e.message}`)) });
    makeManager({ web: config.web, password: config.password, desk, log })
      .listen(config.managePort, config.host, () => log(`The management screen is at http://${config.host}:${config.managePort}`));
  } else log('There is no management screen: set TAPESTRY_PASSWORD to have one.');
  if (config.hours) {
    const again = async () => {
      await look().catch((e) => log(`This look at the news failed, and the tapestry stays as it is: ${e.message}`));
      setTimeout(again, config.hours * 3_600_000);
    };
    again();
  } else log('Not looking for news by itself: TAPESTRY_HOURS is 0.');
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));
