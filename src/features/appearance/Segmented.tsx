import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Segmented<T extends string | number>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  className?: string
  options: { value: T; label: string; icon?: LucideIcon; text?: string }[]
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex items-center rounded-md bg-muted p-0.5', className)}
    >
      {options.map((option, index) => {
        const Icon = option.icon
        const selected = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onKeyDown={(event) => {
              const key = event.key
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key))
                return
              event.preventDefault()
              const next =
                key === 'Home'
                  ? 0
                  : key === 'End'
                    ? options.length - 1
                    : (index +
                        (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1) +
                        options.length) %
                      options.length
              onChange(options[next].value)
              event.currentTarget.parentElement
                ?.querySelectorAll<HTMLButtonElement>('button')
                [next]?.focus()
            }}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={`flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              selected
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {Icon ? <Icon className="h-4 w-4" /> : option.text}
          </button>
        )
      })}
    </div>
  )
}
