import { useQuery } from '@tanstack/react-query'
import { revenueSince, salesByItem, salesSeries, computeAbc } from '../api/analytics'
import { exportToCSV } from '../lib/csv'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'
import { Download } from 'lucide-react'

export default function Dashboard() {
  const { data: revenue } = useQuery({
    queryKey: ['revenue'],
    queryFn: () => revenueSince(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
  })

  const { data: topItems } = useQuery({
    queryKey: ['topItems'],
    queryFn: () => salesByItem(5)
  })

  const { data: salesData } = useQuery({
    queryKey: ['salesData'],
    queryFn: () => salesSeries(30)
  })

  const abcData = topItems ? computeAbc(topItems) : []

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

  const handleExportSalesData = () => {
    if (!topItems?.length) return
    
    const filename = `inventauri-sales-${new Date().toISOString().split('T')[0]}.csv`
    exportToCSV(topItems, filename)
  }

  const handleExportRevenueData = () => {
    if (!salesData?.length) return
    
    const filename = `inventauri-revenue-${new Date().toISOString().split('T')[0]}.csv`
    exportToCSV(salesData, filename)
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportSalesData}
            disabled={!topItems?.length}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Verkäufe
          </Button>
          <Button
            variant="outline"
            onClick={handleExportRevenueData}
            disabled={!salesData?.length}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Umsatz
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Umsatz (30 Tage)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€{revenue?.toFixed(2) || '0.00'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verkäufe (30 Tage)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{salesData?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Artikel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{topItems?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ABC-Klassen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{abcData.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Umsatzentwicklung</CardTitle>
            <CardDescription>Umsatz der letzten 30 Tage</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={salesData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#8884d8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>ABC-Analyse</CardTitle>
            <CardDescription>Top Artikel nach Umsatz</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={abcData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="total_revenue"
                >
                  {abcData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Items Table */}
      <Card>
        <CardHeader>
          <CardTitle>Meistverkaufte Artikel</CardTitle>
          <CardDescription>Top 5 Artikel nach Verkaufsmenge</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topItems?.map((item, index) => (
              <div key={item.item_id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">SKU: {item.sku}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium">{item.total_qty} Stück</p>
                  <p className="text-sm text-muted-foreground">€{item.total_revenue.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
