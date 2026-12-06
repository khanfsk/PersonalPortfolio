'use client';

import dynamic from 'next/dynamic';
import { reemKufi } from './fontfaces';

// The site is the drift game. Its "Read it without driving" view holds the full portfolio.
const DriftGame = dynamic(() => import('./_drift/DriftGame'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-[#efc999] font-mono text-sm text-[#1c1510]">
      Warming up the engine…
    </div>
  ),
});

export default function Home() {
  return <DriftGame arabicFamily={reemKufi.style.fontFamily} arabicClass={reemKufi.className} />;
}
