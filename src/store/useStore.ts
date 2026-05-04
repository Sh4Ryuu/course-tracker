import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Course, Module, Track, Resource, Task } from '../types'

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

interface StoreState {
  courses: Course[]
  darkMode: boolean

  toggleDarkMode: () => void

  addCourse: (data: Omit<Course, 'id' | 'createdAt' | 'modules' | 'tracks'>) => Course
  updateCourse: (id: string, data: Partial<Omit<Course, 'id' | 'modules' | 'tracks'>>) => void
  deleteCourse: (id: string) => void
  getCourse: (id: string) => Course | undefined

  addModule: (courseId: string, data: Omit<Module, 'id' | 'courseId' | 'order'>) => Module
  updateModule: (courseId: string, moduleId: string, data: Partial<Omit<Module, 'id' | 'courseId'>>) => void
  deleteModule: (courseId: string, moduleId: string) => void
  reorderModules: (courseId: string, orderedIds: string[]) => void

  addTrack: (courseId: string, data: Omit<Track, 'id' | 'courseId' | 'order'>) => Track
  updateTrack: (courseId: string, trackId: string, data: Partial<Omit<Track, 'id' | 'courseId'>>) => void
  deleteTrack: (courseId: string, trackId: string) => void

  addTask: (courseId: string, moduleId: string, title: string) => void
  toggleTask: (courseId: string, moduleId: string, taskId: string) => void
  deleteTask: (courseId: string, moduleId: string, taskId: string) => void

  addResource: (courseId: string, moduleId: string, data: Omit<Resource, 'id'>) => void
  deleteResource: (courseId: string, moduleId: string, resourceId: string) => void

  importCourse: (course: Course) => void
  exportCourse: (courseId: string) => Course | undefined
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      courses: [],
      darkMode: false,

      toggleDarkMode: () => set(s => ({ darkMode: !s.darkMode })),

      addCourse: (data) => {
        const course: Course = {
          ...data,
          id: uid(),
          createdAt: new Date().toISOString(),
          modules: [],
          tracks: [],
        }
        set(s => ({ courses: [...s.courses, course] }))
        return course
      },

      updateCourse: (id, data) =>
        set(s => ({
          courses: s.courses.map(c => (c.id === id ? { ...c, ...data } : c)),
        })),

      deleteCourse: (id) =>
        set(s => ({ courses: s.courses.filter(c => c.id !== id) })),

      getCourse: (id) => get().courses.find(c => c.id === id),

      addModule: (courseId, data) => {
        const course = get().courses.find(c => c.id === courseId)
        const order = course ? course.modules.length : 0
        const module: Module = { ...data, id: uid(), courseId, order }
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId ? { ...c, modules: [...c.modules, module] } : c
          ),
        }))
        return module
      },

      updateModule: (courseId, moduleId, data) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId ? { ...m, ...data } : m
                  ),
                }
              : c
          ),
        })),

      deleteModule: (courseId, moduleId) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? { ...c, modules: c.modules.filter(m => m.id !== moduleId) }
              : c
          ),
        })),

      reorderModules: (courseId, orderedIds) =>
        set(s => ({
          courses: s.courses.map(c => {
            if (c.id !== courseId) return c
            const moduleMap = new Map(c.modules.map(m => [m.id, m]))
            const reordered = orderedIds
              .map((id, index) => {
                const m = moduleMap.get(id)
                return m ? { ...m, order: index } : null
              })
              .filter(Boolean) as Module[]
            return { ...c, modules: reordered }
          }),
        })),

      addTrack: (courseId, data) => {
        const course = get().courses.find(c => c.id === courseId)
        const order = course ? course.tracks.length : 0
        const track: Track = { ...data, id: uid(), courseId, order }
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId ? { ...c, tracks: [...c.tracks, track] } : c
          ),
        }))
        return track
      },

      updateTrack: (courseId, trackId, data) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  tracks: c.tracks.map(t =>
                    t.id === trackId ? { ...t, ...data } : t
                  ),
                }
              : c
          ),
        })),

      deleteTrack: (courseId, trackId) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  tracks: c.tracks.filter(t => t.id !== trackId),
                  modules: c.modules.map(m =>
                    m.trackId === trackId ? { ...m, trackId: undefined } : m
                  ),
                }
              : c
          ),
        })),

      addTask: (courseId, moduleId, title) => {
        const task: Task = { id: uid(), title, completed: false }
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId
                      ? { ...m, tasks: [...m.tasks, task] }
                      : m
                  ),
                }
              : c
          ),
        }))
      },

      toggleTask: (courseId, moduleId, taskId) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId
                      ? {
                          ...m,
                          tasks: m.tasks.map(t =>
                            t.id === taskId ? { ...t, completed: !t.completed } : t
                          ),
                        }
                      : m
                  ),
                }
              : c
          ),
        })),

      deleteTask: (courseId, moduleId, taskId) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId
                      ? { ...m, tasks: m.tasks.filter(t => t.id !== taskId) }
                      : m
                  ),
                }
              : c
          ),
        })),

      addResource: (courseId, moduleId, data) => {
        const resource: Resource = { ...data, id: uid() }
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId
                      ? { ...m, resources: [...m.resources, resource] }
                      : m
                  ),
                }
              : c
          ),
        }))
      },

      deleteResource: (courseId, moduleId, resourceId) =>
        set(s => ({
          courses: s.courses.map(c =>
            c.id === courseId
              ? {
                  ...c,
                  modules: c.modules.map(m =>
                    m.id === moduleId
                      ? {
                          ...m,
                          resources: m.resources.filter(r => r.id !== resourceId),
                        }
                      : m
                  ),
                }
              : c
          ),
        })),

      importCourse: (course) => {
        const exists = get().courses.find(c => c.id === course.id)
        if (exists) {
          const imported = { ...course, id: uid(), createdAt: new Date().toISOString() }
          set(s => ({ courses: [...s.courses, imported] }))
        } else {
          set(s => ({ courses: [...s.courses, course] }))
        }
      },

      exportCourse: (courseId) => get().courses.find(c => c.id === courseId),
    }),
    { name: 'course-tracker-v1' }
  )
)
