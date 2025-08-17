import { useState, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createItem } from '../api/items'
import { parseCSV, validateItemCSV } from '../lib/csv'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'

export default function CSVImport() {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<{ success: number; errors: string[] } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const qc = useQueryClient()

  const createMutation = useMutation({
    mutationFn: createItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['items'] })
  })

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile)
      setResults(null)
    }
  }

  const handleImport = async () => {
    if (!file) return

    setImporting(true)
    setProgress(0)
    setResults(null)

    try {
      const text = await file.text()
      const rows = parseCSV(text)
      const validation = validateItemCSV(rows)

      if (!validation.valid) {
        setResults({ success: 0, errors: validation.errors })
        setImporting(false)
        return
      }

      const items = validation.items
      const errors: string[] = []
      let successCount = 0

      for (let i = 0; i < items.length; i++) {
        try {
          await createMutation.mutateAsync(items[i] as any)
          successCount++
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`Row ${i + 2}: ${errorMsg}`)
        }
        setProgress(((i + 1) / items.length) * 100)
      }

      setResults({ success: successCount, errors })
    } catch (error) {
      setResults({ 
        success: 0, 
        errors: [error instanceof Error ? error.message : 'Failed to process CSV file'] 
      })
    }

    setImporting(false)
  }

  const resetImport = () => {
    setFile(null)
    setResults(null)
    setProgress(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          CSV Import
        </CardTitle>
        <CardDescription>
          Artikel aus CSV-Datei importieren. Erforderliche Spalten: sku, name, purchase_price, sale_price
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!file && !results && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground mb-4">
                CSV-Datei mit Artikeldaten auswählen
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()}
              >
                Datei auswählen
              </Button>
            </div>
            
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>CSV Format:</strong> sku, name, purchase_price, sale_price, tax_rate (optional),
                min_stock (optional), tags (optional, semicolon-separated)
                <br />
                Hinweis: Standort-Zuweisungen erfolgen jetzt über POS-Standorte und Transfers, nicht mehr per CSV-Spalte "location".
              </AlertDescription>
            </Alert>
          </div>
        )}

        {file && !importing && !results && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span className="font-medium">{file.name}</span>
                <span className="text-sm text-muted-foreground">
                  ({(file.size / 1024).toFixed(1)} KB)
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={resetImport}>
                Entfernen
              </Button>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleImport} className="flex-1">
                Import starten
              </Button>
            </div>
          </div>
        )}

        {importing && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">Importiere Artikel...</p>
              <Progress value={progress} className="w-full" />
              <p className="text-xs text-muted-foreground mt-1">{Math.round(progress)}%</p>
            </div>
          </div>
        )}

        {results && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Import abgeschlossen</span>
            </div>
            
            <div className="grid gap-2">
              <div className="flex justify-between p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <span>Erfolgreich importiert:</span>
                <span className="font-medium">{results.success} Artikel</span>
              </div>
              
              {results.errors.length > 0 && (
                <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                  <p className="font-medium text-red-800 dark:text-red-200 mb-2">
                    Fehler ({results.errors.length}):
                  </p>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {results.errors.map((error, index) => (
                      <p key={index} className="text-sm text-red-700 dark:text-red-300">
                        {error}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            <Button onClick={resetImport} variant="outline" className="w-full">
              Neuen Import starten
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
