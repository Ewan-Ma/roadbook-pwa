import { useEffect, useRef } from 'react';
import { Fix, Role, Shared } from '../types';
import { derive } from '../lib/state';

/** Arbitre côté copilote : le pilote reste prioritaire, bascule sur le copilote si GPS pilote perdu (>5 s) ou nettement moins précis. */
export function useFailover(s: Shared, update: (p: Partial<Shared>) => void) {
  const ref = useRef(s); ref.current = s;
  const goodSince = useRef(0);
  useEffect(() => {
    const iv = setInterval(() => {
      const s = ref.current, now = Date.now();
      if (s.endedAt) return;
      const P = s.fix.pilot, C = s.fix.copilot;
      const ok = (f?: Fix) => !!f && now - (f.rx ?? 0) < 5000 && (f.gps === 'ok' || f.gps === 'sim');
      const pOk = ok(P), cOk = s.backup && ok(C);
      const pGood = pOk && P!.acc <= 20;
      goodSince.current = pGood ? goodSince.current || now : 0;
      const switchTo = (to: Role, reason: string) => {
        const f = s.fix[to]; if (!f) return;
        const d = derive(s).dist;
        update({ anchor: { src: to, sid: f.sid, odo: f.odo, dist: s.paused ? s.frozen : d }, srcLog: [...s.srcLog, { t: now, src: to, reason, dist: d }] });
      };
      if (s.anchor.src === 'pilot') {
        if (cOk && !pOk) switchTo('copilot', 'GPS pilote perdu');
        else if (cOk && pOk && P!.acc > 30 && C!.acc < 10) switchTo('copilot', `Précision pilote ${Math.round(P!.acc)} m`);
      } else if (!s.backup) switchTo('pilot', 'Mode secours désactivé');
      else if (pGood && now - goodSince.current >= 5000) switchTo('pilot', 'GPS pilote rétabli');
      else if (!cOk && pOk) switchTo('pilot', 'GPS copilote perdu');
    }, 1000);
    return () => clearInterval(iv);
  }, [update]);
}
