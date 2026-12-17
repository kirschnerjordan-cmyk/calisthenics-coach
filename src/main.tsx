import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { bootAuth } from './cloud/auth';
import { initSync } from './cloud/sync';
import { installOffer } from './screens/Profile';

bootAuth();
initSync();

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installOffer.set(e as Parameters<typeof installOffer.set>[0] & Event); });
// The service worker makes the site work offline. It is skipped inside previews that run in a frame.
if ('serviceWorker' in navigator && window.top === window.self && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ }); });
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
