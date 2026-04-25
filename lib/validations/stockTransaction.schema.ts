import { z } from 'zod';

export const stockTransactionSchema = z.object({
  product_id: z.number().positive('Product is required'),
  warehouse_id: z.number().positive('Warehouse is required'),
  txn_type: z.enum(['IN', 'OUT', 'ADJUST', 'RETURN']),
  quantity: z.number().positive('Quantity must be positive'),
  remarks: z.string().optional(),
});

export type StockTransactionFormData = z.infer<typeof stockTransactionSchema>;
