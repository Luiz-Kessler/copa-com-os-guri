/**
 * Apaga todos os jogos TEST e cria um novo Brasil x Holanda às 15:00 de 10/06/2026.
 * Uso: npx tsx scripts/reset-test-game.ts <senha>
 */
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, query, where, getDocs, deleteDoc, addDoc } from 'firebase/firestore'
import { firebaseConfig, ADMIN_EMAIL } from './config'

async function main() {
  const password = process.argv[2]
  if (!password) { console.error('Uso: npx tsx scripts/reset-test-game.ts <senha>'); process.exit(1) }

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)
  await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, password)

  // apaga todos os jogos com group TEST
  const snap = await getDocs(query(collection(db, 'games'), where('group', '==', 'TEST')))
  for (const d of snap.docs) await deleteDoc(d.ref)
  console.log(`🗑️  ${snap.size} jogo(s) de teste apagado(s).`)

  // cria o novo sem resultado — começa às 17:00 Brasília = 20:00 UTC
  const ref = await addDoc(collection(db, 'games'), {
    team1: 'Brazil',
    team2: 'Netherlands',
    date: '2026-06-10T20:00:00Z',
    phase: 'grupos',
    group: 'TEST',
    result: null,
    externalId: null,
  })

  console.log(`✅ Novo jogo criado (ID: ${ref.id}) — Brasil x Holanda em 10/06/2026 às 17:00.`)
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
