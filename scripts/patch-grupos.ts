/**
 * Adiciona o campo "group" (A, B, C...) aos jogos já importados no Firestore.
 * Rode uma vez:
 *   npm run patch-grupos
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore'
import { firebaseConfig, FOOTBALL_DATA_TOKEN } from './config'

interface ApiMatch {
  id: number
  group: string | null
}

async function main() {
  console.log('📡 Buscando grupos da API...')
  const res = await fetch('https://api.football-data.org/v4/competitions/WC/matches', {
    headers: { 'X-Auth-Token': FOOTBALL_DATA_TOKEN },
  })

  if (!res.ok) {
    console.error(`❌ Erro na API: ${res.status}`)
    process.exit(1)
  }

  const data = await res.json() as { matches: ApiMatch[] }
  const apiById = new Map(data.matches.map(m => [m.id, m]))

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  const gamesSnap = await getDocs(collection(db, 'games'))
  let updated = 0

  for (const d_ of gamesSnap.docs) {
    const game = d_.data() as { externalId?: number }
    if (!game.externalId) continue

    const apiMatch = apiById.get(game.externalId)
    if (!apiMatch) continue

    const group = apiMatch.group ? apiMatch.group.replace('GROUP_', '') : null
    await updateDoc(doc(db, 'games', d_.id), { group })
    updated++
    console.log(`  ✓ Jogo ${game.externalId} → grupo ${group ?? '—'}`)
  }

  console.log(`\n✅ ${updated} jogos atualizados com grupo.`)
  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
