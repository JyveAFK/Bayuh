// News outlets whose word is enough on its own. A story from anywhere else is held.
// The name is looked up from the link's address, never taken from the page that gave it.
const OUTLETS = {
  'abc.net.au': 'ABC News', 'afp.com': 'AFP', 'aje.news': 'Al Jazeera', 'aljazeera.com': 'Al Jazeera', 'apnews.com': 'AP', 'axios.com': 'Axios',
  'bbc.co.uk': 'BBC News', 'bbc.com': 'BBC News', 'cbc.ca': 'CBC News', 'channelnewsasia.com': 'CNA', 'cnn.com': 'CNN', 'dw.com': 'DW',
  'euronews.com': 'Euronews', 'france24.com': 'France 24', 'nature.com': 'Nature', 'nhk.or.jp': 'NHK', 'npr.org': 'NPR', 'nytimes.com': 'The New York Times',
  'reuters.com': 'Reuters', 'rfi.fr': 'RFI', 'rnz.co.nz': 'RNZ', 'rte.ie': 'RTÉ', 'science.org': 'Science', 'space.com': 'Space.com',
  'straitstimes.com': 'The Straits Times', 'theguardian.com': 'The Guardian', 'thedailystar.net': 'The Daily Star (Bangladesh)', 'thehindu.com': 'The Hindu',
  'washingtonpost.com': 'The Washington Post', 'yle.fi': 'Yle',
};

export function outletFor(url) {
  let host;
  try { const u = new URL(url); if (u.protocol !== 'https:') return null; host = u.hostname; } catch { return null; }
  for (let h = host; h.includes('.'); h = h.slice(h.indexOf('.') + 1)) if (Object.hasOwn(OUTLETS, h)) return OUTLETS[h];
  return null;
}
