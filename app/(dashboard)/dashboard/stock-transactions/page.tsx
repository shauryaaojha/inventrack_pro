'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDate } from '@/lib/utils';
import { Search } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function StockTransactionsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [txnType, setTxnType] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['stock-transactions', page, search, warehouse, txnType],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (search) params.set('search', search);
      if (warehouse) params.set('warehouse', warehouse);
      if (txnType) params.set('type', txnType);
      return fetch(`/api/stock-transactions?${params}`).then(r => r.json());
    },
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => fetch('/api/warehouses').then(r => r.json()),
  });

  const transactions = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <PageHeader title="Stock Transactions" />

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
          <Input placeholder="Search product..." className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={warehouse} onChange={e => { setWarehouse(e.target.value); setPage(1); }}>
          <option value="">All Warehouses</option>
          {warehouses.map((w: any) => <option key={w.warehouse_id} value={w.warehouse_id}>{w.warehouse_name}</option>)}
        </select>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={txnType} onChange={e => { setTxnType(e.target.value); setPage(1); }}>
          <option value="">All Types</option>
          <option value="IN">IN</option><option value="OUT">OUT</option><option value="ADJUST">ADJUST</option><option value="RETURN">RETURN</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : transactions.length === 0 ? <EmptyState /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                  <tr>
                    <th className="px-6 py-3">ID</th><th className="px-6 py-3">Date</th><th className="px-6 py-3">Product</th>
                    <th className="px-6 py-3">Warehouse</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Qty</th>
                    <th className="px-6 py-3">Employee</th><th className="px-6 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {transactions.map((t: any) => (
                    <tr key={t.txn_id} className="hover:bg-zinc-50">
                      <td className="px-6 py-3 font-mono text-sm">{t.txn_id}</td>
                      <td className="px-6 py-3 text-xs text-zinc-500">{formatDate(t.txn_date)}</td>
                      <td className="px-6 py-3 text-sm font-medium text-zinc-900">{t.product_name}</td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{t.warehouse_name}</td>
                      <td className="px-6 py-3"><StatusBadge status={t.txn_type} /></td>
                      <td className="px-6 py-3 text-sm font-bold">{t.quantity}</td>
                      <td className="px-6 py-3 text-sm text-zinc-500">{t.employee_name || '—'}</td>
                      <td className="px-6 py-3 text-xs text-zinc-400 max-w-[200px] truncate">{t.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-zinc-100 flex items-center justify-between">
              <p className="text-sm text-zinc-500">Showing {(page - 1) * 20 + 1}-{Math.min(page * 20, total)} of {total} results</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
