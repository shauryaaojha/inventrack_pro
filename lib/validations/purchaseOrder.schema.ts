import { z } from 'zod';

export const purchaseOrderSchema = z.object({
  supplier_id: z.number().positive('Supplier is required'),
  employee_id: z.number().positive('Employee is required'),
  order_date: z.string().min(1, 'Order date is required'),
  expected_date: z.string().min(1, 'Expected date is required'),
  items: z.array(z.object({
    product_id: z.number().positive('Product is required'),
    quantity_ordered: z.number().positive('Quantity must be positive'),
    unit_price: z.number().positive('Unit price must be positive'),
  })).min(1, 'At least one item is required'),
});

export type PurchaseOrderFormData = z.infer<typeof purchaseOrderSchema>;
