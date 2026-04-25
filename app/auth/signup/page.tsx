'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Package, Mail, Lock, User } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, RegisterFormData } from '@/lib/validations/other.schema';

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'staff' },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Registration failed');
      }

      toast.success('Account created! Please sign in.');
      router.push('/auth/signin');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
      <main className="w-full max-w-[480px] bg-white border border-zinc-200 shadow-sm rounded-xl overflow-hidden">
        <div className="p-10 flex flex-col items-center">
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
              <Package className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-emerald-700 tracking-wider uppercase">InvenTrack Pro</h1>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-zinc-900 mb-2">Create account</h2>
            <p className="text-zinc-500">Join InvenTrack Pro today</p>
          </div>

          <form className="w-full space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
                <input {...register('name')} className="block w-full pl-10 pr-3 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none" placeholder="John Doe" />
              </div>
              {errors.name && <p className="text-xs text-rose-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
                <input {...register('email')} type="email" className="block w-full pl-10 pr-3 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none" placeholder="email@example.com" />
              </div>
              {errors.email && <p className="text-xs text-rose-500">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
                <input {...register('password')} type="password" className="block w-full pl-10 pr-3 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none" placeholder="••••••••" />
              </div>
              {errors.password && <p className="text-xs text-rose-500">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
                <input {...register('confirmPassword')} type="password" className="block w-full pl-10 pr-3 py-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none" placeholder="••••••••" />
              </div>
              {errors.confirmPassword && <p className="text-xs text-rose-500">{errors.confirmPassword.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Role</label>
              <select {...register('role')} className="block w-full py-3 px-3 border border-zinc-300 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none">
                <option value="staff">Staff</option>
                <option value="manager">Manager</option>
              </select>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full py-3.5 bg-emerald-500 text-white font-semibold rounded-lg shadow-sm hover:bg-emerald-600 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            <div className="text-center">
              <p className="text-zinc-500">
                Already have an account?{' '}
                <Link className="text-emerald-600 font-bold hover:underline" href="/auth/signin">Sign in</Link>
              </p>
            </div>
          </form>
        </div>
      </main>

      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[30%] h-[30%] bg-emerald-500/10 rounded-full blur-[100px]" />
      </div>
    </div>
  );
}
