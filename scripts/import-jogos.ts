/**
 * Importa todos os jogos da Copa do Mundo 2026 para o Firestore.
 *
 * Como usar:
 *   1. Crie uma conta gratuita em https://www.football-data.org/
 *   2. Copie seu API token e coloque em .env.local: VITE_FOOTBALL_DATA_TOKEN=seu_token
 *   3. npm run import-jogos
 *
 * Roda apenas uma vez. Se quiser reimportar, delete os jogos no Firestore antes.
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, addDoc, getDocs } from 'firebase/firestore'
import { firebaseConfig, FOOTBALL_DATA_TOKEN } from './config'

// ── Types ────────────────────────────────────────────────────────────────────

type Phase = 'grupos' | 'repescagem' | 'oitavas' | 'quartas' | 'semi' | 'terceiro' | 'final'

interface ApiMatch {
  id: number
  utcDate: string
  stage: string
  group: string | null // "GROUP_A", "GROUP_B", ...
  homeTeam: { name: string; shortName: string }
  awayTeam: { name: string; shortName: string }
  score: {
    winner: string | null
    fullTime: { home: number | null; away: number | null }
  }
  status: string
}

// ── Mapeamento de fase ────────────────────────────────────────────────────────

function mapPhase(stage: string): Phase {
  const map: Record<string, Phase> = {
    GROUP_STAGE:   'grupos',
    LAST_32:       'repescagem',
    LAST_16:       'oitavas',
    ROUND_OF_16:   'oitavas',
    QUARTER_FINALS:'quartas',
    SEMI_FINALS:   'semi',
    THIRD_PLACE:   'terceiro',
    FINAL:         'final',
  }
  return map[stage] ?? 'grupos'
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('📡 Buscando jogos da Copa 2026...')

  const res = await fetch('https://api.football-data.org/v4/competitions/WC/matches', {
    headers: { 'X-Auth-Token': FOOTBALL_DATA_TOKEN },
  })

  if (!res.ok) {
    const text = await res.text()
    console.error(`❌ Erro na API: ${res.status} ${text}`)
    process.exit(1)
  }

  const data = await res.json() as { matches: ApiMatch[] }
  const matches = data.matches
  console.log(`✅ ${matches.length} jogos encontrados`)

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  // evita duplicar se já existirem jogos
  const existing = await getDocs(collection(db, 'games'))
  if (!existing.empty) {
    console.log(`⚠️  Já existem ${existing.size} jogos no Firestore. Delete-os antes de reimportar.`)
    process.exit(0)
  }

  let count = 0
  for (const match of matches) {
    const phase = mapPhase(match.stage)
    const hasResult =
      match.status === 'FINISHED' &&
      match.score.fullTime.home !== null &&
      match.score.fullTime.away !== null

    await addDoc(collection(db, 'games'), {
      team1: match.homeTeam.shortName ?? match.homeTeam.name,
      team2: match.awayTeam.shortName ?? match.awayTeam.name,
      date: match.utcDate,
      phase,
      group: match.group ? match.group.replace('GROUP_', '') : null,
      result: hasResult
        ? { goals1: match.score.fullTime.home, goals2: match.score.fullTime.away }
        : null,
      externalId: match.id,
    })
    count++
    process.stdout.write(`\r  Importando... ${count}/${matches.length}`)
  }

  console.log(`\n✅ ${count} jogos importados com sucesso!`)
  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
