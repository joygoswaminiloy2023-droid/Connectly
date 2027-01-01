// Lets Chrome and Edge install Connectly as an app that can be pinned to the taskbar
export default function manifest() {
  return {
    name: 'Connectly Calendar', short_name: 'Calendar', description: 'Meet without limits',
    id: '/dashboard', start_url: '/calendar', display: 'standalone', background_color: '#090d1a', theme_color: '#8b5cf6',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
    shortcuts: [{ name: 'Dashboard', url: '/dashboard' }, { name: 'Schedule a meeting', url: '/schedule' }, { name: 'History', url: '/history' }],
  };
}
