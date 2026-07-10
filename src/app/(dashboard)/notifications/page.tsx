"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Bell, Check, Trash2, Archive, Search, Sliders, Settings, 
  UserPlus, UserCheck, Heart, MessageCircle, Share2, Bookmark, 
  Sparkles, AlertTriangle, Shield, RefreshCw, BarChart2, Eye, 
  X, ChevronRight, CheckCircle, Info, ToggleLeft, ToggleRight,
  TrendingUp, Activity, Inbox
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";
import { 
  markNotificationAsRead, 
  markAllNotificationsRead, 
  deleteNotification, 
  getNotificationPreferences, 
  updateNotificationPreferences 
} from "@/lib/supabase/notifications-service";

interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
}

interface Notification {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  type: 'follow' | 'like' | 'comment' | 'share' | 'bookmark' | 'mention' | 'track_update' | 'ai_alert' | 'system_alert';
  title: string;
  message: string;
  entity_id: string | null;
  entity_type: 'post' | 'article' | 'comment' | 'track' | 'profile' | 'message' | 'system' | 'ai';
  is_read: boolean;
  created_at: string;
  // Dynamic joins
  actor?: Profile | null;
}

interface Preferences {
  social_notifications: boolean;
  content_notifications: boolean;
  track_notifications: boolean;
  ai_notifications: boolean;
  system_notifications: boolean;
  email_enabled: boolean;
  push_enabled: boolean;
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();

  // Core list states
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // Search & Filter Category States
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'unread' | 'social' | 'content' | 'tracks' | 'ai' | 'mentions' | 'system' | 'archived' | 'settings'
  >('all');
  const [searchQuery, setSearchQuery] = useState("");

