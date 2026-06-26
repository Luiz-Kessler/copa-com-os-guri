import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { subscribeGames, subscribeUserPredictions, subscribeUserDoc, upsertPrediction } from '../lib/firestore'
import type { Game, Prediction, AppUser } from '../lib/types'
import { POINTS } from '../lib/scoring'
import { getFlagUrl, getTeamName } from '../lib/flags'
import { titleCase } from '../lib/utils'

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now
}

function TeamFlag({ name, size = 48 }: { name: string | null; size?: number }) {
  if (!name) return <span className="text-slate-500 text-xs text-center">?</span>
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

function Dot({ dot, text, pts }: { dot: string; text: string; pts: number }) {
  const label = pts === 1 ? 'Ponto' : 'Pontos'
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
      <span className={`text-sm font-semibold ${text}`}>+{pts} {label}</span>
    </div>
  )
}

function pointsBadge(points: number | null) {
  if (points === null) return null
  if (points === POINTS.wrong)
    return (
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-500" />
        <span className="text-sm font-semibold text-slate-400">0 Pontos</span>
      </div>
    )
  return (
    <div className="flex flex-col gap-1">
      <Dot dot="bg-yellow-400" text="text-yellow-400" pts={1} />
      {points === POINTS.close && <Dot dot="bg-blue-500"  text="text-blue-400"  pts={1} />}
      {points === POINTS.exact && <Dot dot="bg-green-500" text="text-green-400" pts={2} />}
    </div>
  )
}

// Card individual — estado local reseta via key quando fase muda
function GameCard({
  game,
  prediction,
  userId,
  now,
}: {
  game: Game
  prediction: Prediction | undefined
  userId: string
  now: Date
}) {
  const [g1, setG1] = useState(prediction?.prediction.goals1.toString() ?? '')
  const [g2, setG2] = useState(prediction?.prediction.goals2.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState(false)
  // começa travado se já existe palpite salvo
  const [editing, setEditing] = useState(!prediction)

  const hasResult = game.result !== null
  const teamsKnown = !!game.team1 && !!game.team2
  const locked = !teamsKnown || hasResult || now >= new Date(game.date)

  async function handleSave() {
    const goals1 = parseInt(g1)
    const goals2 = parseInt(g2)
    if (isNaN(goals1) || isNaN(goals2) || goals1 < 0 || goals2 < 0) return
    setSaving(true)
    await upsertPrediction(userId, game.id, { goals1, goals2 }, game.result)
    setSaving(false)
    setFlash(true)
    setEditing(false)
    setTimeout(() => setFlash(false), 1800)
  }

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden flex flex-col">
      {/* times */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 flex flex-col items-center gap-1.5">
            <TeamFlag name={game.team1} />
            <span className="text-white font-semibold text-sm text-center leading-tight">
              {game.team1 ? getTeamName(game.team1) : 'A definir'}
            </span>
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
            <span className="text-white font-semibold text-sm text-center leading-tight">
              {game.team2 ? getTeamName(game.team2) : 'A definir'}
            </span>
          </div>
        </div>
      </div>

      {/* palpite */}
      <div className="border-t border-slate-700 px-4 py-3 bg-slate-900/40 flex-1">
        {locked && !teamsKnown ? (
          <p className="text-slate-500 text-sm text-center">Confronto a definir</p>
        ) : locked ? (
          prediction ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="flex-1 text-white font-mono font-bold text-xl text-right tabular-nums">
                  {prediction.prediction.goals1}
                </span>
                <span className="text-slate-500 font-bold">–</span>
                <span className="flex-1 text-white font-mono font-bold text-xl text-left tabular-nums">
                  {prediction.prediction.goals2}
                </span>
              </div>
              {pointsBadge(prediction.points)}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center">Você não deu palpite</p>
          )
        ) : !editing && prediction ? (
          // palpite salvo, aguardando clique em editar
          <div className="flex justify-center">
            <div className="flex items-center gap-3">
              <span className="text-white font-mono font-bold text-2xl tabular-nums">
                {prediction.prediction.goals1} – {prediction.prediction.goals2}
              </span>
            </div>
          </div>
        ) : (
          // inputs editáveis
          <div className="flex justify-center">
            <div className="flex items-center gap-2">
              <input
                type="number" min={0} max={99} value={g1} onChange={e => setG1(e.target.value)}
                className="w-12 bg-slate-700 text-white text-center rounded-lg py-2 text-xl font-bold border border-slate-600 focus:outline-none focus:border-green-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                placeholder="0"
              />
              <span className="text-slate-400 font-bold text-lg">–</span>
              <input
                type="number" min={0} max={99} value={g2} onChange={e => setG2(e.target.value)}
                className="w-12 bg-slate-700 text-white text-center rounded-lg py-2 text-xl font-bold border border-slate-600 focus:outline-none focus:border-green-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                placeholder="0"
              />
            </div>
          </div>
        )}
      </div>

      {!locked && (
        editing ? (
          <button
            onClick={handleSave}
            disabled={saving || g1 === '' || g2 === ''}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-2.5 font-medium text-sm transition-colors rounded-b-2xl"
          >
            {saving ? '...' : flash ? '✓ Salvo' : 'Salvar'}
          </button>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="bg-green-600 hover:bg-green-700 text-white py-2.5 font-medium text-sm transition-colors rounded-b-2xl"
          >
            {flash ? '✓ Salvo' : 'Editar Palpite'}
          </button>
        )
      )}
    </div>
  )
}

