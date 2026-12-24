# Look test

Still pictures that test whether real news works in the tapestry style. The stories come from Wikipedia's current events page for 22 December 2026.

| Picture | What it shows |
| --- | --- |
| [1-characters.png](1-characters.png) | King, messenger, soldier and widow, four poses each |
| [2-starship.png](2-starship.png) | Easy story: Starship is caught by its tower |
| [3-cyberattacks.png](3-cyberattacks.png) | Abstract story: cyberattacks on Australia |
| [4-landslide.png](4-landslide.png) | Grim story: the landslide in Puno, Peru |
| [5-full-strip.png](5-full-strip.png) | The three scenes side by side |

`preview.jpg` is a small copy of the full strip for the main README.

The scenes were arranged by hand. Composing them automatically is not proven yet.

## Drawing sources

- `stitch.py`: linen, wool and lettering
- `folk.py`: the jointed characters, posed by joint angles
- `cast.py`: the character sheet and hand props
- `scenes.py`: the three scenes and the full strip

To redraw everything (needs Python 3):

```
pip install pycairo numpy pillow
cd source
python3 cast.py
python3 scenes.py
```

This writes `cast.png`, `starship.png`, `cyber.png`, `puno.png` and `strip.png` into `source/`. They match the numbered pictures above, in that order.
