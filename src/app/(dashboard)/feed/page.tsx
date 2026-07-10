"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Sparkles, MessageCircle, Repeat2, Heart, 
  Bookmark, Share, Send, Sliders, AlertCircle, Quote,
  Plus, Check, Trash2, ArrowUpRight, BarChart3
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

interface Post {
  id: string;
  author_id: string;
  type: string;
  title: string | null;
  content: string;
  tags: string[];
  track_id: string | null;
  visibility: string;
  status: string;
  comments_disabled: boolean;
  pinned: boolean;
  archived: boolean;
  views_count: number;
  reads_count: number;
  created_at: string;
  user: {
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
  track: {
    title: string;
    slug: string;
  } | null;
  likes: { user_id: string }[];
  bookmarks: { user_id: string }[];
  comments: { id: string }[];
  post_media: { id: string; media_url: string; media_type: string; file_name: string }[];
  polls: { id: string; question: string; options: { id: string; text: string }[] }[];
  poll_votes: { poll_id: string; user_id: string; option_id: string }[];
  
  // Computed values
  likesCount?: number;
  commentsCount?: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  followingAuthor?: boolean;
  rankScore?: number;
}

export default function FeedPage() {
  const { user, profile: authProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<"for-you" | "following" | "trending">("for-you");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);
  
  // Track follows & User connections
  const [followedTracks, setFollowedTracks] = useState<string[]>([]);
  const [followingUsers, setFollowingUsers] = useState<string[]>([]);
  const [allTracks, setAllTracks] = useState<any[]>([]);

  // Comment Modal state
  const [activeCommentPost, setActiveCommentPost] = useState<Post | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Trigger brief alert toasts
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  useEffect(() => {
    if (user) {
      fetchFeedDependencies();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchFeed();
    }
  }, [user, activeTab, followedTracks, followingUsers]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    const channel = supabase
      .channel("realtime-posts-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        () => {
          fetchFeed();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "followers" },
        () => {
          fetchFeedDependencies();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Fetch followed tracks and connections to use in ranking
  const fetchFeedDependencies = async () => {
    if (!user) return;
    try {
      const supabase = createClient();
      
      // Get track follows
      const { data: trackData } = await supabase
        .from("track_follows")
        .select("track_id")
        .eq("profile_id", user.id);
      if (trackData) {
        setFollowedTracks(trackData.map(t => t.track_id));
      }

      // Get user follows
      const { data: followData } = await supabase
        .from("followers")
        .select("following_id")
        .eq("follower_id", user.id)
        .eq("status", "accepted");
      if (followData) {
        setFollowingUsers(followData.map(u => u.following_id));
      }

      // Get all tracks to map client-side and bypass PostgREST cache issues
      const { data: tracksList } = await supabase
        .from("tracks")
        .select("id, title, slug");
      if (tracksList) {
        setAllTracks(tracksList);
      }
    } catch (e) {
      console.error("Error fetching feed dependencies", e);
    }
  };

  const fetchFeed = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const supabase = createClient();
      
      // 1. Fetch user bookmarks separately to prevent polymorphic join errors
      const { data: bookmarkData } = await supabase
        .from("bookmarks")
        .select("target_id")
        .eq("profile_id", user.id);
      const bookmarkedIds = bookmarkData ? bookmarkData.map((b: any) => b.target_id) : [];

      // 2. Query raw posts with relations
      const { data, error } = await supabase
        .from("posts")
        .select(`
          *,
          user:profiles!author_id(full_name, username, avatar_url),
          likes(user_id),
          comments(id, user_id, content),
          post_media(id, media_url, media_type, file_name),
          polls(
            id,
            question,
            options,
            poll_votes(poll_id, user_id, option_id)
          )
        `)
        .eq("status", "published")
        .eq("archived", false);

      if (error) throw error;

      if (data) {
        console.log("[DEBUG FEED] Load stats details:", {
          currentUserId: user.id,
          currentProfileId: authProfile?.id,
          postsReturnedCount: data.length,
          postsAuthors: data.map((p: any) => p.author_id),
          queryResult: data
        });
        // Map raw data and calculate scores for ranking algorithm
        const userInterests = authProfile?.interests || [];
        const processed: Post[] = data.map((post: any) => {
          let score = 0;
          
          // 1. Track matching
          if (post.track_id && followedTracks.includes(post.track_id)) {
            score += 30;
          }
          // 2. Author matching
          if (followingUsers.includes(post.author_id)) {
            score += 20;
          }
          // 3. User Interests Vector overlap
          if (post.tags && Array.isArray(post.tags)) {
            const overlapping = post.tags.filter(t => userInterests.includes(t));
            score += overlapping.length * 10;
          }

          const likesCount = post.likes ? post.likes.length : 0;
          const commentsCount = post.comments ? post.comments.length : 0;
          const engagement = (post.views_count || 0) + (likesCount * 3) + (commentsCount * 5);
          
          // 4. Time gravity decay
          const postDate = new Date(post.created_at).getTime();
          const ageInHours = (Date.now() - postDate) / (1000 * 60 * 60);
          const rankScore = (engagement + score) / Math.pow(ageInHours + 2, 1.8);

          const matchedTrack = allTracks.find(t => t.id === post.track_id);

          return {
            ...post,
            likesCount,
            commentsCount,
            likedByMe: post.likes ? post.likes.some((l: any) => l.user_id === user.id) : false,
            bookmarkedByMe: bookmarkedIds.includes(post.id),
            followingAuthor: followingUsers.includes(post.author_id),
            track: matchedTrack ? { title: matchedTrack.title, slug: matchedTrack.slug } : null,
            rankScore
          };
        });

        // Filter and sort
        let finalPosts = processed;
        if (activeTab === "following") {
          finalPosts = processed.filter(p => p.followingAuthor || p.author_id === user.id);
          // sort by date for following tab
          finalPosts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        } else if (activeTab === "trending") {
          // sort by raw engagements metrics
          finalPosts.sort((a, b) => {
            const scoreA = (a.likesCount || 0) + (a.commentsCount || 0) + (a.views_count || 0);
            const scoreB = (b.likesCount || 0) + (b.commentsCount || 0) + (b.views_count || 0);
            return scoreB - scoreA;
          });
        } else {
          // sort by calculated score for "For You"
          finalPosts.sort((a, b) => (b.rankScore || 0) - (a.rankScore || 0));
        }

        setPosts(finalPosts);
        setDbError(null);
      }
    } catch (err: any) {
      console.warn("Error loading feed data:", err);
      setDbError(err.message || "Table posts not configured in database.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLike = async (postId: string, currentlyLiked: boolean) => {
    if (!user) return;
    try {
      const supabase = createClient();
      if (currentlyLiked) {
        await supabase
          .from("likes")
          .delete()
          .match({ post_id: postId, user_id: user.id });
        triggerToast("Removed endorsement");
      } else {
        await supabase
          .from("likes")
          .insert({ post_id: postId, user_id: user.id });
        triggerToast("Post endorsed");

        const likedPost = posts.find(p => p.id === postId);
        if (likedPost && likedPost.author_id !== user.id) {
          await supabase.from("notifications").insert({
            recipient_id: likedPost.author_id,
            actor_id: user.id,
            type: "like",
            title: "Post Endorsed",
            message: `Someone endorsed your post: "${likedPost.content.substring(0, 30)}..."`,
            entity_id: postId,
            entity_type: "post",
            is_read: false
          });
        }
      }
      fetchFeed();
    } catch (e) {
      console.error("Like toggle failed", e);
    }
  };

  const handleToggleBookmark = async (postId: string, currentlyBookmarked: boolean) => {
    if (!user) return;
    try {
      const supabase = createClient();
      if (currentlyBookmarked) {
        await supabase
          .from("bookmarks")
          .delete()
          .match({ profile_id: user.id, target_id: postId, target_type: 'article' });
        triggerToast("Removed bookmark");
      } else {
        await supabase
          .from("bookmarks")
          .insert({ profile_id: user.id, target_id: postId, target_type: 'article' });
        triggerToast("Bookmarked successfully");

        const bookmarkedPost = posts.find(p => p.id === postId);
        if (bookmarkedPost && bookmarkedPost.author_id !== user.id) {
          await supabase.from("notifications").insert({
            recipient_id: bookmarkedPost.author_id,
            actor_id: user.id,
            type: "bookmark",
            title: "Post Bookmarked",
            message: `Someone bookmarked your post.`,
            entity_id: postId,
            entity_type: "post",
            is_read: false
          });
        }
      }
      fetchFeed();
    } catch (e) {
      console.error("Bookmark toggle failed", e);
    }
  };

  const handleToggleFollow = async (authorId: string, currentlyFollowing: boolean) => {
    if (!user || authorId === user.id) return;
    try {
      const supabase = createClient();
      if (currentlyFollowing) {
        await supabase
          .from("followers")
          .delete()
          .match({ follower_id: user.id, following_id: authorId });
        triggerToast("Unfollowed author");
      } else {
        const { data: targetSettings } = await supabase
          .from("user_settings")
          .select("privacy_settings")
          .eq("user_id", authorId)
          .maybeSingle();

        const isPrivate = targetSettings?.privacy_settings?.profile_visibility === "private";
        const statusVal = isPrivate ? "pending" : "accepted";

        await supabase
          .from("followers")
          .insert({ follower_id: user.id, following_id: authorId, status: statusVal });

        await supabase.from("notifications").insert({
          recipient_id: authorId,
          actor_id: user.id,
          type: "follow",
          title: isPrivate ? "Follow Request" : "New Follower",
          message: isPrivate ? "Someone sent you a follow request." : "Someone started following you.",
          entity_id: user.id,
          entity_type: "profile",
          is_read: false
        });

        triggerToast(isPrivate ? "Follow request sent" : "Following author");
      }
      fetchFeedDependencies();
    } catch (e) {
      console.error("Connection update failed", e);
    }
  };

  const handleCastVote = async (pollId: string, optionId: string) => {
    if (!user) return;
    try {
      const supabase = createClient();
      // Remove existing vote for this poll if any (one vote limit)
      await supabase
        .from("poll_votes")
        .delete()
        .match({ poll_id: pollId, user_id: user.id });

      // Insert new vote
      await supabase
        .from("poll_votes")
        .insert({ poll_id: pollId, user_id: user.id, option_id: optionId });

      triggerToast("Vote recorded");
      fetchFeed();
    } catch (e) {
      console.error("Voting failed", e);
    }
  };

  const openComments = async (post: Post) => {
    setActiveCommentPost(post);
    setCommentText("");
    setLoadingComments(true);
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("comments")
        .select(`
          *,
          user:profiles!user_id(full_name, username, avatar_url)
        `)
        .eq("post_id", post.id)
        .order("created_at", { ascending: true });
      if (data) setCommentsList(data);
    } catch (e) {
      console.error("Error reading comments", e);
    } finally {
      setLoadingComments(false);
    }
  };

  const handlePostComment = async () => {
    if (!user || !activeCommentPost || !commentText.trim()) return;
    try {
      const supabase = createClient();
      await supabase
        .from("comments")
        .insert({
          post_id: activeCommentPost.id,
          user_id: user.id,
          content: commentText.trim()
        });

      if (activeCommentPost.author_id !== user.id) {
        await supabase.from("notifications").insert({
          recipient_id: activeCommentPost.author_id,
          actor_id: user.id,
          type: "comment",
          title: "New Comment",
          message: `Someone commented on your post: "${commentText.trim().substring(0, 30)}..."`,
          entity_id: activeCommentPost.id,
          entity_type: "post",
          is_read: false
        });
      }

      setCommentText("");
      openComments(activeCommentPost);
      fetchFeed();
      triggerToast("Comment published");
    } catch (e) {
      console.error("Comment submission failed", e);
    }
  };

  // Filter posts based on search query
  const filteredPosts = posts.filter(p => {
    const pUser = p.user || { full_name: "" };
    return (
      p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.title && p.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      pUser.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  });

  return (
    <div className="flex-1 flex bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none relative">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-950 border border-emerald-500 text-emerald-400 px-4 py-2 rounded-xl text-xs font-bold shadow-xl animate-fadeIn">
          {toastMessage}
        </div>
      )}

      {/* Main Center feed panel */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Top Header tab selector */}
        <header className="sticky top-0 z-10 bg-[#0a0c10]/80 backdrop-blur-md border-b border-[#161b22] flex flex-col flex-shrink-0">
          <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 flex flex-col">
            <div className="py-4 flex justify-between items-center">
              <h1 className="text-md font-bold text-white font-serif tracking-tight">Information Feeds</h1>
              <div className="relative w-48">
                <input
                  type="text"
                  placeholder="Search feeds..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#0e1117] border border-[#21262d] rounded-lg py-1 px-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex w-full border-t border-[#161b22]/50 text-xs font-bold text-slate-400">
              <button
                onClick={() => setActiveTab("for-you")}
                className="flex-1 py-3.5 text-center hover:bg-[#161b22]/20 relative transition-colors"
              >
                <span className={activeTab === "for-you" ? "text-white" : ""}>Curated For You</span>
                {activeTab === "for-you" && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-blue-500 rounded-full"></span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("following")}
                className="flex-1 py-3.5 text-center hover:bg-[#161b22]/20 relative transition-colors"
              >
                <span className={activeTab === "following" ? "text-white" : ""}>Following Authors</span>
                {activeTab === "following" && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-blue-500 rounded-full"></span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("trending")}
                className="flex-1 py-3.5 text-center hover:bg-[#161b22]/20 relative transition-colors"
              >
                <span className={activeTab === "trending" ? "text-white" : ""}>Trending Insights</span>
                {activeTab === "trending" && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-blue-500 rounded-full"></span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Feeds stream container */}
        <div className="flex-1 overflow-y-auto scroll-thin divide-y divide-[#161b22]">
          <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 divide-y divide-[#161b22]/70 py-4">
            
            {dbError ? (
              <div className="p-6 bg-red-950/25 border border-red-500/30 rounded-2xl space-y-4 max-w-xl mx-auto my-8 text-center animate-fadeIn">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto animate-pulse" />
                <h3 className="text-sm font-bold text-white font-sans">Database Query Exception</h3>
                <div className="p-2.5 bg-black/60 border border-[#21262d] rounded-lg text-left text-[11px] text-red-400 font-mono select-all break-all leading-normal">
                  {dbError}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                  If the above error mentions a missing relation, ensure you have executed the unified schema script in your **Supabase SQL Editor**:
                </p>
                <div className="bg-black/40 p-2.5 rounded-lg border border-[#161b22] text-left text-[10px] text-slate-500 font-mono select-all break-all">
                  C:\Users\user\.gemini\antigravity-ide\brain\1ab5f104-b682-4280-941b-13ff78dbc4d0\feed_schema.sql
                </div>
              </div>
            ) : loading ? (
              // Loading Skeleton
              <div className="space-y-6 pt-4 animate-pulse">
                {[1, 2, 3].map(n => (
                  <div key={n} className="bg-[#0e1117] p-5 rounded-2xl border border-[#21262d] space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-800"></div>
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3 w-1/4 bg-slate-850 rounded"></div>
                        <div className="h-2.5 w-1/6 bg-slate-850 rounded"></div>
                      </div>
                    </div>
                    <div className="h-4 bg-slate-800 rounded w-full"></div>
                    <div className="h-4 bg-slate-800 rounded w-5/6"></div>
                  </div>
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              // Empty State
              <div className="text-center py-16 space-y-3">
                <AlertCircle className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
                <h3 className="text-sm font-bold text-white font-sans">No relevant insights found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try following other tracks and users, or search for different topics to populate your custom feed.
                </p>
              </div>
            ) : (
              // Feed cards list
              filteredPosts.map((post) => {
                const postUser = post.user || {
                  full_name: "Anonymous",
                  username: "anonymous",
                  avatar_url: null
                };

                return (
                  <div key={post.id} className="py-5 flex flex-col gap-4 group transition-all duration-300">

                    {/* Card Header */}
                    <div className="flex items-center justify-between">
                      {/* Author link */}
                      <Link href={`/profile?id=${post.author_id}`} className="flex items-center gap-3 cursor-pointer group/author">
                        <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center select-none bg-black border border-[#21262d] group-hover/author:border-slate-500 transition-all">
                          {postUser.avatar_url ? (
                            <img src={postUser.avatar_url} className="w-full h-full object-cover" alt="User avatar" />
                          ) : (
                            <span className="font-bold font-mono text-[10px] text-slate-400">
                              {postUser.full_name.substring(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-bold text-white leading-tight group-hover/author:underline">{postUser.full_name}</span>
                            <span className="text-[10px] text-slate-500 leading-none">@{postUser.username}</span>
                          </div>
                          <span className="text-[9px] text-slate-600 font-mono">
                            {new Date(post.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </Link>

                      {/* Right actions */}
                      <div className="flex items-center gap-2">
                        {post.track && (
                          <span className="text-[9px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-mono uppercase tracking-wide">
                            {post.track.title}
                          </span>
                        )}
                        {user && post.author_id !== user.id && (
                          <button
                            onClick={() => handleToggleFollow(post.author_id, !!post.followingAuthor)}
                            className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase transition-all ${
                              post.followingAuthor
                                ? "bg-slate-800 text-slate-400 border border-[#21262d]"
                                : "bg-blue-600 hover:bg-blue-500 text-white"
                            }`}
                          >
                            {post.followingAuthor ? "Following" : "Follow"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Body Content */}
                    <div className="space-y-3 pl-0 sm:pl-12">
                      {post.title && (
                        <h4 className="text-sm font-bold text-white leading-tight font-serif">{post.title}</h4>
                      )}
                      <p className="text-xs leading-relaxed text-slate-300 font-sans whitespace-pre-wrap">
                        {post.content}
                      </p>

                      {/* Media */}
                      {post.post_media && post.post_media.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {post.post_media.map((media) => (
                            <div key={media.id} className="relative rounded-xl border border-[#21262d] overflow-hidden bg-black/40">
                              {media.media_type === "image" ? (
                                <img src={media.media_url} className="w-full max-h-48 object-cover" alt="Attachment" />
                              ) : (
                                <div className="p-4 flex items-center justify-between text-xs">
                                  <span className="font-mono truncate max-w-[150px]">{media.file_name || "Document"}</span>
                                  <a href={media.media_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1">
                                    Download <ArrowUpRight className="w-3 h-3" />
                                  </a>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Polls */}
                      {post.polls && post.polls.length > 0 && post.polls.map((poll: any) => {
                        const pollVotes = poll.poll_votes || [];
                        const totalVotes = pollVotes.length;
                        const hasVoted = pollVotes.some((v: any) => v.user_id === user?.id);
                        return (
                          <div key={poll.id} className="p-4 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 pt-2 mt-2">
                            <span className="block text-xs font-bold text-white">{poll.question}</span>
                            <div className="space-y-2">
                              {poll.options.map((opt: any) => {
                                const voteCount = pollVotes.filter((v: any) => v.option_id === opt.id).length;
                                const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                                const selected = pollVotes.some((v: any) => v.user_id === user?.id && v.option_id === opt.id);
                                return (
                                  <button
                                    key={opt.id}
                                    onClick={() => handleCastVote(poll.id, opt.id)}
                                    className={`w-full relative py-2.5 px-4 rounded-lg border text-left text-xs font-semibold overflow-hidden transition-all flex justify-between items-center ${
                                      selected ? "bg-blue-600/10 border-blue-500 text-white" : "bg-[#07090e] border-[#21262d] text-slate-300 hover:border-slate-500"
                                    }`}
                                  >
                                    {hasVoted && (
                                      <div style={{ width: `${percentage}%` }} className="absolute left-0 top-0 bottom-0 bg-blue-600/10 pointer-events-none" />
                                    )}
                                    <span className="relative z-10 flex items-center gap-2">
                                      {selected && <Check className="w-3.5 h-3.5 text-blue-400" />}
                                      {opt.text}
                                    </span>
                                    {hasVoted && (
                                      <span className="relative z-10 text-[10px] font-mono text-slate-400">{percentage}% ({voteCount})</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}

                      {/* Tags */}
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {post.tags.map((tag, i) => (
                            <span key={i} className="text-[9px] bg-[#161b22] border border-[#21262d] text-slate-400 px-2 py-0.5 rounded font-mono">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Footer engagement */}
                      <div className="flex items-center justify-between text-slate-500 pt-3 max-w-sm text-xs select-none">
                        <button onClick={() => openComments(post)} className="flex items-center gap-1.5 hover:text-blue-500 transition-colors">
                          <MessageCircle className="w-4 h-4" />
                          <span>{post.commentsCount || 0}</span>
                        </button>
                        <button
                          onClick={() => handleToggleLike(post.id, !!post.likedByMe)}
                          className={`flex items-center gap-1.5 transition-colors ${post.likedByMe ? "text-pink-600 font-semibold" : "hover:text-pink-500"}`}
                        >
                          <Heart className={`w-4 h-4 ${post.likedByMe ? "fill-pink-600 text-pink-600" : ""}`} />
                          <span>{post.likesCount || 0}</span>
                        </button>
                        <button
                          onClick={() => handleToggleBookmark(post.id, !!post.bookmarkedByMe)}
                          className={`flex items-center gap-1.5 transition-colors ${post.bookmarkedByMe ? "text-blue-500" : "hover:text-blue-500"}`}
                        >
                          <Bookmark className={`w-4 h-4 ${post.bookmarkedByMe ? "fill-blue-500 text-blue-500" : ""}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

          </div>
        </div>
      </main>

      {/* COMMENTS DRAWER MODAL OVERLAY */}
      {activeCommentPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#0e1117] border-l border-[#21262d] w-full max-w-md h-full flex flex-col justify-between shadow-2xl animate-slideLeft">
            
            {/* Header */}
            <div className="p-4 border-b border-[#161b22] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Discussions</h3>
              <button 
                onClick={() => setActiveCommentPost(null)}
                className="text-slate-400 hover:text-white text-xs font-bold font-mono uppercase"
              >
                Close
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-4">
              <div className="border-b border-[#161b22] pb-4 space-y-2">
                <span className="text-[10px] text-slate-500 uppercase font-mono">Cognitive Prompt</span>
                <p className="text-xs text-slate-300 font-sans italic">{activeCommentPost.content}</p>
              </div>

              {loadingComments ? (
                <div className="text-center py-6 text-slate-500 text-xs font-mono">Syncing thread parameters...</div>
              ) : commentsList.length === 0 ? (
                <div className="text-center py-12 text-slate-600 text-xs font-sans">No discussion nodes in this thread.</div>
              ) : (
                commentsList.map((comm) => (
                  <div key={comm.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-white">{comm.user?.full_name || "Researcher"}</span>
                      <span className="text-slate-500 font-mono">@{comm.user?.username}</span>
                    </div>
                    <p className="text-xs text-slate-350 bg-[#07090e] p-2.5 rounded-lg border border-[#21262d]">{comm.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Editor Input */}
            <div className="p-4 border-t border-[#161b22] bg-[#0a0c10] flex gap-2">
              <input
                type="text"
                placeholder="Contribute to discussion..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePostComment()}
                className="flex-1 bg-[#0e1117] border border-[#21262d] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handlePostComment}
                disabled={!commentText.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-40"
              >
                Send
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
