"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Sliders, Eye, RefreshCw, Calendar, MapPin, Link2, 
  ArrowLeft, Check, Edit2, X, Share2, Plus, Search, 
  ArrowUpRight, TrendingUp, BookOpen, Bot, 
  Clock, Shield, Laptop, Trash2, WifiOff, 
  AlertTriangle, CheckCircle, Play,
  Settings as SettingsIcon, Bookmark, Sparkles,
  Home, Activity, Github, UserPlus, UserCheck, Loader2, Users, MessageSquare
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

// Stylized K logo matching user screenshot
const StylizedKLogo = ({ className = "w-full h-full" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="black" />
    <path d="M 33 18 L 47 18 L 47 43 L 68 18 L 81 18 L 53 50 L 81 82 L 68 82 L 47 57 L 47 82 L 33 82 Z" fill="white" fillRule="evenodd" clipRule="evenodd" />
  </svg>
);

// Verified Badge
const VerifiedBadge = ({ className = "w-4 h-4 text-[#1d9bf0]" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.99-3.818-3.99-.48 0-.94.1-1.348.27C14.825 2.515 13.512 1.5 12 1.5s-2.825 1.015-3.422 2.28c-.407-.17-.867-.27-1.348-.27-2.108 0-3.818 1.78-3.818 3.99 0 .495.084.965.238 1.4-1.273.65-2.148 2.02-2.148 3.6 0 1.58.875 2.95 2.148 3.6-.154.435-.238.905-.238 1.4 0 2.21 1.71 3.99 3.818 3.99.48 0 .94-.1 1.348-.27.597 1.265 1.91 2.28 3.422 2.28s2.825-1.015 3.422-2.28c.407.17.867.27 1.348.27 2.108 0 3.818-1.78 3.818-3.99 0-.495-.084-.965-.238-1.4 1.273-.65 2.148-2.02 2.148-3.6zm-12.5 4l-4-4 1.5-1.5 2.5 2.5 6-6 1.5 1.5-7.5 7.5z" />
  </svg>
);

// Mock data structures

const INITIAL_TRACKS = [
  { id: "1", name: "Artificial Intelligence", desc: "Large Language Models routing, Mixture of Experts config, and optimization paradigms.", activity: "12 sources parsed today", followers: "8,240", updated: "2 hours ago", score: 94, followed: true },
  { id: "2", name: "Space Exploration", desc: "Artemis deep space telemetry, SpaceX Starship milestones, and planetary navigation.", activity: "3 papers summarized recently", followers: "4,110", updated: "1 day ago", score: 88, followed: true },
  { id: "3", name: "Electric Vehicles", desc: "Solid-state prototype battery degradation, grid capacity, and drivetrain efficiency.", activity: "Visited track 10 mins ago", followers: "3,290", updated: "5 mins ago", score: 90, followed: true },
  { id: "4", name: "Indian Politics", desc: "Policy directives, coalition structures, infrastructure pipelines, and trade policies.", activity: "1 report added this week", followers: "6,800", updated: "2 days ago", score: 82, followed: true },
  { id: "5", name: "Stock Market", desc: "Macro indicators, quantitative analysis models, and algorithmic hedging formulas.", activity: "No recent updates", followers: "12,050", updated: "4 days ago", score: 78, followed: false }
];

const INITIAL_BOOKMARKS = [
  { id: "b1", title: "MoE Routing Parameters and Gate Optimization", type: "Saved Research", track: "Artificial Intelligence", date: "2 hours ago" },
  { id: "b2", title: "Solid-state Anode Material Degradation Coefficients", type: "Saved Articles", track: "Electric Vehicles", date: "Yesterday" },
  { id: "b3", title: "Starship Flight 5 Telemetry Analysis Summary", type: "Saved Research", track: "Space Exploration", date: "3 days ago" },
  { id: "b4", title: "Quantum Telemetry & Physics Networks Briefing", type: "Saved AI Conversations", track: "Science", date: "Last week" }
];

const READING_HISTORY = [
  { id: "h1", title: "Routing algorithms in sparse Mixture-of-Experts", topic: "Artificial Intelligence", time: "10 mins read", comp: 100, date: "Today" },
  { id: "h2", title: "Prototype testing of 500Wh/kg solid anode battery", topic: "Electric Vehicles", time: "15 mins read", comp: 80, date: "Today" },
  { id: "h3", title: "Artemis III Lunar Ascent Stage thermal modeling", topic: "Space Exploration", time: "25 mins read", comp: 45, date: "Yesterday" },
  { id: "h4", title: "Experimental limits of silicon quantum dot spin states", topic: "Quantum Physics", time: "45 mins read", comp: 10, date: "Last Week" }
];

const ACTIVITY_FEED = [
  { type: "follow", text: "Followed Artificial Intelligence track", time: "2 hours ago", icon: Sliders },
  { type: "bookmark", text: "Bookmarked 'Prototype testing of 500Wh/kg anode battery'", time: "4 hours ago", icon: BookOpen },
  { type: "read", text: "Read 'Routing algorithms in sparse Mixture-of-Experts'", time: "Yesterday", icon: CheckCircle },
  { type: "chat", text: "Asked AI: 'How do routing models handle top-2 gating?'", time: "2 days ago", icon: Bot },
  { type: "session", text: "Started Research Session on 'Semiconductor Supply Chains'", time: "Last week", icon: RefreshCw }
];

const BANNER_STYLES = {
  dark: "bg-gradient-to-tr from-[#131722] via-[#090b10] to-[#1e2330]",
  blue: "bg-gradient-to-r from-[#0f2a4a] via-[#090b10] to-[#1d5e8a]",
  cyber: "bg-gradient-to-tr from-[#25103f] via-[#090b10] to-[#0f3a3a]",
};

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, profile: authProfile, loading: authLoading, refreshProfile } = useAuth();

  // Theme & State selectors
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isOffline, setIsOffline] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Profile data state
  const [profile, setProfile] = useState({
    name: "",
    handle: "",
    bio: "",
    location: "",
    website: "",
    github_url: "",
    avatar_url: "",
    joined: "",
    isVerified: false,
    profile_completion: 0,
    bannerStyle: "dark" as keyof typeof BANNER_STYLES
  });

  const [interests, setInterests] = useState<string[]>([]);
  const [tracks, setTracks] = useState(INITIAL_TRACKS);
  const [bookmarks, setBookmarks] = useState(INITIAL_BOOKMARKS);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    handle: "",
    bio: "",
    location: "",
    website: "",
    github_url: "",
    avatar_url: "",
    bannerStyle: "dark" as keyof typeof BANNER_STYLES
  });

  const [toastMessage, setToastMessage] = useState("");
  const [activeMobileTab, setActiveMobileTab] = useState<"hub" | "library" | "ai" | "system">("hub");

  // Live Statistics States
  const [profileId, setProfileId] = useState<string | null>(null);
  const [followState, setFollowState] = useState<"follow" | "following" | "requested">("follow");
  const [mutualFollowers, setMutualFollowers] = useState<string[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);
  const [profileFollowers, setProfileFollowers] = useState<any[]>([]);
  const [profileFollowing, setProfileFollowing] = useState<any[]>([]);

  const [postsCount, setPostsCount] = useState(0);
  const [articlesCount, setArticlesCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [bookmarksCount, setBookmarksCount] = useState(0);
  const [knowledgeScore, setKnowledgeScore] = useState(100);

  // Content Management Dashboard States
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [contentTab, setContentTab] = useState<"posts" | "articles" | "media" | "bookmarks" | "followers" | "following" | "analytics">("posts");

  const handleUpdatePostField = async (postId: string, field: string, value: any) => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("posts")
        .update({ [field]: value })
        .eq("id", postId);
        
      if (error) throw error;
      triggerToast(`Parameter [${field}] updated.`);
      fetchStats();
    } catch (e) {
      console.error(e);
      triggerToast("Failed to update post parameter.");
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Are you sure you want to delete this post?")) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId);
        
      if (error) throw error;
      triggerToast("Insight node deleted.");
      fetchStats();
    } catch (e) {
      console.error(e);
      triggerToast("Failed to delete node.");
    }
  };

  const fetchStats = async () => {
    if (!profileId || !user) return;
    try {
      const supabase = createClient();
      
      // 1. Get posts & articles count
      const { data: postsData, error: postsError } = await supabase
        .from("posts")
        .select(`
          *,
          post_media(id, media_url, media_type, file_name)
        `)
        .eq("author_id", profileId)
        .order("created_at", { ascending: false });
        
      if (postsError) throw postsError;
        
      if (postsData) {
        const postsOnly = postsData.filter(p => p.type === "post" || p.type === "note" || p.type === "poll");
        const articlesOnly = postsData.filter(p => p.type === "article");
        setPostsCount(postsOnly.length);
        setArticlesCount(articlesOnly.length);
        setUserPosts(postsData);
      }

      // 2. Get followers count
      const { count: followers } = await supabase
        .from("followers")
        .select("*", { count: "exact", head: true })
        .eq("following_id", profileId)
        .eq("status", "accepted");
      setFollowersCount(followers || 0);

      // 3. Get following count
      const { count: following } = await supabase
        .from("followers")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", profileId)
        .eq("status", "accepted");
      setFollowingCount(following || 0);

      // 4. Get bookmarks count
      const { count: bms } = await supabase
        .from("bookmarks")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profileId);
      setBookmarksCount(bms || 0);

      // 5. Calculate Knowledge Score
      const pCount = postsData ? postsData.filter(p => p.status === "published").length : 0;
      const fCount = followers || 0;
      setKnowledgeScore(100 + (pCount * 15) + (fCount * 10));
      
    } catch (e) {
      console.error("Error fetching stats:", e);
    }
  };

  // Settings states
  const [aiSettings, setAiSettings] = useState({ model: "GPT-4o", summarizeDefault: true, depth: "deep" });
  const [navModePreference, setNavModePreference] = useState<"sidebar" | "antigravity">("sidebar");

  const fetchNavModePreference = async () => {
    if (!user) return;
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("user_settings")
        .select("navigation_mode")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data && data.navigation_mode) {
        setNavModePreference(data.navigation_mode as any);
      }
    } catch (e) {}
  };

  const handleSaveNavPreference = async (mode: "sidebar" | "antigravity") => {
    if (!user) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("user_settings")
        .upsert({ user_id: user.id, navigation_mode: mode })
        .select();
      if (error) throw error;
      setNavModePreference(mode);
      triggerToast(`Navigation set to ${mode === "sidebar" ? "Classic Sidebar" : "Anti-Gravity"}`);
    } catch (e) {
      triggerToast("Failed to save navigation preference");
    }
  };
  const [toggles, setToggles] = useState({ "2fa": true, googleAuth: true, loginAlerts: true });

  // Bookmark states
  const [bookmarkSearch, setBookmarkSearch] = useState("");
  const [bookmarkFilter, setBookmarkFilter] = useState("All");
  const [bookmarkSort, setBookmarkSort] = useState("Date");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // 1. Resolve active profile ID on mount/URL change
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get("id");
      setProfileId(queryId || user?.id || null);
    }
  }, [user, router]);

  // 2. Fetch specific profile details and stats when profileId changes
  useEffect(() => {
    if (!profileId || !user) return;
    
    const loadProfileData = async () => {
      try {
        const supabase = createClient();
        
        // Fetch target profile metadata
        const { data: targetProfile, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", profileId)
          .single();

        if (error) throw error;
        
        if (targetProfile) {
          setProfile({
            name: targetProfile.full_name || "TXT User",
            handle: targetProfile.username || targetProfile.email.split("@")[0],
            bio: targetProfile.bio || "student & researcher",
            location: targetProfile.location || "",
            website: targetProfile.website || "",
            github_url: targetProfile.github_url || "",
            avatar_url: targetProfile.avatar_url || "",
            joined: "Joined " + new Date(targetProfile.created_at || Date.now()).toLocaleDateString("en-US", { month: "long", year: "numeric" }),
            isVerified: false,
            profile_completion: targetProfile.profile_completion || 40,
            bannerStyle: "dark"
          });
          setInterests(targetProfile.interests || []);
        }

        // Fetch follow status relative to viewer
        if (profileId !== user.id) {
          const { data: followRel } = await supabase
            .from("followers")
            .select("status")
            .eq("follower_id", user.id)
            .eq("following_id", profileId)
            .maybeSingle();

          if (followRel) {
            setFollowState(followRel.status === "pending" ? "requested" : "following");
          } else {
            setFollowState("follow");
          }
        }

        // Fetch mutual connections
        const { data: myFollowing } = await supabase
          .from("followers")
          .select("following_id")
          .eq("follower_id", user.id)
          .eq("status", "accepted");
          
        const { data: targetFollowers } = await supabase
          .from("followers")
          .select("follower_id")
          .eq("following_id", profileId)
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

        // Fetch suggested users (People You May Know)
        const { data: usersList } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url, interests")
          .neq("id", user.id)
          .limit(5);

        if (usersList) {
          setSuggestedUsers(usersList);
        }

        // Fetch inline followers list
        const { data: followersRows } = await supabase
          .from("followers")
          .select("follower:profiles!follower_id(id, full_name, username, avatar_url, bio)")
          .eq("following_id", profileId)
          .eq("status", "accepted");
        if (followersRows) {
          setProfileFollowers(followersRows.map((r: any) => r.follower).filter(Boolean));
        }

        // Fetch inline following list
        const { data: followingRows } = await supabase
          .from("followers")
          .select("following:profiles!following_id(id, full_name, username, avatar_url, bio)")
          .eq("follower_id", profileId)
          .eq("status", "accepted");
        if (followingRows) {
          setProfileFollowing(followingRows.map((r: any) => r.following).filter(Boolean));
        }

        fetchStats();
        fetchNavModePreference();
      } catch (e) {
        console.warn("Failed to load dynamic profile details:", e);
      }
    };

    loadProfileData();
  }, [profileId, user]);

  const handleFollowProfile = async () => {
    if (!user || !profileId) return;
    const supabase = createClient();

    // ── UNFOLLOW ─────────────────────────────────────────────────
    if (followState === "following" || followState === "requested") {
      const prevState = followState;
      const prevCount = followersCount;
      // Optimistic
      setFollowState("follow");
      setFollowersCount(c => Math.max(0, c - 1));

      const { error } = await supabase
        .from("followers")
        .delete()
        .eq("follower_id", user.id)
        .eq("following_id", profileId);

      if (error) {
        console.error("[Unfollow error] code:", error.code, "msg:", error.message, "details:", error.details, "hint:", error.hint);
        // Roll back
        setFollowState(prevState);
        setFollowersCount(prevCount);
        triggerToast(`Unfollow failed: ${error.message || error.code || "Unknown"}`);
        return;
      }
      triggerToast("Unfollowed researcher");
      return;
    }

    // ── FOLLOW ────────────────────────────────────────────────────
    // Check if already following (prevent duplicate)
    const { data: existing } = await supabase
      .from("followers")
      .select("id, status")
      .eq("follower_id", user.id)
      .eq("following_id", profileId)
      .maybeSingle();

    if (existing) {
      // Already in DB — just update UI state
      setFollowState(existing.status === "pending" ? "requested" : "following");
      triggerToast("Already following this researcher");
      return;
    }

    // Check target privacy settings
    const { data: targetSettings } = await supabase
      .from("user_settings")
      .select("privacy_settings")
      .eq("user_id", profileId)
      .maybeSingle();

    const isPrivate = targetSettings?.privacy_settings?.profile_visibility === "private";
    const statusVal = isPrivate ? "pending" : "accepted";

    // Optimistic update
    setFollowState(isPrivate ? "requested" : "following");
    if (!isPrivate) setFollowersCount(c => c + 1);

    const { error: insertError } = await supabase
      .from("followers")
      .insert({ follower_id: user.id, following_id: profileId, status: statusVal });

    if (insertError) {
      console.error(
        "[Follow INSERT error]",
        "code:", insertError.code,
        "message:", insertError.message,
        "details:", insertError.details,
        "hint:", insertError.hint,
        "full:", JSON.stringify(insertError)
      );
      // Roll back
      setFollowState("follow");
      if (!isPrivate) setFollowersCount(c => Math.max(0, c - 1));
      triggerToast(`Follow failed: ${insertError.message || insertError.code || "Schema cache error — reload the page"}`);
      return;
    }

    // Notification (non-blocking)
    supabase.from("notifications").insert({
      recipient_id: profileId,
      actor_id: user.id,
      type: "follow",
      title: isPrivate ? "Follow Request" : "New Follower",
      message: isPrivate ? "Someone sent you a follow request." : "Someone started following you.",
      entity_id: user.id,
      entity_type: "profile",
      is_read: false
    }).then(() => {});

    triggerToast(isPrivate ? "Follow request sent" : "Following researcher");
  };

  // Redirect to login or onboarding based on session state
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login");
      } else if (!authProfile || !authProfile.onboarding_completed) {
        router.push("/onboarding");
      }
    }
  }, [user, authProfile, authLoading]);

  // ── REAL-TIME SUBSCRIPTIONS ──────────────────────────────────────────────────
  // Subscribe to posts + followers table changes; re-sync counts without refresh
  useEffect(() => {
    if (!user || !profileId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`realtime-profile-${profileId}`)
      // Posts table → re-fetch post/article counts
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts", filter: `author_id=eq.${profileId}` },
        () => { fetchStats(); }
      )
      // Followers table: someone followed THIS profile → update followers count
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "followers", filter: `following_id=eq.${profileId}` },
        (payload) => {
          if (payload.new?.status === "accepted") {
            setFollowersCount(c => c + 1);
          }
          // If viewer is watching someone else's profile and THEY followed,
          // also update follow button state for current viewer
          if (payload.new?.follower_id === user.id) {
            setFollowState(payload.new?.status === "pending" ? "requested" : "following");
          }
        }
      )
      // Followers table: someone UNfollowed THIS profile → decrement followers count
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "followers", filter: `following_id=eq.${profileId}` },
        (payload) => {
          setFollowersCount(c => Math.max(0, c - 1));
          // Reset button if current viewer unfollowed
          if (payload.old?.follower_id === user.id) {
            setFollowState("follow");
          }
        }
      )
      // Followers table: THIS profile followed someone → update following count
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "followers", filter: `follower_id=eq.${profileId}` },
        (payload) => {
          if (payload.new?.status === "accepted") {
            setFollowingCount(c => c + 1);
          }
        }
      )
      // Followers table: THIS profile unfollowed someone → decrement following count
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "followers", filter: `follower_id=eq.${profileId}` },
        () => {
          setFollowingCount(c => Math.max(0, c - 1));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profileId]);

  // Synchronize query parameters to active tabs and scroll to section on desktop
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "system") {
        setActiveMobileTab("system");
        setTimeout(() => {
          const el = document.getElementById("system-settings");
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 300);
      }
    }
  }, [router]);

  // Prepopulate form when edit modal is opened
  useEffect(() => {
    if (showEditModal) {
      setEditForm({
        name: profile.name,
        handle: profile.handle,
        bio: profile.bio,
        location: profile.location,
        website: profile.website,
        github_url: profile.github_url || "",
        avatar_url: profile.avatar_url || "",
        bannerStyle: profile.bannerStyle
      });
    }
  }, [showEditModal, profile]);

  const saveProfile = async (updated: typeof editForm) => {
    if (!user) return;
    try {
      const supabase = createClient();
      
      // Calculate completion based on filled fields
      let completion = 40;
      if (updated.name) completion += 15;
      if (updated.handle) completion += 15;
      if (updated.bio) completion += 15;
      if (updated.location) completion += 10;
      if (updated.website || updated.github_url) completion += 10;
      if (interests.length > 0) completion += 10;
      completion = Math.min(completion, 100);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: updated.name,
          username: updated.handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
          bio: updated.bio,
          location: updated.location,
          website: updated.website,
          github_url: updated.github_url,
          avatar_url: updated.avatar_url,
          profile_completion: completion,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);

      if (updateError) {
        if (updateError.message.includes("profiles_username_key")) {
          throw new Error("This username is already taken. Please choose another one.");
        }
        throw new Error(updateError.message);
      }

      await refreshProfile();
      triggerToast("Profile synced successfully with TXT node");
      setShowEditModal(false);
    } catch (e: any) {
      triggerToast(e.message || "Failed to update profile database record");
    }
  };

  const updateInterests = async (newInterests: string[]) => {
    setInterests(newInterests);
    if (!user) return;
    try {
      const supabase = createClient();
      await supabase
        .from("profiles")
        .update({ interests: newInterests })
        .eq("id", user.id);
      await refreshProfile();
    } catch (e) {}
  };

  // State styles dynamically loaded based on Localized classes
  const isL = theme === "light";
  const bgMain = isL ? "bg-[#f8fafc]" : "bg-[#0a0c10]";
  const bgSurface = isL ? "bg-white" : "bg-[#0e1117]";
  const borderCol = isL ? "border-slate-200" : "border-[#161b22]";
  const borderCard = isL ? "border-slate-200" : "border-[#21262d]";
  const textTitle = isL ? "text-slate-900" : "text-white";
  const textBody = isL ? "text-slate-600" : "text-slate-400";
  const textMuted = isL ? "text-slate-400" : "text-slate-500";
  const bgBadge = isL ? "bg-slate-100 text-slate-800" : "bg-[#161b22] text-slate-300";
  const bgCardHover = isL ? "hover:bg-slate-50/50" : "hover:bg-[#161b22]/30";

  // Share profile handler
  const handleShareProfile = () => {
    navigator.clipboard.writeText(window.location.href);
    triggerToast("Profile link copied to clipboard");
  };

  const dynamicStats = [
    { label: "Tracks Following", value: `${tracks.filter(t => t.followed).length}`, trend: "Active tracks", icon: Sliders, spark: "M 0 15 Q 10 5, 20 12 T 40 4 T 60 14 T 80 2 T 100 8" },
    { label: "Topics Explored", value: `${interests.length}`, trend: "Chosen vectors", icon: BookOpen, spark: "M 0 18 Q 15 12, 30 18 T 60 8 T 90 2 T 100 5" },
    { label: "Bookmarks Saved", value: `${bookmarks.length}`, trend: "Knowledge collections", icon: Clock, spark: "M 0 15 L 20 15 L 40 10 L 60 10 L 80 5 L 100 5" },
    { label: "AI Conversations", value: "0", trend: "0 today", icon: Bot, spark: "M 0 20 Q 20 5, 40 15 T 80 5 T 100 2" },
    { label: "Reading Streak", value: "0 days", trend: "Start reading to build", icon: TrendingUp, spark: "M 0 20 L 15 17 L 30 14 L 45 11 L 60 8 L 75 5 L 100 2" },
    { label: "Articles Read", value: "0", trend: "No active history", icon: BookOpen, spark: "M 0 10 Q 30 20, 60 12 T 100 3" }
  ];

  const isEmpty = !authLoading && authProfile &&
    (!authProfile.interests || authProfile.interests.length === 0) &&
    tracks.filter(t => t.followed).length === 0 &&
    bookmarks.length === 0;

  return (
    <div className={`flex-1 flex flex-col h-full overflow-hidden transition-colors duration-300 ${bgMain} ${isL ? "text-slate-800" : "text-[#e2e8f0]"}`}>
      
      {/* Offline State Banner */}
      {isOffline && (
        <div className="bg-amber-950/40 border-b border-amber-900/50 px-6 py-2 text-amber-400 text-xs font-semibold flex items-center justify-center gap-2 animate-fadeIn select-none">
          <WifiOff className="w-4 h-4 animate-pulse" />
          <span>Local Sync Blocked. You are currently offline. Viewing cached profile data.</span>
        </div>
      )}

      {/* Error State Banner */}
      {loadError && (
        <div className="bg-red-950/40 border-b border-red-900/50 px-6 py-2 text-red-400 text-xs font-semibold flex items-center justify-between gap-2 animate-fadeIn select-none">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{loadError}</span>
          </div>
          <button 
            onClick={() => { setLoadError(null); refreshProfile(); }} 
            className="px-2 py-0.5 bg-red-800 text-white rounded font-bold uppercase text-[9px] hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Success/Toast Notification Banner */}
      {toastMessage && (
        <div className="bg-emerald-950/40 border-b border-emerald-900/50 px-6 py-2 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2 animate-fadeIn select-none">
          <CheckCircle className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container - Three Zone Desktop Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* CENTER CONTENT + MAIN GRID */}
        <div className="flex-1 overflow-y-auto scroll-thin px-4 sm:px-8 py-6 select-none">
          
          {/* Mobile Tabbed navigation header */}
          <div className="md:hidden flex border-b border-slate-200 dark:border-[#161b22] mb-6 gap-2 select-none overflow-x-auto scroll-thin">
            {[
              { id: "hub", label: "Research Hub", icon: Sliders },
              { id: "library", label: "Library", icon: Bookmark },
              { id: "ai", label: "AI Insights", icon: Bot },
              { id: "system", label: "System settings", icon: SettingsIcon },
            ].map((tb) => (
              <button
                key={tb.id}
                onClick={() => setActiveMobileTab(tb.id as any)}
                className={`pb-2.5 px-3 text-xs font-bold uppercase tracking-tight transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
                  activeMobileTab === tb.id
                    ? "border-purple-500 text-purple-400"
                    : "border-transparent text-slate-500 hover:text-slate-300"
                }`}
              >
                <tb.icon className="w-3.5 h-3.5" />
                {tb.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            
            {/* Center Content Column (Sections 1 to 10) */}
            <div className="xl:col-span-9 xl:border-r xl:border-slate-200 dark:xl:border-[#161b22] xl:pr-8 space-y-10">
              
              {/* SKELETON LOADING STATE CHECK */}
              {authLoading ? (
                <div className="space-y-10 animate-pulse">
                  {/* Skeleton Header */}
                  <div className="space-y-4">
                    <div className="h-32 bg-slate-300 dark:bg-slate-800 rounded-xl"></div>
                    <div className="flex gap-4 items-end -mt-10 px-4">
                      <div className="w-24 h-24 rounded-full bg-slate-400 dark:bg-slate-700 border-4 border-slate-900"></div>
                      <div className="space-y-2 flex-grow">
                        <div className="h-6 w-1/3 bg-slate-400 dark:bg-slate-700 rounded"></div>
                        <div className="h-4 w-1/4 bg-slate-300 dark:bg-slate-800 rounded"></div>
                      </div>
                    </div>
                  </div>
                  {/* Skeleton Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-24 bg-slate-300 dark:bg-slate-800 rounded-xl"></div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Tab 1: Research Hub */}
                  <div className={`space-y-10 ${activeMobileTab !== "hub" ? "hidden md:block" : ""}`}>
                    
                    {isEmpty && (
                      <div className={`p-6 rounded-2xl border border-dashed border-purple-500/30 bg-purple-500/5 text-center space-y-4 animate-fadeIn`}>
                        <div className="max-w-md mx-auto space-y-2">
                          <Sparkles className="w-8 h-8 text-purple-400 mx-auto animate-pulse" />
                          <h4 className="text-sm font-bold text-white font-sans">Welcome to TXT</h4>
                          <p className="text-xs text-slate-400 leading-relaxed font-sans">Your information architecture dashboard is ready. Follow tracks or select interest vectors to index personalized feeds.</p>
                        </div>
                        <div className="flex justify-center gap-3">
                          <button
                            onClick={() => setShowEditModal(true)}
                            className="px-4 py-1.5 bg-purple-600 text-white hover:bg-purple-500 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 font-sans"
                          >
                            <Edit2 className="w-3.5 h-3.5" /> Complete Profile
                          </button>
                          <button
                            onClick={() => router.push("/onboarding")}
                            className="px-4 py-1.5 bg-[#0e1117] border border-[#21262d] hover:bg-[#161b22] text-xs font-bold rounded-lg text-slate-300 transition-colors flex items-center gap-1.5 font-sans"
                          >
                            <Sliders className="w-3.5 h-3.5" /> Select Interests
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {/* SECTION 1: PROFILE HEADER (Notion/Arc styled) */}
                    <section className={`relative ${bgSurface} border ${borderCard} rounded-2xl overflow-hidden shadow-sm`}>
                      {/* Banner */}
                      <div className={`h-32 sm:h-40 w-full relative ${BANNER_STYLES[profile.bannerStyle || "dark"]}`}>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
                      </div>

                      {/* Header Main Block */}
                      <div className="px-6 pb-6 relative">
                        {/* Overlapping Avatar */}
                        <div className="flex justify-between items-end -mt-12 sm:-mt-16 mb-4">
                          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-slate-950 bg-black overflow-hidden flex items-center justify-center select-none shadow-lg relative group">
                            {profile.avatar_url ? (
                              <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Profile" />
                            ) : (
                              <StylizedKLogo />
                            )}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-pointer">
                              <Edit2 className="w-4 h-4 text-white" />
                            </div>
                          </div>

                          {/* Top Right Action Pills */}
                          <div className="flex gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow shadow-purple-500/20">
                              Pro Researcher
                            </span>
                            {profileId === user?.id ? (
                              <>
                                <button
                                  onClick={() => router.push("/feed/create")}
                                  className="px-3.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Publish Insight
                                </button>
                                <button
                                  onClick={() => setShowEditModal(true)}
                                  className={`px-3.5 py-1 rounded-lg border ${borderCard} ${bgMain} text-xs font-semibold hover:border-slate-500 transition-all flex items-center gap-1.5`}
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                  Edit Profile
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => router.push(`/messages?user=${profileId}`)}
                                  className="px-4 py-1 rounded-lg text-xs font-bold uppercase bg-blue-600 hover:bg-blue-500 text-white transition-all flex items-center gap-1.5 animate-fadeIn"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>Message</span>
                                </button>
                                <button
                                  onClick={handleFollowProfile}
                                  className={`px-4 py-1 rounded-lg text-xs font-bold uppercase transition-all flex items-center gap-1.5 ${
                                    followState === "following"
                                      ? "bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700"
                                      : followState === "requested"
                                      ? "bg-purple-950/20 text-purple-400 border border-purple-900/30 hover:bg-purple-950/40 animate-pulse"
                                      : "bg-blue-600 hover:bg-blue-500 text-white animate-fadeIn"
                                  }`}
                                >
                                  {followState === "following" ? (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />
                                      <span>Following</span>
                                    </>
                                  ) : followState === "requested" ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Requested</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserPlus className="w-3.5 h-3.5" />
                                      <span>Follow</span>
                                    </>
                                  )}
                                </button>
                              </>
                            )}
                            <button
                              onClick={handleShareProfile}
                              className={`p-1.5 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-all`}
                              title="Share profile"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* User Credentials */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-none">
                              {profile.name}
                            </h2>
                            {profile.isVerified && <VerifiedBadge />}
                            <span className="text-[10px] font-semibold text-slate-500 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                              id: 5251
                            </span>
                          </div>

                          <p className="text-xs text-slate-550 -mt-2">
                            {profile.handle.startsWith("@") ? profile.handle : `@${profile.handle}`}
                          </p>

                          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                            {profile.bio || "student & researcher in information architecture"}
                          </p>

                          {/* Metadata Grid */}
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400 pt-1 font-medium font-mono">
                            {profile.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                <span>{profile.location}</span>
                              </div>
                            )}
                            {profile.website && (
                              <div className="flex items-center gap-1">
                                <Link2 className="w-3.5 h-3.5 text-slate-500" />
                                <a href={profile.website.startsWith("http") ? profile.website : `https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                                  {profile.website}
                                </a>
                              </div>
                            )}
                            {profile.github_url && (
                              <div className="flex items-center gap-1">
                                <Github className="w-3.5 h-3.5 text-slate-500" />
                                <a href={profile.github_url.startsWith("http") ? profile.github_url : `https://${profile.github_url}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                                  {profile.github_url.replace("github.com/", "")}
                                </a>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-500" />
                              <span>{profile.joined || "Joined April 2021"}</span>
                            </div>
                          </div>

                          {/* Mutual connections overlay */}
                          {profileId !== user?.id && mutualFollowers.length > 0 && (
                            <div className="flex items-center gap-1.5 text-[10px] text-blue-400 font-mono pt-1">
                              <Users className="w-3.5 h-3.5 text-blue-400" />
                              <span>
                                Followed by {mutualFollowers.slice(0, 2).join(", ")}
                                {mutualFollowers.length > 2 && ` and ${mutualFollowers.length - 2} others`}
                              </span>
                            </div>
                          )}

                          {/* Feed Statistics Grid */}
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2 text-center select-none">
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-[#0e1117]/60 cursor-pointer hover:border-slate-550 transition-all`} onClick={() => setContentTab("posts")}>
                              <span className="block text-sm font-black text-white">{postsCount}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Posts</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-[#0e1117]/60 cursor-pointer hover:border-slate-550 transition-all`} onClick={() => setContentTab("articles")}>
                              <span className="block text-sm font-black text-white">{articlesCount}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Articles</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-[#0e1117]/60 cursor-pointer hover:border-slate-550 transition-all`} onClick={() => setContentTab("followers")}>
                              <span className="block text-sm font-black text-white">{followersCount}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Followers</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-[#0e1117]/60 cursor-pointer hover:border-slate-550 transition-all`} onClick={() => setContentTab("following")}>
                              <span className="block text-sm font-black text-white">{followingCount}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Following</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-[#0e1117]/60 cursor-pointer hover:border-slate-550 transition-all`} onClick={() => setContentTab("bookmarks")}>
                              <span className="block text-sm font-black text-white">{bookmarksCount}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Bookmarks</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${borderCard} bg-gradient-to-tr from-purple-950/20 to-indigo-950/20`}>
                              <span className="block text-sm font-black text-purple-400">{knowledgeScore}</span>
                              <span className="block text-[9px] text-slate-505 font-mono uppercase">Knowledge</span>
                            </div>
                          </div>

                          {/* Completion Tracker (Linear/Stripe style indicator) */}
                          <div className={`p-3 rounded-xl border ${borderCard} ${bgMain} flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}>
                            <div className="space-y-1">
                              <span className="font-semibold flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Profile Synced ({profile.profile_completion}% Complete)
                              </span>
                              <p className="text-[10px] text-slate-500">Fill all onboarding inputs to reach 100%.</p>
                            </div>
                            <div className="w-32 bg-slate-350 dark:bg-slate-800 h-2 rounded-full overflow-hidden flex">
                              <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${profile.profile_completion}%` }}></div>
                            </div>
                          </div>

                        </div>
                      </div>
                    </section>

                    {/* SECTION 4B: USER CONTENT DASHBOARD */}
                    <section className={`p-5 sm:p-6 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#161b22] pb-4">
                        <div className="flex items-center gap-2">
                          <Sliders className="w-4 h-4 text-blue-500" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">My Content Synthesizer</h4>
                        </div>
                        
                        {/* Tab Switchers */}
                        <div className="flex flex-wrap gap-1.5 bg-[#0a0c10] border border-[#21262d] p-1 rounded-lg">
                          {(["posts", "articles", "media", "bookmarks", "followers", "following", "analytics"] as const).map(tab => (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => setContentTab(tab)}
                              className={`px-2.5 py-1 rounded text-[10px] font-mono capitalize transition-all ${
                                contentTab === tab 
                                  ? "bg-blue-600 text-white font-bold" 
                                  : "text-slate-500 hover:text-slate-350"
                              }`}
                            >
                              {tab}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Content Switcher Listing */}
                      {contentTab === "analytics" ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-[#07090e] p-3 rounded-lg border border-[#21262d]">
                              <span className="block text-[9px] text-slate-500 font-mono uppercase">Views</span>
                              <span className="text-md font-black text-white">{userPosts.reduce((acc, p) => acc + (p.views_count || 0), 0)}</span>
                            </div>
                            <div className="bg-[#07090e] p-3 rounded-lg border border-[#21262d]">
                              <span className="block text-[9px] text-slate-500 font-mono uppercase">Reads</span>
                              <span className="text-md font-black text-white">{userPosts.reduce((acc, p) => acc + (p.reads_count || 0), 0)}</span>
                            </div>
                            <div className="bg-[#07090e] p-3 rounded-lg border border-[#21262d]">
                              <span className="block text-[9px] text-slate-500 font-mono uppercase">Avg Engagement</span>
                              <span className="text-md font-black text-white">84%</span>
                            </div>
                            <div className="bg-[#07090e] p-3 rounded-lg border border-[#21262d]">
                              <span className="block text-[9px] text-slate-500 font-mono uppercase">Track Reach</span>
                              <span className="text-md font-black text-white">{tracks.length} active</span>
                            </div>
                          </div>
                          
                          {/* Mini visual list for analytics */}
                          <div className="space-y-2">
                            {userPosts.slice(0, 3).map((p) => (
                              <div key={p.id} className="p-3 bg-[#0a0c10] border border-[#21262d] rounded-lg flex items-center justify-between text-xs font-mono">
                                <span className="text-white truncate max-w-[150px]">{p.title || p.content}</span>
                                <div className="flex gap-4 text-[10px] text-slate-500">
                                  <span>Views: {p.views_count || 0}</span>
                                  <span>Reads: {p.reads_count || 0}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : contentTab === "followers" ? (
                        <div className="space-y-2">
                          {profileFollowers.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 text-xs font-sans">
                              No followers connected to this researcher.
                            </div>
                          ) : (
                            profileFollowers.map((f) => (
                              <div key={f.id} className="p-3 bg-[#07090e] border border-[#161b22] rounded-xl flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-black border border-[#21262d] flex-shrink-0">
                                    {f.avatar_url ? (
                                      <img src={f.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                                    ) : (
                                      <span className="font-bold text-[10px] font-mono text-slate-500">{f.full_name.substring(0, 2).toUpperCase()}</span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <Link href={`/profile?id=${f.id}`}>
                                      <span className="block font-bold text-white hover:underline truncate cursor-pointer">{f.full_name}</span>
                                    </Link>
                                    <span className="text-[10px] text-slate-500 font-mono">@{f.username}</span>
                                  </div>
                                </div>
                                <Link href={`/profile?id=${f.id}`}>
                                  <button className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 text-blue-400 hover:text-white rounded text-[10px] font-mono uppercase font-bold transition-all">
                                    View
                                  </button>
                                </Link>
                              </div>
                            ))
                          )}
                        </div>
                      ) : contentTab === "following" ? (
                        <div className="space-y-2">
                          {profileFollowing.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 text-xs font-sans">
                              Not following any researchers.
                            </div>
                          ) : (
                            profileFollowing.map((f) => (
                              <div key={f.id} className="p-3 bg-[#07090e] border border-[#161b22] rounded-xl flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-black border border-[#21262d] flex-shrink-0">
                                    {f.avatar_url ? (
                                      <img src={f.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                                    ) : (
                                      <span className="font-bold text-[10px] font-mono text-slate-550">{f.full_name.substring(0, 2).toUpperCase()}</span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <Link href={`/profile?id=${f.id}`}>
                                      <span className="block font-bold text-white hover:underline truncate cursor-pointer">{f.full_name}</span>
                                    </Link>
                                    <span className="text-[10px] text-slate-500 font-mono">@{f.username}</span>
                                  </div>
                                </div>
                                <Link href={`/profile?id=${f.id}`}>
                                  <button className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 text-blue-400 hover:text-white rounded text-[10px] font-mono uppercase font-bold transition-all">
                                    View
                                  </button>
                                </Link>
                              </div>
                            ))
                          )}
                        </div>
                      ) : contentTab === "bookmarks" ? (
                        <div className="space-y-2">
                          {bookmarks.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 text-xs font-sans">
                              No bookmarks saved.
                            </div>
                          ) : (
                            bookmarks.map((bm) => (
                              <div key={bm.id} className="p-3 bg-[#07090e] border border-[#21262d] rounded-xl flex items-center justify-between gap-3 text-xs font-sans">
                                <div className="space-y-0.5">
                                  <span className="block font-bold text-white truncate max-w-sm">{bm.title}</span>
                                  <div className="flex gap-2 items-center text-[9px] text-slate-500 font-mono">
                                    <span className="text-purple-400">[{bm.type}]</span>
                                    <span>•</span>
                                    <span>{bm.track}</span>
                                  </div>
                                </div>
                                <span className="text-[9px] text-slate-500 font-mono">{bm.date}</span>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {userPosts.filter(p => {
                            if (contentTab === "posts") return (p.type === "post" || p.type === "note" || p.type === "poll" || p.type === "ai_insight") && p.status === "published" && !p.archived;
                            if (contentTab === "articles") return p.type === "article" && p.status === "published" && !p.archived;
                            if (contentTab === "media") return (p.type === "image" || (p.post_media && p.post_media.length > 0)) && p.status === "published" && !p.archived;
                            return true;
                          }).length === 0 ? (
                            <div className="text-center py-6 text-slate-500 text-xs font-sans">
                              No items match this content parameter.
                            </div>
                          ) : (
                            userPosts
                              .filter(p => {
                                if (contentTab === "posts") return (p.type === "post" || p.type === "note" || p.type === "poll" || p.type === "ai_insight") && p.status === "published" && !p.archived;
                                if (contentTab === "articles") return p.type === "article" && p.status === "published" && !p.archived;
                                if (contentTab === "media") return (p.type === "image" || (p.post_media && p.post_media.length > 0)) && p.status === "published" && !p.archived;
                                return true;
                              })
                              .map((p) => (
                                <div key={p.id} className={`p-4 rounded-xl border ${borderCard} bg-[#07090e] hover:border-slate-500 transition-all space-y-3`}>
                                  <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                      {p.title && <h5 className="text-xs font-bold text-white font-serif">{p.title}</h5>}
                                      <p className="text-[11px] text-slate-300 leading-normal line-clamp-2">{p.content}</p>
                                    </div>
                                    <span className="text-[9px] font-mono text-slate-600 bg-black border border-[#21262d] px-2 py-0.5 rounded capitalize">
                                      {p.type}
                                    </span>
                                  </div>
                                  
                                  {/* Actions Bar */}
                                  <div className="border-t border-[#161b22]/50 pt-2 flex flex-wrap items-center justify-between text-[10px] text-slate-500 font-mono gap-2">
                                    <span>Created: {new Date(p.created_at).toLocaleDateString()}</span>
                                    <div className="flex items-center gap-2">
                                      
                                      {/* Pin/Unpin */}
                                      <button 
                                        onClick={() => handleUpdatePostField(p.id, "pinned", !p.pinned)}
                                        className={`hover:text-white transition-colors ${p.pinned ? "text-purple-400 font-bold" : ""}`}
                                      >
                                        {p.pinned ? "★ Pinned" : "☆ Pin"}
                                      </button>
                                      
                                      {/* Archive/Restore */}
                                      <button 
                                        onClick={() => handleUpdatePostField(p.id, "archived", !p.archived)}
                                        className="hover:text-white transition-colors"
                                      >
                                        {p.archived ? "Restore" : "Archive"}
                                      </button>

                                      {/* Comments settings */}
                                      <button 
                                        onClick={() => handleUpdatePostField(p.id, "comments_disabled", !p.comments_disabled)}
                                        className={`hover:text-white transition-colors ${p.comments_disabled ? "text-red-400" : ""}`}
                                      >
                                        {p.comments_disabled ? "Comments Off" : "Comments On"}
                                      </button>

                                      {/* Visibility setting */}
                                      <button 
                                        onClick={() => handleUpdatePostField(p.id, "visibility", p.visibility === "public" ? "private" : "public")}
                                        className="hover:text-white transition-colors capitalize"
                                      >
                                        Visibility: {p.visibility}
                                      </button>

                                      {/* Delete */}
                                      <button 
                                        onClick={() => handleDeletePost(p.id)}
                                        className="text-red-500 hover:text-red-400 transition-colors"
                                      >
                                        Delete
                                      </button>

                                    </div>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      )}
                    </section>

                    {/* SECTION 2: KNOWLEDGE STATS (Linear Style Dashboard Cards) */}
                    <section className="space-y-3">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 font-mono flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-purple-400" /> Section 2 // Knowledge Analytics
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {dynamicStats.map((stat, i) => {
                          const IconComp = stat.icon;
                          return (
                            <div 
                              key={i} 
                              className={`p-4 rounded-xl border ${borderCard} ${bgSurface} ${bgCardHover} transition-all duration-300 shadow-sm flex flex-col justify-between h-28 relative group overflow-hidden`}
                            >
                              <div className="flex items-start justify-between">
                                <span className="text-[11px] font-semibold text-slate-500 tracking-tight font-sans">{stat.label}</span>
                                <IconComp className="w-4 h-4 text-slate-400 group-hover:text-purple-400 transition-colors" />
                              </div>
                              
                              <div className="flex items-baseline justify-between z-10">
                                <span className="text-2xl font-black font-mono leading-none">{stat.value}</span>
                                <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                                  stat.trend.includes("+") || stat.trend.includes("Best") 
                                    ? "bg-emerald-500/10 text-emerald-400" 
                                    : "bg-blue-500/10 text-blue-400"
                                }`}>
                                  {stat.trend}
                                </span>
                              </div>

                              {/* Decorative Mini Sparkline Path */}
                              <svg className="absolute bottom-0 left-0 w-full h-8 opacity-20 pointer-events-none transition-opacity group-hover:opacity-40" viewBox="0 0 100 20" fill="none">
                                <path d={stat.spark} stroke="currentColor" strokeWidth="1.5" className="text-purple-500" strokeLinecap="round" />
                              </svg>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* SECTION 3: CURRENT INTERESTS (Interactive Tags) */}
                    <section className={`p-5 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#161b22] pb-2">
                        <div className="flex items-center gap-2">
                          <Sliders className="w-4 h-4 text-slate-500" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Current Interests</h4>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">Select topic vectors</span>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        {interests.map((tag) => (
                          <span
                            key={tag}
                            className={`pl-3 pr-2.5 py-1.5 rounded-lg text-xs font-semibold border ${borderCard} ${bgMain} flex items-center gap-2 group transition-all`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>{tag}</span>
                            <button
                              onClick={() => {
                                updateInterests(interests.filter((i) => i !== tag));
                                triggerToast(`Removed tag: ${tag}`);
                              }}
                              className="text-slate-500 hover:text-white p-0.5 rounded hover:bg-slate-250 dark:hover:bg-[#161b22] transition-colors"
                              title="Remove Tag"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                        <button
                          onClick={() => {
                            const newTag = prompt("Enter a new interest vector:");
                            if (newTag && !interests.includes(newTag)) {
                              updateInterests([...interests, newTag]);
                              triggerToast(`Added tag: ${newTag}`);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold border border-dashed border-slate-650 hover:border-slate-500 text-slate-500 hover:text-white flex items-center gap-1.5 transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Vector
                        </button>
                      </div>
                    </section>

                    {/* SECTION 4: FOLLOWED TRACKS (Card Grid) */}
                    <section className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#161b22] pb-2">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-slate-500" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Followed Tracks</h4>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{tracks.filter(t => t.followed).length} Active</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {tracks.map((track) => (
                          <div 
                            key={track.id} 
                            className={`p-5 rounded-xl border ${borderCard} ${bgSurface} flex flex-col justify-between space-y-3 relative group`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <h5 className="text-sm font-bold text-white font-sans">{track.name}</h5>
                                <span className="text-[10px] font-black font-mono bg-blue-600/10 text-blue-400 px-1.5 py-0.5 rounded">
                                  Score {track.score}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed font-sans">{track.desc}</p>
                            </div>

                            <div className="border-t border-[#161b22]/50 pt-3 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                              <div className="space-y-0.5">
                                <div>Updated {track.updated}</div>
                                <div className="text-slate-600">{track.followers} researchers</div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setTracks(tracks.map(t => t.id === track.id ? { ...t, followed: !t.followed } : t));
                                    triggerToast(`${track.followed ? "Unfollowed" : "Followed"} ${track.name}`);
                                  }}
                                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                                    track.followed 
                                      ? "bg-[#1d9bf0]/10 text-[#1d9bf0] border border-[#1d9bf0]/20 hover:bg-[#1d9bf0]/20"
                                      : "bg-slate-800 text-white hover:bg-slate-700"
                                  }`}
                                >
                                  {track.followed ? "Following" : "Follow"}
                                </button>
                                <button className="p-1 hover:bg-[#161b22] rounded transition-colors text-slate-400 hover:text-white" title="Open Track Context">
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                  </div>

                  {/* Mobile Tab 2: Library */}
                  <div className={`space-y-10 ${activeMobileTab !== "library" ? "hidden md:block" : ""}`}>
                    
                    {/* SECTION 5: BOOKMARKS (Advanced Filter & Grid) */}
                    <section className={`p-5 sm:p-6 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#161b22] pb-4">
                        <div className="flex items-center gap-2">
                          <Bookmark className="w-4 h-4 text-purple-400" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Knowledge Bookmarks</h4>
                        </div>

                        {/* Search & Sort Panel */}
                        <div className="flex flex-wrap gap-2 items-center">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                            <input
                              type="text"
                              value={bookmarkSearch}
                              onChange={(e) => setBookmarkSearch(e.target.value)}
                              placeholder="Search bookmarks..."
                              className="pl-8 pr-3 py-1.5 text-xs bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white w-40 placeholder-slate-650"
                            />
                          </div>

                          <select
                            value={bookmarkFilter}
                            onChange={(e) => setBookmarkFilter(e.target.value)}
                            className="bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2 text-xs text-slate-400 focus:outline-none"
                          >
                            <option>All Types</option>
                            <option>Saved Articles</option>
                            <option>Saved Research</option>
                            <option>Saved AI Conversations</option>
                          </select>
                        </div>
                      </div>

                      {/* Bookmark Items List */}
                      {bookmarks.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs font-sans space-y-2">
                          <Bookmark className="w-8 h-8 mx-auto opacity-30 text-purple-400" />
                          <p>No saved bookmarks found. Save items from tracks or search parameters to populate.</p>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-1">
                          {bookmarks
                            .filter(b => b.title.toLowerCase().includes(bookmarkSearch.toLowerCase()) && (bookmarkFilter === "All Types" || b.type === bookmarkFilter))
                            .map((bm) => (
                              <div 
                                key={bm.id} 
                                className={`p-3 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-colors flex items-center justify-between gap-4`}
                              >
                                <div className="space-y-1 min-w-0">
                                  <h6 className="text-xs font-bold text-white truncate font-sans">{bm.title}</h6>
                                  <div className="flex gap-2 items-center text-[10px] text-slate-500 font-mono">
                                    <span className="text-purple-400">[{bm.type}]</span>
                                    <span>•</span>
                                    <span>{bm.track}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">{bm.date}</span>
                                  <button
                                    onClick={() => {
                                      setBookmarks(bookmarks.filter(b => b.id !== bm.id));
                                      triggerToast("Removed bookmark");
                                    }}
                                    className="p-1 hover:bg-[#161b22] rounded text-slate-500 hover:text-red-400 transition-colors"
                                    title="Delete bookmark"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </section>

                    {/* SECTION 6: READING HISTORY (Timeline with Completion gauges) */}
                    <section className={`p-5 sm:p-6 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex items-center justify-between border-b border-[#161b22] pb-3">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-500" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Reading History</h4>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">Completeness index</span>
                      </div>

                      <div className="space-y-4">
                        {READING_HISTORY.map((hist) => (
                          <div key={hist.id} className="flex gap-4 items-start relative group">
                            {/* SVG Completion Ring */}
                            <div className="relative w-8 h-8 flex-shrink-0 flex items-center justify-center bg-[#0a0c10] border border-[#21262d] rounded-lg">
                              {hist.comp === 100 ? (
                                <CheckCircle className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <svg className="w-6 h-6 -rotate-90">
                                  <circle cx="12" cy="12" r="9" stroke="#161b22" strokeWidth="2.5" fill="none" />
                                  <circle cx="12" cy="12" r="9" stroke="#9333ea" strokeWidth="2.5" fill="none" strokeDasharray={56} strokeDashoffset={56 - (56 * hist.comp) / 100} />
                                </svg>
                              )}
                            </div>

                            {/* Item details */}
                            <div className="flex-grow space-y-1 min-w-0">
                              <div className="flex justify-between items-start gap-3">
                                <h6 className="text-xs font-bold text-white truncate font-sans leading-none">{hist.title}</h6>
                                <button className="p-1 hover:bg-[#161b22] rounded opacity-0 group-hover:opacity-100 transition-all text-slate-400 hover:text-white" title="Resume reading">
                                  <Play className="w-3 h-3 fill-current" />
                                </button>
                              </div>
                              <div className="flex gap-3 text-[10px] text-slate-500 font-mono">
                                <span>{hist.topic}</span>
                                <span>•</span>
                                <span>{hist.time}</span>
                                <span>•</span>
                                <span className={hist.comp === 100 ? "text-emerald-400" : "text-purple-400"}>{hist.comp}% read</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* SECTION 8: ACTIVITY FEED (Recent logs) */}
                    <section className={`p-5 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex items-center gap-2 border-b border-[#161b22] pb-3">
                        <Activity className="w-4 h-4 text-slate-500" />
                        <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Activity Feed</h4>
                      </div>

                      <div className="relative border-l border-[#21262d] ml-2.5 pl-5 space-y-5 py-1 text-xs">
                        {ACTIVITY_FEED.map((act, i) => {
                          const IconComp = act.icon;
                          return (
                            <div key={i} className="relative group">
                              {/* Pulsing indicator block */}
                              <span className="w-5.5 h-5.5 rounded-full border border-[#21262d] bg-[#0a0c10] flex items-center justify-center absolute -left-[32px] top-0 text-slate-500 group-hover:text-purple-400 transition-colors">
                                <IconComp className="w-3 h-3" />
                              </span>
                              <div className="flex justify-between items-baseline gap-2">
                                <p className="text-slate-300 font-sans leading-tight">{act.text}</p>
                                <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">{act.time}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                  </div>

                  {/* Mobile Tab 3: AI Copilot */}
                  <div className={`space-y-10 ${activeMobileTab !== "ai" ? "hidden md:block" : ""}`}>
                    
                    {/* SECTION 7: AI PERSONALIZATION (Perplexity styled Insights) */}
                    <section className="bg-gradient-to-tr from-[#110e20] to-[#0a0c10] border border-purple-900/30 rounded-2xl p-6 space-y-6 relative overflow-hidden shadow-md shadow-purple-950/5">
                      {/* Subtle purple radial background */}
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(147,51,234,0.1),transparent_50%)] pointer-events-none"></div>

                      <div className="flex items-center justify-between border-b border-purple-950/40 pb-3 relative z-10">
                        <div className="flex items-center gap-2">
                          <Bot className="w-5 h-5 text-purple-400" />
                          <h4 className="text-xs font-black tracking-widest text-white uppercase font-mono">AI Cognitive Synthesizer</h4>
                        </div>
                        <div className="flex items-center gap-1 bg-purple-500/10 px-2 py-0.5 rounded text-[10px] font-bold text-purple-300 border border-purple-500/20 font-mono">
                          Confidence Index 96%
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                        {/* Summary & Insights Text */}
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-purple-400 font-mono uppercase tracking-wider">[AI Daily Report]</span>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
                              "You are currently deep-diving into **Large Language Model routing mechanics** and **solid-state battery degradation**. We notice an intersection: routing automation optimization could benefit battery diagnostic scheduling pipelines. Recommend adding the **Semiconductor Grid** track next."
                            </p>
                          </div>

                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-purple-400 font-mono uppercase tracking-wider">[Personal Learning Trends]</span>
                            <div className="space-y-1.5 text-xs text-slate-400">
                              <div className="flex justify-between">
                                <span>Analytical depth index</span>
                                <span className="font-mono text-purple-300">92% (High)</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Multi-source consensus matching</span>
                                <span className="font-mono text-purple-300">88%</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Visual Gauges */}
                        <div className="space-y-4 bg-black/30 border border-purple-950/40 rounded-xl p-4 flex flex-col justify-between">
                          <span className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Growth Vector Progress</span>
                          
                          {/* Radial Progress indicator */}
                          <div className="flex items-center gap-4 py-2">
                            <div className="relative w-16 h-16 flex-shrink-0 flex items-center justify-center">
                              <svg className="w-16 h-16 -rotate-90">
                                <circle cx="32" cy="32" r="26" stroke="#161b22" strokeWidth="4" fill="none" />
                                <circle cx="32" cy="32" r="26" stroke="#9333ea" strokeWidth="4" fill="none" strokeDasharray={163} strokeDashoffset={163 - (163 * 75) / 100} />
                              </svg>
                              <span className="absolute text-xs font-bold font-mono">75%</span>
                            </div>
                            <div className="text-xs space-y-1">
                              <div className="font-bold text-white font-sans">Topic Synthesis Grid</div>
                              <p className="text-[10px] text-slate-500">Cross-referencing 14 unique topic vectors this week.</p>
                            </div>
                          </div>

                          <button className="w-full py-2 bg-purple-900/35 border border-purple-500/30 hover:bg-purple-800 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-purple-500/10">
                            <Sparkles className="w-3.5 h-3.5" />
                            Generate Custom Briefing
                          </button>
                        </div>
                      </div>
                    </section>

                  </div>

                  {/* Mobile Tab 4: System settings */}
                  <div className={`space-y-10 ${activeMobileTab !== "system" ? "hidden md:block" : ""}`}>
                    
                    {/* SECTION 9: SETTINGS (Theme, Model & Preferences) */}
                    <section id="system-settings" className={`p-5 sm:p-6 rounded-xl border ${borderCard} ${bgSurface} space-y-4`}>
                      <div className="flex items-center gap-2 border-b border-[#161b22] pb-3">
                        <SettingsIcon className="w-4 h-4 text-slate-500" />
                        <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">System Preferences</h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
                        
                        {/* Profile Settings */}
                        <div className="space-y-3">
                          <span className="block text-xs font-semibold text-slate-400 border-b border-[#161b22]/50 pb-1">AI Co-pilot settings</span>
                          <div className="space-y-3.5">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Primary LLM Engine</label>
                              <select
                                value={aiSettings.model}
                                onChange={(e) => setAiSettings({ ...aiSettings, model: e.target.value })}
                                className="w-full py-1.5 px-2 bg-[#0a0c10] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none"
                              >
                                <option>Gemini 1.5 Pro</option>
                                <option>Gemini 1.5 Flash</option>
                                <option>Claude 3.5 Sonnet</option>
                                <option>GPT-4o</option>
                              </select>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                              <div>
                                <span className="block font-semibold">Summarize automatically</span>
                                <span className="text-[10px] text-slate-500">Provide AI brief summaries for every track visit.</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={aiSettings.summarizeDefault}
                                onChange={(e) => setAiSettings({ ...aiSettings, summarizeDefault: e.target.checked })}
                                className="w-4 h-4 accent-blue-500 rounded border-[#21262d]"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Reading / System Preference */}
                        <div className="space-y-3">
                          <span className="block text-xs font-semibold text-slate-400 border-b border-[#161b22]/50 pb-1">User Options</span>
                          <div className="space-y-3 text-xs">
                            <div className="flex justify-between items-center">
                              <span>Default theme preference</span>
                              <div className="flex border border-[#21262d] rounded overflow-hidden">
                                <button onClick={() => setTheme("dark")} className={`px-2 py-1 text-[10px] font-bold uppercase ${theme === "dark" ? "bg-purple-600 text-white" : "bg-[#0a0c10] text-slate-500"}`}>Dark</button>
                                <button onClick={() => setTheme("light")} className={`px-2 py-1 text-[10px] font-bold uppercase ${theme === "light" ? "bg-purple-600 text-white" : "bg-[#0a0c10] text-slate-500"}`}>Light</button>
                              </div>
                            </div>

                            <div className="flex justify-between items-center">
                              <span>Track notification updates</span>
                              <div className="flex border border-[#21262d] rounded overflow-hidden">
                                <button className="px-2 py-1 text-[10px] bg-purple-600 text-white font-bold uppercase font-sans">Daily</button>
                                <button className="px-2 py-1 text-[10px] bg-[#0a0c10] text-slate-500 font-bold uppercase font-sans">Weekly</button>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2 pt-2 border-t border-[#161b22]/30">
                              <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Navigation Mode</span>
                              <div className="space-y-2 pl-1 font-sans">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                  <input
                                    type="radio"
                                    name="navMode"
                                    value="sidebar"
                                    checked={navModePreference === "sidebar"}
                                    onChange={() => handleSaveNavPreference("sidebar")}
                                    className="w-3.5 h-3.5 accent-purple-500"
                                  />
                                  <span>Classic Sidebar</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                  <input
                                    type="radio"
                                    name="navMode"
                                    value="antigravity"
                                    checked={navModePreference === "antigravity"}
                                    onChange={() => handleSaveNavPreference("antigravity")}
                                    className="w-3.5 h-3.5 accent-purple-500"
                                  />
                                  <span>Anti-Gravity Floating Menu</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>
                    </section>
                    {/* SECTION 10: SECURITY CENTER (Danger Zone & Device Management) */}
                    <section className={`p-5 sm:p-6 rounded-xl border ${borderCard} ${bgSurface} space-y-5`}>
                      <div className="flex items-center justify-between border-b border-[#161b22] pb-3">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-slate-500" />
                          <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Security Center</h4>
                        </div>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-mono font-bold border border-emerald-500/20">
                          Security Index: 92/100
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                        {/* Device log & Auth toggles */}
                        <div className="space-y-4">
                          <span className="block text-xs font-semibold text-slate-400 border-b border-[#161b22]/50 pb-1">Authentication Credentials</span>
                          
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <span className="block font-semibold">Two-factor Authentication</span>
                                <p className="text-[9px] text-slate-500">Protect account actions using an OTP authenticator app.</p>
                              </div>
                              <input
                                type="checkbox"
                                checked={toggles["2fa"]}
                                onChange={() => setToggles({ ...toggles, "2fa": !toggles["2fa"] })}
                                className="w-4 h-4 accent-purple-500"
                              />
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <span className="block font-semibold">Google Account Auth</span>
                                <p className="text-[9px] text-slate-500">Enable unified single sign-on linking.</p>
                              </div>
                              <input
                                type="checkbox"
                                checked={toggles.googleAuth}
                                onChange={() => setToggles({ ...toggles, googleAuth: !toggles.googleAuth })}
                                className="w-4 h-4 accent-purple-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Devices Grid */}
                        <div className="space-y-3">
                          <span className="block text-xs font-semibold text-slate-400 border-b border-[#161b22]/50 pb-1">Active Connected Sessions</span>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between bg-black/20 p-2.5 rounded-lg border border-[#161b22]">
                              <div className="flex items-center gap-2">
                                <Laptop className="w-4 h-4 text-slate-500" />
                                <div>
                                  <span className="block font-bold">MacBook Pro (Firefox)</span>
                                  <span className="text-[9px] text-slate-500">Hyderabad, India • Current active node</span>
                                </div>
                              </div>
                              <span className="text-[9px] font-black text-emerald-400 uppercase">Current</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Danger Zone (Notion style simple red box) */}
                      <div className="border border-red-900/30 bg-red-950/15 rounded-xl p-4.5 space-y-3">
                        <span className="block text-xs font-bold text-red-400 font-mono uppercase tracking-wider">Danger Zone</span>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <p className="text-xs text-slate-400 leading-normal max-w-lg">
                            Deleting your account immediately purges all tracking metrics, bookmarks, search history parameters, and AI model weights permanently.
                          </p>
                          <button
                            onClick={() => {
                              if (confirm("Are you absolutely sure you want to delete your TXT node account? This is irreversible.")) {
                                triggerToast("Account deletion scheduled");
                              }
                            }}
                            className="px-4 py-2 bg-red-900/40 hover:bg-red-800 text-red-300 border border-red-500/20 hover:border-red-500 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Account
                          </button>
                        </div>
                      </div>
                    </section>

                  </div>
                </>
              )}

            </div>

            {/* RIGHT CONTEXT PANEL (Desktop 3-Zone element, col-span-3) */}
            <div className="hidden xl:block xl:col-span-3 space-y-6 select-none">
              
              {/* Quick Actions (Arc styled floating panels) */}
              <div className={`p-4 rounded-xl border ${borderCard} ${bgSurface} space-y-3 shadow-sm`}>
                <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Quick Directives</span>
                <div className="grid grid-cols-2 gap-2">
                  <button className={`p-2.5 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-colors text-center text-xs font-bold font-mono text-slate-300 hover:text-white`}>
                    Ask Copilot
                  </button>
                  <button className={`p-2.5 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-colors text-center text-xs font-bold font-mono text-slate-300 hover:text-white`}>
                    New Session
                  </button>
                  <button className={`p-2.5 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-colors text-center text-xs font-bold font-mono text-slate-300 hover:text-white`}>
                    Export Graph
                  </button>
                  <button className={`p-2.5 rounded-lg border ${borderCard} ${bgMain} hover:border-slate-500 transition-colors text-center text-xs font-bold font-mono text-slate-300 hover:text-white`}>
                    Sync Tracks
                  </button>
                </div>
              </div>

              {/* Research Goals & Progress */}
              <div className={`p-4 rounded-xl border ${borderCard} ${bgSurface} space-y-4 shadow-sm`}>
                <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Research Targets</span>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Weekly reading hours</span>
                      <span className="font-mono text-purple-400">12.5 / 15 hrs</span>
                    </div>
                    <div className="bg-slate-350 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-purple-600 h-full w-[83%]"></div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Consensus index rating</span>
                      <span className="font-mono text-blue-400">865 / 1000</span>
                    </div>
                    <div className="bg-slate-350 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-blue-500 h-full w-[86%]"></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Trending Topics & Suggested Tracks */}
              <div className={`p-4 rounded-xl border ${borderCard} ${bgSurface} space-y-3.5 shadow-sm`}>
                <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Suggested Vectors</span>
                
                <div className="space-y-3 text-xs">
                  {[
                    { title: "Nuclear Fusion Power", category: "Energy Systems", readTime: "5 min brief" },
                    { title: "Quantum Telemetry & Encryption", category: "Security Infrastructure", readTime: "8 min read" },
                    { title: "Semiconductor Supply Logistics", category: "Supply Chain Analytics", readTime: "12 min brief" }
                  ].map((sug, idx) => (
                    <div key={idx} className="flex justify-between items-start gap-2 hover:bg-[#161b22]/30 p-1.5 rounded transition-colors cursor-pointer">
                      <div className="space-y-0.5">
                        <span className="font-bold text-white block leading-tight">{sug.title}</span>
                        <span className="text-[10px] text-slate-500">{sug.category}</span>
                      </div>
                      <span className="text-[10px] text-purple-400 whitespace-nowrap bg-purple-500/10 px-1 py-0.5 rounded font-mono font-bold">{sug.readTime}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggested Researchers (People You May Know) */}
              <div className={`p-4 rounded-xl border ${borderCard} ${bgSurface} space-y-3.5 shadow-sm`}>
                <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Suggested Researchers</span>
                
                <div className="space-y-3 text-xs">
                  {suggestedUsers.slice(0, 3).map((sug) => (
                    <div key={sug.id} className="flex justify-between items-center gap-2 hover:bg-[#161b22]/30 p-1.5 rounded transition-all cursor-pointer">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-black border border-[#21262d] flex-shrink-0">
                          {sug.avatar_url ? (
                            <img src={sug.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                          ) : (
                            <span className="font-bold text-[9px] font-mono text-slate-500">
                              {sug.full_name.substring(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/profile?id=${sug.id}`}>
                            <span className="font-bold text-white block leading-tight hover:underline truncate">{sug.full_name}</span>
                          </Link>
                          <span className="text-[9px] text-slate-500 font-mono">@{sug.username}</span>
                        </div>
                      </div>
                      <Link href={`/profile?id=${sug.id}`}>
                        <button className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-650 border border-blue-500/20 text-blue-400 hover:text-white rounded text-[9px] font-mono uppercase font-bold transition-all whitespace-nowrap">
                          View
                        </button>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent AI Chats log widget */}
              <div className={`p-4 rounded-xl border ${borderCard} ${bgSurface} space-y-3 shadow-sm`}>
                <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Recent AI Interactions</span>
                <div className="space-y-2 text-xs">
                  <div className="p-2 bg-[#0a0c10] border border-[#21262d] rounded-lg space-y-1">
                    <span className="block font-bold text-white truncate leading-tight">MoE hardware parameters gating</span>
                    <span className="block text-[9px] text-slate-500">Yesterday • 14 sources cited</span>
                  </div>
                  <div className="p-2 bg-[#0a0c10] border border-[#21262d] rounded-lg space-y-1">
                    <span className="block font-bold text-white truncate leading-tight">Solid-state degradation limits</span>
                    <span className="block text-[9px] text-slate-500">2 days ago • 8 sources cited</span>
                  </div>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>


      {/* EDIT PROFILE MODAL DIALOG */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e1117] border border-[#21262d] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-[#161b22]">
              <div className="flex items-center gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowEditModal(false)}
                  className="text-slate-400 hover:text-white p-1 hover:bg-[#161b22] rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                <h3 className="text-base font-bold text-white font-sans">Edit profile settings</h3>
              </div>
              <button 
                type="submit" 
                form="edit-form"
                className="px-4 py-1.5 bg-white text-black hover:bg-slate-200 rounded-full text-xs font-bold transition-colors"
              >
                Save Updates
              </button>
            </div>

            {/* Edit Fields */}
            <form 
              id="edit-form"
              onSubmit={(e) => {
                e.preventDefault();
                saveProfile(editForm);
                setShowEditModal(false);
              }}
              className="p-5 space-y-4 max-h-[70vh] overflow-y-auto scroll-thin text-xs"
            >
              
              {/* Banner Selection */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Banner Theme</label>
                <div className="flex gap-2">
                  {(Object.keys(BANNER_STYLES) as Array<keyof typeof BANNER_STYLES>).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setEditForm({ ...editForm, bannerStyle: style })}
                      className={`flex-1 py-1.5 text-xs rounded-lg border capitalize font-semibold transition-all ${
                        editForm.bannerStyle === style
                          ? "bg-purple-600 border-purple-500 text-white"
                          : "bg-[#0a0c10] border-[#21262d] text-slate-500 hover:border-slate-800"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile Photo */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Profile Photo</label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center bg-[#0a0c10] border border-[#21262d] flex-shrink-0">
                    {editForm.avatar_url ? (
                      <img src={editForm.avatar_url} className="w-full h-full object-cover" alt="Preview" />
                    ) : (
                      <StylizedKLogo />
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 1024 * 1024) {
                          triggerToast("Image file size must be less than 1MB");
                          return;
                        }
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setEditForm({ ...editForm, avatar_url: reader.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="text-xs text-slate-400 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-purple-600/10 file:text-purple-400 hover:file:bg-purple-600/20 file:cursor-pointer"
                  />
                  {editForm.avatar_url && (
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, avatar_url: "" })}
                      className="px-2.5 py-1 bg-red-950/40 hover:bg-red-900/40 text-red-400 rounded-md text-[10px] font-bold uppercase transition-all"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="name">Name</label>
                <input
                  id="name"
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white"
                />
              </div>

              {/* Handle */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="handle">Handle</label>
                <input
                  id="handle"
                  type="text"
                  required
                  value={editForm.handle}
                  onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white"
                />
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="bio">Bio</label>
                <textarea
                  id="bio"
                  rows={2}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white resize-none"
                />
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="location">Location</label>
                <input
                  id="location"
                  type="text"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white"
                />
              </div>

              {/* Website */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="website">Website</label>
                <input
                  id="website"
                  type="text"
                  value={editForm.website}
                  onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white"
                />
              </div>

              {/* GitHub URL */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="github_url">GitHub URL</label>
                <input
                  id="github_url"
                  type="text"
                  value={editForm.github_url}
                  onChange={(e) => setEditForm({ ...editForm, github_url: e.target.value })}
                  className="w-full px-3 py-2 bg-[#0a0c10] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-white"
                  placeholder="github.com/username"
                />
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
