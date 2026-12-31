-- ============================================================================
-- One-off Arabic E-Letter Gift Site — Supabase Schema (with Gift Upgrades)
-- Safe to re-run on an existing database (preserves row id = 1).
-- ============================================================================

create table if not exists public.letter (
  id int primary key default 1 check (id = 1),
  recipient_name text not null default 'حبيبتي',
  sender_name text not null default 'محمد',
  letter_text text not null,
  date_label text not null default '١.١.٢٠٢٧',
  cover_photo_url text,
  song_url text,
  song_title text,
  accent_color text not null default '#4A1220',
  updated_at timestamptz not null default now()
);

-- Upgrade columns (idempotent for existing databases)
alter table public.letter add column if not exists relationship_start_date date;
alter table public.letter add column if not exists love_reasons jsonb not null default '[]'::jsonb;
alter table public.letter add column if not exists passcode_enabled boolean not null default false;
alter table public.letter add column if not exists passcode_question text not null default 'متى كان أول لقاء بيننا؟';
alter table public.letter add column if not exists passcode_answer text;
alter table public.letter add column if not exists passcode_hint text;
alter table public.letter add column if not exists memories jsonb not null default '[]'::jsonb;
alter table public.letter add column if not exists closing_message text;

alter table public.letter enable row level security;

drop policy if exists "public can read the letter" on public.letter;
create policy "public can read the letter"
  on public.letter for select using (true);

drop policy if exists "only signed-in owner can update" on public.letter;
create policy "only signed-in owner can update"
  on public.letter for update to authenticated using (true) with check (true);

insert into public.letter (id, letter_text)
values (
  1,
  'إلى حبيبتي،

في أول يوم من هذا العام لم أطلب شيئاً جديداً.
كل ما أريده أن يبقى هذا القلب على حاله،
وأن تكوني أول من يقرأ فرحي وآخر من يعرف تعبي.

كل عام وأنتِ البيت الذي أعود إليه،
والصوت الذي يجعل كل شيء أهون.'
)
on conflict (id) do nothing;

-- ============================================================================
-- Views tracking table (one row per session visit)
-- ============================================================================

create table if not exists public.letter_views (
  id bigint generated always as identity primary key,
  viewed_at timestamptz not null default now(),
  user_agent text
);

alter table public.letter_views enable row level security;

drop policy if exists "anyone can record a letter view" on public.letter_views;
create policy "anyone can record a letter view"
  on public.letter_views for insert with check (true);

drop policy if exists "only signed-in owner can read views" on public.letter_views;
create policy "only signed-in owner can read views"
  on public.letter_views for select to authenticated using (true);

-- ============================================================================
-- Recipient replies table («اكتبي لي ردك»)
-- ============================================================================

create table if not exists public.letter_replies (
  id bigint generated always as identity primary key,
  reply_text text not null check (char_length(reply_text) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.letter_replies enable row level security;

drop policy if exists "anyone can send a reply" on public.letter_replies;
create policy "anyone can send a reply"
  on public.letter_replies for insert with check (true);

drop policy if exists "only signed-in owner can read replies" on public.letter_replies;
create policy "only signed-in owner can read replies"
  on public.letter_replies for select to authenticated using (true);

drop policy if exists "only signed-in owner can delete replies" on public.letter_replies;
create policy "only signed-in owner can delete replies"
  on public.letter_replies for delete to authenticated using (true);

-- ============================================================================
-- Uploaded media table (works directly over PostgreSQL without Storage service key)
-- ============================================================================

create table if not exists public.letter_media (
  id uuid primary key default gen_random_uuid(),
  content_type text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

alter table public.letter_media enable row level security;

drop policy if exists "public read letter media" on public.letter_media;
create policy "public read letter media"
  on public.letter_media for select using (true);

-- ============================================================================
-- Storage bucket 'letter' (public read; authenticated write)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('letter', 'letter', true)
on conflict (id) do update set public = true;

drop policy if exists "public read letter bucket" on storage.objects;
create policy "public read letter bucket"
  on storage.objects for select
  using (bucket_id = 'letter');

drop policy if exists "authenticated insert letter bucket" on storage.objects;
create policy "authenticated insert letter bucket"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'letter');

drop policy if exists "authenticated update letter bucket" on storage.objects;
create policy "authenticated update letter bucket"
  on storage.objects for update to authenticated
  using (bucket_id = 'letter')
  with check (bucket_id = 'letter');

drop policy if exists "authenticated delete letter bucket" on storage.objects;
create policy "authenticated delete letter bucket"
  on storage.objects for delete to authenticated
  using (bucket_id = 'letter');

-- Reload PostgREST schema cache (especially helpful on self-hosted Supabase)
notify pgrst, 'reload schema';
