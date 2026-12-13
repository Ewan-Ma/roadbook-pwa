import { useCallback, useEffect, useRef, useState } from 'react';
import { Fix, initialState, Role, Shared } from '../types';
import { loadRemote, openTransport, saveRemote, Transport } from '../lib/sync';
import { merge } from '../lib/state';

const better = (p: Shared, cur: Shared) => p.rev > cur.rev || (p.rev === cur.rev && p.track.length > cur.track.length);

export function useSession(code: string, role: Role) {
  const lsKey = 'rb-state-' + code;
  const [s, setS] = useState<Shared>(() => {
    try { const r = localStorage.getItem(lsKey); if (r) return { ...initialState(), ...JSON.parse(r) }; } catch { /* ignoré */ }
    return initialState();
  });
  const sref = useRef(s); sref.current = s;
  const [online, setOnline] = useState(false);
  const [peer, setPeer] = useState(false);
  const [mode, setMode] = useState<'supabase' | 'local'>('local');
  const last = useRef(0);
  const tr = useRef<Transport | null>(null);
  const id = useRef(Math.random().toString(36).slice(2));

  useEffect(() => {
    const me = id.current;
    const t = openTransport(code, (m) => {
      if (m.from === me) return;
      last.current = Date.now();
      if (m.kind === 'hello') {
        tr.current?.send({ from: me, kind: 'patch', patch: { ...sref.current, full: true } });
      } else if (m.kind === 'patch' && m.patch) {
        const p = m.patch;
        if (p.full && !better(p, sref.current)) return;
        setS((prev) => merge(prev, p));
      }
    }, (ok) => setOnline(ok));
    tr.current = t; setMode(t.mode);
    const hello = setTimeout(() => t.send({ from: me, kind: 'hello' }), 600);
    const remote = setTimeout(async () => {
      if (last.current) return;
      const r = await loadRemote(code);
      if (r && better(r, sref.current)) setS((prev) => merge(prev, { ...r, full: true }));
    }, 2500);
    const ping = setInterval(() => t.send({ from: me, kind: 'ping' }), 3000);
    const watch = setInterval(() => setPeer(Date.now() - last.current < 8000), 2000);
    const saveLocal = () => { try { localStorage.setItem(lsKey, JSON.stringify(sref.current)); } catch { /* quota */ } };
    const lsTimer = setInterval(saveLocal, 3000);
    const cloudTimer = setInterval(() => { if (t.mode === 'supabase') saveRemote(code, sref.current); }, 15000);
    const onHide = () => { if (document.visibilityState === 'hidden') saveLocal(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', saveLocal);
    return () => {
      saveLocal();
      [hello, remote].forEach(clearTimeout); [ping, watch, lsTimer, cloudTimer].forEach(clearInterval);
      document.removeEventListener('visibilitychange', onHide); window.removeEventListener('beforeunload', saveLocal);
      t.close(); tr.current = null;
    };
  }, [code]);

  /** Action utilisateur (recalage, pause, options, checkpoints…) */
  const update = useCallback((p: Partial<Shared>) => {
    const patch = { ...p, rev: Date.now() };
    setS((prev) => merge(prev, patch));
    tr.current?.send({ from: id.current, kind: 'patch', patch });
  }, []);

  /** Mesure GPS locale (pilote, ou copilote en mode secours) */
  const pushFix = useCallback((fix: Fix) => {
    setS((prev) => merge(prev, { fix }));
    tr.current?.send({ from: id.current, kind: 'patch', patch: { fix } });
  }, []);

  return { s, online, peer, mode, update, pushFix, role };
}
