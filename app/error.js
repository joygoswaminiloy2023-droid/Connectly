'use client';

export default function ErrorPage({ error }) {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm opacity-70">We couldn’t load this page. Please try again.</p>
        {error?.digest && <p className="mt-1 text-xs opacity-50">Code: {error.digest}</p>}
        <button type="button" onClick={() => location.reload()} className="mt-5 rounded-xl bg-violet-500 px-5 py-2.5 font-semibold text-white">Try again</button>
      </div>
    </main>
  );
}