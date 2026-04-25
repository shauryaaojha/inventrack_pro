import { z } from 'zod';

export const categorySchema = z.object({
  category_name: z.string().min(2, 'Category name must be at least 2 characters').max(50),
  description: z.string().optional(),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

export const warehouseSchema = z.object({
  warehouse_name: z.string().min(2, 'Warehouse name must be at least 2 characters'),
  city: z.string().optional(),
  state: z.string().optional(),
  manager_id: z.number().positive('Manager is required').optional().nullable(),
  total_capacity: z.number().positive('Total capacity must be positive'),
  used_capacity: z.number().nonnegative('Used capacity cannot be negative'),
});

export type WarehouseFormData = z.infer<typeof warehouseSchema>;

export const employeeSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.string().min(1, 'Role is required'),
  email: z.string().email('Invalid email'),
  warehouse_id: z.number().positive('Warehouse is required').optional().nullable(),
});

export type EmployeeFormData = z.infer<typeof employeeSchema>;

export const reorderRuleSchema = z.object({
  product_id: z.number().positive('Product is required'),
  threshold_qty: z.number().positive('Threshold must be positive'),
  reorder_qty: z.number().positive('Reorder quantity must be positive'),
  auto_reorder: z.enum(['YES', 'NO']),
  preferred_supplier_id: z.number().positive('Supplier is required').optional().nullable(),
});

export type ReorderRuleFormData = z.infer<typeof reorderRuleSchema>;

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
  role: z.enum(['staff', 'manager']),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type RegisterFormData = z.infer<typeof registerSchema>;
