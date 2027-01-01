'use client';
import ThemeToggle from '@/components/theme-toggle';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Video, LoaderCircle, ShieldCheck } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

export default function SignInPage() {
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const router = useRouter();
  async function googleSignIn() {
    setLoading(true); setError('');
    try {
      const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: '/dashboard' }, { timeout: 20000 });
      if (error) throw new Error(error.message || `Sign-in failed (${error.status}). Please try again.`);
    } catch (e) { setError(e.message || 'Unable to sign in. Please try again.'); setLoading(false); }
  }
  return <main className="grid min-h-screen lg:grid-cols-2">
    <aside aria-hidden="true" className="relative hidden flex-col justify-center gap-10 overflow-hidden bg-gradient-to-br from-violet-600 to-indigo-900 p-14 text-white lg:flex">
      <h2 className="max-w-md text-4xl font-semibold leading-tight">Your people are one link away.</h2>
      <div className="grid max-w-xl grid-cols-3 gap-4">
        {[ 'Nil', 'Jubu', 'Tutul', 'Maria', 'Araf', 'Ornob' ].map((name, i) => (
          <div key={name} className="float rounded-2xl bg-white/10 p-2" style={{ animationDelay: `${i * -1.5}s` }}>
            <div className="relative aspect-square overflow-hidden rounded-xl">
              <img src={`/tiles/${i + 1}.webp`} alt="" className="tile-breathe h-full w-full object-cover" style={{ animationDelay: `${i * -1.3}s` }} />
              <span className="tile-speaking absolute inset-0 rounded-xl ring-[3px] ring-inset ring-emerald-400" style={{ animationDelay: `${i * 2}s` }} />
            </div>
            <div className="mt-2 text-sm">{name}</div>
          </div>
        ))}
      </div>
    </aside>
    <div className="grid-glow relative grid place-items-center px-5 py-12"><div className="absolute right-5 top-5"><ThemeToggle/></div><section className="glass relative w-full max-w-md rounded-3xl p-8 shadow-2xl shadow-black/10 rise sm:p-10"><Link href="/" className="mx-auto flex w-fit items-center gap-2 text-xl font-bold"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500 text-white"><Video size={20}/></span>connectly<span className="text-violet-300">.</span></Link><h1 className="mt-9 text-center text-2xl font-semibold">Welcome back</h1><p className="mt-2 text-center text-sm text-slate-400">Sign in to create and join your meetings.</p><button onClick={googleSignIn} disabled={loading} className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3.5 font-semibold text-slate-900 transition hover:bg-slate-200 disabled:opacity-60">{loading?<LoaderCircle className="animate-spin" size={19}/>:<svg width="19" height="19" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.66 5.94c4.47-4.13 7.11-10.2 7.11-17.59Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.66-5.94c-2.13 1.43-4.86 2.28-8.24 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z"/></svg>}Continue with Google</button>{error&&<p className="mt-4 text-sm text-rose-300">{error}</p>}<div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500"><ShieldCheck size={14}/> Secure sign-in powered by Better Auth</div><p className="mt-8 text-center text-xs text-slate-500">By continuing, you agree to use Connectly responsibly.</p><Link href="/" className="mt-6 block text-center text-sm text-violet-300 hover:text-violet-200">Back to home</Link></section></div></main>;
}