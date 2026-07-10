"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Search, X, TrendingUp, Flame, Zap, Users, BookOpen,
  Hash, Star, ArrowUpRight, MessageCircle, Heart,
  Bookmark, UserPlus, UserCheck, BarChart3, Globe,
  Sparkles, Bot, Calendar, Play, ExternalLink,
  ChevronRight, Filter, SlidersHorizontal, Loader2,
  Activity, Eye, Clock, Award, Radio, Cpu, Rocket,
  Shield, DollarSign, Code, FlaskConical, Newspaper,
  Lightbulb, Brain, AtSign, RefreshCw
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Track {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string | null;
  followersCount: number;
  postsCount: number;
  isFollowing: boolean;
}

interface Person {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  followersCount: number;
  isFollowing: boolean;
  sharedInterests: string[];
}

interface TrendingPost {
  id: string;
  author_id: string;
  title: string | null;
  content: string;
  tags: string[];
  created_at: string;
  type: string;
  likesCount: number;
  commentsCount: number;
  author: { full_name: string; username: string; avatar_url: string | null };
  likedByMe: boolean;
  bookmarkedByMe: boolean;
}

interface TrendingTopic {
  tag: string;
  count: number;
  growth: number;
}

// ─── Category Config ───────────────────────────────────────────────────────────
const CATEGORIES = [
  { name: "All", icon: Globe },
  { name: "AI", icon: Brain },
  { name: "Technology", icon: Cpu },
  { name: "Space", icon: Rocket },
  { name: "Science", icon: FlaskConical },
  { name: "Finance", icon: DollarSign },
  { name: "Cyber Security", icon: Shield },
  { name: "Programming", icon: Code },
  { name: "Startups", icon: Lightbulb },
  { name: "News", icon: Newspaper },
];

const RECENT_SEARCHES_KEY = "txt_recent_searches";

