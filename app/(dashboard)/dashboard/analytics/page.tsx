'use client';

import { useQuery } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils';
import { Download, TrendingUp, Clock, AlertTriangle, Package } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { CardSkeleton, ChartSkeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts';

const COLORS = ['#10b981', '#06b6d4', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => fetch('/api/analytics/charts').then(r => r.json()),
  });

  const handleExport = async (type: 'lowstock' | 'pos') => {
    const res = await fetch(`/api/analytics/export/${type}`);
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader title="Analytics & Reporting" description="Business intelligence dashboard">
        <Button variant="outline" onClick={() => handleExport('lowstock')}>
          <Download className="w-4 h-4 mr-2" /> Low Stock Report
        </Button>
        <Button variant="outline" onClick={() => handleExport('pos')}>
          <Download className="w-4 h-4 mr-2" /> PO Report
        </Button>
      </PageHeader>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {isLoading ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />) : (
          <>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center">
              <div className="w-12 h-12 rounded-lg bg-emerald-50 flex items-center justify-center mr-4"><TrendingUp className="w-6 h-6 text-emerald-600" /></div>
              <div><p className="text-xs font-semibold text-zinc-500 uppercase">Total Stock Value</p><h3 className="text-xl font-bold">{formatCurrency(data?.aggregates?.totalStockValue || 0)}</h3></div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center">
              <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center mr-4"><Clock className="w-6 h-6 text-blue-600" /></div>
              <div><p className="text-xs font-semibold text-zinc-500 uppercase">Avg Lead Time</p><h3 className="text-xl font-bold">{data?.aggregates?.avgSupplierLeadTime || 0} days</h3></div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center">
              <div className="w-12 h-12 rounded-lg bg-amber-50 flex items-center justify-center mr-4"><AlertTriangle className="w-6 h-6 text-amber-600" /></div>
              <div><p className="text-xs font-semibold text-zinc-500 uppercase">Price Variance</p><h3 className="text-xl font-bold">₹{data?.aggregates?.priceVariance || 0}</h3></div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center">
              <div className="w-12 h-12 rounded-lg bg-violet-50 flex items-center justify-center mr-4"><Package className="w-6 h-6 text-violet-600" /></div>
              <div><p className="text-xs font-semibold text-zinc-500 uppercase">Most Stocked</p><h3 className="text-lg font-bold truncate">{data?.aggregates?.mostStockedProduct || '—'}</h3></div>
            </div>
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {isLoading ? <><ChartSkeleton /><ChartSkeleton /></> : (
          <>
            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold mb-4">PO Totals by Supplier</h4>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data?.poBySupplier || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="supplier_name" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => formatCurrency(v || 0)} />
                  <Bar dataKey="total" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold mb-4">Stock Distribution by Category</h4>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={data?.stockByCategory || []} dataKey="value" nameKey="category_name" cx="50%" cy="50%" outerRadius={90} label>
                    {(data?.stockByCategory || []).map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => formatCurrency(v || 0)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {isLoading ? <><ChartSkeleton /><ChartSkeleton /></> : (
          <>
            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold mb-4">Transaction Volume (IN vs OUT)</h4>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={data?.txnVolume || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="in_qty" name="Stock In" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="out_qty" name="Stock Out" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <h4 className="text-lg font-semibold mb-4">Top 5 Products by Value</h4>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data?.topProducts || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis dataKey="product_name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: any) => formatCurrency(v || 0)} />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Set Operations */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
            <h4 className="text-lg font-semibold mb-4">Products Never Ordered</h4>
            {(data?.setOperations?.neverOrdered || []).length === 0 ? <p className="text-sm text-zinc-500">All products have been ordered at least once.</p> : (
              <ul className="space-y-2">
                {(data?.setOperations?.neverOrdered || []).map((p: any, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    {p.product_name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
            <h4 className="text-lg font-semibold mb-4">Products Without Auto-Reorder</h4>
            {(data?.setOperations?.noAutoReorder || []).length === 0 ? <p className="text-sm text-zinc-500">All products have auto-reorder enabled.</p> : (
              <ul className="space-y-2">
                {(data?.setOperations?.noAutoReorder || []).map((p: any, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    {p.product_name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
