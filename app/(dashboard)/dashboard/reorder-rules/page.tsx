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
import { Switch } from '@/components/ui/switch';

export default function ReorderRulesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    product_id: '', threshold_qty: '', reorder_qty: '', auto_reorder: 'YES', preferred_supplier_id: ''
  });

  const { data: rules = [], isLoading } = useQuery({ queryKey: ['reorder-rules'], queryFn: () => fetch('/api/reorder-rules').then(r => r.json()) });
  const { data: products = [] } = useQuery({ queryKey: ['products'], queryFn: () => fetch('/api/products').then(r => r.json()) });
  const { data: suppliers = [] } = useQuery({ queryKey: ['suppliers'], queryFn: () => fetch('/api/suppliers').then(r => r.json()) });

  const openAdd = () => {
    setEditing(null);
    setFormData({ product_id: '', threshold_qty: '', reorder_qty: '', auto_reorder: 'YES', preferred_supplier_id: '' });
    setModalOpen(true);
  };

  const openEdit = (r: any) => {
    setEditing(r);
    setFormData({
      product_id: String(r.product_id), threshold_qty: String(r.threshold_qty), reorder_qty: String(r.reorder_qty),
      auto_reorder: r.auto_reorder, preferred_supplier_id: String(r.preferred_supplier_id || '')
    });
    setModalOpen(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = {
        ...formData,
        product_id: parseInt(formData.product_id),
        threshold_qty: parseInt(formData.threshold_qty),
        reorder_qty: parseInt(formData.reorder_qty),
        preferred_supplier_id: formData.preferred_supplier_id ? parseInt(formData.preferred_supplier_id) : null,
        ...(editing ? { rule_id: editing.rule_id } : {}),
      };
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch('/api/reorder-rules', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed');
      toast.success(editing ? 'Rule updated' : 'Rule created');
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['reorder-rules'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch (err: any) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/reorder-rules?id=${deleteId}`, { method: 'DELETE' });
      toast.success('Rule deleted'); setDeleteId(null);
      qc.invalidateQueries({ queryKey: ['reorder-rules'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch { toast.error('Failed to delete'); }
  };

  const triggerReorder = async (productId: number) => {
    try {
      const res = await fetch('/api/reorder/trigger', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId }),
      });
      const data = await res.json();
      if (data.created) {
        toast.success(`PO #${data.po_id} created`);
        qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
        qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
      }
      else toast.info(data.reason || 'No reorder needed');
    } catch { toast.error('Failed to trigger reorder'); }
  };

  return (
    <div>
      <PageHeader title="Reorder Rules" description="Define automatic stock replenishment rules" actionLabel="Add Rule" onAction={openAdd} />

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : rules.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="px-6 py-3">Product</th><th className="px-6 py-3">Threshold</th><th className="px-6 py-3">Current</th>
                  <th className="px-6 py-3">Reorder Qty</th><th className="px-6 py-3">Auto</th><th className="px-6 py-3">Supplier</th>
                  <th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rules.map((r: any) => {
                  const belowThreshold = r.current_stock < r.threshold_qty;
                  return (
                    <tr key={r.rule_id} className="hover:bg-zinc-50">
                      <td className="px-6 py-3 font-medium text-zinc-900 text-sm">{r.product_name}</td>
                      <td className="px-6 py-3 text-sm">{r.threshold_qty}</td>
                      <td className={`px-6 py-3 text-sm font-bold ${belowThreshold ? 'text-rose-600' : 'text-emerald-600'}`}>{r.current_stock}</td>
                      <td className="px-6 py-3 text-sm">{r.reorder_qty}</td>
                      <td className="px-6 py-3"><StatusBadge status={r.auto_reorder} /></td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{r.supplier_name || '—'}</td>
                      <td className="px-6 py-3">
                        {belowThreshold ? (
                          <span className="text-rose-600 text-xs font-bold bg-rose-50 px-2 py-0.5 rounded">BELOW THRESHOLD</span>
                        ) : (
                          <span className="text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-0.5 rounded">OK</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right flex justify-end gap-1">
                        {belowThreshold && <button onClick={() => triggerReorder(r.product_id)} className="bg-zinc-900 text-white text-[11px] font-bold px-2 py-1 rounded hover:bg-emerald-600">Reorder</button>}
                        <button onClick={() => openEdit(r)} className="text-zinc-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteId(r.rule_id)} className="text-zinc-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Edit Rule' : 'Add Rule'}</DialogTitle></DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div><Label>Product</Label>
              <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={formData.product_id} onChange={e => setFormData({ ...formData, product_id: e.target.value })} required>
                <option value="">Select product</option>
                {products.map((p: any) => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Threshold Qty</Label><Input type="number" value={formData.threshold_qty} onChange={e => setFormData({ ...formData, threshold_qty: e.target.value })} required /></div>
              <div><Label>Reorder Qty</Label><Input type="number" value={formData.reorder_qty} onChange={e => setFormData({ ...formData, reorder_qty: e.target.value })} required /></div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={formData.auto_reorder === 'YES'} onCheckedChange={v => setFormData({ ...formData, auto_reorder: v ? 'YES' : 'NO' })} />
              <Label>Auto-Reorder {formData.auto_reorder === 'YES' ? 'Enabled' : 'Disabled'}</Label>
            </div>
            <div><Label>Preferred Supplier</Label>
              <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={formData.preferred_supplier_id} onChange={e => setFormData({ ...formData, preferred_supplier_id: e.target.value })}>
                <option value="">Select supplier (optional)</option>
                {suppliers.map((s: any) => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500">{editing ? 'Update' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="Delete Rule" description="Are you sure?" onConfirm={handleDelete} confirmLabel="Delete" />
    </div>
  );
}
