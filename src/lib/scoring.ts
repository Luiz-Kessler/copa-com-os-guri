export const POINTS = {
  exact: 3,   // acertou vencedor/empate + placar exato (1+2)
  close: 2,   // acertou vencedor + placar com 1 gol de diferença no total (1+1)
  winner: 1,  // acertou vencedor ou empate
  wrong: 0,
}

type Score = { goals1: number; goals2: number }

function winner(s: Score): 'team1' | 'team2' | 'draw' {
  if (s.goals1 > s.goals2) return 'team1'
  if (s.goals2 > s.goals1) return 'team2'
  return 'draw'
}

export function calcPoints(prediction: Score, result: Score): number {
  const winnerCorrect = winner(prediction) === winner(result)
  if (!winnerCorrect) return POINTS.wrong

  if (prediction.goals1 === result.goals1 && prediction.goals2 === result.goals2) {
    return POINTS.exact
  }

  const totalDiff =
    Math.abs(prediction.goals1 - result.goals1) +
    Math.abs(prediction.goals2 - result.goals2)
  if (totalDiff === 1) return POINTS.close

  return POINTS.winner
}
