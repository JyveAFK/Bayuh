// Countries by their two-letter code, with the other words the news uses for them.
const LIST = `AE United Arab Emirates|UAE|Emirati;AF Afghanistan|Afghan;AL Albania|Albanian;AM Armenia|Armenian;AO Angola|Angolan;AR Argentina|Argentine|Argentinian;AT Austria|Austrian;AU Australia|Australian;AZ Azerbaijan|Azerbaijani;
BA Bosnia|Bosnian;BD Bangladesh|Bangladeshi;BE Belgium|Belgian;BF Burkina Faso|Burkinabe;BG Bulgaria|Bulgarian;BH Bahrain|Bahraini;BI Burundi|Burundian;BJ Benin|Beninese;BO Bolivia|Bolivian;BR Brazil|Brazilian;BW Botswana;BY Belarus|Belarusian;
CA Canada|Canadian;CD Democratic Republic of the Congo|DR Congo|Congolese;CF Central African Republic;CH Switzerland|Swiss;CI Ivory Coast|Ivorian;CL Chile|Chilean;CM Cameroon|Cameroonian;CN China|Chinese;CO Colombia|Colombian;CR Costa Rica|Costa Rican;CU Cuba|Cuban;CY Cyprus|Cypriot;CZ Czech Republic|Czechia|Czech;
DE Germany|German;DK Denmark|Danish;DO Dominican Republic|Dominican;DZ Algeria|Algerian;EC Ecuador|Ecuadorian;EE Estonia|Estonian;EG Egypt|Egyptian;ER Eritrea|Eritrean;ES Spain|Spanish;ET Ethiopia|Ethiopian;FI Finland|Finnish;FJ Fiji|Fijian;FR France|French;
GA Gabon|Gabonese;GB United Kingdom|Britain|British|England|English|Scotland|Scottish|Wales|Welsh|UK;GE Georgia|Georgian;GH Ghana|Ghanaian;GI Gibraltar;GL Greenland|Greenlandic;GN Guinea|Guinean;GR Greece|Greek;GT Guatemala|Guatemalan;GY Guyana|Guyanese;
HK Hong Kong;HN Honduras|Honduran;HR Croatia|Croatian;HT Haiti|Haitian;HU Hungary|Hungarian;ID Indonesia|Indonesian;IE Ireland|Irish;IL Israel|Israeli;IN India|Indian;IQ Iraq|Iraqi;IR Iran|Iranian;IS Iceland|Icelandic;IT Italy|Italian;
JM Jamaica|Jamaican;JO Jordan|Jordanian;JP Japan|Japanese;KE Kenya|Kenyan;KG Kyrgyzstan|Kyrgyz;KH Cambodia|Cambodian;KP North Korea|North Korean;KR South Korea|South Korean;KW Kuwait|Kuwaiti;KZ Kazakhstan|Kazakh;LA Laos|Laotian;LB Lebanon|Lebanese;LK Sri Lanka|Sri Lankan;LR Liberia|Liberian;LT Lithuania|Lithuanian;LU Luxembourg;LV Latvia|Latvian;LY Libya|Libyan;
MA Morocco|Moroccan;MD Moldova|Moldovan;ME Montenegro|Montenegrin;MG Madagascar|Malagasy;MK North Macedonia|Macedonian;ML Mali|Malian;MM Myanmar|Burmese;MN Mongolia|Mongolian;MT Malta|Maltese;MV Maldives|Maldivian;MW Malawi|Malawian;MX Mexico|Mexican;MY Malaysia|Malaysian;MZ Mozambique|Mozambican;
NA Namibia|Namibian;NE Niger|Nigerien;NG Nigeria|Nigerian;NI Nicaragua|Nicaraguan;NL Netherlands|Dutch;NO Norway|Norwegian;NP Nepal|Nepali|Nepalese;NZ New Zealand;OM Oman|Omani;PA Panama|Panamanian;PE Peru|Peruvian;PG Papua New Guinea;PH Philippines|Philippine|Filipino;PK Pakistan|Pakistani;PL Poland|Polish;PS Palestine|Palestinian|Palestinians|Gaza|West Bank;PT Portugal|Portuguese;PY Paraguay|Paraguayan;QA Qatar|Qatari;
RO Romania|Romanian;RS Serbia|Serbian;RU Russia|Russian;RW Rwanda|Rwandan;SA Saudi Arabia|Saudi;SD Sudan|Sudanese;SE Sweden|Swedish;SG Singapore|Singaporean;SI Slovenia|Slovenian;SK Slovakia|Slovak;SL Sierra Leone;SN Senegal|Senegalese;SO Somalia|Somali;SS South Sudan|South Sudanese;SV El Salvador|Salvadoran;SY Syria|Syrian;
TD Chad|Chadian;TG Togo|Togolese;TH Thailand|Thai;TJ Tajikistan|Tajik;TM Turkmenistan|Turkmen;TN Tunisia|Tunisian;TR Turkey|Türkiye|Turkish;TT Trinidad and Tobago;TW Taiwan|Taiwanese;TZ Tanzania|Tanzanian;UA Ukraine|Ukrainian;UG Uganda|Ugandan;US United States|U.S.|USA|US|American;UY Uruguay|Uruguayan;UZ Uzbekistan|Uzbek;VA Vatican City|Vatican|Holy See;VE Venezuela|Venezuelan;VN Vietnam|Vietnamese;XK Kosovo|Kosovar;YE Yemen|Yemeni;ZA South Africa|South African;ZM Zambia|Zambian;ZW Zimbabwe|Zimbabwean`;

export const COUNTRIES = {}; // code to name
const CODES = new Map(); // any word for it to code
for (const entry of LIST.split(';')) {
  const code = entry.trim().slice(0, 2), words = entry.trim().slice(3).split('|');
  COUNTRIES[code] = words[0];
  for (const w of words) CODES.set(w, code);
}
const escaped = (w) => w.replaceAll('.', '\\.').replaceAll(' ', '\\s');
const ANY = new RegExp(`(?<![\\p{L}\\d.])(${[...CODES.keys()].sort((a, b) => b.length - a.length).map(escaped).join('|')})(?:'s|’s)?(?![\\p{L}\\d$])`, 'gu');

/** The countries named in a text, in order: [{ code, name, word }], where `word` is how the text put it. */
export function placesIn(text) {
  const out = [];
  for (const [, word] of text.matchAll(ANY)) {
    const code = CODES.get(word);
    if (code && !out.some((p) => p.code === code)) out.push({ code, name: COUNTRIES[code], word });
  }
  return out;
}
export const isPlaceWord = (word) => CODES.has(word);
