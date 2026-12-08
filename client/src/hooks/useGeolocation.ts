import { useCallback, useState } from 'react';
import type { Origin } from '../lib/api';

type Status = 'idle' | 'locating' | 'ready' | 'denied' | 'unavailable';

/** Asks for the user's location only when they choose a distance feature. */
export function useGeolocation() {
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [status, setStatus] = useState<Status>('idle');

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) return setStatus('unavailable');
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus('ready');
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  return { origin, status, request };
}
