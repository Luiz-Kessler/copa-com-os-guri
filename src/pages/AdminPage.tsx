import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { useAuth } from '../contexts/AuthContext'
import { subscribeGames, subscribeUsers, subscribePredictions, updateGameResult, deleteGame, deleteUserData, updateUserManualHits, syncResultsFromApi } from '../lib/firestore'
import type { Game, AppUser, Prediction } from '../lib/types'
import { POINTS } from '../lib/scoring'
import { getTeamName } from '../lib/flags'
import { titleCase } from '../lib/utils'
import { useNavigate } from 'react-router-dom'

function Select({ label, children, ...props }: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div>
      <label className="text-slate-400 text-xs block mb-1">{label}</label>
      <select {...props}
        className="w-full bg-slate-700 text-white rounded-lg px-3 py-2 border border-slate-600 focus:outline-none focus:border-green-500 text-sm">
        {children}
      </select>
    </div>
  )
}

function GameResultRow({ game }: { game: Game }) {
  const [g1, setG1] = useState(game.result?.goals1.toString() ?? '')
  const [g2, setG2] = useState(game.result?.goals2.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState(false)

  async function handleSave() {
    const goals1 = parseInt(g1)
    const goals2 = parseInt(g2)
    if (isNaN(goals1) || isNaN(goals2)) return
    setSaving(true)
    await updateGameResult(game.id, { goals1, goals2 })
    setSaving(false)
    setFlash(true)
    setTimeout(() => setFlash(false), 1800)
  }

  return (
    <div className="bg-slate-800 rounded-xl p-3 border border-slate-700 flex items-center gap-3 flex-wrap">
      <span className="text-slate-400 text-xs min-w-12">
        {new Date(game.date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })}
      </span>
      <span className="text-white font-medium flex-1 text-sm">
        {game.team1 ? getTeamName(game.team1) : 'A definir'} × {game.team2 ? getTeamName(game.team2) : 'A definir'}
      </span>
      <div className="flex items-center gap-2">
        <input type="number" min={0} value={g1} onChange={e => setG1(e.target.value)}
          className="w-12 bg-slate-700 text-white text-center rounded px-2 py-1 text-sm border border-slate-600" />
        <span className="text-slate-400">×</span>
        <input type="number" min={0} value={g2} onChange={e => setG2(e.target.value)}
          className="w-12 bg-slate-700 text-white text-center rounded px-2 py-1 text-sm border border-slate-600" />
        <button onClick={handleSave} disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-3 py-1 rounded text-sm transition-colors min-w-15">
          {saving ? '...' : flash ? '✓' : 'Salvar'}
        </button>
        <button onClick={() => deleteGame(game.id)}
          className="text-red-400 hover:text-red-300 px-2 py-1 text-sm transition-colors">
          ✕
        </button>
      </div>
    </div>
  )
}

function TabResultados({ games }: { games: Game[] }) {
  const phases: Array<{ value: Game['phase'] | 'all'; label: string }> = [
    { value: 'all',        label: 'Todos'    },
    { value: 'grupos',     label: 'Grupos'   },
    { value: 'repescagem', label: 'Segunda Fase' },
    { value: 'oitavas',    label: 'Oitavas'  },
    { value: 'quartas',    label: 'Quartas'  },
    { value: 'semi',       label: 'Semi'     },
    { value: 'terceiro',   label: '3º Lugar' },
    { value: 'final',      label: 'Final'    },
  ]
  const [phase, setPhase] = useState<Game['phase'] | 'all'>('all')
  const [showOnlyPending, setShowOnlyPending] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  async function handleSync() {
    setSyncing(true)
    setSyncMsg(null)
    try {
      const count = await syncResultsFromApi()
      setSyncMsg(count > 0 ? `${count} jogo(s) atualizado(s)` : 'Nenhum jogo novo para atualizar')
    } catch (e) {
      setSyncMsg(`Erro: ${(e as Error).message}`)
    } finally {
      setSyncing(false)
    }
  }

  const visible = games
    .filter(g => phase === 'all' || g.phase === phase)
    .filter(g => !showOnlyPending || g.result === null)

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap items-center justify-between">
        <div className="flex gap-3 flex-wrap items-center">
          <Select label="Fase" value={phase} onChange={e => setPhase(e.target.value as Game['phase'] | 'all')}>
            {phases.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
          <label className="flex items-center gap-2 text-slate-400 text-sm cursor-pointer mt-4">
            <input type="checkbox" checked={showOnlyPending} onChange={e => setShowOnlyPending(e.target.checked)}
              className="accent-green-500" />
            Só sem resultado
          </label>
        </div>
        <div className="flex flex-col items-end gap-1 mt-4">
          <button onClick={handleSync} disabled={syncing}
            className="bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors">
            {syncing ? 'Sincronizando...' : 'Sincronizar da API'}
          </button>
          {syncMsg && <span className="text-xs text-slate-400">{syncMsg}</span>}
        </div>
      </div>
      <div className="space-y-2">
        {visible.length === 0 && <p className="text-slate-500 text-sm">Nenhum jogo encontrado.</p>}
        {visible.map(g => <GameResultRow key={g.id} game={g} />)}
      </div>
    </div>
  )
}

