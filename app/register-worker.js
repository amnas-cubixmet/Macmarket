'use client';

import { useEffect } from 'react';
export default function RegisterWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && navigator.serviceWorker && !window.location.pathname.startsWith('/admin')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);
  return null;
}
