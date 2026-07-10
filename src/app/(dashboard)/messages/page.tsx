"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, Mail, User, Check, Edit2, Trash2, X, Plus, 
  Send, Bot, Sparkles, Paperclip, MoreVertical, ShieldAlert, 
  UserMinus, VolumeX, Eye, BookOpen, Sliders, ChevronRight, 
  Smile, Share2, CornerUpLeft, Quote, ArrowRight, Bookmark, 
  Users, MessageSquare, AlertCircle, Phone, Video, HelpCircle, 
  FileText, Link as LinkIcon, Info, MessageCircle, BarChart2
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

// Core interface types
interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  interests?: string[];
}

interface Conversation {
  id: string;
  type: "dm" | "group";
  created_at: string;
  updated_at: string;
  // Dynamic fields
  name?: string;
  avatar_url?: string | null;
  description?: string;
  partner?: Profile;
  members?: Profile[];
  unread_count?: number;
  is_pinned?: boolean;
  is_archived?: boolean;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  type: "normal" | "shared_post" | "shared_article" | "shared_track" | "shared_profile" | "ai_insight" | "research_document";
  reference_id?: string | null;
  reply_to_id?: string | null;
  is_edited: boolean;
  created_at: string;
  // UI helpers
  sender_name?: string;
  sender_avatar?: string | null;
  reply_to_message?: {
    content: string;
    sender_name: string;
  } | null;
  attachments?: {
    file_name: string;
    file_url: string;
    file_type: string;
    file_size: number;
  }[];
  reactions?: {
    emoji: string;
    user_ids: string[];
  }[];
  reads?: string[]; // user_ids who read this message
}

