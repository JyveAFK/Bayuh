# Phone test page

The first code: a bare web page that shows whether the tapestry works on a phone. It has eight scenes from 17 to 23 December 2026, moving characters, and panels that open their news story. There is no server, news fetching or management screen here.

The test passes if, on a real iPhone and a real Android phone, it scrolls smoothly and every panel opens its source. The page's **Test notes** button keeps score.

## Run it

No build step and nothing to install. Any web server will do:

```
cd web
python3 -m http.server 8000
```

Then open `http://localhost:8000`. To use a phone on the same Wi-Fi, open the computer's network address with `:8000` on the end. Opening `index.html` as a file does not work, because browsers block script modules there.

`npm test` checks the scenes (Node 22 or later).

## How it works

Everything is drawn by the browser from lists of points. There are no picture files.

| File | What it does |
| --- | --- |
| `js/stitch.js` | Wool, stitches and lettering, plus a ruler that measures a drawing without drawing it |
| `js/folk.js` | The jointed characters, posed by joint angles |
| `js/motion.js` | Moves a character through a loop of poses |
| `js/props.js` | Borders, trees, furniture and things to carry |
| `js/scenes.js` | The three look-test scenes, arranged by hand |
| `js/layout.js` | Lays out a scene from a description in words |
| `js/stories.js` | The stories, their links and their scene descriptions |
| `js/main.js` | The page: sews panels as they come near, and moves only what can be seen |

## Scenes laid out by the computer

Five of the eight scenes are only described in `stories.js`: a layout, who is there, what each is doing and which props they have. No positions are given. `layout.js` measures every drawing through its whole movement, spaces them so nothing touches, and finds clear sky for the caption.

There are three layouts so far: crowd and object, ruler and visitors, and two sides. The descriptions were written by Claude ahead of time. Having the page's server write them each day is a later step.