  // Settings & Preferences
  const [prefs, setPrefs] = useState<Preferences>({
    social_notifications: true,
    content_notifications: true,
    track_notifications: true,
    ai_notifications: true,
    system_notifications: true,
    email_enabled: true,
    push_enabled: true
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Mobile UX Drawer states
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);

  // Analytics states
  const [stats, setStats] = useState({
    followersGained: 0,
    newComments: 0,
    newLikes: 0,
    bookmarks: 0,
    mentions: 0,
    aiReports: 0
  });

  // ────────────────────────────────────────────────────────────────────────
  // 1. DATA INITIALIZATION
  // ────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (user) {
      fetchNotifications();
      fetchPreferences();
      setupRealtimeNotifications();
    }
  }, [user]);

  // Recalculate stats whenever notifications list changes
  useEffect(() => {
    calculateAnalytics(notifications);
  }, [notifications]);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      setLoading(true);
      setDbError(null);

      const { data, error } = await supabase
        .from("notifications")
        .select(`
          *,
          actor:profiles!actor_id (
            id,
            full_name,
            username,
            avatar_url
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setNotifications(data as Notification[]);
    } catch (e: any) {
      console.error("Error fetching notifications list:", e.message, e.details, e.hint, e.code);
      setDbError(e.message || "Database connection error");
    } finally {
      setLoading(false);
    }
  };

  const fetchPreferences = async () => {
    if (!user) return;
    const data = await getNotificationPreferences(user.id);
    if (data) {
      setPrefs({
        social_notifications: data.social_notifications,
        content_notifications: data.content_notifications,
        track_notifications: data.track_notifications,
        ai_notifications: data.ai_notifications,
        system_notifications: data.system_notifications,
        email_enabled: data.email_enabled,
        push_enabled: data.push_enabled
      });
    }
  };

  const setupRealtimeNotifications = () => {
    if (!user) return;

    // Clean existing
    supabase.removeChannel(supabase.channel(`realtime-notifications-feed-${user.id}`));

    const channel = supabase.channel(`realtime-notifications-feed-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` },
        () => {
          // Re-fetch all notifications to fetch joined actor profile metadata safely
          fetchNotifications();
        }
      )
      .subscribe();
  };

  const calculateAnalytics = (list: Notification[]) => {
    // Basic counter calculations for right panel insights
    const followers = list.filter(n => n.type === 'follow').length;
    const comments = list.filter(n => n.type === 'comment').length;
    const likes = list.filter(n => n.type === 'like').length;
    const bookmarksCount = list.filter(n => n.type === 'bookmark').length;
    const mentionsCount = list.filter(n => n.type === 'mention').length;
    const reports = list.filter(n => n.type === 'ai_alert').length;

    setStats({
      followersGained: followers,
      newComments: comments,
      newLikes: likes,
      bookmarks: bookmarksCount,
      mentions: mentionsCount,
      aiReports: reports
    });
  };

  // ────────────────────────────────────────────────────────────────────────
  // 2. CORE INTERACTION ACTIONS
  // ────────────────────────────────────────────────────────────────────────
  const handleMarkAsRead = async (notificationId: string) => {
    if (!user) return;
    // Optimistic UI update
    setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n));
    await markNotificationAsRead(notificationId, user.id);
  };

  const handleDelete = async (notificationId: string) => {
    if (!user) return;
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    await deleteNotification(notificationId, user.id);
  };

  const handleBulkMarkRead = async () => {
    if (!user) return;
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    await markAllNotificationsRead(user.id);
  };

  const handleBulkClear = async () => {
    if (!user || !confirm("Clear all notifications permanently?")) return;
    try {
      setNotifications([]);
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("recipient_id", user.id);
      if (error) throw error;
    } catch (e) {
      console.error("Failed to clear notifications:", e);
      fetchNotifications();
    }
  };

  const handleTogglePreference = async (key: keyof Preferences) => {
    if (!user) return;
    setSavingPrefs(true);
    const updatedVal = !prefs[key];
    setPrefs(prev => ({ ...prev, [key]: updatedVal }));

    const updated = await updateNotificationPreferences(user.id, { [key]: updatedVal });
    if (!updated) {
      // Revert if error
      setPrefs(prev => ({ ...prev, [key]: !updatedVal }));
    }
    setSavingPrefs(false);
  };

  // ────────────────────────────────────────────────────────────────────────
  // 3. RENDER FILTERS & SCOPES
  // ────────────────────────────────────────────────────────────────────────
  const filteredNotifications = notifications.filter(notif => {
    // 1. Filter tabs logic
    if (activeFilter === 'unread' && notif.is_read) return false;
    if (activeFilter === 'social' && !['follow', 'like', 'comment', 'mention'].includes(notif.type)) return false;
    if (activeFilter === 'content' && !['share', 'bookmark'].includes(notif.type)) return false;
    if (activeFilter === 'tracks' && notif.type !== 'track_update') return false;
    if (activeFilter === 'ai' && notif.type !== 'ai_alert') return false;
    if (activeFilter === 'mentions' && notif.type !== 'mention') return false;
    if (activeFilter === 'system' && notif.type !== 'system_alert') return false;
    
    // 2. Search Text query filter
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      notif.title.toLowerCase().includes(query) ||
      notif.message.toLowerCase().includes(query) ||
      notif.actor?.full_name?.toLowerCase().includes(query) ||
      notif.actor?.username?.toLowerCase().includes(query)
    );
  });

  // Calculate unread counts by category
  const unreadAll = notifications.filter(n => !n.is_read).length;
  const unreadSocial = notifications.filter(n => !n.is_read && ['follow', 'like', 'comment', 'mention'].includes(n.type)).length;
  const unreadContent = notifications.filter(n => !n.is_read && ['share', 'bookmark'].includes(n.type)).length;
  const unreadTracks = notifications.filter(n => !n.is_read && n.type === 'track_update').length;
  const unreadAi = notifications.filter(n => !n.is_read && n.type === 'ai_alert').length;
  const unreadMentions = notifications.filter(n => !n.is_read && n.type === 'mention').length;
  const unreadSystem = notifications.filter(n => !n.is_read && n.type === 'system_alert').length;

  const readRate = notifications.length > 0 
    ? Math.round(((notifications.length - unreadAll) / notifications.length) * 100) 
    : 100;

  const getNotifIconAndColor = (type: Notification['type']) => {
    switch (type) {
      case "follow":
        return { icon: UserPlus, bg: "bg-blue-600/10 text-blue-400 border-blue-500/20" };
      case "like":
        return { icon: Heart, bg: "bg-rose-600/10 text-rose-450 border-rose-500/20" };
      case "comment":
        return { icon: MessageCircle, bg: "bg-emerald-600/10 text-emerald-400 border-emerald-500/20" };
      case "share":
        return { icon: Share2, bg: "bg-indigo-600/10 text-indigo-400 border-indigo-500/20" };
      case "bookmark":
        return { icon: Bookmark, bg: "bg-cyan-600/10 text-cyan-400 border-cyan-500/20" };
      case "mention":
        return { icon: Bell, bg: "bg-amber-600/10 text-amber-450 border-amber-500/20" };
      case "track_update":
        return { icon: Sliders, bg: "bg-purple-600/10 text-purple-400 border-purple-500/20" };
      case "ai_alert":
        return { icon: Bot, bg: "bg-gradient-to-tr from-purple-500/10 to-indigo-500/10 text-purple-300 border-indigo-500/20 shadow-sm" };
      case "system_alert":
        return { icon: Shield, bg: "bg-slate-800 text-slate-300 border-slate-700" };
    }
  };

  const getActionLink = (notif: Notification) => {
    if (notif.type === 'follow' && notif.actor_id) {
      return `/profile?id=${notif.actor_id}`;
    }
    if (['like', 'comment', 'mention'].includes(notif.type) && notif.entity_id) {
      return `/feed?post=${notif.entity_id}`;
    }
    if (notif.type === 'track_update' && notif.entity_id) {
      return `/explore?track=${notif.entity_id}`;
    }
    return "#";
  };

  return (
    <div className="flex-1 flex h-full overflow-hidden bg-[#0a0c10] text-[#e2e8f0]">
      
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* LEFT COLUMN: FILTERS & CATEGORIES */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <aside className="w-60 border-r border-[#161b22] bg-[#0a0c10] p-4 flex-col justify-between h-full flex-shrink-0 select-none hidden md:flex">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-500" />
            <h1 className="text-sm font-black text-white font-mono tracking-tight uppercase">Activity Center</h1>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'all', label: 'All Activity', count: unreadAll },
              { id: 'unread', label: 'Unread alerts', count: unreadAll },
              { id: 'social', label: 'Social Graph', count: unreadSocial },
              { id: 'content', label: 'My content', count: unreadContent },
              { id: 'tracks', label: 'Followed tracks', count: unreadTracks },
              { id: 'ai', label: 'AI intelligence', count: unreadAi },
              { id: 'mentions', label: 'Mentions', count: unreadMentions },
              { id: 'system', label: 'System alerts', count: unreadSystem }
            ].map(filter => {
              const isActive = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id as any)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                    isActive 
                      ? "bg-[#161b22] text-white" 
                      : "text-slate-450 hover:bg-[#161b22]/40 hover:text-white"
                  }`}
                >
                  <span>{filter.label}</span>
                  {filter.count > 0 && (
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-full ${
                      isActive ? "bg-blue-600 text-white" : "bg-[#161b22] text-slate-400"
                    }`}>
                      {filter.count}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              onClick={() => setActiveFilter('settings')}
              className={`w-full flex items-center justify-start gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeFilter === 'settings' 
                  ? "bg-[#161b22] text-white" 
                  : "text-slate-450 hover:bg-[#161b22]/40 hover:text-white"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Activity Settings</span>
            </button>
          </nav>
        </div>

        {/* Quick controls footer block */}
        <div className="p-3 bg-[#0e1117] border border-[#21262d] rounded-xl flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-blue-500" />
            <span className="font-mono">Unread count: {unreadAll}</span>
          </div>
        </div>
      </aside>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* CENTER COLUMN: NOTIFICATION FEED */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="flex-1 flex flex-col h-full bg-[#0a0c10] overflow-hidden">
        
        {/* Feed Header */}
        <header className="p-4 border-b border-[#161b22] flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0 select-none">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowSettingsDrawer(true)}
              className="md:hidden p-1.5 rounded-lg border border-[#21262d] bg-[#0e1117] text-slate-400 hover:text-white"
              title="Show filters"
            >
              <Sliders className="w-4 h-4" />
            </button>
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search activity log..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650 font-sans"
              />
            </div>
          </div>

          {/* Bulk actions block */}
          {activeFilter !== 'settings' && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleBulkMarkRead}
                disabled={unreadAll === 0}
                className="px-2.5 py-1.5 rounded-lg border border-[#21262d] bg-[#0e1117] hover:border-slate-500 text-[10px] font-bold text-slate-300 hover:text-white transition-all flex items-center gap-1 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark All Read</span>
              </button>
              <button
                onClick={handleBulkClear}
                disabled={notifications.length === 0}
                className="px-2.5 py-1.5 rounded-lg border border-[#21262d] bg-[#0e1117] hover:border-slate-500 text-[10px] font-bold text-slate-350 hover:text-white transition-all flex items-center gap-1 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                <span>Clear All</span>
              </button>
            </div>
          )}
        </header>

        {/* Notifications list feed container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 scroll-thin">
          
          {dbError ? (
            <div className="p-4 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-xl space-y-2 select-text">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Database Connection Error
              </div>
              <p className="leading-relaxed font-sans text-slate-350">
                {dbError.includes("does not exist") 
                  ? "The messaging database tables do not exist. Please run the SQL queries in 'notifications_schema.sql' in your Supabase SQL Editor." 
                  : dbError}
              </p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center h-48 text-xs text-slate-500 font-mono gap-1.5 select-none">
              <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" /> Synchronizing activity indexes...
            </div>
          ) : activeFilter === 'settings' ? (
            // Preferences configurations interface panel
            <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wide">Activity Controls</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">Set which updates propagate into your central feed index.</p>
              </div>

              <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl divide-y divide-[#161b22]/50 overflow-hidden text-xs">
                
                {/* Social Preferences Toggle */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block font-bold text-white leading-tight">Social Network Updates</span>
                    <span className="block text-[11px] text-slate-500 leading-none">Pushes notifications when users follow, like, comment or mention you.</span>
                  </div>
                  <button 
                    onClick={() => handleTogglePreference("social_notifications")}
                    className="text-slate-400 hover:text-white"
                  >
                    {prefs.social_notifications ? <ToggleRight className="w-9 h-9 text-blue-500" /> : <ToggleLeft className="w-9 h-9 text-slate-600" />}
                  </button>
                </div>

                {/* Content Preferences Toggle */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block font-bold text-white leading-tight">Content Performance alerts</span>
                    <span className="block text-[11px] text-slate-500 leading-none">Alerts when your posts are bookmarked, read, or shared.</span>
                  </div>
                  <button 
                    onClick={() => handleTogglePreference("content_notifications")}
                    className="text-slate-400 hover:text-white"
                  >
                    {prefs.content_notifications ? <ToggleRight className="w-9 h-9 text-blue-500" /> : <ToggleLeft className="w-9 h-9 text-slate-600" />}
                  </button>
                </div>

                {/* Tracks Preferences Toggle */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block font-bold text-white leading-tight">Followed Tracks</span>
                    <span className="block text-[11px] text-slate-500 leading-none">Alerts when new insight nodes are published into followed tracks.</span>
                  </div>
                  <button 
                    onClick={() => handleTogglePreference("track_notifications")}
                    className="text-slate-400 hover:text-white"
                  >
                    {prefs.track_notifications ? <ToggleRight className="w-9 h-9 text-blue-500" /> : <ToggleLeft className="w-9 h-9 text-slate-600" />}
                  </button>
                </div>

                {/* AI Preferences Toggle */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block font-bold text-white leading-tight">AI Intelligence briefs</span>
                    <span className="block text-[11px] text-slate-500 leading-none">Pushes summaries, research recommendations, and score updates.</span>
                  </div>
                  <button 
                    onClick={() => handleTogglePreference("ai_notifications")}
                    className="text-slate-400 hover:text-white"
                  >
                    {prefs.ai_notifications ? <ToggleRight className="w-9 h-9 text-blue-500" /> : <ToggleLeft className="w-9 h-9 text-slate-600" />}
                  </button>
                </div>

                {/* System Preferences Toggle */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block font-bold text-white leading-tight">System & Security updates</span>
                    <span className="block text-[11px] text-slate-500 leading-none">Critical security warnings, changes, and profile completions.</span>
                  </div>
                  <button 
                    onClick={() => handleTogglePreference("system_notifications")}
                    className="text-slate-400 hover:text-white"
                  >
                    {prefs.system_notifications ? <ToggleRight className="w-9 h-9 text-blue-500" /> : <ToggleLeft className="w-9 h-9 text-slate-600" />}
                  </button>
                </div>
              </div>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-3 select-none">
              <Inbox className="w-8 h-8 text-slate-700 animate-pulse" />
              <p className="text-xs font-sans">No activity alerts correspond to this filter.</p>
            </div>
          ) : (
            <div className="space-y-3 max-w-3xl mx-auto">
              {filteredNotifications.map((notif) => {
                const conf = getNotifIconAndColor(notif.type);
                const IconComponent = conf.icon;
                
                return (
                  <div
                    key={notif.id}
                    onClick={() => handleMarkAsRead(notif.id)}
                    className={`p-4 border rounded-xl flex gap-4 cursor-pointer select-none transition-all group relative ${
                      notif.is_read
                        ? "bg-[#0e1117]/60 border-[#21262d] text-slate-400"
                        : "bg-blue-600/[0.02] border-blue-500/20 text-white font-semibold shadow-sm shadow-blue-500/[0.01]"
                    }`}
                  >
                    {/* Unread dot indicator */}
                    {!notif.is_read && (
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                    )}

                    {/* Actor Avatar or Category Icon */}
                    <div className="relative flex-shrink-0">
                      {notif.actor ? (
                        <div className="w-9 h-9 rounded-lg bg-[#0e1117] border border-[#21262d] overflow-hidden flex items-center justify-center select-none flex-shrink-0">
                          {notif.actor.avatar_url ? (
                            <img src={notif.actor.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                          ) : (
                            <span className="font-mono text-slate-400 text-xs font-bold">{notif.actor.full_name.substring(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                      ) : (
                        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${conf.bg}`}>
                          <IconComponent className="w-4 h-4" />
                        </div>
                      )}

                      {/* Small inline event icon indicator */}
                      {notif.actor && (
                        <span className={`absolute -bottom-1 -right-1 p-0.5 rounded border border-[#0a0c10] flex items-center justify-center ${conf.bg}`}>
                          <IconComponent className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>

                    {/* Text Blocks */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <span className={`block text-xs truncate leading-tight ${notif.is_read ? "text-slate-350" : "text-white"}`}>
                            {notif.title}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-sans leading-relaxed">
                            {notif.message}
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-550 font-mono flex-shrink-0 mt-0.5">
                          {new Date(notif.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>

                      {/* CTA Buttons */}
                      <div className="flex items-center gap-2 mt-3 select-none">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(getActionLink(notif));
                          }}
                          className="px-2.5 py-1 rounded bg-[#161b22] border border-[#21262d] text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 transition-all select-none scale-95"
                        >
                          <span>Execute Action</span>
                          <ChevronRight className="w-3 h-3 text-slate-500" />
                        </button>

                        {/* Follow Back Action specifically for follows */}
                        {notif.type === 'follow' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/profile?id=${notif.actor_id}`);
                            }}
                            className="px-2.5 py-1 rounded bg-blue-600 text-white text-[10px] font-bold transition-all scale-95"
                          >
                            Follow Back
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Dismiss Button controls on hover */}
                    <div className="hidden group-hover:flex items-center absolute right-3 top-3 bg-[#0a0c10] border border-[#21262d] rounded-lg p-0.5 scale-90">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(notif.id);
                        }}
                        className="p-1 hover:bg-[#161b22] text-slate-500 hover:text-red-400 rounded"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* RIGHT COLUMN: ANALYTICS & ACTIVITY SUMMARY */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <aside className="w-64 border-l border-[#161b22] bg-[#0a0c10] p-5 space-y-6 flex-shrink-0 select-none overflow-y-auto scroll-thin hidden lg:block">
        <div className="flex items-center gap-1.5 border-b border-[#161b22] pb-3">
          <BarChart2 className="w-4 h-4 text-blue-500" />
          <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Synapse Insights</h2>
        </div>

        {/* Analytics Card listing */}
        <div className="space-y-4 font-sans text-xs">
          
          <div className="p-3 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3">
            <span className="block text-[9px] font-bold text-slate-550 uppercase font-mono tracking-wider">Grounded Trends Today</span>
            
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-[#0a0c10] p-2 rounded-lg border border-[#21262d]/60">
                <span className="block text-md font-black text-white">{stats.followersGained}</span>
                <span className="block text-[8px] text-slate-500 font-mono uppercase">Followers</span>
              </div>
              <div className="bg-[#0a0c10] p-2 rounded-lg border border-[#21262d]/60">
                <span className="block text-md font-black text-white">{stats.newLikes}</span>
                <span className="block text-[8px] text-slate-500 font-mono uppercase">New Likes</span>
              </div>
              <div className="bg-[#0a0c10] p-2 rounded-lg border border-[#21262d]/60">
                <span className="block text-md font-black text-white">{stats.newComments}</span>
                <span className="block text-[8px] text-slate-500 font-mono uppercase">Comments</span>
              </div>
              <div className="bg-[#0a0c10] p-2 rounded-lg border border-[#21262d]/60">
                <span className="block text-md font-black text-white">{stats.mentions}</span>
                <span className="block text-[8px] text-slate-500 font-mono uppercase">Mentions</span>
              </div>
            </div>
          </div>

          {/* Performance Rate graphs representation */}
          <div className="space-y-3">
            <span className="block text-[9px] font-bold text-slate-500 uppercase font-mono tracking-wider">Engagement metrics</span>
            
            {/* Read Rate indicator */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-400">Response Rate (Reads)</span>
                <span className="text-white font-bold">{readRate}%</span>
              </div>
              <div className="w-full bg-[#161b22] h-1.5 rounded-full overflow-hidden flex">
                <div className="bg-emerald-500 h-full transition-all duration-550" style={{ width: `${readRate}%` }}></div>
              </div>
            </div>

            {/* AI report index indicator */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-400">AI Intelligence Reports</span>
                <span className="text-white font-bold">{stats.aiReports} available</span>
              </div>
              <div className="w-full bg-[#161b22] h-1.5 rounded-full overflow-hidden flex">
                <div className="bg-purple-500 h-full transition-all duration-550" style={{ width: `${stats.aiReports > 0 ? 100 : 0}%` }}></div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-blue-950/10 border border-blue-900/20 rounded-xl flex gap-2 text-[10px] text-slate-500 leading-normal select-none">
            <Info className="w-4.5 h-4.5 text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="font-sans">TXT categorizes notification streams using knowledge clusters, grouping related track developments and research updates dynamically.</p>
          </div>

        </div>
      </aside>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* DRAWER: MOBILE FILTER SLIDE-IN */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-55 md:hidden select-none">
          <div 
            onClick={() => setShowSettingsDrawer(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <div className="fixed top-0 bottom-0 left-0 bg-[#0e1117] border-r border-[#21262d] w-64 p-5 space-y-5 animate-slideRight">
            <div className="flex justify-between items-center border-b border-[#161b22] pb-3">
              <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">Filter Workspace</span>
              <button onClick={() => setShowSettingsDrawer(false)} className="text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="space-y-1">
              {[
                { id: 'all', label: 'All Activity', count: unreadAll },
                { id: 'unread', label: 'Unread alerts', count: unreadAll },
                { id: 'social', label: 'Social Graph', count: unreadSocial },
                { id: 'content', label: 'My content', count: unreadContent },
                { id: 'tracks', label: 'Followed tracks', count: unreadTracks },
                { id: 'ai', label: 'AI intelligence', count: unreadAi },
                { id: 'mentions', label: 'Mentions', count: unreadMentions },
                { id: 'system', label: 'System alerts', count: unreadSystem }
              ].map(filter => (
                <button
                  key={filter.id}
                  onClick={() => {
                    setActiveFilter(filter.id as any);
                    setShowSettingsDrawer(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                    activeFilter === filter.id 
                      ? "bg-[#161b22] text-white" 
                      : "text-slate-550 hover:bg-[#161b22]/40 hover:text-white"
                  }`}
                >
                  <span>{filter.label}</span>
                  {filter.count > 0 && (
                    <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-full bg-blue-600 text-white">
                      {filter.count}
                    </span>
                  )}
                </button>
              ))}

              <button
                onClick={() => {
                  setActiveFilter('settings');
                  setShowSettingsDrawer(false);
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeFilter === 'settings' 
                    ? "bg-[#161b22] text-white" 
                    : "text-slate-555 hover:bg-[#161b22]/40 hover:text-white"
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Activity Settings</span>
              </button>
            </nav>
          </div>
        </div>
      )}

    </div>
  );
}
