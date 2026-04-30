import { z } from 'zod';

export const productSchema = z.object({
  product_name: z.string().min(2, 'Product name must be at least 2 characters').max(100),
  category_id: z.number().positive('Category is required'),
  unit: z.string().min(1, 'Unit is required').max(20),
  unit_price: z.number().positive('Unit price must be positive'),
  reorder_level: z.number().nonnegative('Reorder level cannot be negative'),
  max_stock_level: z.number().positive('Max stock level must be positive'),
  status: z.enum(['Active', 'Discontinued']),
  warehouse_id: z.number().optional(),
  initial_stock: z.number().nonnegative().optional(),
});

export type ProductFormData = z.infer<typeof productSchema>;
