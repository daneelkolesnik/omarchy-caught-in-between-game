# Plan: Caught in Between 2: Lords

*Updated 28 Dec 2026. Branch `alpha01` holds everything so far: `ukrainian`, `graphics`, `bandits`, `clips` and the fixes after them. Newest at the top. Details live in CLAUDE.md.*

## Now: waiting for you to play

- [ ] Compare the three archives and pick the one for your brother: `1-ukrainian`, `2-graphics`, `3-alpha01`, in `~/Games/vibes-work/archives`
- [ ] Debug panel: switch it on under Debug in the settings, then K for the FPS counter. What should it get next?
- [ ] History in both languages: start a new war, switch the language after a few events
- [ ] Moving pictures (branch `clips`): on the cards and in History. Any scene too busy, too slow or odd?
- [ ] Bandits (branch `bandits`): are they worth clearing, or just a chore? Too many, too strong? Is paying ever tempting?
- [ ] Graphics: Low, Medium or High, and which extras do you like? Is it smoother than before?
- [ ] The new pause menu
- [ ] Ukrainian: do any lines sound wrong? Language is on the start screen and in the pause menu
- [ ] The chosen archive: does it start on Windows in Chrome?

## Next: core gameplay and content

The last war is optional, so its balance waits.

- [ ] After you have played the bandits: hungry houses that attack your farmers, see "life outside the wall" below

## To decide

- [ ] Food was never short in playtests 14 and 16. You can now sell it. Is that enough, or should farms be weaker too?
- [ ] Wood is short until about 16:00, and at the end everything piles up (1,909 wood, 1,895 gold). Something to spend it on late?
- [ ] Little was lost in playtests 14 and 16. Are the smaller armies too weak?
- [ ] Playing both sides: should houses mind what you do for their enemies? Proposal in CLAUDE.md, not built
- [ ] Castles at peace: one barracks can grind one down by sending soldiers without a pause. It is slower now, but in tests one at level III still needs only 145 game seconds. Make that harder?
- [ ] Two houses can ask for the same kills, and each kill counts for both. Keep that?

## Backlog: decide later

