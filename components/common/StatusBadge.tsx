import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusColors: Record<string, string> = {
  'Active': 'bg-emerald-50 text-emerald-700',
  'Received': 'bg-emerald-50 text-emerald-700',
  'YES': 'bg-emerald-50 text-emerald-700',
  'IN': 'bg-emerald-50 text-emerald-700',
  'OK': 'bg-emerald-50 text-emerald-700',
  'Pending': 'bg-amber-50 text-amber-700',
  'ADJUST': 'bg-amber-50 text-amber-700',
  'Low Stock': 'bg-amber-50 text-amber-700',
  'Approved': 'bg-blue-50 text-blue-700',
  'RETURN': 'bg-blue-50 text-blue-700',
  'Cancelled': 'bg-rose-50 text-rose-700',
  'Discontinued': 'bg-rose-50 text-rose-700',
  'Inactive': 'bg-rose-50 text-rose-700',
  'NO': 'bg-rose-50 text-rose-700',
  'OUT': 'bg-rose-50 text-rose-700',
  'Critical': 'bg-rose-50 text-rose-700',
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors = statusColors[status] || 'bg-zinc-100 text-zinc-700';

  return (
    <span className={cn(
      'px-2 py-0.5 text-[10px] font-bold uppercase rounded tracking-wide',
      colors,
      className
    )}>
      {status}
    </span>
  );
}
