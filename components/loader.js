import { Video } from 'lucide-react';

// CSS animation only. Uses the same tile photos as the home page.
const css = `
@keyframes cl-spin { to { transform: rotate(360deg); } }
@keyframes cl-ring { from { transform: scale(.35); opacity: .9; } to { transform: scale(1); opacity: 0; } }
@keyframes cl-beat { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12) rotate(-5deg); } }
@keyframes cl-bar { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
.cl-ring { animation: cl-ring 2.4s ease-out infinite; opacity: 0; }
.cl-orbit { animation: cl-spin 9s linear infinite; }
.cl-upright { animation: cl-spin 9s linear infinite reverse; }
.cl-beat { animation: cl-beat 1.6s ease-in-out infinite; }
.cl-bar { animation: cl-bar .9s ease-in-out infinite; }
`;

const people = ['Nil', 'Jubu', 'Tutul', 'Maria', 'Araf', 'Ornob'];

export default function Loader({ label = 'Connecting your people…' }) {
  return (
    <div role="status" aria-label={label} className="grid min-h-screen place-items-center bg-base px-5">
      <style>{css}</style>
      <div className="flex flex-col items-center gap-8">
        <div aria-hidden="true" className="relative h-72 w-72">
          {[0, 1, 2].map(i => <span key={i} className="cl-ring absolute inset-0 rounded-full border-2 border-violet-400" style={{ animationDelay: `${i * 0.8}s` }} />)}
          <span className="absolute inset-3 rounded-full border border-dashed border-violet-400/30" />
          <div className="cl-orbit absolute inset-3">
            {people.map((name, i) => (
              <div key={name} className="absolute inset-0" style={{ transform: `rotate(${i * 60}deg)` }}>
                <div className="absolute -top-7 left-1/2 -ml-7 h-14 w-14" style={{ transform: `rotate(${i * -60}deg)` }}>
                  <img src={`/tiles/${i + 1}.webp`} alt="" width={56} height={56} className="cl-upright h-14 w-14 rounded-full border-2 border-violet-400 object-cover shadow-lg" />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-0 grid place-items-center">
            <span className="cl-beat grid h-16 w-16 place-items-center rounded-2xl bg-violet-500 text-white shadow-2xl shadow-violet-500/50"><Video size={30} /></span>
          </div>
        </div>
        <div aria-hidden="true" className="flex h-7 items-center gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6].map(i => <span key={i} className="cl-bar h-full w-1.5 rounded-full bg-gradient-to-t from-violet-500 to-cyan-300" style={{ animationDelay: `${i * -0.13}s` }} />)}
        </div>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
    </div>
  );
}