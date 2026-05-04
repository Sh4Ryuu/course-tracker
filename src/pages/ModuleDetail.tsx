import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import MDEditor from '@uiw/react-md-editor'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ChevronLeft, Plus, Trash2, ExternalLink, FileText, Download, Eye, Edit3 } from 'lucide-react'
import { useStore } from '../store/useStore'
import ProgressBar from '../components/ProgressBar'
import StatusBadge from '../components/StatusBadge'
import Modal from '../components/Modal'
import { formatDate } from '../utils/helpers'
import { exportModuleMarkdown, exportModulePDF } from '../utils/export'
import type { Course, Module, Status, ResourceType } from '../types'

export default function ModuleDetail() {
  const { id, moduleId } = useParams<{ id: string; moduleId: string }>()
  const { getCourse } = useStore()

  const course = getCourse(id!)
  const module = course?.modules.find(m => m.id === moduleId)

  if (!course || !module) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 dark:text-gray-400 mb-4">Module not found.</p>
        <Link to={`/course/${id}`} className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">Back to Course</Link>
      </div>
    )
  }

  return <ModuleDetailContent course={course} module={module} />
}

function ModuleDetailContent({ course, module }: { course: Course; module: Module }) {
  const navigate = useNavigate()
  const { updateModule, addTask, toggleTask, deleteTask, addResource, deleteResource } = useStore()

  const [notesMode, setNotesMode] = useState<'edit' | 'preview'>('preview')
  const [notes, setNotes] = useState(module.notes)
  const [notesDirty, setNotesDirty] = useState(false)
  const [newTask, setNewTask] = useState('')
  const [showResourceForm, setShowResourceForm] = useState(false)
  const [resForm, setResForm] = useState({ title: '', url: '', type: 'url' as ResourceType })

  function handleNotesChange(val: string | undefined) {
    setNotes(val ?? '')
    setNotesDirty(true)
  }

  function saveNotes() {
    updateModule(course.id, module.id, { notes })
    setNotesDirty(false)
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault()
    if (!newTask.trim()) return
    addTask(course.id, module.id, newTask.trim())
    setNewTask('')
  }

  function handleAddResource(e: React.FormEvent) {
    e.preventDefault()
    if (!resForm.title.trim()) return
    addResource(course.id, module.id, resForm)
    setResForm({ title: '', url: '', type: 'url' })
    setShowResourceForm(false)
  }

  const tasksDone = module.tasks.filter(t => t.completed).length
  const tasksTotal = module.tasks.length
  const isDark = document.documentElement.classList.contains('dark')

  return (
    <div>
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <button onClick={() => navigate(`/course/${course.id}`)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
          <ChevronLeft size={18} />
        </button>
        <span className="text-gray-400 text-sm">/</span>
        <Link to="/" className="text-sm text-gray-500 dark:text-gray-400 hover:underline">Dashboard</Link>
        <span className="text-gray-400 text-sm">/</span>
        <Link to={`/course/${course.id}`} className="text-sm text-gray-500 dark:text-gray-400 hover:underline truncate max-w-[120px]">{course.title}</Link>
        <span className="text-gray-400 text-sm">/</span>
        <span className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-xs">{module.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{module.title}</h1>
                {module.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">{module.description}</p>
                )}
              </div>
              <StatusBadge status={module.status} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-4">
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Status</p>
                <select
                  value={module.status}
                  onChange={e => {
                    const status = e.target.value as Status
                    updateModule(course.id, module.id, status === 'done' ? { status, progress: 100 } : { status })
                  }}
                  className="text-xs bg-transparent border-none text-gray-700 dark:text-gray-300 focus:outline-none cursor-pointer font-medium"
                >
                  <option value="not-started">Not Started</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Progress</p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={module.progress}
                    onChange={e => updateModule(course.id, module.id, { progress: Number(e.target.value) })}
                    className="w-14 text-xs bg-transparent border-none text-gray-700 dark:text-gray-300 focus:outline-none font-medium"
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Start</p>
                <input
                  type="date"
                  value={module.startDate}
                  onChange={e => updateModule(course.id, module.id, { startDate: e.target.value })}
                  className="text-xs bg-transparent border-none text-gray-700 dark:text-gray-300 focus:outline-none font-medium w-full"
                />
              </div>
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Target</p>
                <input
                  type="date"
                  value={module.targetDate}
                  onChange={e => updateModule(course.id, module.id, { targetDate: e.target.value })}
                  className="text-xs bg-transparent border-none text-gray-700 dark:text-gray-300 focus:outline-none font-medium w-full"
                />
              </div>
            </div>

            <ProgressBar value={module.progress} color={course.color} showLabel />
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Notes</h2>
              <div className="flex items-center gap-2">
                {notesDirty && (
                  <button
                    onClick={saveNotes}
                    className="px-3 py-1 text-xs rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium"
                  >
                    Save
                  </button>
                )}
                <button
                  onClick={() => { if (notesMode === 'edit' && notesDirty) saveNotes(); setNotesMode(m => m === 'edit' ? 'preview' : 'edit') }}
                  className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  {notesMode === 'edit' ? <><Eye size={12} /> Preview</> : <><Edit3 size={12} /> Edit</>}
                </button>
                <div className="relative group">
                  <button className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <Download size={11} />
                  </button>
                  <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 hidden group-hover:block">
                    <button onClick={() => exportModuleMarkdown(module)} className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-1.5 rounded-t-lg">
                      <FileText size={11} /> Markdown
                    </button>
                    <button onClick={() => exportModulePDF(module)} className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-1.5 rounded-b-lg">
                      <FileText size={11} /> PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div data-color-mode={isDark ? 'dark' : 'light'}>
              {notesMode === 'edit' ? (
                <MDEditor
                  value={notes}
                  onChange={handleNotesChange}
                  preview="edit"
                  height={400}
                  style={{ borderRadius: 0, border: 'none' }}
                />
              ) : (
                <div className="p-5 min-h-32 prose prose-sm dark:prose-invert max-w-none">
                  {notes ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{notes}</ReactMarkdown>
                  ) : (
                    <p className="text-gray-400 dark:text-gray-500 italic text-sm">No notes yet. Click Edit to add some.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Tasks {tasksTotal > 0 && <span className="text-gray-400 font-normal">({tasksDone}/{tasksTotal})</span>}
              </h2>
            </div>

            {tasksTotal > 0 && (
              <div className="mb-3">
                <ProgressBar value={tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0} color={course.color} size="sm" />
              </div>
            )}

            <div className="space-y-1.5 mb-3">
              {module.tasks.map(t => (
                <div key={t.id} className="flex items-center gap-2 group">
                  <input
                    type="checkbox"
                    checked={t.completed}
                    onChange={() => toggleTask(course.id, module.id, t.id)}
                    className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer shrink-0"
                  />
                  <span className={`flex-1 text-sm ${t.completed ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>
                    {t.title}
                  </span>
                  <button
                    onClick={() => deleteTask(course.id, module.id, t.id)}
                    className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2">
              <input
                value={newTask}
                onChange={e => setNewTask(e.target.value)}
                placeholder="Add a task..."
                className="flex-1 px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
              />
              <button type="submit" className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                <Plus size={13} />
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Resources</h2>
              <button onClick={() => setShowResourceForm(true)} className="p-1 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                <Plus size={15} />
              </button>
            </div>

            {module.resources.length === 0 && (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">No resources yet.</p>
            )}

            <div className="space-y-2">
              {module.resources.map(r => (
                <div key={r.id} className="flex items-start gap-2 group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{r.title}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">({r.type})</span>
                    </div>
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline truncate mt-0.5">
                        <ExternalLink size={10} /> {r.url}
                      </a>
                    )}
                  </div>
                  <button
                    onClick={() => deleteResource(course.id, module.id, r.id)}
                    className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all mt-0.5 shrink-0"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(module.startDate || module.targetDate) && (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Timeline</h2>
              <div className="space-y-2">
                {module.startDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-gray-500 text-xs">Start</span>
                    <span className="text-gray-700 dark:text-gray-300 text-xs font-medium">{formatDate(module.startDate)}</span>
                  </div>
                )}
                {module.targetDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-gray-500 text-xs">Target</span>
                    <span className="text-gray-700 dark:text-gray-300 text-xs font-medium">{formatDate(module.targetDate)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showResourceForm && (
        <Modal title="Add Resource" onClose={() => setShowResourceForm(false)} width="max-w-sm">
          <form onSubmit={handleAddResource} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
              <input
                autoFocus
                value={resForm.title}
                onChange={e => setResForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. THM Room: Nmap"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select
                value={resForm.type}
                onChange={e => setResForm(f => ({ ...f, type: e.target.value as ResourceType }))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
              >
                <option value="url">URL</option>
                <option value="video">Video</option>
                <option value="book">Book</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">URL (optional)</label>
              <input
                value={resForm.url}
                onChange={e => setResForm(f => ({ ...f, url: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowResourceForm(false)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium">Add</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
