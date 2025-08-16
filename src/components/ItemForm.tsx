import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { itemSchema, type ItemInput } from '../lib/schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle } from 'lucide-react'

export default function ItemForm({ onSubmit }: { onSubmit: (data: ItemInput) => void }) {
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ItemInput>({ resolver: zodResolver(itemSchema) })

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
          <Label htmlFor="location">Lagerort</Label>
          <Input id="location" placeholder="Lagerort" {...register('location')} />
          {errors.location && <p className="text-sm text-destructive">{errors.location.message}</p>}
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
