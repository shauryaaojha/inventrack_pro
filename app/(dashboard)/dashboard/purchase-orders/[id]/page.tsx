'use client';

import { use } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { ArrowLeft, Check, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import StatusBadge from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { ChartSkeleton } from '@/components/common/LoadingSkeleton';

export default function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();

  const { data: po, isLoading } = useQuery({
    queryKey: ['purchase-order', id],
    queryFn: () => fetch(`/api/purchase-orders/${id}`).then(r => r.json()),
  });

  const updateStatus = async (status: string) => {
    try {
      const res = await fetch(`/api/purchase-orders/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(`PO ${status.toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ['purchase-order', id] });
    } catch { toast.error('Failed to update status'); }
  };

  if (isLoading) return <div className="space-y-4"><ChartSkeleton /><ChartSkeleton /></div>;
  if (!po) return <p>Purchase order not found</p>;

  const grandTotal = (po.items || []).reduce((sum: number, item: any) => sum + item.quantity_ordered * item.unit_price, 0);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/purchase-orders" className="text-zinc-400 hover:text-zinc-600"><ArrowLeft className="w-5 h-5" /></Link>
        <h1 className="text-2xl font-bold text-zinc-900">Purchase Order #{String(po.po_id).padStart(3, '0')}</h1>
        <StatusBadge status={po.status} />
      </div>

      {/* Details Card */}
      <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div><p className="text-xs text-zinc-500 uppercase font-semibold">Supplier</p><p className="font-medium">{po.supplier_name}</p></div>
          <div><p className="text-xs text-zinc-500 uppercase font-semibold">Created By</p><p className="font-medium">{po.employee_name || '—'}</p></div>
          <div><p className="text-xs text-zinc-500 uppercase font-semibold">Order Date</p><p className="font-medium">{formatDate(po.order_date)}</p></div>
          <div><p className="text-xs text-zinc-500 uppercase font-semibold">Expected Date</p><p className="font-medium">{formatDate(po.expected_date)}</p></div>
        </div>
        {po.supplier_phone && <div className="mt-4 text-sm text-zinc-500">Contact: {po.contact_person} · {po.supplier_phone} · {po.supplier_email}</div>}
      </div>

      {/* Line Items */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b"><h3 className="font-semibold">Line Items</h3></div>
        <table className="w-full text-left">
          <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase border-b">
            <tr><th className="px-6 py-3">Product</th><th className="px-6 py-3">Unit</th><th className="px-6 py-3">Qty</th><th className="px-6 py-3">Unit Price</th><th className="px-6 py-3 text-right">Total</th></tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {(po.items || []).map((item: any) => (
              <tr key={item.item_id}>
                <td className="px-6 py-3 text-sm font-medium">{item.product_name}</td>
                <td className="px-6 py-3 text-sm text-zinc-500">{item.unit}</td>
                <td className="px-6 py-3 text-sm">{item.quantity_ordered}</td>
                <td className="px-6 py-3 text-sm font-mono">{formatCurrency(item.unit_price)}</td>
                <td className="px-6 py-3 text-sm font-mono text-right font-bold">{formatCurrency(item.quantity_ordered * item.unit_price)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-zinc-200">
            <tr><td colSpan={4} className="px-6 py-3 text-right font-bold">Grand Total</td><td className="px-6 py-3 text-right text-lg font-bold font-mono text-emerald-600">{formatCurrency(grandTotal)}</td></tr>
          </tfoot>
        </table>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {po.status === 'Pending' && <Button onClick={() => updateStatus('Approved')} className="bg-emerald-600 hover:bg-emerald-500"><Check className="w-4 h-4 mr-2" />Approve</Button>}
        {po.status === 'Approved' && <Button onClick={() => updateStatus('Received')} className="bg-blue-600 hover:bg-blue-500"><Truck className="w-4 h-4 mr-2" />Mark Received</Button>}
        {po.status !== 'Cancelled' && po.status !== 'Received' && <Button variant="outline" onClick={() => updateStatus('Cancelled')} className="text-rose-600 border-rose-200 hover:bg-rose-50"><X className="w-4 h-4 mr-2" />Cancel</Button>}
      </div>

      {/* Audit Trail */}
      {po.audit && po.audit.length > 0 && (
        <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
          <h3 className="font-semibold mb-4">Status History</h3>
          <div className="space-y-3">
            {po.audit.map((log: any) => (
              <div key={log.log_id} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div>
                  <p className="text-zinc-900 font-medium">{log.action} — {log.details}</p>
                  <p className="text-xs text-zinc-400">{formatDateTime(log.changed_on)} by {log.changed_by}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
