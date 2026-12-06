'use client';

import dynamic from 'next/dynamic';
import { Reem_Kufi } from 'next/font/google';

const reemKufi = Reem_Kufi({ subsets: ['arabic', 'latin'], weight: ['600', '700'] });

const DriftGame = dynamic(() => import('./DriftGame'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-[#efc999] font-mono text-sm text-[#1c1510]">
      Warming up the engine…
    </div>
  ),
});

export default function DriftPage() {
  return <DriftGame arabicFamily={reemKufi.style.fontFamily} arabicClass={reemKufi.className} />;
}
