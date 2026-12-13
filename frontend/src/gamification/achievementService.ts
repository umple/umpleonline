
import { useAchievementStore } from '../stores/achievementStore'
import type { AchievementId } from './achievementDefinitions'

export function awardAchievement(id: AchievementId): void {
  useAchievementStore.getState().unlockAchievement(id)
}

