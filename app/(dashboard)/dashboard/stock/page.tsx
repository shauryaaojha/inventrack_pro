'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import { TableSkeleton, CardSkeleton } from '@/components/common/LoadingSkeleton';
import EmptyState from '@/components/common/EmptyState';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Suspense } from 'react';

function StockContent() {
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const [warehouseFilter, setWarehouseFilter] = useState(searchParams.get('warehouse') || '');
  const [adjustModal, setAdjustModal] = useState(false);
  const [selectedStock, setSelectedStock] = useState<any>(null);
  const [txnType, setTxnType] = useState<string>('IN');
  const [quantity, setQuantity] = useState('');
  const [remarks, setRemarks] = useState('');

  const { data: stock = [], isLoading } = useQuery({
    queryKey: ['stock', warehouseFilter],
    queryFn: () => {
      const params = warehouseFilter ? `?warehouse=${warehouseFilter}` : '';
      return fetch(`/api/stock${params}`).then(r => r.json());
    },
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => fetch('/api/warehouses').then(r => r.json()),
  });

  const totalProducts = stock.length;
  const belowThreshold = stock.filter((s: any) => s.threshold_qty && s.quantity_available < s.threshold_qty).length;
  const totalValue = stock.reduce((sum: number, s: any) => sum + s.quantity_available * s.unit_price, 0);

  const getStockStatus = (item: any) => {
    if (!item.threshold_qty) return { status: 'OK', color: 'text-emerald-600' };
    if (item.quantity_available < item.threshold_qty * 0.5) return { status: 'Critical', color: 'text-rose-600' };
    if (item.quantity_available < item.threshold_qty) return { status: 'Low Stock', color: 'text-amber-600' };
    return { status: 'OK', color: 'text-emerald-600' };
  };

  const handleAdjust = async () => {
    if (!selectedStock || !quantity) return;
    try {
      const res = await fetch('/api/stock-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedStock.product_id,
          warehouse_id: selectedStock.warehouse_id,
          txn_type: txnType,
          quantity: parseInt(quantity),
          remarks,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success('Stock adjusted successfully');
      setAdjustModal(false); setQuantity(''); setRemarks('');
      qc.invalidateQueries({ queryKey: ['stock'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['dashboard-charts'] });
    } catch { toast.error('Failed to adjust stock'); }
  };

  return (
    <div>
      <PageHeader title="Stock Levels">
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={warehouseFilter} onChange={e => setWarehouseFilter(e.target.value)}>
          <option value="">All Warehouses</option>
          {warehouses.map((w: any) => <option key={w.warehouse_id} value={w.warehouse_id}>{w.warehouse_name}</option>)}
        </select>
      </PageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {isLoading ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />) : (
          <>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
              <p className="text-xs font-semibold text-zinc-500 uppercase">Total Products</p>
              <h3 className="text-2xl font-bold text-zinc-900">{totalProducts}</h3>
            </div>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
              <p className="text-xs font-semibold text-zinc-500 uppercase">Below Threshold</p>
              <h3 className="text-2xl font-bold text-rose-600">{belowThreshold}</h3>
            </div>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
              <p className="text-xs font-semibold text-zinc-500 uppercase">Total Stock Value</p>
              <h3 className="text-2xl font-bold text-zinc-900">{formatCurrency(totalValue)}</h3>
            </div>
          </>
        )}
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : stock.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="px-6 py-3">Product</th><th className="px-6 py-3">Category</th><th className="px-6 py-3">Warehouse</th>
                  <th className="px-6 py-3">Available</th><th className="px-6 py-3">Reserved</th><th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {stock.map((s: any) => {
                  const { status, color } = getStockStatus(s);
                  return (
                    <tr key={s.stock_id} className="hover:bg-zinc-50">
                      <td className="px-6 py-3 font-medium text-zinc-900 text-sm">{s.product_name}</td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{s.category_name}</td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{s.warehouse_name}</td>
                      <td className={cn('px-6 py-3 text-sm font-bold', color)}>{s.quantity_available}</td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{s.quantity_reserved}</td>
                      <td className="px-6 py-3"><StatusBadge status={status} /></td>
                      <td className="px-6 py-3 text-right">
                        <button onClick={() => { setSelectedStock(s); setAdjustModal(true); }}
                          className="text-sm text-emerald-600 font-semibold hover:underline">Adjust</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adjust Stock Modal */}
      <Dialog open={adjustModal} onOpenChange={setAdjustModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Adjust Stock — {selectedStock?.product_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Transaction Type</Label>
              <select className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={txnType} onChange={e => setTxnType(e.target.value)}>
                <option value="IN">IN (Add Stock)</option><option value="OUT">OUT (Remove Stock)</option>
                <option value="ADJUST">ADJUST (Set Quantity)</option><option value="RETURN">RETURN (Add Back)</option>
              </select>
            </div>
            <div><Label>Quantity</Label><Input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} /></div>
            <div><Label>Remarks</Label><Input value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Optional notes..." /></div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setAdjustModal(false)}>Cancel</Button>
              <Button onClick={handleAdjust} className="bg-emerald-600 hover:bg-emerald-500">Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StockPage() {
  return (
    <Suspense fallback={<div>Loading stock data...</div>}>
      <StockContent />
    </Suspense>
  );
}
