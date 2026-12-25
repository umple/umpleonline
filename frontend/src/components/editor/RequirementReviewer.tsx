import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react'
import { recordActivityEvidence } from '../../gamification/achievementService'

type ReviewStatus = 'pending' | 'satisfied' | 'unresolved'

interface Requirement {
  id: string
  title: string
  description: string
  modelElement: string
  notes: string
  status: ReviewStatus
}

const STORAGE_KEY = 'umple-requirement-reviews-v1'

function loadRequirements(): Requirement[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

export function RequirementReviewer() {
  const [requirements, setRequirements] = useState<Requirement[]>(loadRequirements)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [modelElement, setModelElement] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requirements))
  }, [requirements])

  function addRequirement() {
    if (!title.trim() || !description.trim()) return

    setRequirements((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title: title.trim(),
        description: description.trim(),
        modelElement: '',
        notes: '',
        status: 'pending',
      },
    ])

    setTitle('')
    setDescription('')
  }

  function updateRequirement(id: string, updates: Partial<Requirement>) {
    setRequirements((current) =>
      current.map((item) => {
        if (item.id !== id) return item

        const updated = { ...item, ...updates }

        if (
          (updated.status === 'satisfied' || updated.status === 'unresolved') &&
          updated.modelElement.trim() &&
          updated.notes.trim()
        ) {
          recordActivityEvidence('requirement', id, {
            title: updated.title,
            modelElement: updated.modelElement,
            reviewNotes: updated.notes,
            status: updated.status,
          })
        }

        return updated
      }),
    )
  }

  const reviewedCount = requirements.filter(
    (item) => item.status === 'satisfied' || item.status === 'unresolved',
  ).length

  return (
    <div className="flex-1 min-h-0 overflow-auto bg-surface-0 p-3">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">Requirement Reviewer</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Record requirements and assess whether your Umple model satisfies them.
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Requirement title or ID (e.g. REQ-01)"
            className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the requirement"
            rows={3}
            className="w-full resize-y rounded-md border border-border bg-surface-1 px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <button
            onClick={addRequirement}
            disabled={!title.trim() || !description.trim()}
            className="inline-flex w-fit items-center gap-1.5 rounded-md bg-brand px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            Add requirement
          </button>
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Review records</h3>
          <span className="text-xs text-ink-muted">
            {reviewedCount}/{requirements.length} reviewed
          </span>
        </div>

        {requirements.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-faint">
            No requirements yet. Add your first requirement above.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {requirements.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-border bg-surface-1 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {item.status === 'pending' ? (
                      <Circle className="size-4 shrink-0 text-ink-faint" />
                    ) : (
                      <CheckCircle2 className="size-4 shrink-0 text-status-success" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink">{item.title}</p>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-ink-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setRequirements((current) => current.filter((r) => r.id !== item.id))
                    }
                    aria-label={`Delete ${item.title}`}
                    className="shrink-0 rounded p-1 text-ink-faint hover:text-status-error"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                <div className="mt-3 grid gap-2">
                  <input
                    value={item.modelElement}
                    onChange={(event) =>
                      updateRequirement(item.id, { modelElement: event.target.value })
                    }
                    placeholder="Related model element (e.g. AgentSystem)"
                    className="w-full rounded-md border border-border bg-surface-0 px-2.5 py-2 text-xs text-ink outline-none focus:border-brand"
                  />
                  <textarea
                    value={item.notes}
                    onChange={(event) =>
                      updateRequirement(item.id, { notes: event.target.value })
                    }
                    placeholder="Review notes and evidence"
                    rows={2}
                    className="w-full resize-y rounded-md border border-border bg-surface-0 px-2.5 py-2 text-xs text-ink outline-none focus:border-brand"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-muted">Review status:</span>
                    <select
                      value={item.status}
                      onChange={(event) =>
                        updateRequirement(item.id, {
                          status: event.target.value as ReviewStatus,
                        })
                      }
                      className="rounded-md border border-border bg-surface-0 px-2 py-1.5 text-xs text-ink"
                    >
                      <option value="pending">Not Reviewed</option>
                      <option value="satisfied">Satisfied</option>
                      <option value="unresolved">Unresolved</option>
                    </select>
                  </div>
                  {(item.status === 'satisfied' || item.status === 'unresolved') &&
                    (!item.modelElement.trim() || !item.notes.trim()) && (
                      <p className="text-xs text-status-error">
                        Add a model element and review notes to complete this review.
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
