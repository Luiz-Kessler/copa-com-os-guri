/**
 * Sincroniza os resultados dos jogos já finalizados com o Firestore.
 * Também recalcula os pontos de todos os palpites afetados.
 *
 * Rode depois de cada rodada ou quando quiser:
 *   npx tsx scripts/sync-resultados.ts
 */

import { initializeApp } from 'firebase/app'
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'
import { firebaseConfig, FOOTBALL_DATA_TOKEN } from './config'

interface ApiMatch {
  id: number
  status: string
  score: { fullTime: { home: number | null; away: number | null } }
}

interface Prediction {
  participantId: string
  gameId: string
  prediction: { goals1: number; goals2: number }
}

function calcPoints(pred: { goals1: number; goals2: number }, result: { goals1: number; goals2: number }) {
  if (pred.goals1 === result.goals1 && pred.goals2 === result.goals2) return 3
  const predWinner = pred.goals1 > pred.goals2 ? 1 : pred.goals2 > pred.goals1 ? 2 : 0
  const resWinner = result.goals1 > result.goals2 ? 1 : result.goals2 > result.goals1 ? 2 : 0
  return predWinner === resWinner ? 1 : 0
}

async function main() {
  console.log('📡 Buscando resultados da API...')
  const res = await fetch('https://api.football-data.org/v4/competitions/WC/matches?status=FINISHED', {
    headers: { 'X-Auth-Token': FOOTBALL_DATA_TOKEN },
  })

  if (!res.ok) {
    console.error(`❌ Erro na API: ${res.status}`)
    process.exit(1)
  }

  const data = await res.json() as { matches: ApiMatch[] }
  const finished = data.matches.filter(
    m => m.score.fullTime.home !== null && m.score.fullTime.away !== null
  )
  console.log(`✅ ${finished.length} jogos finalizados encontrados`)

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  // busca jogos do Firestore que têm externalId
  const gamesSnap = await getDocs(collection(db, 'games'))
  const games = gamesSnap.docs.map(d => ({ firestoreId: d.id, ...d.data() as { externalId?: number; result: unknown } }))

  let updated = 0

  for (const apiMatch of finished) {
    const game = games.find(g => g.externalId === apiMatch.id)
    if (!game) continue

    const result = {
      goals1: apiMatch.score.fullTime.home!,
      goals2: apiMatch.score.fullTime.away!,
    }

    // atualiza o resultado do jogo
    await updateDoc(doc(db, 'games', game.firestoreId), { result })

    // recalcula pontos dos palpites desse jogo
    const predsSnap = await getDocs(
      query(collection(db, 'predictions'), where('gameId', '==', game.firestoreId))
    )
    if (!predsSnap.empty) {
      const batch = writeBatch(db)
      predsSnap.forEach(d => {
        const pred = d.data() as Prediction
        batch.update(d.ref, { points: calcPoints(pred.prediction, result) })
      })
      await batch.commit()
    }

    updated++
    console.log(`  ✓ Atualizado: jogo ${apiMatch.id} — ${result.goals1}×${result.goals2} (${predsSnap.size} palpites recalculados)`)
  }

  console.log(`\n✅ ${updated} jogos sincronizados.`)
  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
