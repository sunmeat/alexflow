import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './i18n';
import './style.css';
import App from './App';
import UpdateNotice from './pwa';

// Never include search terms, playlist identifiers, query parameters or fragments in analytics.
function filterAnalytics(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.type !== 'pageview') return null;
  const url = new URL(event.url, window.location.origin);
  const section = url.pathname.split('/').filter(Boolean)[0] || '';
  const publicSections = new Set(['search','explore','mix','library','favorites','history','playlists','insights','settings','quizzes','radio','login','artist','album','track']);
  url.pathname = publicSections.has(section) ? '/' + section : '/';
  url.search = '';
  url.hash = '';
  return { ...event, url: url.toString() };
}

const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 120_000, retry: 1, refetchOnWindowFocus: false } } });
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}><Router><App /><UpdateNotice />{import.meta.env.PROD && <Analytics beforeSend={filterAnalytics} />}</Router></QueryClientProvider>,
);
