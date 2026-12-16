-- MA3 KENYA global leaderboard. Run in Garage Operations SQL Editor.
-- Uses the existing project; no new Supabase project is required.
create table if not exists public.ma3_leaderboard_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 18),
  score integer not null check (score between 0 and 100000000),
  route text not null check (char_length(route) between 1 and 40),
  mode text not null check (char_length(mode) between 1 and 30),
  created_at timestamptz not null default now()
);
create index if not exists ma3_leaderboard_scores_score_idx on public.ma3_leaderboard_scores (score desc, created_at asc);
alter table public.ma3_leaderboard_scores enable row level security;
drop policy if exists "Public can read MA3 leaderboard" on public.ma3_leaderboard_scores;
create policy "Public can read MA3 leaderboard" on public.ma3_leaderboard_scores for select using (true);
drop policy if exists "Players can submit own MA3 scores" on public.ma3_leaderboard_scores;
create policy "Players can submit own MA3 scores" on public.ma3_leaderboard_scores for insert to authenticated with check (auth.uid() = user_id);
grant select on public.ma3_leaderboard_scores to anon, authenticated;
grant insert on public.ma3_leaderboard_scores to authenticated;
