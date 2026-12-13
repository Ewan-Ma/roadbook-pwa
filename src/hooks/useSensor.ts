import { useEffect, useRef } from 'react';
import { Fix, Role } from '../types';
import { haversineKm } from '../lib/format';
import { simCtl } from '../lib/sim';

/** Capteur GPS local : odomètre propre (filtre micro-sauts) + précision. Réel ou simulé. */
export function useSensor(role: Role, active: boolean, sim: boolean, push: (f: Fix) => void) {
  const sid = useRef(Math.random().toString(36).slice(2));
  const odo = useRef(0);
  const last = useRef<{ lat: number; lon: number } | null>(null);

  useEffect(() => {
    if (!active) return;
    const emit = (gps: Fix['gps'], speed: number, acc: number, pos?: { lat: number; lon: number }) =>
      push({ role, sid: sid.current, odo: odo.current, acc, speed, lat: pos?.lat, lon: pos?.lon, ts: Date.now(), gps });

    if (sim) {
      let lat = last.current?.lat ?? (role === 'pilot' ? 48.8566 : 48.85661), lon = last.current?.lon ?? 2.3522;
      const iv = setInterval(() => {
        if (role === 'pilot' && simCtl.mutePilot) return;
        const d = simCtl.speed / 3600;
        odo.current += d; lat += d / 111; last.current = { lat, lon };
        emit('sim', simCtl.speed, role === 'pilot' ? simCtl.pilotAcc : 5, { lat, lon });
      }, 1000);
      return () => clearInterval(iv);
    }

    if (!('geolocation' in navigator)) { emit('off', 0, 999); return; }
    const w = navigator.geolocation.watchPosition(
      (p) => {
        const { latitude: lat, longitude: lon, accuracy, speed } = p.coords;
        if (accuracy > 40) { emit('wait', 0, accuracy); return; }
        const kmh = speed != null && speed >= 0 ? speed * 3.6 : 0;
        const moving = kmh >= 3.6, pos = { lat, lon };
        if (last.current) {
          const d = haversineKm(last.current, pos);
          if (moving && d * 1000 > Math.max(3, accuracy * 0.5)) { odo.current += d; last.current = pos; }
        } else last.current = pos;
        emit('ok', moving ? kmh : 0, accuracy, pos);
      },
      () => emit('off', 0, 999),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(w);
  }, [active, sim, role, push]);
}
