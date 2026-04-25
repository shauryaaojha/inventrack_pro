'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { CardSkeleton } from '@/components/common/LoadingSkeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { warehouseSchema, WarehouseFormData } from '@/lib/validations/other.schema';
import Link from 'next/link';

export default function WarehousesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => fetch('/api/warehouses').then(r => r.json()),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: () => fetch('/api/employees').then(r => r.json()),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<WarehouseFormData>({ resolver: zodResolver(warehouseSchema) });

  const openAdd = () => { setEditing(null); reset({ total_capacity: 1000, used_capacity: 0 } as any); setModalOpen(true); };
  const openEdit = (w: any) => { setEditing(w); reset(w); setModalOpen(true); };

  const onSubmit = async (data: WarehouseFormData) => {
    try {
      const method = editing ? 'PUT' : 'POST';
      const body = editing ? { ...data, warehouse_id: editing.warehouse_id } : data;
      const res = await fetch('/api/warehouses', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      toast.success(editing ? 'Warehouse updated' : 'Warehouse created');
      setModalOpen(false); qc.invalidateQueries({ queryKey: ['warehouses'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/warehouses?id=${deleteId}`, { method: 'DELETE' });
      toast.success('Warehouse deleted'); setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['warehouses'] });
    } catch { toast.error('Failed to delete'); }
  };

  const getCapacityColor = (pct: number) => pct > 85 ? 'text-rose-600' : pct > 60 ? 'text-amber-600' : 'text-emerald-600';

  return (
    <div>
      <PageHeader title="Warehouses" actionLabel="Add Warehouse" onAction={openAdd} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />) :
          warehouses.map((w: any) => {
            const pct = w.total_capacity > 0 ? Math.round((w.used_capacity / w.total_capacity) * 100) : 0;
            return (
              <div key={w.warehouse_id} className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-zinc-900">{w.warehouse_name}</h3>
                    <p className="text-sm text-zinc-500">{w.city}, {w.state}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(w)} className="text-zinc-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(w.warehouse_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <p className="text-xs text-zinc-500 mb-3">Manager: <span className="font-medium text-zinc-700">{w.manager_name || 'Unassigned'}</span></p>
                <div className="mb-2">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-500">Capacity</span>
                    <span className={`font-bold ${getCapacityColor(pct)}`}>{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <p className="text-[10px] text-zinc-400 mt-1">{w.used_capacity.toLocaleString()} / {w.total_capacity.toLocaleString()} units</p>
                </div>
                <Link href={`/dashboard/stock?warehouse=${w.warehouse_id}`} className="block mt-4 text-center text-sm text-emerald-600 font-semibold hover:underline">
                  View Stock →
                </Link>
              </div>
            );
          })
        }
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Warehouse' : 'Add Warehouse'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Warehouse Name</Label><Input {...register('warehouse_name')} />{errors.warehouse_name && <p className="text-xs text-rose-500">{errors.warehouse_name.message}</p>}</div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>City</Label><Input {...register('city')} /></div>
              <div><Label>State</Label><Input {...register('state')} /></div>
            </div>
            <div><Label>Manager</Label>
              <select {...register('manager_id', { valueAsNumber: true })} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm">
                <option value="">Select manager</option>
                {employees.map((e: any) => <option key={e.employee_id} value={e.employee_id}>{e.first_name} {e.last_name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Total Capacity</Label><Input type="number" {...register('total_capacity', { valueAsNumber: true })} /></div>
              <div><Label>Used Capacity</Label><Input type="number" {...register('used_capacity', { valueAsNumber: true })} /></div>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editing ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Warehouse" description="Are you sure?" onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
