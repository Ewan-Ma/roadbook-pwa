import { useState } from 'react';
import { Flag, RotateCcw, Square, Eye, EyeOff, Pause, Play } from 'lucide-react';
import { useSession } from '../hooks/useSession';
import { useSensor } from '../hooks/useSensor';
import { useFailover } from '../hooks/useFailover';
import { useNow } from '../hooks/useNow';
import { derive } from '../lib/state';
import { finishTrip, resetTrip, togglePause } from '../lib/actions';
import { stats } from '../lib/export';
import { fmt, fmtDur, fmtSigned, parseKm } from '../lib/format';
import { Status } from './Status';
import Summary from './Summary';

const STEPS = [-1, -0.5, -0.1, 0.1, 0.5, 1];

export default function Copilot({ code, sim = false }: { code: string; sim?: boolean }) {
  const { s, online, peer, mode, update, pushFix } = useSession(code, 'copilot');
  const [val, setVal] = useState('');
  const [label, setLabel] = useState('');
  useNow();
  useSensor('copilot', s.backup && !s.endedAt, sim, pushFix);
  useFailover(s, update);

  const d = derive(s), st = stats(s), dist = d.dist, rb = dist + s.offset, dec = s.decimals;
  const lastPt = s.track[s.track.length - 1];

  const setTo = (target: number) => {
    if (!isFinite(target)) return;
    update({ offset: target - dist, adjs: [...s.adjs, { t: Date.now(), dist, from: rb, to: target, offset: target - dist }] });
  };
  const checkpoint = () => {
    update({ cps: [...s.cps, { id: s.cps.length + 1, t: Date.now(), lat: lastPt?.lat, lon: lastPt?.lon, dist, rb, offset: s.offset, label: label || `CP ${s.cps.length + 1}` }] });
    setLabel('');
  };

  if (s.endedAt) return <Summary s={s} onNew={() => resetTrip(s, update)} />;

  const log = [
    ...s.cps.map((c) => ({ t: c.t, txt: `🚩 ${c.label} — RB ${fmt(c.rb, 2)} / départ ${fmt(c.dist, 2)}` })),
    ...s.adjs.map((a) => ({ t: a.t, txt: `↔ recalage ${fmt(a.from, 2)} → ${fmt(a.to, 2)}` })),
    ...s.pauses.map((p) => ({ t: p.start, txt: `⏸ pause${p.end ? ` ${fmtDur(p.end - p.start)}` : ' en cours'}` })),
    ...s.srcLog.map((c) => ({ t: c.t, txt: `📡 ${c.src === 'pilot' ? 'GPS pilote' : 'GPS copilote (secours)'} — ${c.reason}` })),
  ].sort((a, b) => b.t - a.t);

  return (
    <div className="h-full w-full overflow-y-auto p-3 bg-neutral-950 text-white flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <Status online={online} peer={peer} mode={mode} d={d} />
        <button className="p-2 rounded-lg bg-neutral-800" onClick={() => update({ showSpeed: !s.showSpeed })}>{s.showSpeed ? <Eye size={20} /> : <EyeOff size={20} />}</button>
      </div>

      <div className="rounded-2xl bg-black border border-neutral-800 p-3 text-center">
        {s.paused && <div className="inline-block px-3 rounded bg-red-600 font-extrabold text-xl mb-1">EN PAUSE</div>}
        <div className="text-sm text-neutral-400">KM ROADBOOK</div>
        <div className="text-7xl font-extrabold text-amber-400 tabular-nums">{fmt(rb, dec)}</div>
        <div className="flex flex-wrap justify-around mt-1 text-neutral-300 text-lg">
          <span>départ <b>{fmt(dist, dec)}</b></span>
          <span>offset <b>{fmtSigned(s.offset, dec)}</b></span>
          {s.showSpeed && <span><b>{Math.round(d.speed)}</b> km/h</span>}
          <span>roulage <b>{fmtDur(st.roll)}</b></span>
        </div>
      </div>

      <label className="flex items-center justify-between rounded-xl bg-neutral-900 px-4 h-14 text-xl">
        <span>Mode GPS de secours <span className="text-sm text-neutral-400">(consomme la batterie)</span></span>
        <input type="checkbox" className="w-7 h-7 accent-amber-500" checked={s.backup} onChange={(e) => update({ backup: e.target.checked })} />
      </label>

      <div className="grid grid-cols-3 gap-2">
        {STEPS.map((x) => (
          <button key={x} onClick={() => setTo(rb + x)} className={`h-16 rounded-xl text-3xl font-bold active:scale-95 ${x < 0 ? 'bg-sky-900' : 'bg-amber-700'}`}>{x > 0 ? '+' : ''}{fmt(x, 1)}</button>
        ))}
      </div>

      <div className="flex gap-2">
        <input inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder="Km lu sur le roadbook (ex. 245,3)"
          className="flex-1 min-w-0 h-14 rounded-xl bg-neutral-900 px-3 text-xl outline-none border border-neutral-700" />
        <button className="h-14 px-5 rounded-xl bg-emerald-700 text-xl font-bold" onClick={() => { setTo(parseKm(val)); setVal(''); }}>Appliquer</button>
      </div>

      <div className="flex gap-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nom du checkpoint (facultatif)"
          className="flex-1 min-w-0 h-14 rounded-xl bg-neutral-900 px-3 text-xl outline-none border border-neutral-700" />
        <button className="h-14 px-4 rounded-xl bg-violet-700 flex items-center gap-2 text-xl font-bold" onClick={checkpoint}><Flag size={20} />Point</button>
      </div>

      <div className="rounded-xl bg-neutral-900 p-2 max-h-32 overflow-y-auto text-sm text-neutral-300">
        {log.length === 0 && <div className="opacity-50">Journal vide</div>}
        {log.map((e, i) => <div key={i}>{new Date(e.t).toLocaleTimeString()} {e.txt}</div>)}
      </div>

      <div className="grid grid-cols-3 gap-2 pb-4">
        <button className={`h-14 rounded-xl flex items-center justify-center gap-1 text-xl font-bold ${s.paused ? 'bg-emerald-700' : 'bg-neutral-700'}`} onClick={() => togglePause(s, update)}>
          {s.paused ? <Play size={20} /> : <Pause size={20} />}{s.paused ? 'Reprendre' : 'Pause'}
        </button>
        <button className="h-14 rounded-xl bg-red-900 flex items-center justify-center gap-1 text-xl font-bold" onClick={() => { if (confirm('Remettre tous les compteurs à zéro ? Le journal sera effacé.')) resetTrip(s, update); }}><RotateCcw size={20} />Reset</button>
        <button className="h-14 rounded-xl bg-neutral-700 flex items-center justify-center gap-1 text-xl font-bold" onClick={() => { if (confirm('Terminer le trip ? Le bilan et les exports seront affichés sur les deux téléphones.')) finishTrip(s, update); }}><Square size={20} />Terminer</button>
      </div>
    </div>
  );
}
