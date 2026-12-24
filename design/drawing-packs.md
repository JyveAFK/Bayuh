# Drawing packs

A drawing pack is one JSON file that adds characters, things and things to carry. Add it under **Drawings** on the management screen. The new drawings appear in the menus at once, and their keywords bring them up in later stories.

A pack holds only points, colours and words. Nothing in it is run. Anything not described here is refused, with a message saying what is wrong.

[example-pack.json](packs/example-pack.json) is a working pack with a submarine, a microphone and an astronaut.

## The file

```json
{
  "format": "tapestry-pack",
  "version": 1,
  "name": "Under the sea",
  "things":  { "submarine":  { "means": "a submarine", "keywords": ["submarine", "u-boat"], "drawing": [] } },
  "carried": { "microphone": { "means": "a microphone", "keywords": ["microphone"], "drawing": [] } },
  "people":  { "astronaut":  { "means": "an astronaut", "keywords": ["astronaut"], "look": {}, "hat": [] } }
}
```

- `name` is the pack's own name. Adding a pack with the same name replaces the old one.
- Leave out any of `things`, `carried` and `people` that you do not need. A pack holds 1 to 40 drawings.
- Each drawing's short name starts with a small letter and has only letters and numbers. It must not be the name of a built-in drawing or of one in another pack. Built-in names are in [kit.js](../web/js/kit.js).
- `means` is what the menus show, starting with “a” or “an”.
- `keywords` are the words in a story that call for the drawing, up to 24. A plural ending in s or es is found too. Use the exact name shown after “I need:” as one of them, so that the notice stops.
- `"sober": true` on a thing lets it be suggested for deaths and disasters. Leave it out for anything cheerful.

## Marks

A `drawing` is a list of marks, sewn in order, so later ones lie on top. There are three kinds:

| Mark | Settings |
| --- | --- |
| `{ "shape": [[x, y], …], "fill": "grey", "angle": 90, "width": 3, "curved": false }` | A closed outline. `fill` may be `null` for bare linen. `angle` is the direction of the threads |
| `{ "line": [[x, y], …], "colour": "ink", "width": 3, "curved": false }` | A line. `width` is 1 to 14 |
| `{ "dot": [x, y], "size": 12, "fill": "gold" }` | A round dot |

Each drawing has up to 150 marks, and each mark up to 80 points. `"curved": true` runs a smooth curve through the points.

Colours: `terra`, `russet`, `teal`, `sage`, `olive`, `gold`, `buff`, `blue`, `navy`, `ink`, `linen`, `grey`, `cream`.

## Where the points go

The first number is across, the second is **up**.

| For | 0, 0 is | Room | A guide to size |
| --- | --- | --- | --- |
| `things` | the ground, in the middle of the drawing | -320 to 320 across, -20 to 620 up | a person is about 390 tall, a hall about 260 |
| `carried` | the hand | -120 to 260 across, -200 to 240 up | a candle is about 100 tall. Forwards is a larger number, and it is turned round for people who face left |
| `hat` | the middle of the head | -250 to 250 across, -300 to 300 up | the chin is near -95, the top of the hair near 115. The nose is near 85 |

Leave the space above 400 empty where you can, because the caption is stitched there. The server tries each drawing in a scene and refuses one that does not fit.

## People

A character is a set of colours on the jointed body that every character shares, so it can do everything the others can.

| Setting | Values |
| --- | --- |
| `tunic`, `trim` | colours, always needed |
| `hose`, `hose2` | colours of the front and back leg, needed unless `robe` is true |
| `robe` | `true` for a long robe instead of legs |
| `cloak`, `belt`, `hair` | colours, if wanted |
| `beard`, `tache`, `long`, `mail` | `true` for a beard, a moustache, long hair or chain mail |
| `head` | `none`, `crown`, `queen`, `helm`, `cap`, `brim`, `square`, `band`, `veil` or `hood` |
| `capcol` | colour of the headgear, needed for all but `none`, `crown` and `helm` |

`hat` is a list of marks drawn over the head, for anything the list above does not have. It follows every nod.

Characters are stock figures. Never draw a likeness of a real person.

## Making a good one

- Use flat shapes, an ink outline and three to five colours, as in the [look test](look-test/README.md).
- It should be known at a glance when it is only 60 pixels tall.
- Try it before handing it over: `node server/src/check-pack.mjs my-pack.json` says whether it will be accepted.
