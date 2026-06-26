// ISO 3166-1 alpha-2 codes para flagcdn.com
// Chaves são os shortName exatos retornados pela football-data.org API
const COUNTRY_CODES: Record<string, string> = {
  // América do Sul
  Argentina: 'ar', Brazil: 'br', Uruguay: 'uy', Colombia: 'co',
  Ecuador: 'ec', Chile: 'cl', Paraguay: 'py', Venezuela: 've',
  Bolivia: 'bo', Peru: 'pe',
  // América do Norte / Central
  USA: 'us', Mexico: 'mx', Canada: 'ca', Honduras: 'hn',
  Jamaica: 'jm', Panama: 'pa', 'Costa Rica': 'cr', Haiti: 'ht',
  Guatemala: 'gt', 'El Salvador': 'sv', 'Trinidad & Tobago': 'tt',
  'Curaçao': 'cw', Cuba: 'cu', Nicaragua: 'ni',
  'Cape Verde': 'cv',
  // Europa — nações britânicas usam código de subdivisão
  France: 'fr', England: 'gb-eng', Germany: 'de', Spain: 'es',
  Portugal: 'pt', Netherlands: 'nl', Belgium: 'be', Croatia: 'hr',
  Denmark: 'dk', Switzerland: 'ch', Serbia: 'rs', Austria: 'at',
  Hungary: 'hu', Czechia: 'cz', Scotland: 'gb-sct', Poland: 'pl',
  Ukraine: 'ua', Turkey: 'tr', Romania: 'ro', Slovakia: 'sk',
  Slovenia: 'si', Albania: 'al', Wales: 'gb-wls', Greece: 'gr',
  Iceland: 'is', Norway: 'no', Finland: 'fi', Sweden: 'se',
  Ireland: 'ie', Montenegro: 'me', 'North Macedonia': 'mk',
  'Bosnia-H.': 'ba', 'Bosnia-Herzegovina': 'ba', Kosovo: 'xk', Georgia: 'ge',
  // África
  Morocco: 'ma', Senegal: 'sn', Nigeria: 'ng', Egypt: 'eg',
  Cameroon: 'cm', "Côte d'Ivoire": 'ci', 'Ivory Coast': 'ci',
  Ghana: 'gh', Algeria: 'dz', Tunisia: 'tn',
  'Congo DR': 'cd', 'DR Congo': 'cd', Congo: 'cg',
  'South Africa': 'za', Zambia: 'zm', Tanzania: 'tz', Mali: 'ml',
  Guinea: 'gn', Zimbabwe: 'zw', Uganda: 'ug', Comoros: 'km',
  Benin: 'bj', Angola: 'ao', Mozambique: 'mz', Gabon: 'ga',
  // Ásia
  Japan: 'jp', 'Korea Republic': 'kr', 'South Korea': 'kr',
  Australia: 'au', 'Saudi Arabia': 'sa',
  Iran: 'ir', Qatar: 'qa', Jordan: 'jo', Iraq: 'iq',
  Uzbekistan: 'uz', Oman: 'om', UAE: 'ae', 'China PR': 'cn',
  China: 'cn', Indonesia: 'id', Bahrain: 'bh', Palestine: 'ps',
  Thailand: 'th', Vietnam: 'vn', India: 'in',
  // Oceania
  'New Zealand': 'nz', Fiji: 'fj',
}

const PT_NAMES: Record<string, string> = {
  // América do Sul
  Brazil: 'Brasil', Uruguay: 'Uruguai', Colombia: 'Colômbia',
  Ecuador: 'Equador', Paraguay: 'Paraguai', Bolivia: 'Bolívia',
  // América do Norte / Central
  USA: 'EUA', Panama: 'Panamá', 'Trinidad & Tobago': 'Trinidad e Tobago',
  'Curaçao': 'Curaçao', 'Cape Verde': 'Cabo Verde',
  // Europa
  France: 'França', England: 'Inglaterra', Germany: 'Alemanha',
  Spain: 'Espanha', Netherlands: 'Holanda', Belgium: 'Bélgica',
  Croatia: 'Croácia', Denmark: 'Dinamarca', Switzerland: 'Suíça',
  Serbia: 'Sérvia', Austria: 'Áustria', Hungary: 'Hungria',
  Czechia: 'Rep. Tcheca', Scotland: 'Escócia', Poland: 'Polônia',
  Ukraine: 'Ucrânia', Turkey: 'Turquia', Romania: 'Romênia',
  Slovakia: 'Eslováquia', Slovenia: 'Eslovênia', Albania: 'Albânia',
  Wales: 'País de Gales', Greece: 'Grécia', Iceland: 'Islândia',
  Norway: 'Noruega', Sweden: 'Suécia', Finland: 'Finlândia',
  Ireland: 'Irlanda', Georgia: 'Geórgia',
  'North Macedonia': 'Macedônia do Norte',
  'Bosnia-H.': 'Bósnia e Herz.', 'Bosnia-Herzegovina': 'Bósnia e Herz.',
  // África
  Morocco: 'Marrocos', Nigeria: 'Nigéria', Egypt: 'Egito',
  Cameroon: 'Camarões', 'Ivory Coast': 'Costa do Marfim', "Côte d'Ivoire": 'Costa do Marfim',
  Ghana: 'Gana', Algeria: 'Argélia', Tunisia: 'Tunísia',
  'Congo DR': 'RD Congo', 'DR Congo': 'RD Congo', Congo: 'Congo',
  'South Africa': 'África do Sul', Mozambique: 'Moçambique',
  // Ásia
  Japan: 'Japão', 'Korea Republic': 'Coreia do Sul', 'South Korea': 'Coreia do Sul',
  Australia: 'Austrália', 'Saudi Arabia': 'Arábia Saudita',
  Iran: 'Irã', Qatar: 'Catar', Jordan: 'Jordânia', Iraq: 'Iraque',
  Uzbekistan: 'Uzbequistão', 'China PR': 'China', Indonesia: 'Indonésia',
  Bahrain: 'Bahrein', 'New Zealand': 'Nova Zelândia',
}

export function getFlagUrl(teamName: string): string | null {
  const code = COUNTRY_CODES[teamName]
  return code ? `https://flagcdn.com/w80/${code}.png` : null
}

export function getTeamName(teamName: string): string {
  return PT_NAMES[teamName] ?? teamName
}
