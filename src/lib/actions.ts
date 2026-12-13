import { Shared } from '../types';
import { derive } from './state';

type Upd = (p: Partial<Shared>) => void;

export function togglePause(s: Shared, update: Upd) {
  if (!s.paused) {
    const d = derive(s).dist, lp = s.track[s.track.length - 1];
    update({ paused: true, frozen: d, pauses: [...s.pauses, { start: Date.now(), end: null, lat: lp?.lat, lon: lp?.lon, dist: d }] });
  } else {
    const f = s.fix[s.anchor.src];
    update({
      paused: false,
      pauses: s.pauses.map((p, i) => (i === s.pauses.length - 1 ? { ...p, end: Date.now() } : p)),
      anchor: { src: s.anchor.src, sid: f?.sid ?? '', odo: f?.odo ?? 0, dist: s.frozen },
    });
  }
}
export function finishTrip(s: Shared, update: Upd) {
  const now = Date.now();
  update({ endedAt: now, pauses: s.pauses.map((p) => (p.end ? p : { ...p, end: now })) });
}
export function resetTrip(s: Shared, update: Upd) {
  const f = s.fix[s.anchor.src];
  update({
    offset: 0, cps: [], adjs: [], track: [], pauses: [], srcLog: [], paused: false, frozen: 0,
    anchor: { src: s.anchor.src, sid: f?.sid ?? '', odo: f?.odo ?? 0, dist: 0 },
    startedAt: Date.now(), endedAt: null, resetId: Date.now(),
  });
}
