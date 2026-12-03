import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './i18n';
import './style.css';
import App from './App';
import UpdateNotice from './pwa';

const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 120_000, retry: 1, refetchOnWindowFocus: false } } });
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}><Router><App /><UpdateNotice /></Router></QueryClientProvider>,
);
