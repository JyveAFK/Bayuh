# News tapestry: is it worth making?

Dec 24, 2026 · Jyve

*Copied on 24 December 2026 from the [living document](https://claude.ai/artifact/UWhpx99mFv1Q32bEbhcspb), which may be newer.*

## Verdict

Yes, as a small non-commercial project, provided a look test passes first. The technology is manageable and running it is cheap. The real risk is whether the scenes are good enough, and varied enough, that people come back after the first visit. That can be tested with still pictures before any code exists.

Two things favour it:

- **I found no one doing it.** A few searches turned up do-it-yourself scene makers, such as the [Historic Tale Construction Kit](https://github.com/htck/bayeux), and one-off cartoons, but no tapestry that updates itself from the news. That is not proof that none exists.
- **The timing is good.** The real tapestry is at the [British Museum until 11 July 2027](https://www.britishmuseum.org/exhibitions/bayeux-tapestry). A launch in spring 2027 would land while people are talking about it.

## How good could it look?

The style suits automation. The [original](https://en.wikipedia.org/wiki/Bayeux_tapestry) uses a handful of wool colours, flat figures, short Latin captions, stylised trees between scenes, and decorative borders of beasts and fables. People are identified by caption more than by likeness, so a modern politician needs a name and a prop, not a portrait.

| Approach | Strength | Weakness |
| --- | --- | --- |
| **Parts kit (recommended):** figures, horses, ships, buildings and props assembled into scenes | Consistent style, can be animated, can only show what is in the kit | Gets repetitive unless the kit is large, and modern props must be drawn |
| **AI-generated picture per story** | Endless variety | Style drifts, it can invent things about real people, and it is harder to animate |

With the kit, an AI model reads a story and writes a scene description: who, doing what, with which props, under which caption. The web page then draws it. The joke comes from translation: a trade dispute becomes two lords arguing over a cart. The borders can carry minor stories or commentary.

The hard cases are abstract stories, such as interest rates or court rulings. The dry run in milestone 2 shows how many of those can be drawn at all.

**Fixed cast.** Claude draws a small set of recurring characters, such as a king, a messenger, a soldier, a merchant, a scholar and a crowd. Each is built from jointed pieces, so one drawing can be posed many ways and gently animated. Recurring faces also give visitors something to recognise from day to day.

## Technical issues

### Web page or Godot

- Godot can do this. Its [web export](https://docs.godotengine.org/en/4.4/tutorials/export/exporting_for_web.html) needs GDScript, because Godot 4 C# projects could not be exported to the web in the 4.4 documentation I read. Check this again for the version you pick.
- **iPhone is the main risk.** The same documentation warns about Safari problems, and developers have reported [random reloads on iPhones](https://forum.godotengine.org/t/web-export-to-ios-suddenly-crashing-after-working-for-ages/120627), possibly linked to memory. Loading only nearby scenes should help, but it needs testing on a real phone.
- The empty engine is roughly [6 MB](https://github.com/JohannesDeml/Godot-Web-LoadingTest) before any art, so visitors will see a loading screen.
- Text inside a Godot canvas is not normally visible to search engines. The page around it should also list the captions and source links as ordinary text.

**Plan: build it as a web page.** Godot can also open a link when a panel is clicked, so the links alone do not rule it out. A page is still the better fit: real links, readable text, faster loading and less iPhone risk. Browsers can pose and animate jointed drawings without a game engine. Godot stays an option if this later becomes more of a game.

### Where the news comes from

| Source | Fit |
| --- | --- |
| [GDELT](https://www.gdeltproject.org/about.html) | Free for any use with a credit and link. It is a huge raw feed, so picking the top stories is our job. Our test requests were refused for exceeding its rate limit, so it is still unproven. |
| Wikipedia’s current events and In the news pages | Best fit. People choose the stories, each entry links to a news article, and the pages can be read free by a program. Tested on 24 December 2026. |
| [Guardian API](https://freeapihub.com/apis/guardian-api) | A third-party guide says the free key is for non-commercial use. Check the Guardian’s own terms. |
| [NewsAPI](https://newsapi.org/pricing) | The free plan is barred from public use. Paid plans start at $449 a month. |
| BBC feeds | Poor fit. A [copy of the BBC’s terms](https://bbctodays.pages.dev/usingthebbc/terms/can-i-use-bbc-content), not the official page, forbids altering the feed. |

The recommended source is Wikipedia’s current events page, with GDELT as the fallback once it has been tested. Every caption should be written fresh and link to its source, not copy a publisher’s headline.

**Reuse terms.** [Wikipedia’s text](https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content) is free to reuse under the CC BY-SA licence, including commercially. Reuse needs a credit link and a licence notice, and adapted text must carry the same licence. The site should credit Wikipedia and treat its captions as CC BY-SA. The news articles themselves stay the publishers’ property, so we link to them and copy nothing.

**What two real days looked like.** The pages for [22](https://en.wikipedia.org/wiki/Portal:Current_events/2026_December_22) and [23 December](https://en.wikipedia.org/wiki/Portal:Current_events/2026_December_23) held 34 stories, and 20 of them were wars, attacks or disasters. By my reading, only about four on the first day and three on the second were clearly safe. Examples are a Starship landing, a new Las Vegas basketball team and Kenya being declared Ebola-free.

**Fetch once, serve everyone.** Our server collects the headlines a few times a day and stores them. Visitors only ever load our copy, and each panel links to the original article. [Wikimedia’s published limits](https://enterprise.wikimedia.com/wikimedia-api-rate-limits/) allow 200 requests a minute for a bot that identifies itself, and a [GDELT guide](https://jentic.com/apis/api.gdeltproject.org/gdelt.md) lists one request every five seconds. This design needs far less than either.

**Reddit is ruled out.** It [ended RSS feeds on 13 November 2026](https://www.techrepublic.com/article/news-reddit-rss-public-api-shutdown/), no longer takes new API requests, and closes its remaining public data API in March 2027.

### Rights to the artwork

The tapestry itself is far out of copyright, but photographs of it can carry conditions. The [Bayeux Museum](https://documentation.bayeuxmuseum.com/en/conditions-dutilisation) allows free non-commercial reuse with a credit, and asks to be contacted for anything else. The Construction Kit’s code is MIT-licensed, but its page does not say where each picture came from. Redrawing the parts in the same style avoids the question and is needed for modern props anyway.

## How much can it run by itself?

The daily loop runs by itself: fetch stories, choose three to five, write the scenes, check them, then sort them. If a day fails, yesterday’s tapestry stays up.

| Kind of story | What happens |
| --- | --- |
| Clearly safe | Published automatically, deadpan |
| Major grim events and individual tragedies | Drawn soberly, then held until you approve |
| Unclear, disputed or accusing a named person | Held until you approve |
| Routine business and market news | Dropped, unless it is on the scale of major stock exchanges collapsing |
| Satire | Only when you pick a safe story and ask for it |

Held stories never block the day’s strip. If you do nothing, they expire and the safe ones still appear, which may mean only three panels on a grim day.

**Management screen.** A private, signed-in page where you can approve or reject held stories, edit a caption, turn a safe story into satire, preview it, and remove anything already live. Satirical panels carry a visible mark, because they still link to a real news report.

It should not be ignored entirely, because it makes public statements about real people. Apple [suspended its AI news summaries](https://silicon.co.uk/cloud/ai/apple-suspends-ai-generated-news-notifications-after-errors-596038) after they produced false headlines. Sensible guards are:

- Use only stories reported by more than one source.
- Have a second AI check compare each caption with its source.
- Hold any story about deaths, abuse or children for your approval.
- Label it as AI-made, link every source, and give visitors a report button.
- Let you remove a live scene from the management screen in one tap.

**Running cost:** probably under $10 a month for the AI. This is my estimate, assuming 50,000 tokens (word fragments) read and 10,000 written per day at [Claude Sonnet 5.6 prices](https://platform.claude.com/docs/en/about-claude/pricing), which comes to about $6. Hosting and a domain are extra. Art is the real cost, paid mostly in time.

## Proposed first version

**In:** a web page with one new strip a day of three to five stories, plus any you approve, sideways scrolling, English captions in a chronicle voice, a fixed cast with light animation, every panel linking to its original news source, an archive of past days, a private management screen, desktop and phone browsers.

**Out:** Godot, app stores, visitor accounts, live updates, personalised news, other languages, routine financial news, visitor-made scenes, likenesses of real people, automatic satire.

## Milestones

Each one ends with a decision to go on, change course or stop.

1. **Look test (no app).** Two or three of the fixed cast, each in several poses, then three real stories as still scenes: one easy, one abstract, one grim. *Go on if* you like the style and people can guess the story.
2. **Paper dry run (no app).** Sort seven days of real news with the rules above and write the scene descriptions. *Go on if* at least four in five publishable stories work without forcing, and you agree with what was held or dropped.
3. **Phone test (first code).** A bare web page with a posed, moving cast and clickable panels, on a real iPhone and Android phone. *Go on if* it scrolls smoothly and every panel opens its source.
4. **First version.** Full cast and props, the daily loop, the public page and the archive.
5. **Management screen.** Approve, reject, edit, make satire, remove. It comes before any public use.
6. **Private pilot.** Two weeks running by itself. *Go on if* nothing false or tasteless was published without your approval.
7. **Public launch.** Aim for spring 2027, before the exhibition closes on 11 July.

**Later, if it grows:** editions by region or language, each with its own editor, and one overall editor above them. To leave room for this, every story should record its region and language from the first version.

## Decisions

Jyve’s answers from 24 December 2026.

| Topic | Decision |
| --- | --- |
| Tone | Deadpan chronicle. Safer is better. |
| Grim news | Major events and individual tragedies are both included. Anything of this kind waits for Jyve’s approval. |
| Financial news | None, unless major stock exchanges are collapsing. |
| Making money | None for now. Ads might be considered much later if it succeeds, so sources that allow commercial use are preferred. |
| Language | English by default. |
| Art | Drawn by Claude in the tapestry style, with a fixed cast that can be posed and animated. |
| Upkeep | Runs light and safe by itself, with a management screen for approvals and occasional satire. |
| Links | Clicking a panel opens the original news source. |
