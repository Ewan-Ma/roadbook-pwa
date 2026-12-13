import { Role, Shared } from '../types';

export interface Derived { dist: number; speed: number; acc: number | null; src: Role; gps: 'ok' | 'sim' | 'wait' | 'off' | 'lost' }

/** Distance = ancre (distance au moment de la prise de source) + odomètre de la source active depuis l'ancre. */
export function derive(s: Shared): Derived {
  const a = s.anchor, f = s.fix[a.src];
  const dist = s.paused ? s.frozen : a.dist + (f && f.sid === a.sid ? Math.max(0, f.odo - a.odo) : 0);
  const lost = !s.endedAt && f && Date.now() - (f.rx ?? 0) > 5000;
  return { dist, speed: s.paused || !f ? 0 : f.speed, acc: f ? f.acc : null, src: a.src, gps: !f ? 'wait' : lost ? 'lost' : f.gps };
}

export function merge(a: Shared, p: any): Shared {
  const { pt, full, fix, ...rest } = p;
  const n = { ...a, ...rest } as Shared;
  if (pt) n.track = [...a.track, pt];
  if (fix) {
    const f = { ...fix, rx: Date.now() };
    const base = a.paused ? a.frozen : derive(a).dist;
    n.fix = { ...a.fix, [f.role]: f };
    if (f.role === n.anchor.src && f.sid !== n.anchor.sid) n.anchor = { src: f.role, sid: f.sid, odo: f.odo, dist: base };
    const last = n.track[n.track.length - 1];
    if (f.role === n.anchor.src && !n.paused && !n.endedAt && f.lat != null && (f.gps === 'ok' || f.gps === 'sim') && (!last || f.ts - last.t >= 1000))
      n.track = [...n.track, { lat: f.lat, lon: f.lon, t: f.ts, km: derive(n).dist, v: f.speed }];
  }
  return n;
}
