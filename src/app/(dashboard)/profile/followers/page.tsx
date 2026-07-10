"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  User, Search, ArrowUpDown, ChevronLeft, UserPlus, UserCheck, 
  Users, Activity, Loader2
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

interface FollowerItem {
  id: string;
  follower: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
    bio: string | null;
  };
  created_at: string;
  isFollowingBack?: boolean;
  activityCount?: number;
  mutualFriends?: string[];
}

export default function FollowersPage() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [followers, setFollowers] = useState<FollowerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "activity">("newest");
  const [toastMessage, setToastMessage] = useState("");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // 1. Resolve Target User Profile
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get("id");
      setProfileId(queryId || user?.id || null);
    }
  }, [user]);

  // 2. Fetch Followers Data
  const fetchFollowers = async () => {
    if (!profileId || !user) return;
    try {
      const supabase = createClient();

      // Get profile name
      const { data: targetProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", profileId)
        .single();
      if (targetProfile) {
        setProfileName(targetProfile.full_name || "TXT User");
      }

      // Query followers rows
      const { data: followerRows, error } = await supabase
        .from("followers")
        .select(`
          id,
          created_at,
          follower:profiles!follower_id(id, full_name, username, avatar_url, bio)
        `)
        .eq("following_id", profileId)
        .eq("status", "accepted");

      if (error) throw error;

      if (followerRows) {
        // Query current user's following list to check "isFollowingBack"
        const { data: myFollowing } = await supabase
          .from("followers")
          .select("following_id")
          .eq("follower_id", user.id)
          .eq("status", "accepted");

        const myFollowingIds = myFollowing ? myFollowing.map(f => f.following_id) : [];

        // Query posts table to compute activity count
        const { data: postLogs } = await supabase
          .from("posts")
          .select("author_id");
        
        // Calculate mutual friends
        // A mutual friend is a user who is followed by current user AND also follows/is followed by this follower
        const processed: FollowerItem[] = followerRows.map((row: any) => {
          const fid = row.follower.id;
          
          // Activity metrics
          const activityCount = postLogs ? postLogs.filter(p => p.author_id === fid).length : 0;
          
          // Mutual connections
          const isFollowingBack = myFollowingIds.includes(fid);
          
          return {
            id: row.id,
            follower: row.follower,
            created_at: row.created_at,
            isFollowingBack,
            activityCount,
            mutualFriends: isFollowingBack ? ["You"] : []
          };
        });

        setFollowers(processed);
      }
    } catch (e) {
      console.error("Failed to load followers:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowers();
  }, [profileId, user]);

  // 3. Toggle Follow Back action (with optimistic update)
  const handleFollowToggle = async (targetId: string, isFollowing: boolean) => {
    if (!user) return;

    // ── Optimistic update ─────────────────────────────────────────────────
    setFollowers(prev =>
      prev.map(f =>
        f.follower.id === targetId
          ? { ...f, isFollowingBack: !isFollowing }
          : f
      )
    );

    try {
      const supabase = createClient();
      if (isFollowing) {
        const { error } = await supabase
          .from("followers")
          .delete()
          .match({ follower_id: user.id, following_id: targetId });
        if (error) throw error;
        triggerToast("Unfollowed researcher");
      } else {
        const { error } = await supabase
          .from("followers")
          .insert({ follower_id: user.id, following_id: targetId, status: "accepted" });
        if (error) throw error;

        // Non-blocking notification
        supabase.from("notifications").insert({
          recipient_id: targetId,
          actor_id: user.id,
          type: "follow",
          title: "New Follower",
          message: "Someone followed you back.",
          entity_id: user.id,
          entity_type: "profile",
          is_read: false
        }).then(() => {});

        triggerToast("Following this researcher");
      }
    } catch (e) {
      // Roll back optimistic update on failure
      setFollowers(prev =>
        prev.map(f =>
          f.follower.id === targetId
            ? { ...f, isFollowingBack: isFollowing }
            : f
        )
      );
      triggerToast("Failed to update follow status");
    }
  };

  // 4. Real-time subscription — refresh list on any follower change
  useEffect(() => {
    if (!user || !profileId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`realtime-followers-page-${profileId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "followers", filter: `following_id=eq.${profileId}` },
        () => { fetchFollowers(); }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "followers", filter: `following_id=eq.${profileId}` },
        () => { fetchFollowers(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, profileId]);

  // 4. Filtering and Sorting logic
  const filtered = followers.filter(f => 
    f.follower.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.follower.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.follower.bio && f.follower.bio.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sortBy === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (sortBy === "activity") return (b.activityCount || 0) - (a.activityCount || 0);
    return 0;
  });

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0c10]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="text-xs font-mono text-slate-550 uppercase tracking-widest mt-3">Synthesizing social graph...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      
      {/* Toast message display */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0d1117] border border-blue-500/30 text-blue-400 font-mono text-xs px-4 py-3 rounded-xl">
          {toastMessage}
        </div>
      )}

      {/* Top Header navbar */}
      <header className="px-6 py-4 border-b border-[#161b22] bg-[#0c0f16]/40 flex items-center gap-3">
        <button 
          onClick={() => router.back()}
          className="p-1.5 hover:bg-[#161b22] rounded-lg text-slate-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-sm font-black text-white font-mono tracking-wider uppercase">Followers Grid</h1>
          <p className="text-[10px] text-slate-550 font-mono uppercase tracking-wide">Showing followers of {profileName}</p>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 p-6 overflow-y-auto max-w-2xl mx-auto w-full space-y-6">
        
        {/* Search and Filters Section */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search followers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full bg-[#07090e] border border-[#21262d] rounded-xl text-xs text-white placeholder-slate-650 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex border border-[#21262d] rounded-xl overflow-hidden self-start">
            {(["newest", "oldest", "activity"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setSortBy(mode)}
                className={`px-3 py-1.5 text-[10px] font-mono capitalize transition-all ${
                  sortBy === mode ? "bg-blue-600 text-white font-bold" : "bg-[#07090e] text-slate-500"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* List items rendering */}
        {sorted.length === 0 ? (
          <div className="text-center py-16 bg-[#07090e] border border-[#161b22] rounded-2xl p-6">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-2 animate-pulse" />
            <h3 className="text-sm font-bold text-white">No followers found</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">This user does not have any active following connections yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((item) => (
              <div 
                key={item.id} 
                className="p-4 bg-[#07090e] border border-[#161b22] rounded-2xl flex items-center justify-between gap-4 hover:border-slate-500 transition-all font-sans"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Avatar */}
                  <Link href={`/profile?id=${item.follower.id}`}>
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-black border border-[#21262d] flex-shrink-0 cursor-pointer">
                      {item.follower.avatar_url ? (
                        <img src={item.follower.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                      ) : (
                        <span className="font-bold text-[11px] font-mono text-slate-550">
                          {item.follower.full_name.substring(0,2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/profile?id=${item.follower.id}`}>
                        <span className="block text-xs font-bold text-white truncate hover:underline cursor-pointer">
                          {item.follower.full_name}
                        </span>
                      </Link>
                      <span className="text-[10px] text-slate-500 font-mono">@{item.follower.username}</span>
                    </div>
                    {item.follower.bio && <p className="text-[10px] text-slate-400 truncate max-w-sm">{item.follower.bio}</p>}
                    
                    {/* Mutual Friends indicator */}
                    <div className="flex items-center gap-2 pt-0.5 text-[9px] text-slate-550 font-mono">
                      <Activity className="w-3 h-3 text-purple-400" />
                      <span>{item.activityCount} published insights</span>
                      {item.isFollowingBack && (
                        <>
                          <span className="text-slate-650">•</span>
                          <span className="text-blue-400">Mutual connection</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Follow back toggle button */}
                {user && item.follower.id !== user.id && (
                  <button
                    onClick={() => handleFollowToggle(item.follower.id, !!item.isFollowingBack)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-mono uppercase font-bold transition-all flex items-center gap-1 flex-shrink-0 ${
                      item.isFollowingBack 
                        ? "bg-slate-800 text-slate-400 hover:bg-slate-700" 
                        : "bg-blue-600 hover:bg-blue-500 text-white"
                    }`}
                  >
                    {item.isFollowingBack ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Follow back</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
