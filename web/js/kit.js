// The words a scene can be written in, and what each one means. The news writer on the
// server reads this list, so a drawing that is not named here can never be asked for.
export const PEOPLE = {
  king: 'a ruler with a crown', queen: 'a ruling woman with a crown', lady: 'a woman of rank', commander: 'an old general in mail and cloak',
  soldier: 'a soldier in mail and helmet', messenger: 'a young messenger', merchant: 'a trader in a wide hat', scholar: 'a scholar or scientist in a flat cap',
  judge: 'a judge in red and white', elder: 'a bearded elder', elder2: 'a bearded elder in a cap', healer: 'a doctor or nurse in white',
  farmer: 'a farmer in a straw hat', sailor: 'a sailor', builder: 'a builder or engineer', youth: 'a young person',
  man1: 'a townsman with a moustache', man2: 'a townsman in a cap', man3: 'a bearded townsman', woman1: 'a townswoman in gold', woman2: 'a townswoman in green',
  widow: 'an older woman in a veil', widow2: 'an older woman in a green veil', thief: 'a hooded thief', thief2: 'a hooded thief', thief3: 'a hooded thief',
  runner: 'an athlete', runner2: 'a woman athlete', bluePlayer: 'a player on the blue team', bluePlayer2: 'a player on the blue team',
  redPlayer: 'a player on the red team', redPlayer2: 'a player on the red team',
};

export const ACTIONS = {
  watch: 'stands and watches', wonder: 'points up in wonder', holdUp: 'holds something up', argue: 'argues, pointing', refuse: 'throws up both hands in refusal',
  lift: 'lifts something overhead with both hands', cheer: 'cheers with both arms up', slump: 'slumps, beaten', bow: 'bows', bless: 'blesses or treats',
  welcome: 'welcomes with open arms', enthroned: 'sits on a throne and commands (the throne comes with it)', seated: 'sits on a stool (the stool comes with it)',
  offer: 'holds something out to another', receive: 'reaches out to take something', point: 'points ahead', proclaim: 'reads or speaks to a crowd',
  march: 'walks along', run: 'runs', guard: 'stands guard', kneel: 'kneels', work: 'works with a tool', dance: 'dances',
  dig: 'digs, sadly', weep: 'weeps into both hands', mourn: 'stands with bowed head', comfort: 'reaches out to comfort another',
};

export const CARRIED = {
  spear: 'a spear', shield: 'a shield', candle: 'a lit candle', cup: 'a great gold cup (best with lift)', scroll: 'a written scroll', key: 'a great key',
  staff: 'a staff of office', flask: 'a flask of medicine or potion', purse: 'a purse of money', banner: 'a small flag', hammer: 'a hammer',
  book: 'an open book', basket: 'a basket of fruit', sprig: 'a green branch, for peace', horn: 'a trumpet', spade: 'a spade (best with dig)',
};

export const THINGS = {
  tree: 'a tree', wheel: 'a mill wheel: power, industry', table: 'a council table', throne: 'an empty throne', bed: 'an empty sickbed', ball: 'a ball',
  castle: 'a castle: a state or its government', hall: 'a great hall: a parliament, court or office', church: 'a church', door: 'a great barred door',
  countingHouse: 'a counting house: a bank', watchtower: 'a watchtower or launch tower', windmill: 'a windmill: energy', bridge: 'a stone bridge', tent: 'a tent: a camp, fair or circus',
  stage: 'a playhouse stage: film, theatre, music', chest: 'a chest full of coins', bench: 'a long bench', scales: 'scales: justice or trade', urn: 'an urn full of votes: an election',
  bell: 'a great bell', cauldron: 'a cauldron over a fire', barrels: 'barrels: oil, wine or goods', cart: 'a loaded cart: trade', globe: 'a globe: the world',
  telescope: 'a telescope: astronomy, discovery', anvil: 'an anvil: making things', gameboard: 'a game board in chains: a banned game', hoop: 'a basketball hoop',
  standard: 'a tall flag on a pole', proclamation: 'a law nailed to a post', books: 'a pile of books: learning', statue: 'a statue', graves: 'gravestones',
  horse: 'a horse', cow: 'a cow', sheep: 'two sheep', whale: 'a whale', ship: 'a sailing ship', ironBird: 'an aeroplane', rocket: 'a space rocket',
  mountain: 'a snowy mountain', volcano: 'a volcano', greatRock: 'a sheer rock over the sea', wheat: 'a field of wheat', beacon: 'a burning beacon',
  landslide: 'a hillside fallen on houses', flood: 'houses standing in floodwater', ruins: 'ruined walls', wreck: 'a sinking boat', burningHouse: 'a burning house',
};

export const SKIES = { none: 'a plain sky', night: 'a moon and stars', sun: 'a bright sun', storm: 'dark clouds and rain', comet: 'a long-tailed comet: only for space or omens' };

export const BORDERS = { bird: 'a bird', lion: 'a lion', sprig: 'a leafy sprig', star: 'a star', fish: 'a fish', roo: 'a kangaroo', coin: 'coins', ball: 'a ball' };

/** Each layout's parts, from left to right, with how many people and things each can hold. */
export const ARRANGEMENTS = {
  'crowd-and-object': { use: 'people gathered before one great thing', parts: { crowd: ['people', 1, 4], object: ['things', 1, 2], keeper: ['people', 0, 1] } },
  'ruler-and-visitors': { use: 'people come before someone in power', parts: { visitors: ['people', 1, 3], ruler: ['people', 1, 1], seat: ['things', 0, 1] } },
  'two-sides': { use: 'two groups face each other: contests, disputes, deals', parts: { left: ['people', 1, 3], between: ['things', 0, 1], right: ['people', 1, 3], seat: ['things', 0, 1] } },
  handover: { use: 'one person gives an office, prize or law to another', parts: { place: ['things', 0, 1], giver: ['people', 1, 1], receiver: ['people', 1, 1], witnesses: ['people', 0, 3] } },
  journey: { use: 'people travel towards something', parts: { travellers: ['people', 1, 4], vehicle: ['things', 0, 1], goal: ['things', 1, 1] } },
  'disaster-and-mourners': { use: 'only for deaths and disasters, always sober', parts: { disaster: ['things', 1, 1], helpers: ['people', 0, 2], mourners: ['people', 1, 3] } },
};
