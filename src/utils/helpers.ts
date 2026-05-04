import type { Course, Module, Status } from '../types'

export const STATUS_LABELS: Record<Status, string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  'done': 'Done',
  'skipped': 'Skipped',
}

export const STATUS_COLORS: Record<Status, string> = {
  'not-started': 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  'in-progress': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'done': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  'skipped': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
}

export const COURSE_COLORS = [
  '#4f46e5', // indigo
  '#2563eb', // blue
  '#059669', // emerald
  '#ea580c', // orange
  '#dc2626', // red
  '#7c3aed', // violet
  '#db2777', // pink
  '#0d9488', // teal
  '#ca8a04', // yellow
  '#64748b', // slate
]

export function courseProgress(course: Course): number {
  if (!course.modules.length) return 0
  const total = course.modules.reduce((sum, m) => sum + m.progress, 0)
  return Math.round(total / course.modules.length)
}

export function moduleTaskProgress(module: Module): number {
  if (!module.tasks.length) return module.progress
  const done = module.tasks.filter(t => t.completed).length
  return Math.round((done / module.tasks.length) * 100)
}

export function formatDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
