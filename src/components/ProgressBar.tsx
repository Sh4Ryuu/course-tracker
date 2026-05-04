interface Props {
  value: number
  color?: string
  size?: 'sm' | 'md'
  showLabel?: boolean
}

export default function ProgressBar({ value, color = '#4f46e5', size = 'md', showLabel = false }: Props) {
  const h = size === 'sm' ? 'h-1.5' : 'h-2.5'
  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden ${h}`}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 w-8 text-right">
          {value}%
        </span>
      )}
    </div>
  )
}
