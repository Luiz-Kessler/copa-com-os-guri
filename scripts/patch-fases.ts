/**
 * Corrige o campo "phase" dos jogos já importados no Firestore.
 * Necessário porque a API da Copa 2026 usa LAST_32 e LAST_16
 * em vez de ROUND_OF_16, fazendo com que esses jogos fossem salvos como "grupos".
 *
 * Uso: npx tsx scripts/patch-fases.ts
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore'
import { firebaseConfig, FOOTBALL_DATA_TOKEN } from './config'

type Phase = 'grupos' | 'repescagem' | 'oitavas' | 'quartas' | 'semi' | 'terceiro' | 'final'

function mapPhase(stage: string): Phase {
  const map: Record<string, Phase> = {
    GROUP_STAGE:    'grupos',
    LAST_32:        'repescagem',
    LAST_16:        'oitavas',
    ROUND_OF_16:    'oitavas',
    QUARTER_FINALS: 'quartas',
    SEMI_FINALS:    'semi',
    THIRD_PLACE:    'terceiro',
    FINAL:          'final',
  }
  return map[stage] ?? 'grupos'
}

interface ApiMatch {
  id: number
  stage: string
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
  const apiById = new Map(data.matches.map(m => [m.id, m]))

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  const gamesSnap = await getDocs(collection(db, 'games'))
  let updated = 0
  let skipped = 0

  for (const d_ of gamesSnap.docs) {
    const game = d_.data() as { externalId?: number; phase?: string }
    if (!game.externalId) { skipped++; continue }

    const apiMatch = apiById.get(game.externalId)
    if (!apiMatch) { skipped++; continue }

    const correctPhase = mapPhase(apiMatch.stage)
    if (game.phase === correctPhase) { skipped++; continue }

    await updateDoc(doc(db, 'games', d_.id), { phase: correctPhase })
    updated++
    console.log(`  ✓ Jogo ${game.externalId}: "${game.phase}" → "${correctPhase}" (${apiMatch.stage})`)
  }

  console.log(`\n✅ ${updated} jogo(s) corrigido(s), ${skipped} já estavam corretos.`)
  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
