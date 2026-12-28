-- Im Supabase SQL-Editor ausführen. Realtime ist optional (Dashboard pollt alle 10 s).
create table if not exists votes (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  day date not null,
  category text not null check (char_length(category) <= 20),
  target text check (char_length(target) <= 30),
  score int check (score between 1 and 5),
  comment text check (char_length(comment) <= 300),
  device text check (char_length(device) <= 20)
);
alter table votes enable row level security;
create policy "anon insert" on votes for insert to anon with check (true);
create policy "anon read" on votes for select to anon using (true);
-- Kein update/delete für anon: Löschen nur im Supabase-Dashboard (Table Editor).
