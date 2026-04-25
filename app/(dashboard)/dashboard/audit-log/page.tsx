'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDateTime } from '@/lib/utils';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [tableName, setTableName] = useState('');
  const [action, setAction] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['audit-log', page, tableName, action],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (tableName) params.set('table', tableName);
      if (action) params.set('action', action);
      return fetch(`/api/audit-log?${params}`).then(r => r.json());
    },
  });

  const logs = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  const actionBadge = (a: string) => {
    const colors: Record<string, string> = {
      INSERT: 'bg-emerald-50 text-emerald-700',
      UPDATE: 'bg-blue-50 text-blue-700',
      DELETE: 'bg-rose-50 text-rose-700',
      STATUS_CHANGE: 'bg-amber-50 text-amber-700',
      AUTO_REORDER_TRIGGERED: 'bg-violet-50 text-violet-700',
    };
    return <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${colors[a] || 'bg-zinc-100 text-zinc-700'}`}>{a}</span>;
  };

  return (
    <div>
      <PageHeader title="Audit Log" description="Complete activity history" />

      <div className="flex flex-wrap gap-3 mb-6">
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={tableName} onChange={e => { setTableName(e.target.value); setPage(1); }}>
          <option value="">All Tables</option>
          {['product', 'supplier', 'purchase_order', 'stock_transaction', 'category', 'warehouse', 'employee'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select className="border border-zinc-200 rounded-lg px-3 py-2 text-sm" value={action} onChange={e => { setAction(e.target.value); setPage(1); }}>
          <option value="">All Actions</option>
          {['INSERT', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'AUTO_REORDER_TRIGGERED'].map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {isLoading ? <div className="p-6"><TableSkeleton /></div> : logs.length === 0 ? <EmptyState message="No audit logs" /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b">
                  <tr>
                    <th className="px-6 py-3">ID</th><th className="px-6 py-3">Timestamp</th><th className="px-6 py-3">Table</th>
                    <th className="px-6 py-3">Action</th><th className="px-6 py-3">Record ID</th><th className="px-6 py-3">Changed By</th>
                    <th className="px-6 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {logs.map((log: any) => (
                    <tr key={log.log_id} className="hover:bg-zinc-50">
                      <td className="px-6 py-3 font-mono text-xs text-zinc-400">{log.log_id}</td>
                      <td className="px-6 py-3 text-xs text-zinc-500 whitespace-nowrap">{formatDateTime(log.changed_on)}</td>
                      <td className="px-6 py-3"><span className="bg-zinc-100 text-zinc-700 text-[10px] font-bold px-2 py-0.5 rounded">{log.table_name}</span></td>
                      <td className="px-6 py-3">{actionBadge(log.action)}</td>
                      <td className="px-6 py-3 font-mono text-sm">{log.record_id}</td>
                      <td className="px-6 py-3 text-sm text-zinc-600">{log.changed_by}</td>
                      <td className="px-6 py-3 text-xs text-zinc-500 max-w-[250px] truncate">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-zinc-100 flex items-center justify-between">
              <p className="text-sm text-zinc-500">Page {page} of {totalPages} ({total} total)</p>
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
