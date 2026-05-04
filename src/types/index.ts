export type Status = 'not-started' | 'in-progress' | 'done' | 'skipped'

export type ResourceType = 'url' | 'book' | 'video' | 'other'

export interface Task {
  id: string
  title: string
  completed: boolean
}

export interface Resource {
  id: string
  title: string
  url: string
  type: ResourceType
}

export interface Module {
  id: string
  courseId: string
  title: string
  description: string
  status: Status
  progress: number
  notes: string
  resources: Resource[]
  tasks: Task[]
  startDate: string
  targetDate: string
  order: number
  trackId?: string
}

export interface Track {
  id: string
  courseId: string
  title: string
  color: string
  order: number
}

export interface Course {
  id: string
  title: string
  description: string
  tags: string[]
  color: string
  createdAt: string
  targetDate: string
  modules: Module[]
  tracks: Track[]
}
