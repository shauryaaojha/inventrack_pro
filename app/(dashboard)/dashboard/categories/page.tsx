'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { categorySchema, CategoryFormData } from '@/lib/validations/other.schema';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetch('/api/categories').then(r => r.json()),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
  });

  const openAdd = () => { setEditing(null); reset({}); setModalOpen(true); };
  const openEdit = (c: any) => { setEditing(c); reset({ category_name: c.category_name, description: c.description }); setModalOpen(true); };

  const onSubmit = async (data: CategoryFormData) => {
    try {
      const method = editing ? 'PUT' : 'POST';
      const body = editing ? { ...data, category_id: editing.category_id } : data;
      const res = await fetch('/api/categories', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      toast.success(editing ? 'Category updated' : 'Category created');
      setModalOpen(false); qc.invalidateQueries({ queryKey: ['categories'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/categories?id=${deleteId}`, { method: 'DELETE' });
      toast.success('Category deleted'); setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['categories'] });
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <PageHeader title="Categories" actionLabel="Add Category" onAction={openAdd} />
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : categories.length === 0 ? <EmptyState /> : (
          <table className="w-full text-left">
            <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
              <tr><th className="px-6 py-3">ID</th><th className="px-6 py-3">Name</th><th className="px-6 py-3">Description</th><th className="px-6 py-3">Products</th><th className="px-6 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {categories.map((c: any) => (
                <tr key={c.category_id} className="hover:bg-zinc-50">
                  <td className="px-6 py-3 text-sm font-mono">{c.category_id}</td>
                  <td className="px-6 py-3 text-sm font-medium text-zinc-900">{c.category_name}</td>
                  <td className="px-6 py-3 text-sm text-zinc-500">{c.description || '—'}</td>
                  <td className="px-6 py-3 text-sm font-medium">{c.product_count}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={() => openEdit(c)} className="text-zinc-400 hover:text-emerald-600 mr-2"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(c.category_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Category' : 'Add Category'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Category Name</Label><Input {...register('category_name')} />{errors.category_name && <p className="text-xs text-rose-500 mt-1">{errors.category_name.message}</p>}</div>
            <div><Label>Description</Label><Textarea {...register('description')} /></div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editing ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Category" description="Are you sure? Products in this category will be affected." onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
