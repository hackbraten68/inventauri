import { Item } from './types'

export function exportToCSV(data: any[], filename: string) {
  if (!data.length) return

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header]
        // Handle arrays and objects
        if (Array.isArray(value)) {
          return `"${value.join(';')}"`
        }
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`
        }
        return value ?? ''
      }).join(',')
    )
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function parseCSV(csvText: string): string[][] {
  const lines = csvText.split('\n').filter(line => line.trim())
  const result: string[][] = []
  
  for (const line of lines) {
    const row: string[] = []
    let current = ''
    let inQuotes = false
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      
      if (char === '"') {
        inQuotes = !inQuotes
      } else if (char === ',' && !inQuotes) {
        row.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    
    row.push(current.trim())
    result.push(row)
  }
  
  return result
}

export function validateItemCSV(rows: string[][]): { valid: boolean; errors: string[]; items: Partial<Item>[] } {
  const errors: string[] = []
  const items: Partial<Item>[] = []
  
  if (rows.length < 2) {
    return { valid: false, errors: ['CSV must have at least a header row and one data row'], items: [] }
  }
  
  const headers = rows[0].map(h => h.toLowerCase().trim())
  const requiredFields = ['sku', 'name', 'purchase_price', 'sale_price']
  
  // Check required headers
  for (const field of requiredFields) {
    if (!headers.includes(field)) {
      errors.push(`Missing required column: ${field}`)
    }
  }
  
  if (errors.length > 0) {
    return { valid: false, errors, items: [] }
  }
  
  // Parse data rows
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    const item: Partial<Item> = {}
    
    try {
      headers.forEach((header, index) => {
        const value = row[index]?.trim() || ''
        
        switch (header) {
          case 'sku':
            if (!value) throw new Error(`Row ${i}: SKU is required`)
            item.sku = value
            break
          case 'name':
            if (!value) throw new Error(`Row ${i}: Name is required`)
            item.name = value
            break
          case 'purchase_price':
            const purchasePrice = parseFloat(value)
            if (isNaN(purchasePrice) || purchasePrice < 0) {
              throw new Error(`Row ${i}: Invalid purchase_price`)
            }
            item.purchase_price = purchasePrice
            break
          case 'sale_price':
            const salePrice = parseFloat(value)
            if (isNaN(salePrice) || salePrice < 0) {
              throw new Error(`Row ${i}: Invalid sale_price`)
            }
            item.sale_price = salePrice
            break
          case 'tax_rate':
            if (value) {
              const taxRate = parseFloat(value)
              if (!isNaN(taxRate)) item.tax_rate = taxRate
            }
            break
          case 'location':
            if (value) item.location = value
            break
          case 'min_stock':
            if (value) {
              const minStock = parseInt(value)
              if (!isNaN(minStock)) item.min_stock = minStock
            }
            break
          case 'tags':
            if (value) {
              item.tags = value.split(';').map(t => t.trim()).filter(Boolean)
            }
            break
        }
      })
      
      items.push(item)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Row ${i}: Invalid data`)
    }
  }
  
  return { valid: errors.length === 0, errors, items }
}
