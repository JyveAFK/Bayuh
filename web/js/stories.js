// The panels, oldest first. `drawn` names a scene arranged by hand. `scene` describes one
// in words for the computer to lay out: note that it has no positions or sizes in it.
// Stories and links come from Wikipedia's current events pages for 17 to 23 December 2026.
export const STORIES = [
  {
    id: 'nigeria-blackout', date: '2026-12-17', region: 'NG', language: 'en',
    says: 'Here darkness fell on Nigeria: the great wheel stood still.',
    source: 'AP', url: 'https://apnews.com/article/nigeria-electricity-power-grid-collapse-blackout-622ef37ceca68c456f36c0c2e4c375ec',
    scene: {
      layout: 'crowd-and-object', sky: 'night', beasts: ['star', 'bird', 'sprig', 'lion'],
      caption: 'HERE *DARKNESS FELL ON ~NIGERIA : THE GREAT WHEEL STOOD STILL',
      crowd: [{ who: 'man3', doing: 'holdUp', with: 'candle' }, { who: 'widow2', doing: 'holdUp', with: 'candle' }, { who: 'messenger', doing: 'wonder' }],
      object: ['wheel'],
    },
  },
  {
    id: 'un-council', date: '2026-12-18', region: 'World', language: 'en',
    says: 'Here the Council cannot choose: so they seek a keeper for a while.',
    source: 'AP', url: 'https://apnews.com/article/un-secretary-general-caretaker-guterres-cb05abe0f85a96b4f96c03bd8e9c9361',
    scene: {
      layout: 'two-sides', beasts: ['lion', 'sprig', 'bird', 'sprig'],
      caption: 'HERE THE ~COUNCIL CANNOT CHOOSE : SO THEY SEEK A *KEEPER FOR A WHILE',
      left: [{ who: 'elder', doing: 'refuse' }, { who: 'elder2', doing: 'argue' }],
      between: ['table'],
      right: [{ who: 'man1', doing: 'argue' }, { who: 'elder', doing: 'refuse' }],
      seat: ['throne'],
    },
  },
  {
    id: 'mls-cup', date: '2026-12-18', region: 'CA', language: 'en',
    says: 'Here Vancouver wins the cup: one goal to none.',
    source: 'The Guardian', url: 'https://www.theguardian.com/football/2026/dec/18/mls-cup-vancovuer-whitecaps-new-england-revolution',
    scene: {
      layout: 'two-sides', beasts: ['ball', 'sprig', 'bird', 'sprig'],
      caption: 'HERE ~VANCOUVER WINS THE *CUP : ONE GOAL TO NONE',
      left: [{ who: 'bluePlayer2', doing: 'cheer' }, { who: 'bluePlayer', doing: 'lift', with: 'cup' }],
      between: ['ball'],
      right: [{ who: 'redPlayer', doing: 'slump' }, { who: 'redPlayer2', doing: 'slump' }],
    },
  },
  {
    id: 'puno-landslide', date: '2026-12-22', region: 'PE', language: 'en', drawn: 'puno',
    says: 'Here the mountain fell at Puno in Peru: and at least 23 people died: others are not yet found.',
    source: 'BBC News', url: 'https://www.bbc.com/news/articles/c8755641ylxeo',
  },
  {
    id: 'australia-cyberattacks', date: '2026-12-22', region: 'AU', language: 'en', drawn: 'cyber',
    says: 'Here thieves beyond the sea rob Australia: mostly for silver: and not for kings.',
    source: 'AFP', url: 'https://www.afp.com/en/australia-says-hacks-carried-out-opportunistic-criminals',
  },
  {
    id: 'starship-landing', date: '2026-12-22', region: 'US', language: 'en', drawn: 'starship',
    says: 'Here Starship falls from heaven: and its own tower catches it.',
    source: 'Space.com', url: 'https://www.space.com/news/live/spacex-starship-flight-16-live-updates-december-22-2026-starship-launch-double-landing-attempt',
  },
  {
    id: 'kenya-ebola-free', date: '2026-12-23', region: 'KE', language: 'en',
    says: 'Here Kenya is free of the sickness: after 42 days.',
    source: 'BBC News', url: 'https://www.bbc.com/news/articles/cqm22902kn23o',
    scene: {
      layout: 'crowd-and-object', beasts: ['sprig', 'bird', 'sprig', 'lion'],
      caption: 'HERE ~KENYA IS FREE OF THE *SICKNESS : AFTER XLII DAYS',
      crowd: [{ who: 'man2', doing: 'cheer' }, { who: 'widow', doing: 'cheer' }, { who: 'man3', doing: 'cheer' }],
      object: ['bed'], keeper: [{ who: 'healer', doing: 'bless' }],
    },
  },
  {
    id: 'un-pollard', date: '2026-12-23', region: 'World', language: 'en',
    says: 'Here Catherine Pollard takes the seat of the Nations: for two months.',
    source: 'Euronews', url: 'https://www.euronews.com/2026/12/23/un-appoints-catherine-pollard-as-interim-secretary-general',
    scene: {
      layout: 'ruler-and-visitors', beasts: ['bird', 'sprig', 'lion', 'sprig'],
      caption: 'HERE *CATHERINE *POLLARD TAKES THE SEAT OF THE ~NATIONS : FOR TWO MONTHS',
      visitors: [{ who: 'elder', doing: 'bow' }, { who: 'elder2', doing: 'bow' }, { who: 'man1', doing: 'bow' }],
      ruler: [{ who: 'lady', doing: 'welcome' }], seat: ['throne'],
    },
  },
];
