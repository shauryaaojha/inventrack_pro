'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Eye, Check, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function PurchaseOrdersPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelId, setCancelId] = useState<number | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['purchase-orders', statusFilter],
    queryFn: () => {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      return fetch(`/api/purchase-orders${params}`).then(r => r.json());
    },
  });

  const updateStatus = async (poId: number, status: string) => {
    try {
      const res = await fetch(`/api/purchase-orders/${poId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(`PO #${poId} ${status.toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch { toast.error('Failed to update status'); }
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    await updateStatus(cancelId, 'Cancelled');
    setCancelId(null);
  };

  return (
    <div>
      <PageHeader title="Purchase Orders">
        <Link href="/dashboard/purchase-orders/new" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg text-sm flex items-center gap-2">
          + New Order
        </Link>
      </PageHeader>

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-6">
        <TabsList>
          <TabsTrigger value="">All</TabsTrigger>
          <TabsTrigger value="Pending">Pending</TabsTrigger>
          <TabsTrigger value="Approved">Approved</TabsTrigger>
          <TabsTrigger value="Received">Received</TabsTrigger>
          <TabsTrigger value="Cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : orders.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="px-6 py-3">PO ID</th><th className="px-6 py-3">Supplier</th><th className="px-6 py-3">Created By</th>
                  <th className="px-6 py-3">Order Date</th><th className="px-6 py-3">Expected</th><th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Amount</th><th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((po: any) => (
                  <tr key={po.po_id} className="hover:bg-zinc-50">
                    <td className="px-6 py-3 font-mono text-sm">#{String(po.po_id).padStart(3, '0')}</td>
                    <td className="px-6 py-3 text-sm font-medium text-zinc-900">{po.supplier_name}</td>
                    <td className="px-6 py-3 text-sm text-zinc-500">{po.employee_name || '—'}</td>
                    <td className="px-6 py-3 text-xs text-zinc-500">{formatDate(po.order_date)}</td>
                    <td className="px-6 py-3 text-xs text-zinc-500">{formatDate(po.expected_date)}</td>
                    <td className="px-6 py-3"><StatusBadge status={po.status} /></td>
                    <td className="px-6 py-3 text-right font-mono text-sm">{formatCurrency(po.total_amount)}</td>
                    <td className="px-6 py-3 text-right flex justify-end gap-1">
                      <Link href={`/dashboard/purchase-orders/${po.po_id}`} className="text-zinc-400 hover:text-blue-600"><Eye className="w-4 h-4" /></Link>
                      {po.status === 'Pending' && <button onClick={() => updateStatus(po.po_id, 'Approved')} className="text-zinc-400 hover:text-emerald-600" title="Approve"><Check className="w-4 h-4" /></button>}
                      {po.status === 'Approved' && <button onClick={() => updateStatus(po.po_id, 'Received')} className="text-zinc-400 hover:text-blue-600" title="Mark Received"><Truck className="w-4 h-4" /></button>}
                      {po.status !== 'Cancelled' && po.status !== 'Received' && <button onClick={() => setCancelId(po.po_id)} className="text-zinc-400 hover:text-rose-600" title="Cancel"><X className="w-4 h-4" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog open={!!cancelId} onOpenChange={() => setCancelId(null)} title="Cancel Purchase Order" description="Are you sure you want to cancel this order?" onConfirm={handleCancel} confirmLabel="Cancel Order" />
    </div>
  );
}
