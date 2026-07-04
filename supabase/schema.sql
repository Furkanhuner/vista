-- Vista — listings schema. Run this once in the Supabase SQL editor:
-- https://supabase.com/dashboard/project/xnpaxjpussnvthcubvbc/sql/new
--
-- Phase 1 (no auth yet): the anon role gets full CRUD. When real auth lands,
-- replace the anon policies with per-user (auth.uid) ownership policies.

-- ── listings table ───────────────────────────────────────────────────────────
create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  address     text not null,
  district    text not null default '',
  price       text not null default '',
  beds        int  not null default 1,
  area        int  not null default 0,
  status      text not null default 'queued'
              check (status in ('queued','enhancing','staged','ready')),
  photo_urls  text[] not null default '{}'
);

alter table public.listings enable row level security;

-- Phase-1 anon policies (replaced by ownership policies once auth is wired).
drop policy if exists "anon select listings" on public.listings;
drop policy if exists "anon insert listings" on public.listings;
drop policy if exists "anon update listings" on public.listings;
drop policy if exists "anon delete listings" on public.listings;

create policy "anon select listings" on public.listings for select to anon using (true);
create policy "anon insert listings" on public.listings for insert to anon with check (true);
create policy "anon update listings" on public.listings for update to anon using (true) with check (true);
create policy "anon delete listings" on public.listings for delete to anon using (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.listings to anon, authenticated;

-- ── photos bucket (public read) ──────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "anon upload photos" on storage.objects;
drop policy if exists "anon read photos" on storage.objects;
drop policy if exists "anon delete photos" on storage.objects;

create policy "anon upload photos" on storage.objects for insert to anon with check (bucket_id = 'photos');
create policy "anon read photos" on storage.objects for select to anon using (bucket_id = 'photos');
create policy "anon delete photos" on storage.objects for delete to anon using (bucket_id = 'photos');
