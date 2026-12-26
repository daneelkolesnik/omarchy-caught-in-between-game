# Caught in Between: Lords (CIB: Lords)

A tower defence + RTS hybrid for Omarchy's Game Vibes, made by Daniel. This file carries over the design talks that happened before the project moved here. Read it before changing anything, and update it when a decision changes.

## The idea

You are a minor lord, not the hero. Your land sits at a crossroads between four great houses that march through it to fight each other. Nobody targets you. You are in the way. Scripted news changes who is friendly, neutral or hostile, and you have to rethink your defence and economy each time.

Attention should go roughly 80% to building, economy and fighting, and 20% to reading the news and preparing for the next shift.

The question every change should serve: **when the news turns a house against you, does the player want to rearrange the defence, or just add more towers?** It should be the first.

## Rules Daniel has decided

- A round is one setting: its own map, houses and script. The player reads the lore, then picks a side. No side switching during a round.
- The script moves the relation bars. The bar is centred on zero: hostile to the left (orange), friendly to the right (green).
- Nobody can put a flag on the player's land.
- What a house's soldiers do on your land depends on its relation:
  - friendly or neutral: pass through
  - hostile: fight your soldiers on the road
  - more hostile: also attack towers on their way
  - most hostile: leave the road and attack anything, including farms, barracks and the hall
- Camps are castles with a gate. They have no health, no towers and cannot be captured, because that would break the story.
- Barracks train soldiers without end, up to the food limit. Food is a limit on army size, not a cost. A death frees its food.
- One flag per barracks. On your own road: soldiers gather and guard. On a neutral or hostile castle: soldiers go on a one-way raid.
- Soldiers already sent out cannot be recalled.
- Only soldiers who reach the castle earn gold, and they anger that house. Those killed on the way earn nothing.
- One soldier stands for 1,000 troops.

## Decided earlier and dropped: do not bring back

- Gates the player opens and closes. It turned the game into a doorman simulator.
- Tribute menus and approval popups.

## Filled in by Claude, open to change

- The hall. Losing it ends the round, since there was no other way to lose.
- The sworn house never turns on you, but the story can make it collapse for a while.
- Thanks for good deeds stop at `RULES.cheerLimit`, so the news still matters.
- A war lasts 740 seconds of game time. Surviving it wins.

## Names

Everything is original: Halvern, Greymarch, Thornspire, Saltreach, the Crossing. The idea was inspired by Game of Thrones, but no names, crests or characters from it may appear.

## Code map (index.html)

The file follows the omarchy-make-game template. Leave the two parts marked THE FRAME alone, apart from what the skill allows. One frame edit is deliberate: Esc first drops what you hold (`cancelMode()`), then pauses.

- `RULES`, `BUILDINGS`: all tuning numbers. `[from, more]` pairs grow over the war through `byDay()`.
- `HOUSES`, `STORY`: houses and news beats. Each beat has one or more `ways`; a round picks one. `outcome()` turns a beat into relation changes for the side the player took, and the rumour preview uses the same numbers.
- `ARMS`, `CASTLES`, `ORE`: the map. Four road arms run from the crossing (0, 0) to the castles.
- `think()`: who a soldier fights or attacks. `anger()` returns 0 to 3 for the four behaviours above. `areEnemies()` decides every fight.
- `updateHouses()`: other houses' columns. `updateStory()`: rumours and news. `simulate(dt)`: one step of the whole game.
- `draw()` and below: looks only, no rules. Soldiers are `InstancedMesh`es. `drawInterface()` updates the panels.

Testing: add `#seed=1` for a repeatable round, `&bloom=0` for a slow renderer, `&debug=1` for `window.CIB`, which has `simulate`, `shift`, `addBuilding` and more. Balance was checked by running simple bots through full wars: ones that build but never adapt won about two in three, one that does nothing usually lost. Repeat that after changing combat numbers.

## Playtest 1 (26 Dec 2026)

Daniel loved it and lasted 10:42 on his first try, almost certainly sworn to Greymarch, mostly at 1x. His notes:

- Far too fast, even at 1x.
- Too crowded.
- The pastel colours are hard to tell apart in the moment.
- He missed most of the news because he was busy with the fighting.
- Halvern seemed to switch sides at random, and that lost him the game.

## Next: round 1

Do these one step at a time, in this order. Stop after each so Daniel can play it.

### Step 1: saves and pace

- Save the round with `saved.set('state', ...)` every few seconds and restore it on load, because each live reload restarts the war. Clear it when a round ends. Skip all of it when `FIXED_SEED` is true. Units point at each other and at their barracks, so save those links as ids.
- Make 1x about 30% slower than now.
- Speeds become Hold, 0.5x, 1x, 2x. Remove 3x. `update()` runs `simulate(dt)` a whole number of times, so 0.5x has to pass half the `dt`. Update the F key and its tooltips.

### Step 2: troops merge into stacks

Daniel's idea, instead of fewer and stronger soldiers. Two soldiers that meet become one model worth 2k.

- A unit gets `troops`, in thousands. Units merge when they touch, belong to the same house, share a destination and are not fighting. Guards and raiders never merge with each other.
- Health and damage add up. As a stack loses health it loses troops, and its model shrinks with it.
- Models: under 5k one soldier, 5k to 10k a small squad, above 10k an army.
- Every stack shows its number above it, such as "7k", readable at normal zoom on any theme.
- A house's column leaves the gate as one stack.

Proposed by Claude so the balance survives, not yet confirmed by Daniel:

- Everything that counted one soldier now counts each thousand: food, raid gold, anger, bounty, renown.
- Splash must still reward grouping: a mangonel stone hits up to 6k in a stack, a ballista bolt up to 3k, tar hits all of it. Arrows hit 1k at a time.
- Run the bots again afterwards.

### Step 3: colours

- Strong, saturated house colours, still derived from `PALETTE`.
- A ring under each stack: orange for hostile to me, none for neutral, green for mine or friendly.

### Step 4: news you cannot miss

- Big news holds time and shows a card with what changed for the player ("Halvern: neutral to hostile") until Space or a click.
- Rumours do not stop time, but they name the house and come 30 seconds ahead.
- A small log of past news.

## Later

More settings with their own maps, cutscenes for the lore, and more bars per house (influence, control).
