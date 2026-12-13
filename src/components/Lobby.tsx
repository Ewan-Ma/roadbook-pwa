import { useState } from 'react';
import { Users, Plus, FlaskConical, RotateCw } from 'lucide-react';
import { Role } from '../types';
import { newCode } from '../lib/format';

export interface LastRun { code: string; role: Role; demo: boolean; active: boolean }
export const loadLast = (): LastRun | null => { try { return JSON.parse(localStorage.getItem('rb-last') || 'null'); } catch { return null; } };

export default function Lobby({ onStart }: { onStart: (code: string, role: Role, demo?: boolean) => void }) {
  const [role, setRole] = useState<Role>('pilot');
  const [code, setCode] = useState('');
  const [last, setLast] = useState(loadLast);
  const cloud = !!import.meta.env.VITE_SUPABASE_URL;
  const R = (r: Role, t: string) => (
    <button onClick={() => setRole(r)} className={`flex-1 h-14 rounded-xl text-2xl font-bold border-2 ${role === r ? 'border-amber-400 bg-amber-400 text-black' : 'border-neutral-700'}`}>{t}</button>
  );
  const forget = () => { if (last) { localStorage.removeItem('rb-state-' + last.code); localStorage.removeItem('rb-last'); setLast(null); } };
  return (
    <div className="h-full overflow-y-auto bg-black p-5 flex flex-col gap-5 max-w-md mx-auto">
      <div>
        <h1 className="text-5xl font-extrabold text-amber-400">Roadbook</h1>
        <p className="text-neutral-400 text-lg">Pilote et copilote, deux téléphones, un seul compteur.</p>
        {!cloud && <p className="text-sm text-amber-500 mt-1">Mode local : synchro entre onglets du même appareil seulement (voir README pour le mode cloud).</p>}
      </div>
      {last && !last.demo && (
        <div className="rounded-xl border-2 border-emerald-500 p-3 flex flex-col gap-2">
          <button className="h-16 rounded-xl bg-emerald-600 text-xl font-extrabold flex items-center justify-center gap-2" onClick={() => onStart(last.code, last.role)}>
            <RotateCw />Reprendre la session en cours (Code : {last.code})
          </button>
          <button className="text-sm text-neutral-400 underline" onClick={forget}>Oublier cette session</button>
        </div>
      )}
      <div className="flex gap-2">{R('pilot', 'Pilote')}{R('copilot', 'Copilote')}</div>
      <button className="h-16 rounded-xl bg-amber-500 text-black text-2xl font-extrabold flex items-center justify-center gap-2" onClick={() => onStart(newCode(), role)}><Plus />Créer une session</button>
      <div className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} placeholder="Code de session"
          className="flex-1 min-w-0 h-16 rounded-xl bg-neutral-900 border border-neutral-700 px-4 text-2xl tracking-widest uppercase outline-none" />
        <button disabled={code.length < 4} className="h-16 px-5 rounded-xl bg-emerald-600 text-xl font-bold disabled:opacity-40 flex items-center gap-2" onClick={() => onStart(code, role)}><Users />Rejoindre</button>
      </div>
      <button className="h-14 rounded-xl border border-neutral-700 text-xl flex items-center justify-center gap-2" onClick={() => onStart('DEMO', role, true)}><FlaskConical />Mode démo (pilote + copilote sur cet écran)</button>
    </div>
  );
}
