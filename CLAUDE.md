# Caught in Between 2: Lords (CIB 2)

A fork of `../caught-in-between`, started 27 Dec 2026 to rethink the game as a small country. The fork has its own `NAME`, so saves and scores are separate. Read "The country" first: where it differs from older notes below, it wins.

A tower defence + RTS hybrid for Omarchy's Game Vibes, made by Daniel. This file carries over the design talks that happened before the project moved here. Read it before changing anything, and update it when a decision changes.

**Branch `alpha01`** (28 Dec 2026) holds everything so far and is the one on GitHub: `ukrainian`, `graphics`, `bandits`, `clips`, then the Esc fix, the debug panel and History in both languages. The older branches are all part of it.

## The idea

You are a minor lord, not the hero. Your land sits at a crossroads between four great houses that march through it to fight each other. Nobody targets you. You are in the way. Scripted news changes who is friendly, neutral or hostile, and you have to rethink your defence and economy each time.

Attention should go roughly 80% to building, economy and fighting, and 20% to reading the news and preparing for the next shift.

The question every change should serve: **when the news turns a house against you, does the player want to rearrange the defence, or just add more towers?** It should be the first.

## Ukrainian, settings and the standalone archive (28 Dec 2026, branch `ukrainian`, not played yet)

Asked for by Daniel, for himself and his brother, who gets the game as an archive.

- `js/data/words.js`: `T(english, ukrainian)` stands wherever a sentence is built, since Ukrainian bends names and changes the word order. **Every new text needs both.** `nm(h, case)` and `nms(some, case)` give the houses in all six cases, `goodsWord()` the goods, `bend()` picks the word for a man or a woman ("{звелів|звеліла}", `isWoman(h)`). `PAGE` and `CONTROLS` hold what stands in `index.html`.
- The player is "ти", and no sentence gives the player a gender. Names follow the trailer: Галверн, Ґреймарч, Торнспайр, Солтріч, Перехрестя, title "Між двох вогнів: Лорди" without the 2.
- `name` of houses and buildings stays English, `shown` is for the screen. The war report is always English: `note()` takes a function. `titled()` remembers the English of headlines for it.
- Moods are compared as numbers (`moodRank()`), not by their words.
- Changing the language saves the war and loads the page again. **Cards, rumours and History follow it**: they are written with `both(() => T(...))`, which keeps `{ en, uk }`, and drawn with `said()`. Anything new given to `record()` needs `both()`, and so does a list of words made once at the start (`MOODS`, `DEEDS`). What `both()` runs is run twice, so no dice and no changes in it. Entries of wars saved before this stay in their old language.
- Headlines use Ruslan Display (`:root:lang(uk)` in the style sheet), small ones the serif, since Ruslan is hard to read below about 18px.
- `js/looks/settings.js`: `SETTINGS` is one list, shown wherever an element has the class `settings`: on the start screen and in the pause menu.
- Keys work on a keyboard without Latin letters: `keyBinding()` falls back to the place of the key. A deliberate frame edit, like `canLeave()`, which hides the way back to Game Vibes when `<html data-standalone>` is set.
- `tools/package.py` makes the archive: three.js inside, Ukrainian first, no Game Vibes. It opens from `file://` in Chrome.
- Checked: four seeded wars end exactly as before, seven bot wars in Ukrainian showed no English and no errors.

## Graphics, weather and the pause menu (28 Dec 2026, branch `graphics`, not played yet)

Asked for by Daniel: more polygons and life on the map, every piece of it switchable, nothing that burns an old laptop. All of it is looks: seeded wars end exactly as before.

- `js/looks/quality.js`: low, medium (the default) and high. Low is the plain look from before, medium has rounder shapes (`finer()`), grass and moving water, high more of each and 4x smoothing. It is also a preset: low turns the `EXTRAS` off, the others turn them on, and each can then be switched alone. A new quality saves the war and loads the page again, extras change at once.
- `js/looks/nature.js`: river mist, snow fog, meadow wind, sandstorms and weather. Two kinds of things do nearly all of it, `puffs()` (soft flat clouds) and `flecks()` (rain, sand, snow, petals), each one draw call moved by its shader. `SKIES` and `TURNS` say what the weather can be and what follows it. Snow falls in the north east while it rains elsewhere, and no rain falls in the desert.
- `js/looks/animals.js`: `KINDS` (rabbits, hares, deer, sheep, goats, lizards, rats in the town) and `FLOCKS` of birds. They run from soldiers and keep off roads, water and the player's plots.
- Nothing here may use `random()`, only `Math.random()`, or a seeded war would depend on the weather.
- **It was slow before**: 84 ms a frame at 1920x1080 on Daniel's Intel UHD 630, which his browser uses. Now 43 on low, 48 on medium with everything on, about 85 on high. What helped: `matte()` instead of MeshStandardMaterial (use it for everything but water), a lighter picture buffer, `smoothEdges()` instead of 4x smoothing below high, a smaller glow, shadows every other frame, the ground drawn last, and a sixth of the frames in a pause. Measure like this: `frame()`, then `gl.readPixels()`, and take the middle of 24.
- The pause menu has buttons in three groups: this war, settings, leave. All keys work as before. `giveUp()` in `save.js`.
- `antialias` in `core.js` is off when bloom is on, a deliberate frame edit.
- **Which graphics chip** is up to the browser, once for all its windows, when it starts. Chrome on Daniel's laptop takes the Intel one. A page can only ask with `powerPreference: 'high-performance'`; tried in a headless Chromium on 28 Dec, it changed nothing, so it is not in the code. Daniel put the fix off: see the backlog in PLAN.md, and do not build it before he says so.
- **Esc closed all of Game Vibes** (28 Dec): it does that when its own bar has the keyboard, not the game. Game buttons did not take the keyboard back when clicked, now every click does (`pointerdown` in `input.js`). Right after a click on the bar itself, Esc still goes to Game Vibes; that part is Omarchy's.

## Moving pictures (28 Dec 2026, branch `clips`, not played yet)

Asked for by Daniel after his trailer: the pictures on news and rumour cards move, without sound, and the timeline shows them beside the text of the chosen event.

- Nothing is recorded. A clip is the card's 3D scene, drawn live, so it follows the theme and the houses, needs no files and never shows a seam.
- `js/looks/pictures.js` builds the scenes (`PICTURES`), `js/looks/clips.js` moves them. People, fires, candles, flags, water, ships, horses and trees move by themselves. `ACTS` holds what is special about a scene, and finds people and things in `cast`, in the order the scene builds them. Anything else is handed over with `prop()`.
- **Every movement is a function of `t`**, the seconds since the clip opened. Never add up steps, or the still picture (`STILL`) and tests break.
- `swarm()` draws many small things (sparks, petals, rain) in one draw call. `ground()` lets stones and trees pass by, for people who walk on the spot.
- A second small renderer (`stage`) draws into `#cardart` or `#eventart`. While a card or the timeline is open the map stands still and is drawn every sixth frame (`atPictures()`), which leaves the chip free: 60 frames a second at 1920x1080 on Daniel's laptop, where the map alone gets about 20.
- `warmUp()` prepares its shaders on the title screen. Without it the first card came 1.2 s late. A scene with a new kind of material needs to be covered there: `_keepers`.
- An event of the timeline keeps its `picture`. Wars show `battle` with the first house of each side. New scenes: `king` (the first event), `battle`, `razed` (a burnt camp). Older saves open, their events just have no picture.
- The extra "Moving pictures" turns it off, and low quality does so too. Then a scene is drawn once.
- Checked: wars play out exactly as before (4 seeds), nothing piles up in memory after opening every scene three times.

## Bandits (28 Dec 2026, branch `bandits`, not played yet)

Daniel gave the go-ahead ("your own spin, how you see it fit"), so every rule and number here is Claude's and open to change. From his ideas: clear the woods now and then, robbed traders blame you, gold can pay bandits off.

- `js/game/bandits.js` holds the rules, `RULES.bandits` the numbers, `js/looks/bandits.js` the looks. Camps settle in fixed places in the no man's land (`GLADES`, two per zone), at most one per zone: one at first, two from 260 game seconds, three from 500. They start with 3k to 7k and grow by 1k every 17 game seconds, up to 5k early and 15k late.
- They are a house of their own, `BANDITS` (4). `houses`, `relation` and `HOUSES` have no entry for it, so guard any code that looks a unit's house up (`colorOf()`, `anger()`, `foes()` do). Bandits and houses ignore each other.
- They rob carts on the road of their zone, and plunder farms and works outside the wall there: 6 goods per 1k, and the place stands still for 24 game seconds. They destroy nothing and never enter the town. What they carry comes back when they fall, what lies in the camp when it burns, plus a hoard.
- **Burn a camp**: a barracks flag on it, or click it and press R, which sends the biggest free barracks. Afterwards the flag goes back where it stood (`b.camp`, `b.before`). Burning brings 70 game seconds of peace.
- **Pay them** (G): they leave with the loot. The price grows with their number and by a fifth each time.
- **Robbed traders** (`blameYou()`): a house at peace with you loses goods to a camp and waits 120 game seconds. Burn the camp in time and it gets them back, for +20. Otherwise it turns hostile, and only a raven calms it. Paying does not help, since the goods leave with them.
- When the last war starts the camps are gone.
- Bots, 24 wars each on the same seeds: 20 won without bandits, 22 when they attack a camp after a minute, 14 when they always pay, 10 when they ignore camps. So paying is for emergencies.
- One level I barracks burns the first camp. From all 8 glades, early, mid war and late, two barracks won and came home (24 of 24). In all bot wars no bandit was in the town, in another zone or stuck.
- Not built: hungry houses that attack farmers, and wild animals to hunt.
- `SAVE_VERSION` is 24. Saves of version 23 still load.

