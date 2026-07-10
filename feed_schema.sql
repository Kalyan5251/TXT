-- ENABLE EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Profiles Table (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  username TEXT UNIQUE,
  avatar_url TEXT,
  bio TEXT,
  location TEXT,
  website TEXT,
  github_url TEXT,
  interests TEXT[] DEFAULT '{}',
  profile_completion INTEGER DEFAULT 40,
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tracks Table (Living Topics)
CREATE TABLE IF NOT EXISTS public.tracks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  summary TEXT, -- AI Generated summary
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Track Follows (Mapping user interests)
CREATE TABLE IF NOT EXISTS public.track_follows (
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id UUID REFERENCES public.tracks(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (profile_id, track_id)
);

-- 4. Posts Table
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('post', 'article', 'note', 'thread', 'image', 'poll', 'link', 'ai_insight', 'track_update')),
  title TEXT,
  content TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'restricted')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'scheduled')),
  scheduled_at TIMESTAMP WITH TIME ZONE,
  comments_disabled BOOLEAN DEFAULT FALSE NOT NULL,
  pinned BOOLEAN DEFAULT FALSE NOT NULL,
  archived BOOLEAN DEFAULT FALSE NOT NULL,
  views_count INTEGER DEFAULT 0 NOT NULL,
  reads_count INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Post Media / Attachments
CREATE TABLE IF NOT EXISTS public.post_media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'document', 'thumbnail')),
  file_name TEXT,
  file_size INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Comments
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Likes
CREATE TABLE IF NOT EXISTS public.likes (
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

-- 8. Bookmarks
CREATE TABLE IF NOT EXISTS public.bookmarks (
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('article', 'track', 'timeline_event')),
  target_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (profile_id, target_type, target_id)
);

-- 9. Polls Table
CREATE TABLE IF NOT EXISTS public.polls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of objects: { id: string, text: string }
  expires_at TIMESTAMP WITH TIME ZONE
);

-- 10. Poll Votes
CREATE TABLE IF NOT EXISTS public.poll_votes (
  poll_id UUID REFERENCES public.polls(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  option_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (poll_id, user_id)
);

-- 11. User Connections (Legacy)
CREATE TABLE IF NOT EXISTS public.user_connections (
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (follower_id, following_id)
);

-- 12. Followers Table (Social Graph System)
CREATE TABLE IF NOT EXISTS public.followers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(follower_id, following_id)
);

-- 13. Notifications Table (Alert Logging)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  notifier_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('follow', 'follow_request', 'follow_accept', 'follow_decline', 'like', 'comment', 'mention')),
  title TEXT NOT NULL,
  content TEXT,
  read BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 14. User Settings Table
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark', 'system')),
  navigation_mode TEXT NOT NULL DEFAULT 'sidebar' CHECK (navigation_mode IN ('sidebar', 'antigravity')),
  animations_enabled BOOLEAN NOT NULL DEFAULT true,
  font_size TEXT NOT NULL DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  layout_density TEXT NOT NULL DEFAULT 'comfortable' CHECK (layout_density IN ('compact', 'comfortable', 'spacious')),
  feed_mode TEXT NOT NULL DEFAULT 'recommended' CHECK (feed_mode IN ('latest', 'trending', 'following', 'recommended')),
  feed_content_types TEXT[] NOT NULL DEFAULT '{"post", "article", "note", "poll", "image", "link"}',
  feed_refresh_mode TEXT NOT NULL DEFAULT 'auto' CHECK (feed_refresh_mode IN ('auto', 'manual')),
  notification_preferences JSONB NOT NULL DEFAULT '{
    "likes": { "email": true, "push": true, "browser": true },
    "comments": { "email": true, "push": true, "browser": true },
    "follows": { "email": true, "push": true, "browser": true },
    "mentions": { "email": true, "push": true, "browser": true },
    "messages": { "email": true, "push": true, "browser": true },
    "ai_updates": { "email": false, "push": true, "browser": true },
    "track_updates": { "email": true, "push": true, "browser": true }
  }'::jsonb,
  privacy_settings JSONB NOT NULL DEFAULT '{
    "profile_visibility": "public",
    "show_email": false,
    "show_location": true,
    "show_activity": true,
    "show_following_list": true
  }'::jsonb,
  ai_preferences JSONB NOT NULL DEFAULT '{
    "summary_style": "standard",
    "personality": "analyst",
    "suggestions_enabled": true,
    "recommendations_enabled": true
  }'::jsonb,
  accessibility_preferences JSONB NOT NULL DEFAULT '{
    "high_contrast": false,
    "keyboard_navigation": false,
    "reduced_motion": false,
    "screen_reader_support": false,
    "text_scaling": "medium"
  }'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security on Core Tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.track_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- 15. RLS Policies Configuration
-- Profiles RLS
DROP POLICY IF EXISTS "Users can manage their own profiles" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
-- Anyone can view profiles (needed for public profile pages)
CREATE POLICY "Profiles are publicly readable" ON public.profiles FOR SELECT USING (true);
-- Only the owner can insert/update/delete their own profile
CREATE POLICY "Users can manage their own profiles" ON public.profiles FOR ALL USING (auth.uid() = id);

