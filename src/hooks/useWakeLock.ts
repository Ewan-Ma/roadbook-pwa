import { useEffect } from 'react';

export function useWakeLock() {
  useEffect(() => {
    let lock: any = null;
    const ask = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* refusé */ } };
    ask();
    const vis = () => { if (document.visibilityState === 'visible') ask(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.(); };
  }, []);
}
