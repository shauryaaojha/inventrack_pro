'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Package, DollarSign, Truck, AlertTriangle } from 'lucide-react';
import StatusBadge from '@/components/common/StatusBadge';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '@/components/common/LoadingSkeleton';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { toast } from 'sonner';

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => fetch('/api/dashboard/stats').then(r => r.json()),
    refetchInterval: 5000, // Poll every 5 seconds
    staleTime: 0,
  });

  const { data: charts, isLoading: chartsLoading, dataUpdatedAt } = useQuery({
    queryKey: ['dashboard-charts'],
    queryFn: () => fetch('/api/dashboard/charts').then(r => r.json()),
    refetchInterval: 5000, // Poll every 5 seconds
    staleTime: 0,
  });

  const handleReorder = async (productId: number) => {
    try {
      const res = await fetch('/api/reorder/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId }),
      });
      const data = await res.json();
      if (data.created) {
        toast.success(`Reorder PO #${data.po_id} created successfully!`);
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-charts'] });
      } else {
        toast.info(data.reason || 'No reorder needed');
      }
    } catch {
      toast.error('Failed to trigger reorder');
    }
  };

  const kpiCards = [
    { label: 'Total Products', value: stats?.totalProducts || 0, icon: Package, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Stock Value', value: formatCurrency(stats?.totalStockValue || 0), icon: DollarSign, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Active Orders', value: stats?.activeOrders || 0, icon: Truck, color: 'bg-blue-50 text-blue-600' },
    { label: 'Low Stock Alerts', value: stats?.lowStockAlerts || 0, icon: AlertTriangle, color: 'bg-rose-50 text-rose-600', valueColor: 'text-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-zinc-900">Dashboard Overview</h2>
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Live Updates: Last updated at {new Date(dataUpdatedAt).toLocaleTimeString()}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          kpiCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center">
                <div className={`w-12 h-12 rounded-lg ${card.color} flex items-center justify-center mr-4`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">{card.label}</p>
                  <h3 className={`text-2xl font-bold ${card.valueColor || 'text-zinc-900'}`}>{card.value}</h3>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {chartsLoading ? (
          <>
            <div className="lg:col-span-2"><ChartSkeleton /></div>
            <ChartSkeleton />
          </>
        ) : (
          <>
            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold text-zinc-900 mb-6">Stock Value by Category</h4>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts?.categoryStock || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis dataKey="category_name" tick={{ fontSize: 12 }} stroke="#a1a1aa" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#a1a1aa" />
                  <Tooltip formatter={(v: any) => formatCurrency(v || 0)} />
                  <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold text-zinc-900 mb-2">Stock Transactions</h4>
              <p className="text-zinc-500 text-sm mb-6">Last 30 days</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={charts?.transactions || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Purchase Orders */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
            <h4 className="text-lg font-semibold text-zinc-900">Recent Purchase Orders</h4>
            <a href="/dashboard/purchase-orders" className="text-emerald-600 text-sm font-semibold hover:underline">View All</a>
          </div>
          <div className="overflow-x-auto">
            {chartsLoading ? <div className="p-4"><TableSkeleton rows={5} cols={5} /></div> : (
              <table className="w-full text-left">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-100">
                  <tr>
                    <th className="px-6 py-3">PO Number</th>
                    <th className="px-6 py-3">Supplier</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {(charts?.recentPOs || []).map((po: any) => (
                    <tr key={po.po_id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-6 py-3 font-mono text-sm text-zinc-900">PO-{String(po.po_id).padStart(5, '0')}</td>
                      <td className="px-6 py-3 text-zinc-600 text-sm">{po.supplier_name}</td>
                      <td className="px-6 py-3 text-zinc-500 text-xs">{formatDate(po.order_date)}</td>
                      <td className="px-6 py-3"><StatusBadge status={po.status} /></td>
                      <td className="px-6 py-3 text-right font-mono text-sm text-zinc-900">{formatCurrency(po.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Low Stock Products */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
            <h4 className="text-lg font-semibold text-zinc-900">Low Stock Products</h4>
            <span className="px-2.5 py-0.5 bg-rose-100 text-rose-700 text-xs font-bold rounded-full">Action Required</span>
          </div>
          <div className="overflow-x-auto">
            {chartsLoading ? <div className="p-4"><TableSkeleton rows={4} cols={4} /></div> : (
              <table className="w-full text-left">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-100">
                  <tr>
                    <th className="px-6 py-3">Product Name</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Current Stock</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {(charts?.lowStock || []).map((item: any) => (
                    <tr key={`${item.product_id}-${item.warehouse_name}`} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-6 py-3">
                        <span className="text-zinc-900 font-medium text-sm">{item.product_name}</span>
                      </td>
                      <td className="px-6 py-3 text-zinc-500 text-xs">{item.category_name}</td>
                      <td className="px-6 py-3">
                        <span className="text-rose-600 font-bold mr-2">{item.quantity_available}</span>
                        <span className="text-zinc-400 text-xs">/ {item.threshold_qty} (Min)</span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => handleReorder(item.product_id)}
                          className="bg-zinc-900 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg hover:bg-emerald-600 transition-colors uppercase"
                        >
                          Reorder
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
