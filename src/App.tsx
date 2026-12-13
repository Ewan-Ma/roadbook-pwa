import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Lobby, { LastRun, loadLast } from './components/Lobby';
import Pilot from './components/Pilot';
import Copilot from './components/Copilot';
import { Role } from './types';

const saveLast = (r: LastRun | null) => { try { r ? localStorage.setItem('rb-last', JSON.stringify(r)) : localStorage.removeItem('rb-last'); } catch { /* ignoré */ } };

export default function App() {
  const [run, setRun] = useState<LastRun | null>(() => { const l = loadLast(); return l && l.active && !l.demo ? l : null; });

  const start = (code: string, role: Role, demo = false) => {
    const r = { code, role, demo, active: true };
    if (!demo) saveLast(r);
    setRun(r);
  };
  const leave = () => { if (run && !run.demo) saveLast({ ...run, active: false }); setRun(null); };

  if (!run) return <Lobby onStart={start} />;

  const back = <button onClick={leave} className="fixed bottom-2 left-2 z-50 p-2 rounded-full bg-neutral-800/80 text-white" aria-label="Quitter (la session reste reprenable)"><ArrowLeft size={18} /></button>;
  const badge = <div className="fixed bottom-2 right-3 z-50 text-sm px-2 rounded bg-neutral-800/80 text-white">Session {run.code}</div>;

  if (run.demo) {
    return (
      <div className="h-full flex flex-col">
        <div className="h-1/2 border-b-2 border-amber-500 min-h-0"><Pilot code={run.code} sim /></div>
        <div className="h-1/2 min-h-0"><Copilot code={run.code} sim /></div>
        {back}{badge}
      </div>
    );
  }
  return <div className="h-full">{run.role === 'pilot' ? <Pilot code={run.code} /> : <Copilot code={run.code} />}{back}{badge}</div>;
}
