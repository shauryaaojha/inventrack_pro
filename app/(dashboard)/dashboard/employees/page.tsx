'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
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
import { employeeSchema, EmployeeFormData } from '@/lib/validations/other.schema';

export default function EmployeesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: employees = [], isLoading } = useQuery({ queryKey: ['employees'], queryFn: () => fetch('/api/employees').then(r => r.json()) });
  const { data: warehouses = [] } = useQuery({ queryKey: ['warehouses'], queryFn: () => fetch('/api/warehouses').then(r => r.json()) });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmployeeFormData>({ resolver: zodResolver(employeeSchema) });

  const openAdd = () => { setEditing(null); reset({}); setModalOpen(true); };
  const openEdit = (e: any) => { setEditing(e); reset(e); setModalOpen(true); };

  const onSubmit = async (data: EmployeeFormData) => {
    try {
      const method = editing ? 'PUT' : 'POST';
      const body = editing ? { ...data, employee_id: editing.employee_id } : data;
      const res = await fetch('/api/employees', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      toast.success(editing ? 'Employee updated' : 'Employee created');
      setModalOpen(false); qc.invalidateQueries({ queryKey: ['employees'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/employees?id=${deleteId}`, { method: 'DELETE' });
      toast.success('Employee deleted'); setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['employees'] });
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <PageHeader title="Employees" actionLabel="Add Employee" onAction={openAdd} />
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : employees.length === 0 ? <EmptyState /> : (
          <table className="w-full text-left">
            <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
              <tr><th className="px-6 py-3">Full Name</th><th className="px-6 py-3">Role</th><th className="px-6 py-3">Email</th><th className="px-6 py-3">Warehouse</th><th className="px-6 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {employees.map((e: any) => (
                <tr key={e.employee_id} className="hover:bg-zinc-50">
                  <td className="px-6 py-3 font-medium text-zinc-900 text-sm">{e.first_name} {e.last_name}</td>
                  <td className="px-6 py-3"><span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded uppercase">{e.role}</span></td>
                  <td className="px-6 py-3 text-sm text-zinc-600">{e.email}</td>
                  <td className="px-6 py-3 text-sm text-zinc-600">{e.warehouse_name || '—'}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={() => openEdit(e)} className="text-zinc-400 hover:text-emerald-600 mr-2"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(e.employee_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Employee' : 'Add Employee'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>First Name</Label><Input {...register('first_name')} />{errors.first_name && <p className="text-xs text-rose-500">{errors.first_name.message}</p>}</div>
              <div><Label>Last Name</Label><Input {...register('last_name')} />{errors.last_name && <p className="text-xs text-rose-500">{errors.last_name.message}</p>}</div>
            </div>
            <div><Label>Role</Label><Input {...register('role')} /></div>
            <div><Label>Email</Label><Input type="email" {...register('email')} />{errors.email && <p className="text-xs text-rose-500">{errors.email.message}</p>}</div>
            <div><Label>Warehouse</Label>
              <select {...register('warehouse_id', { valueAsNumber: true })} className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm">
                <option value="">Select warehouse</option>
                {warehouses.map((w: any) => <option key={w.warehouse_id} value={w.warehouse_id}>{w.warehouse_name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editing ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Employee" description="Are you sure?" onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
