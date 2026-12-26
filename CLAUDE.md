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
- A stack's size is its life, not its strength: only the front 4k fight at once (`RULES.front`).

## Decided earlier and dropped: do not bring back

- Gates the player opens and closes. It turned the game into a doorman simulator.
- Tribute menus and approval popups.

## Filled in by Claude, open to change

- The hall. Losing it ends the round, since there was no other way to lose.
- The sworn house never turns on you, but the story can make it collapse for a while.
- Thanks for good deeds stop at `RULES.cheerLimit`, so the news still matters.
- A war lasts 740 seconds of game time, about 17:37 at 1x. Surviving it wins.

## Names

Everything is original: Halvern, Greymarch, Thornspire, Saltreach, the Crossing. The idea was inspired by Game of Thrones, but no names, crests or characters from it may appear.

## Code map (index.html)

The file follows the omarchy-make-game template. Leave the two parts marked THE FRAME alone, apart from what the skill allows. One frame edit is deliberate: Esc first drops what you hold (`cancelMode()`), then pauses.

- `RULES`, `BUILDINGS`: all tuning numbers. `[from, more]` pairs grow over the war through `byDay()`.
- `HOUSES`, `STORY`: houses and news beats. Each beat has one or more `ways`; a round picks one. `outcome()` turns a beat into relation changes for the side the player took, and the rumour preview uses the same numbers.
- `ARMS`, `CASTLES`, `ORE`: the map. Four road arms run from the crossing (0, 0) to the castles.
- `think()`: who a soldier fights or attacks. `anger()` returns 0 to 3 for the four behaviours above. `areEnemies()` decides every fight.
- `updateHouses()`: other houses' columns. `updateStory()`: rumours and news. `simulate(dt)`: one step of the whole game.
- `packRound()`, `unpackRound()`: the saved round. Links are saved as ids. Raise `SAVE_VERSION` whenever units, buildings or shots change shape, and convert the old shape in `modernize()`. `restoreRound()` is called once at the very end of the file, a second deliberate frame edit.
- `draw()` and below: looks only, no rules. Soldiers are `InstancedMesh`es, several figures to a stack. `drawInterface()` updates the panels.

Testing: add `#seed=1` for a repeatable round, `&bloom=0` for a slow renderer, `&debug=1` for `window.CIB`, which has `simulate`, `shift`, `addBuilding` and more. Balance was checked by running simple bots through full wars: ones that build but never adapt won about two in three, one that does nothing usually lost. Repeat that after changing combat numbers.

## Playtest 1 (26 Dec 2026)

Daniel loved it and lasted 10:42 on his first try, almost certainly sworn to Greymarch, mostly at 1x. His notes:

- Far too fast, even at 1x.
- Too crowded.
- The pastel colours are hard to tell apart in the moment.
- He missed most of the news because he was busy with the fighting.
- Halvern seemed to switch sides at random, and that lost him the game.

## Playtest 2 (26 Dec 2026, after Step 1)

Daniel won, sworn to Greymarch. His notes:

- The pace is right for now, with 0.5x and 2x used at times. Revisit as features land.
- The news worked on him: he added towers by the hall when Saltreach switched, and moved barracks flags to cover the flank when Halvern was reborn.
- No flaws seen in damage or resources.
- Hostility grows too fast and nothing lowers it. Helping an ally by raiding is a one-way ticket to fighting three houses at once.

## Playtest 3 (26 Dec 2026, after Step 2)

Daniel lost at 11:05. His notes:

- Stacks seemed to take less damage. He was right: see Step 2b.
- Soldiers of different barracks should never stack together.

## Next: round 1

Do these one step at a time, in this order. Stop after each so Daniel can play it.

One commit per step, all on branch `round-1`, until Daniel says to push, switch or revert. Commit messages give the context and the reasoning, not just what changed. Keep `PLAN.md` current as work moves: Daniel keeps it open beside the game.

### Step 1: saves and pace (done, Daniel approved the pace)

- The round is saved every 3 seconds and when the page closes, and comes back paused. It is cleared when a round ends or the player gives up (N twice on the pause screen). `#seed` skips all of it.
- `RULES.pace` is 0.7 game seconds per real second at 1x. All other times are in game seconds, so a 740 second war is about 17:37 at 1x.
- Speeds are Hold, 0.5x, 1x, 2x.

### Step 1b: gentler hostility (done, not playtested yet)

