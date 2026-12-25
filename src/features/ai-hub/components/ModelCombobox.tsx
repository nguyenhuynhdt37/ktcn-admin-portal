import { useState } from 'react'
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'
import { cn } from '@/lib/utils'

interface ModelComboboxProps {
  id?: string
  value: string
  onChange: (model: string) => void
  models: string[]
  isLoading?: boolean
  /** Hiện khi không tải được danh sách */
  hint?: string
  disabled?: boolean
}

/** Chọn mô hình trong danh sách hoặc gõ tên bất kỳ. */
export function ModelCombobox({ id, value, onChange, models, isLoading, hint, disabled }: ModelComboboxProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const typed = search.trim()

  const select = (model: string) => {
    onChange(model)
    setSearch('')
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className={cn('truncate', !value && 'text-muted-foreground')}>
            {value || 'Chọn hoặc nhập tên mô hình'}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Tìm hoặc nhập tên mô hình" value={search} onValueChange={setSearch} maxLength={100} />
          <CommandList>
            <CommandGroup>
              {models.map((model) => (
                <CommandItem key={model} value={model} onSelect={() => select(model)}>
                  <Check className={cn('h-4 w-4', model !== value && 'opacity-0')} />
                  <span className="truncate">{model}</span>
                </CommandItem>
              ))}
              {typed && !models.includes(typed) && (
                <CommandItem forceMount value={`__typed__${typed}`} onSelect={() => select(typed)}>
                  Dùng “{typed}”
                </CommandItem>
              )}
            </CommandGroup>
            {isLoading ? (
              <p className="flex items-center gap-2 px-3 pb-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh sách…
              </p>
            ) : (
              models.length === 0 && !typed && (
                <p className="px-3 pb-3 text-sm text-muted-foreground">
                  {hint || 'Chưa có danh sách. Hãy nhập tên mô hình.'}
                </p>
              )
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
