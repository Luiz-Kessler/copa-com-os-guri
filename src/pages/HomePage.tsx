import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { subscribeGames, subscribeUserPredictions } from '../lib/firestore'
import type { Game, Prediction } from '../lib/types'
import { getTeamName, getFlagUrl } from '../lib/flags'
import { titleCase } from '../lib/utils'

function TeamFlag({ name }: { name: string | null }) {
  if (!name) return <span className="text-slate-500 text-xs">?</span>
  const url = getFlagUrl(name)
  if (!url) return <span className="text-4xl">🏳️</span>
  return (
    <img
      src={url}
      alt={getTeamName(name)}
      width={56}
      className="rounded shadow-sm object-cover"
      style={{ height: 56 * 0.67 }}
      onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
    />
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: 'long',
  })
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit',
  })
}

// ── Dashboard (logado) ────────────────────────────────────────────────────────

function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [games, setGames] = useState<Game[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!user) return
    const u1 = subscribeGames(setGames)
    const u2 = subscribeUserPredictions(user.uid, setPredictions)
    return () => { u1(); u2() }
  }, [user])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const upcomingGames = games
    .filter(g => !g.result && new Date(g.date) > now)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  function truncateToMinute(iso: string) {
    const d = new Date(iso); d.setSeconds(0, 0); return d.getTime()
  }

  const nextTimeMs = upcomingGames[0] ? truncateToMinute(upcomingGames[0].date) : null
  const nextGames = nextTimeMs !== null
    ? upcomingGames.filter(g => truncateToMinute(g.date) === nextTimeMs)
    : []

  const liveGames = games
    .filter(g => !g.result && new Date(g.date) <= now)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  const navButtons = [
    { to: '/ranking',      label: 'Ranking',      icon: '🏆' },
    { to: '/resultados',   label: 'Resultados',   icon: '📊' },
    { to: '/meus-palpites',label: 'Meus Palpites', icon: '🎯' },
  ]

  return (
    <div className="flex flex-col items-center gap-8 py-6">
      <h1 className="text-2xl font-bold text-white">
        Olá, {user?.displayName ? titleCase(user.displayName) : 'amigo'}! 👋
      </h1>

      {/* jogo(s) em andamento */}
      {liveGames.length > 0 && (
        <div className="w-full max-w-sm flex flex-col gap-3">
          <div className="flex items-center justify-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
            </span>
            <p className="text-red-400 text-xs font-semibold uppercase tracking-wide">Ao Vivo</p>
          </div>

          {liveGames.map(game => {
            const pred = predictions.find(p => p.gameId === game.id)
            return (
              <div key={game.id} className="w-full bg-slate-800 rounded-2xl border border-red-800/50 overflow-hidden">
                <div className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex flex-col items-center gap-2">
                      <TeamFlag name={game.team1} />
                      <span className="text-white font-semibold text-sm text-center leading-tight">
                        {game.team1 ? getTeamName(game.team1) : 'A definir'}
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-1 shrink-0 px-2">
                      <span className="bg-red-900/60 text-red-300 font-bold text-lg px-4 py-1.5 rounded-xl tabular-nums">
                        {formatTime(game.date)}
                      </span>
                      <span className="text-slate-500 text-xs capitalize">{formatDate(game.date)}</span>
                    </div>

                    <div className="flex-1 flex flex-col items-center gap-2">
                      <TeamFlag name={game.team2} />
                      <span className="text-white font-semibold text-sm text-center leading-tight">
                        {game.team2 ? getTeamName(game.team2) : 'A definir'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-700 px-4 py-3 bg-slate-900/40">
                  {pred ? (
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-slate-400 text-xs">Seu palpite</span>
                      <span className="text-white font-mono font-bold text-xl tabular-nums">
                        {pred.prediction.goals1} – {pred.prediction.goals2}
                      </span>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm text-center">Você não deu palpite</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* próximo(s) jogo(s) */}
      {nextGames.length > 0 ? (
        <div className="w-full max-w-sm flex flex-col gap-3">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide text-center">
            {nextGames.length > 1 ? 'Próximos Jogos' : 'Próximo Jogo'}
          </p>

          {nextGames.map(game => {
            const pred = predictions.find(p => p.gameId === game.id)
            return (
              <div key={game.id} className="w-full bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden">
                <div className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex flex-col items-center gap-2">
                      <TeamFlag name={game.team1} />
                      <span className="text-white font-semibold text-sm text-center leading-tight">
                        {game.team1 ? getTeamName(game.team1) : 'A definir'}
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-1 shrink-0 px-2">
                      <span className="bg-slate-700 text-white font-bold text-lg px-4 py-1.5 rounded-xl tabular-nums">
                        {formatTime(game.date)}
                      </span>
                      <span className="text-slate-500 text-xs capitalize">{formatDate(game.date)}</span>
                    </div>

                    <div className="flex-1 flex flex-col items-center gap-2">
                      <TeamFlag name={game.team2} />
                      <span className="text-white font-semibold text-sm text-center leading-tight">
                        {game.team2 ? getTeamName(game.team2) : 'A definir'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-700 px-4 py-3 bg-slate-900/40">
                  {pred ? (
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-slate-400 text-xs">Seu palpite</span>
                      <span className="text-white font-mono font-bold text-xl tabular-nums">
                        {pred.prediction.goals1} – {pred.prediction.goals2}
                      </span>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm text-center">Você ainda não deu palpite</p>
                  )}
                </div>

                <button
                  onClick={() => navigate('/meus-palpites', { state: { scrollToGame: game.id, phase: game.phase } })}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 font-medium text-sm transition-colors rounded-b-2xl"
                >
                  {pred ? 'Editar Palpite' : 'Dar Palpite'}
                </button>
              </div>
            )
          })}
        </div>
      ) : liveGames.length === 0 ? (
        <p className="text-slate-500 text-sm">Nenhum jogo agendado no momento.</p>
      ) : null}

      {/* navegação rápida */}
      <div className="flex gap-3 w-full max-w-sm">
        {navButtons.map(b => (
          <Link
            key={b.to}
            to={b.to}
            className="flex-1 flex flex-col items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl py-4 transition-colors"
          >
            <span className="text-2xl">{b.icon}</span>
            <span className="text-slate-300 text-xs font-medium">{b.label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

// ── Landing (deslogado) ───────────────────────────────────────────────────────

function Landing() {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 gap-8">
      <div className="flex flex-col items-center gap-3">
        <span className="text-6xl">⚽</span>
        <h1 className="text-4xl font-black text-white">Bolãozinho da Copa</h1>
        <p className="text-slate-400 text-lg max-w-sm">
          Faça seu palpitinho, para jogar com seus amiguinho.
        </p>
      </div>

      <button
        onClick={() => navigate('/login')}
        className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-3 rounded-xl text-lg transition-colors shadow-lg"
      >
        Conecte-se
      </button>

      <div className="flex gap-8 text-slate-500 text-sm">
        <div className="flex flex-col items-center gap-1"><span className="text-2xl">🏆</span><span>Ranking</span></div>
        <div className="flex flex-col items-center gap-1"><span className="text-2xl">📊</span><span>Resultados</span></div>
        <div className="flex flex-col items-center gap-1"><span className="text-2xl">🎯</span><span>Palpites</span></div>
      </div>
    </div>
  )
}

// ── Export ────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { user, loading } = useAuth()
  if (loading) return <p className="text-slate-400 p-6">Carregando...</p>
  return user ? <Dashboard /> : <Landing />
}
