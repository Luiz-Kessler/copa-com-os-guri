/**
 * Atualiza team1/team2 dos jogos já existentes no Firestore
 * com os confrontos que a API já definiu (fases eliminatórias).
 *
 * Uso: npx tsx --env-file=.env.local scripts/update-confrontos.ts
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore'
import { firebaseConfig, FOOTBALL_DATA_TOKEN } from './config'

interface ApiMatch {
  id: number
  homeTeam: { name: string; shortName: string }
  awayTeam: { name: string; shortName: string }
}

async function main() {
  console.log('📡 Buscando jogos da API...')
  const res = await fetch('https://api.football-data.org/v4/competitions/WC/matches', {
    headers: { 'X-Auth-Token': FOOTBALL_DATA_TOKEN },
  })

  if (!res.ok) {
    console.error(`❌ Erro na API: ${res.status}`)
    process.exit(1)
  }

  const data = await res.json() as { matches: ApiMatch[] }

  // filtra apenas jogos onde ambos os times já estão definidos
  const definidos = data.matches.filter(
    m => m.homeTeam.name && m.awayTeam.name &&
         m.homeTeam.name !== 'null' && m.awayTeam.name !== 'null'
  )
  console.log(`✅ ${definidos.length} jogos com confrontos definidos na API`)

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  const gamesSnap = await getDocs(collection(db, 'games'))
  const apiById = new Map(definidos.map(m => [m.id, m]))

  let updated = 0
  let skipped = 0

  for (const d_ of gamesSnap.docs) {
    const game = d_.data() as { externalId?: number; team1?: string; team2?: string }
    if (!game.externalId) { skipped++; continue }

    const apiMatch = apiById.get(game.externalId)
    if (!apiMatch) { skipped++; continue }

    const newTeam1 = apiMatch.homeTeam.shortName ?? apiMatch.homeTeam.name
    const newTeam2 = apiMatch.awayTeam.shortName ?? apiMatch.awayTeam.name

    if (game.team1 === newTeam1 && game.team2 === newTeam2) { skipped++; continue }

    await updateDoc(doc(db, 'games', d_.id), { team1: newTeam1, team2: newTeam2 })
    updated++
    console.log(`  ✓ [${game.externalId}] "${game.team1} x ${game.team2}"  →  "${newTeam1} x ${newTeam2}"`)
  }

  console.log(`\n✅ ${updated} jogo(s) atualizado(s), ${skipped} sem mudança.`)
  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
