export type Role = 'pilot' | 'copilot';
export interface Pt { lat: number; lon: number; t: number; km: number; v: number }
export interface Fix { role: Role; sid: string; odo: number; acc: number; speed: number; lat?: number; lon?: number; ts: number; gps: 'ok' | 'wait' | 'sim' | 'off'; rx?: number }
export interface Anchor { src: Role; sid: string; odo: number; dist: number }
export interface Pause { start: number; end: number | null; lat?: number; lon?: number; dist: number }
export interface SrcChange { t: number; src: Role; reason: string; dist: number }
export interface Cp { id: number; t: number; lat?: number; lon?: number; dist: number; rb: number; offset: number; label: string }
export interface Adj { t: number; dist: number; from: number; to: number; offset: number }
export interface Shared {
  rev: number; offset: number; showSpeed: boolean; decimals: 1 | 2;
  startedAt: number; endedAt: number | null; resetId: number;
  cps: Cp[]; adjs: Adj[]; track: Pt[];
  fix: { pilot?: Fix; copilot?: Fix };
  anchor: Anchor; backup: boolean;
  paused: boolean; frozen: number; pauses: Pause[]; srcLog: SrcChange[];
}
export const initialState = (): Shared => ({
  rev: 0, offset: 0, showSpeed: true, decimals: 1, startedAt: Date.now(), endedAt: null, resetId: 0,
  cps: [], adjs: [], track: [], fix: {}, anchor: { src: 'pilot', sid: '', odo: 0, dist: 0 }, backup: false,
  paused: false, frozen: 0, pauses: [], srcLog: [],
});
