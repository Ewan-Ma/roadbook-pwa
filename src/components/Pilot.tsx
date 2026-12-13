import { useState } from 'react';
import { Eye, EyeOff, Sun, Moon, FlaskConical, Pause, Play } from 'lucide-react';
import { useSession } from '../hooks/useSession';
import { useSensor } from '../hooks/useSensor';
import { useWakeLock } from '../hooks/useWakeLock';
import { useNow } from '../hooks/useNow';
import { derive } from '../lib/state';
import { togglePause } from '../lib/actions';
import { stats } from '../lib/export';
import { simCtl } from '../lib/sim';
import { fmt, fmtDur, fmtSigned } from '../lib/format';
import { Status } from './Status';
import Summary from './Summary';

export default function Pilot({ code, sim: simInit = false }: { code: string; sim?: boolean }) {
  const { s, online, peer, mode, update, pushFix } = useSession(code, 'pilot');
  const [sim, setSim] = useState(simInit);
  const [spd, setSpd] = useState(simCtl.speed);
  const [night, setNight] = useState(true);
  const [, force] = useState(0);
  useNow();
  useSensor('pilot', !s.endedAt, sim, pushFix);
  useWakeLock();

  if (s.endedAt) return <Summary s={s} />;

  const d = derive(s), st = stats(s), rb = d.dist + s.offset;
  const bg = night ? 'bg-black text-amber-400' : 'bg-white text-black';
  const sub = night ? 'text-neutral-400' : 'text-neutral-600';
  const btn = night ? 'bg-neutral-900 text-neutral-200' : 'bg-neutral-200 text-neutral-800';

  return (
    <div className={`h-full w-full flex flex-col p-3 ${bg}`}>
      <div className="flex items-start justify-between gap-2">
        <Status online={online} peer={peer} mode={mode} d={d} />
        <div className="flex gap-2 shrink-0">
          <button className={`p-2 rounded-lg ${btn}`} onClick={() => togglePause(s, update)} aria-label="Pause">{s.paused ? <Play size={20} className="text-emerald-400" /> : <Pause size={20} />}</button>
          <button className={`p-2 rounded-lg ${btn}`} onClick={() => setSim(!sim)} aria-label="Simulation"><FlaskConical size={20} className={sim ? 'text-emerald-400' : ''} /></button>
          <button className={`p-2 rounded-lg ${btn}`} onClick={() => update({ showSpeed: !s.showSpeed })} aria-label="Vitesse">{s.showSpeed ? <Eye size={20} /> : <EyeOff size={20} />}</button>
          <button className={`p-2 rounded-lg ${btn}`} onClick={() => setNight(!night)} aria-label="Jour/nuit">{night ? <Sun size={20} /> : <Moon size={20} />}</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center min-h-0">
        {s.paused && <div className="px-4 rounded-lg bg-red-600 text-white font-extrabold text-[min(9vw,6vh)] mb-1">EN PAUSE</div>}
        <div className={`text-sm ${sub}`}>KM ROADBOOK</div>
        <div className="font-extrabold leading-none tabular-nums text-[min(30vw,22vh)]">{fmt(rb, s.decimals)}</div>
        <div className={`mt-2 text-[min(9vw,7vh)] font-bold tabular-nums ${sub}`}>{fmt(d.dist, s.decimals)} <span className="text-base">km départ</span></div>
        <div className={`text-lg ${sub}`}>décalage {fmtSigned(s.offset, s.decimals)} km · roulage {fmtDur(st.roll)}</div>
        {s.showSpeed && <div className="mt-2 font-bold tabular-nums text-[min(12vw,9vh)]">{Math.round(d.speed)} <span className="text-lg">km/h</span></div>}
      </div>

      {sim && (
        <div className={`flex flex-wrap items-center gap-2 px-2 pb-1 text-sm ${sub}`}>
          <input type="range" min={0} max={160} value={spd} onChange={(e) => { simCtl.speed = +e.target.value; setSpd(+e.target.value); }} className="flex-1 min-w-24" />
          <span className="w-16 text-right">{spd} km/h</span>
          <button className={`px-2 py-1 rounded ${btn}`} onClick={() => { simCtl.mutePilot = !simCtl.mutePilot; force((x) => x + 1); }}>{simCtl.mutePilot ? 'Rétablir GPS' : 'Panne GPS'}</button>
          <button className={`px-2 py-1 rounded ${btn}`} onClick={() => { simCtl.pilotAcc = simCtl.pilotAcc > 30 ? 8 : 45; force((x) => x + 1); }}>Précision {simCtl.pilotAcc} m</button>
        </div>
      )}
    </div>
  );
}
