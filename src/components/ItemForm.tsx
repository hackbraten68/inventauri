import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { itemSchema, type ItemInput } from '../lib/schema'
import { listPOSLocations } from '../api/pos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, Store, Warehouse } from 'lucide-react'

interface ItemFormProps {
  onSubmit: (data: ItemInput & { initial_location_id?: string; initial_stock?: number }) => void
}

export default function ItemForm({ onSubmit }: ItemFormProps) {
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm<ItemInput & { initial_location_id?: string; initial_stock?: number }>({ 
    resolver: zodResolver(itemSchema),
    defaultValues: {
      initial_stock: 0
    }
  })

  const { data: locations } = useQuery({
    queryKey: ['pos-locations'],
    queryFn: listPOSLocations
  })

  const activeLocations = locations?.filter(l => l.is_active) || []
  const selectedLocationId = watch('initial_location_id')
  const selectedLocation = activeLocations.find(l => l.id === selectedLocationId)

  return (
    <form onSubmit={handleSubmit(d => { onSubmit(d); reset() })} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" placeholder="SKU" {...register('sku')} />
          {errors.sku && <p className="text-sm text-destructive">{errors.sku.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="Artikelname" {...register('name')} />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="purchase_price">Einkaufspreis</Label>
          <Input id="purchase_price" placeholder="0.00" type="number" step="0.01" {...register('purchase_price')} />
          {errors.purchase_price && <p className="text-sm text-destructive">{errors.purchase_price.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="sale_price">Verkaufspreis</Label>
          <Input id="sale_price" placeholder="0.00" type="number" step="0.01" {...register('sale_price')} />
          {errors.sale_price && <p className="text-sm text-destructive">{errors.sale_price.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="tax_rate">MwSt (0..1)</Label>
          <Input id="tax_rate" placeholder="0.19" type="number" step="0.01" {...register('tax_rate')} />
          {errors.tax_rate && <p className="text-sm text-destructive">{errors.tax_rate.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="min_stock">Mindestbestand</Label>
          <Input id="min_stock" placeholder="0" type="number" {...register('min_stock')} />
          {errors.min_stock && <p className="text-sm text-destructive">{errors.min_stock.message}</p>}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="tags">Tags (Komma-getrennt)</Label>
          <Input id="tags" placeholder="tag1, tag2, tag3" {...register('tags', { setValueAs: v => (v? String(v):'').split(',').map((s:string)=>s.trim()).filter(Boolean) })} />
          {errors.tags && <p className="text-sm text-destructive">{errors.tags.message}</p>}
        </div>
      </div>

      {/* Location and Initial Stock Section */}
      <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
        <h3 className="font-medium">Standort & Anfangsbestand</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="initial_location_id">Standort auswählen</Label>
            <select
              id="initial_location_id"
              {...register('initial_location_id')}
              className="w-full p-2 border rounded-md"
            >
              <option value="">Kein Standort (nur Artikel anlegen)</option>
              {activeLocations.map(location => (
                <option key={location.id} value={location.id}>
                  {location.name} {location.is_warehouse ? '(Lager)' : '(POS)'}
                </option>
              ))}
            </select>
            {selectedLocation && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {selectedLocation.is_warehouse ? <Warehouse className="h-4 w-4" /> : <Store className="h-4 w-4" />}
                <span>{selectedLocation.name}</span>
              </div>
            )}
          </div>
          
          {selectedLocationId && (
            <div className="space-y-2">
              <Label htmlFor="initial_stock">Anfangsbestand</Label>
              <Input 
                id="initial_stock" 
                type="number" 
                min="0" 
                placeholder="0" 
                {...register('initial_stock', { valueAsNumber: true })} 
              />
              <p className="text-xs text-muted-foreground">
                Bestand wird dem ausgewählten Standort zugewiesen
              </p>
            </div>
          )}
        </div>
      </div>
      
      {Object.values(errors).length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Bitte überprüfen Sie die eingegebenen Daten.</AlertDescription>
        </Alert>
      )}
      
      <Button type="submit" className="w-full md:w-auto">
        Artikel anlegen
      </Button>
    </form>
  )
}
