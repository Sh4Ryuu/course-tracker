import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import CourseDetail from './pages/CourseDetail'
import ModuleDetail from './pages/ModuleDetail'
import GanttView from './pages/GanttView'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/course/:id" element={<CourseDetail />} />
          <Route path="/course/:id/module/:moduleId" element={<ModuleDetail />} />
          <Route path="/course/:id/gantt" element={<GanttView />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