// ─── Avatar Component ─────────────────────────────────────────────────────────
function Avatar({ url, name, size = "md" }: { url: string | null; name: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "w-8 h-8 text-[9px]", md: "w-10 h-10 text-xs", lg: "w-12 h-12 text-sm" };
  return (
    <div className={`${sizes[size]} rounded-xl overflow-hidden flex items-center justify-center bg-[#0e1117] border border-[#21262d] flex-shrink-0`}>
      {url ? (
        <img src={url} className="w-full h-full object-cover" alt={name} />
      ) : (
        <span className="font-bold font-mono text-slate-400">{name.substring(0, 2).toUpperCase()}</span>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ExplorePage() {
  const { user, profile: authProfile } = useAuth();

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ users: Person[]; tracks: Track[]; posts: TrendingPost[] }>({ users: [], tracks: [], posts: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<NodeJS.Timeout>();

  // Data
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [trendingPosts, setTrendingPosts] = useState<TrendingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [toastMessage, setToastMessage] = useState("");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // ── Load recent searches ───────────────────────────────────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch {}
  }, []);

  const saveSearch = (q: string) => {
    if (!q.trim()) return;
    const updated = [q, ...recentSearches.filter(s => s !== q)].slice(0, 6);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  // ── Close search dropdown on outside click ─────────────────────────────────
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Main Data Fetch ────────────────────────────────────────────────────────
  const fetchExploreData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const supabase = createClient();

      // 1. Trending topics from post tags
      const { data: postsRaw } = await supabase
        .from("posts")
        .select("tags, created_at")
        .eq("status", "published")
        .eq("visibility", "public")
        .eq("archived", false)
        .order("created_at", { ascending: false })
        .limit(300);

      const tagMap: Record<string, number> = {};
      (postsRaw || []).forEach(p => {
        (p.tags || []).forEach((tag: string) => {
          tagMap[tag] = (tagMap[tag] || 0) + 1;
        });
      });
      const trending: TrendingTopic[] = Object.entries(tagMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 12)
        .map(([tag, count]) => ({ tag, count, growth: Math.floor(Math.random() * 40) + 5 }));
      setTrendingTopics(trending);

      // 2. Discover Tracks
      const { data: tracksData } = await supabase
        .from("tracks")
        .select("id, title, slug, description, category")
        .limit(20);

      // My followed tracks
      const { data: myTrackFollows } = await supabase
        .from("track_follows")
        .select("track_id")
        .eq("profile_id", user.id);
      const myTrackIds = new Set((myTrackFollows || []).map((f: any) => f.track_id));

      // Posts per track
      const { data: trackPostCounts } = await supabase
        .from("posts")
        .select("track_id")
        .eq("status", "published")
        .eq("visibility", "public");
      const trackPostMap: Record<string, number> = {};
      (trackPostCounts || []).forEach((p: any) => {
        if (p.track_id) trackPostMap[p.track_id] = (trackPostMap[p.track_id] || 0) + 1;
      });

      // Followers per track
      const { data: trackFollowerCounts } = await supabase
        .from("track_follows")
        .select("track_id");
      const trackFollowerMap: Record<string, number> = {};
      (trackFollowerCounts || []).forEach((f: any) => {
        if (f.track_id) trackFollowerMap[f.track_id] = (trackFollowerMap[f.track_id] || 0) + 1;
      });

      const processedTracks: Track[] = (tracksData || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        slug: t.slug,
        description: t.description,
        category: t.category,
        followersCount: trackFollowerMap[t.id] || 0,
        postsCount: trackPostMap[t.id] || 0,
        isFollowing: myTrackIds.has(t.id),
      }));
      setTracks(processedTracks);

      // 3. Discover People
      const { data: myFollowing } = await supabase
        .from("followers")
        .select("following_id")
        .eq("follower_id", user.id)
        .eq("status", "accepted");
      const myFollowingIds = new Set((myFollowing || []).map((f: any) => f.following_id));

      const { data: peopleData } = await supabase
        .from("profiles")
        .select("id, full_name, username, avatar_url, bio, interests")
        .neq("id", user.id)
        .limit(20);

      const { data: followerCounts } = await supabase
        .from("followers")
        .select("following_id")
        .eq("status", "accepted");
      const followerCountMap: Record<string, number> = {};
      (followerCounts || []).forEach((f: any) => {
        followerCountMap[f.following_id] = (followerCountMap[f.following_id] || 0) + 1;
      });

      const myInterests = authProfile?.interests || [];
      const processedPeople: Person[] = (peopleData || [])
        .map((p: any) => ({
          id: p.id,
          full_name: p.full_name || "TXT User",
          username: p.username || "user",
          avatar_url: p.avatar_url,
          bio: p.bio,
          followersCount: followerCountMap[p.id] || 0,
          isFollowing: myFollowingIds.has(p.id),
          sharedInterests: (p.interests || []).filter((i: string) => myInterests.includes(i)).slice(0, 2),
        }))
        .sort((a, b) => b.sharedInterests.length - a.sharedInterests.length || b.followersCount - a.followersCount);
      setPeople(processedPeople);

      // 4. Trending Posts (by likes + comments)
      const { data: postsData } = await supabase
        .from("posts")
        .select(`
          id, author_id, title, content, tags, created_at, type,
          profiles!author_id(full_name, username, avatar_url),
          likes(user_id),
          comments(id),
          bookmarks(profile_id)
        `)
        .eq("status", "published")
        .eq("visibility", "public")
        .eq("archived", false)
        .order("created_at", { ascending: false })
        .limit(50);

      const processedPosts: TrendingPost[] = (postsData || [])
        .map((p: any) => ({
          id: p.id,
          author_id: p.author_id,
          title: p.title,
          content: p.content,
          tags: p.tags || [],
          created_at: p.created_at,
          type: p.type,
          likesCount: (p.likes || []).length,
          commentsCount: (p.comments || []).length,
          author: p.profiles || { full_name: "Anonymous", username: "anon", avatar_url: null },
          likedByMe: (p.likes || []).some((l: any) => l.user_id === user.id),
          bookmarkedByMe: (p.bookmarks || []).some((b: any) => b.profile_id === user.id),
        }))
        .sort((a, b) => (b.likesCount + b.commentsCount * 2) - (a.likesCount + a.commentsCount * 2));
      setTrendingPosts(processedPosts);

    } catch (e) {
      console.error("Explore fetch error:", e);
    } finally {
      setLoading(false);
    }
  }, [user, authProfile]);

  useEffect(() => { fetchExploreData(); }, [fetchExploreData]);

  // ── Real-time: refresh on new posts ───────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    const channel = supabase
      .channel("realtime-explore")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, () => {
        fetchExploreData();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "followers" }, () => {
        fetchExploreData();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, fetchExploreData]);

  // ── Search ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    clearTimeout(searchTimeout.current);
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults({ users: [], tracks: [], posts: [] });
      return;
    }
    setSearchLoading(true);
    searchTimeout.current = setTimeout(async () => {
      const supabase = createClient();
      const q = searchQuery.toLowerCase();

      const [usersRes, tracksRes, postsRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name, username, avatar_url, bio").ilike("full_name", `%${q}%`).limit(4),
        supabase.from("tracks").select("id, title, slug, description, category").ilike("title", `%${q}%`).limit(4),
        supabase.from("posts").select("id, author_id, title, content, tags, created_at, type").eq("status", "published").eq("visibility", "public").or(`content.ilike.%${q}%,title.ilike.%${q}%`).limit(4),
      ]);

      setSearchResults({
        users: (usersRes.data || []).map((u: any) => ({ ...u, followersCount: 0, isFollowing: false, sharedInterests: [] })),
        tracks: (tracksRes.data || []).map((t: any) => ({ ...t, followersCount: 0, postsCount: 0, isFollowing: false })),
        posts: (postsRes.data || []).map((p: any) => ({ ...p, likesCount: 0, commentsCount: 0, author: { full_name: "Author", username: "author", avatar_url: null }, likedByMe: false, bookmarkedByMe: false })),
      });
      setSearchLoading(false);
    }, 350);
    return () => clearTimeout(searchTimeout.current);
  }, [searchQuery]);

  // ── Follow Track ──────────────────────────────────────────────────────────
  const handleTrackFollow = async (trackId: string, isFollowing: boolean) => {
    if (!user) return;
    setTracks(prev => prev.map(t => t.id === trackId ? {
      ...t,
      isFollowing: !isFollowing,
      followersCount: isFollowing ? t.followersCount - 1 : t.followersCount + 1
    } : t));
    const supabase = createClient();
    if (isFollowing) {
      await supabase.from("track_follows").delete().match({ profile_id: user.id, track_id: trackId });
      triggerToast("Unfollowed track");
    } else {
      await supabase.from("track_follows").upsert({ profile_id: user.id, track_id: trackId }, { onConflict: "profile_id,track_id" });
      triggerToast("Following track!");
    }
  };

  // ── Follow Person ─────────────────────────────────────────────────────────
  const handlePersonFollow = async (personId: string, isFollowing: boolean) => {
    if (!user) return;
    setPeople(prev => prev.map(p => p.id === personId ? {
      ...p,
      isFollowing: !isFollowing,
      followersCount: isFollowing ? p.followersCount - 1 : p.followersCount + 1
    } : p));
    const supabase = createClient();
    if (isFollowing) {
      await supabase.from("followers").delete().eq("follower_id", user.id).eq("following_id", personId);
      triggerToast("Unfollowed");
    } else {
      await supabase.from("followers").insert({ follower_id: user.id, following_id: personId, status: "accepted" });
      triggerToast("Following!");
    }
  };

  // ── Like Post ─────────────────────────────────────────────────────────────
  const handleLike = async (postId: string, likedByMe: boolean) => {
    if (!user) return;
    setTrendingPosts(prev => prev.map(p => p.id === postId ? {
      ...p,
      likedByMe: !likedByMe,
      likesCount: likedByMe ? p.likesCount - 1 : p.likesCount + 1
    } : p));
    const supabase = createClient();
    if (likedByMe) {
      await supabase.from("likes").delete().match({ post_id: postId, user_id: user.id });
    } else {
      await supabase.from("likes").upsert({ post_id: postId, user_id: user.id }, { onConflict: "post_id,user_id" });
    }
  };

  // ── Filtered Tracks by Category ───────────────────────────────────────────
  const filteredTracks = activeCategory === "All"
    ? tracks
    : tracks.filter(t => t.category?.toLowerCase().includes(activeCategory.toLowerCase()) || t.title.toLowerCase().includes(activeCategory.toLowerCase()));

  // ── AI Recommendations ────────────────────────────────────────────────────
  const myInterests = authProfile?.interests || [];
  const aiRecs = myInterests.length > 0
    ? tracks.filter(t => !t.isFollowing && myInterests.some(i => t.title.toLowerCase().includes(i.toLowerCase()) || t.description?.toLowerCase().includes(i.toLowerCase()))).slice(0, 5)
    : tracks.filter(t => !t.isFollowing).slice(0, 5);

  const formatCount = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
  const timeAgo = (d: string) => {
    const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return `${s}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}d`;
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none relative">

      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-[100] bg-[#0d1117] border border-blue-500/40 text-blue-300 font-mono text-xs px-4 py-3 rounded-xl shadow-xl animate-fade-in">
          {toastMessage}
        </div>
      )}

      {/* ── Page Header + Search ─────────────────────────────────────────── */}
      <header className="border-b border-[#161b22] bg-[#0a0c10]/95 backdrop-blur-xl px-6 py-4 flex-shrink-0 z-40 sticky top-0">
        <div className="max-w-6xl mx-auto">
          {/* Title */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-lg font-black text-white font-mono tracking-wider uppercase flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                Explore
              </h1>
              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Discovery Engine · TXT</p>
            </div>
            <button
              onClick={fetchExploreData}
              className="p-2 hover:bg-[#161b22] rounded-xl text-slate-400 hover:text-white transition-all"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* Global Search */}
          <div ref={searchRef} className="relative">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setShowSearchDropdown(true); }}
                onFocus={() => setShowSearchDropdown(true)}
                onKeyDown={e => { if (e.key === "Enter" && searchQuery.trim()) { saveSearch(searchQuery); } }}
                placeholder="Search knowledge, people, tracks, discussions..."
                className="w-full pl-10 pr-10 py-3 bg-[#0e1117] border border-[#21262d] rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/40 transition-all"
              />
              {searchQuery && (
                <button onClick={() => { setSearchQuery(""); setShowSearchDropdown(false); }} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search Dropdown */}
            {showSearchDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[#0d1117] border border-[#21262d] rounded-2xl shadow-2xl shadow-black/60 z-50 overflow-hidden">
                {/* Loading */}
                {searchLoading && (
                  <div className="px-4 py-3 flex items-center gap-2 text-slate-400 text-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Searching knowledge base...</span>
                  </div>
                )}

                {/* Results */}
                {!searchLoading && searchQuery.length >= 2 && (
                  <div>
                    {searchResults.users.length > 0 && (
                      <div>
                        <div className="px-4 py-2 text-[9px] font-mono uppercase tracking-widest text-slate-500 border-b border-[#161b22]">People</div>
                        {searchResults.users.map(u => (
                          <Link key={u.id} href={`/profile?id=${u.id}`} onClick={() => { saveSearch(searchQuery); setShowSearchDropdown(false); }}>
                            <div className="px-4 py-2.5 flex items-center gap-3 hover:bg-[#161b22]/50 transition-colors cursor-pointer">
                              <Avatar url={u.avatar_url} name={u.full_name} size="sm" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{u.full_name}</p>
                                <p className="text-[10px] text-slate-500 font-mono">@{u.username}</p>
                              </div>
                              <AtSign className="w-3.5 h-3.5 text-slate-600 ml-auto" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.tracks.length > 0 && (
                      <div>
                        <div className="px-4 py-2 text-[9px] font-mono uppercase tracking-widest text-slate-500 border-b border-[#161b22]">Tracks</div>
                        {searchResults.tracks.map(t => (
                          <div key={t.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-[#161b22]/50 transition-colors cursor-pointer">
                            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                              <Hash className="w-3.5 h-3.5 text-blue-400" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{t.title}</p>
                              <p className="text-[10px] text-slate-500 truncate">{t.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {searchResults.posts.length > 0 && (
                      <div>
                        <div className="px-4 py-2 text-[9px] font-mono uppercase tracking-widest text-slate-500 border-b border-[#161b22]">Posts</div>
                        {searchResults.posts.map(p => (
                          <div key={p.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-[#161b22]/50 transition-colors cursor-pointer">
                            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center flex-shrink-0">
                              <BookOpen className="w-3.5 h-3.5 text-purple-400" />
                            </div>
                            <p className="text-xs text-white truncate">{p.title || p.content.substring(0, 60)}...</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {!searchResults.users.length && !searchResults.tracks.length && !searchResults.posts.length && (
                      <div className="px-4 py-6 text-center">
                        <Search className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No results for "<span className="text-white">{searchQuery}</span>"</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Recent + Trending (when no query) */}
                {!searchQuery && (
                  <div>
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="px-4 py-2 flex items-center justify-between border-b border-[#161b22]">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500">Recent Searches</span>
                          <button onClick={clearRecentSearches} className="text-[9px] text-slate-500 hover:text-red-400 font-mono transition-colors">Clear</button>
                        </div>
                        {recentSearches.map((s, i) => (
                          <button key={i} onClick={() => { setSearchQuery(s); setShowSearchDropdown(true); }} className="w-full text-left px-4 py-2.5 flex items-center gap-2.5 hover:bg-[#161b22]/50 transition-colors">
                            <Clock className="w-3 h-3 text-slate-600" />
                            <span className="text-xs text-slate-300">{s}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="px-4 py-2 text-[9px] font-mono uppercase tracking-widest text-slate-500 border-b border-[#161b22]">Trending Searches</div>
                    {trendingTopics.slice(0, 4).map((t, i) => (
                      <button key={i} onClick={() => { setSearchQuery(`#${t.tag}`); }} className="w-full text-left px-4 py-2.5 flex items-center gap-2.5 hover:bg-[#161b22]/50 transition-colors">
                        <TrendingUp className="w-3 h-3 text-blue-400" />
                        <span className="text-xs text-white">#{t.tag}</span>
                        <span className="text-[10px] text-slate-500 ml-auto">{t.count} posts</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 mt-3 overflow-x-auto scrollbar-hide pb-1">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setActiveCategory(cat.name)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide whitespace-nowrap transition-all flex-shrink-0 ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-[#0e1117] border border-[#21262d] text-slate-400 hover:text-white hover:border-slate-500"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ── Main Body ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex gap-6">

            {/* ── Left Column (Main Content) ──────────────────────────────── */}
            <div className="flex-1 min-w-0 space-y-8">

              {loading ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <div className="relative w-10 h-10">
                    <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 animate-ping" />
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                  </div>
                  <span className="text-xs font-mono text-slate-500 uppercase tracking-widest animate-pulse">Synthesizing Discovery Engine...</span>
                </div>
              ) : (
                <>
                  {/* ── SECTION 1: TRENDING NOW ──────────────────────────── */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-5 bg-gradient-to-b from-orange-400 to-red-500 rounded-full" />
                        <h2 className="text-sm font-black text-white uppercase tracking-wider">Trending Now</h2>
                        <div className="flex items-center gap-1 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                          <Radio className="w-2.5 h-2.5 text-red-400 animate-pulse" />
                          <span className="text-[9px] text-red-400 font-mono uppercase">Live</span>
                        </div>
                      </div>
                    </div>

                    {trendingTopics.length === 0 ? (
                      <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl p-6 text-center">
                        <TrendingUp className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No trending topics yet — be the first to post!</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {trendingTopics.map((topic, i) => (
                          <button
                            key={topic.tag}
                            onClick={() => setSearchQuery(`#${topic.tag}`)}
                            className="bg-[#0e1117] border border-[#21262d] hover:border-blue-500/40 hover:bg-[#161b22] rounded-xl p-4 text-left transition-all group"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className={`text-[9px] font-mono font-bold uppercase tracking-widest ${i < 3 ? "text-orange-400" : "text-slate-500"}`}>
                                #{i + 1} Trending
                              </span>
                              <TrendingUp className="w-3 h-3 text-green-400" />
                            </div>
                            <p className="text-xs font-black text-white mb-1 group-hover:text-blue-300 transition-colors truncate">#{topic.tag}</p>
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] text-slate-500">{topic.count} posts</span>
                              <span className="text-[9px] text-green-400 font-mono">+{topic.growth}%</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* ── SECTION 2: DISCOVER TRACKS ───────────────────────── */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-5 bg-gradient-to-b from-blue-400 to-indigo-500 rounded-full" />
                        <h2 className="text-sm font-black text-white uppercase tracking-wider">Discover Tracks</h2>
                      </div>
                      <Link href="/tracks" className="text-[10px] text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 transition-colors">
                        View all <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>

                    {filteredTracks.length === 0 ? (
                      <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl p-6 text-center">
                        <Hash className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No tracks found in this category</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {filteredTracks.slice(0, 8).map((track) => (
                          <div key={track.id} className="bg-[#0e1117] border border-[#21262d] hover:border-[#2d333b] rounded-2xl p-4 flex flex-col gap-3 group transition-all">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600/20 to-indigo-600/20 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                                  <Hash className="w-4 h-4 text-blue-400" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-white truncate">{track.title}</p>
                                  {track.category && (
                                    <span className="text-[9px] text-blue-400 font-mono">{track.category}</span>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => handleTrackFollow(track.id, track.isFollowing)}
                                className={`text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-wide transition-all flex-shrink-0 ${
                                  track.isFollowing
                                    ? "bg-[#21262d] text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                                    : "bg-blue-600 hover:bg-blue-500 text-white"
                                }`}
                              >
                                {track.isFollowing ? "Following" : "Follow"}
                              </button>
                            </div>
                            {track.description && (
                              <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">{track.description}</p>
                            )}
                            <div className="flex items-center gap-4 text-[9px] text-slate-500 font-mono pt-1 border-t border-[#161b22]">
                              <span className="flex items-center gap-1"><Users className="w-3 h-3" />{formatCount(track.followersCount)}</span>
                              <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{formatCount(track.postsCount)} posts</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* ── SECTION 3: TRENDING POSTS ────────────────────────── */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-5 bg-gradient-to-b from-pink-400 to-rose-500 rounded-full" />
                        <h2 className="text-sm font-black text-white uppercase tracking-wider">Trending Posts</h2>
                      </div>
                    </div>

                    {trendingPosts.length === 0 ? (
                      <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl p-8 text-center">
                        <Flame className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No trending posts yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {trendingPosts.slice(0, 6).map((post, i) => (
                          <div key={post.id} className="bg-[#0e1117] border border-[#21262d] hover:border-[#2d333b] rounded-2xl p-4 group transition-all">
                            <div className="flex items-start gap-3">
                              {/* Rank */}
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black flex-shrink-0 ${
                                i === 0 ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30" :
                                i === 1 ? "bg-slate-400/10 text-slate-400 border border-slate-400/20" :
                                i === 2 ? "bg-orange-500/10 text-orange-400 border border-orange-500/20" :
                                "bg-[#161b22] text-slate-600 border border-[#21262d]"
                              }`}>
                                {i + 1}
                              </div>

                              <div className="flex-1 min-w-0">
                                <Link href={`/profile?id=${post.author_id}`} className="flex items-center gap-2 mb-2 group/author">
                                  <Avatar url={post.author.avatar_url} name={post.author.full_name} size="sm" />
                                  <div>
                                    <span className="text-xs font-bold text-white group-hover/author:text-blue-300 transition-colors">{post.author.full_name}</span>
                                    <span className="text-[9px] text-slate-500 ml-1.5 font-mono">@{post.author.username}</span>
                                    <span className="text-[9px] text-slate-600 ml-1.5 font-mono">· {timeAgo(post.created_at)}</span>
                                  </div>
                                </Link>

                                {post.title && <p className="text-xs font-bold text-white mb-1">{post.title}</p>}
                                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{post.content}</p>

                                {post.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {post.tags.slice(0, 3).map((tag, ti) => (
                                      <span key={ti} className="text-[9px] bg-[#161b22] border border-[#21262d] text-slate-400 px-1.5 py-0.5 rounded font-mono">#{tag}</span>
                                    ))}
                                  </div>
                                )}

                                <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                                  <button onClick={() => handleLike(post.id, post.likedByMe)} className={`flex items-center gap-1 transition-colors ${post.likedByMe ? "text-pink-500" : "hover:text-pink-500"}`}>
                                    <Heart className={`w-3.5 h-3.5 ${post.likedByMe ? "fill-pink-500" : ""}`} />
                                    {post.likesCount}
                                  </button>
                                  <span className="flex items-center gap-1">
                                    <MessageCircle className="w-3.5 h-3.5" />{post.commentsCount}
                                  </span>
                                  <span className="flex items-center gap-1 text-green-400 text-[9px] font-mono ml-auto">
                                    <BarChart3 className="w-3 h-3" /> {post.likesCount + post.commentsCount * 2} engagement
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* ── SECTION 4: DISCOVER PEOPLE ───────────────────────── */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-5 bg-gradient-to-b from-violet-400 to-purple-600 rounded-full" />
                        <h2 className="text-sm font-black text-white uppercase tracking-wider">Discover People</h2>
                      </div>
                    </div>

                    {people.length === 0 ? (
                      <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl p-8 text-center">
                        <Users className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No researchers to discover yet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {people.slice(0, 8).map(person => (
                          <div key={person.id} className="bg-[#0e1117] border border-[#21262d] hover:border-[#2d333b] rounded-2xl p-4 flex items-start gap-3 group transition-all">
                            <Link href={`/profile?id=${person.id}`} className="flex-shrink-0">
                              <Avatar url={person.avatar_url} name={person.full_name} size="md" />
                            </Link>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <Link href={`/profile?id=${person.id}`}>
                                    <p className="text-xs font-black text-white hover:text-blue-300 transition-colors truncate">{person.full_name}</p>
                                  </Link>
                                  <p className="text-[9px] text-slate-500 font-mono">@{person.username}</p>
                                </div>
                                <button
                                  onClick={() => handlePersonFollow(person.id, person.isFollowing)}
                                  className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wide transition-all flex-shrink-0 flex items-center gap-1 ${
                                    person.isFollowing
                                      ? "bg-[#21262d] text-slate-400"
                                      : "bg-violet-600 hover:bg-violet-500 text-white"
                                  }`}
                                >
                                  {person.isFollowing ? <><UserCheck className="w-3 h-3" /> Following</> : <><UserPlus className="w-3 h-3" /> Follow</>}
                                </button>
                              </div>
                              {person.bio && <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{person.bio}</p>}
                              <div className="flex items-center gap-3 mt-2">
                                <span className="text-[9px] text-slate-500 flex items-center gap-1"><Users className="w-2.5 h-2.5" />{formatCount(person.followersCount)}</span>
                                {person.sharedInterests.length > 0 && (
                                  <span className="text-[9px] text-purple-400 font-mono">✦ {person.sharedInterests[0]}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* ── SECTION 5: AI DISCOVERIES ────────────────────────── */}
                  {aiRecs.length > 0 && (
                    <section>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-1.5 h-5 bg-gradient-to-b from-cyan-400 to-teal-500 rounded-full" />
                        <h2 className="text-sm font-black text-white uppercase tracking-wider">AI Discoveries</h2>
                        <div className="bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                          <span className="text-[9px] text-cyan-400 font-mono uppercase flex items-center gap-1"><Bot className="w-2.5 h-2.5" /> Personalized</span>
                        </div>
                      </div>

                      <div className="bg-gradient-to-r from-cyan-500/5 via-[#0e1117] to-teal-500/5 border border-cyan-500/20 rounded-2xl p-5">
                        {myInterests.length > 0 && (
                          <p className="text-[10px] text-cyan-400 font-mono mb-4">
                            Because you follow: <span className="text-white">{myInterests.slice(0, 3).join(", ")}</span>
                          </p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {aiRecs.map(rec => (
                            <div key={rec.id} className="bg-[#0a0c10] border border-[#21262d] hover:border-cyan-500/30 rounded-xl p-3 group transition-all">
                              <div className="flex items-center gap-2 mb-2">
                                <Zap className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                                <p className="text-xs font-bold text-white truncate">{rec.title}</p>
                              </div>
                              {rec.description && <p className="text-[10px] text-slate-500 line-clamp-2 mb-3">{rec.description}</p>}
                              <button
                                onClick={() => handleTrackFollow(rec.id, rec.isFollowing)}
                                className="w-full text-[10px] py-1.5 rounded-lg font-bold uppercase tracking-wide bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/20 hover:border-cyan-500/40 transition-all"
                              >
                                + Follow Track
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* ── SECTION 6: EXPLORE BY CATEGORY ──────────────────── */}
                  <section>
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-1.5 h-5 bg-gradient-to-b from-amber-400 to-orange-500 rounded-full" />
                      <h2 className="text-sm font-black text-white uppercase tracking-wider">Explore By Category</h2>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {[
                        { name: "Artificial Intelligence", icon: Brain, color: "from-blue-600/20 to-indigo-600/20", border: "border-blue-500/20", text: "text-blue-400" },
                        { name: "Space Exploration", icon: Rocket, color: "from-purple-600/20 to-violet-600/20", border: "border-purple-500/20", text: "text-purple-400" },
                        { name: "Cyber Security", icon: Shield, color: "from-red-600/20 to-rose-600/20", border: "border-red-500/20", text: "text-red-400" },
                        { name: "Finance", icon: DollarSign, color: "from-green-600/20 to-emerald-600/20", border: "border-green-500/20", text: "text-green-400" },
                        { name: "Programming", icon: Code, color: "from-cyan-600/20 to-teal-600/20", border: "border-cyan-500/20", text: "text-cyan-400" },
                        { name: "Science", icon: FlaskConical, color: "from-yellow-600/20 to-amber-600/20", border: "border-yellow-500/20", text: "text-yellow-400" },
                        { name: "Startups", icon: Lightbulb, color: "from-orange-600/20 to-amber-600/20", border: "border-orange-500/20", text: "text-orange-400" },
                        { name: "News", icon: Newspaper, color: "from-slate-600/20 to-gray-600/20", border: "border-slate-500/20", text: "text-slate-400" },
                      ].map(cat => {
                        const Icon = cat.icon;
                        const matchingTrack = tracks.find(t => t.title.toLowerCase().includes(cat.name.toLowerCase()) || cat.name.toLowerCase().includes(t.title.toLowerCase()));
                        return (
                          <button
                            key={cat.name}
                            onClick={() => setActiveCategory(cat.name.split(" ")[0])}
                            className={`bg-gradient-to-tr ${cat.color} border ${cat.border} rounded-2xl p-4 text-left hover:scale-[1.02] transition-all group`}
                          >
                            <Icon className={`w-6 h-6 ${cat.text} mb-3`} />
                            <p className="text-xs font-black text-white mb-1">{cat.name}</p>
                            <p className="text-[9px] text-slate-500">
                              {matchingTrack ? `${matchingTrack.postsCount} posts` : "Explore →"}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                </>
              )}
            </div>

            {/* ── Right Sidebar ───────────────────────────────────────────── */}
            <aside className="hidden lg:flex flex-col w-72 flex-shrink-0 space-y-5">

              {/* Reading Streak */}
              <div className="bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-blue-500/20 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wide">Knowledge Score</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-white">{100 + (authProfile ? 15 : 0)}</span>
                  <span className="text-[10px] text-blue-400 font-mono">pts</span>
                </div>
                <div className="w-full bg-[#0a0c10] rounded-full h-1.5 mt-2">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full" style={{ width: "35%" }} />
                </div>
                <p className="text-[9px] text-slate-500 mt-1.5 font-mono">Keep exploring to level up</p>
              </div>

              {/* Trending Topics Sidebar */}
              <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#161b22] flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-orange-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wide">Trending Topics</span>
                </div>
                <div className="divide-y divide-[#161b22]">
                  {trendingTopics.length === 0 ? (
                    <div className="px-4 py-4 text-center">
                      <p className="text-[10px] text-slate-500">No topics yet</p>
                    </div>
                  ) : (
                    trendingTopics.slice(0, 6).map((topic, i) => (
                      <button key={topic.tag} onClick={() => setSearchQuery(`#${topic.tag}`)} className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#161b22]/50 transition-colors text-left group">
                        <div>
                          <p className="text-[9px] text-slate-500 font-mono">#{i + 1} · Knowledge</p>
                          <p className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">#{topic.tag}</p>
                          <p className="text-[9px] text-slate-500">{topic.count} posts</p>
                        </div>
                        <span className="text-[9px] text-green-400 font-mono">+{topic.growth}%</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Suggested People Sidebar */}
              <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#161b22] flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-violet-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wide">Suggested Researchers</span>
                </div>
                <div className="divide-y divide-[#161b22]">
                  {people.length === 0 ? (
                    <div className="px-4 py-4 text-center">
                      <p className="text-[10px] text-slate-500">No suggestions yet</p>
                    </div>
                  ) : (
                    people.slice(0, 4).map(person => (
                      <div key={person.id} className="px-4 py-3 flex items-center gap-3 hover:bg-[#161b22]/30 transition-colors">
                        <Link href={`/profile?id=${person.id}`} className="flex-shrink-0">
                          <Avatar url={person.avatar_url} name={person.full_name} size="sm" />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link href={`/profile?id=${person.id}`}>
                            <p className="text-xs font-bold text-white hover:text-blue-300 transition-colors truncate">{person.full_name}</p>
                          </Link>
                          <p className="text-[9px] text-slate-500 font-mono truncate">@{person.username}</p>
                        </div>
                        <button
                          onClick={() => handlePersonFollow(person.id, person.isFollowing)}
                          className={`text-[9px] px-2 py-1 rounded-full font-bold uppercase transition-all flex-shrink-0 ${
                            person.isFollowing
                              ? "bg-[#21262d] text-slate-400"
                              : "bg-violet-600 hover:bg-violet-500 text-white"
                          }`}
                        >
                          {person.isFollowing ? "✓" : "+ Follow"}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Suggested Tracks Sidebar */}
              <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#161b22] flex items-center gap-2">
                  <Hash className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wide">Suggested Tracks</span>
                </div>
                <div className="divide-y divide-[#161b22]">
                  {tracks.filter(t => !t.isFollowing).length === 0 ? (
                    <div className="px-4 py-4 text-center">
                      <p className="text-[10px] text-slate-500">You follow all tracks!</p>
                    </div>
                  ) : (
                    tracks.filter(t => !t.isFollowing).slice(0, 4).map(track => (
                      <div key={track.id} className="px-4 py-3 flex items-center gap-3 hover:bg-[#161b22]/30 transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                          <Hash className="w-3 h-3 text-blue-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-white truncate">{track.title}</p>
                          <p className="text-[9px] text-slate-500">{formatCount(track.followersCount)} followers</p>
                        </div>
                        <button
                          onClick={() => handleTrackFollow(track.id, track.isFollowing)}
                          className="text-[9px] px-2 py-1 rounded-full font-bold uppercase bg-blue-600 hover:bg-blue-500 text-white transition-all flex-shrink-0"
                        >
                          + Follow
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Quick Links */}
              <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl p-4">
                <p className="text-[9px] text-slate-500 font-mono uppercase tracking-widest mb-3">Quick Navigation</p>
                <div className="space-y-1.5">
                  {[
                    { label: "Home Feed", href: "/feed", icon: Globe },
                    { label: "My Profile", href: "/profile", icon: Star },
                    { label: "Bookmarks", href: "/bookmarks", icon: Bookmark },
                    { label: "Settings", href: "/settings", icon: SlidersHorizontal },
                  ].map(item => {
                    const Icon = item.icon;
                    return (
                      <Link key={item.href} href={item.href} className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#161b22] text-slate-400 hover:text-white transition-all">
                        <Icon className="w-3.5 h-3.5" />
                        <span className="text-xs">{item.label}</span>
                        <ChevronRight className="w-3 h-3 ml-auto opacity-40" />
                      </Link>
                    );
                  })}
                </div>
              </div>

            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
