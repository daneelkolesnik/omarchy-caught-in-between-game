'use strict';

// Each beat has a time and one or two ways it can go; a round picks one, and shifts the time a little.
//   rumours: what you hear beforehand, one is picked; always true, and always naming the house
//   picture: a scene from PICTURES and its houses; each rumour ends with one too
//   first: who declares the war, when several march at once
//   march: who sends its armies where · push: how far a relation moves · might: how large its armies are
//   bond: what two houses think of each other from now on, as [one, other, value]
//   truce: for how many seconds nobody marches
//   everyone: it is about whoever still stands, so it is worked out again when it happens: a house may fall after the rumour
//   needs: houses that must stand for it · gone: houses that must have fallen, and to whom ('story', 'you' or 'war')
//   ruler: who takes over a castle, counted in its `rulers`
// Marching on your sworn house (or off it, or on its enemy) moves the relation by itself: see outcome().
// The first of these that is not your sworn house and still stands.
const other = (...picks) => picks.find(h => h !== side && houses[h].might > 0) ?? picks.find(h => h !== side);
const NUMBERS = ['No house', 'One house', 'Both houses', 'All three houses', 'All four houses'];
const upright = () => [0, 1, 2, 3].filter(h => houses[h].might > 0), namesOf = some => list(some.map(h => HOUSES[h].name), 'and');
const STORY = [
  { at: 85, ways: [
    () => ({ rumours: [['A traitor in Saltreach talks', 'A captain sold us this for a horse: Saltreach is marrying into Halvern, and its raiders will turn on Greymarch.', ['whisper', SALT]], ['A seamstress remembers', 'She sewed a wedding dress in Saltreach, for a groom in Halvern. The raiders there already talk of plundering Greymarch.', ['dress', SALT]]], needs: [SALT, CROWN, GREY], head: 'The Salt Wedding', picture: ['wedding'], body: 'Halvern and Saltreach are one family now. The raiders turn their axes north, toward Greymarch.', march: { [SALT]: GREY }, bond: [[SALT, CROWN, 70]], push: side === CROWN ? { [SALT]: 45 } : {} }),
    () => ({ rumours: [['A fisherman’s find', 'A drowned bride was pulled from the bay, on her way to Halvern. Saltreach calls it murder and is sharpening its axes.', ['shore']], ['A deserter from Saltreach', 'His captains have sworn to burn Halvern over a dead bride. He wants no part in it.', ['camp', SALT]]], needs: [SALT, CROWN], head: 'The Broken Wedding', picture: ['wreck'], body: 'The bride drowned on the way and Saltreach calls it murder. Its armies march on Halvern.', march: { [SALT]: CROWN }, bond: [[SALT, CROWN, -90]] }),
  ] },
  { at: 170, ways: [
    () => { const h = other(GREY, SALT, THORN); return { rumours: [['A carter asks around', `${HOUSES[h].name} is missing a whole grain convoy. Your road is the last place anyone saw it.`, ['cart', h]], ['Overheard at the inn', `Officers of ${HOUSES[h].name} are counting lost wagons and saying your name.`, ['inn', h]]], needs: [h], head: 'The Lost Convoy', picture: ['convoy', h], body: `A winter of grain vanished on your road. ${HOUSES[h].name} is sure you ate it.`, push: { [h]: -45 } }; },
    () => { const h = other(THORN, CROWN, GREY); return { rumours: [['A healer’s warning', `Soldiers of ${HOUSES[h].name} fell sick after drinking from your well. If they die, their lord will blame you.`, ['sickbed', h]], ['A gravedigger’s count', `${HOUSES[h].name} is burying men who stopped at your well. People there have begun to call it poison.`, ['graves', h]]], needs: [h], head: 'The Bad Well', picture: ['well', h], body: `Soldiers of ${HOUSES[h].name} drank from your well and died. They blame you.`, push: { [h]: -45 } }; },
  ] },
  { at: 260, ways: [
    () => ({ rumours: [['A traitor in Halvern', 'The regent’s own steward says Thornspire has bought a foreign army and will march on Halvern. Small lords who stayed out of it are to be spared.', ['whisper', CROWN]], ['Foreign sails', 'Hired soldiers are landing at Thornspire. They ask the way to Halvern, and they pay for what they eat.', ['sails']]], needs: [THORN, CROWN], head: 'The Heir Comes Home', picture: ['landing'], body: 'Thornspire has hired a foreign army and marches on Halvern. The heir pardons every small lord who stayed out of it.', might: { [THORN]: 1.6 }, march: { [THORN]: CROWN }, push: { [THORN]: 45 } }),
    () => ({ rumours: [['Fleeing farmers', 'Thornspire is drafting every villager who can hold a spear, to march on Greymarch. It burns the farms along the way, and yours are next.', ['refugees', true]], ['A deserter from Thornspire', 'A hired army is leaving Thornspire for Greymarch. Its orders are to clear the Crossing first, with everyone in it.', ['camp', THORN]]], needs: [THORN, GREY], head: 'The Heir Burns the Road', picture: ['burning'], body: 'Thornspire has hired a foreign army and marches on Greymarch. It wants the Crossing cleared, with or without you.', might: { [THORN]: 1.6 }, march: { [THORN]: GREY }, push: { [THORN]: -40 } }),
  ] },
  { at: 350, ways: [
    () => ({ rumours: [['A servant who listened', 'Halvern and Thornspire shared a table last night. Halvern will turn on Saltreach, and Thornspire on Greymarch.', ['door', CROWN, THORN]], ['A traitor in Halvern', 'The regent is making peace with the heir. Her armies are packing for Saltreach, and Thornspire’s for Greymarch.', ['whisper', CROWN]]], needs: [0, 1, 2, 3], head: 'The Knife Council', picture: ['council'], body: 'Halvern makes peace with the heir and turns on Saltreach. Thornspire marches on Greymarch.', march: { [CROWN]: SALT, [SALT]: CROWN, [THORN]: GREY, [GREY]: THORN }, first: [CROWN, THORN], bond: [[CROWN, THORN, 40]] }),
    () => ({ rumours: [['A rider from Greymarch', 'Greymarch will kneel to Thornspire. Its armies are to turn on Saltreach, and the heir’s on Halvern.', ['rider', GREY]], ['A drunk knight', 'He toasted the new friendship of Greymarch and Thornspire, then the end of Halvern and Saltreach.', ['inn', GREY]]], needs: [0, 1, 2, 3], head: 'The Grey Oath', picture: ['oath'], body: 'Greymarch kneels to the heir. Together they march on Halvern and its friends by the sea.', march: { [GREY]: SALT, [THORN]: CROWN, [CROWN]: THORN, [SALT]: GREY }, first: [GREY, THORN], bond: [[GREY, THORN, 60], [CROWN, SALT, 40]] }),
  ] },
  { at: 440, ways: [
    () => { const h = other(SALT, CROWN, THORN); return { rumours: [['Starving travellers', `The wheat has turned black in three valleys. Hunger may force ${HOUSES[h].name} to take food wherever it finds it, and your own fields look ill.`, ['refugees']], ['A miller’s warning', `The blight will reach your farms soon. ${HOUSES[h].name} has nothing left to eat, and it knows that you do.`, ['mill']]], needs: [h], head: 'The Black Harvest', picture: ['harvest'], body: `Your farms feed a quarter fewer soldiers. ${HOUSES[h].name} is starving and takes what it finds.`, blight: 0.75, push: { [h]: -50 } }; },
  ] },
  { at: 482, steady: true, everyone: true, ways: [
    () => ({ rumours: [['A bell-founder’s order', `The old king will finally be buried. Black cloth is on its way to ${namesOf(upright())}, and nobody will march while he lies in state.`, ['castle', upright()[0] ?? CROWN]], ['A priest on foot', `He carries the same letter to ${namesOf(upright())}: bury the king first, fight later. Everyone has said yes.`, ['rider', upright().at(-1) ?? GREY]]], head: 'The King’s Burial', picture: ['graves', CROWN], body: 'The old king goes into the ground at last. For a few days nobody marches, and every army goes home. Use the quiet.', truce: 34 }),
  ] },
  { at: 525, ways: [
    () => ({ rumours: [['A cook from Halvern', 'Someone paid her to leave the kitchen for a night. The regent of Halvern may not live through supper.', ['whisper', CROWN]], ['A traitor in Halvern', 'The guards were paid to look away. Once the regent is dead, Halvern’s soldiers will simply go home.', ['whisper', CROWN]]], needs: [CROWN], head: 'Murder at Halvern', picture: ['murder'], body: 'The queen regent is dead at her own table. Halvern’s armies desert and nobody holds the city.', might: { [CROWN]: 0 }, push: side === CROWN ? { [GREY]: -20, [THORN]: -20, [SALT]: -20 } : {} }),
  ] },
  { at: 590, steady: true, ways: [
    () => ({ rumours: [['Lights in Halvern', 'A cousin of the dead regent is gathering her army again in Halvern. He speaks well of you, and badly of Thornspire.', ['castle', CROWN]], ['A herald’s secret', 'Halvern will soon have a lord again, and he wants Thornspire. He asked who had left his city in peace.', ['rider', CROWN]]], gone: { [CROWN]: 'story' }, head: 'The Cousin’s Crown', picture: ['crown'], body: 'A cousin has taken Halvern back, and he remembers who left it in peace. He marches on Thornspire.', might: { [CROWN]: 1.5 }, ruler: { [CROWN]: 1 }, march: { [CROWN]: THORN }, push: { [CROWN]: 50 } }),
    () => ({ rumours: [['Lights in Halvern', 'A cousin of the dead regent is gathering her army again in Halvern. He means to march on Greymarch, and he asks about you.', ['castle', CROWN]], ['A scribe from Halvern', 'She copied the new lord’s list of traitors. Greymarch is at the top, and your name is on it.', ['scroll', CROWN]]], gone: { [CROWN]: 'story' }, head: 'The Cousin’s List', picture: ['scroll', CROWN], body: 'A cousin has taken Halvern back with a list of traitors. Your name is on it.', might: { [CROWN]: 1.5 }, ruler: { [CROWN]: 1 }, march: { [CROWN]: GREY }, push: { [CROWN]: -50 } }),
  ] },
  { at: 650, steady: true, everyone: true, ways: [
    () => ({ rumours: [['Fleeing farmers', `They come from ${namesOf(upright())}, where villagers are drafted with no limit on age. One last march is coming.`, ['refugees']], ['A smith who has not slept', `Every forge is lit in ${namesOf(upright())}, all for one last march.`, ['forge']]], head: 'The Last March', picture: ['march'], body: `${NUMBERS[upright().length]} still standing: every hall is emptied. Whoever stands when this is over writes the peace. Hold on.`, might: Object.fromEntries(upright().map(h => [h, h === THORN ? 1.6 : 1.5])), blight: 1, push: Object.fromEntries(upright().map(h => [h, foes(h, side) || relation[h] < 0 ? -30 : 0])) }),
  ] },
];

