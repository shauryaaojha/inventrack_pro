'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Search, Eye } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supplierSchema, SupplierFormData } from '@/lib/validations/supplier.schema';
import { formatCurrency } from '@/lib/utils';

export default function SuppliersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewSupplierId, setViewSupplierId] = useState<number | null>(null);

  const { data: suppliers = [], isLoading } = useQuery({
    queryKey: ['suppliers', search, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      return fetch(`/api/suppliers?${params}`).then(r => r.json());
    },
  });

  const { data: supplierProducts = [] } = useQuery({
    queryKey: ['supplier-products', viewSupplierId],
    queryFn: () => viewSupplierId ? fetch(`/api/suppliers/${viewSupplierId}/products`).then(r => r.json()) : Promise.resolve([]),
    enabled: !!viewSupplierId,
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SupplierFormData>({ resolver: zodResolver(supplierSchema) });

  const openAdd = () => { setEditing(null); reset({ status: 'Active', lead_time_days: 7 } as any); setModalOpen(true); };
  const openEdit = (s: any) => { setEditing(s); reset(s); setModalOpen(true); };

  const onSubmit = async (data: SupplierFormData) => {
    try {
      const url = editing ? `/api/suppliers/${editing.supplier_id}` : '/api/suppliers';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('Failed');
      toast.success(editing ? 'Supplier updated' : 'Supplier created');
      setModalOpen(false); qc.invalidateQueries({ queryKey: ['suppliers'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/suppliers/${deleteId}`, { method: 'DELETE' });
      toast.success('Supplier deleted'); setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['suppliers'] });
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <PageHeader title="Suppliers" actionLabel="Add Supplier" onAction={openAdd} />
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
          <Input placeholder="Search by name or city..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : suppliers.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="px-6 py-3">Name</th><th className="px-6 py-3">Contact</th><th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3">City</th><th className="px-6 py-3">Lead Time</th><th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {suppliers.map((s: any) => (
                  <tr key={s.supplier_id} className="hover:bg-zinc-50">
                    <td className="px-6 py-3 font-medium text-zinc-900 text-sm">{s.supplier_name}</td>
                    <td className="px-6 py-3 text-sm text-zinc-600">{s.contact_person || '—'}</td>
                    <td className="px-6 py-3 text-sm text-zinc-600">{s.phone || '—'}</td>
                    <td className="px-6 py-3 text-sm text-zinc-600">{s.city || '—'}, {s.state || ''}</td>
                    <td className="px-6 py-3 text-sm">{s.lead_time_days} days</td>
                    <td className="px-6 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-6 py-3 text-right flex justify-end gap-1">
                      <button onClick={() => openEdit(s)} className="text-zinc-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteId(s.supplier_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                      <button onClick={() => setViewSupplierId(s.supplier_id)} className="text-zinc-400 hover:text-blue-600"><Eye className="w-4 h-4" /></button>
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
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Edit Supplier' : 'Add Supplier'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Supplier Name</Label><Input {...register('supplier_name')} />{errors.supplier_name && <p className="text-xs text-rose-500">{errors.supplier_name.message}</p>}</div>
              <div><Label>Contact Person</Label><Input {...register('contact_person')} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phone</Label><Input {...register('phone')} /></div>
              <div><Label>Email</Label><Input type="email" {...register('email')} /></div>
            </div>
            <div><Label>Street</Label><Input {...register('street')} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>City</Label><Input {...register('city')} /></div>
              <div><Label>State</Label><Input {...register('state')} /></div>
              <div><Label>Pincode</Label><Input {...register('pincode')} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Lead Time (days)</Label><Input type="number" {...register('lead_time_days', { valueAsNumber: true })} /></div>
              <div><Label>Status</Label>
                <select {...register('status')} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm">
                  <option value="Active">Active</option><option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editing ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Products Drawer */}
      <Sheet open={!!viewSupplierId} onOpenChange={() => setViewSupplierId(null)}>
        <SheetContent>
          <SheetHeader><SheetTitle>Supplier Products</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-3">
            {supplierProducts.length === 0 ? <p className="text-sm text-zinc-500">No products found</p> :
              supplierProducts.map((p: any) => (
                <div key={p.product_id} className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg">
                  <div><p className="font-medium text-sm">{p.product_name}</p><p className="text-xs text-zinc-500">{p.unit}</p></div>
                  <div className="text-right">
                    <p className="font-mono text-sm">{formatCurrency(p.supply_price)}</p>
                    {p.is_primary === 'YES' && <StatusBadge status="YES" className="text-[8px]" />}
                  </div>
                </div>
              ))
            }
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Supplier" description="Are you sure?" onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
