// Skims a story for keywords and suggests a scene. There is no AI here: it is a list of patterns,
// so it misses meaning, and a person must check whatever it suggests.
import { ARRANGEMENTS } from '../../web/js/kit.js';
import { LONGEST, compose } from './scene.mjs';
import { mustHold } from './rules.mjs';
import { isPlaceWord, placesIn } from './places.mjs';
import { sentencesOf } from './article.mjs';
import { gapsIn, packedFor } from './gaps.mjs';

const p = (who, doing, carrying = null) => ({ who, doing, carrying });
/** A crowd place that any townsperson can fill. Who it is depends on the story, so that crowds differ. */
const any = (doing, carrying) => p('any', doing, carrying);

// What each kind of story looks like. `words` find it, and `needs` must be there too if given.
// `swap` names the part whose thing is replaced when the story mentions something more exact.
// A `grim` kind is always drawn soberly. The first of two equal matches wins, so the more exact kinds come first.
const KINDS = [
  { name: 'a flood', grim: true, words: /\bflood\w*|\binundat\w+/gi, things: { disaster: 'flood' }, sky: 'storm' },
  { name: 'a landslide', grim: true, words: /\b(?:land|mud)slides?|\bavalanches?/gi, things: { disaster: 'landslide' } },
  { name: 'a fire', grim: true, words: /\b(?:wild|bush|forest )fires?|\bblazes?\b|\bburn(?:s|ed|ing)?\b|\b(?:caught|catch(?:es)?) fire|\bfire (?:at|in|kills|breaks)\b/gi, things: { disaster: 'burningHouse' } },
  { name: 'a sinking or shipwreck', grim: true, words: /\bcapsiz\w+|\bshipwreck\w*|\b(?:boat|ship|vessel|tanker)s?\b.{0,40}\b(?:sinks?|sank|sunk|collid\w+|attacked)|\bdrown\w*/gi, things: { disaster: 'wreck' } },
  { name: 'a storm', grim: true, words: /\bhurricanes?|\btyphoons?|\bcyclones?|\btornado\w*|\b(?:tropical|winter|severe|snow) ?storms?/gi, things: { disaster: 'flood' }, sky: 'storm' },
  { name: 'an earthquake', grim: true, words: /\bearthquakes?|\baftershocks?|\bmagnitude\b/gi, things: { disaster: 'ruins' } },
  { name: 'an explosion or crash', grim: true, words: /\bexplo(?:sions?|d\w+)|\bcrash\w*|\bderail\w*|\bcollaps\w+|\bramm\w+|\baccidents?/gi, things: { disaster: 'ruins' } },
  { name: 'war or an attack', grim: true, words: /\b(?:air|drone )?strikes?\b|\bmissiles?|\bshell(?:ed|ing)\b|\bbomb\w*|\battack\w*|\btroops\b|\bmilit(?:ants?|ias?)\b|\bwar(?:planes?)?\b|\bgunm[ae]n|\bshoot\w*|\bhostages?|\bdrones?\b|\bclash\w*/gi, things: { disaster: 'burningHouse' }, helpers: [p('healer', 'kneel')] },
  { name: 'a death', grim: true, words: /\bdies\b|\bdied\b|\bdeaths?\b|\bdead\b|\bkill\w*|\bfuneral|\bobituar\w+|\bmurder\w*/gi, things: { disaster: 'graves' } },

  { name: 'a rocket or spaceflight', words: /\brockets?|\bspace(?:craft|flight|walk|ship|x)?\b|\bastronauts?|\bcosmonauts?|\bsatellites?|\bstarship|\bbooster|\blunar\b|\borbit\w*|\bnasa\b/gi, layout: 'crowd-and-object', sky: 'night', border: ['star', 'bird', 'star'],
    crowd: [p('scholar', 'wonder'), any('wonder'), any('cheer')], things: { object: ['rocket', 'watchtower'] } },
  { name: 'astronomy', words: /\btelescopes?|\bastronom\w+|\bcomets?|\basteroids?|\bgalax\w+|\bexoplanets?|\beclipse|\bmeteors?/gi, layout: 'crowd-and-object', sky: (t) => (/comet|meteor|asteroid/i.test(t) ? 'comet' : 'night'), border: ['star', 'bird'],
    crowd: [any('wonder'), any('watch')], things: { object: 'telescope' }, keeper: p('scholar', 'point') },
  { name: 'the end of a sickness', words: /\b\w+-free\b|\beradicat\w+|\bfree of\b|\bdeclares? .{0,40}\b(?:over|end)\b/gi, needs: /ebola|virus|disease|malaria|polio|outbreak|epidemic|infection/i, weight: 2.5, layout: 'crowd-and-object', sky: 'sun', border: ['sprig', 'bird'],
    crowd: [any('cheer'), any('dance'), any('cheer')], things: { object: 'bed' }, keeper: p('healer', 'bless') },
  { name: 'health and medicine', words: /\boutbreaks?|\bepidemic|\bvirus|\bvaccin\w+|\bdisease|\binfections?|\bhospitals?|\bhealth\b|\bdoctors?\b/gi, layout: 'crowd-and-object', border: ['sprig', 'bird'],
    crowd: [p('healer', 'bless', 'flask'), any('watch')], things: { object: 'bed' } },
  { name: 'stolen goods or hacking', words: /\bhack(?:ers?|ed|ing)?\b|\bcyber\w*|\bheists?|\brobber\w*|\bstolen\b|\btheft\w*|\bthie(?:f|ves)\b|\bransomware/gi, weight: 1.5, layout: 'crowd-and-object', sky: 'night', border: ['coin', 'lion'],
    crowd: [p('thief', 'march'), p('thief2', 'march', 'candle')], things: { object: 'chest' }, keeper: p('soldier', 'guard', 'spear') },
  { name: 'taking office', words: /\bsworn in\b|\bappoint\w*|\btakes? office|\binaugurat\w+|\bconfirm(?:s|ed) .{0,60}\bas\b|\bsucceed(?:s|ed|ing)?\b|\bbecomes? .{0,50}\b(?:president|minister|leader|chief|secretary|king|queen|chair\w*)|\bnam(?:es|ed) .{0,60}\bas\b/gi, weight: 1.6, layout: 'handover', sky: 'sun', border: ['lion', 'bird', 'sprig'],
    giver: p('elder', 'offer', 'key'), receiver: p('LEADER', 'receive'), witnesses: [any('cheer'), any('watch')], things: { place: 'hall' } },
  { name: 'leaving office', words: /\bresign\w*|\bsteps? down|\bousted\b|\bremoved from office|\bimpeach\w*|\bno.confidence/gi, weight: 1.2, layout: 'crowd-and-object', border: ['lion', 'sprig'],
    crowd: [p('LEADER', 'march')], things: { object: 'throne' }, keeper: p('soldier', 'guard', 'spear') },
  { name: 'an election or vote', words: /\belect(?:ion|ions|ed|s|oral)\b|\bvot(?:e|es|ed|ers?|ing)\b|\bballots?|\breferendum|\bpolls?\b|\bturnout\b/gi, layout: 'crowd-and-object', border: ['lion', 'bird', 'sprig'],
    crowd: [any('offer', 'scroll'), any('watch'), any('watch')], things: { object: 'urn' }, keeper: p('judge', 'watch') },
  { name: 'a court ruling', words: /\bcourts?\b|\bjudges?\b|\bruling\b|\brules? (?:that|against)|\bupholds?\b|\bappeal\w*|\btribunal|\bverdict|\bconvict\w*|\bsentenc\w+|\blawsuits?|\barrest\w*|\bdetain\w*|\bcorruption|\bindict\w*|\btrial\b/gi, weight: 1.1, layout: 'ruler-and-visitors', border: ['lion', 'sprig'],
    visitors: [any('argue'), any('refuse')], ruler: p('judge', 'enthroned', 'scroll'), things: { seat: 'scales' } },
  { name: 'a protest', words: /\bprotest\w*|\bdemonstrat(?:ors?|ions?)|\brall(?:y|ies)\b|\bmarch(?:es|ed|ing)\b|\bgeneral strike|\bworkers.{0,30}strike/gi, weight: 1.3, layout: 'two-sides', border: ['lion', 'bird'],
    left: [any('proclaim', 'scroll'), any('holdUp', 'banner'), any('refuse')], right: [p('soldier', 'guard', 'shield')], things: { seat: 'hall' } },
  { name: 'a ban or closure', words: /\bban(?:s|ned|ning)?\b|\bforbid\w*|\bprohibit\w*|\boutlaw\w*|\bclos(?:es|ed|ure)\b|\bshut(?:s|down| down)\b|\bsuspend\w*|\bblock(?:s|ed)\b/gi, layout: 'crowd-and-object', swap: 'object', border: ['lion', 'sprig'],
    crowd: [any('refuse'), any('slump')], things: { object: 'door' }, keeper: p('soldier', 'guard', 'key') },
  { name: 'a new law', words: /\blaws?\b|\blegislat\w+|\bbills?\b|\bparliament\w*|\bcongress\b|\bsenate\b|\bdecrees?|\bregulations?|\bpass(?:es|ed)\b|\border(?:s|ed)\b|\bapprov\w+|\bamend\w*|\bsigns?\b/gi, layout: 'ruler-and-visitors', sky: 'sun', border: ['lion', 'bird', 'sprig'],
    visitors: [any('bow'), any('watch')], ruler: p('RULER', 'enthroned', 'scroll'), things: { seat: 'proclamation' } },
  { name: 'a treaty or talks', words: /\bagree(?:s|d|ment|ments)?\b|\btreat(?:y|ies)\b|\btruce\b|\bceasefire|\baccords?\b|\bpact\b|\bsummit\b|\btalks\b|\bnegotiat\w+|\bpeace\b|\bdeal\b/gi, weight: 1.2, layout: 'two-sides', border: ['bird', 'sprig', 'lion'],
    left: [any('watch'), p('RULER', 'offer', 'scroll')], right: [p('elder', 'receive'), any('watch')], things: { between: 'table' } },
  { name: 'a sporting contest', words: /\bchampion\w*|\bcups?\b|\bleague\b|\bmatch(?:es)?\b|\bfinals?\b|\bfootball|\bsoccer|\bbasketball|\bbaseball|\bhockey|\brugby|\bcricket|\btennis|\bgoals?\b|\bdefeat\w*|\bbeats?\b|\bteams?\b|\bNBA\b|\bNFL\b|\bFIFA\b/gi, only: /sport/i, needs: /\bwins?\b|\bwon\b|\bdefeat|\bbeats?\b|\bchampions?\b|\bvictor|\bgoals?\b/i, weight: 1.4, layout: 'two-sides', border: ['ball', 'sprig', 'bird'],
    left: [p('bluePlayer2', 'cheer'), p('bluePlayer', 'lift', 'cup')], right: [p('redPlayer', 'slump'), p('redPlayer2', 'slump')], things: { between: (t) => (/basketball|\bNBA\b/i.test(t) ? 'hoop' : 'ball') } },
  { name: 'sporting news', words: /\bleague\b|\bfootball|\bsoccer|\bbasketball|\bbaseball|\bhockey|\brugby|\bcricket|\btennis|\bteams?\b|\bplayers?\b|\bcoach\b|\bstadiums?/gi, only: /sport/i, weight: 1.2, layout: 'crowd-and-object', border: ['ball', 'sprig', 'bird'],
    crowd: [p('bluePlayer', 'cheer'), any('cheer'), any('watch')], things: { object: (t) => (/basketball|\bNBA\b/i.test(t) ? 'hoop' : 'standard') } },
  { name: 'a race or games', words: /\bmarathon|\bolympic\w*|\brac(?:e|es|ing)\b|\bmedals?\b|\bsprint\w*|\bgrand prix|\bskiing|\bcycling|\bworld record/gi, only: /sport/i, weight: 1.4, layout: 'journey', sky: 'sun', border: ['ball', 'bird'],
    travellers: [p('runner', 'run'), p('runner2', 'run')], things: { goal: 'standard' } },
  { name: 'film, music or theatre', words: /\bfilms?\b|\bmovies?\b|\bbox office|\btheat(?:re|er)s?\b|\bcinemas?|\balbums?\b|\bmusic\w*|\bsongs?\b|\bsing(?:s|er|ers|ing)\b|\bactors?\b|\bactress|\bfestival|\bconcerts?|\bopera\b|\bballet/gi, weight: 1.1, layout: 'crowd-and-object', border: ['star', 'bird'],
    crowd: [any('cheer'), any('dance'), any('dance')], things: { object: 'stage' } },
  { name: 'a prize', words: /\bprizes?\b|\bawards?\b|\bawarded\b|\bnobel\b|\boscars?\b|\bhonou?r(?:s|ed)\b|\bgrant(?:s|ed)\b/gi, weight: 1.2, layout: 'handover', swap: 'place', border: ['star', 'bird', 'sprig'],
    giver: p('RULER', 'offer', 'cup'), receiver: p('LEADER', 'receive'), witnesses: [any('cheer'), any('cheer')], things: { place: 'stage' } },
  { name: 'a market collapse', words: /\bstock (?:markets?|exchanges?)|\bshares? (?:fall|plunge|collapse)\w*|\brecession|\bbankrupt\w*|\bbanks?\b|\bcurrency\b|\binflation/gi, layout: 'crowd-and-object', border: ['coin', 'lion'],
    crowd: [p('merchant', 'slump'), any('refuse')], things: { object: 'countingHouse' } },
  { name: 'money given', words: /\bfunding\b|\baid\b|\bdonat\w+|\bloans?\b|\bbudget\b|\bmillion\b|\bbillion\b|\bpays?\b/gi, layout: 'handover', border: ['coin', 'bird'],
    giver: p('merchant', 'offer', 'purse'), receiver: p('elder', 'receive'), witnesses: [any('watch')], things: { place: 'chest' } },
  { name: 'trade', words: /\btariffs?|\btrade\b|\bexports?|\bimports?\b|\bsanctions?|\bgoods\b/gi, layout: 'two-sides', border: ['coin', 'sprig'],
    left: [p('merchant', 'offer', 'purse'), any('watch')], right: [p('RULER', 'argue')], things: { between: 'cart' } },
  { name: 'power failing', words: /\bblackouts?|\bpower (?:grid|cuts?|outages?)|\belectricity/gi, weight: 1.5, layout: 'crowd-and-object', sky: 'night', border: ['star', 'bird'],
    crowd: [any('holdUp', 'candle'), any('holdUp', 'candle'), any('wonder')], things: { object: 'wheel' } },
  { name: 'a volcano', words: /\bvolcan\w+|\berupt\w*|\blava\b/gi, weight: 1.6, layout: 'crowd-and-object', border: ['bird', 'sprig'], crowd: [any('wonder'), any('refuse')], things: { object: 'volcano' } },
  { name: 'digging or mining', words: /\bmin(?:e|es|ing|ers?)\b|\barchaeolog\w+|\bexcavat\w+|\bunearth\w*|\bfossils?/gi, layout: 'crowd-and-object', swap: 'object', border: ['bird', 'sprig'], crowd: [p('builder', 'work', 'hammer'), any('watch')], things: { object: 'mountain' } },
  { name: 'building or opening', words: /\bopens?\b|\bopened\b|\bopening\b|\bbuil(?:t|ds?|dings?)\b|\bconstruct\w*|\bbridges?\b|\bunveil\w*|\brestor\w+/gi, weight: 0.8, layout: 'crowd-and-object', sky: 'sun', swap: 'object', border: ['bird', 'sprig'],
    crowd: [p('builder', 'work', 'hammer'), any('cheer'), any('watch')], things: { object: 'hall' } },
  { name: 'science', words: /\bscientists?|\bresearch\w*|\bstud(?:y|ies)\b|\bspecies\b|\bdiscover\w*|\bphysic\w+|\bchemi(?:st|stry)|\bartificial intelligence|\bdinosaur/gi, layout: 'crowd-and-object', swap: 'object', border: ['star', 'sprig'],
    crowd: [p('scholar', 'point'), any('wonder')], things: { object: 'books' } },
  { name: 'faith', words: /\bpope\b|\bchurch\w*|\bcathedral|\barchbishop|\bcardinals?\b|\bpilgrim\w*/gi, layout: 'crowd-and-object', border: ['bird', 'sprig'], crowd: [any('kneel'), any('bow')], things: { object: 'church' }, keeper: p('elder', 'bless') },
  { name: 'a journey or visit', words: /\bvisits?\b|\barriv\w+|\btravel\w*|\bexpedition|\bvoyage|\bmigrants?|\brefugees?|\bborder\b|\breturns?\b/gi, layout: 'journey', border: ['bird', 'fish'],
    travellers: [any('march', 'banner'), any('march')], things: { goal: 'castle' } },
];
const PLAIN = { name: 'news being read out', layout: 'crowd-and-object', swap: 'object', border: ['bird', 'sprig'], crowd: [p('messenger', 'proclaim', 'scroll'), any('watch'), any('watch')], things: { object: 'hall' } };

