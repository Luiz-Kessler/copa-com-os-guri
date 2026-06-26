/**
 * Apaga jogos TEST e cria Brasil x Holanda às 16:48 de hoje (10/06/2026).
 * Uso: npx tsx scripts/create-test-1648.ts <senha>
 */
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, query, where, getDocs, deleteDoc, addDoc } from 'firebase/firestore'
import { firebaseConfig, ADMIN_EMAIL } from './config'

async function main() {
  const password = process.argv[2]
  if (!password) { console.error('Uso: npx tsx scripts/create-test-1648.ts <senha>'); process.exit(1) }

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)
  await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, password)

  const snap = await getDocs(query(collection(db, 'games'), where('group', '==', 'TEST')))
  for (const d of snap.docs) await deleteDoc(d.ref)
  console.log(`🗑️  ${snap.size} jogo(s) de teste apagado(s).`)

  // 16:56 Brasília (UTC-3) = 19:56 UTC
  const ref = await addDoc(collection(db, 'games'), {
    team1: 'Brazil',
    team2: 'Netherlands',
    date: '2026-06-10T19:56:00Z',
    phase: 'grupos',
    group: 'TEST',
    result: null,
    externalId: null,
  })

  console.log(`✅ Jogo criado (ID: ${ref.id}) — Brasil x Holanda às 16:56 de hoje.`)
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
