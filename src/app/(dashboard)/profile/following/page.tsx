"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Search, ChevronLeft, UserCheck, UserX, Users, Loader2
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

interface FollowingItem {
  id: string;
  following: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
    bio: string | null;
  };
  created_at: string;
}

export default function FollowingPage() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [followingList, setFollowingList] = useState<FollowingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // 1. Resolve Target Profile ID
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get("id");
      setProfileId(queryId || user?.id || null);
    }
  }, [user]);

  // 2. Fetch Following List
  const fetchFollowing = async () => {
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

      // Query followers table (where the target user is the follower_id)
      const { data: rows, error } = await supabase
        .from("followers")
        .select(`
          id,
          created_at,
          following:profiles!following_id(id, full_name, username, avatar_url, bio)
        `)
        .eq("follower_id", profileId)
        .eq("status", "accepted");

      if (error) throw error;
      if (rows) {
        setFollowingList(rows as any);
      }
    } catch (e) {
      console.error("Failed to load following list:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowing();
  }, [profileId, user]);

  // 3. Unfollow action trigger (with optimistic update)
  const handleUnfollow = async (targetId: string) => {
    if (!user) return;

    // Optimistic: remove from list immediately
    const snapshot = followingList;
    setFollowingList(prev => prev.filter(f => f.following.id !== targetId));

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("followers")
        .delete()
        .match({ follower_id: user.id, following_id: targetId });

      if (error) throw error;
      triggerToast("Unfollowed researcher");
    } catch (e) {
      // Roll back on failure
      setFollowingList(snapshot);
      triggerToast("Unfollow action failed");
    }
  };

  // 4. Real-time subscription — refresh list on follower changes
  useEffect(() => {
    if (!user || !profileId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`realtime-following-page-${profileId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "followers", filter: `follower_id=eq.${profileId}` },
        () => { fetchFollowing(); }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "followers", filter: `follower_id=eq.${profileId}` },
        () => { fetchFollowing(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, profileId]);

  // 4. Filters
  const filtered = followingList.filter(f => 
    f.following.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.following.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.following.bio && f.following.bio.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0c10]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="text-xs font-mono text-slate-550 uppercase tracking-widest mt-3">Synthesizing connections graph...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      
      {/* Toast popup */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0d1117] border border-blue-500/30 text-blue-400 font-mono text-xs px-4 py-3 rounded-xl">
          {toastMessage}
        </div>
      )}

      {/* Header toolbar */}
      <header className="px-6 py-4 border-b border-[#161b22] bg-[#0c0f16]/40 flex items-center gap-3">
        <button 
          onClick={() => router.back()}
          className="p-1.5 hover:bg-[#161b22] rounded-lg text-slate-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-sm font-black text-white font-mono tracking-wider uppercase">Following List</h1>
          <p className="text-[10px] text-slate-550 font-mono uppercase tracking-wide">Showing researchers followed by {profileName}</p>
        </div>
      </header>

      {/* Main Container panel */}
      <div className="flex-1 p-6 overflow-y-auto max-w-2xl mx-auto w-full space-y-6">
        
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search following..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 w-full bg-[#07090e] border border-[#21262d] rounded-xl text-xs text-white placeholder-slate-650 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Listings */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-[#07090e] border border-[#161b22] rounded-2xl p-6">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-2 animate-pulse" />
            <h3 className="text-sm font-bold text-white">Not following anyone</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">Explore feeds and tracks to connect with other research nodes.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div 
                key={item.id} 
                className="p-4 bg-[#07090e] border border-[#161b22] rounded-2xl flex items-center justify-between gap-4 hover:border-slate-500 transition-all font-sans"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Avatar link */}
                  <Link href={`/profile?id=${item.following.id}`}>
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-black border border-[#21262d] flex-shrink-0 cursor-pointer">
                      {item.following.avatar_url ? (
                        <img src={item.following.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                      ) : (
                        <span className="font-bold text-[11px] font-mono text-slate-550">
                          {item.following.full_name.substring(0,2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/profile?id=${item.following.id}`}>
                        <span className="block text-xs font-bold text-white truncate hover:underline cursor-pointer">
                          {item.following.full_name}
                        </span>
                      </Link>
                      <span className="text-[10px] text-slate-500 font-mono">@{item.following.username}</span>
                    </div>
                    {item.following.bio && <p className="text-[10px] text-slate-400 truncate max-w-sm">{item.following.bio}</p>}
                  </div>
                </div>

                {/* Following button widget (allows unfollow) */}
                {user && item.following.id !== user.id && (
                  <button
                    onClick={() => handleUnfollow(item.following.id)}
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-red-950/20 hover:text-red-400 hover:border-red-900/35 border border-transparent rounded-xl text-[10px] font-mono uppercase font-bold text-slate-400 transition-all flex items-center gap-1 flex-shrink-0 group"
                  >
                    <UserCheck className="w-3.5 h-3.5 group-hover:hidden" />
                    <UserX className="w-3.5 h-3.5 hidden group-hover:block text-red-400 animate-pulse" />
                    <span className="group-hover:hidden">Following</span>
                    <span className="hidden group-hover:inline text-red-400">Unfollow</span>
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
