// The rules that do not depend on anyone's judgement, the AI's included.
// They can only make the tapestry more careful: nothing here can publish a story.
const ALWAYS_HELD = /armed conflict|attack|disaster|accident/i;

const GRIM = new RegExp(`\\b(${[
  'kill\\w*', 'dead', 'deadly', 'deaths?', 'die[sd]?', 'dying', 'fatal\\w*', 'casualt\\w+', 'corpses?', 'bod(?:y|ies)', 'injur\\w+', 'wound\\w*', 'murder\\w*', 'manslaughter', 'homicides?',
  'assassinat\\w+', 'execut(?:ed|es|ions?)', 'suicid\\w*', 'massacres?', 'genocid\\w*', 'war crimes?', 'terror\\w*', 'bomb\\w*', 'airstrikes?', 'missiles?', 'shell(?:ed|ing)', 'shoot\\w*', 'shot', 'gunm[ae]n',
  'stabb\\w+', 'attack(?:s|ed|er|ers)?', 'hostages?', 'kidnap\\w*', 'abduct\\w*', 'tortur\\w*', 'rap(?:e|es|ed|ist|ists)', 'sexual\\w*', 'abus\\w+', 'assault\\w*', 'traffick\\w+', 'child(?:ren)?', 'minors?', 'bab(?:y|ies)', 'infants?',
  'famine', 'starv\\w+', 'earthquakes?', 'floods?', 'flooding', 'landslides?', 'mudslides?', 'wildfires?', 'hurricanes?', 'typhoons?', 'cyclones?', 'crash\\w*', 'derail\\w*', 'explosions?', 'explod\\w+', 'missing',
  'arrest\\w*', 'convict\\w*', 'guilty', 'sentenc\\w+', 'indict\\w*', 'accus\\w+', 'alleg\\w+', 'charged', 'lawsuit', 'sued', 'impeach\\w*', 'coup',
].join('|')})\\b`, 'i');

/** Why a story must wait for a person, or null when these rules have no objection. */
export function mustHold(item) {
  if (ALWAYS_HELD.test(item.category)) return `It is filed under “${item.category}”.`;
  const word = GRIM.exec(item.text);
  return word ? `It mentions “${word[0].toLowerCase()}”.` : null;
}
