# Springback

**Boost resilience. Bounce back stronger.**

Our game for the STEM in the South Hackathon, Bounce Back challenge.

## Play it

Open the game here: https://aritrap3.github.io/hackathon_bounce_back_26/

(You can also download `index.html` and open it in any web browser.)

## How to play

1. **Prepare:** read the forecast and pick 3 boost cards that match it.
2. **Bounce:** Bo bounces by himself. Steer him onto platforms and toward the sunrise.
3. **Help others:** reach the friends on high platforms to heal and get a shield.
4. **Bounce back:** fall in a gap and you lose a heart, then pop back up.

| Key | What it does |
| --- | --- |
| Left and Right arrows, or A and D | Steer |
| Space, Up, or W | Super Bounce (tap just before you land) |
| Down or S | Slam down |
| P or Esc | Pause |
| M | Mute |

## Four chapters

- **Mia's Comeback:** a person
- **Wildflower Wetlands:** an ecosystem
- **Harbor Town:** a community
- **Harvest Valley:** a food system

## How the code works

The game is one web page written in JavaScript. A loop runs about 60 times a second:
it reads the keys, moves Bo with gravity, bounces him when he lands, checks if he touched
a spark, a helper or a storm, and then draws the screen.

- `index.html`: the whole game in one file (this is what you play)
- `src/`: the same code split into parts, so it is easier to read
- `build.py`: joins the parts in `src/` back into `index.html`

## Team

Harjot, Tenzin, Ivan and Aritra
