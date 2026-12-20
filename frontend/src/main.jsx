import './components/InstallApp';
import './styles/install.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/global.css';
import './styles/admin.css';
import App from './App';
import './styles/platform.css';
import './styles/appearance.css';
import './styles/studio.css';
import './styles/mobile.css';
import './styles/workflow.css';
import './mobileViewport';
import { ToastProviderWithGlobalListener } from './context/ToastContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ToastProviderWithGlobalListener>
      <App />
    </ToastProviderWithGlobalListener>
  </React.StrictMode>,
);