## The country (Daniel's redesign, 27 Dec 2026, branch `territories`)

Decided by Daniel:

- Every faction has a territory, the player included, marked on the map with dashed lines in its colour. The player's reaches well beyond the wall. His sketch: `~/Pictures/example_sketch.jpg`.
- A strip of no man's land parts all territories, just wide enough that towers cannot shoot into the next one. Round the player's land it is wider, to make room for bandits.
- The wall is part of the level, with four open passages. The player builds gates in those he wants to block (since playtest 12, before that all four stood from the start). Gates let friends and neutrals through by themselves and hold enemies. They have health, regenerate, and must be broken to get in. A broken one is gone: a new one starts at level I. (The dropped idea was gates the player works by hand. These work alone.)
- All houses have towers along the roads of their territory.
- Armies march between territories only in a war.
- Wood and stone besides gold. Each building and each level has its own mix: first timber and hardly any gold, later stone and gold.
- The walled town is small, so the player chooses what is safe. All wood, stone and gold lie outside the wall, on his land.
- Next on top of this (bandits and robbed traders are built since 28 Dec): bandits in the woods, and news that acts on the land outside the wall. His examples: a castle with bad yields attacks your farmers; traders are robbed in your forest and their house declares war unless the goods come back, so you have to clear the woods now and then.

How it is built:

