import { useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';

const standalone = matchMedia('(display-mode: standalone)');
let installed = Boolean(navigator.standalone);
let prompt;
const changed = () => window.dispatchEvent(new Event('ib-install'));
const subscribe = (listener) => {
  window.addEventListener('ib-install', listener);
  return () => window.removeEventListener('ib-install', listener);
};
const hidden = () => installed || standalone.matches;
standalone.addEventListener?.('change', changed);
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  prompt = event;
});
window.addEventListener('appinstalled', () => {
  installed = true;
  prompt = undefined;
  changed();
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/push.js').catch(() => console.warn('Offline access unavailable'));
}

export default function InstallApp({ place }) {
  const dialog = useRef(null);
  const hide = useSyncExternalStore(subscribe, hidden);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('install-dismissed') === '1'; }
    catch { return false; }
  });
  if (hide) return null;
  function dismiss() {
    setDismissed(true);
    try { sessionStorage.setItem('install-dismissed', '1'); } catch { /* Private browsing */ }
  }
  async function install() {
    if (prompt) {
      const request = prompt;
      prompt = undefined;
      try {
        await request.prompt();
        dismiss();
        return;
      } catch { /* Show manual steps when the browser declines the prompt. */ }
    }
    dialog.current?.showModal();
  }
  return <>
    <button type="button" className={'installApp install-' + place} title="Install App" aria-label="Install App" onClick={install}>
      <Download size={19}/><span>Install App</span>
    </button>
    {createPortal(<>
      {place === 'home' && !dismissed && <div className="installBanner">
        <img width="36" height="36" src="/app-192.png" alt="" />
        <strong>IBNextStep</strong>
        <button type="button" onClick={install}>Install App</button>
        <button type="button" aria-label="Dismiss installation banner" onClick={dismiss}><X size={18}/></button>
      </div>}
      <dialog ref={dialog} className="installHelp" aria-label="Install IBNextStep">
        <img width="48" height="48" src="/app-192.png" alt="" />
        <h2>Install IBNextStep</h2>
        <p><strong>iPhone or iPad</strong><br/>Open in Safari, tap Share, then Add to Home Screen and Add.</p>
        <p><strong>Android</strong><br/>Open the Chrome menu and choose Add to Home screen or Install app.</p>
        <p><strong>Computer</strong><br/>In Chrome or Edge, look for the install icon in the address bar or the browser menu.</p>
        <p>Already installed? Open IBNextStep from your apps. You need internet to access your account.</p>
        <button type="button" onClick={() => dialog.current.close()}>Got it</button>
      </dialog>
    </>,document.body)}
  </>;
}
