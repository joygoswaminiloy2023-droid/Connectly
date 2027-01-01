'use client';
import { useEffect, useState } from 'react';

const benefits = [
  'See all your meetings in a monthly calendar',
  'Get reminders before a meeting and when it starts',
  'Hear an alarm, then join or snooze 5 minutes in one click',
  'Add your own personal reminders',
  'Schedule a new meeting from the calendar',
];

export default function InstallButtons({ className = '' }) {
  const [prompt, setPrompt] = useState(null);
  const [help, setHelp] = useState('');

  useEffect(() => {
    const save = e => { e.preventDefault(); setPrompt(e); };
    window.addEventListener('beforeinstallprompt', save);
    return () => window.removeEventListener('beforeinstallprompt', save);
  }, []);

  async function shortcut() {
    if (!prompt) return setHelp('pc');
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }

  const button = 'rounded-xl border border-violet-400/40 px-4 py-2.5 text-sm font-semibold hover:bg-violet-500/10';
  return (
    <div className={className}>
      <div className="flex flex-wrap justify-center gap-3">
        <a href="/connectly-calendar.zip" download onClick={() => setHelp('ext')} className={button}>Download extension</a>
        <button type="button" onClick={shortcut} className={button}>Add PC shortcut</button>
      </div>
      <details className="mx-auto mt-3 max-w-sm text-sm">
        <summary className="cursor-pointer text-center">Why add Connectly Calendar?</summary>
        <ul className="mt-2 list-disc pl-5 text-left opacity-80">{benefits.map(b => <li key={b}>{b}</li>)}</ul>
      </details>
      {help === 'ext' && <ol className="mx-auto mt-3 max-w-sm list-decimal pl-5 text-left text-sm opacity-80">
        <li>Right-click the downloaded file and choose “Extract All”.</li>
        <li>Open <code>chrome://extensions</code> and turn on Developer mode.</li>
        <li>Click “Load unpacked” and choose the extracted folder.</li>
      </ol>}
      {help === 'pc' && <p className="mx-auto mt-3 max-w-sm text-sm opacity-80">In Chrome or Edge, use the install icon in the address bar, or the menu → Cast, save and share → Install page as app. It may already be installed.</p>}
    </div>
  );
}