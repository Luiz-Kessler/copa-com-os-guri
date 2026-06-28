/**
 * Verifica quais jogos da API ainda não existem no Firestore.
 * Útil para checar se novas fases (oitavas, quartas, etc.) já foram definidas.
 *
 * Uso: npx tsx --env-file=.env.local scripts/check-novos-jogos.ts
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs } from 'firebase/firestore'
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
  utcDate: string
  stage: string
  status: string
  homeTeam: { name: string; shortName: string }
  awayTeam: { name: string; shortName: string }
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
  const apiMatches = data.matches
  console.log(`✅ ${apiMatches.length} jogos na API`)

  const app = initializeApp(firebaseConfig)
  const db = getFirestore(app)

  const gamesSnap = await getDocs(collection(db, 'games'))
  const firestoreIds = new Set(
    gamesSnap.docs
      .map(d => (d.data() as { externalId?: number }).externalId)
      .filter(Boolean)
  )
  console.log(`📦 ${firestoreIds.size} jogos no Firestore\n`)

  const novos = apiMatches.filter(m => !firestoreIds.has(m.id))
  console.log(`🆕 ${novos.length} jogo(s) novos (não estão no Firestore)\n`)
  console.log(`📋 Todos os ${apiMatches.length} jogos da API:\n`)

  const porFase = new Map<string, ApiMatch[]>()
  for (const m of apiMatches) {
    const fase = mapPhase(m.stage)
    if (!porFase.has(fase)) porFase.set(fase, [])
    porFase.get(fase)!.push(m)
  }

  for (const [fase, jogos] of porFase) {
    const temNovo = (j: ApiMatch) => !firestoreIds.has(j.id)
    console.log(`  📌 ${fase.toUpperCase()} (${jogos.length} jogos):`)
    for (const j of jogos) {
      const home = j.homeTeam.shortName ?? j.homeTeam.name
      const away = j.awayTeam.shortName ?? j.awayTeam.name
      const date = new Date(j.utcDate).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
      const tag = temNovo(j) ? ' 🆕' : ''
      console.log(`     [${j.id}] ${home} x ${away}  —  ${date}  (${j.status})${tag}`)
    }
    console.log()
  }

  process.exit(0)
}

main().catch(err => { console.error(err); process.exit(1) })
