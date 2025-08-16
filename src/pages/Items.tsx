import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listItems, createItem, adjustStock } from '../api/items'
import ItemForm from '../components/ItemForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Minus, AlertTriangle } from 'lucide-react'

export default function Items() {
  const qc = useQueryClient()
  const items = useQuery({ queryKey: ['items'], queryFn: listItems })
  const add = useMutation({ mutationFn: createItem, onSuccess: () => qc.invalidateQueries({ queryKey: ['items'] }) })
  const adjust = useMutation({ mutationFn: ({ id, delta }:{id:string, delta:number}) => adjustStock(id, delta, delta>0?'inbound':'adjust'), onSuccess: () => qc.invalidateQueries({ queryKey: ['items'] }) })

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Artikelverwaltung</h1>
      </div>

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
                  <TableHead>Lagerort</TableHead>
                  <TableHead>Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.data?.map((it:any) => (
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
                    <TableCell>{it.location ?? '-'}</TableCell>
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
