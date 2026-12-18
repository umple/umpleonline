import { useEffect, useState } from 'react'
import { Plus, Trash2, Bug, CheckCircle2 } from 'lucide-react'
import { recordActivityEvidence } from '../../gamification/achievementService'

type Severity = 'Low' | 'Medium' | 'High' | 'Critical'
type BugStatus = 'Reported' | 'Investigating' | 'Verified' | 'Fixed'

interface BugReport {
  id: string
  title: string
  description: string
  steps: string
  expected: string
  actual: string
  severity: Severity
  status: BugStatus
}

const STORAGE_KEY = 'umple-bug-reports-v1'

function loadReports(): BugReport[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

export function BugHunter() {
  const [reports, setReports] = useState<BugReport[]>(loadReports)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [steps, setSteps] = useState('')
  const [expected, setExpected] = useState('')
  const [actual, setActual] = useState('')
  const [severity, setSeverity] = useState<Severity>('Medium')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
  }, [reports])

  function addReport() {
    if (
      !title.trim() ||
      !description.trim() ||
      !steps.trim() ||
      !expected.trim() ||
      !actual.trim()
    ) return

    setReports((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title: title.trim(),
        description: description.trim(),
        steps: steps.trim(),
        expected: expected.trim(),
        actual: actual.trim(),
        severity,
        status: 'Reported',
      },
    ])

    setTitle('')
    setDescription('')
    setSteps('')
    setExpected('')
    setActual('')
    setSeverity('Medium')
  }

  function updateStatus(id: string, status: BugStatus) {
    setReports((current) => {
      const updated = current.map((report) =>
        report.id === id ? { ...report, status } : report,
      )

      const report = updated.find((item) => item.id === id)

      if (
        report &&
        status === 'Verified' &&
        report.steps.trim() &&
        report.expected.trim() &&
        report.actual.trim()
      ) {
        recordActivityEvidence('bug', id, {
          title: report.title,
          reproductionSteps: report.steps,
          expectedBehaviour: report.expected,
          actualBehaviour: report.actual,
          status: report.status,
        })
      }

      return updated
    })
  }

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-surface-0 p-3">
      <div className="mb-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Bug className="size-4" /> Bug Hunter
        </h3>
        <p className="mt-1 text-xs text-ink-muted">
          Document reproducible problems in your Umple model or its generated output.
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Bug title"
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the problem"
            rows={2}
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            placeholder="Steps to reproduce (one step per line)"
            rows={3}
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Expected behaviour"
            rows={2}
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder="Actual behaviour"
            rows={2}
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink"
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
          <button
            onClick={addReport}
            disabled={!title.trim() || !description.trim() || !steps.trim() || !expected.trim() || !actual.trim()}
            className="inline-flex w-fit items-center gap-1.5 rounded-md bg-brand px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
          >
            <Plus className="size-3.5" /> Submit bug report
          </button>
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <h3 className="mb-3 text-sm font-semibold text-ink">
          Bug reports ({reports.length})
        </h3>

        {reports.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-faint">
            No bug reports yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {reports.map((report) => (
              <div key={report.id} className="rounded-md border border-border bg-surface-1 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-ink">{report.title}</p>
                    <p className="mt-1 text-xs text-ink-muted">{report.description}</p>
                    <p className="mt-1 text-xs text-ink-faint">
                      Severity: {report.severity}
                    </p>
                  </div>
                  <button
                    onClick={() => setReports((current) => current.filter((r) => r.id !== report.id))}
                    aria-label={`Delete ${report.title}`}
                    className="rounded p-1 text-ink-faint hover:text-status-error"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                <div className="mt-3 grid gap-2 text-xs">
                  <div>
                    <p className="font-medium text-ink-muted">REPRODUCTION STEPS</p>
                    <pre className="mt-1 whitespace-pre-wrap rounded bg-surface-0 p-2 font-mono text-ink">{report.steps}</pre>
                  </div>
                  <div>
                    <p className="font-medium text-ink-muted">EXPECTED</p>
                    <p className="mt-1 whitespace-pre-wrap rounded bg-surface-0 p-2 text-ink">{report.expected}</p>
                  </div>
                  <div>
                    <p className="font-medium text-ink-muted">ACTUAL</p>
                    <p className="mt-1 whitespace-pre-wrap rounded bg-surface-0 p-2 text-ink">{report.actual}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-ink-muted">Status:</span>
                  <select
                    value={report.status}
                    onChange={(e) => updateStatus(report.id, e.target.value as BugStatus)}
                    className="rounded-md border border-border bg-surface-0 px-2 py-1.5 text-xs text-ink"
                  >
                    <option>Reported</option>
                    <option>Investigating</option>
                    <option>Verified</option>
                    <option>Fixed</option>
                  </select>
                  {report.status === 'Verified' && (
                    <span className="inline-flex items-center gap-1 text-xs text-status-success">
                      <CheckCircle2 className="size-3.5" /> Verified
                    </span>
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
