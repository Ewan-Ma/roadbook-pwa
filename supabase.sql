-- OPTIONNEL : sauvegarde cloud de la session (reprise si les deux téléphones redémarrent).
-- La synchro temps réel elle-même n'a besoin d'AUCUNE table.
create table if not exists sessions (code text primary key, state jsonb, updated_at timestamptz default now());
alter table sessions enable row level security;
create policy "open access" on sessions for all to anon using (true) with check (true);
