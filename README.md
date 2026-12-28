# Dungeonbloom

A high fantasy roguelite idle RPG for phones and tablets. Plain HTML, CSS and JavaScript: no build step and no libraries.

## Play

Run a small web server in this folder and open it in a browser:

    python -m http.server 8790

Then go to http://localhost:8790. Once hosted on https (GitHub Pages works), the game can be added to the home screen and runs offline.
Progress is saved in the browser (`localStorage`, key `dungeonbloom_v1`). Menu > Copy save code moves it to another device.

## How it works

- **Adventure:** your hero fights through realms of 10 stages by itself. Lose, and you step back one stage until you are 5% stronger.
- **Dungeons:** the roguelite part. Nine rooms, pick your doors and boons, beat the boss. Three boons of one family awaken a Full Bloom. Boons end with the run; petals and gear stay.
- **Daily Bloom:** one dungeon a day with a twist and double petals.
- **Train:** seven skills. Combat skills raise stats; mining, herbalism and fishing feed the forge, potions and companions.
- **Grove:** permanent upgrades bought with petals.
- **Being active helps:** tap to strike, cast by hand for 30% more damage, parry bosses when they glow red, unleash Bloom Burst.

## Files

| File | What it holds |
| --- | --- |
| `js/data.js` | All content: heroes, monsters, realms, dungeons, boons, events, skills, goals |
| `js/engine.js` | One battle, without any screen code |
| `js/core.js` | Save data, stats, economy, training, dungeon runs, time away |
| `js/art.js` | Every character, monster and background, drawn as vectors |
| `js/arena.js`, `js/ui.js`, `js/audio.js` | Battle view, screens, sound |
| `art/concept.webp` | The concept image; `tools/make_images.py` cuts the logo, title art and icons from it |

## Tools

- `tools/sim.html`: a bot plays hours of the game in seconds. Run `sim(8)` in the console after a balance change.
- `tools/art.html`: every figure and background on one page.
- `python tools/test.py saves` (or `monkey`, `heroes`, `sim`): checks in Chrome, needs Playwright and the server above.

After changing files on a live site, raise the number in `CACHE` in `sw.js`.