- `js/data/map.js` holds it all: `GAP` (9.2, the longest tower reaches 8.8), `WILDS` (15, round the player's land), `YOUR_BORDER`, `BORDERS`, `depthIn()`, `NODES` (plots for gathering), `WALL`, `GATES`, `WATCHTOWERS`. Borders are worked out from the castles and the player's oval, so moving those keeps the gap.
- `wallBetween()`, `wayAround()`: nobody walks through the wall. `shutOut(u)`: hostile and outside, with the gate of its zone standing. Anyone may leave through a gate.
- A gate is not in `buildings` but in `gates`, with the type `GATE_TYPE`. `broken` means nothing stands in the passage, see "The market square".
- `targetOf(h)`: whom a house marches on, or null for peace. A house that is attacked marches back. `rival` in `HOUSES` is whom it hates at the start, war or not. Only Halvern and Greymarch start at war.
- The King's Burial (`truce` in a beat): every army goes home for 34 game seconds.
- Prices are bundles like `{ wood: 40, gold: 5 }`: `canPay()`, `pay()`, `gain()`, `priceTag()`.
- Z switches between your land and the whole country, since 0 now builds a quarry. (Build keys changed later, see below.)

Filled in by Claude, open to change:

- Raiding a house whose war runs over the same road fails nearly always (0 of 144k in tests), since its army fills the road. Raids are for peace, a truce, or a road an ally has cleared. Watch this in playtests.
- Columns are bigger and rarer than in the first game (`column` 12 to 36, `every` 44 to 38), since the roads are twice as long.
- Every hostile house attacks gates, even at -30. Towers and other buildings follow the old three steps.

Measured with simple bots, 5 wars for each sworn house: building only won 14 of 20, with upgrades 15, also raiding 14. Doing nothing won 3 of 20. Halvern is the hardest side, Saltreach the easiest.

### A wider no man's land and longer house lands (groundwork for the bandits, played in playtest 16)

Asked for by Daniel before starting on the bandits. The numbers are Claude's.

- `WILDS` (15) is the strip round the player's land, `GAP` (9.2) stays the strip between two houses. Along the roads the wild part is now about 17 long, was 11. The green forest reaches through it, so the bandits will have woods to live in.
- Castles stand about 11.5 further out. Towers of a house are 7 to 7.6 apart (was 5.4 to 6), and the last one is 5.6 to 5.9 from the gate (was 3.2 to 3.4).
- The player's land, its plots and the home view did not change. `HOME_ZOOM` and `MAX_ZOOM` went up because zoom counts from the whole country, which is bigger now.
- A road takes a quarter longer: about 12 s more at 1x from the town to a castle. `cartSpeed` went up, so a cart still needs about 35 s.
- Bots, 24 wars: 17 won, the same as before. One march fells about as many towers as before. No army stuck, in the water, outside its zone or inside a castle, and 60 of 60 flag orders were obeyed.
- `SAVE_VERSION` is 23, older saves are dropped.

### Once the story ends, only the player repairs (played in playtest 16)

- Decided by Daniel: from the end of the lore, houses no longer repair or rebuild towers and castles. The player keeps every mechanic of the war: repairs, building, upgrades, gates, trade, ravens.
- Mending and rebuilding were already off in the last war. One gap was left: a tower or castle that had not yet grown to level III could still do so there, and gained up to 500 health. `loreOver()` now covers all of it.
- Starting the rule at the last news instead (90 game seconds earlier) changed no result in 12 bot wars, so it starts with the last war.
- The last war on the wider map, 9 reached by a bot: 4 won, 2 lost, 3 with no end after 37 minutes. All the unfinished ones were one ally against three houses. With enemy towers and castles put back to level II at its start it was 5, 2 and 2, and wins with two allies came in 9 to 11 minutes instead of 11 to 12. Not built: Daniel does not care about the balance of the last war for now (playtest 16).

### Towers that specialize, stores, and shared prizes (after the flags and trade, played in playtest 16)

Asked for by Daniel after fighting Halvern in the game that followed playtest 14 (no war report). The numbers are Claude's.

- **Castles are solid**: `CASTLE_BODY`, `castleGap()`, `CASTLE_GATES` in `map.js`, `keepOutOfCastles()`. Halvern's road ended inside its castle, so its attackers stood inside the model. Castles moved a little so every road ends at a gate. Checked: 0 of about 24,000 positions inside a castle.
- **The prize is shared** by damage dealt since the building was last at full health (`dealt`, `keepScores()`, `sharesOf()`). A house at peace with the owner by then gets nothing, and the others split its part. The biggest share decides `felled` ('you' or 'war') and the anger. This replaced `lostToWar()` and "the last blow takes it all".
- **Stores**: each house has wood, stone, food and gold (`stock` in `HOUSES`, `house.stock`), shown over the relation bar in the castle panel. The abstract loot is gone. Beats move them with `goods` (the bride's house is paid at the Salt Wedding, the Murder empties Halvern's treasury, and so on), and the news card says so. Trade, ravens, raids and rebuilding a tower use the same stores. They refill slowly (`updateStores()`), half as fast in a war. Raiders carry `RULES.bag` (10) goods per 1k, and whoever breaks a castle gets all that is in it.
- **Towers**: only a plain tower is built, and it throws rocks. At level II it becomes archers, a ballista or a mangonel (`BRANCHES`, keys U, I, O, needs hall II). Level III makes that branch stronger. Build keys are now 1 to 8: tower, tar pit, beacon, farm, mine, barracks, lumber camp, quarry.
- **House towers** are archers II from the start, their castles ballistas II. Both go to III with the King's Burial (`fortify` in a beat, `fortified`), at 482 of 740 game seconds. They no longer grow with each third of the war.
- **Two shots from a castle**: the rule from playtest 13 was there, but both arrows left the same spot at the same moment and looked like one. Now two ballistas stand apart (`KEEP_TOWERS`) and aim at two armies if they can.
- **Barracks**: waiting for a chosen number (`gather`) is gone. Every 1k leaves as soon as it is trained. The flag is the only control, plus B: it recalls everyone, and pressed again it sends them back to the flag as one stack.
- Recalling has no benefit yet. Daniel's ideas: soldiers at home eat less, or soldiers in the field cost gold. Kept for a rebalance round after the bandits.
- Tests: 8k of level I fells 1 of 3 towers of a peaceful house early (all 3 before), 16k fells 2, 24k of level II all. One barracks alone still breaks a peaceful castle: level II in 326 game seconds, level III in 145 mid war (was 210 and 64). Gathering through recall did worse than trickling.
- Bots, 24 wars: 17 won, 18 before. No army stuck, in the water or outside its zone.
- **The last war got harder.** With the old rules a bot won 7 of the 9 last wars it reached. With level III towers it won 2 of 8. So armies now shrink to 30% within 200 game seconds (`RULES.weary`), and enemy towers and castles shoot slower at the same rate (`crewOf()`). Then it won 5 of 9 (12 to 29 minutes at 1x), lost 2, and 2 had no end after 37 minutes. With two houses on the player's side it always won. Alone with one house against three it is a gamble.
- `SAVE_VERSION` is 22, older saves are dropped.

### Flags that command everyone, trade, and the last war (after playtest 14, played once without a war report)

Asked for by Daniel. The numbers are Claude's.

- **The flag comes first**: every soldier of a barracks follows its flag at any moment, on an enemy road or storming a castle too (`follow()` runs each step, `sendRaid()`, `comeHome()`). A click on soldiers selects their barracks (`stackAt()`). B recalls everyone (`recall()`, `inside`): they walk home without picking fights and stay inside until the flag moves or R sends them out. Daniel has more ideas for the barracks and wants to try this first.
- Raiders fill their `bags` once per trip. Soldiers whose barracks is gone join the next one built and count towards its limit.
- 60 of 60 orders from all roads were obeyed, the slowest in 63 game seconds, and nobody crossed the wall, river or ridge.
- **Trade** (`js/game/trade.js`, `js/looks/carts.js`, numbers in `RULES.trade`): G in a castle's panel. Each house `sells` and `buys` in lots of 40. Halvern sells stone (dear) and pays best for food and wood, Greymarch sells stone, Thornspire food, Saltreach wood. Friends give better prices, each lot moves the price for a while, a famine makes food dearer. Hostile and fallen houses do not trade. A house pays from its loot.
- A cart drives from seller to buyer, about 35 s at 1x, through troops and gates. Nobody can attack it. The buyer's part is set aside at once, and both sides get theirs when the cart arrives. It never drives back.
- The hall stays as a dear last resort: 60, 75 and 50 gold for wood, stone and food. Buying from one house and selling to another never pays.
- **Clock**: the war report used game seconds, so playtest 14 read 12:20 for a war of 27:24 at 1x. Now the report and the top bar use the clock at 1x, and the report also says how long was really played. **Times in the playtest notes up to 14 are game time.**
- **The last war** (`js/game/lastwar.js`, `lastWar`): after a won war, F on the end screen fights on. The sworn house, friends not at war with it, and neutral houses that fight the player's enemies stand with the player. Everyone else who has a castle stands against (`lineUp()`), a neutral house without a war too. Sides never change and there is no more news. It is won when no enemy castle stands, lost when the hall falls. Enemies with no ally of yours left to march on storm the hall.
- In it no house mends or rebuilds, and house armies shrink to 40% over 450 game seconds (`RULES.weary`). Without this one test war in six had no end after 33 minutes. An attacking bot won 6 of the 7 last wars it reached, in 5 to 23 minutes at 1x.
- Bots, 20 wars each: 11 won before, 11 without trading, 15 with trading.
- `SAVE_VERSION` is 21, older saves are dropped.

### Food, troops, smaller armies, storming houses and History (after playtest 13, played in playtest 14)

Asked for by Daniel. The numbers are Claude's.

- **Food is a stock**, like wood, and troops are counted on their own: "Troops 8k / 16k" is soldiers alive and the room in all barracks (`troopRoom()`). Each 1k eats `eats` (0.2 a game second, 5 a minute at 1x). `income('food')` is what comes in minus what is eaten, so it can be negative. This replaced the food limit (`armyLimit()`).
- Barracks train while the farms can feed 1k more, or the stores would still last 90 game seconds (`canFeedMore()`). A plain reserve was tried: one bought sack made four barracks overtrain, then desert. With nothing left, 1k goes home every 8 seconds (`updateHunger()`), those inside barracks first.
- The hall sells 40 food for 35 gold (G with the hall selected). Prices of raven offers are now bundles, so a gift of grain or pigs says how much food it costs, and asking for grain says how much comes.
- **Smaller armies, by lore**: `column` and `haste` stand in each house. Halvern 11k to 23k, Greymarch 8k to 26k, Thornspire 4k to 18k (more after the news brings it an army), Saltreach 5k to 16k but often. Towers deal 0.7 of before, barracks keep 8k, 12k, 16k and train 1.5 times slower, so all sides shrank together.
- **House armies storm castles** (`mayStorm()`, `stormAhead()`) once the three towers are down, instead of vanishing. `lostToWar()`: a castle broken by a house gives the player no plunder, and the house returns without anger at the player. In 12 bot wars it happened twice, both times to Greymarch (3:49 and 5:17). Watch whether that is too early.
- **Castles shoot like two towers**, at two armies if there are two. Tests with the towers already down, 6 tries each on Saltreach and Halvern: 16k of level I never. 24k of level II (two barracks) in one march early sometimes, mid war 1 of 24, late never; in three waves always until mid war, late 15 of 24. 32k of level III (two barracks) always until mid war, late only in a war.
- **Refills join the fight**: stacks of the same people merge while fighting, and refills walk up to them past allies (`JOIN`, `matesAhead()`). Before, `canMerge()` refused anyone in a fight.
- **History** (L) replaced the news log: `js/game/history.js` and `js/looks/history.js`. It holds time. `record()` adds rumours, news and wars, `recordWars()` groups the sides, attackers on the left. `first` in a beat says who declares, since the order is lost otherwise. The calendar starts in November 612, 20 game seconds a month (`dateAt()`). Raven answers are only in the war report.
- The Flags button shows an open or crossed eye.
- Bots, 64 wars on the final rules: 40 won. Before all this 53 of 96. No army stuck or outside its zone.
- `SAVE_VERSION` is 20, older saves are dropped.

Trading with the houses, first Daniel's idea here, is built: see the section above.

### Slower, and gold with a purpose (after playtest 10, played in playtest 11)

Daniel: playtest 10 was "really sweaty", he needs time to react. Slow down first, then more uses for gold, and watchtowers that can be destroyed and grow in tiers as his do.

- `RULES.pace` went from 0.7 to 0.45, so everything takes about half as long again: a war is 27:24 at 1x, a rumour comes 67 s ahead. 2x is a little faster than 1x was. The balance does not change, since all other times are game seconds. Ravens keep Daniel's 2 minutes, so there are more of them in a war.
- Panels show rates at 1x: goods a minute, training in real seconds.
- `watch`: the watchtowers of a round (type `WATCH_TYPE`, saved). They grow a level with each third of the war. Raiders, and house armies at war, attack every one they pass. Raiders send `spoils` home at once, an exception to "only soldiers who arrive earn gold". Attacking one is first blood, and felling one costs `watchAnger`. How they are rebuilt changed, see the next section. A fallen house's towers are left alone.
- Raids on an empty road, spoils and loot in gold: 12k earns 139 early, 178 mid war, 160 late. At mid war 8k earns 100 and nobody arrives, 24k earns 262. In a war 12k still dies on the road, and only 24k of level II soldiers earned anything early (118).
- The hall sells wood and stone for gold (`trade`, `buyLot()`): V and R with the hall selected. E mends a building, gate or the hall at once (`repair()`), but not within 4 seconds of a blow, so gold cannot hold a gate under attack.
- Upgrading bots: 19 of 24 wars without these, 18 with repairs, 20 with both at today's prices. With a cheap trader (30 and 36 gold) they won 24 of 24, so do not make goods cheap.
- `SAVE_VERSION` is 13.

### Castles that fall (after the slower step, played in playtest 11)

Daniel's idea: as in a MOBA, tear down a house's towers, then the castle itself, and that is how a house falls. The script brings it back later. Towers are rebuilt from the castle outwards, one layer at a time, with a visible timer on the one being rebuilt. The castle should be "relatively hard but doable" to destroy, so it is not free money.

- `planRebuilding()`: only the innermost gap of a house has a clock (`back`, `watchRebuild` 80 game seconds, about 3 minutes at 1x). If a deeper tower falls, the clock starts anew there and the outer one has none. It pauses while the player's soldiers are within 5. The time stands over the ruin and in the castle panel.
- `keeps`: the castles of a round (type `KEEP_TYPE`, saved), hit at the gate. They can be attacked once all three towers are down (`openToAttack()`), grow with each third of the war, heal slowly after 20 quiet seconds and shoot only at stormers. So damage carries over from one wave to the next.
- Raiders who arrive fill their bags once, as before, but no longer vanish: they `storm` until they or the castle fall.
- A house at peace has its army at home, so half a column comes out against stormers as often as columns leave in a war (`defendCastle()`, `sally`). Without it one basic barracks could break any peaceful house.
- `fellKeep()`: might 0, `felled: 'you'` (the story sets `'story'`), plunder, thanks from its enemies, a favour against it counts as done, flags on it go home and the survivors walk back.
- `planComeback()` puts `{ at, back: h }` into `beats`, 120 game seconds later (4:27 at 1x) and `newsGap` from other news. The text is in `COMEBACKS`. The house returns with a whole castle, no towers, and `comebackAnger` that only a raven soothes. After about 640 it stays gone. The castle has no timer, since Daniel was not sure about one: the rumour announces the return.
- The story copes with missing houses: `needs` and `gone` in a beat. If a beat cannot happen, its other way is tried, then it is skipped. A rumour that became impossible is dropped, and the log says so. Beats about everyone (`everyone`: the burial, the Last March) are worked out again when they happen, so they never revive a house that fell after the rumour. Breaking Halvern before the Murder skips both the Murder and the Cousin.
- What it takes, 6 tries each, all barracks arriving together. Peace: 12k never, 2 level II barracks (36k) always until mid war, 2 at level III late. War: 36k of level II 4 of 6 times early, 2 level III barracks (48k) mid war, 3 late. At mid war three waves of 36k did it 4 of 6 times.
- Simple raiding bots never broke a castle in 16 wars and won all 16. A bot that saves up for a big march only got four marches of 25k to 30k out in 16 wars, all into a war, and broke nothing. So no bot has shown it in a whole war yet: watch in playtests whether it is too hard.
- `SAVE_VERSION` is 14.

### Five lands, and houses that swapped corners (played in playtest 13: "I love the terrain update!!!")

Decided by Daniel, who wants to see it in action and may rethink parts: each corner looks different, his own land in the middle is green forest, and Halvern and Saltreach swapped places so the lands fit together. The square had to meet the streets without a seam.

- North west: Saltreach, warm coast (cypresses, olives, pale stone, the sea and the river mouth). North east: Greymarch, snowy mountains. South east: Thornspire, meadows with narrow rock pillars, no houses on them. South west: Halvern, desert with cacti and a few tumbleweeds. Playtests up to 12 were on the old map, with Halvern in the north west and Saltreach in the south west.
- House numbers did not change, only their places: `ARMS`, `CASTLES`, `zoneOf()`. `SEA` is now a list of ovals. The free farm at the start lies in Halvern's zone now, not Saltreach's.
- `js/looks/lands.js`, looks only: `biomeAt()` gives the share of each land at a point, `BIOMES` their colours, `WILD` what grows where and how often, `wildShapes()` the models. `buildWilds()` keeps mountains and pillars from hiding roads, towers and castles behind them.
- Each kind of plant is one draw call (`moulded()`), so draw calls stayed the same (841, now 855). Triangles went from 93k to 208k.
- Colours come from the theme. Only sand and clay lean on fixed browns, since some themes have a pale yellow and a pink orange.
- `townPath()` is the outline of streets and square as one shape. Earth, paving and kerbs all use it. The paving thins out just outside the passages.
- Bots, 168 wars on each map with the same seeds: 116 won, 129 on the map before. On 96 of them it was 73 against 76, so probably chance, but watch it. No army left its zone.
- `SAVE_VERSION` is 18, older saves are dropped.

### The river, the ridge and paved streets (Daniel's answer to the open passages, played in playtest 13)

Decided by Daniel: a hostile army always uses the passage of its own road, never another one that happens to be open. Natural obstacles split his land into one zone per house, so no army can be lured from its road to another passage. His example was a river from the east, under the town, into Saltreach's sea, flowing right to left. The streets and the square are dirt at first and get rough stones with hall II, fine cobbles with hall III.

- A river alone parts north from south only, so Claude added the ridge of rocks north and south of the wall. Open to change.
- `DIVIDE`, `RIVER`, `RIDGE`, `apart()`, `zoneOf()`, `onDryLand()` in `map.js`. For the rules both are straight lines that never end, taking one row and one column of plots (133 free outside, was 151; 32 inside). No bridges: the town is the only way between zones, for the player's soldiers too. Towers shoot across.
- Nobody picks a fight or a building across them (`think()`). `gateOf(u)` is the gate of a zone and replaced the nearest gate.
- Some gathering plots moved: one forest in the north, one in the east, the quarry in the south.
- An old bug, fixed: an army that had wrecked farms beside the wall could try to walk through the wall into the town and stand there for good. Now it goes back to its gate (`followRoute()`). From 356 places outside the wall all get in by their own passage, before 13 did not.
- `paintPaving(level)`, `drawPaving()` follow `hallTier()`, so the paving changes when the hall is finished. `ripples` is the moving water. Both are looks only.
- Bots, 72 wars: 53 won, about as many as before (24 of 32). No army changed zones outside the town (67 times in 32 wars before), nobody got stuck.
- `SAVE_VERSION` is 17, older saves are dropped, since plots have moved.

### The market square and gates you build (after playtest 12, played in playtest 13)

Daniel's ideas: no gates at the start, build them where he wants to block a passage, a fallen one starts again at level I. Roads inside the wall that waste no plots, and a square like a Ukrainian rynok in the middle of the crossroads with the hall beside it, so there is room to fight.

- `SQUARE`, `STREET`, `street()` in `map.js`: 6 by 3 plots of open square, all roads meet in its middle (0, 0.875), leave at the corners and run straight through the wall. The hall is on the north side. 32 free plots inside, was 33 but scattered. Paving comes with the hall, see above. Stalls and the well are looks only and stand clear of the roads.
- All four `gates` always exist as places. `broken`: the passage is open, `fell`: a gate was destroyed there. `raiseGate()` builds one (55 wood, 20 stone), not with enemies within `gateRoom`. `openPassage()` clears it when it falls or is sold. U builds, upgrades as before. Nothing rebuilds by itself.
- An army breaks the gate on its own road, even if another passage is open. Daniel confirmed this.
- Every hostile army now crosses the square beside the hall. With nobody defending, one army reaches and fells the hall in 46 to 98 real seconds at 1x, with a gate of the hall's level in 88 to 223.
- Bots, 40 wars each (building only and upgrading together): 32 won without gates, 30 with gates against hostile houses, 25 of 40 on the old map. So gates have not proved their worth to simple bots: watch in playtests whether they are worth building.
- `SAVE_VERSION` is 16, and older saves are dropped, since the town has moved.

### Sturdier towers, hall levels and clearer houses (after playtest 11, played in playtest 12)

Daniel asked for eight things: other armies break the towers they pass, towers balanced for how fast they fall, hall levels that open the next tier, rumours that stay on screen with a countdown, relations between houses, a different model per level for every building, barracks flags anywhere on his land, and a ring round the selected building.

- `watchAhead()`: house armies at war also attack the watchtowers they pass, not in a truce. `fellWatch(w, by)`: when another house does it, the player gets no spoils and no anger, only a line in the report. A tower's clock pauses while any enemy is near it.
- Daniel said the "TTK of towers is too high". They fell in 2 to 4 real seconds at 1x, so Claude read it as "they die too fast". Towers got more health (a list per level in `BUILDINGS`) and about 12% less damage; costs did not change. **Ask Daniel whether that reading was right.**
- One army against one tower, real seconds at 1x: archers I early 4, now 11. Archers II mid war 2, now 11. Archers III late 2, now 16. Ballista II mid war 9. A level I archer tower late still falls in 2, and a farm at once: only towers changed.
- `HALL_TYPE`: the hall has levels I to III. No building or gate may pass its level (`hallTier()`, `needsHall()`). It also feeds more and gets stronger. Bots reach level II at about 3:00 on the war clock and never III, but Daniel had III at 6:05.
- `bonds` in a house: what the houses think of each other, -100 to 100, saved. `BONDS` at the start, moved by wars and by `bond` in a beat. Display only so far: hover a house in the list to see them.
- `drawRumour()`: the panel on the right with the countdown. Hidden while the log is open.
- `flagSpot()`: a flag stands on any point of the player's land. Outside it only on castles and bandit camps, until there are predators and other neutral mobs to hunt.
- `js/looks/town.js`: three shapes for every building. `pickRing` in `world.js` marks the selected one.
- Bots, 20 wars each: with upgrades 15, also raiding 14 (15 and 15 before). With trade, 12 each: 11 and 8.
- Castles at mid war, 6 tries each: at peace 36k of level II always, 12k or 24k of level I never. In a war 36k of level II never in one march, 3 of 6 in three waves, 48k of level III always.
- `SAVE_VERSION` is 15.

Left alone on Daniel's word: only one house was hostile late in playtest 11, because he had allied with the others.

Not decided: Daniel finds it weird that he can play both sides of a war with no remorse, and asked for a solution but not to build it yet. Claude's proposal: each house remembers what you do for its enemies. Gifts, marriages and favours for one house also move the others by their `bonds`, shown on the card before you choose. Helping both sides of the same war makes you "two-faced": both trust you less and ravens get worse odds, until you pick a side or the war ends.

Still open: one barracks can grind down a castle at peace.

Parked by Daniel until he has thought them over: hungry houses that attack farmers (bandits and robbed traders are built, see "Bandits"), whether gates are too safe, and whether a waiting barracks marches when food runs out. Do not build them before he says so.

## Rules Daniel has decided

- A round is one setting: its own map, houses and script. The player reads the lore, then picks a side. No side switching during a round.
- The script moves the relation bars. The bar is centred on zero: hostile to the left (orange), friendly to the right (green).
- Nobody can put a flag on the player's land.
- What a house's soldiers do on your land depends on its relation:
  - friendly or neutral: pass through
  - hostile: fight your soldiers, and try to break your gates
  - more hostile: also attack towers on their way
  - most hostile: leave the road and attack anything, including farms, barracks and the hall
- Castles can be destroyed but not captured. The story brings the house back (Daniel, 27 Dec 2026; before that castles had no health).
- Barracks replace the fallen without end, up to their own limit and as long as there is food. Food is a stock that soldiers eat from (Daniel, after playtest 13; before that it was a limit on army size).
- A barracks keeps a limited number of soldiers alive at once and trains them at a set pace. Both improve with its level.
- One flag per barracks. Anywhere on your own land: soldiers gather and guard. On a neutral or hostile castle: soldiers go on a raid.
- All soldiers of a barracks follow its flag at any time, wherever they are, and can be recalled into the barracks (Daniel, after playtest 14; before that, soldiers sent out could not be called back).
- Every thousand leaves the barracks as soon as it is trained. The flag and the recall are the only controls (Daniel, after playtest 14; before that, soldiers could wait inside for a chosen number).
- The prize for a tower or castle is split between everyone who attacked it since it was last at full health. Houses that have made peace with its owner since then get nothing (Daniel, after playtest 14).
- Houses own the same four goods as the player, and the lore moves them (Daniel, after playtest 14).
- The player builds plain towers and picks what they become at level II (Daniel, after playtest 14).
- Only soldiers who reach the castle earn gold, and they anger that house. Those killed on the way earn nothing.
- First blood: when raiders fight soldiers of a neutral house, it turns hostile at once. That anger fades like other raid anger.
- One soldier stands for 1,000 troops.
- A stack's size is its life, not its strength: only the front 4k fight at once (`RULES.front`).
- 1k is worth 1k on every side, all war long. The war gets harder through bigger armies. Only barracks upgrades make soldiers better.

## Decided earlier and dropped: do not bring back

- Gates the player opens and closes by hand. It turned the game into a doorman simulator.
- Tribute menus and approval popups.
- A second wave close behind the first, to make the late war harder (proposed after playtest 8). Daniel finds it boring. Late danger should come from variety, such as new kinds of troops.

## Filled in by Claude, open to change

- The hall. Losing it ends the round, since there was no other way to lose. Its level is the highest any building may reach (Daniel, after playtest 11).
- The sworn house never turns on you, but the story can make it collapse for a while.
- Thanks for good deeds stop at `RULES.cheerLimit`, so the news still matters.
- A war lasts 740 seconds of game time, about 27:24 at 1x. Surviving it wins, and the player may then fight on until the last castle (Daniel, after playtest 14).

## Names

Everything is original: Halvern, Greymarch, Thornspire, Saltreach, the Crossing. The idea was inspired by Game of Thrones, but no names, crests or characters from it may appear.

## Code map

Daniel decided to split the game into files: one HTML file of thousands of lines will not do. This replaces the one-file rule of omarchy-make-game.

- `index.html`: the page and the list of scripts, in order. `css/style.css`: all looks of the panels.
- `js/frame/`: `core.js` (settings, theme, saves, keys, sound) and `loop.js` (screens, rounds, the loop, always after the game).
- `js/data/`: `rules.js` (tuning numbers, buildings, houses), `story.js`, `map.js`.
- `js/game/`: rules only. `state.js` (the round, barracks orders), `soldiers.js`, `buildings.js`, `news.js` (other houses, story, cards), `history.js` (what the timeline holds), `trade.js` (carts and prices), `bandits.js` (camps in the woods), `lastwar.js` (fighting on after the end), `step.js` (one step of everything), `report.js`, `save.js`, `input.js`.
- `js/debug.js`: the debug toolkit, below. `css/fonts.css` and `fonts/`: headline fonts and their licences.
- `js/looks/`: no rules. `quality.js` (how much to draw), `models.js` (soldiers and shared shapes), `nature.js` (mist, wind, weather), `animals.js`, `settings.js`, `town.js` (every building, three levels each), `lands.js` (the five lands and what grows there), `world.js` (ground and scene), `camera.js`, `draw.js`, `pictures.js` (card scenes), `clips.js` (what moves in them), `panels.js`, `carts.js`, `history.js` (the timeline).

These are plain scripts that share one scope, not modules, so there is nothing to import, no build step, and the page still opens from `file://` for tests. In return: every top-level name must be unique across files, and a script may use names from later files only inside functions. A new file needs a line in `index.html`. Game Vibes serves .js, .css, .woff2, images and sounds, and reloads when any of them is saved.

The two files in `js/frame/` come from the omarchy-make-game template. Leave them alone, apart from what the skill allows. One frame edit is deliberate: Esc first drops what you hold (`cancelMode()`), then pauses.

- `RULES`, `BUILDINGS`, `RAVENS`: all tuning numbers. In `BUILDINGS`, a list of three is levels I, II and III, read through `stat()`. `FACTS` turns them into the panel's rows. `[from, more]` pairs grow over the war through `byDay()`.
- `HOUSES`, `STORY`: houses and news beats. Each beat has one or more `ways`; a round picks one. `outcome()` turns a beat into relation changes for the side the player took, and the rumour preview uses the same numbers.
- `BRANCHES`: what a tower can become at level II. `goods` and `fortify` in a beat move house stores and raise house towers.
- `ARMS`, `CASTLES`, `NODES`: the map. Four road arms run from the crossing (0, 0) to the castles.
- `think()`: who a soldier fights or attacks. `anger()` returns 0 to 3 for the four behaviours above. `areEnemies()` decides every fight.
- `updateHouses()`: other houses' columns. `updateStory()`: rumours and news. `simulate(dt)`: one step of the whole game.
- `packRound()`, `unpackRound()`: the saved round. Links are saved as ids. Raise `SAVE_VERSION` whenever units, buildings or shots change shape, and convert the old shape in `modernize()`. `restoreRound()` is called once at the end of `loop.js`, a second deliberate frame edit.
- `view`, `goal`, `applyView()`: the camera. `goal` is where it is heading, `_fit` the distance that shows the whole map.
- `PICTURES`, `ACTS`, `showClip()`: the scenes on the cards and the timeline, and what moves in them.
- `draw()` and below: looks only, no rules. Soldiers are `InstancedMesh`es, several figures to a stack. `drawInterface()` updates the panels.

Testing: add `#seed=1` for a repeatable round, `&bloom=0` for a slow renderer, `&debug=1` for `window.CIB`, which has `simulate`, `shift`, `addBuilding` and more. After changing combat numbers, check three things: single fights and raids at early, middle and late times, damage per tower, and simple bots through full wars. Bot win rates alone have hidden broken fights twice.

Daniel can copy a war report (R on the pause and end screens) and paste it here: army, relations, kills and losses per minute, raids and loot, news, and everything built, upgraded, moved, sold or lost. See `reportText()`.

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

## Playtest 4 (26 Dec 2026, after Step 2c)

Daniel's notes: small stacks are wiped out, big enemy stacks take no visible damage, towers act strangely when he raids a neutral house, raids never arrive, and the relation stays neutral or even rises. He wants the cause fixed, not another patch.

Measured causes:

- Enemy soldiers get about 5 times the health and 4 times the damage over the war, the player's never improve without upgrades. At mid-war, 4k against 4k costs the player 4k and the enemy 0. The number above a stack does not mean the same on both sides.
- Up to 4k strike a 1k stack at once, so it dies in one blow.
- Towers and guards only act on houses at -30 or below. Raiders on a neutral house start a fight that towers and guards ignore.
- Killing a neutral house's soldiers costs no relation; only arriving does.
- Columns leave a castle every 9 to 12 game seconds on the one road raiders use. At mid-war even a 12k raid never arrived, in 8 of 8 tries.
- Whole-war bot win rates showed none of this. Test fights and raids at early, middle and late times as well.

Fixed at the cause in Step 2d.

## Playtest 5 (26 Dec 2026, after Step 2d)

Daniel won, sworn to Greymarch, renown 15,810. From his war report:

- No building was ever lost and the hall stayed at 100%, with two houses at -100 for the last five minutes. 526k enemies died to towers, 250k to soldiers. He lost 14k guards and 112k raiders.
- Fights are no longer one-sided. Raids work: 410k of 546k raiders arrived.
- Raids ran without a break and brought about 2,870 gold, next to about 3,500 from the hall and three mines. Once a house is at -100, raiding it costs no more relation.
- Halvern still paid out in full after its fall (8:41 to 9:50), with nobody defending it: about 51k raiders arrived.
- His towers did not change after 7:00, through five news beats. He ended with 2,265 gold unspent. So the news did not make him rearrange anything.

Daniel wants the game to move forward with features now, not only balance. Loot and the report came first (Step 2e), a harder late war is on the optional list.

## Playtest 6 (26 Dec 2026, after Step 3)

Daniel won, sworn to Greymarch, renown 11,818, and called it a nice, smooth run. From his report and notes:

- This time he did rearrange: moved towers, rebuilt the corner Thornspire kept breaking, re-aimed barracks. He ended with 1,122 gold.
- News anger wore off too fast. The Black Harvest turned Saltreach hostile, and killing Thornspire's columns (about 20 relation a minute at that size) undid it almost at once. Fixed in Step 4.
- Soldiers stood on his road and ignored a new flag. A real bug from Step 2h, fixed in Step 2j.
- He could not tell which soldiers belong to which barracks, and wants to send soldiers out early in an emergency. Both in Step 2j.
- Still easy at the end: no building lost after 8:27, hall at 100%. See the optional list.

## Playtest 7 (26 Dec 2026, after Step 4d, from the war report only)

Daniel won, sworn to Greymarch, renown 9,520. No building lost, hall at 100%.

- The news worked: after The Grey Oath and around The Black Harvest he turned the bottom left corner, facing Saltreach, into a fortress (6:46 to 7:48). But he added and upgraded; only 2 towers moved all war.
- Lasting anger held: Saltreach stayed at -89 to -100 from The Black Harvest to the end.
- Loot limits work: about 715 gold from raids, was about 2,870. An emptied castle paid 31 gold for 36k raiders.
- The end is still too easy. Towers and guards had little left to do: from 11:00 to 12:20, soldiers killed 184k and towers 7k, for 60k raiders lost. No tower changed after 10:49, and 1,013 gold was left.
- Likely causes: a level III soldier has twice the health and 1.4 times the damage, so it trades for about 2.8 enemies, and raiders meet the columns before they reach the land. Two of the four houses were friendly or sworn, so their 46k to 50k columns were harmless. Raiding a house at -100 costs no relation.
- V was pressed 28 times for about 7 decisions, because it cycles. R was pressed 9 times in 10 seconds, sending 1k to 4k each. The choice needs direct buttons.

## Playtest 8 (26 Dec 2026, after Step 5, from the war report only)

Daniel won, sworn to Greymarch, renown 13,986. No building lost, hall at 100%.

- A rumour worked as meant: about 20 s after the one for The Heir Burns the Road was due, Daniel put a tar pit in the corner facing Thornspire (4:22) and called the soldiers home (4:26), before the news at 4:31.
- Still adding rather than rearranging: one beacon moved all war, and no new tower after 8:20.
- The second half was won with barracks: six at level III by 11:46. After 8:00 soldiers killed 439k and towers 171k. All war, 228k raiders and 23k guards fell.
- About half the raiders arrived (233k of 461k), for about 793 gold. Raids work more as a wall in front of the enemy's gate than as a source of gold.
- Fighting a neutral house is free, and even pays: by 4:00 raiders had killed 53k of Saltreach's soldiers while it stayed neutral (around +10). Each kill also pleases that house's enemies, which helped Halvern from -42 to friendly. This matters for the first blood question.
- Halvern and Greymarch ended as friends, so again two of the four biggest armies were harmless.
- R was used on six barracks within 3 seconds (11:24 to 11:27), and on four again at 11:53. One order for all barracks would help.

## Playtest 9 (26 Dec 2026, after Step 8)

Daniel lost at 6:09, sworn to Greymarch, renown 3,704. From the war report:

- The hall went from 100% at 6:00 to nothing at 6:09. Saltreach was at -85 (attacks everything) after The Grey Oath, and its column was 10k. At that time one stack does about 76 damage a second to a building, so the hall's 700 lasts about 9 game seconds (13 s at 1x). `siege` drives this.
- The bottom left corner fell first: tar pit 5:54, archers 5:56, farm 5:59. No building went up between the news at 5:50 and the end.
- From 5:35 all four barracks waited for 12k. The army was 41k, but the report does not say how many were inside. After the news two barracks were aimed at Saltreach's castle, none at the road by the hall.
- 495 gold was unspent.
- Three ravens went out in the first minute (one unanswered, a toll of 75 gold, a favour missed at 23k of 25k), then none, though one was back at about 3:49.

Daniel's conclusions: ravens every 2 minutes, and the RTS side is missing. See "The next big change".

## Playtest 10 (27 Dec 2026, the first one of the country)

"Great first iteration!" Daniel won, sworn to Greymarch, renown 5,602. The rest is from the war report:

- No gate ever broke and the hall stayed at 100%. No gate was upgraded either. Simple bots lose a gate 2 to 5 times a war, so gates may only be this safe while towers and guards stand in front of them.
- The land outside the wall is where it hurt. Saltreach took the south west corner twice: 7 buildings at 5:41 to 5:54, right after The Grey Oath, and 6 at 9:03 to 9:11, soon after the burial. It was rebuilt on nearly the same plots both times. One tower moved all war.
- Building did follow the news: archers in the south west after The Salt Wedding, in the south east after The Bad Well.
- Gold is worth too little: 661 unspent at 4:00, 2,080 at the end. Wood was the brake, mostly under 120 until 5:00. Stone piled up at the end (508).
- The barracks waited for 8k from 0:57 on, while food allowed only 5k at 4:00 to 5:00 (three gifts of grain in a row took it) and 12k most of the time. So R was pressed about 20 times. A wait above the food limit never fills by itself.
- One barracks until 10:00. Raids: 35k of 94k arrived at Halvern for 126 gold, 17k of them after its fall for nothing.
- Favours fit: two done (35k and 56k), one called off when Halvern fell.
- Thornspire gave the same three offers to three ravens in a row. A hostile house at peace had only three to give. Fixed: it can now also ask for a favour against its rival.
- After 10:46 only flags moved. The last march brought 73k columns, and nothing was lost. Two of the four houses were on his side again.

## Playtest 11 (27 Dec 2026, castles that fall, from the war report only)

Daniel won, sworn to Greymarch, renown 7,692, and asked for a check for odd balance. Nothing was tuned yet, the numbers below are for Daniel to decide on.

- A bug: Saltreach's castle broke at 10:37 and The Last March, whose rumour was older, brought it back at 10:50 with 66k. Five buildings in the south west fell at 11:11 to 11:16. Fixed, it would now return at 11:50. A rumour delayed by other news now also keeps its full 30 seconds.
- A castle at peace is too easy to grind down. After the Murder nobody was at war with Saltreach. In tests with its towers already down and food to spare, one level II barracks that sends everyone straight away broke a mid war castle in 3 of 4 tries (about 210 game seconds), one at level III in 4 of 4 (64 seconds). The earlier siege tests used single marches and missed this. Raiders near the innermost tower also keep its clock paused.
- Only Saltreach was hostile from 5:48 on. Towers killed 5k from 6:00 to 11:00, no gate broke after 2:04, the hall stayed at 100%.
- Food was the brake, not gold: 12k until 6:00, 26k at most, with never more than 3 farms. At the end 1,007 wood, 463 stone and 1,358 gold were unspent.
- Gold for raids: 221 loot, 150 from three watchtowers, 250 for the castle (plus wood and stone).
- The south west gate was lost at 2:04 and mended for 58 gold. In tests a level I gate held a 66k column for about 36 seconds late in the war, whatever stood behind it.

## Playtest 12 (27 Dec 2026, sturdier towers and hall levels)

"This was actually fun!" Daniel won, sworn to Greymarch, renown 9,516. He loves flags anywhere on his land: before, buildings away from the roads could hardly be defended. The rest is from the war report:

- The hall stayed at 100%. Five gates fell: south west 2:20, north west 3:15, 4:07 and 11:28, south east 6:20. The north west one was still broken at the end.
- He could not break Saltreach's castle. All three of its towers were down at 7:55 (one his, two Halvern's), and the King's Burial at 8:02 sent the armies home, so it was open until about 9:15. But he had one level II barracks (18k at most), 14k arrived, and the flag went home at 8:36. Tests at mid war needed 36k of level II. The second barracks came at 8:48.
- Hall level III was ready at 6:05, so its price is fine.
- 98 and 140 gold were his only loot. At the end 765 wood, 449 stone and 801 gold were unspent.

