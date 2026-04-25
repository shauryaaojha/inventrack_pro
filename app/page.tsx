import Link from 'next/link';
import { Package, RefreshCw, Truck, ShoppingCart, BarChart3, Shield, Bell } from 'lucide-react';

const features = [
  { icon: Package, title: 'Inventory Management', desc: 'Track stock across multiple warehouses in real time with precision and ease.' },
  { icon: RefreshCw, title: 'Auto-Reorder', desc: 'Set threshold rules and let the system place orders automatically when stock is low.' },
  { icon: Truck, title: 'Supplier Management', desc: 'Manage multiple suppliers per product with detailed pricing and lead times tracking.' },
  { icon: ShoppingCart, title: 'Purchase Orders', desc: 'Create, approve, and receive orders with a full audit trail and digital signatures.' },
  { icon: BarChart3, title: 'Analytics', desc: 'Advanced charts, predictive reports, and CSV exports for full operation visibility.' },
  { icon: Shield, title: 'Audit Trail', desc: 'Every action is logged with an immutable timestamp and user ID for total accountability.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-zinc-950 text-white min-h-screen flex flex-col">
        <nav className="flex items-center justify-between px-6 lg:px-12 py-6">
          <div className="flex items-center gap-2">
            <Package className="w-8 h-8 text-emerald-500" />
            <span className="text-xl font-extrabold tracking-wider uppercase">InvenTrack Pro</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/auth/signin" className="px-5 py-2 rounded-lg border-2 border-emerald-500 text-emerald-500 font-bold hover:bg-emerald-500/10 transition-all">
              Sign In
            </Link>
          </div>
        </nav>

        <div className="flex-grow flex items-center px-6 lg:px-12 py-16">
          <div className="grid lg:grid-cols-2 gap-16 items-center max-w-7xl mx-auto w-full">
            <div className="space-y-8">
              <h1 className="text-5xl lg:text-7xl font-extrabold leading-tight tracking-tight">
                Smart Inventory.<br />
                <span className="text-emerald-500">Zero Stockouts.</span>
              </h1>
              <p className="text-zinc-400 text-xl max-w-lg leading-relaxed">
                Automated reorder rules, real-time stock tracking, and supplier management — all in one dashboard.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/auth/signup" className="px-8 py-4 bg-emerald-500 text-zinc-950 font-bold rounded-lg shadow-lg shadow-emerald-500/20 hover:scale-105 transition-transform active:scale-95">
                  Get Started
                </Link>
                <Link href="/auth/signin" className="px-8 py-4 border-2 border-white/20 text-white font-bold rounded-lg hover:bg-white/10 transition-all active:scale-95">
                  View Demo
                </Link>
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="absolute -inset-4 bg-emerald-500/20 blur-3xl rounded-full" />
              <div className="relative bg-zinc-900 rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden aspect-video p-6">
                <div className="grid grid-cols-4 gap-3 mb-4">
                  {['Total Products', 'Stock Value', 'Active Orders', 'Alerts'].map((label, i) => (
                    <div key={i} className="bg-zinc-800 rounded-lg p-3">
                      <div className="text-[10px] text-zinc-500 mb-1">{label}</div>
                      <div className="text-lg font-bold text-white">{['14', '₹8.4L', '3', '4'][i]}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <div className="flex-[2] bg-zinc-800 rounded-lg p-4 h-28">
                    <div className="text-xs text-zinc-500 mb-2">Stock by Category</div>
                    <div className="flex items-end gap-2 h-16">
                      {[80, 60, 95, 45, 70].map((h, i) => (
                        <div key={i} className="flex-1 bg-emerald-500/80 rounded-t" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 bg-zinc-800 rounded-lg p-4 h-28">
                    <div className="text-xs text-zinc-500 mb-2">Transactions</div>
                    <svg className="w-full h-14" viewBox="0 0 100 40" preserveAspectRatio="none">
                      <path d="M0,35 C10,32 20,15 30,20 C40,25 50,5 60,10 C70,15 80,38 90,30 L100,32" fill="none" stroke="#10b981" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="bg-zinc-900 border-y border-zinc-800 py-10">
          <div className="max-w-7xl mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {[
                { value: '14 Products', sub: 'Tracked Monthly' },
                { value: '5 Warehouses', sub: 'Multi-site Sync' },
                { value: '7 Suppliers', sub: 'Vendor Network' },
                { value: 'Real-time', sub: 'Instant Alerts', icon: true },
              ].map((stat, i) => (
                <div key={i} className="text-center md:text-left">
                  <div className={`text-3xl font-bold mb-1 flex items-center justify-center md:justify-start gap-2 ${stat.icon ? 'text-emerald-500' : 'text-white'}`}>
                    {stat.icon && <Bell className="w-6 h-6" />}
                    {stat.value}
                  </div>
                  <div className="text-sm text-zinc-500 uppercase tracking-widest font-semibold">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="text-center mb-20">
            <h2 className="text-4xl font-bold text-zinc-900 tracking-tight">Everything you need to manage inventory</h2>
            <div className="mt-4 w-24 h-1.5 bg-emerald-500 mx-auto rounded-full" />
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div key={i} className="p-8 rounded-xl border border-zinc-100 bg-zinc-50 hover:shadow-xl hover:shadow-zinc-200/50 transition-all group">
                  <div className="w-12 h-12 rounded-lg bg-white shadow-sm flex items-center justify-center mb-6 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <Icon className="w-6 h-6 text-emerald-600 group-hover:text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">{feature.title}</h3>
                  <p className="text-zinc-600 leading-relaxed">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-zinc-950 text-zinc-500 py-16 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-500" />
            <span className="text-white font-bold tracking-wider">InvenTrack Pro</span>
          </div>
          <div className="flex gap-8 text-sm font-medium">
            <a className="hover:text-white transition-colors" href="#">Privacy Policy</a>
            <a className="hover:text-white transition-colors" href="#">Terms of Service</a>
            <a className="hover:text-white transition-colors" href="#">Contact Support</a>
          </div>
          <div className="text-sm">© 2024 InvenTrack Pro. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
