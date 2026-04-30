'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils';
import { Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productSchema, ProductFormData } from '@/lib/validations/product.schema';

export default function ProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', search, catFilter, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (catFilter) params.set('category', catFilter);
      if (statusFilter) params.set('status', statusFilter);
      return fetch(`/api/products?${params}`).then(r => r.json());
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/categories').then(r => r.json()),
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => fetch('/api/warehouses').then(r => r.json()),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
  });

  const openAdd = () => { 
    setEditingProduct(null); 
    reset({ 
      status: 'Active',
      initial_stock: 0,
      warehouse_id: warehouses[0]?.warehouse_id
    } as any); 
    setModalOpen(true); 
  };
  const openEdit = (p: any) => {
    setEditingProduct(p);
    reset({ product_name: p.product_name, category_id: p.category_id, unit: p.unit, unit_price: p.unit_price, reorder_level: p.reorder_level, max_stock_level: p.max_stock_level, status: p.status });
    setModalOpen(true);
  };

  const onSubmit = async (data: ProductFormData) => {
    try {
      const url = editingProduct ? `/api/products/${editingProduct.product_id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Failed'); }
      toast.success(editingProduct ? 'Product updated successfully' : 'Product added successfully');
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/products/${deleteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Product deleted successfully');
      setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch (err: any) { toast.error('Failed to delete product'); }
  };

  return (
    <div>
      <PageHeader title="Products" actionLabel="Add Product" onAction={openAdd} />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
          <Input placeholder="Search products..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c: any) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
        </select>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Discontinued">Discontinued</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : products.length === 0 ? <EmptyState message="No products found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="px-6 py-3">Product Name</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Unit</th>
                  <th className="px-6 py-3">Unit Price</th>
                  <th className="px-6 py-3">Reorder Level</th>
                  <th className="px-6 py-3">Max Stock</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p: any) => (
                  <tr key={p.product_id} className="hover:bg-zinc-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-zinc-900 text-sm">{p.product_name}</td>
                    <td className="px-6 py-3"><StatusBadge status={p.category_name} className="bg-zinc-100 text-zinc-700" /></td>
                    <td className="px-6 py-3 text-zinc-600 text-sm">{p.unit}</td>
                    <td className="px-6 py-3 font-mono text-sm">{formatCurrency(p.unit_price)}</td>
                    <td className="px-6 py-3 text-sm text-zinc-600">{p.reorder_level}</td>
                    <td className="px-6 py-3 text-sm text-zinc-600">{p.max_stock_level}</td>
                    <td className="px-6 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-6 py-3 text-right">
                      <button onClick={() => openEdit(p)} className="text-zinc-400 hover:text-emerald-600 mr-2"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteId(p.product_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Product Name</Label><Input {...register('product_name')} />{errors.product_name && <p className="text-xs text-rose-500 mt-1">{errors.product_name.message}</p>}</div>
            <div><Label>Category</Label>
              <select {...register('category_id', { valueAsNumber: true })} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm">
                <option value="">Select category</option>
                {categories.map((c: any) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
              </select>
              {errors.category_id && <p className="text-xs text-rose-500 mt-1">{errors.category_id.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Unit</Label><Input {...register('unit')} />{errors.unit && <p className="text-xs text-rose-500 mt-1">{errors.unit.message}</p>}</div>
              <div><Label>Unit Price (₹)</Label><Input type="number" step="0.01" {...register('unit_price', { valueAsNumber: true })} />{errors.unit_price && <p className="text-xs text-rose-500 mt-1">{errors.unit_price.message}</p>}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Reorder Level</Label><Input type="number" {...register('reorder_level', { valueAsNumber: true })} /></div>
              <div><Label>Max Stock Level</Label><Input type="number" {...register('max_stock_level', { valueAsNumber: true })} /></div>
            </div>
            <div><Label>Status</Label>
              <select {...register('status')} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm">
                <option value="Active">Active</option>
                <option value="Discontinued">Discontinued</option>
              </select>
            </div>

            {!editingProduct && (
              <div className="bg-zinc-50 p-4 rounded-lg space-y-4 border border-zinc-100">
                <h4 className="text-sm font-semibold text-zinc-900">Initial Stock Setup</h4>
                <div>
                  <Label>Warehouse</Label>
                  <select {...register('warehouse_id', { valueAsNumber: true })} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="">Select warehouse</option>
                    {warehouses.map((w: any) => <option key={w.warehouse_id} value={w.warehouse_id}>{w.warehouse_name}</option>)}
                  </select>
                </div>
                <div>
                  <Label>Initial Stock Quantity</Label>
                  <Input type="number" {...register('initial_stock', { valueAsNumber: true })} placeholder="0" />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editingProduct ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Product" description="Are you sure you want to delete this product? This action cannot be undone." onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
