export interface LevelInfo {
  level: number
  title: string
  minPoints: number
  maxPoints: number
}

export interface EvaluationDimension {
  id: string
  name: string
  weight: number
  description: string
}

export interface DimensionScore {
  id: string
  name: string
  score: number
  weightedPoints: number
}

export interface CalculateResult {
  dimensionScores: DimensionScore[]
  totalEarned: number
}

export interface CalculatePointsOptions {
  completionType: 'continuous' | 'checkin' | 'hybrid'
  totalDays?: number
  completedDays?: number
  isConditionMet?: boolean
}

export function calculatePoints(
  totalPoints: number,
  dimensions: EvaluationDimension[],
  scores: { id: string; score: number }[],
  options?: CalculatePointsOptions
): CalculateResult {
  let basePoints = totalPoints

  if (options?.completionType === 'continuous' && options.totalDays) {
    basePoints = totalPoints / options.totalDays
  } else if (options?.completionType === 'hybrid') {
    if (options.isConditionMet && options.completedDays) {
      basePoints = totalPoints / options.completedDays
    } else if (options.totalDays) {
      basePoints = totalPoints / options.totalDays
    }
  }

  let totalEarned = 0
  const dimensionScores: DimensionScore[] = []

  for (const score of scores) {
    const dimension = dimensions.find(d => d.id === score.id)
    if (dimension) {
      const weightedPoints = basePoints * dimension.weight * (score.score / 100)
      dimensionScores.push({
        id: score.id,
        name: dimension.name,
        score: score.score,
        weightedPoints
      })
      totalEarned += weightedPoints
    }
  }

  return { dimensionScores, totalEarned }
}

export const LEVEL_THRESHOLDS = [
  { level: 1, points: 0, title: '新手上路' },
  { level: 2, points: 100, title: '初露锋芒' },
  { level: 3, points: 200, title: '渐入佳境' },
  { level: 4, points: 300, title: '小有成就' },
  { level: 5, points: 500, title: '持之以恒' }
]

export const MAX_LEVEL_POINTS = 800

const LEVELS: LevelInfo[] = [
  { level: 1, title: '新手上路', minPoints: 0, maxPoints: 100 },
  { level: 2, title: '初露锋芒', minPoints: 100, maxPoints: 200 },
  { level: 3, title: '渐入佳境', minPoints: 200, maxPoints: 300 },
  { level: 4, title: '小有成就', minPoints: 300, maxPoints: 500 },
  { level: 5, title: '持之以恒', minPoints: 500, maxPoints: MAX_LEVEL_POINTS }
]

export function getLevelByPoints(totalPoints: number): LevelInfo {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalPoints >= LEVELS[i].minPoints) {
      return LEVELS[i]
    }
  }
  return LEVELS[0]
}

export function getPointsToNextLevel(totalPoints: number): number {
  const currentLevel = getLevelByPoints(totalPoints)
  if (currentLevel.maxPoints >= MAX_LEVEL_POINTS && totalPoints >= MAX_LEVEL_POINTS) return 0
  return currentLevel.maxPoints - totalPoints
}

export function getProgressToNextLevel(totalPoints: number): number {
  const currentLevel = getLevelByPoints(totalPoints)
  if (currentLevel.maxPoints >= MAX_LEVEL_POINTS && totalPoints >= MAX_LEVEL_POINTS) return 100
  const pointsInLevel = totalPoints - currentLevel.minPoints
  const pointsNeeded = currentLevel.maxPoints - currentLevel.minPoints
  if (pointsNeeded <= 0) return 100
  return Math.round((pointsInLevel / pointsNeeded) * 100)
}