## Playtest 13 (27 Dec 2026, five lands, gates you build, zones)

"I love the terrain update!!!" Daniel won, sworn to Greymarch, renown 7,490. The rest is from the war report:

- The news made him rearrange. Within 21 s of The Heir Burns the Road (4:13) he had a south east gate, two archers and a ballista there and the flag moved, and towers killed 60k of Thornspire by 7:00. He sold that gate at 6:13, after The Grey Oath had calmed Thornspire. No tower was moved.
- He built only two gates, south west and south east, neither upgraded, and neither fell. The north west passage stayed open although Saltreach was at -100 from 5:52. The hall stayed at 100%, since his raiders met Saltreach on its own road.
- Five buildings were lost, all from 4:41 to 6:06, none after.
- He broke Saltreach's castle at 11:13 with two level II barracks (26k to 30k alive). The last tower fell at 10:00, so it took 73 game seconds of small waves (36k sent, 24k arrived), late in the war and with the house sending no columns. Tests with single marches needed two at level III. So a castle at peace can be ground down in a real war too.
- "Sends out early" was pressed 22 times. Each barracks waited for 18k, 36k together, with food for 33k at most and often less, so the waits could hardly ever fill. The same as in playtest 10.
- All ten ravens got a yes. Thornspire went from -85 to 52 with five gifts. Three of them were grain, which costs only food for a while.
- Early he took the same favour, 23k of Halvern, from two houses at once, so every kill counted twice. Both failed at 6k, since Greymarch killed most of Halvern first.
- The flag stood on Halvern for 3 s during the burial (8:19 to 8:22). Soldiers already on the way could not turn back and drew first blood at 8:31: 3 to -40.
- The hall stayed at level II, though he could pay for III. At the end 311 wood, 527 stone and 1,397 gold were unspent.
- Fixed: at 11:30 Thornspire asked for a favour that takes 180 game seconds with 50 left. Favours are no longer offered when the war ends first.

