import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Upload, Download, Search, Tag, ChevronRight, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import ProgressBar from '../components/ProgressBar'
import { courseProgress, COURSE_COLORS, formatDate, downloadFile } from '../utils/helpers'
import type { Course } from '../types'

interface CourseFormData {
  title: string
  description: string
  tags: string
  color: string
  targetDate: string
}

const defaultForm: CourseFormData = {
  title: '',
  description: '',
  tags: '',
  color: COURSE_COLORS[0],
  targetDate: '',
}

export default function Dashboard() {
  const { courses, addCourse, updateCourse, deleteCourse, importCourse } = useStore()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)

  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [form, setForm] = useState<CourseFormData>(defaultForm)
  const [importWarning, setImportWarning] = useState<string | null>(null)

  const filtered = courses.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
  )

  function openCreate() {
    setForm(defaultForm)
    setEditing(null)
    setShowForm(true)
  }

  function openEdit(c: Course) {
    setForm({
      title: c.title,
      description: c.description,
      tags: c.tags.join(', '),
      color: c.color,
      targetDate: c.targetDate,
    })
    setEditing(c)
    setShowForm(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    if (editing) {
      updateCourse(editing.id, { ...form, tags })
    } else {
      const course = addCourse({ ...form, tags })
      navigate(`/course/${course.id}`)
    }
    setShowForm(false)
  }

  function handleDelete() {
    if (confirmId) { deleteCourse(confirmId); setConfirmId(null) }
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        const incoming: Course[] = Array.isArray(data) ? data : [data]
        const existingTitles = new Set(courses.map(c => c.title.toLowerCase().trim()))

        const toImport = incoming.filter(c => !existingTitles.has(c.title.toLowerCase().trim()))
        const duplicates = incoming.filter(c => existingTitles.has(c.title.toLowerCase().trim()))

        toImport.forEach(c => importCourse(c))

        if (duplicates.length > 0) {
          const names = duplicates.map(c => `"${c.title}"`).join(', ')
          setImportWarning(
            `${duplicates.length} course${duplicates.length > 1 ? 's' : ''} already exist and ${duplicates.length > 1 ? 'were' : 'was'} skipped: ${names}`
          )
        }
      } catch {
        alert('Invalid course file.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleExportAll() {
    downloadFile(JSON.stringify(courses, null, 2), 'all-courses.json', 'application/json')
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {courses.length} course{courses.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <Upload size={14} /> Import
          </button>
          {courses.length > 0 && (
            <button
              onClick={handleExportAll}
              className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <Download size={14} /> Export All
            </button>
          )}
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium"
          >
            <Plus size={14} /> New Course
          </button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>
      </div>

      <div className="relative mb-6">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by title or tag..."
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 text-gray-900 dark:text-white placeholder-gray-400"
        />
      </div>

      {importWarning && (
        <div className="flex items-start justify-between gap-3 mb-5 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg text-sm text-amber-800 dark:text-amber-300">
          <span>{importWarning}</span>
          <button onClick={() => setImportWarning(null)} className="shrink-0 text-amber-500 hover:text-amber-700 dark:hover:text-amber-200 transition-colors">
            <X size={15} />
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-20 text-gray-400 dark:text-gray-500">
          <p className="text-lg font-medium mb-1">
            {courses.length === 0 ? 'No courses yet' : 'No results found'}
          </p>
          <p className="text-sm">
            {courses.length === 0
              ? 'Create your first course to get started.'
              : 'Try a different search term.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(course => {
          const progress = courseProgress(course)
          return (
            <div
              key={course.id}
              className="group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/course/${course.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-3 h-3 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: course.color }}
                  />
                  <h2 className="font-semibold text-gray-900 dark:text-white text-sm leading-snug">
                    {course.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => openEdit(course)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded transition-colors text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setConfirmId(course.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {course.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">
                  {course.description}
                </p>
              )}

              <div className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Progress</span>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{progress}%</span>
                </div>
                <ProgressBar value={progress} color={course.color} size="sm" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-1">
                  {course.tags.slice(0, 3).map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                    >
                      <Tag size={10} />
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                  <span>{course.modules.length} modules</span>
                  <ChevronRight size={12} />
                </div>
              </div>

              {course.targetDate && (
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                  Target: {formatDate(course.targetDate)}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Course' : 'New Course'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
              <input
                autoFocus
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. OSCP Certification"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="What is this course about?"
                rows={2}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Tags (comma-separated)</label>
              <input
                value={form.tags}
                onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                placeholder="e.g. cybersec, certification, linux"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Target Date</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Color</label>
              <div className="flex gap-2 flex-wrap">
                {COURSE_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, color: c }))}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${form.color === c ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium"
              >
                {editing ? 'Save Changes' : 'Create Course'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {confirmId && (
        <ConfirmDialog
          message="Delete this course and all its modules? This cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </div>
  )
}
