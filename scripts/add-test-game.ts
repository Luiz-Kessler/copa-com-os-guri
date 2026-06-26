import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, addDoc } from 'firebase/firestore'
import * as readline from 'readline'
import { firebaseConfig, ADMIN_EMAIL } from './config'

function prompt(q: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(r => rl.question(q, ans => { rl.close(); r(ans) }))
}

async function main() {
  const app = initializeApp(firebaseConfig)
  const auth = getAuth(app)
  const db = getFirestore(app)

  const password = await prompt('Senha do admin: ')
  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password)

  const ref = await addDoc(collection(db, 'games'), {
    team1: 'Brazil',
    team2: 'Netherlands',
    date: '2026-06-10T13:00:00Z', // 10:00 horário de Brasília = 13:00 UTC
    phase: 'grupos',
    group: 'TEST',
    result: { goals1: 2, goals2: 1 },
    externalId: null,
  })

  console.log(`✅ Jogo de teste criado com ID: ${ref.id}`)
  console.log('⚠️  Lembre de apagar esse jogo depois pelo painel Admin.')
  process.exit(0)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
