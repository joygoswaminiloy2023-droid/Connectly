'use client';
import { useRouter } from 'next/navigation';
import ThemeToggle from './theme-toggle';
import { useEffect, useState } from 'react';
import { LiveKitRoom } from '@livekit/components-react';
import Room from './meeting/room';
import Avatar from './avatar';
import { loadSettings, audioOptions, CAMERA } from './meeting/settings';
import { ArrowLeft, LoaderCircle, Video, Wifi, WifiOff } from 'lucide-react';
import Link from 'next/link';

export default function MeetingRoom({ roomId, user }) {
  const [connection,setConnection] = useState(null);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const [notice,setNotice] = useState('');
  const router = useRouter();
  // Read once: changing these props later would restart the connection
  const [start] = useState(loadSettings);
  useEffect(()=>{let active=true;(async()=>{try{const response=await fetch('/api/livekit/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roomId})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not join this meeting');if(active)setConnection(data);}catch(e){if(active)setError(e.message);}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[roomId]);
  if(loading)return <div className="grid min-h-screen place-items-center bg-base"><div className="text-center"><LoaderCircle className="mx-auto animate-spin text-violet-300" size={30}/><p className="mt-4 text-sm text-slate-400">Preparing your meeting…</p></div></div>;
  if(error)return <div className="grid min-h-screen place-items-center bg-base px-5"><div className="glass max-w-md rounded-3xl p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-400/10 text-rose-300"><WifiOff/></div><h1 className="mt-5 text-xl font-semibold">Unable to join meeting</h1><p className="mt-2 text-sm leading-6 text-slate-400">{error}</p><Link href="/dashboard" className="mt-6 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white">Back to dashboard</Link></div></div>;
  return <div className="lk-room"><div className="flex h-14 items-center justify-between border-b border-ink/10 bg-panel px-4"><Link href="/dashboard" className="flex items-center gap-2 text-sm text-slate-300 hover:text-ink"><ArrowLeft size={16}/> Dashboard</Link><div className="flex items-center gap-2 text-sm font-semibold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500 text-white"><Video size={15}/></span>Connectly <span className="hidden text-slate-500 sm:inline">/ {connection.room.title}</span></div><div className="flex items-center gap-2 text-xs text-emerald-300"><Wifi size={14}/> Live <ThemeToggle/><Avatar user={user} size={30}/></div></div><LiveKitRoom token={connection.token} serverUrl={connection.serverUrl} connect={true} audio={!start.joinMuted} video={!start.joinCameraOff} options={{adaptiveStream:true,dynacast:true,audioCaptureDefaults:audioOptions(start),videoCaptureDefaults:{resolution:CAMERA[start.camera].resolution}}} onDisconnected={()=>router.push('/dashboard')} onError={e=>/connect|token|signal|server/i.test(e.message)&&!/device|permission/i.test(e.message)?setError(e.message):setNotice(e.message)} onMediaDeviceFailure={()=>setNotice('Camera or microphone unavailable. Allow access or close other apps using it.')} data-lk-theme="default" className="h-[calc(100dvh-56px)]">{notice&&<div role="alert" className="fixed left-1/2 top-16 z-50 flex w-max max-w-[92vw] -translate-x-1/2 gap-3 rounded-xl bg-amber-300 px-4 py-2 text-sm text-slate-900">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss">✕</button></div>}<Room roomId={roomId} info={connection} user={user} onNotice={setNotice}/></LiveKitRoom></div>;
}
