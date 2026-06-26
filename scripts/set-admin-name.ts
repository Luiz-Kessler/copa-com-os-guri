/**
 * Define o displayName da conta admin no Firebase Auth e no Firestore.
 * Uso: npx tsx scripts/set-admin-name.ts
 */

import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { getFirestore, doc, setDoc } from 'firebase/firestore'
import * as readline from 'readline'
import { firebaseConfig, ADMIN_EMAIL } from './config'
const DISPLAY_NAME = 'Nando'

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans) }))
}

async function main() {
  const app = initializeApp(firebaseConfig)
  const auth = getAuth(app)
  const db = getFirestore(app)

  const password = await prompt(`Senha do ${ADMIN_EMAIL}: `)

  console.log('Fazendo login...')
  const { user } = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password)

  await updateProfile(user, { displayName: DISPLAY_NAME })
  await setDoc(doc(db, 'users', user.uid), { displayName: DISPLAY_NAME, email: ADMIN_EMAIL, isAdmin: true }, { merge: true })

  console.log(`✅ Nome atualizado para "${DISPLAY_NAME}" com sucesso!`)
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
