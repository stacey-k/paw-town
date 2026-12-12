# Paw Town art guide

All final art is generated with free AI image tools on Hugging Face, cleaned up, and approved by S at an audition gate before it goes in the game. Nothing is hand-drawn in code except buttons, icons and effects.

## Style

Upright cartoon animals in the spirit of 2000s web pet games: oversized heads, big glossy eyes, clean bold outlines in a darker shade of the body colour, soft cel shading, bright saturated colours, plain white background for every character and item. One locked style prompt (in `art/prompts/style.txt`, added at gate A) and an approved reference image are reused for everything, so pictures match.

Species have no names of their own. They are plain animals (cat, dog, bunny, fox and bear for Christmas); each child adopts a pet and names it.

## How pets are made

1. Concepts: four options per species from the style prompt; S picks one (gate A).
2. Base: the chosen design regenerated front-on in a pale neutral colour, background removed. Saved as `public/art/pets/<species>/base.png`.
3. Moods: happy, hungry and excited versions made with the AI image editor from the base, so the pet stays identical.
4. Mask: `mask.png`, white where paint applies. The game recolours the base through the mask for every paint brush, keeping shading and outline.
5. Outfits: hats, glasses and extras generated as separate cut-outs, placed with the anchor points in `content/species.json`.

## Gates

| Gate | S approves | Target |
| --- | --- | --- |
| A | One design for each of the 5 species | 13 Dec |
| B | Base pets, moods and 10 paint colours | 16 Dec |
| C | 3 shopkeepers and the quest giver | 18 Dec |
| D | Christmas map, buildings, items and outfits | 19 Dec |

## Files

Every picture lives under `public/art/`, at the path its content file names (`content/species.json`, `content/items.json`, `content/npcs.json`, `content/events/*.json`). Characters and items are transparent PNG or WebP. `npm run art` shows what exists.
