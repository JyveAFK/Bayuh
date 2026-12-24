// Every setting, all read from the environment. See server/README.md.
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const env = process.env;
const whole = (name, fallback) => {
  const n = Number(env[name] || fallback);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} must be a whole number`);
  return n;
};

export const config = {
  host: env.HOST || '127.0.0.1', // this computer only, until something says otherwise
  port: whole('PORT', 8080),
  data: env.TAPESTRY_DATA || here('../../data'),
  web: here('../../web'),
  seed: here('../seed/stories.json'),
  hours: whole('TAPESTRY_HOURS', 6), // time between looks at the news
  perDay: whole('TAPESTRY_PER_DAY', 5), // most panels one day can add
  model: env.TAPESTRY_MODEL || 'claude-sonnet-5-6',
  contact: env.TAPESTRY_CONTACT || '', // Wikipedia asks programs to say how to reach their owner
  hasKey: Boolean(env.ANTHROPIC_API_KEY),
};