// How a house you broke comes back. {who} is its ruler.
const COMEBACKS = [
  { head: 'The Gold Returns', picture: ['rebuilt', 0], body: 'Halvern has bought its city back, stone by stone. {who} rules again and keeps a list with one name on it: yours.', rumours: [['A banker’s clerk', 'Halvern never kept all its gold at home. {who} is hiring masons and soldiers, and asks everyone about you.', ['scroll', 0]], ['Lights in the ruins', 'Somebody is clearing the halls of Halvern and hanging the old banners. The soldiers there curse your name.', ['castle', 0]]] },
  { head: 'The Wall Stands Again', picture: ['rebuilt', 1], body: 'Greymarch has put its wall back up. {who} leads what is left of the old guard, and has not forgotten who tore it down.', rumours: [['A mason from the north', 'Greymarch wants its wall back before the snow, and pays double. {who} means to settle a score with you.', ['cart', 1]], ['Riders in the hills', 'The old guard of Greymarch never went home. It is gathering behind the ruins, and it speaks of you.', ['rider', 1]]] },
  { head: 'The Spires Rise', picture: ['rebuilt', 2], body: 'Exile is nothing new for Thornspire. {who} is back with borrowed soldiers, and blames you for every fallen stone.', rumours: [['Foreign sails, again', 'Hired soldiers are on their way to Thornspire. {who} has promised them your land.', ['sails']], ['A camp in the ashes', 'There are tents between the broken spires of Thornspire, more every night. They all know your name.', ['camp', 2]]] },
  { head: 'The Ships Come Home', picture: ['rebuilt', 3], body: 'You burned a harbour, not a fleet. {who} has landed at Saltreach with every ship that was at sea, and wants you to pay.', rumours: [['A fisherman counts masts', 'The fleet of Saltreach was away when its castle fell. It is coming home now, and {who} is on board.', ['sails']], ['A smuggler’s tip', 'Somebody buys timber and axes for Saltreach. The axes are meant for you.', ['inn', 3]]] },
];
// The same for a house that lost its castle to another one. It has nothing against you.
function warComeback(h) {
  const { name } = HOUSES[h], who = rulerOf(h);
  return { rumours: [['Masons on the road', `They are on their way to ${name}. ${who} is alive, and wants the walls up before anyone comes back.`, ['cart', h]], ['Lights in the ruins', `Somebody is hanging the old banners in ${name} again. The soldiers there say ${who} pays them.`, ['castle', h]]], gone: { [h]: 'war' }, head: `${name} Stands Again`, picture: ['rebuilt', h], body: `${who} has gathered what the war left of ${name}. The castle is whole again, and its armies march.`, might: { [h]: Math.max(1, houses[h].before ?? 1) }, push: {} };
}
function comeback(h) {
  if (houses[h].felled === 'war') return warComeback(h);
  const c = COMEBACKS[h], fill = text => text.replaceAll('{who}', rulerOf(h)), lastMarch = !beats.some(b => b.story === STORY.length - 1);
  return { rumours: c.rumours.map(([head, text, scene]) => [head, fill(text), scene]), gone: { [h]: 'you' }, head: c.head, picture: c.picture, body: fill(c.body), might: { [h]: Math.max(lastMarch ? 1.5 : 1, houses[h].before ?? 1) }, push: { [h]: -RULES.comebackAnger } };
}
