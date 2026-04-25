'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Package, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Invalid email or password');
      toast.error('Invalid email or password');
    } else {
      toast.success('Signed in successfully');
      router.push('/dashboard');
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
      <main className="w-full max-w-[480px] bg-white border border-zinc-200 shadow-sm rounded-xl overflow-hidden">
        <div className="p-10 flex flex-col items-center">
          {/* Brand */}
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
              <Package className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-emerald-700 tracking-wider uppercase">InvenTrack Pro</h1>
          </div>

          {/* Header */}
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-zinc-900 mb-2">Welcome back</h2>
            <p className="text-zinc-500">Sign in to your account</p>
          </div>

          {/* Form */}
          <form className="w-full space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider" htmlFor="email">Email address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  className="block w-full pl-10 pr-3 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-400"
                  id="email" type="email" placeholder="admin@inventory.com"
                  value={email} onChange={(e) => setEmail(e.target.value)} required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider" htmlFor="password">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  className="block w-full pl-10 pr-10 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-400"
                  id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={(e) => setPassword(e.target.value)} required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-zinc-300 text-emerald-500" checked={remember} onChange={() => setRemember(!remember)} />
                <span className="text-sm text-zinc-500">Remember me</span>
              </label>
              <a className="text-sm text-emerald-600 font-semibold hover:underline" href="#">Forgot password?</a>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 p-4 rounded-lg flex items-center gap-3">
                <span className="text-rose-600 text-sm">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-emerald-500 text-white font-semibold rounded-lg shadow-sm hover:bg-emerald-600 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-200" /></div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-4 text-zinc-500 tracking-widest font-medium">— or —</span>
              </div>
            </div>

            <div className="text-center">
              <p className="text-zinc-500">
                Don&apos;t have an account?{' '}
                <Link className="text-emerald-600 font-bold hover:underline ml-1" href="/auth/signup">Sign up</Link>
              </p>
            </div>
          </form>
        </div>

        <div className="bg-zinc-50 py-3 px-6 border-t border-zinc-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-semibold text-zinc-500 uppercase">System Status: Optimal</span>
          </div>
        </div>
      </main>

      {/* Background decorations */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[30%] h-[30%] bg-emerald-500/10 rounded-full blur-[100px]" />
      </div>
    </div>
  );
}
