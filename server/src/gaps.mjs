// What the collection cannot draw yet. Each line is something a story may need, the words that
// say so, and the nearest thing there is to use meanwhile. A drawing pack with a matching keyword fills the gap.
import { packed } from '../../web/js/pack.js';

const WANTED = [
  // Vehicles
  ['submarine', /\bsubmarines?\b/i, 'ship'], ['helicopter', /\bhelicopters?\b/i, 'ironBird'], ['drone', /\bdrones?\b|\bunmanned aerial\b/i, 'ironBird'], ['tank', /\bbattle tanks?\b|\barmou?red vehicles?\b/i, 'cart'],
  ['train', /\btrains?\b(?! (?:to|for|in|as)\b)|\brailways?\b|\blocomotive/i, 'cart'], ['bus', /\bbus(?:es)?\b/i, 'cart'], ['car', /\bcars?\b|\bautomobiles?\b|\belectric vehicles?\b/i, 'cart'], ['lorry', /\btrucks?\b|\blorr(?:y|ies)\b/i, 'cart'],
  ['bicycle', /\bbicycles?\b|\bcyclists?\b|\btour de france\b/i, 'horse'], ['balloon', /\bballoons?\b/i, 'ironBird'], ['oil tanker', /\btankers?\b/i, 'ship'], ['space station', /\bspace station\b/i, 'rocket'], ['satellite', /\bsatellites?\b/i, 'rocket'],
  // Machines and buildings
  ['robot', /\brobots?\b|\bhumanoid\b/i, 'statue'], ['computer', /\bcomputers?\b|\bartificial intelligence\b|\bsoftware\b|\bdata cent(?:re|er)s?\b/i, 'books'], ['phone', /\b(?:smart|mobile )?phones?\b|\bsocial media\b/i, 'proclamation'], ['microchip', /\bmicrochips?\b|\bsemiconductors?\b/i, 'gameboard'],
  ['camera', /\bcameras?\b|\bphotograph(?:er|y)/i, 'telescope'], ['power station', /\bnuclear (?:power|plant|reactor)|\breactors?\b|\bpower (?:plants?|stations?)\b/i, 'wheel'], ['solar panels', /\bsolar (?:panels?|power|farms?)\b/i, 'windmill'], ['dam', /\bdams?\b/i, 'bridge'],
  ['factory', /\bfactor(?:y|ies)\b|\bchemical plant\b/i, 'countingHouse'], ['oil rig', /\boil rigs?\b|\boil platforms?\b/i, 'barrels'], ['pipeline', /\bpipelines?\b/i, 'barrels'], ['skyscraper', /\bskyscrapers?\b|\bhigh-rise\b|\btower blocks?\b/i, 'watchtower'], ['stadium', /\bstadiums?\b|\barenas?\b/i, 'stage'],
  ['lighthouse', /\blighthouses?\b/i, 'beacon'], ['mosque', /\bmosques?\b/i, 'church'], ['temple', /\btemples?\b|\bpagodas?\b/i, 'church'], ['pyramid', /\bpyramids?\b/i, 'mountain'], ['prison', /\bprisons?\b|\bjails?\b|\bimprison/i, 'door'], ['tunnel', /\btunnels?\b/i, 'door'],
  // Animals and nature
  ['elephant', /\belephants?\b/i, 'horse'], ['bear', /\bbears?\b(?! (?:the|a|in|on|witness)\b)|\bpandas?\b/i, 'cow'], ['wolf', /\bwol(?:f|ves)\b/i, 'sheep'], ['dog', /\bdogs?\b/i, 'sheep'], ['tiger', /\btigers?\b|\bleopards?\b/i, 'horse'], ['camel', /\bcamels?\b/i, 'horse'], ['shark', /\bsharks?\b/i, 'whale'], ['penguin', /\bpenguins?\b/i, 'sheep'],
  ['dinosaur', /\bdinosaurs?\b/i, 'whale'], ['bees', /\bbees?\b|\blocusts?\b/i, 'wheat'], ['iceberg', /\bicebergs?\b|\bice shel(?:f|ves)\b|\bglaciers?\b/i, 'mountain'], ['coral reef', /\bcoral\b/i, 'whale'], ['river', /\brivers?\b(?= (?:is|are|to|water|pollution))/i, 'bridge'], ['moon', /\blunar\b|\bon the moon\b/i, 'telescope'],
  // Science, arts and sport
  ['microscope', /\bmicroscopes?\b|\bbacteri|\bgenom|\bstem cells?\b/i, 'telescope'], ['syringe', /\bvaccin/i, 'bed'], ['painting', /\bpaintings?\b|\bartworks?\b|\bart gallery\b/i, 'statue'], ['musical instrument', /\bguitars?\b|\bpianos?\b|\bviolins?\b|\borchestra/i, 'stage'], ['chessboard', /\bchess\b/i, 'gameboard'], ['skis', /\bski(?:ing|ers?|s)?\b|\bsnowboard/i, 'mountain'], ['racing car', /\bformula (?:one|1)\b|\bgrand prix\b/i, 'cart'], ['tennis court', /\btennis\b/i, 'ball'], ['cricket bat', /\bcricket\b/i, 'ball'], ['hockey sticks', /\bhockey\b/i, 'ball'],
  // People
  ['astronaut', /\bastronauts?\b|\bcosmonauts?\b/i, 'scholar', 'people'], ['police officer', /\bpolice\b/i, 'soldier', 'people'], ['firefighter', /\bfirefighters?\b/i, 'builder', 'people'], ['pilot', /\bpilots?\b/i, 'sailor', 'people'], ['pope', /\bpope\b/i, 'elder2', 'people'], ['imam', /\bimams?\b|\bayatollah\b/i, 'elder', 'people'], ['robed monk', /\bmonks?\b/i, 'elder', 'people'],
  ['miner', /\bminers?\b/i, 'builder', 'people'], ['diver', /\bdivers?\b/i, 'sailor', 'people'], ['journalist', /\bjournalists?\b|\breporters?\b/i, 'messenger', 'people'], ['chef', /\bchefs?\b/i, 'farmer', 'people'],
];

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s');
/** A pattern that finds a pack's keyword in a text, on its own or with a plural s. */
export const keywordPattern = (keyword) => new RegExp(`(?<![\\p{L}\\d])${escaped(keyword)}(?:s|es)?(?![\\p{L}\\d])`, 'iu');
/** The drawings from packs whose keywords appear in a text: [{ kind, name, piece, word }]. */
export function packedFor(text) {
  return packed().flatMap(([kind, name, piece]) => {
    const word = piece.keywords.map((k) => keywordPattern(k).exec(text)?.[0]).find(Boolean);
    return word ? [{ kind, name, piece, word }] : [];
  });
}
/** What a story needs that cannot be drawn: [{ need, word, kind, use }], `use` being the nearest thing there is. */
export function gapsIn(text) {
  return WANTED.flatMap(([need, pattern, use, kind = 'things']) => {
    const word = pattern.exec(text)?.[0];
    const filled = () => packedFor(`${word} . ${need}`).some((f) => (f.kind === 'people') === (kind === 'people'));
    return word && !filled() ? [{ need, word: word.toLowerCase(), kind, use }] : [];
  });
}
