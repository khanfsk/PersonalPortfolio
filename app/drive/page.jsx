'use client';

import dynamic from 'next/dynamic';
import { reemKufi } from '../fontfaces';

// The drift game. The homepage (/) has the plain portfolio; this is the fun way in.
const DriftGame = dynamic(() => import('../_drift/DriftGame'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-[#efc999] font-mono text-sm text-[#1c1510]">
      Warming up the engine…
    </div>
  ),
});

export default function Drive() {
  return <DriftGame arabicFamily={reemKufi.style.fontFamily} arabicClass={reemKufi.className} />;
}