export default function MeusPalpitesPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navState = location.state as { scrollToGame?: string; phase?: Game['phase'] } | null
  const [games, setGames] = useState<Game[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [userDoc, setUserDoc] = useState<AppUser | null>(null)
  const now = useNow()
  const [activePhase, setActivePhase] = useState<Game['phase']>(navState?.phase ?? 'grupos')
  const didScroll = useRef(false)

  useEffect(() => {
    if (!navState?.scrollToGame || didScroll.current || games.length === 0) return
    didScroll.current = true
    const timer = setTimeout(() => {
      document.getElementById(`game-${navState.scrollToGame}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
    return () => clearTimeout(timer)
  }, [games])

  useEffect(() => {
    if (!user) return
    const unsub1 = subscribeGames(setGames)
    const unsub2 = subscribeUserPredictions(user.uid, setPredictions)
    const unsub3 = subscribeUserDoc(user.uid, setUserDoc)
    return () => { unsub1(); unsub2(); unsub3() }
  }, [user])

  if (!user) return null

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

  const m = userDoc?.manualHits ?? { winner: 0, close: 0, exact: 0 }
  const myPoints = predictions.reduce((s, p) => s + (p.points ?? 0), 0)
    + m.winner * 1 + m.close * 1 + m.exact * 2
  const tabClass = (phase: Game['phase']) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      activePhase === phase ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-700'
    }`

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-white">
          Olá, {user.displayName ? titleCase(user.displayName) : 'amigo'}!
        </h1>
        <span className="bg-slate-700 text-green-400 font-bold px-4 py-1.5 rounded-xl text-sm">
          {myPoints} pts
        </span>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 mb-6">
        <h2 className="text-white font-bold text-base mb-3">O bolãozinho funciona assim, clan.</h2>
        <p className="text-slate-400 text-sm mb-3">
          Antes de cada jogo, você registra seu palpite com o placar que acha que vai acontecer.
          Quando o resultado sai, os pontos são calculados assim:
        </p>
        <p className="text-white font-bold text-sm mb-3">
          Não esqueça de salvar o resultado!
        </p>
        <div className="flex flex-row gap-2">
          <div className="flex items-center gap-3 bg-green-900/40 border border-green-700/50 rounded-xl px-3 py-2.5">
            <div className="flex flex-col items-center shrink-0 min-w-11">
              <span className="text-green-400 font-black text-2xl leading-none">+3</span>
              <span className="text-green-700 text-[10px] font-semibold uppercase tracking-wide">pontos</span>
            </div>
            <div>
              <p className="text-green-400 font-semibold text-sm">Placar exato</p>
              <p className="text-slate-400 text-xs">+1 por vencedor ou empate correto e +2 pelo placar certinho</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-blue-900/40 border border-blue-700/50 rounded-xl px-3 py-2.5">
            <div className="flex flex-col items-center shrink-0 min-w-11">
              <span className="text-blue-400 font-black text-2xl leading-none">+2</span>
              <span className="text-blue-700 text-[10px] font-semibold uppercase tracking-wide">pontos</span>
            </div>
            <div>
              <p className="text-blue-400 font-semibold text-sm">Placar aproximado</p>
              <p className="text-slate-400 text-xs">Vencedor correto + 1 gol de diferença no total</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-yellow-900/40 border border-yellow-700/50 rounded-xl px-3 py-2.5">
            <div className="flex flex-col items-center shrink-0 min-w-11">
              <span className="text-yellow-400 font-black text-2xl leading-none">+1</span>
              <span className="text-yellow-700 text-[10px] font-semibold uppercase tracking-wide">ponto</span>
            </div>
            <div>
              <p className="text-yellow-400 font-semibold text-sm">Vencedor correto</p>
              <p className="text-slate-400 text-xs">Acertou quem ganhou ou que seria empate</p>
            </div>
          </div>
        </div>
      </div>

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
        <p className="text-slate-400">Carregando jogos...</p>
      ) : (
        sortedDays.map(day => (
          <section key={day} className="mb-8">
            <h2 className="text-slate-400 text-xs font-semibold tracking-widest mb-3 capitalize">
              {formatDay(byDay[day][0].date)}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {byDay[day].map(g => (
                <div key={g.id} id={`game-${g.id}`}>
                  <GameCard
                    game={g}
                    prediction={predictions.find(p => p.gameId === g.id)}
                    userId={user.uid}
                    now={now}
                  />
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
