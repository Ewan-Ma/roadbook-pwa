import { Shared } from '../types';
import { fmt } from './format';
import { derive } from './state';

const download = (name: string, mime: string, data: string) => {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const iso = (t: number) => new Date(t).toISOString();
const stamp = (s: Shared) => iso(s.startedAt).slice(0, 16).replace(/[:T]/g, '-');
const srcName = (r: string) => (r === 'pilot' ? 'Pilote' : 'Copilote (secours)');

export function stats(s: Shared) {
  const end = s.endedAt ?? Date.now();
  const total = end - s.startedAt;
  const pause = s.pauses.reduce((a, p) => a + ((p.end ?? end) - p.start), 0);
  const roll = Math.max(0, total - pause);
  const dist = derive(s).dist;
  const max = s.track.reduce((m, p) => Math.max(m, p.v), 0);
  return { total, pause, roll, dist, rb: dist + s.offset, avg: roll > 0 ? dist / (roll / 3600000) : 0, max };
}

export function exportJSON(s: Shared) {
  const { fix, ...rest } = s;
  download(`roadbook-${stamp(s)}.json`, 'application/json', JSON.stringify({ summary: stats(s), ...rest }, null, 2));
}

export function exportCSV(s: Shared) {
  const st = stats(s);
  const L: string[] = [
    'Resume', `Debut;${iso(s.startedAt)}`, `Fin;${iso(s.endedAt ?? Date.now())}`,
    `Temps total (s);${Math.round(st.total / 1000)}`, `Temps de roulage (s);${Math.round(st.roll / 1000)}`, `Temps de pause (s);${Math.round(st.pause / 1000)}`,
    `KM Depart;${fmt(st.dist, 2)}`, `KM Roadbook final;${fmt(st.rb, 2)}`, `Offset final;${fmt(s.offset, 2)}`,
    `Vitesse moyenne (roulage);${fmt(st.avg, 1)}`, `Vitesse max;${fmt(st.max, 1)}`, '',
    'Checkpoints', 'N;Libelle;Heure;Latitude;Longitude;KM Depart;KM Roadbook;Offset',
    ...s.cps.map((c) => [c.id, c.label, iso(c.t), c.lat ?? '', c.lon ?? '', fmt(c.dist, 2), fmt(c.rb, 2), fmt(c.offset, 2)].join(';')),
    '', 'Recalages', 'Heure;KM Depart;KM Roadbook avant;KM Roadbook apres;Offset',
    ...s.adjs.map((a) => [iso(a.t), fmt(a.dist, 2), fmt(a.from, 2), fmt(a.to, 2), fmt(a.offset, 2)].join(';')),
    '', 'Pauses', 'Debut;Fin;Duree (s);Latitude;Longitude;KM Depart',
    ...s.pauses.map((p) => [iso(p.start), p.end ? iso(p.end) : '', Math.round(((p.end ?? Date.now()) - p.start) / 1000), p.lat ?? '', p.lon ?? '', fmt(p.dist, 2)].join(';')),
    '', 'Sources GPS', 'Heure;Source;Raison;KM Depart',
    ...s.srcLog.map((c) => [iso(c.t), srcName(c.src), c.reason, fmt(c.dist, 2)].join(';')),
  ];
  download(`roadbook-${stamp(s)}.csv`, 'text/csv;charset=utf-8', '\uFEFF' + L.join('\n'));
}

export function exportGPX(s: Shared) {
  const esc = (x: string) => x.replace(/[<>&]/g, '');
  const wp = (lat: number | undefined, lon: number | undefined, t: number, name: string, desc: string) =>
    lat == null ? '' : `<wpt lat="${lat}" lon="${lon}"><time>${iso(t)}</time><name>${esc(name)}</name><desc>${esc(desc)}</desc></wpt>`;
  const wpt = [
    ...s.cps.map((c) => wp(c.lat, c.lon, c.t, c.label, `Depart ${fmt(c.dist, 2)} km / Roadbook ${fmt(c.rb, 2)} km`)),
    ...s.pauses.map((p) => wp(p.lat, p.lon, p.start, 'Pause', `Duree ${Math.round(((p.end ?? Date.now()) - p.start) / 1000)} s`)),
  ].join('\n');
  const pts = s.track.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${iso(p.t)}</time></trkpt>`).join('\n');
  download(`roadbook-${stamp(s)}.gpx`, 'application/gpx+xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Roadbook PWA" xmlns="http://www.topografix.com/GPX/1/1">\n${wpt}\n<trk><name>Roadbook ${stamp(s)}</name><trkseg>\n${pts}\n</trkseg></trk>\n</gpx>`);
}
