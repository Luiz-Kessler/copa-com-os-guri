import { useEffect, useState } from 'react'
import { subscribeGames, subscribeUsers, subscribePredictions } from '../lib/firestore'
import type { Game, AppUser, Prediction } from '../lib/types'
import { getFlagUrl, getTeamName } from '../lib/flags'
import { titleCase } from '../lib/utils'

function TeamFlag({ name, size = 48 }: { name: string | null; size?: number }) {
  if (!name) return <span className="text-slate-500 text-xs">?</span>
  const url = getFlagUrl(name)
  if (!url) return <span className="text-4xl">🏳️</span>
  return (
    <img
      src={url}
      alt={getTeamName(name)}
      width={size}
      className="rounded shadow-sm object-cover"
      style={{ height: size * 0.67 }}
      onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
    />
  )
}

const PHASE_LABELS: Record<Game['phase'], string> = {
  grupos: 'Fase de Grupos',
  repescagem: 'Segunda Fase',
  oitavas: 'Oitavas de Final',
  quartas: 'Quartas de Final',
  semi: 'Semifinal',
  terceiro: 'Disputa de 3º Lugar',
  final: 'Final',
}
const PHASE_ORDER: Game['phase'][] = ['grupos', 'repescagem', 'oitavas', 'quartas', 'semi', 'terceiro', 'final']

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit',
  })
}
function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: 'long',
  })
}
function dayKey(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  })
}

function pointsBadge(points: number | null) {
  if (points === null) return null
  const label = points === 1 ? 'Ponto' : 'Pontos'
  if (points === 0) return <span className="text-slate-500 text-xs">0 Pontos</span>
  return <span className="text-slate-300 text-xs font-semibold">+{points} {label}</span>
}

function GameCard({ game, users, predictions }: {
  game: Game
  users: AppUser[]
  predictions: Prediction[]
}) {
  const gamePreds = predictions.filter(p => p.gameId === game.id)
  const hasResult = game.result !== null

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden flex flex-col">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 flex flex-col items-center gap-1.5">
            <TeamFlag name={game.team1} />
            <span className="text-white font-semibold text-sm text-center leading-tight">{game.team1 ? getTeamName(game.team1) : 'A definir'}</span>
          </div>

          <div className="flex flex-col items-center gap-1 shrink-0">
            {hasResult ? (
              <span className="bg-green-700 text-white font-black text-2xl px-4 py-1.5 rounded-xl tabular-nums">
                {game.result!.goals1} – {game.result!.goals2}
              </span>
            ) : (
              <>
                <span className="text-slate-500 text-xs">{game.group ? `Grupo ${game.group}` : ''}</span>
                <span className="bg-slate-700 text-white font-bold text-lg px-4 py-1.5 rounded-xl tabular-nums">
                  {formatTime(game.date)}
                </span>
              </>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center gap-1.5">
            <TeamFlag name={game.team2} />
            <span className="text-white font-semibold text-sm text-center leading-tight">{game.team2 ? getTeamName(game.team2) : 'A definir'}</span>
          </div>
        </div>
      </div>

      {hasResult && gamePreds.length > 0 && (
        <div className="border-t border-slate-700 px-4 py-3 space-y-2 bg-slate-900/40">
          {users.filter(u => !u.isAdmin).map(u => {
            const pred = gamePreds.find(p => p.userId === u.uid)
            if (!pred) return null
            return (
              <div key={u.uid} className="grid text-sm" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
                <span className="text-slate-400 truncate self-center">{titleCase(u.displayName)}</span>
                <span className="text-slate-300 font-mono font-bold tabular-nums text-center self-center px-4">
                  {pred.prediction.goals1} – {pred.prediction.goals2}
                </span>
                <span className="flex justify-end items-center">{pointsBadge(hasResult ? pred.points : null)}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function ResultadosPage() {
  const [games, setGames] = useState<Game[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [activePhase, setActivePhase] = useState<Game['phase']>('grupos')

  useEffect(() => {
    const u1 = subscribeGames(setGames)
    const u2 = subscribeUsers(setUsers)
    const u3 = subscribePredictions(setPredictions)
    return () => { u1(); u2(); u3() }
  }, [])

  const availablePhases = PHASE_ORDER.filter(p => games.some(g => g.phase === p))
  const phaseGames = games.filter(g => g.phase === activePhase)

  const byDay: Record<string, Game[]> = {}
  for (const g of phaseGames) {
    const key = dayKey(g.date)
    if (!byDay[key]) byDay[key] = []
    byDay[key].push(g)
  }
  const sortedDays = Object.keys(byDay).sort((a, b) => {
    const [da, ma, ya] = a.split('/').map(Number)
    const [db, mb, yb] = b.split('/').map(Number)
    return new Date(ya, ma - 1, da).getTime() - new Date(yb, mb - 1, db).getTime()
  })

  const tabClass = (phase: Game['phase']) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      activePhase === phase ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-700'
    }`

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-4">Resultados</h1>

      {availablePhases.length > 0 && (
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {availablePhases.map(phase => (
            <button key={phase} className={tabClass(phase)} onClick={() => setActivePhase(phase)}>
              {PHASE_LABELS[phase]}
            </button>
          ))}
        </div>
      )}

      {games.length === 0 ? (
        <p className="text-slate-400">Nenhum jogo cadastrado ainda.</p>
      ) : (
        sortedDays.map(day => (
          <section key={day} className="mb-8">
            <h2 className="text-slate-400 text-xs font-semibold tracking-widest mb-3 capitalize">
              {formatDay(byDay[day][0].date)}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {byDay[day].map(g => (
                <GameCard key={g.id} game={g} users={users} predictions={predictions} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
