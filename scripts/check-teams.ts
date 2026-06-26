/**
 * Lista todos os times únicos nos jogos do Firestore e verifica quais
 * estão sem bandeira ou nome em português mapeado no flags.ts.
 *
 * Uso: npx tsx --env-file=.env.local scripts/check-teams.ts
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs } from 'firebase/firestore'
import { firebaseConfig } from './config'

const COUNTRY_CODES: Record<string, string> = {
  Argentina: 'ar', Brazil: 'br', Uruguay: 'uy', Colombia: 'co',
  Ecuador: 'ec', Chile: 'cl', Paraguay: 'py', Venezuela: 've',
  Bolivia: 'bo', Peru: 'pe',
  USA: 'us', Mexico: 'mx', Canada: 'ca', Honduras: 'hn',
  Jamaica: 'jm', Panama: 'pa', 'Costa Rica': 'cr', Haiti: 'ht',
  Guatemala: 'gt', 'El Salvador': 'sv', 'Trinidad & Tobago': 'tt',
  'Curaçao': 'cw', Cuba: 'cu', Nicaragua: 'ni', 'Cape Verde': 'cv',
  France: 'fr', England: 'gb-eng', Germany: 'de', Spain: 'es',
  Portugal: 'pt', Netherlands: 'nl', Belgium: 'be', Croatia: 'hr',
  Denmark: 'dk', Switzerland: 'ch', Serbia: 'rs', Austria: 'at',
  Hungary: 'hu', Czechia: 'cz', Scotland: 'gb-sct', Poland: 'pl',
  Ukraine: 'ua', Turkey: 'tr', Romania: 'ro', Slovakia: 'sk',
  Slovenia: 'si', Albania: 'al', Wales: 'gb-wls', Greece: 'gr',
  Iceland: 'is', Norway: 'no', Finland: 'fi', Sweden: 'se',
  Ireland: 'ie', Montenegro: 'me', 'North Macedonia': 'mk',
  'Bosnia-H.': 'ba', 'Bosnia-Herzegovina': 'ba', Kosovo: 'xk', Georgia: 'ge',
  Morocco: 'ma', Senegal: 'sn', Nigeria: 'ng', Egypt: 'eg',
  Cameroon: 'cm', "Côte d'Ivoire": 'ci', 'Ivory Coast': 'ci',
  Ghana: 'gh', Algeria: 'dz', Tunisia: 'tn',
  'Congo DR': 'cd', 'DR Congo': 'cd', Congo: 'cg',
  'South Africa': 'za', Zambia: 'zm', Tanzania: 'tz', Mali: 'ml',
  Guinea: 'gn', Zimbabwe: 'zw', Uganda: 'ug', Comoros: 'km',
  Benin: 'bj', Angola: 'ao', Mozambique: 'mz', Gabon: 'ga',
  Japan: 'jp', 'Korea Republic': 'kr', 'South Korea': 'kr',
  Australia: 'au', 'Saudi Arabia': 'sa',
  Iran: 'ir', Qatar: 'qa', Jordan: 'jo', Iraq: 'iq',
  Uzbekistan: 'uz', Oman: 'om', UAE: 'ae', 'China PR': 'cn',
  China: 'cn', Indonesia: 'id', Bahrain: 'bh', Palestine: 'ps',
  Thailand: 'th', Vietnam: 'vn', India: 'in',
  'New Zealand': 'nz', Fiji: 'fj',
}

async function main() {
  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  const snap = await getDocs(collection(db, 'games'))
  const teams = new Set<string>()

  for (const d of snap.docs) {
    const g = d.data() as { team1?: string | null; team2?: string | null }
    if (g.team1) teams.add(g.team1)
    if (g.team2) teams.add(g.team2)
  }

  const sorted = [...teams].sort()
  console.log(`\n${sorted.length} times únicos encontrados nos ${snap.size} jogos:\n`)

  const missing: string[] = []
  for (const t of sorted) {
    const hasFlagCode = t in COUNTRY_CODES
    const status = hasFlagCode ? '✅' : '❌ SEM BANDEIRA'
    console.log(`  ${status}  ${t}`)
    if (!hasFlagCode) missing.push(t)
  }

  if (missing.length === 0) {
    console.log('\n✅ Todos os times têm bandeira e nome mapeados no flags.ts!')
  } else {
    console.log(`\n❌ ${missing.length} time(s) sem mapeamento no flags.ts:`)
    for (const t of missing) console.log(`   → "${t}"`)
    console.log('\nAdicione esses nomes em COUNTRY_CODES (e PT_NAMES se quiser o nome em PT) em src/lib/flags.ts')
  }

  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
