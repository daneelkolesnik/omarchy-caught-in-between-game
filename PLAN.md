# Plan: Caught in Between: Lords

Kept up to date by Claude as work moves. Details live in CLAUDE.md. One commit per step, on branch `round-1`.

**Now: round 1 is built. Next: design the slower game with more RTS, on its own branch**

## Round 1

- [x] **Step 1: saves and pace**
- [x] **Step 1b: gentler hostility** (not playtested yet)
- [x] **Step 2: troops merge into stacks**
  - [x] Troops, merging and losses
  - [x] Splash rules per tower
  - [x] One soldier, squad and army models
  - [x] Number above every stack
  - [x] Bots and save checks
- [x] **Step 2b: fixes from playtest 3**
  - [x] Towers hurt big stacks as much as they should
  - [x] Soldiers of different barracks never stack
- [x] **Step 2c: only the front 4k of a stack fight, size is life** (played: not enough, see Step 2d)
- [x] **Step 2d: rebuild the fighting rules** (played: works)
  - [x] 1k is worth 1k on both sides, all war long; the war grows by numbers
  - [x] Equal numbers fight, so both sides lose troops
  - [x] Towers and guards help when raiders fight a house that is not hostile
  - [x] Raiders gather and leave together; houses send fewer, bigger columns with gaps
  - [x] War retuned, with fights and raids checked early, middle and late
  - [x] A war report to copy (R on the pause and end screens)
- [x] **Step 2e: loot and report** (not playtested yet)
  - [x] Castles run out of loot and refill slowly; a fallen house pays nothing
  - [x] War report shows upgrades, moves, sales, flags and loot
- [x] **Step 2f: gathering and flags** (not playtested yet)
  - [x] Gathering is optional: how many (V) and where (B)
  - [x] Only the selected barracks shows its flag
- [x] **Step 2g: bigger map and camera** (not playtested yet)
  - [x] Castles out of reach of every tower
  - [x] Zoom and move around the map
- [x] **Step 2h: waiting inside the barracks** (not playtested yet)
  - [x] Soldiers gather inside, then leave together; no second flag
  - [x] Passing columns no longer get stuck on waiting armies or drag them away
- [x] **Step 2i: levels that say what they do** (not playtested yet)
  - [x] Barracks: a soldier limit and faster training per level
  - [x] Every panel shows what the next level changes
- [x] **Step 2j: orders that arrive** (not playtested yet)
  - [x] Soldiers no longer miss a new flag
  - [x] Selecting a barracks highlights its soldiers
  - [x] R sends everyone inside out at once
- [x] **Step 3: colours** (Thornspire is greyish black, so the bottom castles no longer look alike)
- [x] **Step 4: news you cannot miss** (not playtested yet)
  - [x] News cards that hold time and say what changed
  - [x] Earlier rumours, always true, from different people
  - [x] News log (L)
  - [x] News anger lasts 90 game seconds (to try, may change)
- [x] **Step 4b: rumour cards and pictures** (not playtested yet)
  - [x] Rumours stop time and list risks and possible benefits
  - [x] A picture on every card, in the colours of the theme
- [x] **Step 4c: the code in files** (page, styles, rules, looks and data apart; the war itself is unchanged)
- [x] **Step 4d: Germania One for headlines, and a debug toolkit** (the ` key; B switches the font)
- [x] **Step 5: HUD** (not playtested yet)
  - [x] N shows or hides all barracks flags, with matching numbers
  - [x] One button for each waiting size, instead of stepping through with V
- [x] **Step 6: first blood** (a neutral house turns hostile when your raiders fight its soldiers; not playtested yet)
- [x] **Step 7: castle panel** (click a castle or press C: ruler, mood, armies, loot; not playtested yet)
- [x] **Step 8: ravens** (not playtested yet)
  - [x] R in a castle's panel sends one; three offers with their odds when it arrives
  - [x] Gifts, marriage, threats, favours, and asking friends for help
  - [x] A new raven every 2 minutes at 1x, was 5 (playtest 9)
  - [x] Favours that fit the stage of the war, with more time
  - [x] A panel for running favours, under the list of houses
  - [ ] Settle how many ravens you get (3 for testing)

## Next big change: a slower game with more RTS (own branch, design first)

- [ ] A much slower pace
- [ ] Town hall upgrades
- [ ] More resources to gather
- [ ] Tower specializations
- [ ] Different kinds of troops
- [ ] Decide: commanding armies directly

## Optional, for review at the end

- [ ] A more dangerous late war, so a defence that never changes starts to break
- [ ] Rich houses: some castles have unlimited gold, set by the lore
- [ ] A house falls when it runs out of gold and people (needs a new bar for people)

## Later

- [ ] More settings with their own maps
- [ ] Lore cutscenes
- [ ] More bars per house (influence, control)
