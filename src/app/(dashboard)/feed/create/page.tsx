"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Cpu, Sparkles, Send, Sliders, AlertCircle, 
  Quote, Image, FileText, Check, Loader2, Plus, X
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

export default function CreatePostPage() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Form Fields
  const [postType, setPostType] = useState<"post" | "article" | "note" | "poll">("post");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [selectedTrack, setSelectedTrack] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [status, setStatus] = useState<"published" | "draft" | "scheduled">("published");
  const [scheduledDate, setScheduledDate] = useState("");

  // Tracks list
  const [tracks, setTracks] = useState<any[]>([]);

  // Poll fields
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);

  // Media upload fields
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState("");
  const [uploadProgress, setUploadProgress] = useState(false);

  useEffect(() => {
    fetchTracks();
  }, []);

  const fetchTracks = async () => {
    try {
      const supabase = createClient();
      const { data } = await supabase.from("tracks").select("*");
      if (data) {
        setTracks(data);
        if (data.length > 0) setSelectedTrack(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError("File size must be less than 2MB.");
        return;
      }
      setError("");
      setMediaFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Resilient upload logic: tries Supabase storage bucket first, falls back to Base64
  const uploadAttachment = async (file: File, bucket: string): Promise<string> => {
    if (!user) return "";
    const supabase = createClient();
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;
    
    try {
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (err) {
      console.warn("Storage upload failed, falling back to base64 encoding:", err);
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!content.trim() && postType !== "poll") {
      setError("Please write some content.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      
      // Calculate completion score
      let completion = 40;
      if (title) completion += 20;
      if (selectedTrack) completion += 20;

      // 1. Submit core post
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          type: postType,
          title: title.trim() || null,
          content: content.trim(),
          tags: tagsInput.split(",").map(t => t.trim().toLowerCase()).filter(Boolean),
          track_id: selectedTrack || null,
          visibility,
          status,
          scheduled_at: status === "scheduled" && scheduledDate ? new Date(scheduledDate).toISOString() : null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (postError) throw postError;

      // 2. Upload media if present
      if (mediaFile && postData) {
        setUploadProgress(true);
        const bucketType = mediaFile.type.startsWith("image/") ? "posts" : "documents";
        const mediaUrl = await uploadAttachment(mediaFile, bucketType);
        
        await supabase
          .from("post_media")
          .insert({
            post_id: postData.id,
            media_url: mediaUrl,
            media_type: mediaFile.type.startsWith("image/") ? "image" : "document",
            file_name: mediaFile.name,
            file_size: mediaFile.size
          });
      }

      // 3. Create poll options if poll type
      if (postType === "poll" && postData) {
        const validOptions = pollOptions.map((o, idx) => ({ id: `opt_${idx}`, text: o.trim() })).filter(o => o.text);
        if (validOptions.length < 2) {
          throw new Error("Polls require at least two choices.");
        }
        await supabase
          .from("polls")
          .insert({
            post_id: postData.id,
            question: pollQuestion.trim() || "Choose an option:",
            options: validOptions,
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days default
          });
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/feed");
      }, 1500);

    } catch (err: any) {
      setError(err.message || "Failed to publish post.");
    } finally {
      setLoading(false);
      setUploadProgress(false);
    }
  };

  const handleAddPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, ""]);
    }
  };

  const handleRemovePollOption = (idx: number) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== idx));
    }
  };

  const handlePollOptionChange = (idx: number, val: string) => {
    const updated = [...pollOptions];
    updated[idx] = val;
    setPollOptions(updated);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0a0c10] text-[#e2e8f0] overflow-y-auto scroll-thin select-none">
      
      {/* Header Sticky */}
      <header className="sticky top-0 z-10 bg-[#0a0c10]/80 backdrop-blur-md border-b border-[#161b22] py-4">
        <div className="max-w-xl mx-auto w-full px-4 flex items-center justify-between">
          <Link href="/feed" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          <h1 className="text-sm font-bold text-white font-serif tracking-tight">Create Post Module</h1>
        </div>
      </header>

      {/* Creation form */}
      <div className="max-w-xl w-full mx-auto px-4 py-8 flex-1 flex flex-col justify-center">
        {success ? (
          <div className="text-center space-y-3 py-16">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center mx-auto text-emerald-400">
              <Check className="w-6 h-6 animate-pulse" />
            </div>
            <h2 className="text-base font-bold text-white font-sans">Synthesized successfully!</h2>
            <p className="text-xs text-slate-500">Injecting cognitive nodes into TXT directory...</p>
          </div>
        ) : (
          <form onSubmit={handlePublish} className="space-y-6">
            
            {error && (
              <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg">
                {error}
              </div>
            )}

            {/* Selector post types */}
            <div className="bg-[#0e1117] border border-[#21262d] p-1.5 rounded-xl flex gap-1 select-none">
              {(["post", "article", "note", "poll"] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setPostType(t); setError(""); }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    postType === t 
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  {t === "note" ? "Research Note" : t}
                </button>
              ))}
            </div>

            {/* Core Fields */}
            <div className="bg-[#0e1117] border border-[#21262d] p-5 rounded-2xl space-y-4">
              
              {/* Title (for articles and notes) */}
              {(postType === "article" || postType === "note") && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="title">Title</label>
                  <input
                    id="title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={postType === "article" ? "Speculative Decoding in Gated Mixture-of-Experts" : "Telemetry metrics log"}
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                  />
                </div>
              )}

              {/* Poll fields */}
              {postType === "poll" ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="question">Poll Question</label>
                    <input
                      id="question"
                      type="text"
                      required
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder="Best spec routing paradigm?"
                      className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Choices (Max 5)</label>
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => handlePollOptionChange(idx, e.target.value)}
                          placeholder={`Option ${idx + 1}`}
                          className="flex-1 px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePollOption(idx)}
                            className="p-1.5 bg-red-950/40 hover:bg-red-900/40 border border-red-900/40 rounded-lg text-red-400"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {pollOptions.length < 5 && (
                      <button
                        type="button"
                        onClick={handleAddPollOption}
                        className="text-[10px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Choice
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* Standard Content Box */
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="content">Content</label>
                  <textarea
                    id="content"
                    rows={6}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Contribute your research summaries, track telemetry, or share insights..."
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white resize-none scroll-thin"
                  />
                </div>
              )}

              {/* Tags */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="tags">Tags (Comma-separated)</label>
                <input
                  id="tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="ai, space, battery, policy"
                  className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                />
              </div>

              {/* Track Selector */}
              {tracks.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="track">Map to Research Track</label>
                  <select
                    id="track"
                    value={selectedTrack}
                    onChange={(e) => setSelectedTrack(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white cursor-pointer"
                  >
                    {tracks.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Upload document / image */}
              {postType !== "poll" && (
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Upload Attachment (Max 2MB)</label>
                  <div className="flex items-center gap-3">
                    {mediaPreview ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-black/40 border border-[#21262d] flex items-center justify-center flex-shrink-0">
                        {mediaFile?.type.startsWith("image/") ? (
                          <img src={mediaPreview} className="w-full h-full object-cover" alt="Preview" />
                        ) : (
                          <FileText className="w-6 h-6 text-blue-400" />
                        )}
                      </div>
                    ) : null}
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="text-xs text-slate-400 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-blue-600/10 file:text-blue-400 hover:file:bg-blue-600/20 file:cursor-pointer"
                    />
                    {mediaFile && (
                      <button
                        type="button"
                        onClick={() => { setMediaFile(null); setMediaPreview(""); }}
                        className="px-2.5 py-1 bg-red-950/40 hover:bg-red-900/40 text-red-400 rounded-md text-[10px] font-bold uppercase transition-all"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Status / Schedule Option */}
              <div className="grid grid-cols-2 gap-3 border-t border-[#161b22] pt-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white cursor-pointer"
                  >
                    <option value="published">Publish Now</option>
                    <option value="draft">Save Draft</option>
                    <option value="scheduled">Schedule Post</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white cursor-pointer"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>

              {/* Datepicker if scheduled */}
              {status === "scheduled" && (
                <div className="space-y-1.5 animate-fadeIn">
                  <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase" htmlFor="schedule_date">Publishing Time</label>
                  <input
                    id="schedule_date"
                    type="datetime-local"
                    required
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white cursor-pointer"
                  />
                </div>
              )}

            </div>

            <button
              type="submit"
              disabled={loading || uploadProgress}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              {(loading || uploadProgress) && <Loader2 className="w-4 h-4 animate-spin" />}
              {status === "draft" ? "Save Draft Settings" : status === "scheduled" ? "Schedule Publishing" : "Finalize & Launch Node"}
            </button>
          </form>
        )}
      </div>

    </div>
  );
}
