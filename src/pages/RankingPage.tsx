import { useEffect, useState } from 'react'
import { subscribeUsers, subscribePredictions } from '../lib/firestore'
import type { AppUser, Prediction, RankingEntry } from '../lib/types'
import { POINTS } from '../lib/scoring'
import { titleCase } from '../lib/utils'

function HitBadge({ dot, text, count, bonus }: {
  dot: string; text: string; count: number; bonus: string
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 min-w-10">
      <div className="flex items-center gap-1">
        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
        <span className={`text-sm font-bold ${text}`}>{count}</span>
      </div>
      <span className="text-slate-500 text-xs whitespace-nowrap">{bonus}</span>
    </div>
  )
}

export default function RankingPage() {
  const [users, setUsers] = useState<AppUser[]>([])
  const [predictions, setPredictions] = useState<Prediction[]>([])

  useEffect(() => {
    const unsub1 = subscribeUsers(setUsers)
    const unsub2 = subscribePredictions(setPredictions)
    return () => { unsub1(); unsub2() }
  }, [])

  const ranking: RankingEntry[] = users
    .filter(u => !u.isAdmin)
    .map(u => {
      const preds = predictions.filter(p => p.userId === u.uid && p.points !== null)
      const m = u.manualHits ?? { winner: 0, close: 0, exact: 0 }
      const totalPoints = preds.reduce((s, p) => s + (p.points ?? 0), 0)
        + m.winner * 1 + m.close * 1 + m.exact * 2
      const exactHits  = preds.filter(p => p.points === POINTS.exact).length + m.exact
      const closeHits  = preds.filter(p => p.points === POINTS.close).length + m.close
      const winnerHits = preds.filter(p => (p.points ?? 0) > 0).length + m.winner
      return { user: u, totalPoints, exactHits, closeHits, winnerHits }
    })
    .sort((a, b) => b.totalPoints - a.totalPoints || b.exactHits - a.exactHits)

  const medals = ['🥇', '🥈', '🥉']

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Classificação</h1>

      {ranking.length === 0 ? (
        <p className="text-slate-400">Nenhum participante cadastrado ainda.</p>
      ) : (
        <div className="space-y-3">
          {ranking.map((entry, i) => (
            <div
              key={entry.user.uid}
              className={`bg-slate-800 rounded-xl border px-4 py-3 flex items-center gap-3 ${
                i === 0 ? 'border-yellow-600/50 bg-yellow-900/10' : 'border-slate-700'
              }`}
            >
              <span className="text-xl w-8 text-center shrink-0">
                {medals[i] ?? <span className="text-slate-400 font-bold text-sm">{i + 1}</span>}
              </span>

              <span className="text-white font-bold flex-1 truncate">{titleCase(entry.user.displayName)}</span>

              <div className="flex items-center gap-3 shrink-0">
                <HitBadge dot="bg-yellow-400" text="text-yellow-400" count={entry.winnerHits} bonus="+1pt" />
                <HitBadge dot="bg-blue-500"   text="text-blue-400"   count={entry.closeHits}  bonus="+1pt" />
                <HitBadge dot="bg-green-500"  text="text-green-400"  count={entry.exactHits}  bonus="+2pts" />
              </div>

              <span className="text-green-400 font-black text-xl tabular-nums w-10 text-right shrink-0">
                {entry.totalPoints}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 flex gap-4 text-xs text-slate-500 flex-wrap">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />
          Vencedor/empate = +1pt
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
          1 gol de diferença = +1pt
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
          Placar exato = +2pts
        </span>
      </div>
    </div>
  )
}
