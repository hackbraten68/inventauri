import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listPOSLocations, createPOSLocation, updatePOSLocation, deletePOSLocation, transferStock, getStockTransfers } from '../api/pos'
import POSLocationForm from '../components/POSLocationForm'
import StockTransferForm from '../components/StockTransferForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Store, Warehouse, Plus, Edit, Trash2, ArrowRightLeft, MapPin, Phone, Mail, Eye } from 'lucide-react'
import { POSLocation } from '../lib/types'

export default function POS() {
  const [showLocationForm, setShowLocationForm] = useState(false)
  const [showTransferForm, setShowTransferForm] = useState(false)
  const [editingLocation, setEditingLocation] = useState<POSLocation | null>(null)
  const [showTransfers, setShowTransfers] = useState(false)
  
  const qc = useQueryClient()
  
  const locations = useQuery({
    queryKey: ['pos-locations'],
    queryFn: listPOSLocations
  })
  
  const transfers = useQuery({
    queryKey: ['stock-transfers'],
    queryFn: () => getStockTransfers(20),
    enabled: showTransfers
  })

  const createMutation = useMutation({
    mutationFn: createPOSLocation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-locations'] })
      setShowLocationForm(false)
    }
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<POSLocation> }) =>
      updatePOSLocation(id, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-locations'] })
      setEditingLocation(null)
    }
  })

  const deleteMutation = useMutation({
    mutationFn: deletePOSLocation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-locations'] })
    }
  })

  const transferMutation = useMutation({
    mutationFn: transferStock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stock-transfers'] })
      qc.invalidateQueries({ queryKey: ['items'] })
      setShowTransferForm(false)
    }
  })

  const handleCreateLocation = async (data: any) => {
    await createMutation.mutateAsync({ ...data, is_active: true })
  }

  const handleUpdateLocation = async (data: any) => {
    if (editingLocation) {
      await updateMutation.mutateAsync({ id: editingLocation.id, updates: data })
    }
  }

  const handleDeleteLocation = async (id: string) => {
    if (confirm('Sind Sie sicher, dass Sie diesen Standort löschen möchten?')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  const handleToggleActive = async (location: POSLocation) => {
    await updateMutation.mutateAsync({
      id: location.id,
      updates: { is_active: !location.is_active }
    })
  }

  const handleTransferStock = async (data: any) => {
    await transferMutation.mutateAsync(data)
    // No need to adjust total stock here: transfer_stock() now records inbound movement for initial transfers.
    qc.invalidateQueries({ queryKey: ['items'] })
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">POS Verwaltung</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowTransfers(!showTransfers)}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            {showTransfers ? 'Transfers ausblenden' : 'Transfers anzeigen'}
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowTransferForm(!showTransferForm)}
            className="flex items-center gap-2"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Bestand transferieren
          </Button>
          <Button
            onClick={() => setShowLocationForm(!showLocationForm)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Neuer Standort
          </Button>
        </div>
      </div>

      {/* Location Form */}
      {(showLocationForm || editingLocation) && (
        <POSLocationForm
          location={editingLocation || undefined}
          onSubmit={editingLocation ? handleUpdateLocation : handleCreateLocation}
          onCancel={() => {
            setShowLocationForm(false)
            setEditingLocation(null)
          }}
          isEditing={!!editingLocation}
        />
      )}

      {/* Transfer Form */}
      {showTransferForm && (
        <StockTransferForm
          onSubmit={handleTransferStock}
          onCancel={() => setShowTransferForm(false)}
        />
      )}

      {/* Transfer History */}
      {showTransfers && (
        <Card>
          <CardHeader>
            <CardTitle>Transfer-Verlauf</CardTitle>
            <CardDescription>Letzte 20 Bestandstransfers zwischen Standorten</CardDescription>
          </CardHeader>
          <CardContent>
            {transfers.isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-muted-foreground">Lade Transfers...</div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Datum</TableHead>
                    <TableHead>Artikel</TableHead>
                    <TableHead>Von</TableHead>
                    <TableHead>Nach</TableHead>
                    <TableHead>Menge</TableHead>
                    <TableHead>Grund</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transfers.data?.map((transfer: any) => (
                    <TableRow key={transfer.id}>
                      <TableCell>
                        <div className="text-sm">
                          {new Date(transfer.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(transfer.created_at).toLocaleTimeString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{transfer.items?.name}</div>
                        <div className="text-sm text-muted-foreground font-mono">
                          {transfer.items?.sku}
                        </div>
                      </TableCell>
                      <TableCell>
                        {transfer.from_location?.name || (
                          <Badge variant="outline">Neuzugang</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="default">{transfer.to_location?.name}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{transfer.quantity}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {transfer.reason}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Locations List */}
      <Card>
        <CardHeader>
          <CardTitle>Standorte</CardTitle>
          <CardDescription>Alle POS-Standorte und Lager verwalten</CardDescription>
        </CardHeader>
        <CardContent>
          {locations.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Lade Standorte...</div>
            </div>
          ) : (
            <div className="grid gap-4">
              {locations.data?.map((location) => (
                <div
                  key={location.id}
                  className={`p-4 border rounded-lg ${
                    !location.is_active ? 'opacity-50 bg-muted/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {location.is_warehouse ? (
                          <Warehouse className="h-5 w-5 text-blue-600" />
                        ) : (
                          <Store className="h-5 w-5 text-green-600" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{location.name}</h3>
                          <Badge variant={location.is_warehouse ? 'secondary' : 'default'}>
                            {location.is_warehouse ? 'Lager' : 'POS'}
                          </Badge>
                          {!location.is_active && (
                            <Badge variant="destructive">Inaktiv</Badge>
                          )}
                        </div>
                        {location.address && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {location.address}
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          {location.phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {location.phone}
                            </div>
                          )}
                          {location.email && (
                            <div className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {location.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(location)}
                      >
                        {location.is_active ? 'Deaktivieren' : 'Aktivieren'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingLocation(location)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteLocation(location.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {locations.data?.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Noch keine Standorte angelegt. Erstellen Sie Ihren ersten POS-Standort oder Ihr erstes Lager.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
