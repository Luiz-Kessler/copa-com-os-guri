/**
 * Zera a pontuação de todos os jogadores:
 * - predictions: points → null
 * - users: manualHits → { winner: 0, close: 0, exact: 0 }
 *
 * Uso: npx tsx scripts/reset-pontuacao.ts <senha>
 */

import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, getDocs, writeBatch, doc as fsDoc } from 'firebase/firestore'
import type { DocumentReference } from 'firebase/firestore'
import { firebaseConfig, ADMIN_EMAIL } from './config'

type Op = { ref: DocumentReference; data: Record<string, unknown> }

async function commitInChunks(db: ReturnType<typeof getFirestore>, ops: Op[]) {
  let batches = 0
  for (let i = 0; i < ops.length; i += 500) {
    const chunk = ops.slice(i, i + 500)
    const batch = writeBatch(db)
    chunk.forEach(({ ref, data }) => batch.update(ref, data))
    await batch.commit()
    batches++
  }
  return batches
}

async function main() {
  const password = process.argv[2]
  if (!password) { console.error('Uso: npx tsx scripts/reset-pontuacao.ts <senha>'); process.exit(1) }

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)
  await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, password)

  const [predsSnap, usersSnap] = await Promise.all([
    getDocs(collection(db, 'predictions')),
    getDocs(collection(db, 'users')),
  ])

  const ops: Op[] = [
    ...predsSnap.docs.map(d => ({ ref: d.ref, data: { points: null } })),
    ...usersSnap.docs.map(d => ({ ref: d.ref, data: { manualHits: { winner: 0, close: 0, exact: 0 } } })),
  ]

  const batches = await commitInChunks(db, ops)

  console.log(`✅ Zerado — ${predsSnap.size} palpite(s) + ${usersSnap.size} usuário(s) em ${batches} batch(es).`)
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
