import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Plus, Trash2, ChevronLeft, GripVertical, BarChart2,
  Download, FileText, ArrowUpDown, Tag, Pencil, ChevronRight,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import ProgressBar from '../components/ProgressBar'
import StatusBadge from '../components/StatusBadge'
import { courseProgress, formatDate, downloadFile } from '../utils/helpers'
import { exportCourseMarkdown, exportCoursePDF } from '../utils/export'
import type { Course, Status, Module } from '../types'

interface ModuleFormData {
  title: string
  description: string
  status: Status
  progress: number
  startDate: string
  targetDate: string
  trackId: string
}

const defaultModuleForm: ModuleFormData = {
  title: '',
  description: '',
  status: 'not-started',
  progress: 0,
  startDate: '',
  targetDate: '',
  trackId: '',
}

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>()
  const { getCourse } = useStore()
  const course = getCourse(id!)

  if (!course) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 dark:text-gray-400 mb-4">Course not found.</p>
        <Link to="/" className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">Back to Dashboard</Link>
      </div>
    )
  }

  return <CourseDetailContent course={course} />
}

const TRACK_COLORS = ['#4f46e5', '#2563eb', '#059669', '#ea580c', '#dc2626', '#7c3aed', '#db2777', '#0d9488']

function CourseDetailContent({ course }: { course: Course }) {
  const navigate = useNavigate()
  const { addModule, updateModule, deleteModule, reorderModules, exportCourse, addTrack, deleteTrack } = useStore()

  const [showModuleForm, setShowModuleForm] = useState(false)
  const [editingModule, setEditingModule] = useState<Module | null>(null)
  const [moduleForm, setModuleForm] = useState<ModuleFormData>(defaultModuleForm)
  const [confirmModuleId, setConfirmModuleId] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [showTrackForm, setShowTrackForm] = useState(false)
  const [trackName, setTrackName] = useState('')
  const [trackColor, setTrackColor] = useState('#4f46e5')
  const [filterTrack, setFilterTrack] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'order' | 'status' | 'progress'>('order')

  const sorted = [...course.modules]
    .filter(m => filterTrack === 'all' || m.trackId === filterTrack)
    .sort((a, b) => {
      if (sortBy === 'status') return a.status.localeCompare(b.status)
      if (sortBy === 'progress') return b.progress - a.progress
      return a.order - b.order
    })

  const progress = courseProgress(course)

  function openCreateModule() {
    setModuleForm(defaultModuleForm)
    setEditingModule(null)
    setShowModuleForm(true)
  }

  function openEditModule(m: Module) {
    setModuleForm({
      title: m.title,
      description: m.description,
      status: m.status,
      progress: m.progress,
      startDate: m.startDate,
      targetDate: m.targetDate,
      trackId: m.trackId ?? '',
    })
    setEditingModule(m)
    setShowModuleForm(true)
  }

  function handleModuleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!moduleForm.title.trim()) return
    const data = {
      ...moduleForm,
      trackId: moduleForm.trackId || undefined,
      notes: editingModule?.notes ?? '',
      resources: editingModule?.resources ?? [],
      tasks: editingModule?.tasks ?? [],
    }
    if (editingModule) {
      updateModule(course.id, editingModule.id, data)
    } else {
      addModule(course.id, data)
    }
    setShowModuleForm(false)
  }

  function handleDeleteModule() {
    if (confirmModuleId) { deleteModule(course.id, confirmModuleId); setConfirmModuleId(null) }
  }

  function handleDragStart(e: React.DragEvent, id: string) {
    setDragId(id)
    e.dataTransfer.effectAllowed = 'move'
  }

  function handleDrop(e: React.DragEvent, targetId: string) {
    e.preventDefault()
    if (!dragId || dragId === targetId) return
    const ids = course.modules.sort((a, b) => a.order - b.order).map(m => m.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from === -1 || to === -1) return
    const reordered = [...ids]
    reordered.splice(from, 1)
    reordered.splice(to, 0, dragId)
    reorderModules(course.id, reordered)
    setDragId(null)
  }

  function handleAddTrack(e: React.FormEvent) {
    e.preventDefault()
    if (!trackName.trim()) return
    addTrack(course.id, { title: trackName, color: trackColor })
    setTrackName('')
    setTrackColor('#4f46e5')
    setShowTrackForm(false)
  }

  function handleExportJSON() {
    const data = exportCourse(course.id)
    if (data) downloadFile(JSON.stringify(data, null, 2), `${course.title.replace(/\s+/g, '_')}.json`, 'application/json')
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
          <ChevronLeft size={18} />
        </button>
        <span className="text-gray-400 text-sm">/</span>
        <span className="text-sm text-gray-500 dark:text-gray-400">Dashboard</span>
        <span className="text-gray-400 text-sm">/</span>
        <span className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-xs">{course.title}</span>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-4 h-4 rounded-full mt-1 shrink-0" style={{ backgroundColor: course.color }} />
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{course.title}</h1>
              {course.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{course.description}</p>
              )}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {course.tags.map(t => (
                  <span key={t} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                    <Tag size={10} /> {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/course/${course.id}/gantt`}
              className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <BarChart2 size={14} /> Gantt
            </Link>
            <div className="relative group">
              <button className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <Download size={14} /> Export
              </button>
              <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 hidden group-hover:block">
                <button onClick={() => exportCourseMarkdown(course)} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 rounded-t-lg">
                  <FileText size={13} /> Markdown
                </button>
                <button onClick={() => exportCoursePDF(course)} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2">
                  <FileText size={13} /> PDF
                </button>
                <button onClick={handleExportJSON} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 rounded-b-lg">
                  <Download size={13} /> JSON Backup
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">Overall Progress</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">{progress}%</span>
          </div>
          <ProgressBar value={progress} color={course.color} />
          <div className="flex items-center justify-between mt-2 text-xs text-gray-400 dark:text-gray-500">
            <span>{course.modules.filter(m => m.status === 'done').length} of {course.modules.length} modules complete</span>
            {course.targetDate && <span>Target: {formatDate(course.targetDate)}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <select
            value={filterTrack}
            onChange={e => setFilterTrack(e.target.value)}
            className="text-sm px-3 py-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Tracks</option>
            {course.tracks.map(t => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>

          <button
            onClick={() => setSortBy(s => s === 'order' ? 'status' : s === 'status' ? 'progress' : 'order')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <ArrowUpDown size={13} />
            {sortBy === 'order' ? 'Manual' : sortBy === 'status' ? 'Status' : 'Progress'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTrackForm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <Plus size={13} /> Track
          </button>
          <button
            onClick={openCreateModule}
            className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium"
          >
            <Plus size={14} /> Add Module
          </button>
        </div>
      </div>

      {course.tracks.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {course.tracks.map(t => (
            <div key={t.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: t.color }}>
              {t.title}
              <button onClick={() => deleteTrack(course.id, t.id)} className="opacity-70 hover:opacity-100 ml-0.5">
                &times;
              </button>
            </div>
          ))}
        </div>
      )}

      {sorted.length === 0 && (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <p className="font-medium mb-1">No modules yet</p>
          <p className="text-sm">Add your first module to start tracking progress.</p>
        </div>
      )}

      <div className="space-y-2">
        {sorted.map(m => {
          const track = course.tracks.find(t => t.id === m.trackId)
          return (
            <div
              key={m.id}
              draggable={sortBy === 'order'}
              onDragStart={e => handleDragStart(e, m.id)}
              onDragOver={e => e.preventDefault()}
              onDrop={e => handleDrop(e, m.id)}
              onClick={() => navigate(`/course/${course.id}/module/${m.id}`)}
              className={`group bg-white dark:bg-gray-900 border rounded-xl p-4 transition-all cursor-pointer ${
                dragId === m.id
                  ? 'opacity-40'
                  : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3">
                {sortBy === 'order' && (
                  <div
                    className="mt-1 text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing shrink-0"
                    onClick={e => e.stopPropagation()}
                  >
                    <GripVertical size={15} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {m.title}
                      </span>
                      <StatusBadge status={m.status} />
                      {track && (
                        <span className="inline-flex px-1.5 py-0.5 rounded text-xs font-medium text-white" style={{ backgroundColor: track.color }}>
                          {track.title}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => openEditModule(m)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="Edit module info"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => setConfirmModuleId(m.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={12} />
                      </button>
                      <ChevronRight size={14} className="text-gray-300 dark:text-gray-600 group-hover:text-indigo-400 transition-colors ml-1" />
                    </div>
                  </div>
                  {m.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 line-clamp-1">{m.description}</p>
                  )}
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <ProgressBar value={m.progress} color={course.color} size="sm" showLabel />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500 shrink-0">
                      {m.tasks.length > 0 && (
                        <span>{m.tasks.filter(t => t.completed).length}/{m.tasks.length} tasks</span>
                      )}
                      {m.targetDate && <span>Due {formatDate(m.targetDate)}</span>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {showModuleForm && (
        <Modal title={editingModule ? 'Edit Module' : 'Add Module'} onClose={() => setShowModuleForm(false)}>
          <form onSubmit={handleModuleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
              <input
                autoFocus
                value={moduleForm.title}
                onChange={e => setModuleForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Network Enumeration"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                value={moduleForm.description}
                onChange={e => setModuleForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  value={moduleForm.status}
                  onChange={e => {
                    const status = e.target.value as Status
                    setModuleForm(f => ({ ...f, status, progress: status === 'done' ? 100 : f.progress }))
                  }}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                >
                  <option value="not-started">Not Started</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Progress %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={moduleForm.progress}
                  onChange={e => setModuleForm(f => ({ ...f, progress: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
                <input
                  type="date"
                  value={moduleForm.startDate}
                  onChange={e => setModuleForm(f => ({ ...f, startDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Target Date</label>
                <input
                  type="date"
                  value={moduleForm.targetDate}
                  onChange={e => setModuleForm(f => ({ ...f, targetDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {course.tracks.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Track</label>
                <select
                  value={moduleForm.trackId}
                  onChange={e => setModuleForm(f => ({ ...f, trackId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                >
                  <option value="">No Track</option>
                  {course.tracks.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowModuleForm(false)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium">
                {editingModule ? 'Save Changes' : 'Add Module'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showTrackForm && (
        <Modal title="New Track" onClose={() => setShowTrackForm(false)} width="max-w-sm">
          <form onSubmit={handleAddTrack} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Track Name *</label>
              <input
                autoFocus
                value={trackName}
                onChange={e => setTrackName(e.target.value)}
                placeholder="e.g. Labs, Theory, Practice"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Color</label>
              <div className="flex gap-2 flex-wrap">
                {TRACK_COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setTrackColor(c)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${trackColor === c ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowTrackForm(false)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium">Create Track</button>
            </div>
          </form>
        </Modal>
      )}

      {confirmModuleId && (
        <ConfirmDialog
          message="Delete this module and all its notes? This cannot be undone."
          onConfirm={handleDeleteModule}
          onCancel={() => setConfirmModuleId(null)}
        />
      )}
    </div>
  )
}
