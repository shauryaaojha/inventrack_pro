// Database Row Types

export interface Category {
  category_id: number;
  category_name: string;
  description: string | null;
}

export interface Supplier {
  supplier_id: number;
  supplier_name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  lead_time_days: number;
  status: 'Active' | 'Inactive';
}

export interface Warehouse {
  warehouse_id: number;
  warehouse_name: string;
  city: string | null;
  state: string | null;
  manager_id: number | null;
  total_capacity: number;
  used_capacity: number;
}

export interface Employee {
  employee_id: number;
  first_name: string;
  last_name: string;
  role: string;
  email: string;
  warehouse_id: number | null;
}

export interface Product {
  product_id: number;
  product_name: string;
  category_id: number;
  unit: string;
  unit_price: number;
  reorder_level: number;
  max_stock_level: number;
  status: 'Active' | 'Discontinued';
}

export interface ProductSupplier {
  product_id: number;
  supplier_id: number;
  supply_price: number;
  lead_time_days: number;
  is_primary: 'YES' | 'NO';
}

export interface Stock {
  stock_id: number;
  product_id: number;
  warehouse_id: number;
  quantity_available: number;
  quantity_reserved: number;
  last_updated: string;
}

export interface ReorderRule {
  rule_id: number;
  product_id: number;
  threshold_qty: number;
  reorder_qty: number;
  auto_reorder: 'YES' | 'NO';
  preferred_supplier_id: number | null;
}

export interface PurchaseOrder {
  po_id: number;
  supplier_id: number;
  employee_id: number;
  order_date: string;
  expected_date: string;
  status: 'Pending' | 'Approved' | 'Received' | 'Cancelled';
}

export interface OrderItem {
  item_id: number;
  po_id: number;
  product_id: number;
  quantity_ordered: number;
  unit_price: number;
  total_price: number;
}

export interface StockTransaction {
  txn_id: number;
  product_id: number;
  warehouse_id: number;
  employee_id: number;
  txn_type: 'IN' | 'OUT' | 'ADJUST' | 'RETURN';
  quantity: number;
  txn_date: string;
  remarks: string | null;
}

export interface AuditLog {
  log_id: number;
  table_name: string;
  action: string;
  record_id: number;
  changed_by: string | null;
  changed_on: string;
  details: string | null;
}

export interface User {
  user_id: number;
  email: string;
  password: string;
  name: string | null;
  role: 'admin' | 'manager' | 'staff';
  employee_id: number | null;
  created_at: string;
}

// Extended types for joined queries
export interface ProductWithCategory extends Product {
  category_name: string;
}

export interface StockWithDetails extends Stock {
  product_name: string;
  category_name: string;
  warehouse_name: string;
  reorder_level: number;
  threshold_qty?: number;
}

export interface PurchaseOrderWithDetails extends PurchaseOrder {
  supplier_name: string;
  employee_name: string;
  total_amount: number;
}

export interface WarehouseWithManager extends Warehouse {
  manager_name: string | null;
}

export interface EmployeeWithWarehouse extends Employee {
  warehouse_name: string | null;
}

export interface ReorderRuleWithDetails extends ReorderRule {
  product_name: string;
  supplier_name: string | null;
  current_stock: number;
}

export interface StockTransactionWithDetails extends StockTransaction {
  product_name: string;
  warehouse_name: string;
  employee_name: string;
}
