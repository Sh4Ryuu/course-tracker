import jsPDF from 'jspdf'
import type { Course, Module } from '../types'
import { formatDate, downloadFile } from './helpers'

export function exportModuleMarkdown(module: Module) {
  const lines: string[] = []
  lines.push(`# ${module.title}`)
  if (module.description) lines.push(`\n> ${module.description}`)
  lines.push(`\n**Status:** ${module.status}  `)
  lines.push(`**Progress:** ${module.progress}%`)
  if (module.startDate) lines.push(`**Start:** ${formatDate(module.startDate)}`)
  if (module.targetDate) lines.push(`**Target:** ${formatDate(module.targetDate)}`)

  if (module.tasks.length) {
    lines.push('\n## Tasks')
    module.tasks.forEach(t => {
      lines.push(`- [${t.completed ? 'x' : ' '}] ${t.title}`)
    })
  }

  if (module.resources.length) {
    lines.push('\n## Resources')
    module.resources.forEach(r => {
      const link = r.url ? ` — [link](${r.url})` : ''
      lines.push(`- **${r.title}** (${r.type})${link}`)
    })
  }

  if (module.notes) {
    lines.push('\n## Notes')
    lines.push(module.notes)
  }

  const content = lines.join('\n')
  downloadFile(content, `${module.title.replace(/\s+/g, '_')}.md`, 'text/markdown')
}

export function exportCourseMarkdown(course: Course) {
  const lines: string[] = []
  lines.push(`# ${course.title}`)
  if (course.description) lines.push(`\n${course.description}`)
  if (course.tags.length) lines.push(`\n**Tags:** ${course.tags.join(', ')}`)
  if (course.targetDate) lines.push(`**Target:** ${formatDate(course.targetDate)}`)

  const sorted = [...course.modules].sort((a, b) => a.order - b.order)
  sorted.forEach(m => {
    lines.push(`\n---\n\n## ${m.title}`)
    if (m.description) lines.push(`> ${m.description}`)
    lines.push(`**Status:** ${m.status} | **Progress:** ${m.progress}%`)
    if (m.tasks.length) {
      lines.push('\n### Tasks')
      m.tasks.forEach(t => lines.push(`- [${t.completed ? 'x' : ' '}] ${t.title}`))
    }
    if (m.resources.length) {
      lines.push('\n### Resources')
      m.resources.forEach(r => {
        const link = r.url ? ` — [link](${r.url})` : ''
        lines.push(`- **${r.title}** (${r.type})${link}`)
      })
    }
    if (m.notes) {
      lines.push('\n### Notes')
      lines.push(m.notes)
    }
  })

  const content = lines.join('\n')
  downloadFile(content, `${course.title.replace(/\s+/g, '_')}.md`, 'text/markdown')
}

export async function exportModulePDF(module: Module) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 20
  const maxWidth = pageWidth - margin * 2
  let y = margin

  const addText = (text: string, size: number, bold = false, color = '#111827') => {
    doc.setFontSize(size)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setTextColor(color)
    const lines = doc.splitTextToSize(text, maxWidth)
    if (y + lines.length * size * 0.4 > 270) {
      doc.addPage()
      y = margin
    }
    doc.text(lines, margin, y)
    y += lines.length * size * 0.5 + 2
  }

  addText(module.title, 20, true)
  y += 2
  if (module.description) addText(module.description, 11, false, '#6b7280')
  y += 3
  addText(`Status: ${module.status}   Progress: ${module.progress}%`, 10, false, '#4f46e5')
  if (module.startDate) addText(`Start: ${formatDate(module.startDate)}   Target: ${formatDate(module.targetDate)}`, 10)

  if (module.tasks.length) {
    y += 4
    addText('Tasks', 13, true)
    module.tasks.forEach(t => addText(`${t.completed ? '[x]' : '[ ]'} ${t.title}`, 10))
  }

  if (module.resources.length) {
    y += 4
    addText('Resources', 13, true)
    module.resources.forEach(r => addText(`• ${r.title} (${r.type})${r.url ? '  ' + r.url : ''}`, 10))
  }

  if (module.notes) {
    y += 4
    addText('Notes', 13, true)
    const plain = module.notes.replace(/[#*`>_~]/g, '').trim()
    addText(plain, 10)
  }

  doc.save(`${module.title.replace(/\s+/g, '_')}.pdf`)
}

export async function exportCoursePDF(course: Course) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 20
  const maxWidth = pageWidth - margin * 2
  let y = margin

  const addText = (text: string, size: number, bold = false, color = '#111827') => {
    doc.setFontSize(size)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setTextColor(color)
    const lines = doc.splitTextToSize(text, maxWidth)
    if (y + lines.length * size * 0.4 > 270) {
      doc.addPage()
      y = margin
    }
    doc.text(lines, margin, y)
    y += lines.length * size * 0.5 + 2
  }

  addText(course.title, 22, true)
  y += 2
  if (course.description) addText(course.description, 11, false, '#6b7280')
  if (course.tags.length) addText(`Tags: ${course.tags.join(', ')}`, 10, false, '#4f46e5')
  if (course.targetDate) addText(`Target: ${formatDate(course.targetDate)}`, 10)

  const sorted = [...course.modules].sort((a, b) => a.order - b.order)
  sorted.forEach(m => {
    y += 6
    addText(m.title, 15, true)
    addText(`Status: ${m.status}   Progress: ${m.progress}%`, 10, false, '#4f46e5')
    if (m.notes) {
      const plain = m.notes.replace(/[#*`>_~]/g, '').trim()
      addText(plain, 10)
    }
  })

  doc.save(`${course.title.replace(/\s+/g, '_')}.pdf`)
}
