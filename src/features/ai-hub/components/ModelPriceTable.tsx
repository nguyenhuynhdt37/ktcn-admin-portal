import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { aiConfigService } from '../services/aiConfigService'
import type { ModelPrice } from '../types'
import { showValidationDetail } from '../utils/errors'
import { formatNumber } from '../utils/labels'

const parse = (value: string) => (value.trim() === '' ? null : Number(value))

function PriceRow({ price }: { price: ModelPrice }) {
  const queryClient = useQueryClient()
  const [input, setInput] = useState(price.input_per_1m?.toString() ?? '')
  const [output, setOutput] = useState(price.output_per_1m?.toString() ?? '')
  const isDirty = parse(input) !== price.input_per_1m || parse(output) !== price.output_per_1m

  const save = useMutation({
    mutationFn: () =>
      aiConfigService.savePrice({
        price_scope: price.price_scope,
        model: price.model,
        input_per_1m: parse(input),
        output_per_1m: parse(output),
      }),
    onSuccess: (prices) => {
      queryClient.setQueryData(['ai-prices'], prices)
      toast.success(`Đã lưu đơn giá của ${price.model}.`)
    },
    onError: showValidationDetail,
  })

  return (
    <li>
      <form
        className="flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-medium break-all">{price.model}</p>
          <p className="text-muted-foreground">
            {price.scope_label}
            {price.unpriced_calls > 0 && `, ${formatNumber(price.unpriced_calls)} cuộc gọi chưa tính tiền`}
          </p>
        </div>
        <div className="flex items-end gap-2">
          {(
            [
              ['Đầu vào', input, setInput],
              ['Đầu ra', output, setOutput],
            ] as const
          ).map(([label, value, setValue]) => (
            <label key={label} className="w-full space-y-1 sm:w-28">
              <span className="text-xs text-muted-foreground">{label}</span>
              <Input
                type="number"
                min={0}
                step="any"
                placeholder="Chưa có"
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
            </label>
          ))}
          <Button type="submit" variant="outline" disabled={!isDirty || save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu
          </Button>
        </div>
      </form>
    </li>
  )
}

export function ModelPriceTable() {
  const { data: prices = [], isLoading, isError } = useQuery({
    queryKey: ['ai-prices'],
    queryFn: aiConfigService.getPrices,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Đơn giá mô hình (USD cho 1 triệu token)</CardTitle>
        <CardDescription>
          Dùng để tính chi phí khi nhà cung cấp không trả về số tiền. Giá mới chỉ áp dụng cho cuộc gọi sau khi lưu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : isError ? (
          <p className="text-sm text-destructive">Không tải được đơn giá.</p>
        ) : prices.length === 0 ? (
          <p className="text-sm text-muted-foreground">Mô hình sẽ hiện ở đây sau khi được chọn hoặc được gọi.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {prices.map((price) => (
              <PriceRow key={`${price.price_scope}/${price.model}`} price={price} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
