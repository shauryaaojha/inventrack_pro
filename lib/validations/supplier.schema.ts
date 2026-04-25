import { z } from 'zod';

export const supplierSchema = z.object({
  supplier_name: z.string().min(2, 'Supplier name must be at least 2 characters'),
  contact_person: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  lead_time_days: z.number().positive('Lead time must be positive'),
  status: z.enum(['Active', 'Inactive']),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;
