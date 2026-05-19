'use client';

import { DISCLAIMERS } from '@/lib/disclaimers';

export default function DisclaimerBanner() {
  return (
    <div
      role="note"
      className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 text-xs text-yellow-800 space-y-1"
    >
      <p className="font-semibold">Aviso importante</p>
      <p>{DISCLAIMERS.main}</p>
      <p className="text-yellow-600">{DISCLAIMERS.noStorageNotice}</p>
    </div>
  );
}
