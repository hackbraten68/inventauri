import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listItems, createItem, adjustStock } from '../api/items'
import { transferStock } from '../api/pos'
import ItemForm from '../components/ItemForm'
import CSVImport from '../components/CSVImport'
import { exportToCSV } from '../lib/csv'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Minus, AlertTriangle, Download, Upload, Search, Filter } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Input } from '@/components/ui/input'

export default function Items() {
  const [showImport, setShowImport] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all')
  const qc = useQueryClient()
  const items = useQuery({ queryKey: ['items'], queryFn: listItems })
  const add = useMutation({ 
    mutationFn: async (data: any) => {
      // Only send valid item columns to the DB
      const { sku, name, purchase_price, sale_price, tax_rate, min_stock, tags, initial_location_id, initial_stock } = data
      const item = await createItem({ sku, name, purchase_price, sale_price, tax_rate, min_stock, tags })
      
      // If location and initial stock are provided, transfer stock to that location
      if (initial_location_id && initial_stock > 0) {
        await transferStock({
          item_id: item.id,
          to_location_id: initial_location_id,
          quantity: initial_stock,
          reason: 'initial',
          notes: 'Anfangsbestand bei Artikelerstellung'
        })
      }
      
      return item
    }, 
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['items'] })
      qc.invalidateQueries({ queryKey: ['stock-transfers'] })
    }
  })
  const adjust = useMutation({ mutationFn: ({ id, delta }:{id:string, delta:number}) => adjustStock(id, delta, delta>0?'inbound':'adjust'), onSuccess: () => qc.invalidateQueries({ queryKey: ['items'] }) })

  const filteredItems = useMemo(() => {
    if (!items.data) return []
    
    let filtered = items.data.filter((item: any) => {
      const matchesSearch = searchTerm === '' || 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.tags && item.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase())))
      
      const matchesStockFilter = 
        stockFilter === 'all' ||
        (stockFilter === 'low' && item.stock <= item.min_stock && item.stock > 0) ||
        (stockFilter === 'out' && item.stock <= 0)
      
      return matchesSearch && matchesStockFilter
    })
    
    return filtered
  }, [items.data, searchTerm, stockFilter])

  const handleExportCSV = () => {
    if (!items.data?.length) return
    
    const exportData = items.data.map((item: any) => ({
      sku: item.sku,
      name: item.name,
      purchase_price: item.purchase_price,
      sale_price: item.sale_price,
      tax_rate: item.tax_rate,
      min_stock: item.min_stock,
      stock: item.stock,
      tags: Array.isArray(item.tags) ? item.tags.join(';') : ''
    }))
    
    const filename = `inventauri-items-${new Date().toISOString().split('T')[0]}.csv`
    exportToCSV(exportData, filename)
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Artikelverwaltung</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowImport(!showImport)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            CSV Import
          </Button>
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={!items.data?.length}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            CSV Export
          </Button>
        </div>
      </div>

      {showImport && <CSVImport />}

      {/* Search and Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Suchen & Filtern
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Nach Name, SKU oder Tags suchen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={stockFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStockFilter('all')}
              >
                Alle ({items.data?.length || 0})
              </Button>
              <Button
                variant={stockFilter === 'low' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStockFilter('low')}
                className="flex items-center gap-1"
              >
                <AlertTriangle className="h-3 w-3" />
                Niedrig ({items.data?.filter((item: any) => item.stock <= item.min_stock && item.stock > 0).length || 0})
              </Button>
              <Button
                variant={stockFilter === 'out' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStockFilter('out')}
              >
                Leer ({items.data?.filter((item: any) => item.stock <= 0).length || 0})
              </Button>
            </div>
          </div>
          {searchTerm && (
            <div className="mt-2 text-sm text-muted-foreground">
              {filteredItems.length} von {items.data?.length || 0} Artikeln gefunden
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Neuen Artikel anlegen</CardTitle>
          <CardDescription>Fügen Sie einen neuen Artikel zur Datenbank hinzu</CardDescription>
        </CardHeader>
        <CardContent>
          <ItemForm onSubmit={(d)=> add.mutate(d)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Artikelübersicht</CardTitle>
          <CardDescription>Alle verfügbaren Artikel und deren Lagerbestand</CardDescription>
        </CardHeader>
        <CardContent>
          {items.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Lade Artikel...</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Lagerbestand</TableHead>
                  <TableHead>Mindestbestand</TableHead>
                  <TableHead>Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems?.map((it:any) => (
                  <TableRow key={it.id}>
                    <TableCell className="font-mono">{it.sku}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {it.name}
                        {it.stock <= it.min_stock && (
                          <Badge variant="destructive" className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Niedrig
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`font-medium ${it.stock <= it.min_stock ? 'text-destructive' : ''}`}>
                        {it.stock}
                      </span>
                    </TableCell>
                    <TableCell>{it.min_stock}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={()=> adjust.mutate({ id: it.id, delta: +1 })}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={()=> adjust.mutate({ id: it.id, delta: -1 })}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
