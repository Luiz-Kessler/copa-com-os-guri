/**
 * Atualiza a data do jogo de teste Brasil x Holanda.
 * Uso: npx tsx scripts/update-test-game.ts <senha>
 */
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, query, where, getDocs, updateDoc } from 'firebase/firestore'
import { firebaseConfig, ADMIN_EMAIL } from './config'

async function main() {
  const password = process.argv[2]
  if (!password) { console.error('Uso: npx tsx scripts/update-test-game.ts <senha>'); process.exit(1) }

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)
  await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, password)

  const snap = await getDocs(query(
    collection(db, 'games'),
    where('team1', '==', 'Brazil'),
    where('team2', '==', 'Netherlands'),
    where('group', '==', 'TEST'),
  ))

  if (snap.empty) { console.error('❌ Jogo de teste não encontrado.'); process.exit(1) }

  // 15:00 de 11/06/2026 horário de Brasília = 18:00 UTC
  await updateDoc(snap.docs[0].ref, { date: '2026-06-11T18:00:00Z' })
  console.log('✅ Data atualizada para 11/06/2026 às 15:00 (Brasília) — jogo ainda não começou.')
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
