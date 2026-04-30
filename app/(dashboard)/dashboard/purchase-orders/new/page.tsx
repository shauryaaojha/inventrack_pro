'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2, Plus } from 'lucide-react';

interface LineItem {
  product_id: number;
  quantity_ordered: number;
  unit_price: number;
}

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [supplierId, setSupplierId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedDate, setExpectedDate] = useState('');
  const [items, setItems] = useState<LineItem[]>([{ product_id: 0, quantity_ordered: 1, unit_price: 0 }]);
  const [loading, setLoading] = useState(false);

  const { data: suppliers = [] } = useQuery({ queryKey: ['suppliers'], queryFn: () => fetch('/api/suppliers').then(r => r.json()) });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => fetch('/api/employees').then(r => r.json()) });
  const { data: products = [] } = useQuery({ queryKey: ['products'], queryFn: () => fetch('/api/products').then(r => r.json()) });

  const addItem = () => setItems([...items, { product_id: 0, quantity_ordered: 1, unit_price: 0 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: string, value: any) => {
    const updated = [...items];
    (updated[i] as any)[field] = value;
    if (field === 'product_id') {
      const product = products.find((p: any) => p.product_id === parseInt(value));
      if (product) updated[i].unit_price = product.unit_price;
    }
    setItems(updated);
  };

  const total = items.reduce((sum, item) => sum + item.quantity_ordered * item.unit_price, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !employeeId || items.some(i => !i.product_id)) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplier_id: parseInt(supplierId),
          employee_id: parseInt(employeeId),
          order_date: orderDate,
          expected_date: expectedDate,
          items: items.map(i => ({ ...i, product_id: parseInt(String(i.product_id)) })),
        }),
      });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      toast.success(`Purchase Order #${data.id} created`);
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
      router.push('/dashboard/purchase-orders');
    } catch { toast.error('Failed to create purchase order'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <PageHeader title="New Purchase Order" />
      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Supplier</Label>
              <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={supplierId} onChange={e => setSupplierId(e.target.value)} required>
                <option value="">Select supplier</option>
                {suppliers.map((s: any) => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
              </select>
            </div>
            <div><Label>Employee</Label>
              <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={employeeId} onChange={e => setEmployeeId(e.target.value)} required>
                <option value="">Select employee</option>
                {employees.map((e: any) => <option key={e.employee_id} value={e.employee_id}>{e.first_name} {e.last_name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Order Date</Label><Input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} required /></div>
            <div><Label>Expected Date</Label><Input type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)} min={orderDate} required /></div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-base font-semibold">Line Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="w-4 h-4 mr-1" /> Add Item</Button>
            </div>
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="flex items-end gap-3 p-3 bg-zinc-50 rounded-lg">
                  <div className="flex-[3]"><Label className="text-xs">Product</Label>
                    <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={item.product_id} onChange={e => updateItem(i, 'product_id', e.target.value)}>
                      <option value="">Select product</option>
                      {products.map((p: any) => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
                    </select>
                  </div>
                  <div className="flex-1"><Label className="text-xs">Qty</Label>
                    <Input type="number" min="1" value={item.quantity_ordered} onChange={e => updateItem(i, 'quantity_ordered', parseInt(e.target.value) || 0)} />
                  </div>
                  <div className="flex-1"><Label className="text-xs">Unit Price</Label>
                    <Input type="number" step="0.01" value={item.unit_price} onChange={e => updateItem(i, 'unit_price', parseFloat(e.target.value) || 0)} />
                  </div>
                  <div className="flex-1 text-right">
                    <p className="text-sm font-mono font-bold mb-2">{formatCurrency(item.quantity_ordered * item.unit_price)}</p>
                  </div>
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="text-rose-400 hover:text-rose-600 mb-2"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-lg font-bold text-zinc-900">Total: {formatCurrency(total)}</div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-500">
                {loading ? 'Creating...' : 'Create Order'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
