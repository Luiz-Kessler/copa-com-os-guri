import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  writeBatch,
  getDocs,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import type { Game, AppUser, Prediction } from './types'
import { calcPoints } from './scoring'

// ── Games ────────────────────────────────────────────────────────────────────

export function subscribeGames(cb: (games: Game[]) => void) {
  const q = query(collection(db, 'games'), orderBy('date', 'asc'))
  return onSnapshot(q, snap => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Game)))
  })
}

export async function addGame(data: Omit<Game, 'id'>) {
  await addDoc(collection(db, 'games'), data)
}

export async function updateGameResult(gameId: string, result: { goals1: number; goals2: number }) {
  await updateDoc(doc(db, 'games', gameId), { result })
  const predsSnap = await getDocs(query(collection(db, 'predictions'), where('gameId', '==', gameId)))
  const batch = writeBatch(db)
  predsSnap.forEach(d => {
    const pred = d.data() as Prediction
    batch.update(d.ref, { points: calcPoints(pred.prediction, result) })
  })
  await batch.commit()
}

export async function deleteGame(gameId: string) {
  await deleteDoc(doc(db, 'games', gameId))
}

export async function syncResultsFromApi(): Promise<number> {
  const token = import.meta.env.VITE_FOOTBALL_DATA_TOKEN
  const res = await fetch('/api/football/v4/competitions/WC/matches?status=FINISHED', {
    headers: { 'X-Auth-Token': token },
  })
  if (!res.ok) throw new Error(`API ${res.status}`)

  const { matches } = await res.json() as {
    matches: Array<{ id: number; score: { fullTime: { home: number | null; away: number | null } } }>
  }
  const finished = matches.filter(m => m.score.fullTime.home !== null && m.score.fullTime.away !== null)

  const gamesSnap = await getDocs(collection(db, 'games'))
  const games = gamesSnap.docs.map(d => ({ firestoreId: d.id, ...d.data() as Game }))

  let updated = 0
  for (const apiMatch of finished) {
    const game = games.find(g => g.externalId === apiMatch.id)
    if (!game) continue
    const result = { goals1: apiMatch.score.fullTime.home!, goals2: apiMatch.score.fullTime.away! }
    if (game.result?.goals1 === result.goals1 && game.result?.goals2 === result.goals2) continue
    await updateGameResult(game.firestoreId, result)
    updated++
  }
  return updated
}

// ── Users ─────────────────────────────────────────────────────────────────────

export function subscribeUsers(cb: (users: AppUser[]) => void) {
  const q = query(collection(db, 'users'), orderBy('displayName', 'asc'))
  return onSnapshot(q, snap => {
    cb(snap.docs.map(d => ({ uid: d.id, ...d.data() } as AppUser)))
  })
}

export function subscribeUserDoc(uid: string, cb: (user: AppUser | null) => void) {
  return onSnapshot(doc(db, 'users', uid), snap => {
    cb(snap.exists() ? ({ uid: snap.id, ...snap.data() } as AppUser) : null)
  })
}

export async function createUserDoc(uid: string, displayName: string, email: string) {
  await setDoc(doc(db, 'users', uid), { displayName, email })
}

export async function updateUserManualHits(uid: string, hits: { winner: number; close: number; exact: number }) {
  await updateDoc(doc(db, 'users', uid), { manualHits: hits })
}

// ── Predictions ──────────────────────────────────────────────────────────────

export function subscribePredictions(cb: (predictions: Prediction[]) => void) {
  return onSnapshot(collection(db, 'predictions'), snap => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Prediction)))
  })
}

export async function deleteUserData(uid: string) {
  const predsSnap = await getDocs(query(collection(db, 'predictions'), where('userId', '==', uid)))
  const batch = writeBatch(db)
  batch.delete(doc(db, 'users', uid))
  predsSnap.forEach(d => batch.delete(d.ref))
  await batch.commit()
}

export function subscribeUserPredictions(userId: string, cb: (predictions: Prediction[]) => void) {
  const q = query(collection(db, 'predictions'), where('userId', '==', userId))
  return onSnapshot(q, snap => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Prediction)))
  })
}

export async function upsertPrediction(
  userId: string,
  gameId: string,
  prediction: { goals1: number; goals2: number },
  result: { goals1: number; goals2: number } | null
) {
  const points = result ? calcPoints(prediction, result) : null
  const snap = await getDocs(
    query(
      collection(db, 'predictions'),
      where('userId', '==', userId),
      where('gameId', '==', gameId)
    )
  )
  if (snap.empty) {
    await addDoc(collection(db, 'predictions'), { userId, gameId, prediction, points })
  } else {
    await updateDoc(snap.docs[0].ref, { prediction, points })
  }
}
