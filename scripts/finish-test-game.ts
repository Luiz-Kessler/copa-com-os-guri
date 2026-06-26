/**
 * Finaliza o jogo de teste Brasil x Holanda com resultado 1-0.
 * Uso: npx tsx scripts/finish-test-game.ts <senha>
 */
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, query, where, getDocs, updateDoc } from 'firebase/firestore'
import { calcPoints } from '../src/lib/scoring'
import { firebaseConfig, ADMIN_EMAIL } from './config'

async function main() {
  const password = process.argv[2]
  if (!password) { console.error('Uso: npx tsx scripts/finish-test-game.ts <senha>'); process.exit(1) }

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)
  await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, password)

  const result = { goals1: 1, goals2: 0 }

  // atualiza o jogo
  const gameSnap = await getDocs(query(collection(db, 'games'), where('group', '==', 'TEST')))
  if (gameSnap.empty) { console.error('❌ Jogo de teste não encontrado.'); process.exit(1) }
  const gameDoc = gameSnap.docs[0]
  await updateDoc(gameDoc.ref, { result })
  console.log(`✅ Resultado definido: Brasil 1 × 0 Holanda`)

  // recalcula pontos dos palpites desse jogo
  const predsSnap = await getDocs(query(collection(db, 'predictions'), where('gameId', '==', gameDoc.id)))
  for (const d of predsSnap.docs) {
    const points = calcPoints(d.data().prediction, result)
    await updateDoc(d.ref, { points })
  }
  console.log(`✅ Pontos recalculados para ${predsSnap.size} palpite(s).`)
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
