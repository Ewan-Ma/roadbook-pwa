import { createClient } from '@supabase/supabase-js';
import { Shared } from '../types';

export interface Msg { from: string; kind: 'patch' | 'hello' | 'ping'; patch?: any }
export interface Transport { send: (m: Msg) => void; close: () => void; mode: 'supabase' | 'local' }

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const sb = url && key ? createClient(url, key) : null;

/** Supabase Realtime (Broadcast) si les clés sont renseignées, sinon BroadcastChannel (même appareil). */
export function openTransport(code: string, onMsg: (m: Msg) => void, onStatus: (ok: boolean) => void): Transport {
  if (sb) {
    const ch = sb.channel('roadbook-' + code, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => onMsg(payload as Msg)).subscribe((s) => onStatus(s === 'SUBSCRIBED'));
    return { mode: 'supabase', send: (m) => { ch.send({ type: 'broadcast', event: 'm', payload: m }); }, close: () => { sb.removeChannel(ch); } };
  }
  const bc = new BroadcastChannel('roadbook-' + code);
  bc.onmessage = (e) => onMsg(e.data as Msg);
  setTimeout(() => onStatus(true), 0);
  return { mode: 'local', send: (m) => bc.postMessage(m), close: () => bc.close() };
}

/** Sauvegarde cloud (table `sessions`, voir README). Trace sous-échantillonnée à ~2000 points. */
export async function saveRemote(code: string, s: Shared) {
  if (!sb) return;
  const k = Math.max(1, Math.ceil(s.track.length / 2000));
  const state = { ...s, track: s.track.filter((_, i) => i % k === 0) };
  try { await sb.from('sessions').upsert({ code, state, updated_at: new Date().toISOString() }); } catch { /* ignoré */ }
}
export async function loadRemote(code: string): Promise<Shared | null> {
  if (!sb) return null;
  try { const { data } = await sb.from('sessions').select('state').eq('code', code).maybeSingle(); return (data?.state as Shared) ?? null; } catch { return null; }
}
