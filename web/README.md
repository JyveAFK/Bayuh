# The tapestry page

One endless tapestry. The newest scene is at the right, and older ones are fetched as you scroll back. The characters move, and every panel opens its news story.

The page is served by the [server](../server/README.md), which also gives it the panels. `npm test` checks the scenes (Node 22 or later).

## How it works

Everything is drawn by the browser from lists of points. There are no picture files.

| File | What it does |
| --- | --- |
| `js/stitch.js` | Wool, stitches and lettering, plus a ruler that measures a drawing without drawing it |
| `js/folk.js` | The jointed characters, posed by joint angles |
| `js/motion.js` | Moves a character through a loop of poses |
| `js/props.js` | Borders, trees, furniture and things to carry |
| `js/scenes.js` | The three look-test scenes, arranged by hand |
| `js/kit.js` | The list of every person, action, thing and layout a scene can use |
| `js/layout.js` | Lays out a scene from a description in words |
| `js/panel.js` | One panel: its layers and movement. The public page and the management preview both use it |
| `js/pack.js` | Checks [drawing packs](../design/drawing-packs.md) and adds them to the collection |
| `manage/` | The management screen. The public page's server never gives it out |
| `js/main.js` | The page: fetches panels, sews them as they come near, and moves only what can be seen |

## Scenes laid out by the computer

A scene is only a description: a layout, who is there, what each is doing and which things they have. No positions are given. `layout.js` measures every drawing through its whole movement, spaces them so nothing touches, and finds clear sky for the caption.

There are six layouts: crowd and object, ruler and visitors, two sides, handover, journey, and disaster and mourners. The last is always sober, with a bare tree and a nearly empty border. About half of the others are turned round, and the endings and skies vary, so neighbours do not look alike.

To add a drawing, draw it in `props.js` or `folk.js` and name it in `kit.js`. The tests fail if either is missing. To add one without changing any code, use a [drawing pack](../design/drawing-packs.md).