// Things worth showing if they are mentioned, the most telling first.
const SIGHTS = [
  ['whale', /\bwhales?\b/i], ['statue', /\bstatues?\b|\bsculptures?\b/i], ['volcano', /\bvolcano/i], ['gameboard', /\bvideo ?games?\b|\bgrand theft auto\b/i], ['windmill', /\bwind (?:farms?|power|turbines?)|\brenewable/i],
  ['bridge', /\bbridges?\b/i], ['church', /\bcathedral|\bchurch|\bmosque|\btemple/i], ['ironBird', /\baeroplanes?|\bairplanes?|\baircraft|\bairlines?|\bairports?|\bflights?\b|\bjets?\b/i], ['ship', /\bships?\b|\bferr(?:y|ies)|\bnaval\b|\bnavy\b|\bvessels?\b/i],
  ['rocket', /\brockets?\b/i], ['telescope', /\btelescope/i], ['horse', /\bhorses?\b/i], ['cow', /\bcows?\b|\bcattle\b|\bbeef\b|\bdairy\b/i], ['sheep', /\bsheep\b|\bwool\b/i], ['wheat', /\bwheat\b|\bgrain\b|\bharvest|\bfarm(?:s|ing|ers?)\b/i],
  ['barrels', /\boil\b|\bpetrol|\bwine\b|\bbeer\b/i], ['books', /\bbooks?\b|\bnovels?\b|\bschools?\b|\buniversit|\blibrar/i], ['countingHouse', /\bbanks?\b/i], ['castle', /\bcastle|\bpalace/i], ['globe', /\bunited nations\b|\bglobal\b|\bworld's\b/i],
  ['mountain', /\bmountains?\b|\bmines?\b|\bmining\b/i], ['wheel', /\bpower (?:grid|plant|station)|\bfactor(?:y|ies)/i], ['tent', /\bcircus|\bcamps?\b/i], ['bell', /\bbells?\b/i], ['tree', /\bforests?\b|\btrees?\b|\bclimate\b/i],
];
const TOWNSFOLK = ['man1', 'woman1', 'man2', 'woman2', 'man3', 'youth', 'farmer', 'merchant', 'sailor', 'elder2', 'scholar', 'widow2'];
const MOURNERS = [['widow', 'weep'], ['man3', 'mourn'], ['woman2', 'comfort']];

const numberFor = (words) => [...words].reduce((n, ch) => Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
const count = (text, pattern) => new Set([...text.matchAll(pattern)].map((m) => m[0].toLowerCase()));

/** Which kind of story this is, and the words that gave it away. */
function kindOf(item, head, body) {
  const grim = mustHold({ category: item.category ?? '', text: '' }) !== null;
  let best = { kind: PLAIN, score: 0, words: [] };
  for (const kind of KINDS) {
    if (kind.only && !kind.only.test(item.category ?? '')) continue;
    const near = count(item.text, kind.words), top = count(head, kind.words), far = count(body, kind.words);
    if (!near.size && (kind.grim || !top.size)) continue; // the article alone can wander off the subject
    if (kind.needs && !kind.needs.test(`${item.text} ${head}`)) continue;
    const score = (near.size * 3 + top.size * 2 + Math.min(far.size, 3) * 0.3) * (kind.weight ?? 1) * (kind.grim ? (grim ? 4 : 1.3) : grim ? 0.5 : 1);
    if (score > best.score) best = { kind, score, words: [...new Set([...near, ...top])] };
  }
  // Filed under wars or disasters, with no word that says which: still sober, never a cheerful scene.
  if (grim && !best.kind.grim) best = { ...best, kind: { name: 'something grim', grim: true, things: { disaster: /war|attack|conflict/i.test(item.category) ? 'watchtower' : 'ruins' } } };
  return best;
}

/** Turns a kind of story into a full draft for this one. */
function draftFor(kind, item, text, sight, woman, says, seen) {
  const n = numberFor(item.id ?? item.text);
  if (kind.grim) {
    const mourners = MOURNERS.slice(0, 2 + (n % 2)).map(([who, doing]) => ({ part: 'mourners', ...p(who, doing) }));
    return { ...says, layout: 'disaster-and-mourners', people: [...(kind.helpers ?? []).map((e) => ({ part: 'helpers', ...e })), ...mourners], things: [{ part: 'disaster', name: kind.things.disaster }], sky: kind.sky ?? 'none', border: ['sprig'] };
  }
  let next = n;
  const taken = new Set(), people = [], things = [];
  const cast = (entry) => {
    let { who } = entry;
    if (who === 'RULER') who = woman ? 'queen' : 'king';
    else if (who === 'LEADER') who = woman ? 'lady' : 'man1';
    else if (who === 'any') { while (taken.has(TOWNSFOLK[next % TOWNSFOLK.length])) next++; who = TOWNSFOLK[next % TOWNSFOLK.length]; next += 5; }
    taken.add(who);
    return { ...entry, who };
  };
  for (const [part, [sort]] of Object.entries(ARRANGEMENTS[kind.layout].parts)) {
    if (sort === 'people') for (const e of [].concat(kind[part] ?? [])) people.push({ part, ...cast(e) });
    else {
      let names = kind.things[part];
      if (typeof names === 'function') names = names(text);
      if (kind.swap === part && sight) { names = sight; seen.push(sight); }
      for (const name of [].concat(names ?? [])) things.push({ part, name });
    }
  }
  return { ...says, layout: kind.layout, people, things, sky: typeof kind.sky === 'function' ? kind.sky(text) : kind.sky ?? 'none', border: kind.border };
}

// ---- The caption ----
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const inWords = (n) => (n < 20 ? ONES[n] : n < 100 ? `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim() : `${ONES[Math.floor(n / 100)]} hundred ${inWords(n % 100)}`.trim());

/** Numbers too big or too exact to stitch become words, rounded down and saying so. */
function plainNumbers(s) {
  const money = (sign) => ({ '€': ' euros', '£': ' pounds', $: ' dollars' }[sign?.at(-1)] ?? '');
  return s.replace(/((?:US|A|C|NZ)?[$€£])?(\d[\d,]*)(\.\d+)?(%)?(?:\s(thousand|million|billion|trillion)\b)?/g, (_, sign, whole, part, percent, unit) => {
    const n = Number(whole.replaceAll(',', '')), exact = !part || !Number(part.slice(1));
    const tail = `${percent ? ' in the hundred' : ''}${money(sign)}`;
    if (unit) return n < 1 ? `under one ${unit}${tail}` : `${exact ? '' : 'over '}${n < 1000 ? inWords(n) : 'many'} ${unit}${tail}`;
    if (n >= 1 && n <= 3999) return `${exact ? '' : 'over '}${n}${tail}`;
    if (n < 1) return `${exact ? 'no' : 'under one'}${tail}`;
    const [size, name] = n >= 1e9 ? [1e9, 'billion'] : n >= 1e6 ? [1e6, 'million'] : [1000, 'thousand'];
    return `${n % size ? 'over ' : ''}${n / size < 1000 ? inWords(Math.floor(n / size)) : 'many'} ${name}${tail}`;
  });
}

const DANGLING = /[\s,:;]+(?:a|an|the|and|or|but|of|to|in|on|at|by|for|from|with|as|its|their|his|her|that|who|which|is|are|was|were|be|has|have|will|after|over|under|into|against|between|during|amid|than|more|near|per|over|under|some|former|all|not|no|\d+|affecting|including|conducted|launched)$/i;

const ORDINARY = new RegExp(`^(?:${[...ONES, ...TENS].filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('|')}|The|A|An|At|In|On|After|Around|About|Nearly|Almost|Several|Many|Some|Over|More|Dozens|Hundreds|Thousands|Millions|Former|President|Prime|People|Voters|Members|Officials|Authorities|Police|Scientists|Researchers|Protesters|Demonstrators|Rescuers|Firefighters|Rebels|Militants|Gunmen|Security|Health|Local|Tropical|Heavy|Archaeologists|Astronomers|Workers|Farmers|Students)\\b`);
const RANKS = /(?:former )?(?:(?:United States|\p{Lu}\p{L}+) )?(?:(?:vice |deputy )?(?:president|prime minister|premier|chancellor)|(?:foreign|finance|defen[cs]e|interior|health) minister|senator|governor) (?=\p{Lu}\p{L}+ \p{Lu})/gu;

/** A first sentence for the scene, cut down from Wikipedia's own. Rough on purpose: a person puts it right. */
export function captionDraft(text) {
  const full = sentencesOf(text)[0] ?? text;
  let s = full
    .replace(/\([^()]*\)/g, ' ').replace(/\[[^[\]]*\]/g, ' ')
    .replace(/[“”"«»„]/g, '').replace(/[‘’`]/g, "'").replace(/\bU\.S\./g, 'US').replace(/\bU\.K\./g, 'UK').replace(/\bU\.N\./g, 'UN')
    .replace(/&/g, ' and ').replace(/(\d)\s?[–—-]\s?(\d)/g, '$1 to $2').replace(/\s[–—]\s/g, ': ').replace(/[–—]/g, ' ');
  s = plainNumbers(s).replace(/\b(an?) ((?:over )?(?:[a-z]+ ){1,5})(dollar|euro|pound)s\b/g, '$1 $2$3').normalize('NFC').replace(/[^\p{Script=Latin}\p{M}\d\s,:;.'’-]/gu, ' ').replace(/\s+/g, ' ').replace(/\s+([,:;.])/g, '$1').replace(/[.\s,:;]+$/, '').trim();
  if (ORDINARY.test(s)) s = s[0].toLowerCase() + s.slice(1);
  let says = `Here ${s}`;
  const fits = (t) => t.length < LONGEST; // leaves room for the full stop
  if (!fits(says)) says = says.replace(/, (?:who|which|whose|where|including|the first|succeeding|making|marking|killing|causing)\b[^,;]*(?=[,;]|$)/gi, '');
  let unsaid = false, cut = false;
  if (!fits(says)) { // first lose who said it, then titles, and only then the end of the sentence
    const shorter = says.replace(/,? according to [^,.;]+(?=[,.;]|$)/gi, '');
    unsaid = shorter !== says; says = shorter;
  }
  if (!fits(says)) says = says.replace(RANKS, '');
  if (!fits(says)) {
    cut = true;
    // Stop where the sentence can best be stopped: at a comma, or before a word that starts a new part.
    const stops = [...says.matchAll(/[,:;] | (?<!sworn )(?=(?:after|before|following|while|because|due to|despite|amid|when|until|during|over|with|for|in|on|by|near|under)\s)/g)].map((m) => m.index).filter((i) => i >= 32 && i < LONGEST - 1);
    says = says.slice(0, stops.at(-1) ?? says.lastIndexOf(' ', LONGEST - 2));
  }
  while (DANGLING.test(says)) says = says.replace(DANGLING, '');
  says = says.replace(/[\s,:;.]+$/, '');
  return { says: `${says}.`, cut, unsaid };
}

// ---- Who, where and how many ----
const NOT_NAMES = /^(?:The|A|An|In|On|At|It|He|She|They|This|That|These|Those|But|And|For|From|After|Before|When|While|As|If|By|With|More|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Here|There|His|Her|Their|Its|One|Some|Many|Most|All|According|However|Meanwhile|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Reuters|President|Minister|Prime|Governor|PM|Former|Senator|Read|What|Why|How|Who|Mr|Mrs|Ms|Dr)$/;
const GROUPS = /\b(?:Party|Ministry|Court|Council|Congress|Parliament|Senate|Agency|Department|Company|Corporation|University|League|Cup|Bank|Union|Nations|Army|Navy|Force|Guard|Commission|Committee|Association|Organi[sz]ation|Institute|Times|News|Post|Street|River|Sea|Ocean|Strait|Island|Islands|Mountain|City|Province|County|State|States|House|Office|Agreement|Act|War|Games|Airport|Airlines|Group|Fund|Assembly|Government|Republic|Federation|Museum|Hospital|Centre|Center|Governorate|Administration|Exchange|Service|Democratic|National|International|Federal|Supreme|World|General|East|West|North|South|Middle|New|Las|Los|San|United|Super|Air|District|Upazila|Terminal|Directorate|SpaceX|Starship|Flight|Station|Route|Plant|Tower|Bay|Boca|Valley|Lake|Park|Town|Village|Region|Zone|Area|Movement|Authority|Police|Command|Department|Championship|Prize|Bani|Festival)\b/;
function peopleIn(text) {
  const tally = new Map();
  for (const [name] of text.matchAll(/\p{Lu}[\p{L}'’-]+(?:\s(?:(?:al|bin|de|da|van|von|del|di|el)\s|al-)?\p{Lu}[\p{L}'’-]+){1,3}/gu)) {
    const parts = name.replace(/['’]s\b/g, '').split(' ');
    while (parts.length && (NOT_NAMES.test(parts[0]) || isPlaceWord(parts[0]))) parts.shift();
    const clean = parts.join(' ');
    if (parts.length < 2 || parts.length > 4 || GROUPS.test(clean) || parts.some((w) => isPlaceWord(w) || NOT_NAMES.test(w)) || placesIn(clean).length) continue;
    tally.set(clean, (tally.get(clean) ?? 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1]).map(([name]) => name).slice(0, 6);
}
const NUMBER = /(?<![\p{L}\d–—./-])(?:(?:US|A|C)?[$€£])?\d(?:[\d,.]*\d)?%?(?:\s(?:thousand|million|billion|trillion))?(?:[\s-](?!(?:are|and|have|has|were|was|more|near|after|others?|with|that|from|into|this|when|for|the)\b)\p{L}{3,})?/gu;
const numbersIn = (text) => [...new Set([...text.matchAll(NUMBER)].map((m) => m[0].trim()).filter((s) => !/^(?:19|20)\d\d\b/.test(s) && /\p{L}|[%$€£]/u.test(s)))].slice(0, 6);

const COMMON = new Set('about after again against also been before being between could during first from have here into more most other over said says some such than that their them then there these they this those through under until were what when where which while will with would year years'.split(' '));
const telling = (text) => new Set((text.toLowerCase().match(/\p{L}{4,}/gu) ?? []).filter((w) => !COMMON.has(w)));

/** The article's sentences that are most about this story, in the order they were written. */
function gistOf(item, article) {
  const about = telling(`${item.text} ${article.title}`);
  return article.sentences.slice(0, 30).map((s, i) => ({ s, i, score: [...telling(s)].filter((w) => about.has(w)).length - i * 0.15 }))
    .filter(({ s, score }) => score > 0.5 && s.length > 30).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.i - b.i).map(({ s }) => (s.length > 320 ? `${s.slice(0, 319)}…` : s));
}

/** Puts drawings from packs into a draft when the story mentions their keywords. */
function usePacked(draft, text) {
  const found = packedFor(text), grim = draft.layout === 'disaster-and-mourners', used = [];
  const thing = found.find((f) => f.kind === 'things' && (!grim || f.piece.sober));
  if (thing) {
    const [part] = Object.entries(ARRANGEMENTS[draft.layout].parts).find(([, [sort]]) => sort === 'things');
    draft.things = [{ part, name: thing.name }, ...draft.things.filter((t) => t.part !== part)]; used.push(thing);
  }
  const person = found.find((f) => f.kind === 'people');
  if (person && !grim) { draft.people[0] = { ...draft.people[0], who: person.name }; used.push(person); }
  const carried = found.find((f) => f.kind === 'carried'), hand = draft.people.find((e) => !e.carrying && !['cheer', 'weep', 'mourn'].includes(e.doing));
  if (carried && hand && !grim) { hand.carrying = carried.name; hand.doing = 'holdUp'; used.push(carried); }
  return used.map((f) => f.word.toLowerCase());
}

/** Everything the management screen shows about a story before it is drawn. `article` may be null. */
export function skim(item, article = null) {
  const head = article ? `${article.title}. ${article.summary}` : '';
  const gist = article ? gistOf(item, article) : [], near = `${item.text} ${head} ${gist.join(' ')}`;
  const { kind, words, score } = kindOf(item, head, article ? article.sentences.slice(0, 20).join(' ') : '');
  const pronouns = `${item.text} ${head} ${(article?.sentences ?? []).join(' ')}`;
  // Only the story's own words decide this. A name says nothing about it.
  const woman = (pronouns.match(/\b(?:she|her|hers|queen|actress|first woman|first female)\b/gi) ?? []).length > (pronouns.match(/\b(?:he|his|him|king|actor)\b/gi) ?? []).length;
  const sight = SIGHTS.find(([, pattern]) => pattern.test(item.text))?.[0] ?? SIGHTS.find(([, pattern]) => pattern.test(head))?.[0];
  const { says, cut, unsaid } = captionDraft(item.text), places = placesIn(near), people = peopleIn(near), seen = [];

  const kept = (list) => list.filter((w) => says.includes(w));
  const teal = kept(placesIn(says).map((q) => q.word)).slice(0, 1), whole = says.toLowerCase();
  const red = (kept(people).slice(0, 1)[0] ?? words.find((w) => whole.includes(w) && !/illion$/.test(w) && !teal.some((t) => t.toLowerCase().includes(w)))) || null;
  const caption = { says, red: red ? [red] : [], teal };

  const notes = [];
  let draft = draftFor(kind, item, `${item.text} ${head}`, sight, woman, caption, seen);
  const fromPacks = usePacked(draft, item.text);
  if (kind === PLAIN && !fromPacks.length) notes.push('No keyword gave this story away, so the scene is only a messenger reading the news. It needs your eye.');
  else if (score < 4 && !fromPacks.length) notes.push('Only a weak match, so check that the scene suits the story.');
  if (cut) notes.push('The sentence was too long to stitch and was cut short. Check that it still says what happened.');
  if (unsaid) notes.push('To save room the caption leaves out who said this. If it is only a claim, say whose.');
  try { compose(draft); } catch (e) {
    notes.push(`The draft caption could not be stitched, so write your own. ${e.message}`);
    draft = { ...draft, says: 'Here is news.', red: [], teal: [] };
  }
  const extra = article && !mustHold(item) ? mustHold({ category: '', text: near }) : null;
  if (extra) notes.push(`The article is grimmer than Wikipedia's line about it. ${extra}`);
  return {
    kind: kind.name, words: [...new Set([...words, ...fromPacks, ...seen.map((s) => SIGHTS.find(([n]) => n === s)[1].exec(near)?.[0].toLowerCase()).filter(Boolean)])], notes,
    gaps: gapsIn(item.text), gist, names: people, places: places.map((q) => q.name).slice(0, 6), numbers: numbersIn(near), region: places[0]?.code ?? 'World', draft,
  };
}
