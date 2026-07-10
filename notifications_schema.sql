-- 1. DROP LEGACY ALERTS TABLE
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.notification_reads CASCADE;
DROP TABLE IF EXISTS public.notification_preferences CASCADE;

-- 2. NOTIFICATIONS TABLE
CREATE TABLE public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- Null for system/AI alerts
  type TEXT NOT NULL CHECK (type IN ('follow', 'like', 'comment', 'share', 'bookmark', 'mention', 'track_update', 'ai_alert', 'system_alert')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  entity_id UUID, -- UUID of post, article, track, profile, comment, etc.
  entity_type TEXT NOT NULL CHECK (entity_type IN ('post', 'article', 'comment', 'track', 'profile', 'message', 'system', 'ai')),
  is_read BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. NOTIFICATION GRANULAR READ LOGS
CREATE TABLE public.notification_reads (
  notification_id UUID REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (notification_id, user_id)
);

-- 4. NOTIFICATION PREFERENCES TABLE
CREATE TABLE public.notification_preferences (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  social_notifications BOOLEAN DEFAULT TRUE NOT NULL,
  content_notifications BOOLEAN DEFAULT TRUE NOT NULL,
  track_notifications BOOLEAN DEFAULT TRUE NOT NULL,
  ai_notifications BOOLEAN DEFAULT TRUE NOT NULL,
  system_notifications BOOLEAN DEFAULT TRUE NOT NULL,
  email_enabled BOOLEAN DEFAULT TRUE NOT NULL,
  push_enabled BOOLEAN DEFAULT TRUE NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. SPEED INDEXES
CREATE INDEX idx_notifications_recipient_id ON public.notifications(recipient_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- 6. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- 7. RLS POLICIES

-- Notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = recipient_id);
CREATE POLICY "Users can update/delete their own notifications" ON public.notifications
  FOR ALL USING (auth.uid() = recipient_id);
CREATE POLICY "Any authenticated user can insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (auth.uid() = actor_id OR actor_id IS NULL);

-- Reads
CREATE POLICY "Users can manage their own notification reads" ON public.notification_reads
  FOR ALL USING (auth.uid() = user_id);

-- Preferences
CREATE POLICY "Users can manage their own notification settings" ON public.notification_preferences
  FOR ALL USING (auth.uid() = user_id);

-- 8. TRIGGER TO AUTO-CREATE DEFAULT PREFERENCES ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (new.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_profile_created_notifications
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_notification_preferences();

-- Insert default preferences for existing profiles
INSERT INTO public.notification_preferences (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

-- 9. REALTIME ENABLEMENT
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'notification_preferences'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notification_preferences;
  END IF;
END;
$$;