## Playtest 14 (27 Dec 2026, food as a stock, smaller armies, from the war report only)

Daniel won, sworn to Greymarch, renown 5,840. Nothing was tuned, the points below are for Daniel to decide on.

- Food never mattered: 124 at 1:00, 571 at the end, none bought. There was only one barracks all war (8k, then 12k), which eats less than two farms and the hall bring. Farms were still upgraded, to level III at the end. Wood and stone were the brake, mostly under 90.
- Gold has a use now: 1,232 went to the hall for 7 lots of wood and 13 of stone, and 211 was left (1,397 in playtest 13).
- The news worked, and early. The south east gate stood at 3:55, before Thornspire turned at 4:21, and the north west gate at 7:00, before The Black Harvest at 7:26. Towers and upgrades followed on the same side. No tower moved.
- No building was lost, no gate fell, the hall stayed at 100%. Towers killed 201k, soldiers 129k. So it may be too safe with the smaller armies.
- "Sends out early" was pressed 21 times. The cause: the wait (8k, later 12k) was the most the barracks keeps, and soldiers outside count towards that. So it can only fill once everyone outside is dead.
- The flag was often set on a castle, everyone sent out, and the flag put back home within seconds. The player wants a single raid without moving the flag.
- Raids: 31k of 131k arrived, for 310 gold, and four watchtowers paid 190 more.
- All six favours were done. Those of Thornspire and Saltreach both asked for Halvern between 6:06 and 8:03, so the same kills paid twice (+29 and +30). 12 of 13 ravens got a yes.
- Greymarch broke Thornspire's castle at 12:14, soon after 15k raiders had arrived there. The house that lands the last blow gets everything, so the player got nothing. Greymarch itself never fell.

