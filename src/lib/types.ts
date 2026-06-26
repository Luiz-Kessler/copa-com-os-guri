export interface Game {
  id: string
  team1: string | null
  team2: string | null
  date: string
  phase: 'grupos' | 'repescagem' | 'oitavas' | 'quartas' | 'semi' | 'terceiro' | 'final'
  group?: string
  result: { goals1: number; goals2: number } | null
  externalId?: number
}

export interface AppUser {
  uid: string
  displayName: string
  email: string
  isAdmin?: boolean
  manualHits?: { winner: number; close: number; exact: number }
}

export interface Prediction {
  id: string
  userId: string   // Firebase Auth UID
  gameId: string
  prediction: { goals1: number; goals2: number }
  points: number | null
}

export interface RankingEntry {
  user: AppUser
  totalPoints: number
  exactHits: number
  closeHits: number
  winnerHits: number
}
