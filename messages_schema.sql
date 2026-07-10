-- 1. CLEAN UP LEGACY TABLES
DROP TABLE IF EXISTS public.user_relationships CASCADE;
DROP TABLE IF EXISTS public.message_reads CASCADE;
DROP TABLE IF EXISTS public.message_attachments CASCADE;
DROP TABLE IF EXISTS public.message_reactions CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.conversation_members CASCADE;
DROP TABLE IF EXISTS public.group_conversations CASCADE;
DROP TABLE IF EXISTS public.conversations CASCADE;

-- 2. CORE CONVERSATIONS TABLE
CREATE TABLE public.conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('dm', 'group')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. GROUP METADATA TABLE
CREATE TABLE public.group_conversations (
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  avatar_url TEXT,
  description TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. CONVERSATION MEMBERSHIP
CREATE TABLE public.conversation_members (
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (conversation_id, user_id)
);

-- 5. MESSAGES TABLE
CREATE TABLE public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'normal' CHECK (type IN ('normal', 'shared_post', 'shared_article', 'shared_track', 'shared_profile', 'ai_insight', 'research_document')),
  reference_id UUID, -- References post_id, article_id, track_id, profile_id based on message type
  reply_to_id UUID REFERENCES public.messages(id) ON DELETE SET NULL, -- References parent message for threading
  is_edited BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. MESSAGE REACTIONS TABLE
CREATE TABLE public.message_reactions (
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (message_id, user_id, emoji)
);

-- 7. MESSAGE ATTACHMENTS TABLE
CREATE TABLE public.message_attachments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. MESSAGE READ RECEIPTS SYSTEM
CREATE TABLE public.message_reads (
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (message_id, user_id)
);

-- 9. USER BLOCK/MUTE (Security & Privacy Controls)
CREATE TABLE public.user_relationships (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('muted', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (user_id, target_id)
);

-- 10. INDEXES FOR SPEED
CREATE INDEX idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at DESC);
CREATE INDEX idx_conversation_members_user_id ON public.conversation_members(user_id);
CREATE INDEX idx_message_reads_user_id ON public.message_reads(user_id);

-- 11. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_relationships ENABLE ROW LEVEL SECURITY;

-- 12. SECURITY HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION public.is_conversation_member(conv_id UUID, usr_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.conversation_members 
    WHERE conversation_id = conv_id AND user_id = usr_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_conversation_admin(conv_id UUID, usr_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.conversation_members 
    WHERE conversation_id = conv_id AND user_id = usr_id AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. RLS POLICIES

-- Conversations
CREATE POLICY "Users can select conversations they belong to" ON public.conversations
  FOR SELECT USING (public.is_conversation_member(id, auth.uid()));
CREATE POLICY "Users can create conversations" ON public.conversations
  FOR INSERT WITH CHECK (true);

-- Group Conversations
CREATE POLICY "Users can read group conversation metadata" ON public.group_conversations
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Users can create group conversations" ON public.group_conversations
  FOR INSERT WITH CHECK (public.is_conversation_admin(conversation_id, auth.uid()));

-- Conversation Members
CREATE POLICY "Members can select membership listings" ON public.conversation_members
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Members can add others or themselves" ON public.conversation_members
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins or members themselves can remove membership" ON public.conversation_members
  FOR DELETE USING (auth.uid() = user_id OR public.is_conversation_admin(conversation_id, auth.uid()));

-- Messages
CREATE POLICY "Members can select messages" ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Members can insert messages" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Sender can edit or delete their own messages" ON public.messages
  FOR ALL USING (auth.uid() = sender_id);

-- Message Reactions
CREATE POLICY "Members can view reactions" ON public.message_reactions
  FOR SELECT USING (exists (select 1 from public.messages where id = message_id and public.is_conversation_member(conversation_id, auth.uid())));
CREATE POLICY "Members can add reactions" ON public.message_reactions
  FOR INSERT WITH CHECK (auth.uid() = user_id AND exists (select 1 from public.messages where id = message_id and public.is_conversation_member(conversation_id, auth.uid())));
CREATE POLICY "Users can delete their own reactions" ON public.message_reactions
  FOR DELETE USING (auth.uid() = user_id);

-- Message Attachments
CREATE POLICY "Members can view attachments" ON public.message_attachments
  FOR SELECT USING (exists (select 1 from public.messages where id = message_id and public.is_conversation_member(conversation_id, auth.uid())));
CREATE POLICY "Sender can upload attachments" ON public.message_attachments
  FOR INSERT WITH CHECK (exists (select 1 from public.messages where id = message_id and sender_id = auth.uid()));

-- Message Reads
CREATE POLICY "Members can view reads" ON public.message_reads
  FOR SELECT USING (exists (select 1 from public.messages where id = message_id and public.is_conversation_member(conversation_id, auth.uid())));
CREATE POLICY "Users can create/update their own reads" ON public.message_reads
  FOR ALL USING (auth.uid() = user_id);

-- Privacy Controls (Blocks/Mutes)
CREATE POLICY "Users can manage their own relationships" ON public.user_relationships
  FOR ALL USING (auth.uid() = user_id);

-- 14. REALTIME ENABLEMENT
DO $$
BEGIN
  -- Add public.conversations if not exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;

  -- Add public.conversation_members
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'conversation_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_members;
  END IF;

  -- Add public.messages
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  -- Add public.message_reactions
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'message_reactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;
  END IF;

  -- Add public.message_reads
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'message_reads'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reads;
  END IF;

  -- Add public.group_conversations
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_class c ON pr.prrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    JOIN pg_publication p ON pr.prpubid = p.oid
    WHERE p.pubname = 'supabase_realtime'
    AND n.nspname = 'public'
    AND c.relname = 'group_conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_conversations;
  END IF;
END;
$$;