## Playtest 16 (27 Dec 2026, wider map, specialized towers, stores; from the war report only)

Playtest 15 was the fight with Halvern, without a report. This was Daniel's longest game: sworn to Greymarch, won the war, then the last war at 34:40, renown 15,300. It took 55:47 of real time, so about 0.6x on average.

- **Decided by Daniel**: the last war is optional, so its balance does not matter for now. Work goes into the core game and content.
- The last war ended in 7:16 with one ally against three houses, the case where bots often found no end. All three castles fell to the player (64%, 59%, 86%).
- The rumours worked: the south east and north west gates and two towers stood by 9:03, before Thornspire turned at 9:51. South west got its towers before The Cousin's List. No tower was moved or sold.
- Only two towers until 8:49 and one barracks until 19:16. Wood was the brake: 23 to 89 in stock from 4:00 to 16:00, and six lots bought for 431 gold by 10:28. From 26:00 on nothing was: 1,909 wood, 594 stone and 1,895 gold were left.
- Raids into a war still do not arrive: of about 109k sent to Thornspire up to 26:00, none reached the castle. They did fell four watchtowers together with Greymarch.
- Safe again: the hall stayed at 100%, no gate fell (lowest 7%, south west at 16:00), four buildings were lost. Food never fell below 200 after 10:00.
- In the last war a gift to an enemy can be wasted: `holdSide()` stops the bar at -30, so the second chest for Saltreach (29:47) did nothing although the card promised +25. Not fixed.

