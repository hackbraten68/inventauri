import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { POSLocation } from '../lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Store, Warehouse, MapPin, Phone, Mail } from 'lucide-react'

const posLocationSchema = z.object({
  name: z.string().min(1, 'Name ist erforderlich'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Ungültige E-Mail-Adresse').optional().or(z.literal('')),
  is_warehouse: z.boolean()
})

type POSLocationFormData = z.infer<typeof posLocationSchema>

interface POSLocationFormProps {
  location?: POSLocation
  onSubmit: (data: POSLocationFormData) => void
  onCancel?: () => void
  isEditing?: boolean
}

export default function POSLocationForm({ location, onSubmit, onCancel, isEditing = false }: POSLocationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const { register, handleSubmit, formState: { errors }, watch } = useForm<POSLocationFormData>({
    resolver: zodResolver(posLocationSchema),
    defaultValues: {
      name: location?.name || '',
      address: location?.address || '',
      phone: location?.phone || '',
      email: location?.email || '',
      is_warehouse: location?.is_warehouse || false
    }
  })

  const isWarehouse = watch('is_warehouse')

  const handleFormSubmit = async (data: POSLocationFormData) => {
    setIsSubmitting(true)
    try {
      await onSubmit(data)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isWarehouse ? <Warehouse className="h-5 w-5" /> : <Store className="h-5 w-5" />}
          {isEditing ? 'Standort bearbeiten' : 'Neuen Standort anlegen'}
        </CardTitle>
        <CardDescription>
          {isEditing ? 'Standortdaten aktualisieren' : 'Neuen POS-Standort oder Lager hinzufügen'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="z.B. Hauptfiliale, Lager Nord"
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="is_warehouse" className="flex items-center gap-2">
                Typ
                {isWarehouse ? (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Warehouse className="h-3 w-3" />
                    Lager
                  </Badge>
                ) : (
                  <Badge variant="default" className="flex items-center gap-1">
                    <Store className="h-3 w-3" />
                    POS
                  </Badge>
                )}
              </Label>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_warehouse"
                  {...register('is_warehouse')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="is_warehouse" className="text-sm">
                  Als Lager markieren
                </Label>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Adresse
            </Label>
            <Input
              id="address"
              {...register('address')}
              placeholder="Straße, PLZ Ort"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Telefon
              </Label>
              <Input
                id="phone"
                {...register('phone')}
                placeholder="+49 123 456789"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                E-Mail
              </Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="kontakt@beispiel.de"
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Speichere...' : isEditing ? 'Aktualisieren' : 'Anlegen'}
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
