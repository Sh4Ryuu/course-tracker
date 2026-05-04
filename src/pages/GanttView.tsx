import { useParams, Link, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useStore } from '../store/useStore'
import type { Module } from '../types'

function diffDays(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function formatShort(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

export default function GanttView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { getCourse } = useStore()
  const course = getCourse(id!)

  if (!course) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 dark:text-gray-400 mb-4">Course not found.</p>
        <Link to="/" className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">Back</Link>
      </div>
    )
  }

  const modulesWithDates = course.modules.filter(m => m.startDate && m.targetDate)

  if (modulesWithDates.length === 0) {
    return (
      <div>
        <div className="flex items-center gap-2 mb-6">
          <button onClick={() => navigate(`/course/${id}`)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-medium text-gray-900 dark:text-white">{course.title} — Gantt View</span>
        </div>
        <div className="text-center py-20 text-gray-400 dark:text-gray-500">
          <p className="font-medium mb-1">No timeline data</p>
          <p className="text-sm">Add start and target dates to your modules to see the Gantt chart.</p>
          <Link to={`/course/${id}`} className="inline-block mt-4 text-indigo-600 dark:text-indigo-400 text-sm hover:underline">Back to Modules</Link>
        </div>
      </div>
    )
  }

  const sorted = [...modulesWithDates].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())

  const minDate = new Date(sorted[0].startDate)
  minDate.setDate(minDate.getDate() - 1)

  const maxDate = sorted.reduce((max, m) => {
    const d = new Date(m.targetDate)
    return d > max ? d : max
  }, new Date(sorted[0].targetDate))
  maxDate.setDate(maxDate.getDate() + 1)

  const totalDays = diffDays(minDate, maxDate)
  const today = new Date()
  const todayOffset = diffDays(minDate, today)

  const LABEL_WIDTH = 180
  const DAY_PX = Math.max(14, Math.min(28, Math.floor(900 / totalDays)))
  const ROW_H = 44
  const HEADER_H = 48

  const months: { label: string; left: number; width: number }[] = []
  {
    let cursor = new Date(minDate)
    while (cursor <= maxDate) {
      const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)
      const left = Math.max(0, diffDays(minDate, monthStart)) * DAY_PX
      const right = Math.min(totalDays, diffDays(minDate, monthEnd) + 1) * DAY_PX
      months.push({
        label: cursor.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
        left,
        width: right - left,
      })
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    }
  }

  const STATUS_BAR_COLORS: Record<Module['status'], string> = {
    'not-started': '#d1d5db',
    'in-progress': '#6366f1',
    'done': '#10b981',
    'skipped': '#f59e0b',
  }

  const chartWidth = totalDays * DAY_PX
  const chartHeight = HEADER_H + sorted.length * ROW_H + 16

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <button onClick={() => navigate(`/course/${id}`)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
          <ChevronLeft size={18} />
        </button>
        <span className="text-gray-400 text-sm">/</span>
        <Link to="/" className="text-sm text-gray-500 dark:text-gray-400 hover:underline">Dashboard</Link>
        <span className="text-gray-400 text-sm">/</span>
        <Link to={`/course/${id}`} className="text-sm text-gray-500 dark:text-gray-400 hover:underline">{course.title}</Link>
        <span className="text-gray-400 text-sm">/</span>
        <span className="text-sm font-medium text-gray-900 dark:text-white">Gantt</span>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Roadmap — {course.title}</h2>
          <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: STATUS_BAR_COLORS['not-started'] }} /> Not started</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: STATUS_BAR_COLORS['in-progress'] }} /> In progress</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: STATUS_BAR_COLORS['done'] }} /> Done</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: STATUS_BAR_COLORS['skipped'] }} /> Skipped</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="flex" style={{ minWidth: LABEL_WIDTH + chartWidth }}>
            <div className="shrink-0" style={{ width: LABEL_WIDTH }}>
              <div style={{ height: HEADER_H }} className="border-b border-gray-100 dark:border-gray-800" />
              {sorted.map((m) => (
                <Link
                  key={m.id}
                  to={`/course/${id}/module/${m.id}`}
                  className="flex items-center px-4 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  style={{ height: ROW_H }}
                >
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{m.title}</span>
                </Link>
              ))}
            </div>

            <div className="overflow-x-auto flex-1">
              <svg width={chartWidth} height={chartHeight} className="block">
                {months.map((mo, i) => (
                  <g key={i}>
                    <rect
                      x={mo.left}
                      y={0}
                      width={mo.width}
                      height={HEADER_H}
                      fill={i % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.02)'}
                    />
                    <text
                      x={mo.left + mo.width / 2}
                      y={HEADER_H / 2 + 5}
                      textAnchor="middle"
                      fontSize={11}
                      fill="currentColor"
                      className="text-gray-400 fill-gray-400 dark:fill-gray-500"
                    >
                      {mo.label}
                    </text>
                    <line x1={mo.left} y1={0} x2={mo.left} y2={chartHeight} stroke="currentColor" strokeOpacity={0.08} strokeWidth={1} />
                  </g>
                ))}

                <line x1={0} y1={HEADER_H} x2={chartWidth} y2={HEADER_H} stroke="currentColor" strokeOpacity={0.1} strokeWidth={1} />

                {sorted.map((m, rowIdx) => {
                  const y = HEADER_H + rowIdx * ROW_H
                  return (
                    <rect
                      key={m.id + '-row'}
                      x={0}
                      y={y}
                      width={chartWidth}
                      height={ROW_H}
                      fill={rowIdx % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.015)'}
                    />
                  )
                })}

                {todayOffset >= 0 && todayOffset <= totalDays && (
                  <g>
                    <line
                      x1={todayOffset * DAY_PX}
                      y1={0}
                      x2={todayOffset * DAY_PX}
                      y2={chartHeight}
                      stroke="#6366f1"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      opacity={0.7}
                    />
                    <text
                      x={todayOffset * DAY_PX + 3}
                      y={12}
                      fontSize={9}
                      fill="#6366f1"
                      opacity={0.9}
                    >
                      Today
                    </text>
                  </g>
                )}

                {sorted.map((m, i) => {
                  const start = diffDays(minDate, new Date(m.startDate))
                  const end = diffDays(minDate, new Date(m.targetDate))
                  const barW = Math.max((end - start) * DAY_PX, 4)
                  const barX = start * DAY_PX
                  const barY = HEADER_H + i * ROW_H + ROW_H * 0.25
                  const barH = ROW_H * 0.5
                  const color = STATUS_BAR_COLORS[m.status]
                  const progressW = barW * (m.progress / 100)

                  return (
                    <g key={m.id}>
                      <rect x={barX} y={barY} width={barW} height={barH} rx={3} fill={color} opacity={0.25} />
                      <rect x={barX} y={barY} width={progressW} height={barH} rx={3} fill={color} opacity={0.9} />
                      <rect x={barX} y={barY} width={barW} height={barH} rx={3} fill="none" stroke={color} strokeWidth={1} opacity={0.6} />
                      {barW > 40 && (
                        <text
                          x={barX + barW / 2}
                          y={barY + barH / 2 + 4}
                          textAnchor="middle"
                          fontSize={9}
                          fill="white"
                          fontWeight="600"
                        >
                          {m.progress}%
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {sorted.map(m => (
          <Link
            key={m.id}
            to={`/course/${id}/module/${m.id}`}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:shadow-sm transition-shadow"
          >
            <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate mb-1">{m.title}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              {formatShort(new Date(m.startDate))} — {formatShort(new Date(m.targetDate))}
            </p>
            <div className="mt-1.5">
              <div className="h-1 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${m.progress}%`, backgroundColor: STATUS_BAR_COLORS[m.status] }} />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