## Next: round 1

Do these one step at a time, in this order. Stop after each so Daniel can play it.

One commit per step, all on branch `round-1`, until Daniel says to push, switch or revert. Commit messages give the context and the reasoning, not just what changed. Keep `PLAN.md` current as work moves: Daniel keeps it open beside the game. Current work and next steps stay at the top, newest first. After each playtest, clear the "waiting for you to play" list there, add a row to its table, and update the step headings here.

### Step 1: saves and pace (done, Daniel approved the pace)

- The round is saved every 3 seconds and when the page closes, and comes back paused. It is cleared when a round ends or the player gives up (N twice on the pause screen). `#seed` skips all of it.
- `RULES.pace` is 0.7 game seconds per real second at 1x. All other times are in game seconds, so a 740 second war is about 17:37 at 1x.
- Speeds are Hold, 0.5x, 1x, 2x.

### Step 1b: gentler hostility (done, played)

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
- Models: under 4k one soldier, 4k to 8k a squad of 5, above 8k an army of 12 (`FORMATIONS`). `drawTags()` puts the number above each stack.
- Bots: with `soldierHp` growth cut from 46 to 40, they won 49 of 157 wars, against 22 of 67 before stacks. Bots that only build do worse than before (about 1 in 5, was 18 of 41), bots that also raid do better (about 2 in 5, was 4 of 26). At most about 12 stacks are on the map at once, where there were 100 soldiers.

### Step 2b: fair damage and barracks bands (done, archer part replaced by Step 2c)

- A stack walks past a tower as one point, where a line of soldiers spent much longer under fire. Archers did 24% less damage to an 8k column and 45% less to 19k, ballistas 36% less to 19k. `crowd` in `BUILDINGS` now adds to `hits` for each thousand in the stack, and archers and ballistas are back near the numbers from before stacks. Mangonels hit somewhat harder than before, tar the same.
- Guards do somewhat worse than before against an even-sized column, because a stack strikes with all its troops at once. Not changed.
- Late in the war a basic (level I) barracks' soldiers barely hurt a column. That was already so before stacks. Not changed.
- Each soldier keeps the id of the barracks that trained it (`band`), as guard and as raider, even after that barracks is gone. Bands sharing a flag stand side by side (`post()`).
- `SAVE_VERSION` is 3. `modernize()` converts older saves.
- Bots won 52 of 136 wars, against 36 of 152 just before this fix. When checking balance, measure damage directly too: win rates alone hid this.

### Step 2c: only the front ranks fight (done, fighting rebuilt in Step 2d)

- Daniel's idea: treat stack size as life, instead of making towers stronger. `strike()` counts at most `RULES.front` (4) thousands, against soldiers and buildings alike.
- Damage from one soldier only was tried and dropped: bots won 73 of 75 wars, and four 1k stacks would hit four times harder than one 4k stack.
- Archers lost their size bonus: an arrow hits 1k. Ballistas keep `crowd`, capped at `CROWD_LIMIT` (a bolt hits at most 4.5k). Mangonels stay at 6k, tar hits everything.
- Three 4k stacks now do about as well as one 12k stack against a 12k column. Before, one big stack was far stronger.
- Bots won 92 of 200 wars (45 of 104 building only, 47 of 96 also raiding), against 44 of 117 before.

### Step 2d: the fighting rules rebuilt (done, played: works, but too easy)

- Every soldier has the same health and damage at all times. Columns grow instead (`column`), and `siege` makes soldiers hit buildings harder as the war goes on, since a bigger stack does not.
- `clash()`: equal numbers meet, at most `front` a side, and both sides pay. 12k against 12k costs both about 11k to 12k, early or late. 4k against 12k costs both about 4k.
- Towers and guards also fought a house that was not hostile while it fought your raiders, without changing the relation. Replaced by first blood (Step 6).
- Houses send a column every 26 to 30 game seconds instead of 9 to 12, so there are gaps. A raid sent just after a column has passed got through 29 of 30 times late in the war, one sent at random about 4 in 10.
- `muster()`: under a raiding flag, soldiers gather to 8k, then march together. If the food limit is reached first, they leave after `musterWait`.
- Towers deal less per shot, because soldiers no longer gain health. The ballista size bonus is gone.
- Better trained stacks show + or ++ after their number.
- `SAVE_VERSION` is 4.
- Bots won 85 of 118 wars. They never upgrade, move towers or time raids. The war may be too easy: raise `column` or `siege` first.

### Step 2e: loot and a better report (done, played; loot replaced by stores, see "The country")

- A castle holds `store` (140) gold and regains `refill` (0.6) a game second. A thousand raiders take up to `raidGold` (7). A fallen house pays nothing and does not refill, but raiding it still angers it.
- The house panel shows the loot.

### Step 2f: gathering and flags (done, played; gathering later removed)

- Daniel's idea: gathering is the player's choice, per barracks. V cycles `RULES.gather`. Off by default. The gathering place on the road was replaced by Step 2h.
- Only the selected barracks shows its flag, unless N shows them all (Step 5).
- `SAVE_VERSION` is 6.

### Step 2g: bigger map and camera (done, played)

- Castles moved outward, so every gate is over 10 units from the nearest plot. The longest tower range is 8.8. The player's land and its plots did not change.
- Wheel or + and - zoom, 0 shows the whole map, right or middle drag moves around. A right click without moving still cancels. The view follows the keyboard cursor.
- Raids sent just after a column has passed still get through (59 of 60 tries), 16k sent at random late got through 2 in 10.
- Simple bots won 86 of 124 wars.

### Step 2h: waiting inside the barracks (done, played; waiting later removed)

- Daniel's idea, after waiting armies on the narrow road got stuck or were dragged off by passing columns. `held` counts the soldiers inside, `release()` sends them out as one stack, to guard or to raid. They eat like all others, and get out if the barracks is sold or destroyed. The barracks shows "5 / 8k" above it.
- Soldiers already outside follow a moved flag at once.
- The cause, also fixed for guards on the road: stacks of similar size pushed each other along the road. Now stacks that are not fighting only step to the side (`sidestep()`). In 8 test wars, 49 columns got stuck before and none after. Small waiting stacks hide the bug, so test with 12k and more.
- `SAVE_VERSION` is 7.

### Step 2i: levels that say what they do (done, played)

- The panel lists what a building does now and what the next level changes.
- Barracks keep 12k, 18k, 24k alive, counting guards, raiders and those inside, and train 1k in 3.6, 2.4, 1.8 s (was 3.6, 2.8, 2.25). Soldiers get tougher as before. V only offers what the level can keep.
- Archers shoot faster, ballistas pierce 3k, 5k, 7k, mangonel stones and tar hurt more, a beacon speeds towers up by 35%, 50%, 65% (was always 35%). Farms feed 4k, 7k, 10k. All towers also gain reach.
- Tower damage per level is as before, except Ballista III: part of its bolt was wasted, since a hit cannot take more than one soldier's health. It now kills 19k of a 24k column in one pass, was 15k.
- Buildings gain strength as before. How fast they die is a separate question that Daniel wants to leave for now.
- Bots that build and upgrade won 38 of 80 wars (47 of 80 before), those that also raid 62 of 80 (56 before). Their peak army fell from about 52k to 32k.

### Step 2j: orders that arrive (done, played)

- `follow()`: a barracks with its flag on a castle keeps sending its soldiers there. Before, the order was given once, and only to soldiers within half a unit of the player's land, so anyone chasing an enemy or guarding by the edge stayed behind for good.
- Selecting a barracks rings all its soldiers and lights up their numbers (`belongs()`). The panel says how many guard and how many raid.
- R sends everyone inside to the flag at once, without changing the V setting.

### Step 3: colours (done as far as Daniel wants for now)

