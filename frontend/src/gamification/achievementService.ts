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


export function evaluateModelAchievements(source: string): void {
  if (!source || typeof source !== 'string') return

  // Remove comments before analysing the model.
  const cleanSource = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')

  const hasAssociation =
    /^\s*(?:\d+(?:\.\.\d+)?|\*)\s*--\s*(?:\d+(?:\.\.\d+)?|\*)\s+\w+/m.test(cleanSource)

  const hasInheritance =
    /\bisA\s+\w+\s*;/i.test(cleanSource) ||
    /\bextends\s+\w+/i.test(cleanSource)

  const hasStateMachine =
    /^\s*sm\s*\{/m.test(cleanSource)

  console.log('[Achievement Detection]', {
    hasAssociation,
    hasInheritance,
    hasStateMachine,
  })

  if (hasAssociation || hasInheritance) {
    awardAchievement('modeling-explorer')
  }

  if (hasStateMachine) {
    awardAchievement('state-machine-designer')
  }
}


import { useEvidenceStore } from '../stores/evidenceStore'
import type { EvidenceActivity } from '../stores/evidenceStore'
import { useSessionStore } from '../stores/sessionStore'
import { getCompileSourceSnapshot } from '../lib/compileSource'

export function recordActivityEvidence(
  activity: EvidenceActivity,
  referenceId: string,
  details: Record<string, string>,
): void {
  const snapshot = getCompileSourceSnapshot()
  const modelId = useSessionStore.getState().modelId ?? null

  const evidence = {
    id: `${activity}-${referenceId}-${Date.now()}`,
    activity,
    referenceId,
    modelId,
    sourceSignature: snapshot.signature,
    timestamp: new Date().toISOString(),
    details,
  }

  useEvidenceStore.getState().addEvidence(evidence)

  const achievementByActivity = {
    test: 'test-creator',
    requirement: 'requirement-reviewer',
    bug: 'bug-hunter',
  } as const

  awardAchievement(achievementByActivity[activity])
}
