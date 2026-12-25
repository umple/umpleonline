
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { AchievementId } from '../gamification/achievementDefinitions'

interface AchievementState {
  earnedAchievements: AchievementId[]
  unlockAchievement: (id: AchievementId) => void
  hasAchievement: (id: AchievementId) => boolean
}

export const useAchievementStore = create<AchievementState>()(
  persist(
    (set, get) => ({
      earnedAchievements: [],

      unlockAchievement: (id) =>
        set((state) => {
          if (state.earnedAchievements.includes(id)) {
            return state
          }

          return {
            earnedAchievements: [...state.earnedAchievements, id],
          }
        }),

      hasAchievement: (id) =>
        get().earnedAchievements.includes(id),
    }),
    {
      name: 'umple-achievements-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        earnedAchievements: state.earnedAchievements,
      }),
    },
  ),
)