- After a few rounds the only real mix-up was the bottom two castles, both rose. Thornspire, bottom right, is now greyish black (`SOOT`, from the theme's background or foreground).
- Dropped for now: stronger colours for every house, and a ring under each stack (orange hostile, none neutral, green mine or friendly). Bring them back only if Daniel asks.

### Step 4: news you cannot miss (played: "nice game")

- Every news beat holds time and shows a card: the story, then what changed for the player (`changes()`). Space, Esc or a click goes on, H closes it with time still held. It ignores input for the first 0.7 seconds (`CARD_GUARD`).
- Rumours come 30 game seconds ahead (`rumourLead`, about 43 s at 1x). Since Step 4b they stop time too. Daniel's rules: always true, always naming the house, told by different people. Each way of a beat has its own `rumours`, and one is picked.
- (Replaced by History, see "The country".) L opens the news log: the current rumour, then past news with what changed (`chronicle`).
- After news angers a house, thanks and fading raid anger do not move it for `grievance` (90) game seconds (`bitter`). Daniel wants to try 90 first and may rethink it. A house that falls forgets the player's raids.
- `SAVE_VERSION` is 8.
- Bots won 32 of 80 wars by building only (38 before), 49 of 80 also raiding (62 before). So lasting anger makes the war harder, as expected.

### Step 4b: rumour cards and pictures (done, played)

- Daniel's ideas after playing Step 4: rumours open a card like news, with risks and possible benefits, and every card has a picture on the left.
- `forecast()` plays the beat on the real numbers, notes what `changes()` says, and puts everything back. So a rumour lists what would happen if it came true right now. Relations can still move before the news arrives.
- When a house calms down but stays hostile, the line says what it stops doing first (`RELIEFS`), and "a little less angry" without a new mood goes under Also. Daniel laughed at a benefit that read "It attacks soldiers and towers along the road".
- (They move since 28 Dec, see "Moving pictures".) Pictures are not files. `PICTURES` holds small 3D scenes built from the game's shapes. Files would be stuck in one theme's colours. Daniel suggested prerendered assets, so this is open to change.
- A beat names its scene in `picture`, a rumour as its third entry, both with the houses to show. Scenes are composed for a tall picture, about 330 by 440.
- To see a scene, use `#debug=1` and `CIB.openCard({ kind: 'news', head: 'x', body: 'x', picture: ['inn', 1], lines: [] })`.
- `SAVE_VERSION` is 9. The war itself did not change: 10 seeded wars ended exactly as before.

### Step 4d: headline font and debug toolkit (built)

- Daniel picked Germania One over MedievalSharp and Skranji for the title, headlines, house and building names (`--head`). Story text and numbers keep their fonts. First choice was the Ukrainian Tsybulka, which is only given for a donation and may lack English letters.
- The debug toolkit is Daniel's idea: a panel for trying things while playing, to grow with more tools. "Debug" in the settings or the ` key opens it (28 Dec: before that only the key did). Tools are entries in `TOOLS`, and their keys work only while it is open, so they must be free in the game: K shows an FPS counter in the bottom left (above an open panel), J switches the headline font (was B, which also recalls soldiers). The counter shows how often the browser draws. In a pause or behind a card the map itself is drawn only every sixth frame. `window.CIB` for tests lives in the same file.

### Step 5: HUD (done, played)

- Daniel's idea: N shows or hides the flags of all barracks (`showFlags`, remembered, off at first). While on, barracks are numbered from oldest to newest, their flags show the same number, and the panel names it. Losing a barracks closes the gap, so later ones move down a number.
- Flags at the same spot step aside so all can be seen (`placeFlag()`). Only the picture moves: soldiers still go to the spot itself.
- The panel has a button for each waiting size the level can keep. V still cycles. 0 sends out everyone inside at once and keeps sending. The war report keeps only the last of several choices in a row.

### Step 6: first blood (built, not seen in a playtest yet)

- Daniel had put this on hold and asked for it after playtest 8, where raiders killed 53k of a neutral house for free.
- `drawBlood()`, called from `clash()`: a neutral house drops to `RULES.firstBlood` (-40). The drop goes into `grudge`, so it is forgiven like raid anger: about 70 game seconds after the last fight it is neutral again. Fighting raiders, not only their arrival, now restarts that wait.
- Only the house being raided cares. Its columns still pass guards and towers in peace, and raiders who arrive without a fight cost `raidAnger` as before.
- The player sees a banner, a line in the news log and one in the war report. While aiming a flag at a neutral castle, the hint warns about it.
- Bots, 24 wars each: building only, exactly as before. Raiding the most hostile house, 14 won (8 before). Raiding the most neutral house, 1 won (3 before) and they fell earlier. Too few wars for exact rates.

### Step 7: castle panel (done, played)

- Daniel's idea: click a castle, or its row in the list of houses, or press C to step through them. The panel shows the crest, name, ruler, relation and mood, whom it marches on, how many soldiers it sends each time, how often, and its loot. It is meant to grow: a new fact is one more row in `castleFacts()`.
- `viewed` is the open castle, `selected` the open building, never both.
- Rulers are in `HOUSES` (`rulers`), and the story moves on to the next one (`ruler` in a beat). Halvern: Odile, Queen Regent, later Tancred, the cousin. Claude named the others, open to change: Edda Rusk (Greymarch), Isaura (Thornspire), Dunstan Marr (Saltreach).
- `SAVE_VERSION` is 10. Four seeded wars ended exactly as before.

### Step 8: ravens (done, played)

Daniel's idea: a way to repair relations, or gamble with them. Houses never write first, which keeps this apart from the dropped tribute menu.

- R in a castle's panel sends a raven. It is spent before the options are known. It flies `flight` game seconds, then time stops and a card shows three random offers with exact odds (Daniel wants numbers for now). Keys 1 to 3 or a click choose, Esc says nothing.
- Three ravens at the start and at most, a new one every 54 game seconds (2 minutes at 1x, Daniel's number after playtest 9, was 5 minutes). Revisit it when the pace changes. **Three is a test value: remind Daniel to settle it after playtests.**
- Numbers and answers are in `js/data/ravens.js`, rules in `js/game/ravens.js`, the bird in `js/looks/ravens.js`.
- Hostile and neutral houses: gifts, a marriage (once per house, annoys that house's enemies), a threat (hostile: no army for a while, neutral: a toll), a favour (kill so many of its enemy's soldiers in time). Friends and the sworn house: ask for gold, grain or an army right now, or a favour paid in gold.
- The price is paid whatever the answer. The panel says which gift the house would like now. It changes every 150 game seconds, and in a famine everyone wants grain.
- Good relations raise the odds, lasting news anger (`bitter`) lowers them by 10. A yes ends that anger: only a raven can. It also cancels as much raid anger, so a relation is not repaired twice.
- An offer is plain data: price, odds, and effects for yes and no. `applyEffects()` makes effects real, `effectWords()` puts the same numbers in words. A new offer needs an entry in `offersFor()` and in `ANSWERS`.
- Times on raven cards and in the castle panel are real seconds at 1x (`realTime()`). The barracks panel still shows game seconds.
- `SAVE_VERSION` is 11. Four seeded wars without ravens ended exactly as before. Nothing is known yet about how much easier ravens make the war.
- Idea for later: an offer to sell a secret.

### Step 8b: fair favours and a task panel (built, waiting for Daniel to play it)

- Daniel's notes: 25k in 2 game minutes was out of reach that early, with the ally killing most of them first, there was no clock to see, and the favour text in the list of houses stretched the relation bars.
- A favour now lasts 180 game seconds (4:17 at 1x) and grows with the war (`byDay`): about 16k of a hostile house at 1:00, 80k at the end, a good deal less for a peaceful one. Rewards grow too: relation +20 to +40, gold 80 to 200. Failing costs 5 to 15.
- Measured with bots that never upgrade: in 3 game minutes they kill about 1.6 columns of a hostile house early on and 2.7 late. When given favours without trying for them, they finished 5 of 13. Some early ones got 0 kills, because the ally killed everyone first. Watch that in playtests.
- `drawTasks()`: a panel under the list of houses, only there while a favour runs, with count, bar and time left at 1x. Hover for the details, click for the castle. It shrinks to one line per favour when the panel below needs the room.
- `realTime()` shows minutes from 90 s on.

## The next big change (Daniel's idea after playtest 9; more resources are in, see "The country")

Slow the game down a lot and build up the RTS side, which Daniel misses. Named so far: town hall upgrades, more resources to gather, tower specializations, different kinds of troops. Settle the design with Daniel first. It changes the pace, so every time and price has to be looked at again, ravens included.

## Optional, for the end of the plan

A more dangerous late war: stronger late armies, until a defence that never changes starts to break. Test it against a build like Daniel's in playtest 5 (13 archers, 3 ballistas, 2 mangonels, 2 tar pits, 2 beacons), not only the simple bots. Start with `column` and `siege`.

Rich houses (Daniel's idea): the lore gives some castles unlimited gold, which draws the player towards attacking them.

A house falls when it runs dry (Daniel's idea): tie a castle's fall to running out of both gold and people, instead of only to the script. People would be a new bar per house, next to the relation, and fits the "more bars per house" idea below. To settle first: how this works with the news, which decides falls today, and with the rule that castles cannot be captured.

## To think about after ravens (Daniel's ideas, nothing decided)

- Different kinds of troops, for the player and the houses.
- Commanding armies directly: select one or several and send them where you want. This would replace a "send everyone" key, so do not build one. It also touches the rule "one flag per barracks", which Daniel would have to settle first. Since playtest 14 the flag already commands everyone.

## Later

More settings with their own maps, cutscenes for the lore, and more bars per house (influence, control).
