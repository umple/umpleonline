export type AchievementId =
  | 'first-model'
  | 'modeling-explorer'
  | 'state-machine-designer'
  | 'code-generator'
  | 'execution-explorer'
  | 'test-creator'
  | 'requirement-reviewer'
  | 'bug-hunter'

export interface AchievementDefinition {
  id: AchievementId
  title: string
  description: string
  icon: string
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-model',
    title: 'First Steps',
    description: 'Successfully generate your first model diagram.',
    icon: '🏗️',
  },
  {
    id: 'modeling-explorer',
    title: 'Modeling Explorer',
    description: 'Explore object-oriented modeling concepts such as associations and inheritance.',
    icon: '🧩',
  },
  {
    id: 'state-machine-designer',
    title: 'State Machine Designer',
    description: 'Create and generate a model containing a state machine.',
    icon: '🔄',
  },
  {
    id: 'code-generator',
    title: 'Code Generator',
    description: 'Generate source code from an Umple model.',
    icon: '⚙️',
  },
  {
    id: 'execution-explorer',
    title: 'Execution Explorer',
    description: 'Successfully execute a generated program.',
    icon: '🚀',
  },
    {
    id: 'test-creator',
    title: 'Test Creator',
    description: 'Create and successfully pass a test case for an executable model.',
    icon: '🧪',
  },
  {
    id: 'requirement-reviewer',
    title: 'Requirement Reviewer',
    description: 'Complete a requirement review with a linked model element and documented evidence.',
    icon: '📋',
  },
  {
    id: 'bug-hunter',
    title: 'Bug Hunter',
    description: 'Document and verify a reproducible bug with expected and actual behaviour.',
    icon: '🐛',
  },
]

