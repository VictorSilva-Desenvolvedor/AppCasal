import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
// Fontes da Lagoa servidas pelo próprio app (sem CDN): Fredoka nos títulos,
// Mulish no texto.
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/mulish/400.css';
import '@fontsource/mulish/600.css';
import '@fontsource/mulish/700.css';
import '@fontsource/mulish/800.css';
import './styles/index.css';
import { installNoticeSignal } from './lib/noticeOpen.js';

// "O app abriu por um aviso" vale até o app sair da tela.
installNoticeSignal();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((err) => {
    console.error('Falha ao registrar o service worker:', err.message);
  });
}
