import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-50 flex">
      <Sidebar />
      <main className="flex-1 md:ml-[240px] flex flex-col min-h-screen">
        <Header />
        <div className="p-6 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
