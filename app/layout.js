import FeedbackButton from '@/components/feedback-button';

import "@livekit/components-styles";
import "./globals.css";

export const metadata = {
  title: 'Connectly — Meet without limits',
  description: 'Simple, secure video meetings for everyone.',
};

export default function RootLayout({ children }) {
  const theme = "try{var t=localStorage.getItem('theme')}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')";
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }}/></head><body>{children}<FeedbackButton/></body></html>;
}