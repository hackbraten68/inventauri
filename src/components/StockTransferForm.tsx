import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { listPOSLocations, getStockByLocationAndItem } from '../api/pos'
import { listItems } from '../api/items'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, Package, Warehouse, Store } from 'lucide-react'

const stockTransferSchema = z.object({
  item_id: z.string().min(1, 'Artikel ist erforderlich'),
  from_location_id: z.string().optional(),
  to_location_id: z.string().min(1, 'Zielstandort ist erforderlich'),
  quantity: z.number().min(1, 'Menge muss mindestens 1 sein'),
  reason: z.enum(['transfer', 'initial', 'adjustment']),
  notes: z.string().optional()
})

type StockTransferFormData = z.infer<typeof stockTransferSchema>

interface StockTransferFormProps {
  onSubmit: (data: StockTransferFormData) => void
  onCancel?: () => void
}

export default function StockTransferForm({ onSubmit, onCancel }: StockTransferFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [availableStock, setAvailableStock] = useState<number>(0)
  
  const { data: locations } = useQuery({
    queryKey: ['pos-locations'],
    queryFn: listPOSLocations
  })
  
  const { data: items } = useQuery({
    queryKey: ['items'],
    queryFn: listItems
  })

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm<StockTransferFormData>({
    resolver: zodResolver(stockTransferSchema),
    defaultValues: {
      reason: 'transfer',
      quantity: 1
    }
  })

  const selectedItemId = watch('item_id')
  const selectedFromLocationId = watch('from_location_id')
  const selectedToLocationId = watch('to_location_id')

  // Get available stock when item and source location change
  useEffect(() => {
    if (selectedItemId && selectedFromLocationId) {
      getStockByLocationAndItem(selectedFromLocationId, selectedItemId)
        .then(data => {
          if (data.length > 0) {
            setAvailableStock(data[0].stock)
          } else {
            setAvailableStock(0)
          }
        })
        .catch(() => setAvailableStock(0))
    } else {
      setAvailableStock(0)
    }
  }, [selectedItemId, selectedFromLocationId])

  const handleFormSubmit = async (data: StockTransferFormData) => {
    setIsSubmitting(true)
    try {
      await onSubmit(data)
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeLocations = locations?.filter(l => l.is_active) || []
  const fromLocation = activeLocations.find(l => l.id === selectedFromLocationId)
  const toLocation = activeLocations.find(l => l.id === selectedToLocationId)
  const selectedItem = items?.find(i => i.id === selectedItemId)
  const quantityDisabled = !!selectedFromLocationId && availableStock <= 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Lagerbestand transferieren
        </CardTitle>
        <CardDescription>
          Bestand zwischen Standorten verschieben oder initial zuweisen
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* Item Selection */}
          <div className="space-y-2">
            <Label htmlFor="item_id">Artikel *</Label>
            <select
              id="item_id"
              {...register('item_id')}
              className="w-full p-2 border rounded-md"
            >
              <option value="">Artikel auswählen...</option>
              {items?.map(item => (
                <option key={item.id} value={item.id}>
                  {item.sku} - {item.name}
                </option>
              ))}
            </select>
            {errors.item_id && (
              <p className="text-sm text-destructive">{errors.item_id.message}</p>
            )}
          </div>

          {/* Transfer Direction */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* From Location */}
            <div className="space-y-2">
              <Label htmlFor="from_location_id">Von (optional)</Label>
              <select
                id="from_location_id"
                {...register('from_location_id')}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Neue Ware (kein Quellstandort)</option>
                {activeLocations.map(location => (
                  <option 
                    key={location.id} 
                    value={location.id}
                    disabled={location.id === selectedToLocationId}
                  >
                    {location.name} {location.is_warehouse ? '(Lager)' : '(POS)'}
                  </option>
                ))}
              </select>
              {fromLocation && (
                <div className="flex items-center gap-2">
                  {fromLocation.is_warehouse ? <Warehouse className="h-4 w-4" /> : <Store className="h-4 w-4" />}
                  <Badge variant="outline">{fromLocation.name}</Badge>
                </div>
              )}
              {selectedItemId && selectedFromLocationId && (
                <p className="text-sm text-muted-foreground">
                  Verfügbar: <span className="font-medium">{availableStock} Stück</span>
                </p>
              )}
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <ArrowRight className="h-6 w-6 text-muted-foreground" />
            </div>

            {/* To Location */}
            <div className="space-y-2">
              <Label htmlFor="to_location_id">Nach *</Label>
              <select
                id="to_location_id"
                {...register('to_location_id')}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Zielstandort auswählen...</option>
                {activeLocations.map(location => (
                  <option 
                    key={location.id} 
                    value={location.id}
                    disabled={location.id === selectedFromLocationId}
                  >
                    {location.name} {location.is_warehouse ? '(Lager)' : '(POS)'}
                  </option>
                ))}
              </select>
              {errors.to_location_id && (
                <p className="text-sm text-destructive">{errors.to_location_id.message}</p>
              )}
              {toLocation && (
                <div className="flex items-center gap-2">
                  {toLocation.is_warehouse ? <Warehouse className="h-4 w-4" /> : <Store className="h-4 w-4" />}
                  <Badge variant="outline">{toLocation.name}</Badge>
                </div>
              )}
            </div>
          </div>

          {/* Quantity and Reason */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Menge *</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                max={selectedFromLocationId ? Math.max(availableStock, 1) : undefined}
                disabled={quantityDisabled}
                {...register('quantity', { valueAsNumber: true })}
              />
              {errors.quantity && (
                <p className="text-sm text-destructive">{errors.quantity.message}</p>
              )}
              {quantityDisabled && (
                <p className="text-sm text-muted-foreground">
                  Am ausgewählten Quellstandort ist kein Bestand verfügbar. Bitte wählen Sie einen anderen Quellstandort
                  oder lassen Sie das Feld „Von“ leer, um neue Ware als Erstbestand zuzuweisen.
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="reason">Grund</Label>
              <select
                id="reason"
                {...register('reason')}
                className="w-full p-2 border rounded-md"
              >
                <option value="transfer">Transfer</option>
                <option value="initial">Erstbestand</option>
                <option value="adjustment">Korrektur</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notizen</Label>
            <Input
              id="notes"
              {...register('notes')}
              placeholder="Zusätzliche Informationen..."
            />
          </div>

          {/* Summary */}
          {selectedItem && toLocation && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Transfer-Zusammenfassung:</h4>
              <p className="text-sm">
                <span className="font-medium">{watch('quantity') || 0} Stück</span> von{' '}
                <span className="font-medium">{selectedItem.name}</span>{' '}
                {fromLocation ? `von ${fromLocation.name}` : 'als Neuzugang'}{' '}
                nach <span className="font-medium">{toLocation.name}</span>
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={isSubmitting || quantityDisabled} className="flex-1">
              {isSubmitting ? 'Transferiere...' : 'Transfer durchführen'}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Abbrechen
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
