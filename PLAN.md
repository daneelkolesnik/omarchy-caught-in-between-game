# Plan: Caught in Between 2: Lords

*Updated 27 Dec 2026, after the changes that followed playtest 14. Newest at the top. Details live in CLAUDE.md.*

## Now: waiting for you to play

- [ ] The flag commands all soldiers of a barracks, wherever they are
- [ ] Click soldiers to select their barracks
- [ ] B recalls everyone into the barracks
- [ ] Trade with the houses: click a castle, then G. Carts take about 35 s. Is that the right wait, and are the prices fair?
- [ ] After a won war, F fights on until the last castle. Is it exciting, or too long?
- [ ] The report and the top bar now show time at 1x

## To decide

- [ ] A barracks that waits for as many as it can keep never fills while anyone is outside. Is recalling them enough, or should the doors open once nobody more can be trained?
- [ ] Food was never short in playtest 14 (571 left, one barracks). You can now sell it. Is that enough, or should farms be weaker too?
- [ ] Nothing was lost in playtest 14. Are the smaller armies too weak?
- [ ] Share the plunder when you and another house break a castle together? Now the last blow takes it all
- [ ] Playing both sides: should houses mind what you do for their enemies? Proposal in CLAUDE.md, not built
- [ ] Castles at peace: one barracks can grind one down by sending soldiers without a pause. In playtest 13 two did it in 73 game seconds. Make that harder?
- [ ] Two houses can ask for the same kills, and each kill counts for both. Keep that?

## Parked: for you to rethink

- [ ] Life outside the wall, below: bandits, hungry houses, robbed traders. Gold could pay them off
- [ ] Should a waiting barracks march once food runs out, even if it is not full? You sent soldiers out by hand 22 times in playtest 13. The new food stock may already help

## Next: life outside the wall

- [ ] Bandits in your woods, to be cleared now and then
- [ ] News that hits your land: hungry houses attack your farmers, robbed traders blame you
- [ ] A house that declares war on you marches on you, not just through
- [ ] Decide: should raids work in the middle of a war? Now they meet the whole army on the road
- [ ] Settle how many ravens you can hold (3 is for testing)

## Next: a slower game with more RTS

We settle the design before any code.

- [ ] Decide how long a war lasts (now 27:24 at 1x, plus the last war if you fight on)
- [ ] A much slower pace
- [x] Town hall upgrades
- [x] More resources to gather: wood and stone
- [ ] Tower specializations
- [ ] Different kinds of troops
- [ ] Decide: commanding armies directly
- [ ] Look at how fast buildings die: one army took the hall in 13 seconds in playtest 9

## On hold until the slower game stands

- [ ] A more dangerous late war, through variety and not a second wave
- [ ] Rich houses with unlimited gold, set by the lore
- [ ] A house falls when it runs out of gold and people
- [ ] Ravens: sell a secret

## Later

- [ ] More settings with their own maps
- [ ] Lore cutscenes
- [ ] More bars per house (influence, control)

## Done in the country (branch `territories`)

- [x] **After playtest 14** (not played yet): flags that command everyone, recall, trade with carts, the clock at 1x, the last war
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
