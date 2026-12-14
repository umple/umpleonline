import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Play, Plus, Trash2, Loader2 } from 'lucide-react'
import { api } from '../../api/client'
import { getCompileSourceSnapshot } from '../../lib/compileSource'
import { getGenerateTarget } from '../../generation/targets'
import { useSessionStore } from '../../stores/sessionStore'
import { recordActivityEvidence } from '../../gamification/achievementService'

interface TestCase {
  id: string
  name: string
  expected: string
  actual?: string
  status?: 'passed' | 'failed'
  error?: string
}

const STORAGE_KEY = 'umple-test-cases-v1'

function loadTests(): TestCase[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

function normalizeOutput(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/^For main method in class .*:\s*/gm, '')
    .trim()
}
export function TestCreator() {
  const [tests, setTests] = useState<TestCase[]>(loadTests)
  const [name, setName] = useState('')
  const [expected, setExpected] = useState('')
  const [runningId, setRunningId] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tests))
  }, [tests])

  function addTest() {
    if (!name.trim() || !expected.trim()) return

    setTests((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: name.trim(),
        expected,
      },
    ])
    setName('')
    setExpected('')
  }

  async function runTest(test: TestCase) {
    if (runningId) return

    setRunningId(test.id)

    try {
      const snapshot = getCompileSourceSnapshot()
      const { modelId, generateTargetId } = useSessionStore.getState()
      const target = getGenerateTarget(generateTargetId)
      const language = target?.executable ? target.id : 'Java'

      const result = await api.execute({
        code: snapshot.activeCode,
        language,
        activeTabId: snapshot.activeTabId,
        tabs: snapshot.tabs,
        modelId: modelId ?? undefined,
      })

      const actual = result.output || ''
      const passed =
        !result.errors &&
        normalizeOutput(actual) === normalizeOutput(test.expected)

      setTests((current) =>
        current.map((item) =>
          item.id === test.id
            ? {
                ...item,
                actual,
                status: passed ? 'passed' : 'failed',
                error: result.errors || undefined,
              }
            : item,
        ),
      )

      if (passed) {
        recordActivityEvidence('test', test.id, {
          testName: test.name,
          expectedOutput: test.expected,
          actualOutput: actual,
          result: 'passed',
        })
      }
    } catch (error) {
      setTests((current) =>
        current.map((item) =>
          item.id === test.id
            ? {
                ...item,
                status: 'failed',
                error: error instanceof Error ? error.message : 'Test execution failed',
              }
            : item,
        ),
      )
    } finally {
      setRunningId(null)
    }
  }

  function deleteTest(id: string) {
    setTests((current) => current.filter((test) => test.id !== id))
  }

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-surface-0 p-3">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">Create a test case</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Run your current Umple model and compare its output with the expected result.
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Test name"
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
            placeholder="Expected program output"
            rows={3}
            className="w-full resize-y rounded-md border border-border bg-surface-1 px-3 py-2 font-mono text-xs text-ink outline-none focus:border-brand"
          />
          <button
            onClick={addTest}
            disabled={!name.trim() || !expected.trim()}
            className="inline-flex w-fit items-center gap-1.5 rounded-md bg-brand px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            Add test
          </button>
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Your test cases</h3>
          <span className="text-xs text-ink-muted">{tests.length} saved</span>
        </div>

        {tests.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-faint">
            No tests yet. Create your first test above.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {tests.map((test) => (
              <div
                key={test.id}
                className="rounded-md border border-border bg-surface-1 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">{test.name}</p>
                    {test.status === 'passed' && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-status-success">
                        <CheckCircle2 className="size-3.5" /> Passed
                      </span>
                    )}
                    {test.status === 'failed' && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-status-error">
                        <XCircle className="size-3.5" /> Failed
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => runTest(test)}
                      disabled={!!runningId}
                      className="inline-flex items-center gap-1 rounded-md bg-brand px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {runningId === test.id
                        ? <Loader2 className="size-3 animate-spin" />
                        : <Play className="size-3" />}
                      Run
                    </button>
                    <button
                      onClick={() => deleteTest(test.id)}
                      disabled={!!runningId}
                      aria-label={`Delete ${test.name}`}
                      className="rounded-md p-1.5 text-ink-faint hover:bg-surface-2 hover:text-status-error"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2">
                  <div>
                    <p className="mb-1 text-xxs font-medium text-ink-muted">EXPECTED OUTPUT</p>
                    <pre className="whitespace-pre-wrap break-words rounded bg-surface-0 p-2 font-mono text-xs text-ink">
                      {test.expected}
                    </pre>
                  </div>

                  {test.actual !== undefined && (
                    <div>
                      <p className="mb-1 text-xxs font-medium text-ink-muted">ACTUAL OUTPUT</p>
                      <pre className="whitespace-pre-wrap break-words rounded bg-surface-0 p-2 font-mono text-xs text-ink">
                        {test.actual || '(empty output)'}
                      </pre>
                    </div>
                  )}

                  {test.error && (
                    <p className="whitespace-pre-wrap text-xs text-status-error">
                      {test.error}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
