
import { ACHIEVEMENTS } from './achievementDefinitions'
import { useAchievementStore } from '../stores/achievementStore'
import { useEvidenceStore } from '../stores/evidenceStore'

export function getEvidenceReport() {
  const earnedAchievements =
    useAchievementStore.getState().earnedAchievements

  const evidenceRecords =
    useEvidenceStore.getState().records

  return {
    reportTitle: 'UmpleOnline Achievement Evidence Report',
    generatedAt: new Date().toISOString(),

    summary: {
      totalAchievements: ACHIEVEMENTS.length,
      unlockedAchievements: earnedAchievements.length,
      totalEvidenceRecords: evidenceRecords.length,
    },

    achievements: ACHIEVEMENTS.map((achievement) => ({
      id: achievement.id,
      title: achievement.title,
      description: achievement.description,
      unlocked: earnedAchievements.includes(achievement.id),
    })),

    evidence: evidenceRecords,
  }
}

export function exportEvidenceJSON() {
  const report = getEvidenceReport()

  downloadFile(
    JSON.stringify(report, null, 2),
    'umple-achievement-evidence.json',
    'application/json',
  )
}

export function exportEvidenceCSV() {
  const report = getEvidenceReport()

  const headers = [
    'Activity',
    'Reference ID',
    'Model ID',
    'Source Signature',
    'Timestamp',
    'Supporting Details',
  ]

  const rows = report.evidence.map((record) => [
    record.activity,
    record.referenceId,
    record.modelId ?? '',
    record.sourceSignature,
    record.timestamp,
    JSON.stringify(record.details),
  ])

  const csv = [
    headers,
    ...rows,
  ].map((row) =>
    row.map((value) =>
      `"${String(value).replace(/"/g, '""')}"`
    ).join(',')
  ).join('\r\n')

  downloadFile(
    csv,
    'umple-achievement-evidence.csv',
    'text/csv;charset=utf-8',
  )
}

function downloadFile(
  content: string,
  filename: string,
  contentType: string,
) {
  const blob = new Blob([content], { type: contentType })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()

  URL.revokeObjectURL(url)
}