-- Tracks RLS
DROP POLICY IF EXISTS "Public tracks are readable by everyone" ON public.tracks;
CREATE POLICY "Public tracks are readable by everyone" ON public.tracks FOR SELECT USING (true);

-- Track Follows RLS
DROP POLICY IF EXISTS "Users can manage their own follows" ON public.track_follows;
CREATE POLICY "Users can manage their own follows" ON public.track_follows FOR ALL USING (auth.uid() = profile_id);

-- Post RLS
DROP POLICY IF EXISTS "Public posts are visible to everyone" ON public.posts;
CREATE POLICY "Public posts are visible to everyone" ON public.posts FOR SELECT USING (visibility = 'public' AND status = 'published' AND NOT archived);

DROP POLICY IF EXISTS "Owners can manage their own posts" ON public.posts;
CREATE POLICY "Owners can manage their own posts" ON public.posts FOR ALL USING (auth.uid() = author_id);

-- Post Media RLS
DROP POLICY IF EXISTS "Public post media visible to everyone" ON public.post_media;
CREATE POLICY "Public post media visible to everyone" ON public.post_media FOR SELECT USING (true);

DROP POLICY IF EXISTS "Owners can upload/manage post media" ON public.post_media;
CREATE POLICY "Owners can upload/manage post media" ON public.post_media FOR ALL USING (
  exists (select 1 from public.posts where id = post_id and author_id = auth.uid())
);

-- Likes RLS
DROP POLICY IF EXISTS "Anyone can view post likes" ON public.likes;
CREATE POLICY "Anyone can view post likes" ON public.likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can like posts" ON public.likes;
CREATE POLICY "Authenticated users can like posts" ON public.likes FOR ALL USING (auth.uid() = user_id);

-- Bookmarks RLS
DROP POLICY IF EXISTS "Users can manage their own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can manage their own bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = profile_id);

-- Comments RLS
DROP POLICY IF EXISTS "Anyone can view comments" ON public.comments;
CREATE POLICY "Anyone can view comments" ON public.comments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage their own comments" ON public.comments;
CREATE POLICY "Users can manage their own comments" ON public.comments FOR ALL USING (auth.uid() = user_id);

-- Poll Votes RLS
DROP POLICY IF EXISTS "Anyone can view votes" ON public.poll_votes;
CREATE POLICY "Anyone can view votes" ON public.poll_votes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can vote" ON public.poll_votes;
CREATE POLICY "Authenticated users can vote" ON public.poll_votes FOR ALL USING (auth.uid() = user_id);

-- Connections RLS (Legacy)
DROP POLICY IF EXISTS "Anyone can see connections" ON public.user_connections;
CREATE POLICY "Anyone can see connections" ON public.user_connections FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage their own follows" ON public.user_connections;
CREATE POLICY "Users can manage their own follows" ON public.user_connections FOR ALL USING (auth.uid() = follower_id);

-- Followers RLS
DROP POLICY IF EXISTS "Anyone can see follow relationships" ON public.followers;
CREATE POLICY "Anyone can see follow relationships" ON public.followers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage their own follows" ON public.followers;
CREATE POLICY "Users can manage their own follows" ON public.followers FOR ALL USING (auth.uid() = follower_id OR auth.uid() = following_id);

-- Notifications RLS
DROP POLICY IF EXISTS "Users can manage their own notifications" ON public.notifications;
-- Recipients can read/update/delete their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own notifications" ON public.notifications 
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own notifications" ON public.notifications 
  FOR DELETE USING (auth.uid() = user_id);
-- Any authenticated user can INSERT a notification (they are the notifier)
CREATE POLICY "Authenticated users can send notifications" ON public.notifications 
  FOR INSERT WITH CHECK (auth.uid() = notifier_id);

-- Settings RLS
DROP POLICY IF EXISTS "Users can manage their own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Settings are publicly readable" ON public.user_settings;
-- Allow reading any user's settings (needed to check privacy_settings.profile_visibility)
CREATE POLICY "Settings are publicly readable" ON public.user_settings FOR SELECT USING (true);
-- Only owner can modify their settings
CREATE POLICY "Users can manage their own settings" ON public.user_settings FOR ALL USING (auth.uid() = user_id);

-- 16. AUTOMATIC PROFILE AND SETTINGS CREATION ON SIGNUP TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  default_username text;
BEGIN
  default_username := split_part(new.email, '@', 1) || '_' || substr(md5(random()::text), 1, 4);
  
  -- Create Profile
  INSERT INTO public.profiles (id, email, full_name, username, avatar_url, profile_completion)
  VALUES (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'TXT User'),
    default_username,
    new.raw_user_meta_data->>'avatar_url',
    40
  );
  
  -- Create default settings
  INSERT INTO public.user_settings (user_id)
  VALUES (new.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to fire on auth.users row creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
