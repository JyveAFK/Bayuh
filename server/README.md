# The tapestry's server

It does two jobs, each at its own address:

- **The tapestry** (port 8080) gives out the page and the published panels. Nothing can be changed through it.
- **The management screen** (port 8081) is where you pick stories, check the scenes and sew them on. It needs a password.

It reads the news from Wikipedia and suggests scenes from keywords. That needs no AI and no key, and nothing appears on the tapestry until you save it.

## Run it on a Linux machine

Put a password of at least 12 letters in a file called `.env` beside `compose.yaml`. That file is never sent to GitHub.

```
TAPESTRY_PASSWORD=a long password of your own
TAPESTRY_CONTACT=an address or web page where Wikipedia can reach you
```

Wikipedia asks programs to say who runs them, and may turn away one that does not.

With Docker, from the top folder of the repository:

```
docker compose up -d --build
```

Without Docker, with Node 22.9 or later:

```
cd server
npm ci
node --env-file=../.env src/main.mjs
```

Then open `http://localhost:8080` for the tapestry and `http://localhost:8081` for the management screen.

**Keep port 8081 off the internet.** By default only the machine it runs on can open either port. To use the screen from your phone at home, change `127.0.0.1` beside 8081 in `compose.yaml` to the machine's own network address. The password then crosses your home network unencrypted, so use it only on a network you trust.

## Use it

1. **News** lists the last three days and today so far. Grim stories are flagged. It looks every six hours, and whenever you press **Look for news now**.
2. **Make a scene** reads the article you picked, once, and suggests a caption, layout, characters and things. If the site does not let programs in, it works from Wikipedia's summary.
3. Change anything. The preview is sewn by the same code as the public page.
4. **Save to the tapestry** publishes it. You can change it, remove it or put it back at any time.

A story that you leave alone goes from the list after 14 days. One that Wikipedia takes off its page goes at the next look.

**Satire** is a tick box. It puts a “Satire” patch in the border and the word before the caption. A flagged story asks you twice.

**“I need: submarine”** means that a story mentions something the collection cannot draw. The nearest thing is offered instead. It knows about 65 such things, listed in `src/gaps.mjs`, and says nothing about others. A [drawing pack](../design/drawing-packs.md), added under **Drawings**, fills the gap.

### By hand or on a timer

`npm run read` looks at the news once and stops, and is safe while the server is running. With Docker:

```
docker compose exec tapestry node server/src/main.mjs --once
```

To use your own timer, such as cron, set `TAPESTRY_HOURS=0` and run that line from it.

## Settings

| Setting | Usual value | What it does |
| --- | --- | --- |
| `TAPESTRY_PASSWORD` | none | Opens the management screen. Without one there is no screen |
| `TAPESTRY_CONTACT` | none | Sent to Wikipedia with each request |
| `TAPESTRY_HOURS` | 6 | Hours between looks at the news. 0 never looks by itself |
| `TAPESTRY_DATA` | `data/` | Where the stories and drawing packs are kept. Back this folder up |
| `HOST`, `PORT`, `MANAGE_PORT` | `127.0.0.1`, 8080, 8081 | Where the two pages are served |
| `TAPESTRY_AUTO` | off | `on` lets Claude sew safe stories on by itself. See below |
| `ANTHROPIC_API_KEY` | none | A [Claude API key](https://platform.claude.com/settings/keys), only for `TAPESTRY_AUTO` |
| `TAPESTRY_PER_DAY`, `TAPESTRY_MODEL` | 5, `claude-sonnet-5-6` | Most panels a day, and which model, only for `TAPESTRY_AUTO` |

`npm run export -- ../site` writes the page and its panels as plain files. `npm test` runs the tests without using the internet.

## How a scene is suggested

There is no understanding here, only lists of words. `src/skim.mjs` holds about 40 kinds of story, each with the words that give it away and the scene that suits it. Wikipedia's line counts most, the headline next, and the article a little. Expect to rewrite many captions: they are Wikipedia's first sentence, cut to 100 letters.

An article's words are used for the suggestion and then forgotten when the server stops. They are never saved or published.

## If Claude is switched on

With `TAPESTRY_AUTO=on` and a key, each finished day goes to Claude first. Anything the fixed rules in `src/rules.mjs` call grim is held for you, and so is anything Claude is unsure of. It writes scenes for the rest, a second request checks them, and they are published without you. Today's news is then left until tomorrow.

## The files

| File | What it does |
| --- | --- |
| `src/main.mjs` | Starts both pages and the timer |
| `src/wikipedia.mjs`, `src/read.mjs` | Fetch the news pages, and list the stories to pick from |
| `src/article.mjs` | Reads one article. It refuses links into a private network |
| `src/skim.mjs`, `src/places.mjs`, `src/gaps.mjs` | Suggest a scene, know countries, and notice missing drawings |
| `src/manage.mjs` | Signing in, and everything the management screen can ask for |
| `src/rules.mjs`, `src/outlets.mjs` | The fixed rules and the approved outlets |
| `src/scene.mjs` | Checks a scene and turns it into something the page can sew |
| `src/store.mjs`, `src/serve.mjs` | Keep the stories, and give out the public part |
| `src/daily.mjs`, `src/writer.mjs`, `src/claude.mjs` | Only for `TAPESTRY_AUTO` |
| `seed/stories.json` | The first week |
