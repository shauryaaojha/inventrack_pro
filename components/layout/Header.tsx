'use client';

import { usePathname } from 'next/navigation';
import { Bell, Grid3X3 } from 'lucide-react';
import { useSession } from 'next-auth/react';

export default function Header() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const getPageTitle = () => {
    const segments = pathname?.split('/').filter(Boolean) || [];
    if (segments.length <= 1) return 'Dashboard';
    const last = segments[segments.length - 1];
    return last.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  const getBreadcrumbs = () => {
    const segments = pathname?.split('/').filter(Boolean) || [];
    return segments.map((seg, i) => ({
      label: seg.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      isLast: i === segments.length - 1,
    }));
  };

  return (
    <header className="h-16 w-full sticky top-0 z-30 bg-white border-b border-zinc-200 flex items-center justify-between px-6 shadow-sm">
      <div className="flex items-center gap-2">
        <nav className="flex items-center space-x-1 text-sm text-zinc-500">
          <span className="hover:text-zinc-900 cursor-pointer">InvenTrack</span>
          {getBreadcrumbs().map((crumb, i) => (
            <span key={i} className="flex items-center">
              <span className="mx-1 text-zinc-300">/</span>
              <span className={crumb.isLast ? 'text-emerald-600 font-semibold' : 'hover:text-zinc-900 cursor-pointer'}>
                {crumb.label}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <button className="text-zinc-400 hover:text-emerald-500 transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
        </button>
        <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-bold">
          {session?.user?.name?.[0]?.toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  );
}
