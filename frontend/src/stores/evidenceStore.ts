import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type EvidenceActivity = 'test' | 'requirement' | 'bug'

export interface EvidenceRecord {
  id: string
  activity: EvidenceActivity
  referenceId: string
  modelId: string | null
  sourceSignature: string
  timestamp: string
  details: Record<string, string>
}

interface EvidenceState {
  records: EvidenceRecord[]
  addEvidence: (record: EvidenceRecord) => void
}

export const useEvidenceStore = create<EvidenceState>()(
  persist(
    (set) => ({
      records: [],
      addEvidence: (record) =>
        set((state) => {
          const exists = state.records.some(
            (item) =>
              item.activity === record.activity &&
              item.referenceId === record.referenceId &&
              item.sourceSignature === record.sourceSignature,
          )

          if (exists) return state

          return { records: [...state.records, record] }
        }),
    }),
    {
      name: 'umple-evidence-v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
)
