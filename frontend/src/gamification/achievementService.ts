import { toast } from 'sonner'
import { useAchievementStore } from '../stores/achievementStore'
import {
  ACHIEVEMENTS,
  type AchievementId,
} from './achievementDefinitions'

export function awardAchievement(id: AchievementId): void {
  const store = useAchievementStore.getState()

  // Prevent duplicate unlocks and notifications.
  if (store.hasAchievement(id)) {
    return
  }

  store.unlockAchievement(id)

  const achievement = ACHIEVEMENTS.find((item) => item.id === id)

  if (!achievement) {
    return
  }

  toast.success('Achievement Unlocked!', {
    description: `${achievement.icon} ${achievement.title}: ${achievement.description}`,
    duration: 5000,
  })
}

