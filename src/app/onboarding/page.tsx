"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Check, ChevronRight, ArrowLeft, Brain, Cpu, Rocket, 
  Globe, Heart, Landmark, Leaf, Shield, Microscope,
  User, FileText, MapPin, Link2, Github
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-context";

const StylizedKLogo = ({ className = "w-full h-full" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="black" />
    <path d="M 33 18 L 47 18 L 47 43 L 68 18 L 81 18 L 53 50 L 81 82 L 68 82 L 47 57 L 47 82 L 33 82 Z" fill="white" fillRule="evenodd" clipRule="evenodd" />
  </svg>
);

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile: authProfile, loading: authLoading, refreshProfile } = useAuth();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Profile Details State
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Step 2: Interests State
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "AI & ML", "Biotechnology", "Space Science"
  ]);

  // Step 3: Personalization State
  const [readingSpeed, setReadingSpeed] = useState("Medium");
  const [contentDepth, setContentDepth] = useState("Balanced");
  const [updateFrequency, setUpdateFrequency] = useState("Multiple times");
  const [selectedTracks, setSelectedTracks] = useState<string[]>([
    "Artificial Intelligence", "Space & Exploration"
  ]);

  // Redirect to login or profile page based on onboarding state
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login");
      } else if (authProfile?.onboarding_completed) {
        router.push("/profile");
      }
    }
  }, [user, authProfile, authLoading]);

  // Prepopulate form once profile loads from database
  useEffect(() => {
    if (authProfile) {
      setUsername(authProfile.username || "");
      setBio(authProfile.bio || "");
      setLocation(authProfile.location || "");
      setWebsite(authProfile.website || "");
      setGithubUrl(authProfile.github_url || "");
      setAvatarUrl(authProfile.avatar_url || "");
    }
  }, [authProfile]);

  const interestCategories = [
    {
      name: "Technology",
      tags: [
        { label: "AI & ML", icon: Cpu },
        { label: "Startups & VC", icon: Landmark },
        { label: "Software Engineering", icon: Cpu },
        { label: "Biotechnology", icon: Microscope },
        { label: "Hardware & Chips", icon: Cpu },
        { label: "Space Science", icon: Rocket }
      ]
    },
    {
      name: "Finance",
      tags: [
        { label: "Markets & Investing", icon: Landmark },
        { label: "Macroeconomics", icon: Landmark },
        { label: "Cryptocurrency", icon: Landmark },
        { label: "Venture Capital", icon: Landmark }
      ]
    },
    {
      name: "Policy",
      tags: [
        { label: "Geopolitics", icon: Globe },
        { label: "Regulation & Tech", icon: Globe },
        { label: "Energy & Climate", icon: Leaf },
        { label: "Defense & Security", icon: Shield }
      ]
    },
    {
      name: "Science",
      tags: [
        { label: "Quantum Computing", icon: Cpu },
        { label: "Neuroscience", icon: Brain },
        { label: "Genetics", icon: Microscope },
        { label: "Physics", icon: Microscope }
      ]
    }
  ];

  const handleToggleInterest = (tag: string) => {
    if (selectedInterests.includes(tag)) {
      setSelectedInterests(selectedInterests.filter(t => t !== tag));
    } else {
      setSelectedInterests([...selectedInterests, tag]);
    }
  };

  const tracksList = [
    { name: "Artificial Intelligence", description: "LLMs, reasoning systems, and computing trends.", icon: Cpu },
    { name: "Space & Exploration", description: "Missions, commercial launchers, and cosmic telemetry.", icon: Rocket },
    { name: "Tech & Startups", description: "Venture updates and software architecture.", icon: Cpu },
    { name: "Finance & Markets", description: "Macroeconomics, indices, and asset trends.", icon: Landmark },
    { name: "Climate & Energy", description: "Nuclear fusion, grids, and renewable updates.", icon: Leaf }
  ];

  const handleToggleTrack = (trackName: string) => {
    if (selectedTracks.includes(trackName)) {
      setSelectedTracks(selectedTracks.filter(t => t !== trackName));
    } else {
      setSelectedTracks([...selectedTracks, trackName]);
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!user) return;
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // 1. Calculate profile completion percentage based on inputs
      let completion = 40; // baseline email signup + trigger setup
      if (username) completion += 15;
      if (bio) completion += 15;
      if (location) completion += 10;
      if (website || githubUrl) completion += 10;
      if (selectedInterests.length > 0) completion += 10;
      completion = Math.min(completion, 100);

      // 2. Save profile updates to Supabase
      console.log("[DEBUG ONBOARDING] Submitting updates to Supabase profiles:", {
        userId: user.id,
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        location: location.trim(),
        website: website.trim(),
        github_url: githubUrl.trim(),
        interests: selectedInterests,
        profile_completion: completion,
        onboarding_completed: true
      });

      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          email: user.email,
          username: username.trim().toLowerCase(),
          bio: bio.trim(),
          location: location.trim(),
          website: website.trim(),
          github_url: githubUrl.trim(),
          avatar_url: avatarUrl,
          interests: selectedInterests,
          profile_completion: completion,
          onboarding_completed: true,
          updated_at: new Date().toISOString()
        });

      if (updateError) {
        console.error("[DEBUG ONBOARDING] Supabase update query failed:", updateError);
        if (updateError.message.includes("profiles_username_key")) {
          throw new Error("This username is already taken. Please choose another one.");
        }
        throw new Error(updateError.message);
      }

      console.log("[DEBUG ONBOARDING] Profiles table updated successfully. onboarding_completed is TRUE.");

      // 3. Follow tracks by inserting follows if track tables exist (gracefully catch errors)
      for (const trackName of selectedTracks) {
        try {
          const { data: trackData } = await supabase
            .from("tracks")
            .select("id")
            .eq("title", trackName)
            .maybeSingle();

          if (trackData?.id) {
            await supabase
              .from("track_follows")
              .insert({ profile_id: user.id, track_id: trackData.id });
          }
        } catch (e) {
          // Ignore table issues or follow constraints in early database states
        }
      }

      // 4. Refresh global session state and redirect
      console.log("[DEBUG ONBOARDING] Refreshing global profile context...");
      await refreshProfile();
      console.log("[DEBUG ONBOARDING] Redirecting user to destination: /feed");
      router.push("/feed");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen w-screen bg-[#07090e] text-slate-100 flex items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 font-mono">Verifying network node credentials...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#07090e] text-slate-100 font-sans flex flex-col justify-between p-6 sm:p-12 overflow-y-auto scroll-thin select-none">
      
      {/* Header */}
      <div className="flex justify-between items-center w-full max-w-2xl mx-auto flex-shrink-0">
        <div className="flex items-center gap-1">
          <span className="font-mono font-black text-sm tracking-wider text-white">TXT</span>
          <span className="w-1 h-1 rounded-full bg-blue-500 mt-1"></span>
        </div>
        <Link href="/feed" className="text-xs text-slate-500 hover:text-white transition-colors">
          Skip wizard
        </Link>
      </div>

      {/* Main Container */}
      <div className="max-w-xl w-full mx-auto my-8 space-y-8 flex-1 flex flex-col justify-center">
        
        {/* Stepper */}
        <div className="flex items-center justify-center gap-4 text-xs font-semibold w-full max-w-xs mx-auto">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full border flex items-center justify-center font-bold font-mono transition-all text-xs ${
                step >= s ? "bg-blue-600 border-blue-500 text-white" : "border-slate-800 text-slate-500 bg-[#0e1117]"
              }`}>
                {s}
              </div>
              {s < 3 && <div className={`w-8 h-[1px] bg-slate-800 transition-colors ${step > s ? "bg-blue-500" : ""}`}></div>}
            </div>
          ))}
        </div>

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg max-w-md mx-auto w-full">
            {error}
          </div>
        )}

        {/* STEP 1: DEFINE PROFILE DETAILS */}
        {step === 1 && (
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (username.length < 3) {
                setError("Username must be at least 3 characters.");
                return;
              }
              if (/\s/.test(username)) {
                setError("Username cannot contain spaces.");
                return;
              }
              setError("");
              setStep(2);
            }} 
            className="space-y-6 animate-fadeIn"
          >
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-serif">Setup your TXT identity</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Set up your handle and bio details so researchers can trace your contributions.
              </p>
            </div>

            <div className="space-y-4 bg-[#0e1117] border border-[#21262d] p-5 rounded-2xl">
              {/* Profile Photo */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-400">Profile Photo</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl border border-[#21262d] bg-[#07090e] overflow-hidden flex items-center justify-center select-none flex-shrink-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} className="w-full h-full object-cover" alt="Profile Preview" />
                    ) : (
                      <StylizedKLogo className="w-full h-full" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 1024 * 1024) {
                            setError("Image file size must be less than 1MB");
                            return;
                          }
                          setError("");
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setAvatarUrl(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="text-xs text-slate-400 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-blue-600/10 file:text-blue-400 hover:file:bg-blue-600/20 file:cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-500">Supported formats: JPG, PNG, GIF. Max size 1MB.</p>
                  </div>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl("")}
                      className="px-2.5 py-1 bg-red-950/40 hover:bg-red-900/40 text-red-400 rounded-md text-[10px] font-bold uppercase transition-all"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Username */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400" htmlFor="username">Handle / Username</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-500 text-sm">@</span>
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                    className="w-full pl-7 pr-3.5 py-2 text-sm bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                    placeholder="kalyan_goud"
                  />
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400" htmlFor="bio">Research Bio</label>
                <textarea
                  id="bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white resize-none"
                  placeholder="student & researcher in information architecture..."
                />
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400" htmlFor="location">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    id="location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white"
                    placeholder="Hyderabad, India"
                  />
                </div>
              </div>

              {/* Website */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400" htmlFor="website">Website</label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      id="website"
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650"
                      placeholder="myportfolio.com"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400" htmlFor="github">GitHub URL</label>
                  <div className="relative">
                    <Github className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      id="github"
                      type="text"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650"
                      placeholder="github.com/handle"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-colors flex items-center justify-center gap-1.5"
            >
              Continue to Interests <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 2: CHOOSE INTERESTS */}
        {step === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-serif">What topics interest you?</h2>
              <p className="text-xs text-slate-500">
                Select vectors to customize your daily knowledge curation streams.
              </p>
            </div>

            <div className="space-y-5 bg-[#0e1117] border border-[#21262d] p-5 rounded-2xl max-h-[350px] overflow-y-auto scroll-thin">
              {interestCategories.map((category) => (
                <div key={category.name} className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">{category.name}</span>
                  <div className="flex flex-wrap gap-2">
                    {category.tags.map((tag) => {
                      const isSelected = selectedInterests.includes(tag.label);
                      const TagIcon = tag.icon;
                      return (
                        <button
                          key={tag.label}
                          type="button"
                          onClick={() => handleToggleInterest(tag.label)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all flex items-center gap-2 select-none ${
                            isSelected
                              ? "bg-blue-600/10 border-blue-500 text-blue-400"
                              : "bg-[#07090e] border-[#21262d] text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <TagIcon className="w-3.5 h-3.5" />
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 py-3 border border-[#21262d] hover:bg-[#161b22] text-slate-400 hover:text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={selectedInterests.length < 1}
                onClick={() => setStep(3)}
                className="w-2/3 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                Continue to Personalize <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PERSONALIZE */}
        {step === 3 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-serif">Setup feeds and tracks</h2>
              <p className="text-xs text-slate-500">
                Determine the granularity of AI synthesis notifications.
              </p>
            </div>

            <div className="space-y-4 bg-[#0e1117] border border-[#21262d] p-5 rounded-2xl max-h-[350px] overflow-y-auto scroll-thin text-xs">
              
              {/* Select Tracks */}
              <div className="space-y-2">
                <span className="block font-bold text-slate-400 font-mono uppercase tracking-wider text-[10px]">Select Tracks</span>
                <div className="space-y-2">
                  {tracksList.map((track) => {
                    const isSelected = selectedTracks.includes(track.name);
                    const TrackIcon = track.icon;
                    return (
                      <div
                        key={track.name}
                        onClick={() => handleToggleTrack(track.name)}
                        className={`p-3 border rounded-xl cursor-pointer select-none transition-all flex items-center justify-between ${
                          isSelected ? "border-blue-500 bg-blue-600/5 text-white" : "border-[#21262d] text-slate-400 hover:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <TrackIcon className="w-4 h-4" />
                          <div>
                            <span className="block font-bold text-xs text-white">{track.name}</span>
                            <span className="block text-[10px] text-slate-500">{track.description}</span>
                          </div>
                        </div>
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          isSelected ? "bg-blue-600 border-blue-500 text-white" : "border-slate-800"
                        }`}>
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Preferences */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="space-y-1.5">
                  <span className="block font-bold text-slate-400 font-mono uppercase tracking-wider text-[10px]">Reading Depth</span>
                  <select
                    value={contentDepth}
                    onChange={(e) => setContentDepth(e.target.value)}
                    className="w-full px-3 py-2 bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none text-white"
                  >
                    <option>Simplified</option>
                    <option>Balanced</option>
                    <option>Deep Dive</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <span className="block font-bold text-slate-400 font-mono uppercase tracking-wider text-[10px]">Refresh Mode</span>
                  <select
                    value={updateFrequency}
                    onChange={(e) => setUpdateFrequency(e.target.value)}
                    className="w-full px-3 py-2 bg-[#07090e] border border-[#21262d] rounded-lg focus:outline-none text-white"
                  >
                    <option>Daily</option>
                    <option>Multiple times</option>
                    <option>Real-time</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-1/3 py-3 border border-[#21262d] hover:bg-[#161b22] text-slate-400 hover:text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleCompleteOnboarding}
                className="w-2/3 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                {loading ? "Configuring Account..." : "Finalize & Launch"} <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer copyright */}
      <div className="text-[10px] text-slate-600 text-center w-full max-w-2xl mx-auto flex-shrink-0">
        © 2025 TXT Technologies Inc.
      </div>
    </div>
  );
}