export default function MessagesPage() {
  const router = useRouter();
  const { user, profile: authProfile } = useAuth();
  const supabase = createClient();

  // Navigation & UI States
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarTab, setSidebarTab] = useState<"all" | "unread" | "archived" | "groups">("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Composer States
  const [composerText, setComposerText] = useState("");
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null); // messageId or 'composer'

  // Modals
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareType, setShareType] = useState<"post" | "article" | "track" | "profile">("post");
  const [shareAssets, setShareAssets] = useState<any[]>([]);

  // Realtime Presence / Statuses
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ [convId: string]: string[] }>({});
  const typingTimeoutRef = useRef<{ [convId: string]: NodeJS.Timeout }>({});

  // Context & Intelligence States
  const [mutualFollowers, setMutualFollowers] = useState<string[]>([]);
  const [sharedInterests, setSharedInterests] = useState<string[]>([]);
  const [mutualTracks, setMutualTracks] = useState<string[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiSummary, setAiSummary] = useState<string>("");
  const [extractingSummary, setExtractingSummary] = useState(false);
  const [extractedTopics, setExtractedTopics] = useState<{ topic: string; description: string }[]>([]);
  const [loadingIntelligence, setLoadingIntelligence] = useState(false);

  // Layout responsiveness toggles
  const [showIntelligencePanel, setShowIntelligencePanel] = useState(true);
  const [mobileScreenMode, setMobileScreenMode] = useState<"list" | "chat" | "intelligence">("list");

  const messageEndRef = useRef<HTMLDivElement>(null);

  // ────────────────────────────────────────────────────────────────────────
  // 1. DYNAMIC REDIRECT CHECK FROM PROFILE URL (e.g. ?user=...)
  // ────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    
    const handleUrlDirectMessage = async () => {
      const params = new URLSearchParams(window.location.search);
      const targetUser = params.get("user");
      if (!targetUser) return;

      try {
        setLoadingConv(true);
        // Find existing DM with user
        const { data: myConvs } = await supabase
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", user.id);

        const convIds = myConvs?.map(c => c.conversation_id) || [];
        
        let existingConvId = null;
        if (convIds.length > 0) {
          const { data: targetConvs } = await supabase
            .from("conversation_members")
            .select("conversation_id")
            .eq("user_id", targetUser)
            .in("conversation_id", convIds);

          if (targetConvs && targetConvs.length > 0) {
            // Find which conversation is a 'dm'
            const { data: dmConvs } = await supabase
              .from("conversations")
              .select("id")
              .eq("type", "dm")
              .in("id", targetConvs.map(t => t.conversation_id));

            if (dmConvs && dmConvs.length > 0) {
              existingConvId = dmConvs[0].id;
            }
          }
        }

        if (existingConvId) {
          // Select existing
          fetchConversations(existingConvId);
        } else {
          // Create new DM
          const newConvId = window.crypto.randomUUID();
          const { error: newConvErr } = await supabase
            .from("conversations")
            .insert({ id: newConvId, type: "dm" });

          if (newConvErr) throw newConvErr;

          // Add members
          const { error: membersErr } = await supabase.from("conversation_members").insert([
            { conversation_id: newConvId, user_id: user.id, role: "member" },
            { conversation_id: newConvId, user_id: targetUser, role: "member" }
          ]);
          if (membersErr) throw membersErr;

          fetchConversations(newConvId);
        }

        // Clean up URL parameters without refreshing
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (e: any) {
        console.error("Error setting up direct message from profile details:", e.message, e.details, e.hint, e.code, e);
        alert("Failed to initialize direct message: " + (e.message || "Unknown error"));
        fetchConversations();
      }
    };

    handleUrlDirectMessage();
  }, [user]);

  // ────────────────────────────────────────────────────────────────────────
  // 2. FETCH DATA ON MOUNT
  // ────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (user) {
      fetchConversations();
      fetchAllProfiles();
      setupGlobalPresence();
    }
    return () => {
      supabase.removeChannel(supabase.channel("txt-global-presence"));
    };
  }, [user]);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id);
      fetchIntelligence(activeConversation);
      setupConversationRealtime(activeConversation.id);
    }
    return () => {
      if (activeConversation) {
        supabase.removeChannel(supabase.channel(`realtime-chat-${activeConversation.id}`));
      }
    };
  }, [activeConversation]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ────────────────────────────────────────────────────────────────────────
  // 3. CORE SERVICE QUERIES
  // ────────────────────────────────────────────────────────────────────────
  const fetchConversations = async (selectId?: string) => {
    if (!user) return;
    try {
      setLoadingConv(true);
      // Get all my membership records
      const { data: memberships, error: memError } = await supabase
        .from("conversation_members")
        .select("conversation_id, role")
        .eq("user_id", user.id);

      if (memError) throw memError;
      if (!memberships || memberships.length === 0) {
        setConversations([]);
        setLoadingConv(false);
        return;
      }

      const convIds = memberships.map(m => m.conversation_id);

      // Get conversation metadata
      const { data: convData } = await supabase
        .from("conversations")
        .select("*")
        .in("id", convIds)
        .order("updated_at", { ascending: false });

      // Get members details for DMs/groups
      const { data: allMembers } = await supabase
        .from("conversation_members")
        .select("conversation_id, user_id, profiles:profiles!user_id(*)")
        .in("conversation_id", convIds);

      // Get group metadata
      const { data: groupMeta } = await supabase
        .from("group_conversations")
        .select("*")
        .in("conversation_id", convIds);

      const assembled: Conversation[] = (convData || []).map(conv => {
        const membersList = (allMembers || [])
          .filter(m => m.conversation_id === conv.id)
          .map(m => m.profiles as any as Profile)
          .filter(Boolean);

        const groupDetails = (groupMeta || []).find(g => g.conversation_id === conv.id);

        if (conv.type === "dm") {
          const partner = membersList.find(m => m.id !== user.id) || null;
          return {
            ...conv,
            partner,
            name: partner?.full_name || "Unknown User",
            avatar_url: partner?.avatar_url || null,
            members: membersList
          };
        } else {
          return {
            ...conv,
            name: groupDetails?.name || "Unnamed Group",
            avatar_url: groupDetails?.avatar_url || null,
            description: groupDetails?.description || "",
            members: membersList
          };
        }
      });

      setConversations(assembled);

      if (selectId) {
        const found = assembled.find(c => c.id === selectId);
        if (found) {
          setActiveConversation(found);
          setMobileScreenMode("chat");
        }
      } else if (assembled.length > 0 && !activeConversation) {
        setActiveConversation(assembled[0]);
      }
    } catch (e: any) {
      console.error("Error loading conversations list details:", e.message, e.details, e.hint, e.code);
      setDbError(e.message || JSON.stringify(e) || "Database connection error");
    } finally {
      setLoadingConv(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    setLoadingMsg(true);
    try {
      const { data: msgs, error } = await supabase
        .from("messages")
        .select(`
          *,
          attachments:message_attachments(*),
          reactions:message_reactions(*),
          reads:message_reads(*)
        `)
        .eq("conversation_id", convId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Map sender profile metadata from activeConversation members list
      const members = activeConversation?.members || [];
      const senderMap = new Map(members.map(m => [m.id, m]));

      const assembled: Message[] = (msgs || []).map((m: any) => {
        const sender = senderMap.get(m.sender_id);
        
        // Group reactions by emoji
        const reactionMap = new Map<string, string[]>();
        (m.reactions || []).forEach((r: any) => {
          const ids = reactionMap.get(r.emoji) || [];
          reactionMap.set(r.emoji, [...ids, r.user_id]);
        });
        const reactionsArr = Array.from(reactionMap.entries()).map(([emoji, user_ids]) => ({
          emoji,
          user_ids
        }));

        // Read receipts
        const readsArr = (m.reads || []).map((r: any) => r.user_id);

        return {
          ...m,
          sender_name: sender?.full_name || "TXT User",
          sender_avatar: sender?.avatar_url || null,
          reactions: reactionsArr,
          reads: readsArr
        };
      });

      setMessages(assembled);
      
      // Mark active messages as read
      markAllAsRead(convId, assembled);
    } catch (e) {
      console.error("Error fetching messages:", e);
    } finally {
      setLoadingMsg(false);
    }
  };

  const fetchAllProfiles = async () => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url, interests")
        .neq("id", user?.id || "");
      if (data) {
        setAllProfiles(data as Profile[]);
      }
    } catch (e) {
      console.error("Failed to load profiles:", e);
    }
  };

  // ────────────────────────────────────────────────────────────────────────
  // 4. REALTIME PRESENCE & CHAT CHANNELS
  // ────────────────────────────────────────────────────────────────────────
  const setupGlobalPresence = () => {
    if (!user) return;
    
    // Clean up any existing channel listener registration to prevent strict mode sync crash
    const oldChannel = supabase.channel("txt-global-presence");
    supabase.removeChannel(oldChannel);

    const globalChannel = supabase.channel("txt-global-presence");

    globalChannel
      .on("presence", { event: "sync" }, () => {
        const state = globalChannel.presenceState();
        const onlineIds: string[] = [];
        Object.keys(state).forEach(key => {
          const presenceList = state[key] as any[];
          presenceList.forEach(p => {
            if (p.user_id) onlineIds.push(p.user_id);
          });
        });
        setOnlineUsers(Array.from(new Set(onlineIds)));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await globalChannel.track({
            user_id: user.id,
            online_at: new Date().toISOString()
          });
        }
      });
  };

  const setupConversationRealtime = (convId: string) => {
    // Clean up older listeners
    supabase.removeChannel(supabase.channel(`realtime-chat-${convId}`));

    const chatChannel = supabase.channel(`realtime-chat-${convId}`);

    chatChannel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter: `conversation_id=eq.${convId}` },
        async (payload) => {
          if (payload.eventType === "INSERT") {
            const newMsg = payload.new;
            // Get sender name
            const sender = activeConversation?.members?.find(m => m.id === newMsg.sender_id);
            const assembledMsg: Message = {
              ...newMsg,
              sender_name: sender?.full_name || "TXT User",
              sender_avatar: sender?.avatar_url || null,
              attachments: [],
              reactions: [],
              reads: []
            } as any;

            setMessages(prev => {
              if (prev.some(m => m.id === assembledMsg.id)) return prev;
              return [...prev, assembledMsg];
            });

            // Mark as read
            if (user && newMsg.sender_id !== user.id) {
              await supabase
                .from("message_reads")
                .insert({ message_id: newMsg.id, user_id: user.id });
            }
          } 
          
          if (payload.eventType === "UPDATE") {
            const updated = payload.new;
            setMessages(prev => prev.map(m => m.id === updated.id ? { ...m, content: updated.content, is_edited: true } : m));
          }

          if (payload.eventType === "DELETE") {
            const deleted = payload.old;
            setMessages(prev => prev.filter(m => m.id !== deleted.id));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reactions" },
        () => {
          // Re-fetch messages or handle fine-grained reactions sync
          fetchMessages(convId);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reads" },
        () => {
          fetchMessages(convId);
        }
      )
      // Listen to custom Typing Indicators broadcast
      .on("broadcast", { event: "typing" }, (payload: any) => {
        const { userId, typing, typingUser } = payload.payload;
        setTypingUsers(prev => {
          const list = prev[convId] || [];
          if (typing) {
            if (list.includes(typingUser)) return prev;
            return { ...prev, [convId]: [...list, typingUser] };
          } else {
            return { ...prev, [convId]: list.filter(u => u !== typingUser) };
          }
        });
      })
      .subscribe();
  };

  const handleBroadcastTyping = (isTyping: boolean) => {
    if (!activeConversation || !user || !authProfile) return;
    const channel = supabase.channel(`realtime-chat-${activeConversation.id}`);
    
    channel.send({
      type: "broadcast",
      event: "typing",
      payload: {
        userId: user.id,
        typing: isTyping,
        typingUser: authProfile.full_name || "Someone"
      }
    });
  };

  const onComposerChange = (val: string) => {
    setComposerText(val);
    
    // Broadcast typing indicator
    handleBroadcastTyping(true);

    if (activeConversation) {
      if (typingTimeoutRef.current[activeConversation.id]) {
        clearTimeout(typingTimeoutRef.current[activeConversation.id]);
      }
      
      typingTimeoutRef.current[activeConversation.id] = setTimeout(() => {
        handleBroadcastTyping(false);
      }, 1500);
    }
  };

  const markAllAsRead = async (convId: string, msgs: Message[]) => {
    if (!user) return;
    const unreadMsgs = msgs.filter(m => m.sender_id !== user.id && !m.reads?.includes(user.id));
    if (unreadMsgs.length === 0) return;

    try {
      const inserts = unreadMsgs.map(m => ({
        message_id: m.id,
        user_id: user.id
      }));
      await supabase.from("message_reads").insert(inserts);
    } catch (e) {
      console.warn("Could not batch mark as read:", e);
    }
  };

  // ────────────────────────────────────────────────────────────────────────
  // 5. MESSAGE COMPOSER INTERACTIONS (SEND, REPLY, EDIT, REACT, BLOCK)
  // ────────────────────────────────────────────────────────────────────────
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!composerText.trim() || !activeConversation || !user) return;

    try {
      // Broadcast typing finished
      handleBroadcastTyping(false);
      if (typingTimeoutRef.current[activeConversation.id]) {
        clearTimeout(typingTimeoutRef.current[activeConversation.id]);
      }

      if (editingMessage) {
        // Edit Message
        const { error } = await supabase
          .from("messages")
          .update({ content: composerText, is_edited: true, updated_at: new Date().toISOString() })
          .eq("id", editingMessage.id);

        if (error) throw error;
        setEditingMessage(null);
      } else {
        // Send Message
        const msgPayload: any = {
          conversation_id: activeConversation.id,
          sender_id: user.id,
          content: composerText,
          type: "normal"
        };

        if (replyingTo) {
          msgPayload.reply_to_id = replyingTo.id;
        }

        const { error } = await supabase.from("messages").insert(msgPayload);
        if (error) throw error;
        setReplyingTo(null);
      }

      setComposerText("");
    } catch (err) {
      console.error("Failed to process message:", err);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      const { error } = await supabase.from("messages").delete().eq("id", msgId);
      if (error) throw error;
    } catch (e) {
      console.error("Error deleting message:", e);
    }
  };

  const handleToggleReaction = async (msgId: string, emoji: string) => {
    if (!user) return;
    try {
      // Check if already reacted
      const { data: existing } = await supabase
        .from("message_reactions")
        .select("*")
        .eq("message_id", msgId)
        .eq("user_id", user.id)
        .eq("emoji", emoji)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("message_reactions")
          .delete()
          .eq("message_id", msgId)
          .eq("user_id", user.id)
          .eq("emoji", emoji);
      } else {
        await supabase
          .from("message_reactions")
          .insert({
            message_id: msgId,
            user_id: user.id,
            emoji
          });
      }
    } catch (e) {
      console.error("Reaction toggle failed:", e);
    }
  };

  // Group Creation
  const handleCreateGroup = async () => {
    if (!groupName.trim() || !user) return;
    try {
      const newConvId = window.crypto.randomUUID();
      const { error: convErr } = await supabase
        .from("conversations")
        .insert({ id: newConvId, type: "group" });

      if (convErr) throw convErr;

      // Group Metadata
      const { error: metaErr } = await supabase
        .from("group_conversations")
        .insert({
          conversation_id: newConvId,
          name: groupName,
          description: groupDesc,
          created_by: user.id
        });
      if (metaErr) throw metaErr;

      // Members
      const membersToInsert = [
        { conversation_id: newConvId, user_id: user.id, role: "admin" },
        ...selectedGroupMembers.map(uid => ({ conversation_id: newConvId, user_id: uid, role: "member" }))
      ];

      const { error: membersErr } = await supabase.from("conversation_members").insert(membersToInsert);
      if (membersErr) throw membersErr;

      setShowCreateGroup(false);
      setGroupName("");
      setGroupDesc("");
      setSelectedGroupMembers([]);
      fetchConversations(newConvId);
    } catch (e) {
      console.error("Failed to create group chat:", e);
    }
  };

  // Block / Mute Security
  const handleUserAction = async (targetId: string, status: "blocked" | "muted") => {
    if (!user) return;
    try {
      await supabase.from("user_relationships").upsert({
        user_id: user.id,
        target_id: targetId,
        status
      });
      alert(`User has been ${status === 'blocked' ? 'blocked' : 'muted'} successfully.`);
    } catch (e) {
      console.error("Failed to block/mute user:", e);
    }
  };

  // ────────────────────────────────────────────────────────────────────────
  // 6. SOCIAL INTEGRATION: SHARE ASSETS (POSTS, ARTICLES, TRACKS)
  // ────────────────────────────────────────────────────────────────────────
  const openShareModal = async (type: "post" | "article" | "track" | "profile") => {
    setShareType(type);
    setShowShareModal(true);
    setShareAssets([]);

    try {
      let data: any[] | null = [];
      if (type === "post") {
        const { data: posts } = await supabase
          .from("posts")
          .select("id, title, content, profiles:author_id(full_name)")
          .limit(10);
        data = posts || [];
      } else if (type === "article") {
        const { data: articles } = await supabase
          .from("articles")
          .select("id, title, summary")
          .limit(10);
        data = articles || [];
      } else if (type === "track") {
        const { data: tracks } = await supabase
          .from("tracks")
          .select("id, title, description")
          .limit(10);
        data = tracks || [];
      } else if (type === "profile") {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url")
          .neq("id", user?.id || "")
          .limit(10);
        data = profiles || [];
      }
      setShareAssets(data);
    } catch (e) {
      console.error("Failed to load share assets:", e);
    }
  };

  const handleShareAsset = async (asset: any) => {
    if (!activeConversation || !user) return;
    try {
      let content = "";
      let type: Message["type"] = "normal";

      if (shareType === "post") {
        content = `Shared Insight Node: "${asset.title || asset.content.substring(0, 40)}..."`;
        type = "shared_post";
      } else if (shareType === "article") {
        content = `Shared Article: "${asset.title}"`;
        type = "shared_article";
      } else if (shareType === "track") {
        content = `Shared Topic Track: "${asset.title}"`;
        type = "shared_track";
      } else if (shareType === "profile") {
        content = `Shared Scholar Profile: "${asset.full_name} (@${asset.username})"`;
        type = "shared_profile";
      }

      await supabase.from("messages").insert({
        conversation_id: activeConversation.id,
        sender_id: user.id,
        content,
        type,
        reference_id: asset.id
      });

      setShowShareModal(false);
    } catch (e) {
      console.error("Share failed:", e);
    }
  };

  // Attachment Simulation
  const handleAttachMockFile = async () => {
    if (!activeConversation || !user) return;
    try {
      const { data: msg, error: msgErr } = await supabase
        .from("messages")
        .insert({
          conversation_id: activeConversation.id,
          sender_id: user.id,
          content: "Uploaded research attachment",
          type: "research_document"
        })
        .select()
        .single();

      if (msgErr) throw msgErr;

      await supabase
        .from("message_attachments")
        .insert({
          message_id: msg.id,
          file_name: "latency_optimizations_Whitepaper.pdf",
          file_type: "application/pdf",
          file_size: 2450000,
          file_url: "https://example.com/mock_file.pdf"
        });
    } catch (e) {
      console.error("Attachment simulation failed:", e);
    }
  };

  // ────────────────────────────────────────────────────────────────────────
  // 7. CONVERSATION INTELLIGENCE (SHARED INTERESTS, MUTUALS, AI REPLIES)
  // ────────────────────────────────────────────────────────────────────────
  const fetchIntelligence = async (conv: Conversation) => {
    if (!user) return;
    setLoadingIntelligence(true);
    setAiSuggestions([]);
    setAiSummary("");
    setExtractedTopics([]);

    try {
      if (conv.type === "dm" && conv.partner) {
        const partner = conv.partner;
        
        // 1. Shared Interests
        const myInterests = authProfile?.interests || [];
        const partnerInterests = partner.interests || [];
        const shared = myInterests.filter(i => partnerInterests.includes(i));
        setSharedInterests(shared);

        // 2. Mutual Followers
        const { data: myFollowing } = await supabase
          .from("followers")
          .select("following_id")
          .eq("follower_id", user.id)
          .eq("status", "accepted");
          
        const { data: targetFollowers } = await supabase
          .from("followers")
          .select("follower_id")
          .eq("following_id", partner.id)
          .eq("status", "accepted");

        if (myFollowing && targetFollowers) {
          const myFollowingIds = myFollowing.map(f => f.following_id);
          const commonIds = targetFollowers
            .filter((tf: any) => myFollowingIds.includes(tf.follower_id))
            .map((tf: any) => tf.follower_id);

          if (commonIds.length > 0) {
            const { data: commonProfiles } = await supabase
              .from("profiles")
              .select("full_name")
              .in("id", commonIds);
            if (commonProfiles) {
              setMutualFollowers(commonProfiles.map(p => p.full_name));
            }
          } else {
            setMutualFollowers([]);
          }
        }

        // 3. Mutual Tracks
        const { data: myTracks } = await supabase
          .from("track_follows")
          .select("track_id")
          .eq("profile_id", user.id);
        const { data: partnerTracks } = await supabase
          .from("track_follows")
          .select("track_id")
          .eq("profile_id", partner.id);

        if (myTracks && partnerTracks) {
          const myTrackIds = myTracks.map(t => t.track_id);
          const commonTrackIds = partnerTracks
            .filter(t => myTrackIds.includes(t.track_id))
            .map(t => t.track_id);

          if (commonTrackIds.length > 0) {
            const { data: tracksList } = await supabase
              .from("tracks")
              .select("title")
              .in("id", commonTrackIds);
            if (tracksList) {
              setMutualTracks(tracksList.map(t => t.title));
            }
          } else {
            setMutualTracks([]);
          }
        }
      } else {
        // Group Intelligence Placeholder
        setSharedInterests([]);
        setMutualFollowers([]);
        setMutualTracks([]);
      }

      // 4. Fetch AI Suggestions based on last 5 messages in conversation
      const lastMessages = messages.slice(-5);
      if (lastMessages.length > 0) {
        triggerAiSuggestions(lastMessages);
      }
    } catch (e) {
      console.warn("Failed to retrieve intelligence metrics:", e);
    } finally {
      setLoadingIntelligence(false);
    }
  };

  const triggerAiSuggestions = async (msgs: Message[]) => {
    try {
      const response = await fetch("/api/messages/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_suggestions",
          messages: msgs.map(m => ({
            role: m.sender_id === user?.id ? "user" : "model",
            content: m.content,
            sender_name: m.sender_name
          }))
        })
      });
      const data = await response.json();
      if (data.suggestions) {
        setAiSuggestions(data.suggestions);
      }
    } catch (e) {
      console.error("AI Suggestions error:", e);
    }
  };

  const triggerAiSummaryAndTopics = async () => {
    if (messages.length === 0) return;
    setExtractingSummary(true);
    try {
      const msgsPayload = messages.map(m => ({
        role: m.sender_id === user?.id ? "user" : "model",
        content: m.content,
        sender_name: m.sender_name
      }));

      // Get Summary
      const summaryResp = await fetch("/api/messages/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "summarize", messages: msgsPayload })
      });
      const summaryData = await summaryResp.json();
      if (summaryData.summary) {
        setAiSummary(summaryData.summary);
      }

      // Get Topics
      const topicsResp = await fetch("/api/messages/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "extract_topics", messages: msgsPayload })
      });
      const topicsData = await topicsResp.json();
      if (topicsData.topics) {
        setExtractedTopics(topicsData.topics);
      }
    } catch (e) {
      console.error("Failed to generate AI conversation intelligence:", e);
    } finally {
      setExtractingSummary(false);
    }
  };

  // ────────────────────────────────────────────────────────────────────────
  // 8. SIDEBAR RENDER & FILTER LISTS
  // ────────────────────────────────────────────────────────────────────────
  const filteredConversations = conversations.filter(conv => {
    // 1. Tab Filters
    if (sidebarTab === "groups" && conv.type !== "group") return false;
    // (Additional unread & archive filters could match custom logic/database indicators)

    // 2. Search Text
    if (!searchQuery.trim()) return true;
    return conv.name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Assets filtered by search inside composer asset selectors
  const filteredAssets = shareAssets.filter(item => {
    if (!searchTerm.trim()) return true;
    const textToSearch = item.title || item.content || item.full_name || "";
    return textToSearch.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="flex-1 flex h-full overflow-hidden bg-[#0a0c10] text-[#e2e8f0]">
      
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* LEFT COLUMN: CONVERSATION SIDEBAR */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <aside className={`w-full md:w-80 border-r border-[#161b22] bg-[#0a0c10] flex flex-col h-full flex-shrink-0 select-none ${
        mobileScreenMode !== "list" ? "hidden md:flex" : "flex"
      }`}>
        {/* Search & Actions Header */}
        <div className="p-4 space-y-3 border-b border-[#161b22]">
          <div className="flex items-center justify-between">
            <h1 className="text-sm font-black text-white font-mono tracking-tight uppercase">Messages Workspace</h1>
            <button 
              onClick={() => setShowCreateGroup(true)}
              className="p-1.5 rounded-lg border border-[#21262d] bg-[#0e1117] text-blue-500 hover:text-blue-400 hover:border-slate-500 transition-all"
              title="Create group chat"
            >
              <Users className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search chats, people, nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-600 font-sans"
            />
          </div>
        </div>

        {/* Filters Navigation Tab Bar */}
        <div className="flex border-b border-[#161b22] px-2 py-1.5 gap-1.5 bg-[#07090e]">
          {(["all", "unread", "archived", "groups"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setSidebarTab(tab)}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono uppercase transition-all ${
                sidebarTab === tab
                  ? "bg-[#161b22] text-white border border-[#21262d]"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Conversations Listings List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#161b22]/30 scroll-thin">
          {dbError && (
            <div className="p-4 m-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg space-y-2 select-text">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                <AlertCircle className="w-4 h-4 text-red-500" /> Database Error
              </div>
              <p className="leading-relaxed font-sans text-slate-350">
                {dbError.includes("does not exist") 
                  ? "The messaging database tables do not exist. Please run the SQL queries in 'messages_schema.sql' in your Supabase SQL Editor." 
                  : dbError}
              </p>
            </div>
          )}
          {loadingConv ? (
            <div className="p-8 text-center text-xs text-slate-500 font-mono flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-500 animate-spin" /> Synchronizing node links...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 font-sans">
              No conversations indexed in this view.
            </div>
          ) : (
            filteredConversations.map(conv => {
              const isActive = activeConversation?.id === conv.id;
              const isPartnerOnline = conv.type === "dm" && conv.partner && onlineUsers.includes(conv.partner.id);
              const hasUnread = (conv.unread_count || 0) > 0;
              const isTyping = typingUsers[conv.id]?.length > 0;

              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    setActiveConversation(conv);
                    setMobileScreenMode("chat");
                  }}
                  className={`p-4 flex gap-3 cursor-pointer select-none transition-all group ${
                    isActive ? "bg-[#161b22] border-l-2 border-blue-500" : "hover:bg-[#161b22]/40"
                  }`}
                >
                  {/* Avatar + Status Indicator */}
                  <div className="relative flex-shrink-0 select-none">
                    <div className="w-10 h-10 rounded-lg bg-[#0e1117] border border-[#21262d] overflow-hidden flex items-center justify-center font-bold text-xs">
                      {conv.avatar_url ? (
                        <img src={conv.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                      ) : (
                        <span className="text-slate-400 font-mono">
                          {conv.name?.substring(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    {isPartnerOnline && (
                      <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0a0c10] shadow-sm"></span>
                    )}
                  </div>

                  {/* Context Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="block font-bold text-xs text-white truncate group-hover:text-blue-400 transition-colors">
                        {conv.name}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">
                        {new Date(conv.updated_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-1">
                      {isTyping ? (
                        <span className="text-[10px] text-emerald-400 font-mono animate-pulse">Typing...</span>
                      ) : (
                        <span className="block text-[11px] text-slate-500 truncate leading-relaxed max-w-[150px]">
                          {conv.type === "dm" && conv.partner ? `@${conv.partner.username}` : "Group thread"}
                        </span>
                      )}
                      {hasUnread && (
                        <span className="bg-blue-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full font-mono scale-90">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Swipe / Action Hover controls */}
                  <div className="hidden group-hover:flex items-center ml-1">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (conv.partner) handleUserAction(conv.partner.id, "muted");
                      }}
                      className="p-1 text-slate-500 hover:text-yellow-400"
                      title="Mute chat"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* CENTER COLUMN: ACTIVE CHAT SCREEN */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className={`flex-1 flex flex-col h-full bg-[#0a0c10] relative ${
        mobileScreenMode !== "chat" ? "hidden md:flex" : "flex"
      }`}>
        {activeConversation ? (
          <>
            {/* Active Chat Header */}
            <header className="h-16 border-b border-[#161b22] px-4 md:px-6 flex items-center justify-between flex-shrink-0 select-none bg-[#0a0c10]/90 backdrop-blur z-10">
              <div className="flex items-center gap-3 min-w-0">
                <button 
                  onClick={() => setMobileScreenMode("list")}
                  className="md:hidden p-1 text-slate-400 hover:text-white"
                >
                  <ArrowRight className="w-4 h-4 rotate-180" />
                </button>

                {/* Header Avatar */}
                <div className="w-9 h-9 rounded-lg bg-[#0e1117] border border-[#21262d] overflow-hidden flex items-center justify-center font-bold text-xs select-none">
                  {activeConversation.avatar_url ? (
                    <img src={activeConversation.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                  ) : (
                    <span className="text-slate-400 font-mono">{activeConversation.name?.substring(0, 2).toUpperCase()}</span>
                  )}
                </div>

                <div className="min-w-0">
                  <span className="block text-xs font-bold text-white truncate leading-tight">
                    {activeConversation.name}
                  </span>
                  <div className="flex items-center gap-1.5 leading-none mt-1">
                    <span className="text-[10px] text-slate-500 font-mono">
                      {activeConversation.type === "dm" && activeConversation.partner 
                        ? `@${activeConversation.partner.username}` 
                        : `${activeConversation.members?.length || 0} collaborators`}
                    </span>
                    {activeConversation.type === "dm" && activeConversation.partner && onlineUsers.includes(activeConversation.partner.id) && (
                      <span className="flex h-1.5 w-1.5 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 select-none">
                {activeConversation.type === "dm" && activeConversation.partner && (
                  <button 
                    onClick={() => router.push(`/profile?id=${activeConversation.partner?.id}`)}
                    className="px-2.5 py-1 rounded bg-[#161b22] hover:bg-[#161b22]/70 text-[10px] font-bold text-blue-400 tracking-wide uppercase transition-colors"
                  >
                    View Profile
                  </button>
                )}

                <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300" title="Voice call (Future feature)">
                  <Phone className="w-4 h-4" />
                </button>
                <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300" title="Video call (Future feature)">
                  <Video className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setMobileScreenMode("intelligence")}
                  className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
                  title="Toggle Intelligence drawer"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Chat Stream Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-thin">
              {loadingMsg ? (
                <div className="flex items-center justify-center h-full text-xs text-slate-500 font-mono gap-2">
                  <Sparkles className="w-4 h-4 text-blue-500 animate-spin" /> Synchronizing database logs...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-2">
                  <MessageCircle className="w-8 h-8 text-slate-600" />
                  <span className="text-xs font-sans">Start the conversation thread. Share research, nodes or insights below.</span>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  const hasAttachments = msg.attachments && msg.attachments.length > 0;
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 max-w-2xl select-none group relative ${
                        isMe ? "ml-auto flex-row-reverse" : ""
                      }`}
                    >
                      {/* Avatar */}
                      <div className="w-8 h-8 rounded-lg bg-[#0e1117] border border-[#21262d] overflow-hidden flex items-center justify-center text-xs font-bold flex-shrink-0 select-none">
                        {msg.sender_avatar ? (
                          <img src={msg.sender_avatar} className="w-full h-full object-cover" alt="sender avatar" />
                        ) : (
                          <span className="font-mono text-slate-400">{msg.sender_name?.substring(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      {/* Content Bubble Block */}
                      <div className="space-y-1.5 max-w-[85%]">
                        <div className="flex items-center gap-2 select-none">
                          <span className="text-[10px] font-bold text-white leading-none">
                            {msg.sender_name}
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono leading-none">
                            {new Date(msg.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                          </span>
                          {msg.is_edited && (
                            <span className="text-[8px] text-slate-600 font-mono uppercase">Edited</span>
                          )}
                        </div>

                        {/* Direct Reply/Thread Quote header */}
                        {msg.reply_to_id && (
                          <div className="p-2 border-l-2 border-slate-700 bg-[#0e1117]/80 rounded-r text-[10px] text-slate-400 italic">
                            Replying to {msg.reply_to_message?.sender_name || "a message"}: "{msg.reply_to_message?.content.substring(0, 30)}..."
                          </div>
                        )}

                        {/* Rich Asset Shares Renderer */}
                        <div
                          className={`p-3.5 rounded-xl text-[12px] leading-relaxed border font-sans shadow-sm ${
                            isMe
                              ? "bg-blue-600/10 border-blue-500/20 text-blue-100"
                              : "bg-[#0e1117] border-[#21262d] text-slate-300"
                          }`}
                        >
                          {msg.type === "normal" ? (
                            msg.content
                          ) : (
                            <div className="space-y-3 font-sans">
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[9px] font-bold text-blue-400 uppercase tracking-wide">
                                {msg.type.replace("shared_", "")} Asset Card
                              </span>
                              <p className="font-semibold text-white tracking-tight">{msg.content}</p>
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => {
                                    if (msg.type === "shared_profile" && msg.reference_id) {
                                      router.push(`/profile?id=${msg.reference_id}`);
                                    } else {
                                      alert("Navigating to dynamic share node details...");
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded bg-[#161b22] border border-[#21262d] text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 transition-all"
                                >
                                  <Eye className="w-3 h-3 text-blue-400" />
                                  <span>View Node</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Attachments rendering */}
                        {hasAttachments && msg.attachments?.map((att, idx) => (
                          <div key={idx} className="p-3 bg-[#0e1117] border border-[#21262d] rounded-xl flex items-center justify-between max-w-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-5 h-5 text-blue-400 flex-shrink-0" />
                              <div className="min-w-0">
                                <span className="block text-[11px] font-bold text-white truncate">{att.file_name}</span>
                                <span className="block text-[9px] text-slate-500 font-mono uppercase mt-0.5">{(att.file_size / 1000000).toFixed(2)} MB • PDF Document</span>
                              </div>
                            </div>
                            <button 
                              onClick={() => window.open(att.file_url, "_blank")}
                              className="p-1 rounded text-slate-400 hover:text-white"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        ))}

                        {/* Reactions render */}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {msg.reactions.map((react, i) => (
                              <button
                                key={i}
                                onClick={() => handleToggleReaction(msg.id, react.emoji)}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono flex items-center gap-1.5 border transition-all ${
                                  react.user_ids.includes(user?.id || "")
                                    ? "bg-blue-600/10 border-blue-500/30 text-blue-400 font-bold"
                                    : "bg-[#0e1117] border-[#21262d] text-slate-400 hover:border-slate-500"
                                }`}
                              >
                                <span>{react.emoji}</span>
                                <span>{react.user_ids.length}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Message Option Controls (Hover visible) */}
                      <div className={`absolute top-2 flex items-center gap-1 bg-[#0a0c10]/95 border border-[#21262d] p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 ${
                        isMe ? "left-0 -translate-x-full mr-2" : "right-0 translate-x-full ml-2"
                      }`}>
                        <button 
                          onClick={() => setReplyingTo(msg)}
                          className="p-1 hover:bg-[#161b22] text-slate-400 hover:text-white rounded"
                          title="Reply to message"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => {
                            setComposerText(msg.content);
                            setEditingMessage(msg);
                          }}
                          className="p-1 hover:bg-[#161b22] text-slate-400 hover:text-white rounded"
                          title="Edit message"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 hover:bg-[#161b22] text-red-500 hover:text-red-400 rounded"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => setShowEmojiPicker(showEmojiPicker === msg.id ? null : msg.id)}
                          className="p-1 hover:bg-[#161b22] text-yellow-500 hover:text-yellow-400 rounded relative"
                          title="React to message"
                        >
                          <Smile className="w-3.5 h-3.5" />
                          
                          {/* Mini Reaction selector popup */}
                          {showEmojiPicker === msg.id && (
                            <div className="absolute bottom-6 right-0 bg-[#0e1117] border border-[#21262d] p-1.5 rounded-lg flex gap-1.5 shadow-2xl z-50">
                              {["👍", "❤️", "🔥", "✅", "🎓", "💡"].map(em => (
                                <button
                                  key={em}
                                  onClick={() => {
                                    handleToggleReaction(msg.id, em);
                                    setShowEmojiPicker(null);
                                  }}
                                  className="hover:scale-125 transition-transform"
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messageEndRef} />
            </div>

            {/* Bottom composer input controls */}
            <div className="p-4 border-t border-[#161b22] bg-[#0a0c10] flex-shrink-0 select-none">
              
              {/* Reply Reference Pill */}
              {replyingTo && (
                <div className="max-w-3xl mx-auto mb-2 px-3 py-1.5 rounded-lg bg-[#161b22] border border-[#21262d] flex items-center justify-between text-xs animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <Quote className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-slate-400">Replying to <span className="font-bold text-white">{replyingTo.sender_name}</span>: "{replyingTo.content.substring(0, 40)}..."</span>
                  </div>
                  <button onClick={() => setReplyingTo(null)} className="text-slate-500 hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Editing Reference Pill */}
              {editingMessage && (
                <div className="max-w-3xl mx-auto mb-2 px-3 py-1.5 rounded-lg bg-yellow-950/20 border border-yellow-900/30 flex items-center justify-between text-xs animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <Edit2 className="w-3.5 h-3.5 text-yellow-400" />
                    <span className="text-slate-450">Editing message record: "{editingMessage.content.substring(0, 40)}..."</span>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingMessage(null);
                      setComposerText("");
                    }} 
                    className="text-slate-500 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Input Bar Form */}
              <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    required
                    value={composerText}
                    onChange={(e) => onComposerChange(e.target.value)}
                    placeholder={editingMessage ? "Save edit..." : "Share research summaries, ask questions, type a message..."}
                    className="w-full pl-4 pr-24 py-3 text-xs bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650 font-sans"
                  />

                  {/* Actions Drawer Inline (Asset selections) */}
                  <div className="absolute right-2 top-2 flex items-center gap-1 bg-[#0e1117] px-1">
                    <button
                      type="button"
                      onClick={() => openShareModal("post")}
                      className="p-1 hover:bg-[#161b22] text-slate-500 hover:text-blue-400 rounded"
                      title="Share Insight Node"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleAttachMockFile}
                      className="p-1 hover:bg-[#161b22] text-slate-500 hover:text-blue-400 rounded"
                      title="Attach research document"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={triggerAiSummaryAndTopics}
                      className="p-1.5 bg-blue-600/10 border border-blue-500/20 hover:border-blue-500/40 text-blue-400 rounded-lg flex items-center gap-1 transition-all select-none scale-90"
                      title="Run AI assistant summary on chat"
                    >
                      <Bot className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {/* AI Suggested Replies list */}
              {aiSuggestions.length > 0 && (
                <div className="max-w-3xl mx-auto mt-3 flex flex-wrap gap-2 animate-fadeIn select-none">
                  <span className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider mt-1.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-yellow-400" /> AI Suggestions:
                  </span>
                  {aiSuggestions.map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setComposerText(sug)}
                      className="px-3 py-1.5 rounded-lg border border-[#21262d] bg-[#0e1117] hover:border-blue-500 text-[10px] text-slate-350 hover:text-white transition-all max-w-[200px] truncate"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <Mail className="w-10 h-10 text-slate-700 animate-pulse" />
            <h3 className="text-sm font-bold font-mono text-slate-400">Collaborative Messaging node</h3>
            <p className="text-xs text-slate-600">Select a direct message channel or group chat from the sidebar to engage.</p>
          </div>
        )}
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* RIGHT COLUMN: CONVERSATION INTELLIGENCE PANEL */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {activeConversation && (
        <aside className={`w-full md:w-80 border-l border-[#161b22] bg-[#0a0c10] p-5 space-y-6 flex-shrink-0 select-none overflow-y-auto scroll-thin ${
          mobileScreenMode !== "intelligence" ? "hidden lg:block" : "block"
        }`}>
          {/* Header Mobile Control */}
          <div className="flex items-center justify-between border-b border-[#161b22] pb-3">
            <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Conversation Synapse</h2>
            <button 
              onClick={() => setMobileScreenMode("chat")}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loadingIntelligence ? (
            <div className="py-8 text-center text-xs text-slate-500 font-mono flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" /> Evaluating metrics...
            </div>
          ) : (
            <>
              {/* Mutual parameters listing */}
              {activeConversation.type === "dm" && activeConversation.partner ? (
                <div className="space-y-4 font-sans text-xs">
                  
                  {/* Shared Interests */}
                  <div className="space-y-2">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Shared Research Interests</span>
                    {sharedInterests.length === 0 ? (
                      <span className="block text-[11px] text-slate-600 italic">No common interests indexed.</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {sharedInterests.map(i => (
                          <span key={i} className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 font-mono">
                            {i}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mutual Followers */}
                  <div className="space-y-2">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Mutual Followers</span>
                    {mutualFollowers.length === 0 ? (
                      <span className="block text-[11px] text-slate-600 italic">No mutual followers found.</span>
                    ) : (
                      <div className="text-[11px] text-slate-350 leading-relaxed font-mono">
                        {mutualFollowers.slice(0, 3).join(", ")}
                        {mutualFollowers.length > 3 && ` +${mutualFollowers.length - 3} more`}
                      </div>
                    )}
                  </div>

                  {/* Mutual Followed Tracks */}
                  <div className="space-y-2">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Mutual Followed Topic Tracks</span>
                    {mutualTracks.length === 0 ? (
                      <span className="block text-[11px] text-slate-600 italic">No mutual followed tracks.</span>
                    ) : (
                      <div className="space-y-1">
                        {mutualTracks.map(track => (
                          <div key={track} className="p-2 bg-[#0e1117] border border-[#21262d] rounded-lg text-white font-bold flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                            {track}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic">
                  Group threads synchronize intelligence dynamically based on member-wide clusters.
                </div>
              )}

              {/* Research Summary Engine block */}
              <div className="space-y-3 pt-4 border-t border-[#161b22]">
                <div className="flex items-center justify-between">
                  <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Research Synthesizer</span>
                  {extractingSummary && <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-spin" />}
                </div>

                {aiSummary ? (
                  <div className="p-3 bg-blue-950/10 border border-blue-900/20 rounded-xl space-y-2 text-slate-300 leading-relaxed text-[11px]">
                    <h5 className="font-bold text-white text-xs font-serif">Executive Summary</h5>
                    <div className="space-y-1.5 whitespace-pre-line font-sans">{aiSummary}</div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#0e1117] border border-[#21262d] rounded-xl text-center space-y-2 select-none">
                    <Bot className="w-6 h-6 text-blue-500 mx-auto" />
                    <p className="text-[10px] text-slate-500 leading-relaxed font-sans">No summary generated. Click below to analyze research claims discussed in this conversation.</p>
                    <button
                      onClick={triggerAiSummaryAndTopics}
                      disabled={extractingSummary || messages.length === 0}
                      className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1 font-mono uppercase"
                    >
                      <Sparkles className="w-3 h-3 text-yellow-300" /> Synthesize Dialogue
                    </button>
                  </div>
                )}
              </div>

              {/* Topic Knowledge Graph Connections list */}
              {extractedTopics.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-[#161b22]">
                  <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Extracted Topic Synapses</span>
                  <div className="space-y-2 max-h-60 overflow-y-auto scroll-thin">
                    {extractedTopics.map((top, idx) => (
                      <div key={idx} className="p-2.5 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-1.5">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-white">
                          <BarChart2 className="w-3.5 h-3.5 text-purple-400" />
                          <span>{top.topic}</span>
                        </div>
                        <p className="text-[10px] text-slate-450 leading-relaxed font-sans">{top.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </aside>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: CREATE GROUP CHAT */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showCreateGroup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-55 select-none p-4">
          <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl w-full max-w-md p-6 space-y-4 animate-scaleUp shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#161b22] pb-3">
              <h3 className="text-sm font-black text-white font-mono uppercase tracking-wide">Index Collaborative Group</h3>
              <button onClick={() => setShowCreateGroup(false)} className="text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-sans">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono">Group Name</label>
                <input
                  type="text"
                  placeholder="e.g. Artificial Intelligence Research Cluster"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono">Research Description</label>
                <textarea
                  placeholder="Focus topics, scope and objectives of this message group..."
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650 text-xs resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1">Add Scholar Collaborators</label>
                <div className="max-h-40 overflow-y-auto border border-[#21262d] bg-[#0a0c10] rounded-lg divide-y divide-[#161b22]/40 scroll-thin p-1">
                  {allProfiles.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => {
                        setSelectedGroupMembers(prev => 
                          prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]
                        );
                      }}
                      className={`p-2 flex items-center justify-between cursor-pointer rounded transition-colors ${
                        selectedGroupMembers.includes(p.id) ? "bg-blue-600/10" : "hover:bg-[#161b22]/30"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded bg-[#0e1117] border border-[#21262d] overflow-hidden flex items-center justify-center text-[10px]">
                          {p.avatar_url ? (
                            <img src={p.avatar_url} className="w-full h-full object-cover" alt="p avatar" />
                          ) : (
                            <span className="font-mono text-slate-400">{p.full_name.substring(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-white truncate">{p.full_name}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={selectedGroupMembers.includes(p.id)}
                        readOnly
                        className="rounded border-slate-600 text-blue-600 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleCreateGroup}
              disabled={!groupName.trim()}
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition-all disabled:opacity-50 font-mono uppercase tracking-wide"
            >
              Initialize Chat Group
            </button>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: SHARE ASSET (POSTS, ARTICLES, TRACKS, PROFILES) */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-55 select-none p-4">
          <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl w-full max-w-lg p-6 space-y-4 animate-scaleUp shadow-2xl flex flex-col max-h-[85vh]">
            
            <div className="flex justify-between items-center border-b border-[#161b22] pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-black text-white font-mono uppercase tracking-wide">Share Knowledge Node</h3>
              </div>
              <button onClick={() => setShowShareModal(false)} className="text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Type selector tab bar inside modal */}
            <div className="flex border-b border-[#21262d] pb-2 gap-1 select-none">
              {(["post", "article", "track", "profile"] as const).map(type => (
                <button
                  key={type}
                  onClick={() => openShareModal(type)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono uppercase transition-all ${
                    shareType === type
                      ? "bg-blue-600 text-white"
                      : "text-slate-500 hover:text-slate-350"
                  }`}
                >
                  {type}s
                </button>
              ))}
            </div>

            {/* Search items filter inside modal */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder={`Search index for ${shareType}s...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-4 py-1.5 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650 text-xs"
              />
            </div>

            {/* Content selector list */}
            <div className="flex-1 overflow-y-auto space-y-2 scroll-thin pr-1 min-h-[250px]">
              {filteredAssets.length === 0 ? (
                <div className="text-center py-12 text-slate-550 text-xs font-sans">
                  No match found in current index view.
                </div>
              ) : (
                filteredAssets.map(item => {
                  const title = item.title || item.content || item.full_name || "Untitled Node";
                  const subtitle = item.profiles?.full_name || item.username || item.summary || item.description || "";

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleShareAsset(item)}
                      className="p-3 bg-[#0a0c10] hover:bg-[#161b22]/30 border border-[#21262d] rounded-xl flex items-center justify-between cursor-pointer select-none transition-colors group"
                    >
                      <div className="min-w-0 flex-1 pr-4">
                        <span className="block text-xs font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                          {title}
                        </span>
                        <span className="block text-[10px] text-slate-500 truncate mt-0.5 leading-relaxed">
                          {subtitle}
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white" />
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
