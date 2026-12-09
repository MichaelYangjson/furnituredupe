import { useEffect, useReducer } from 'react';

import type { FurniturePriceEvidence } from '@/lib/furniture-prices';

export function useFurniturePriceExpiry(
  offers: (FurniturePriceEvidence | undefined)[]
) {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const now = Date.now();
  const next = Math.min(
    ...offers.flatMap((offer) =>
      offer && offer.expiresAt > now ? [offer.expiresAt] : []
    )
  );

  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(refresh, Math.max(0, next - Date.now()));
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [next]);

  return now;
}