type HitCounts = { winner: number; close: number; exact: number }

function ManualHitsEditor({
  user,
  predCounts,
  onClose,
}: {
  user: AppUser
  predCounts: HitCounts
  onClose: () => void
}) {
  const m = user.manualHits ?? { winner: 0, close: 0, exact: 0 }
  const [mWinner, setMWinner] = useState(m.winner)
  const [mClose, setMClose]   = useState(m.close)
  const [mExact, setMExact]   = useState(m.exact)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState(false)

  const dWinner = predCounts.winner + mWinner
  const dClose  = predCounts.close  + mClose
  const dExact  = predCounts.exact  + mExact
  const totalPts = dWinner * 1 + dClose * 1 + dExact * 2

  async function handleSave() {
    setSaving(true)
    await updateUserManualHits(user.uid, { winner: mWinner, close: mClose, exact: mExact })
    setSaving(false)
    setFlash(true)
    setTimeout(() => { setFlash(false); onClose() }, 1000)
  }

  const rows: Array<{
    label: string; dot: string; color: string
    displayed: number; onMinus: () => void; onPlus: () => void
    cost: number; bonus: string
  }> = [
    {
      label: 'Vencedor', dot: 'bg-yellow-400', color: 'text-yellow-400',
      displayed: dWinner, onMinus: () => setMWinner(v => v - 1), onPlus: () => setMWinner(v => v + 1),
      cost: 1, bonus: '+1pt cada',
    },
    {
      label: 'Próximo', dot: 'bg-blue-500', color: 'text-blue-400',
      displayed: dClose, onMinus: () => setMClose(v => v - 1), onPlus: () => setMClose(v => v + 1),
      cost: 1, bonus: '+1pt cada',
    },
    {
      label: 'Exato', dot: 'bg-green-500', color: 'text-green-400',
      displayed: dExact, onMinus: () => setMExact(v => v - 1), onPlus: () => setMExact(v => v + 1),
      cost: 2, bonus: '+2pts cada',
    },
  ]

  return (
    <div className="border-t border-slate-700 px-3 py-3 bg-slate-900/40 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide">Ajustar Acertos</p>
        <span className="text-green-400 font-black text-lg tabular-nums">{totalPts} pts</span>
      </div>

      <div className="space-y-2">
        {rows.map(({ label, dot, color, displayed, onMinus, onPlus, cost, bonus }) => (
          <div key={label} className="flex items-center gap-3">
            <span className={`flex items-center gap-1.5 text-sm w-24 shrink-0 ${color}`}>
              <span className={`w-2 h-2 rounded-full ${dot}`} />
              {label}
            </span>
            <button
              onClick={onMinus}
              disabled={totalPts - cost < 0}
              className="w-7 h-7 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-lg font-bold flex items-center justify-center transition-colors">
              −
            </button>
            <span className="text-white font-bold text-lg w-6 text-center tabular-nums">{displayed}</span>
            <button
              onClick={onPlus}
              className="w-7 h-7 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold flex items-center justify-center transition-colors">
              +
            </button>
            <span className="text-slate-500 text-xs ml-1">{bonus}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button onClick={handleSave} disabled={saving}
          className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
          {saving ? '...' : flash ? '✓ Salvo' : 'Salvar'}
        </button>
        <button onClick={onClose}
          className="px-4 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium py-2 rounded-lg transition-colors">
          Cancelar
        </button>
      </div>
    </div>
  )
}

function TabUsuarios({ users, predictions }: { users: AppUser[]; predictions: Prediction[] }) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [deleting, setDeleting]     = useState<string | null>(null)
  const [error, setError]           = useState<string | null>(null)
  const [adjusting, setAdjusting]   = useState<string | null>(null)

  function predCountsFor(uid: string): HitCounts {
    const preds = predictions.filter(p => p.userId === uid && p.points !== null)
    return {
      winner: preds.filter(p => (p.points ?? 0) > 0).length,
      close:  preds.filter(p => p.points === POINTS.close).length,
      exact:  preds.filter(p => p.points === POINTS.exact).length,
    }
  }

  async function handleDelete(uid: string) {
    setDeleting(uid)
    setError(null)
    try {
      await deleteUserData(uid)
      setConfirming(null)
    } catch (e) {
      setError(`Erro ao remover: ${(e as Error).message}`)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg">
          {error}
        </div>
      )}
      {users.length === 0 && (
        <p className="text-slate-500 text-sm">Nenhum usuário cadastrado ainda.</p>
      )}
      {users.map(u => {
        const counts = predCountsFor(u.uid)
        const m = u.manualHits ?? { winner: 0, close: 0, exact: 0 }
        const totalPts = (counts.winner + m.winner) + (counts.close + m.close) + (counts.exact + m.exact) * 2

        return (
          <div key={u.uid} className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="p-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-white font-medium text-sm">{titleCase(u.displayName)}</p>
                <p className="text-slate-500 text-xs">{u.email}</p>
              </div>
              <span className="text-green-400 font-bold text-sm tabular-nums mr-auto ml-3">
                {totalPts} pts
              </span>
              {confirming === u.uid ? (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs">Confirmar?</span>
                  <button
                    onClick={() => handleDelete(u.uid)}
                    disabled={deleting === u.uid}
                    className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs px-3 py-1 rounded-lg transition-colors">
                    {deleting === u.uid ? '...' : 'Sim, remover'}
                  </button>
                  <button
                    onClick={() => setConfirming(null)}
                    disabled={deleting === u.uid}
                    className="text-slate-400 hover:text-white text-xs px-2 py-1 transition-colors">
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setAdjusting(adjusting === u.uid ? null : u.uid)}
                    className="text-blue-400 hover:text-blue-300 text-sm transition-colors">
                    Ajustar
                  </button>
                  <button onClick={() => setConfirming(u.uid)}
                    className="text-red-400 hover:text-red-300 text-sm transition-colors">
                    Remover
                  </button>
                </div>
              )}
            </div>
            {adjusting === u.uid && (
              <ManualHitsEditor
                user={u}
                predCounts={counts}
                onClose={() => setAdjusting(null)}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

type Tab = 'resultados' | 'usuarios'

export default function AdminPage() {
  const { isAdmin, loading } = useAuth()
  const navigate = useNavigate()
  const [games, setGames]           = useState<Game[]>([])
  const [users, setUsers]           = useState<AppUser[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [tab, setTab] = useState<Tab>('resultados')

  useEffect(() => {
    if (!loading && !isAdmin) navigate('/ranking', { replace: true })
  }, [isAdmin, loading, navigate])

  useEffect(() => {
    if (!isAdmin) return
    const u1 = subscribeGames(setGames)
    const u2 = subscribeUsers(setUsers)
    const u3 = subscribePredictions(setPredictions)
    return () => { u1(); u2(); u3() }
  }, [isAdmin])

  if (loading) return <p className="text-slate-400">Carregando...</p>
  if (!isAdmin) return null

  const tabClass = (t: Tab) =>
    `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
      tab === t ? 'bg-green-600 text-white' : 'text-slate-300 hover:bg-slate-700'
    }`

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Painel Admin</h1>
        <button onClick={() => signOut(auth)}
          className="text-slate-400 hover:text-white text-sm transition-colors">
          Sair
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        <button className={tabClass('resultados')} onClick={() => setTab('resultados')}>
          Resultados
        </button>
        <button className={tabClass('usuarios')} onClick={() => setTab('usuarios')}>
          Usuários ({users.length})
        </button>
      </div>

      {tab === 'resultados' && <TabResultados games={games} />}
      {tab === 'usuarios' && <TabUsuarios users={users} predictions={predictions} />}
    </div>
  )
}