- [ ] **Play on the GTX instead of the Intel chip.** Chrome picks one chip for all its windows when it starts, and here it takes the Intel one. Mid war at 1920×1080: Medium 17 fps on Intel, 94 on the GTX; High 10 and 65. Two ways, neither tried on screen yet:
  - A separate "Game Vibes (GTX)" launcher with its own Chrome profile (Claude's pick). Only the game uses the GTX, but the saved war and best scores need copying over
  - All of Chrome on the GTX, one setting. Nothing to copy, but more heat and battery use for everything

## Parked: for you to rethink

- [ ] Hungry houses that attack your farmers

## Next: life outside the wall

- [x] Make room for them: a wider no man's land
- [x] Bandits in your woods, to be cleared now and then or paid off
- [x] Robbed traders blame you unless you bring the goods back
- [ ] Hungry houses attack your farmers
- [ ] A house that declares war on you marches on you, not just through
- [ ] Decide: should raids work in the middle of a war? Now they meet the whole army on the road
- [ ] Settle how many ravens you can hold (3 is for testing)

## After that: a rebalance round

- [ ] Give the recall a benefit: soldiers at home eat less, or soldiers in the field cost gold

## Next: a slower game with more RTS

We settle the design before any code.

- [ ] Decide how long a war lasts (now 27:24 at 1x, plus the last war if you fight on)
- [ ] A much slower pace
- [x] Town hall upgrades
- [x] More resources to gather: wood and stone
- [x] Tower specializations, a first version: archers, ballista or mangonel at level II
- [ ] Different kinds of troops
- [ ] Decide: commanding armies directly
- [ ] Look at how fast buildings die: one army took the hall in 13 seconds in playtest 9

## On hold until the slower game stands

- [ ] A more dangerous late war, through variety and not a second wave
- [ ] Rich houses with unlimited gold, set by the lore
- [ ] A house falls when it runs out of gold and people
- [ ] Ravens: sell a secret

## Later

- [ ] The last war: gifts to an enemy that change nothing should not be offered
- [ ] More settings with their own maps
- [ ] Lore cutscenes
- [ ] More bars per house (influence, control)

## Done in the country (branch `territories`)

- [x] **Groundwork for the bandits** (played once): a wider wild strip round your land, longer house territories
- [x] **After the fight with Halvern** (played once): solid castles, shared prizes, house stores, towers that specialize, stronger house towers and castles, barracks without waiting
- [x] **After playtest 14** (played once): flags that command everyone, recall, trade with carts, the clock at 1x, the last war
- [x] **After playtest 13** (played once): food as a stock with its own count for troops, food at the hall, smaller armies by lore, houses that storm castles, castles that shoot like two towers, refills that join a fight, History, the Flags button with an eye
- [x] **After playtest 12** (played once): gates you build yourself, a market square with the hall beside it, straight streets, a river and a ridge between the zones, paving that grows with the hall, five different lands, Halvern and Saltreach swapped
- [x] **After playtest 11** (played once): armies break the towers they pass, sturdier towers, town hall levels, rumour countdown, relations between houses, a model per level, flags anywhere on your land, a ring round the selected building
- [x] **A country**: territories with borders and no man's land, walls and gates, watchtowers, armies that march only in a war, wood and stone (played once)
- [x] **From the first game**: favours that fit the stage of the war, the task panel, a raven every 2 minutes (played once)

## Done in round 1 (branch `round-1`, newest first)

- [x] **Step 8: ravens**: three offers with their odds; gifts, marriage, threats, favours, help from friends (played once)
- [x] **Step 7: castle panel**: click a castle or press C for ruler, mood, armies and loot (played once)
- [x] **Step 6: first blood**: a neutral house turns hostile when your raiders fight its soldiers (not seen in a playtest yet)
- [x] **Step 5: HUD**: N shows all barracks flags with numbers, one button for each waiting size
- [x] **Step 4d: Germania One for headlines, and a debug toolkit** (the ` key)
- [x] **Step 4c: the code in files**
- [x] **Step 4b: rumour cards and pictures**: risks and possible benefits, a picture on every card
- [x] **Step 4: news you cannot miss**: cards that hold time, true rumours, a log (L), anger that lasts
- [x] **Step 3: colours**: Thornspire is greyish black
- [x] **Step 2e to 2j: armies and castles**: limited loot, a war report, soldiers wait inside the barracks, bigger map with zoom, clear upgrades, orders that always arrive
- [x] **Step 2 to 2d: stacks and fair fights**: troops merge, 1k is worth 1k on both sides, size is life
- [x] **Step 1 and 1b: saves, pace, gentler hostility**

## Playtests

| # | Result | What came of it |
|---|---|---|
| 1 | Lost at 10:42 | Slower pace, saves |
| 2 | Won | Gentler hostility, the raven idea |
| 3 | Lost at 11:05 | Fair damage to stacks |
| 4 | Unfair fights | Fighting rules rebuilt |
| 5 | Won, 15,810 | Limited loot, war report |
| 6 | Won, 11,818 | News cards, lasting anger |
| 7 | Won, 9,520 | Flags and waiting buttons |
| 8 | Won, 13,986 | First blood |
| 9 | Lost at 6:09 | Faster ravens, fair favours, task panel, the slower RTS plan |
| 10 | Won, 5,602, first of the country | More variety in raven offers; gold, gates and life outside the wall to settle |
| 11 | Won, 7,692, broke Saltreach | Fixed a house that came back too early; sturdier towers, town hall levels, rumour countdown, relations between houses, models per level, free flags |
| 12 | Won, 9,516 | Gates you build yourself, a market square with the hall beside it, straight streets in town |
| 13 | Won, 7,490, broke Saltreach | Loved the five lands. Fixed favours that could not be finished before the war ends; food as a stock, smaller armies, houses that storm castles, History |
| 14 | Won, 5,840 | Flags that command everyone, recall, trade with carts, a clock at 1x, fighting on until the last castle |
| 15 | No war report, fought Halvern | Solid castles, shared prizes, stores for each house, one tower with three paths, no more waiting in barracks |
| 16 | Won, 15,300, and the last war at 34:40 | The balance of the last war waits; core gameplay and content first |
