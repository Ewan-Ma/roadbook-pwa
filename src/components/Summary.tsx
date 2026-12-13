import { Download } from 'lucide-react';
import { Shared } from '../types';
import { exportCSV, exportGPX, exportJSON, stats } from '../lib/export';
import { fmt, fmtDur } from '../lib/format';

export default function Summary({ s, onNew }: { s: Shared; onNew?: () => void }) {
  const st = stats(s);
  const rows: [string, string][] = [
    ['Temps total', fmtDur(st.total)],
    ['Temps de roulage', fmtDur(st.roll)],
    ['Temps de pause', `${fmtDur(st.pause)} (${s.pauses.length})`],
    ['KM départ (réel)', fmt(st.dist, 2) + ' km'],
    ['KM roadbook final', fmt(st.rb, 2) + ' km'],
    ['Décalage final', fmt(s.offset, 2) + ' km'],
    ['Vitesse moyenne (roulage)', fmt(st.avg, 1) + ' km/h'],
    ['Vitesse max', fmt(st.max, 1) + ' km/h'],
    ['Recalages / checkpoints', `${s.adjs.length} / ${s.cps.length}`],
    ['Changements de source GPS', String(s.srcLog.length)],
  ];
  const B = 'h-14 rounded-xl bg-neutral-800 flex items-center justify-center gap-2 text-xl font-bold';
  const time = (t: number) => new Date(t).toLocaleTimeString();
  return (
    <div className="h-full overflow-y-auto bg-neutral-950 text-white p-4 flex flex-col gap-3">
      <h1 className="text-4xl font-extrabold text-amber-400">Trip terminé</h1>
      <div className="rounded-2xl bg-black border border-neutral-800 divide-y divide-neutral-800">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-2 px-4 py-2 text-xl"><span className="text-neutral-400">{k}</span><b>{v}</b></div>)}
      </div>
      {(s.cps.length > 0 || s.adjs.length > 0 || s.srcLog.length > 0 || s.pauses.length > 0) && (
        <div className="rounded-xl bg-neutral-900 p-3 text-sm space-y-0.5">
          {s.cps.map((c) => <div key={'c' + c.id}>🚩 {c.label} — RB {fmt(c.rb, 2)} · départ {fmt(c.dist, 2)}</div>)}
          {s.adjs.map((a, i) => <div key={'a' + i}>↔ {time(a.t)} recalage {fmt(a.from, 2)} → {fmt(a.to, 2)}</div>)}
          {s.pauses.map((p, i) => <div key={'p' + i}>⏸ {time(p.start)} pause {fmtDur((p.end ?? p.start) - p.start)} à {fmt(p.dist, 2)} km</div>)}
          {s.srcLog.map((c, i) => <div key={'s' + i}>📡 {time(c.t)} {c.src === 'pilot' ? 'pilote' : 'copilote (secours)'} — {c.reason}</div>)}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <button className={B} onClick={() => exportJSON(s)}><Download size={18} />JSON</button>
        <button className={B} onClick={() => exportCSV(s)}><Download size={18} />CSV</button>
        <button className={B} onClick={() => exportGPX(s)}><Download size={18} />GPX</button>
      </div>
      {onNew && <button className="h-14 rounded-xl bg-amber-700 text-xl font-bold" onClick={onNew}>Nouveau trip</button>}
    </div>
  );
}
