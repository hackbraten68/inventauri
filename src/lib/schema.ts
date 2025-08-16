import { z } from 'zod'

export const itemSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  purchase_price: z.coerce.number().nonnegative(),
  sale_price: z.coerce.number().nonnegative(),
  tax_rate: z.coerce.number().min(0).max(1),
  location: z.string().optional().nullable(),
  min_stock: z.coerce.number().int().min(0),
  tags: z.array(z.string()).optional().default([])
})

export type ItemInput = z.infer<typeof itemSchema>
