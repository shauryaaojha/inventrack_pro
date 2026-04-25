'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import {
  LayoutDashboard, Package, Tags, Warehouse, Users, BarChart3,
  ShoppingCart, RefreshCw, Truck, History, FileText, Settings,
  LogOut, ChevronRight, Menu, X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { divider: true, title: 'INVENTORY' },
  { label: 'Products', href: '/dashboard/products', icon: Package },
  { label: 'Categories', href: '/dashboard/categories', icon: Tags },
  { label: 'Stock Levels', href: '/dashboard/stock', icon: BarChart3 },
  { label: 'Transactions', href: '/dashboard/stock-transactions', icon: History },
  { divider: true, title: 'PROCUREMENT' },
  { label: 'Purchase Orders', href: '/dashboard/purchase-orders', icon: ShoppingCart },
  { label: 'Reorder Rules', href: '/dashboard/reorder-rules', icon: RefreshCw },
  { label: 'Suppliers', href: '/dashboard/suppliers', icon: Truck },
  { divider: true, title: 'ORGANIZATION' },
  { label: 'Warehouses', href: '/dashboard/warehouses', icon: Warehouse },
  { label: 'Employees', href: '/dashboard/employees', icon: Users },
  { divider: true, title: 'REPORTS' },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Audit Log', href: '/dashboard/audit-log', icon: FileText },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="px-6 mb-6">
        <h1 className="text-lg font-bold text-white uppercase tracking-wider">InvenTrack Pro</h1>
        <p className="text-zinc-500 text-xs mt-1">Inventory Admin</p>
      </div>

      <nav className="flex-1 flex flex-col overflow-y-auto">
        <div className="space-y-0.5">
          {navItems.map((item, i) => {
            if ('divider' in item && item.divider) {
              return (
                <div key={i} className="pt-4 pb-2 px-4">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                    {item.title}
                  </span>
                </div>
              );
            }

            const Icon = (item as any).icon;
            const isActive = pathname === (item as any).href ||
              (pathname?.startsWith((item as any).href + '/') && (item as any).href !== '/dashboard');

            return (
              <Link
                key={(item as any).href}
                href={(item as any).href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center py-2.5 px-4 text-sm transition-all duration-200 border-l-4',
                  isActive
                    ? 'text-white border-emerald-500 bg-zinc-800/50 font-semibold'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100 hover:bg-zinc-800/30'
                )}
              >
                <Icon className={cn('w-5 h-5 mr-3', isActive ? 'text-emerald-500' : '')} />
                {(item as any).label}
              </Link>
            );
          })}
        </div>

        <div className="mt-4 px-4">
          <Link
            href="/dashboard/settings"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center py-2.5 px-4 text-sm transition-all duration-200 border-l-4 rounded-sm',
              pathname === '/dashboard/settings'
                ? 'text-white border-emerald-500 bg-zinc-800/50 font-semibold'
                : 'text-zinc-400 border-transparent hover:text-zinc-100 hover:bg-zinc-800/30'
            )}
          >
            <Settings className="w-5 h-5 mr-3" />
            Settings
          </Link>
        </div>

        <div className="mt-auto border-t border-zinc-800 pt-4 pb-4">
          <div className="flex items-center px-5 py-2">
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-bold mr-3">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-white font-medium text-sm truncate">{session?.user?.name || 'User'}</p>
              <p className="text-zinc-500 text-xs truncate">{(session?.user as any)?.role || 'Staff'}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="text-zinc-500 hover:text-rose-400 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 bg-zinc-900 text-white p-2 rounded-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'w-[240px] h-screen fixed left-0 top-0 bg-zinc-900 border-r border-zinc-800 flex flex-col py-4 z-40 transition-transform duration-300',
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      )}>
        {sidebarContent}
      </aside>
    </>
  );
}
