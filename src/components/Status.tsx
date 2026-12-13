import { Wifi, WifiOff, Satellite } from 'lucide-react';
import { Derived } from '../lib/state';

export function Status({ online, peer, mode, d }: { online: boolean; peer: boolean; mode: string; d: Derived }) {
  const bad = d.gps === 'lost' || d.gps === 'off' || d.gps === 'wait';
  const color = bad ? 'text-red-400' : d.src === 'pilot' ? 'text-emerald-400' : 'text-amber-400';
  const label = d.src === 'pilot' ? 'GPS : Pilote' : 'GPS : Copilote (Secours)';
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-sm opacity-90">
      <span className={`flex items-center gap-1 ${peer ? 'text-emerald-400' : online ? 'text-amber-400' : 'text-red-400'}`}>
        {online ? <Wifi size={16} /> : <WifiOff size={16} />}{peer ? 'Équipier connecté' : online ? 'En attente' : 'Hors ligne'}
      </span>
      <span className={`flex items-center gap-1 ${color}`}><Satellite size={16} />{label}{d.acc != null && d.acc < 900 ? ` · ${Math.round(d.acc)} m` : ''}{bad ? ' (signal ?)' : ''}</span>
      <span className="opacity-50">{mode === 'supabase' ? 'cloud' : 'local'}</span>
    </div>
  );
}
