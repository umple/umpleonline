
export type AchievementId =
  | 'first-model'
  | 'code-generator'
  | 'execution-explorer'

export interface AchievementDefinition {
  id: AchievementId
  title: string
  description: string
  icon: string
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-model',
    title: 'First Model',
    description: 'Successfully generate your first model diagram.',
    icon: '🏗️',
  },
  {
    id: 'code-generator',
    title: 'Code Generator',
    description: 'Successfully generate source code for a model.',
    icon: '⚙️',
  },
  {
    id: 'execution-explorer',
    title: 'Execution Explorer',
    description: 'Successfully execute generated code.',
    icon: '🚀',
  },
]

