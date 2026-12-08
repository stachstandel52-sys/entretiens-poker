-- Schéma de l'app d'entretiens poker.
-- Les candidats (rôle anon) peuvent seulement ENVOYER une réponse.
-- Seul le compte admin (email ci-dessous) peut lire ou supprimer les réponses
-- et lire/écrire les solutions HRC.

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  candidate text not null check (char_length(candidate) between 1 and 80),
  hand_id text not null check (char_length(hand_id) between 1 and 60),
  answers jsonb not null check (pg_column_size(answers) < 200000)
);

create table if not exists public.solutions (
  hand_id text primary key check (char_length(hand_id) between 1 and 60),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.submissions enable row level security;
alter table public.solutions enable row level security;

revoke all on public.submissions from anon, authenticated;
revoke all on public.solutions from anon, authenticated;

grant insert on public.submissions to anon, authenticated;
grant select, delete on public.submissions to authenticated;
grant select, insert, update, delete on public.solutions to authenticated;

drop policy if exists "candidats envoient" on public.submissions;
create policy "candidats envoient" on public.submissions
  for insert to anon, authenticated with check (true);

drop policy if exists "admin lit" on public.submissions;
create policy "admin lit" on public.submissions
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'stachstandel52@gmail.com');

drop policy if exists "admin supprime" on public.submissions;
create policy "admin supprime" on public.submissions
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'stachstandel52@gmail.com');

drop policy if exists "admin solutions" on public.solutions;
create policy "admin solutions" on public.solutions
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'stachstandel52@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'stachstandel52@gmail.com');
