import { useQuery } from '@tanstack/react-query'
import { listMovements } from '../api/movements'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown, Package } from 'lucide-react'

export default function Movements() {
  const q = useQuery({ queryKey: ['movements'], queryFn: () => listMovements(100) })
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Bewegungen</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lagerbewegungen</CardTitle>
          <CardDescription>Übersicht aller Lagerbewegungen und Bestandsänderungen</CardDescription>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Lade Bewegungen...</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zeitpunkt</TableHead>
                  <TableHead>Artikel</TableHead>
                  <TableHead>Änderung</TableHead>
                  <TableHead>Grund</TableHead>
                  <TableHead>Referenz</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {q.data?.map((m:any) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {new Date(m.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(m.created_at).toLocaleTimeString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{m.item_name}</div>
                          <div className="text-sm text-muted-foreground font-mono">{m.item_sku}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {m.delta > 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-600" />
                        )}
                        <Badge variant={m.delta > 0 ? "default" : "destructive"}>
                          {m.delta > 0 ? '+' : ''}{m.delta}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {m.reason}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {m.ref ?? '-'}
                      </span>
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
