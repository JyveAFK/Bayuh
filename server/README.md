# The tapestry's server

It serves the page, and a few times a day it reads the news and sews on whatever is safe. Nothing can be changed through the web: it only gives out the page and the published panels.

**Keep it private for now.** The management screen comes first, so by default only the machine it runs on can open the page.

## Run it on a Linux machine

With Docker, from the top folder of the repository:

```
docker compose up -d --build
```

Without Docker, with Node 22 or later:

```
cd server
npm ci
npm start
```

Then open `http://localhost:8080`. The first week, 17 to 23 December 2026, is already there.

## Let it write new scenes

Reading the news is free, but sorting it and writing scenes needs a [Claude API key](https://platform.claude.com/settings/keys). Without one the server only shows what it already has. With Docker, put the key in a file called `.env` beside `compose.yaml` and start it again. That file is never sent to GitHub.

```
ANTHROPIC_API_KEY=your key
TAPESTRY_CONTACT=an address or web page where Wikipedia can reach you
```

Wikipedia asks programs to say who runs them, and may turn away one that does not.

| Setting | Usual value | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | none | Lets it sort news and write scenes |
| `TAPESTRY_CONTACT` | none | Sent to Wikipedia with each request |
| `TAPESTRY_HOURS` | 6 | Hours between looks at the news. 0 never looks |
| `TAPESTRY_PER_DAY` | 5 | Most panels one day can add |
| `TAPESTRY_MODEL` | `claude-sonnet-5-6` | Which Claude model writes |
| `TAPESTRY_DATA` | `data/` | Where the stories are kept. Back this folder up |
| `HOST`, `PORT` | `127.0.0.1`, 8080 | Where the page is served |

`npm run daily` looks at the news once and stops. `npm run export -- ../site` writes the page and its panels as plain files. `npm test` runs the tests without using the internet.

## What happens to a story

1. **Read.** Wikipedia's current events pages for the last three finished days, in one request. Today's page is left until the day is over, so that others have had time to correct it.
2. **Fixed rules.** Anything filed under conflicts or disasters, or that mentions death, injury, violence, children, arrests or accusations, is held. The AI is not asked and cannot overrule this.
3. **Sorting.** Claude marks each remaining story safe, hold or drop. When unsure, it holds. Ordinary business news is dropped.
4. **Source.** At least one link must go to an outlet listed in `src/outlets.mjs`. The panel opens that link.
5. **Scene.** Claude writes the sentence and names the people, actions and things from the list in `web/js/kit.js`. The server lays the scene out and sends it back, up to twice, if it does not fit.
6. **Check.** A second request looks for reasons not to publish. Any doubt holds the story.
7. **Sewn on.** Each story is saved as it is finished. If the internet or Claude fails, the tapestry stays as it is and the next look carries on.

Held stories stay in `stories.json` with the reason, and are never sent to visitors. The management screen will show them.

| File | What it does |
| --- | --- |
| `src/main.mjs` | Starts the page and the timer |
| `src/wikipedia.mjs` | Fetches and reads the news pages |
| `src/rules.mjs`, `src/outlets.mjs` | The fixed rules and the approved outlets |
| `src/writer.mjs`, `src/claude.mjs` | What Claude is asked, and how |
| `src/scene.mjs` | Checks a scene and turns it into something the page can sew |
| `src/daily.mjs` | The steps above, in order |
| `src/store.mjs`, `src/serve.mjs` | Keeps the stories, and gives out the public part |
| `seed/stories.json` | The first week |
