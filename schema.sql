-- ENABLE EXTENSIONS
create extension if not exists vector;

-- 1. Profiles Table (Linked to Supabase Auth)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  username text unique,
  avatar_url text,
  bio text,
  location text,
  website text,
  github_url text,
  interests text[] default '{}',
  profile_completion integer default 40,
  onboarding_completed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Tracks Table (Living Topics)
create table public.tracks (
  id uuid default gen_random_uuid() primary key,
  title text not null unique,
  slug text not null unique,
  description text,
  summary text, -- AI Generated summary
  category text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Track Follows (Mapping user interests)
create table public.track_follows (
  profile_id uuid references public.profiles(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (profile_id, track_id)
);

-- 4. Articles / Sources
create table public.articles (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  source_name text,
  source_url text,
  content text not null, -- Raw text parsed
  summary text, -- AI brief summary
  published_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Article Track Links (Many-to-many relationship)
create table public.article_tracks (
  article_id uuid references public.articles(id) on delete cascade,
  track_id uuid references public.tracks(id) on delete cascade,
  primary key (article_id, track_id)
);

-- 6. Timeline Events
create table public.timeline_events (
  id uuid default gen_random_uuid() primary key,
  track_id uuid references public.tracks(id) on delete cascade,
  title text not null,
  description text not null,
  event_date timestamp with time zone not null,
  source_citations jsonb default '[]'::jsonb, -- Array of source URLs/article IDs
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Bookmarks
create table public.bookmarks (
  profile_id uuid references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('article', 'track', 'timeline_event')),
  target_id uuid not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (profile_id, target_type, target_id)
);

-- 8. AI Conversations & Messages (AI Assistant history)
create table public.conversations (
  id uuid default gen_random_uuid() primary key,
  profile_id uuid references public.profiles(id) on delete cascade,
  title text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  citations jsonb default '[]'::jsonb, -- Provenance citations
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.track_follows enable row level security;
alter table public.bookmarks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.tracks enable row level security;
alter table public.articles enable row level security;
alter table public.article_tracks enable row level security;
alter table public.timeline_events enable row level security;

-- Setup RLS Policies (Allow authenticated reads, profile-owner writes)
create policy "Public tracks are readable by everyone" on public.tracks for select using (true);
create policy "Public articles are readable by everyone" on public.articles for select using (true);
create policy "Timeline events are readable by everyone" on public.timeline_events for select using (true);
create policy "Users can manage their own profiles" on public.profiles for all using (auth.uid() = id);
create policy "Users can manage their own follows" on public.track_follows for all using (auth.uid() = profile_id);
create policy "Users can manage their own bookmarks" on public.bookmarks for all using (auth.uid() = profile_id);
create policy "Users can manage their own conversations" on public.conversations for all using (auth.uid() = profile_id);
create policy "Users can manage their own messages" on public.messages for all using (
  exists (select 1 from public.conversations where id = conversation_id and profile_id = auth.uid())
);

-- AUTOMATIC PROFILE CREATION ON SIGNUP
-- Create a trigger function that handles new user registration
create or replace function public.handle_new_user()
returns trigger as $$
declare
  default_username text;
begin
  default_username := split_part(new.email, '@', 1) || '_' || substr(md5(random()::text), 1, 4);
  insert into public.profiles (id, email, full_name, username, avatar_url, profile_completion)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'TXT User'),
    default_username,
    new.raw_user_meta_data->>'avatar_url',
    40
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to fire on auth.users row creation
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