- `raidAnger` went from 2.2 to 1.5 per soldier.
- Anger from raids fades: 20 game seconds after the last raider lands, the house forgives 0.2 a second (`forgetAfter`, `forget`), until all raid anger is gone. Its panel says "calming". Each house keeps its unforgiven raid anger in `grudge`; see `updateGrudges()`.
- Anger from the news never fades.
- Bots that raid in bursts won 11 of 30 wars, against 8 of 32 before. Too few wars to call the win rate settled.

### Step 2: troops merge into stacks (done, fixed in Step 2b)

Daniel's idea, instead of fewer and stronger soldiers. Two soldiers that meet become one model worth 2k.

- A unit is a stack: `troops` thousands sharing one pool of `hp`. `each` and `dmg` are per thousand. `merge()` adds two stacks up, `hurtUnit()` turns lost health into lost troops.
- `canMerge()`: they touch, same house, same destination, nobody fighting. Guards and raiders never merge. Soldiers of different barracks never merge.
- A house's column leaves the gate as one stack. New soldiers sent straight to a raid still walk as single 1k stacks.
- Food, raid gold, anger, thanks, bounty and renown count each thousand.
- `hits` in `BUILDINGS`: an arrow hits 1k, a ballista bolt 3k of each stack in line, a mangonel stone 6k of each stack it lands on. Tar hits everything.
- Models: under 5k one soldier, 5k to 10k a squad of 5, above 10k an army of 12 (`FORMATIONS`). `drawTags()` puts the number above each stack.
- Bots: with `soldierHp` growth cut from 46 to 40, they won 49 of 157 wars, against 22 of 67 before stacks. Bots that only build do worse than before (about 1 in 5, was 18 of 41), bots that also raid do better (about 2 in 5, was 4 of 26). At most about 12 stacks are on the map at once, where there were 100 soldiers.

### Step 2b: fair damage and barracks bands (done, archer part replaced by Step 2c)

- A stack walks past a tower as one point, where a line of soldiers spent much longer under fire. Archers did 24% less damage to an 8k column and 45% less to 19k, ballistas 36% less to 19k. `crowd` in `BUILDINGS` now adds to `hits` for each thousand in the stack, and archers and ballistas are back near the numbers from before stacks. Mangonels hit somewhat harder than before, tar the same.
- Guards do somewhat worse than before against an even-sized column, because a stack strikes with all its troops at once. Not changed.
- Late in the war a basic (level I) barracks' soldiers barely hurt a column. That was already so before stacks. Not changed.
- Each soldier keeps the id of the barracks that trained it (`band`), as guard and as raider, even after that barracks is gone. Bands sharing a flag stand side by side (`post()`).
- `SAVE_VERSION` is 3. `modernize()` converts older saves.
- Bots won 52 of 136 wars, against 36 of 152 just before this fix. When checking balance, measure damage directly too: win rates alone hid this.

### Step 2c: only the front ranks fight (built, waiting for Daniel to play it)

- Daniel's idea: treat stack size as life, instead of making towers stronger. `strike()` counts at most `RULES.front` (4) thousands, against soldiers and buildings alike.
- Damage from one soldier only was tried and dropped: bots won 73 of 75 wars, and four 1k stacks would hit four times harder than one 4k stack.
- Archers lost their size bonus: an arrow hits 1k. Ballistas keep `crowd`, capped at `CROWD_LIMIT` (a bolt hits at most 4.5k). Mangonels stay at 6k, tar hits everything.
- Three 4k stacks now do about as well as one 12k stack against a 12k column. Before, one big stack was far stronger.
- Bots won 92 of 200 wars (45 of 104 building only, 47 of 96 also raiding), against 44 of 117 before.

### Step 3: colours

- Strong, saturated house colours, still derived from `PALETTE`.
- A ring under each stack: orange for hostile to me, none for neutral, green for mine or friendly.

### Step 4: news you cannot miss

- Big news holds time and shows a card with what changed for the player ("Halvern: neutral to hostile") until Space or a click.
- Rumours do not stop time, but they name the house and come 30 seconds ahead.
- A small log of past news.

## Proposed: ravens (Daniel's idea, suggested for after Step 4, details not settled)

A way to repair relations, or gamble with them. The texts are examples, not final.

- The player sends a raven to any house. Time stops and three random offers appear, each with a success chance: a marriage, a gift of pigs, a threat.
- An offer can give or cost resources and move the relation either way. What a house wants keeps changing.
- Friendly houses get better offers and odds, hostile ones worse.
- Ravens are rare: a cap of 2 or 3, about 5 minutes to restock.
- This is not the dropped tribute menu as long as the player always starts it. Houses never interrupt with requests.

## Later

More settings with their own maps, cutscenes for the lore, and more bars per house (influence, control).
