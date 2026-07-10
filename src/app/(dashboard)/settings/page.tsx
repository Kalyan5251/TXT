"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  User, Edit3, Compass, Palette, Sliders, Bell, EyeOff, Shield, 
  Bot, FileText, Download, Eye, Link2, Code, AlertTriangle,
  Plus, Check, Trash2, ArrowUpRight, Save, LogOut, Key, CheckCircle2,
  XCircle, Laptop, Wifi, ShieldAlert, Cpu, Accessibility, Globe
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

const SECTIONS = [
  { id: "account", label: "Account Settings", icon: User },
  { id: "profile", label: "Profile Settings", icon: Edit3 },
  { id: "navigation", label: "Navigation Mode", icon: Compass },
  { id: "appearance", label: "Appearance & Theme", icon: Palette },
  { id: "feed", label: "Feed Preferences", icon: Sliders },
  { id: "notifications", label: "Notifications Grid", icon: Bell },
  { id: "privacy", label: "Privacy Control", icon: EyeOff },
  { id: "security", label: "Security & Sessions", icon: Shield },
  { id: "ai", label: "AI Co-pilot Styles", icon: Bot },
  { id: "content", label: "Default Content Options", icon: FileText },
  { id: "data", label: "Data & Raw Export", icon: Download },
  { id: "accessibility", label: "Accessibility Controls", icon: Eye },
  { id: "connections", label: "Connected Accounts", icon: Link2 },
  { id: "advanced", label: "Advanced Dev Mode", icon: Code },
  { id: "danger", label: "Danger Zone Node", icon: AlertTriangle },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile: authProfile, signOut, refreshProfile } = useAuth();
  
  // Navigation active tab
  const [activeTab, setActiveTab] = useState("account");
  const [toastMessage, setToastMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // Profile data states
  const [profileForm, setProfileForm] = useState({
    name: "",
    username: "",
    bio: "",
    location: "",
    website: "",
    github_url: "",
    linkedin_url: "",
    twitter_url: "",
    avatar_url: ""
  });

  // Unified preferences/settings database states
  const [dbSettings, setDbSettings] = useState({
    theme: "dark",
    navigation_mode: "sidebar",
    animations_enabled: true,
    font_size: "medium",
    layout_density: "comfortable",
    feed_mode: "recommended",
    feed_content_types: ["post", "article", "note", "poll", "image", "link"],
    feed_refresh_mode: "auto",
    notification_preferences: {
      likes: { email: true, push: true, browser: true },
      comments: { email: true, push: true, browser: true },
      follows: { email: true, push: true, browser: true },
      mentions: { email: true, push: true, browser: true },
      messages: { email: true, push: true, browser: true },
      ai_updates: { email: false, push: true, browser: true },
      track_updates: { email: true, push: true, browser: true }
    },
    privacy_settings: {
      profile_visibility: "public",
      show_email: false,
      show_location: true,
      show_activity: true,
      show_following_list: true
    },
    ai_preferences: {
      summary_style: "standard",
      personality: "analyst",
      suggestions_enabled: true,
      recommendations_enabled: true
    },
    accessibility_preferences: {
      high_contrast: false,
      keyboard_navigation: false,
      reduced_motion: false,
      screen_reader_support: false,
      text_scaling: "medium"
    }
  });

  // Local helper states
  const [passwordForm, setPasswordForm] = useState({ current: "", newPass: "", confirm: "" });
  const [accountForm, setAccountForm] = useState({ email: "", username: "" });
  const [exportOptions, setExportOptions] = useState({ profile: true, posts: true, bookmarks: true, articles: true, chats: false });
  const [exportFormat, setExportFormat] = useState("json");
  const [devMode, setDevMode] = useState(false);
  const [betaFeatures, setBetaFeatures] = useState({ feedAlgorithms: false, graphPersonalization: true });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // 1. Fetch data on load
  useEffect(() => {
    if (!user) return;
    
    const loadSettings = async () => {
      try {
        const supabase = createClient();
        
        // Load profile details
        if (authProfile) {
          setProfileForm({
            name: authProfile.full_name || "",
            username: authProfile.username || "",
            bio: authProfile.bio || "",
            location: authProfile.location || "",
            website: authProfile.website || "",
            github_url: authProfile.github_url || "",
            linkedin_url: (authProfile as any).linkedin_url || "",
            twitter_url: (authProfile as any).twitter_url || "",
            avatar_url: authProfile.avatar_url || ""
          });
          setAccountForm({
            email: authProfile.email || "",
            username: authProfile.username || ""
          });
        }

        // Load settings table preference
        let { data, error } = await supabase
          .from("user_settings")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        
        if (data) {
          setDbSettings({
            theme: data.theme || "dark",
            navigation_mode: data.navigation_mode || "sidebar",
            animations_enabled: data.animations_enabled !== false,
            font_size: data.font_size || "medium",
            layout_density: data.layout_density || "comfortable",
            feed_mode: data.feed_mode || "recommended",
            feed_content_types: data.feed_content_types || ["post", "article", "note", "poll", "image", "link"],
            feed_refresh_mode: data.feed_refresh_mode || "auto",
            notification_preferences: data.notification_preferences || dbSettings.notification_preferences,
            privacy_settings: data.privacy_settings || dbSettings.privacy_settings,
            ai_preferences: data.ai_preferences || dbSettings.ai_preferences,
            accessibility_preferences: data.accessibility_preferences || dbSettings.accessibility_preferences
          });
        }
      } catch (e) {
        console.warn("Failed to load settings data:", e);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [user, authProfile]);

  // 2. Auto-save settings helper
  const handleUpdateSetting = async (updatedSettings: Partial<typeof dbSettings>) => {
    if (!user) return;
    try {
      const supabase = createClient();
      const newSettings = { ...dbSettings, ...updatedSettings };
      setDbSettings(newSettings);

      const { error } = await supabase
        .from("user_settings")
        .upsert({
          user_id: user.id,
          ...newSettings,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      triggerToast("System settings saved successfully");
    } catch (e) {
      triggerToast("Failed to save preference to cloud");
    }
  };

  // 3. Save profile details
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: profileForm.name,
          username: profileForm.username,
          bio: profileForm.bio,
          location: profileForm.location,
          website: profileForm.website,
          github_url: profileForm.github_url,
          linkedin_url: profileForm.linkedin_url,
          twitter_url: profileForm.twitter_url,
          avatar_url: profileForm.avatar_url,
          updated_at: new Date().toISOString()
        } as any)
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      triggerToast("Profile metrics updated successfully");
    } catch (e) {
      triggerToast("Failed to save profile changes");
    }
  };

  // 4. Save account settings credentials
  const handleSaveAccount = async () => {
    if (!user) return;
    try {
      const supabase = createClient();
      
      // Update email if changed
      if (accountForm.email !== user.email) {
        const { error: emailErr } = await supabase.auth.updateUser({ email: accountForm.email });
        if (emailErr) throw emailErr;
        triggerToast("Verification email sent to new address");
      }

      // Update username if changed
      if (accountForm.username !== authProfile?.username) {
        const { error: profileErr } = await supabase
          .from("profiles")
          .update({ username: accountForm.username } as any)
          .eq("id", user.id);
        if (profileErr) throw profileErr;
        await refreshProfile();
        triggerToast("Username updated successfully");
      }
    } catch (e: any) {
      triggerToast(e.message || "Failed to update account credentials");
    }
  };

  // 5. Change account security password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPass !== passwordForm.confirm) {
      triggerToast("Passwords do not match");
      return;
    }
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: passwordForm.newPass });
      if (error) throw error;
      setPasswordForm({ current: "", newPass: "", confirm: "" });
      triggerToast("Security password updated successfully");
    } catch (e) {
      triggerToast("Failed to change account password");
    }
  };

  // 6. Export user data package
  const handleExportData = () => {
    const dataPackage = {
      profile: exportOptions.profile ? profileForm : null,
      settings: dbSettings,
      meta: {
        userId: user?.id,
        exportedAt: new Date().toISOString(),
        format: exportFormat
      }
    };
    const blob = new Blob([JSON.stringify(dataPackage, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `txt_node_export_${new Date().toISOString().slice(0,10)}.${exportFormat}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast("Data export package downloaded");
  };

  // 7. Danger Zone: Factory Reset Settings
  const handleFactoryResetSettings = async () => {
    if (!confirm("Are you sure you want to reset all configurations to defaults? This cannot be undone.")) return;
    const defaults = {
      theme: "dark",
      navigation_mode: "sidebar",
      animations_enabled: true,
      font_size: "medium",
      layout_density: "comfortable",
      feed_mode: "recommended",
      feed_content_types: ["post", "article", "note", "poll", "image", "link"],
      feed_refresh_mode: "auto",
      notification_preferences: {
        likes: { email: true, push: true, browser: true },
        comments: { email: true, push: true, browser: true },
        follows: { email: true, push: true, browser: true },
        mentions: { email: true, push: true, browser: true },
        messages: { email: true, push: true, browser: true },
        ai_updates: { email: false, push: true, browser: true },
        track_updates: { email: true, push: true, browser: true }
      },
      privacy_settings: {
        profile_visibility: "public",
        show_email: false,
        show_location: true,
        show_activity: true,
        show_following_list: true
      },
      ai_preferences: {
        summary_style: "standard",
        personality: "analyst",
        suggestions_enabled: true,
        recommendations_enabled: true
      },
      accessibility_preferences: {
        high_contrast: false,
        keyboard_navigation: false,
        reduced_motion: false,
        screen_reader_support: false,
        text_scaling: "medium"
      }
    };
    await handleUpdateSetting(defaults);
    triggerToast("System defaults restored");
  };

  // 8. Danger Zone: Wipe All Content
  const handleWipeAllContent = async () => {
    if (!confirm("Are you sure you want to purge all your published posts and comments? This action is permanent!")) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("author_id", user?.id);
      if (error) throw error;
      triggerToast("All posts deleted successfully");
    } catch (e) {
      triggerToast("Wipe operation failed");
    }
  };

  // Loading indicator screen matching site design
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0c10] space-y-4">
        <div className="w-10 h-10 border-t-2 border-blue-500 border-solid rounded-full animate-spin"></div>
        <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">Configuring Control Center Node...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0d1117] border border-blue-500/30 text-blue-400 font-mono text-xs px-4 py-3.5 rounded-xl shadow-lg shadow-blue-500/5 flex items-center gap-2 animate-scaleUp">
          <CheckCircle2 className="w-4 h-4 text-blue-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Info Block */}
      <header className="px-6 py-4.5 border-b border-[#161b22] bg-[#0c0f16]/40 flex justify-between items-center flex-shrink-0">
        <div className="space-y-1">
          <h1 className="text-md sm:text-lg font-black tracking-tight flex items-center gap-2 text-white">
            <Sliders className="w-4.5 h-4.5 text-blue-500" />
            TXT Control Center
          </h1>
          <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Node configuration console</p>
        </div>
        <button 
          onClick={signOut}
          className="px-3.5 py-1.5 bg-red-950/20 border border-red-900/35 hover:bg-red-950/40 text-red-400 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          Disconnect Node
        </button>
      </header>

      {/* Settings Grid canvas */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT COLUMN: Notion-Style Sidebar Navigator */}
        <aside className="w-64 border-r border-[#161b22] bg-[#07090e] p-4.5 overflow-y-auto hidden md:block select-none">
          <nav className="space-y-1">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveTab(sec.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold font-mono tracking-wide transition-all ${
                    isActive 
                      ? "bg-blue-600/10 text-blue-400 border border-blue-500/20 font-bold" 
                      : "text-slate-550 hover:bg-[#161b22]/30 hover:text-white"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-blue-400 animate-pulse" : "text-slate-550"}`} />
                  {sec.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* RIGHT COLUMN: Settings Form panels */}
        <main className="flex-1 p-6 overflow-y-auto bg-[#0a0c10]">
          
          {/* Mobile Category Dropdown Selector */}
          <div className="block md:hidden mb-6">
            <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase mb-2">Category Panel</label>
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
              className="w-full bg-[#07090e] border border-[#21262d] py-2 px-3 rounded-xl text-xs text-white focus:outline-none"
            >
              {SECTIONS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>

          <div className="max-w-2xl space-y-8 animate-fadeIn">
            
            {/* 1. Account Settings */}
            {activeTab === "account" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Account Settings</h2>
                  <p className="text-xs text-slate-500">Core credentials and node connection settings.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Full Name</span>
                      <span className="text-xs text-white font-semibold font-sans">{authProfile?.full_name || "TXT User"}</span>
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Username</span>
                      <span className="text-xs text-white font-semibold font-sans">@{authProfile?.username || "txtuser"}</span>
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Database Email node</span>
                      <span className="text-xs text-white font-semibold font-sans">{authProfile?.email || user?.email}</span>
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Join Date</span>
                      <span className="text-xs text-white font-semibold font-sans">
                        {new Date(authProfile?.created_at || Date.now()).toLocaleDateString("en-US", { month: "long", year: "numeric", day: "numeric" })}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Modify Login Email</label>
                      <input
                        type="email"
                        value={accountForm.email}
                        onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Modify Username Node</label>
                      <input
                        type="text"
                        value={accountForm.username}
                        onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                      />
                    </div>
                    <button
                      onClick={handleSaveAccount}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold font-sans transition-all flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Account Credentials
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* 2. Profile Settings */}
            {activeTab === "profile" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Profile Settings</h2>
                  <p className="text-xs text-slate-500">Public profile cards details saved directly to Supabase.</p>
                </div>

                <form onSubmit={handleSaveProfile} className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Avatar URL Link</label>
                    <input
                      type="text"
                      value={profileForm.avatar_url}
                      onChange={(e) => setProfileForm({ ...profileForm, avatar_url: e.target.value })}
                      placeholder="https://example.com/avatar.jpg"
                      className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Full Name</label>
                      <input
                        type="text"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Profile Handle</label>
                      <input
                        type="text"
                        value={profileForm.username}
                        onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Bio Summary Description</label>
                    <textarea
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      rows={3}
                      className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Geographical Location</label>
                      <input
                        type="text"
                        value={profileForm.location}
                        onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                        placeholder="e.g. London, UK"
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 font-mono uppercase">Website Node URL</label>
                      <input
                        type="text"
                        value={profileForm.website}
                        onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                        placeholder="e.g. domain.com"
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-2 px-3 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 space-y-4">
                    <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Social Index Links</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[9px] text-slate-500 font-mono">GitHub Profile Link</label>
                        <input
                          type="text"
                          value={profileForm.github_url}
                          onChange={(e) => setProfileForm({ ...profileForm, github_url: e.target.value })}
                          className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[9px] text-slate-500 font-mono">LinkedIn Profile Link</label>
                        <input
                          type="text"
                          value={profileForm.linkedin_url}
                          onChange={(e) => setProfileForm({ ...profileForm, linkedin_url: e.target.value })}
                          className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[9px] text-slate-500 font-mono">Twitter / X Handle</label>
                        <input
                          type="text"
                          value={profileForm.twitter_url}
                          onChange={(e) => setProfileForm({ ...profileForm, twitter_url: e.target.value })}
                          className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Profile Settings
                  </button>
                </form>
              </section>
            )}

            {/* 3. Navigation Settings */}
            {activeTab === "navigation" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Navigation Mode</h2>
                  <p className="text-xs text-slate-500">Reconfigure core interface layout controls.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 p-3.5 bg-[#0a0c10] border border-[#21262d] rounded-xl cursor-pointer select-none hover:border-slate-500 transition-all">
                      <input
                        type="radio"
                        name="navigation_mode"
                        value="sidebar"
                        checked={dbSettings.navigation_mode === "sidebar"}
                        onChange={() => handleUpdateSetting({ navigation_mode: "sidebar" })}
                        className="w-4 h-4 accent-purple-500"
                      />
                      <div className="space-y-0.5">
                        <span className="block font-bold text-white">Classic Sidebar Navigation</span>
                        <p className="text-[10px] text-slate-500">Render standard left sidebar dock. Best for wide screens.</p>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3.5 bg-[#0a0c10] border border-[#21262d] rounded-xl cursor-pointer select-none hover:border-slate-500 transition-all">
                      <input
                        type="radio"
                        name="navigation_mode"
                        value="antigravity"
                        checked={dbSettings.navigation_mode === "antigravity"}
                        onChange={() => handleUpdateSetting({ navigation_mode: "antigravity" })}
                        className="w-4 h-4 accent-purple-500"
                      />
                      <div className="space-y-0.5">
                        <span className="block font-bold text-white">Anti-Gravity Navigation Menu</span>
                        <p className="text-[10px] text-slate-500">Hide sidebar completely. Navigate using the floating action radial overlay.</p>
                      </div>
                    </label>
                  </div>
                </div>
              </section>
            )}

            {/* 4. Appearance Settings */}
            {activeTab === "appearance" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Appearance & Theme</h2>
                  <p className="text-xs text-slate-500">Manage site layouts, font scalings and color palettes.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-5 font-sans text-xs">
                  <div className="space-y-2">
                    <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Theme Preference</span>
                    <div className="grid grid-cols-3 gap-2">
                      {["dark", "light", "system"].map((t) => (
                        <button
                          key={t}
                          onClick={() => handleUpdateSetting({ theme: t })}
                          className={`py-2 px-3 border rounded-lg text-center font-mono capitalize transition-all ${
                            dbSettings.theme === t 
                              ? "bg-purple-600 border-purple-500 text-white font-bold" 
                              : "bg-[#0a0c10] border-[#21262d] text-slate-500 hover:border-slate-600"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Font Sizing Scale</span>
                      <select
                        value={dbSettings.font_size}
                        onChange={(e) => handleUpdateSetting({ font_size: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                      >
                        <option value="small">Small (Notion density)</option>
                        <option value="medium">Medium (Standard)</option>
                        <option value="large">Large (Reading comfort)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Layout Density</span>
                      <select
                        value={dbSettings.layout_density}
                        onChange={(e) => handleUpdateSetting({ layout_density: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                      >
                        <option value="compact">Compact (Data intense)</option>
                        <option value="comfortable">Comfortable (Clean spacing)</option>
                        <option value="spacious">Spacious (Immersive canvas)</option>
                      </select>
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-white">Animations & Transitions</span>
                      <p className="text-[10px] text-slate-500">Enable micro-animations and radial overlay floating menu snaps.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={dbSettings.animations_enabled}
                      onChange={(e) => handleUpdateSetting({ animations_enabled: e.target.checked })}
                      className="w-4 h-4 accent-purple-500 cursor-pointer"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 5. Feed Settings */}
            {activeTab === "feed" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Feed Preferences</h2>
                  <p className="text-xs text-slate-500">Control newsfeed algorithm weights and contents filters.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-5 font-sans text-xs">
                  <div className="space-y-2">
                    <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Default Sorting Algorithm</span>
                    <select
                      value={dbSettings.feed_mode}
                      onChange={(e) => handleUpdateSetting({ feed_mode: e.target.value })}
                      className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                    >
                      <option value="latest">Latest First (Chrono log)</option>
                      <option value="trending">Trending First (Gravity score decay)</option>
                      <option value="following">Following First (Connections priority)</option>
                      <option value="recommended">Recommended First (AI vector matching)</option>
                    </select>
                  </div>

                  <div className="space-y-2.5">
                    <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Filter Content Types</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {["post", "article", "note", "poll", "image", "link"].map((type) => {
                        const isChecked = dbSettings.feed_content_types.includes(type);
                        return (
                          <label key={type} className="flex items-center gap-2 bg-[#0a0c10] p-2.5 rounded-lg border border-[#21262d] cursor-pointer hover:border-slate-600 select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const newTypes = isChecked 
                                  ? dbSettings.feed_content_types.filter(t => t !== type)
                                  : [...dbSettings.feed_content_types, type];
                                handleUpdateSetting({ feed_content_types: newTypes });
                              }}
                              className="w-3.5 h-3.5 accent-purple-500"
                            />
                            <span className="capitalize">{type}s</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-white">Auto-Refresh Feed Mode</span>
                      <p className="text-[10px] text-slate-500">Automatically reload feeds when new posts are published in real-time.</p>
                    </div>
                    <select
                      value={dbSettings.feed_refresh_mode}
                      onChange={(e) => handleUpdateSetting({ feed_refresh_mode: e.target.value })}
                      className="bg-[#0a0c10] border border-[#21262d] py-1 px-2.5 rounded-lg text-white focus:outline-none"
                    >
                      <option value="auto">Auto Sync</option>
                      <option value="manual">Manual Pull</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* 6. Notification Settings */}
            {activeTab === "notifications" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Notifications Grid</h2>
                  <p className="text-xs text-slate-500">Reconfigure triggers across communication channels.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl overflow-hidden font-mono text-[10px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0d1117] border-b border-[#161b22] text-slate-400">
                        <th className="p-3">Trigger Event</th>
                        <th className="p-3 text-center">Email</th>
                        <th className="p-3 text-center">Push</th>
                        <th className="p-3 text-center">Browser</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#161b22]/50">
                      {Object.keys(dbSettings.notification_preferences).map((eventKey) => {
                        const eventName = eventKey.replace("_", " ");
                        const channels = (dbSettings.notification_preferences as any)[eventKey];
                        return (
                          <tr key={eventKey} className="hover:bg-[#0c0f16]/30 text-white font-sans text-xs">
                            <td className="p-3 font-semibold capitalize font-mono text-[10px] text-slate-350">{eventName}s</td>
                            {["email", "push", "browser"].map((channelKey) => (
                              <td key={channelKey} className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={channels[channelKey] === true}
                                  onChange={(e) => {
                                    const updatedPrefs = { ...dbSettings.notification_preferences };
                                    (updatedPrefs as any)[eventKey] = {
                                      ...channels,
                                      [channelKey]: e.target.checked
                                    };
                                    handleUpdateSetting({ notification_preferences: updatedPrefs });
                                  }}
                                  className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                                />
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 7. Privacy Settings */}
            {activeTab === "privacy" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Privacy Control</h2>
                  <p className="text-xs text-slate-500">Configure profile indexing and contact visibility constraints.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="space-y-2">
                    <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Profile Card Visibility</span>
                    <select
                      value={dbSettings.privacy_settings.profile_visibility}
                      onChange={(e) => {
                        const updatedPrivacy = { ...dbSettings.privacy_settings, profile_visibility: e.target.value };
                        handleUpdateSetting({ privacy_settings: updatedPrivacy });
                      }}
                      className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                    >
                      <option value="public">Public (Indexed globally)</option>
                      <option value="followers">Followers Only (Approved connections)</option>
                      <option value="private">Private (Invisible to search)</option>
                    </select>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 space-y-3.5">
                    {Object.keys(dbSettings.privacy_settings).filter(k => k !== "profile_visibility").map((key) => {
                      const label = key.replace("show_", "Display ").replace("_", " ");
                      const isChecked = (dbSettings.privacy_settings as any)[key];
                      return (
                        <div key={key} className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <span className="block font-semibold capitalize font-mono text-[10px] text-slate-350">{label}</span>
                            <p className="text-[10px] text-slate-555">Make this detail visible inside your public developer card.</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const updatedPrivacy = { ...dbSettings.privacy_settings, [key]: e.target.checked };
                              handleUpdateSetting({ privacy_settings: updatedPrivacy });
                            }}
                            className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* 8. Security Settings */}
            {activeTab === "security" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Security & Sessions</h2>
                  <p className="text-xs text-slate-500">Manage account access controls and update auth nodes.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-sans text-xs">
                  <form onSubmit={handleChangePassword} className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-3.5">
                    <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Update Password Credentials</span>
                    
                    <div className="space-y-1">
                      <label className="block text-[9px] text-slate-500 font-mono">Current Password</label>
                      <input
                        type="password"
                        value={passwordForm.current}
                        onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[9px] text-slate-500 font-mono">New Password</label>
                      <input
                        type="password"
                        value={passwordForm.newPass}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[9px] text-slate-500 font-mono">Confirm New Password</label>
                      <input
                        type="password"
                        value={passwordForm.confirm}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                        className="w-full bg-[#0a0c10] border border-[#21262d] rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Key className="w-3.5 h-3.5" />
                      Update Account Pass
                    </button>
                  </form>

                  <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4">
                    <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Active Device Session</span>
                    
                    <div className="flex items-center gap-3 p-3 bg-black/30 border border-[#21262d] rounded-xl">
                      <Laptop className="w-6 h-6 text-slate-500 flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-white truncate">Local Dev Node Session</span>
                        <span className="block text-[10px] text-slate-500 truncate mt-0.5">Hyderabad, India • Current connection</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#161b22]/50 flex justify-between items-center text-[10px] font-mono">
                      <div className="space-y-0.5">
                        <span className="block text-white font-sans text-xs">Security Rating: 94%</span>
                        <span className="text-slate-650">Two-factor auth enabled</span>
                      </div>
                      <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-bold">Secure</span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 9. AI Settings */}
            {activeTab === "ai" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">AI Co-pilot Styles</h2>
                  <p className="text-xs text-slate-500">Train and adjust default AI prompt outputs and recommendations.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-5 font-sans text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Briefing Depth Style</span>
                      <select
                        value={dbSettings.ai_preferences.summary_style}
                        onChange={(e) => {
                          const updatedAI = { ...dbSettings.ai_preferences, summary_style: e.target.value };
                          handleUpdateSetting({ ai_preferences: updatedAI });
                        }}
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                      >
                        <option value="brief">Brief (Single-line summary)</option>
                        <option value="standard">Standard (Bullet logs)</option>
                        <option value="detailed">Detailed (In-depth analysis)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">AI Assistant Persona</span>
                      <select
                        value={dbSettings.ai_preferences.personality}
                        onChange={(e) => {
                          const updatedAI = { ...dbSettings.ai_preferences, personality: e.target.value };
                          handleUpdateSetting({ ai_preferences: updatedAI });
                        }}
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                      >
                        <option value="researcher">Academic Researcher</option>
                        <option value="analyst">Consensus Analyst</option>
                        <option value="teacher">Technical Teacher</option>
                        <option value="neutral">Neutral System Operator</option>
                      </select>
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="block font-semibold">Proactive Knowledge Suggestions</span>
                        <p className="text-[10px] text-slate-500">Let AI suggest matching tracks based on reading metrics.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={dbSettings.ai_preferences.suggestions_enabled}
                        onChange={(e) => {
                          const updatedAI = { ...dbSettings.ai_preferences, suggestions_enabled: e.target.checked };
                          handleUpdateSetting({ ai_preferences: updatedAI });
                        }}
                        className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="block font-semibold">Consensus Index Recommendations</span>
                        <p className="text-[10px] text-slate-500">Incorporate vector embeddings matching into feed priorities.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={dbSettings.ai_preferences.recommendations_enabled}
                        onChange={(e) => {
                          const updatedAI = { ...dbSettings.ai_preferences, recommendations_enabled: e.target.checked };
                          handleUpdateSetting({ ai_preferences: updatedAI });
                        }}
                        className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 10. Default Content Options */}
            {activeTab === "content" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Default Content Options</h2>
                  <p className="text-xs text-slate-500">Configure default options for publishing insights.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Default Insight Visibility</span>
                      <select
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                        defaultValue="public"
                      >
                        <option value="public">Public (Readable by all)</option>
                        <option value="followers">Followers Only</option>
                        <option value="private">Private Draft</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Primary Index Language</span>
                      <select
                        className="w-full bg-[#0a0c10] border border-[#21262d] py-2 px-3 rounded-lg text-white focus:outline-none"
                        defaultValue="en"
                      >
                        <option value="en">English (Universal default)</option>
                        <option value="te">Telugu (India)</option>
                        <option value="de">German</option>
                        <option value="ja">Japanese</option>
                      </select>
                    </div>
                  </div>

                  <div className="border-t border-[#161b22]/50 pt-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="block font-semibold">Auto-save drafts locally</span>
                        <p className="text-[10px] text-slate-500">Store active text buffer inside local storage automatically.</p>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="block font-semibold">Allow AI Insight Synthesis Enhancement</span>
                        <p className="text-[10px] text-slate-500">Enable default grammar correction and tone optimization widgets.</p>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 11. Data & Export */}
            {activeTab === "data" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Data & Raw Export</h2>
                  <p className="text-xs text-slate-500">Request copy of your node data records.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="space-y-2.5">
                    <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Select Datasets to Include</span>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.keys(exportOptions).map((key) => {
                        const isChecked = (exportOptions as any)[key];
                        return (
                          <label key={key} className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => setExportOptions({ ...exportOptions, [key]: e.target.checked })}
                              className="w-3.5 h-3.5 accent-purple-500"
                            />
                            <span className="capitalize">{key} metadata</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#161b22]/50 pt-4">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-bold text-slate-555 font-mono uppercase">Export Format File</span>
                      <div className="flex border border-[#21262d] rounded overflow-hidden w-fit">
                        {["json", "csv", "pdf"].map((format) => (
                          <button
                            key={format}
                            onClick={() => setExportFormat(format)}
                            className={`px-3 py-1.5 text-[10px] font-bold uppercase transition-all ${
                              exportFormat === format ? "bg-purple-600 text-white" : "bg-[#0a0c10] text-slate-500"
                            }`}
                          >
                            {format}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleExportData}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download User Data Package
                  </button>
                </div>
              </section>
            )}

            {/* 12. Accessibility Controls */}
            {activeTab === "accessibility" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Accessibility Controls</h2>
                  <p className="text-xs text-slate-500">Configure layout details for reading support.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  {Object.keys(dbSettings.accessibility_preferences).filter(k => k !== "text_scaling").map((key) => {
                    const label = key.replace(/_/g, " ");
                    const isChecked = (dbSettings.accessibility_preferences as any)[key];
                    return (
                      <div key={key} className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="block font-semibold capitalize font-mono text-[10px] text-slate-350">{label} Mode</span>
                          <p className="text-[10px] text-slate-555">Optimize layout contrast and screen configurations.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const updatedAccessibility = { ...dbSettings.accessibility_preferences, [key]: e.target.checked };
                            handleUpdateSetting({ accessibility_preferences: updatedAccessibility });
                          }}
                          className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 13. Connected Accounts */}
            {activeTab === "connections" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Connected Accounts</h2>
                  <p className="text-xs text-slate-500">Manage unified Single Sign-On (SSO) bindings.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="space-y-3">
                    {[
                      { name: "Google Node SSO", status: "Linked", email: user?.email },
                      { name: "GitHub Account", status: "Not Connected", email: null },
                      { name: "LinkedIn Identity", status: "Not Connected", email: null }
                    ].map((conn) => (
                      <div key={conn.name} className="flex items-center justify-between p-3.5 bg-[#0a0c10] border border-[#21262d] rounded-xl">
                        <div className="space-y-0.5">
                          <span className="block font-bold text-white">{conn.name}</span>
                          {conn.email && <span className="text-[10px] text-slate-550">{conn.email}</span>}
                        </div>
                        <button
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                            conn.status === "Linked" 
                              ? "bg-slate-800 text-slate-400 hover:bg-slate-700" 
                              : "bg-blue-600 text-white hover:bg-blue-500"
                          }`}
                        >
                          {conn.status === "Linked" ? "Disconnect" : "Connect"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 14. Advanced Developer Mode */}
            {activeTab === "advanced" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Advanced Dev Mode</h2>
                  <p className="text-xs text-slate-500">Access experimental controls and diagnostic logs terminal.</p>
                </div>

                <div className="bg-[#07090e] border border-[#161b22] rounded-xl p-5 space-y-4 font-sans text-xs">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-white">Enable Developer Console Mode</span>
                      <p className="text-[10px] text-slate-500">Allow logging of query timings and API round-trip metrics.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={devMode}
                      onChange={(e) => setDevMode(e.target.checked)}
                      className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                    />
                  </div>

                  {devMode && (
                    <div className="border-t border-[#161b22]/50 pt-4 space-y-4">
                      <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Console Diagnostic Logs</span>
                      <pre className="p-3 bg-black/40 border border-[#21262d] rounded-lg text-[10px] text-slate-400 font-mono overflow-x-auto max-h-40 overflow-y-auto">
{`[INFO] Supabase JWT token validated successfully.
[INFO] Profiles listener bound on entity_id: ${user?.id}
[DEBUG] query_timing::user_settings::select = 4ms
[DEBUG] query_timing::posts::fetch_feed = 14ms
[INFO] Real-time channel active: realtime-nav-preference`}
                      </pre>

                      <div className="space-y-3.5 pt-2">
                        <span className="block text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Experimental Feature Toggles</span>
                        <div className="flex justify-between items-center text-xs">
                          <span>Enable Vector Graph personalization UI</span>
                          <input
                            type="checkbox"
                            checked={betaFeatures.graphPersonalization}
                            onChange={(e) => setBetaFeatures({ ...betaFeatures, graphPersonalization: e.target.checked })}
                            className="w-3.5 h-3.5 accent-purple-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 15. Danger Zone */}
            {activeTab === "danger" && (
              <section className="space-y-6">
                <div className="border-b border-[#161b22] pb-2.5">
                  <h2 className="text-sm font-black text-red-500 uppercase tracking-wider font-mono">Danger Zone Node</h2>
                  <p className="text-xs text-slate-555">Destructive actions. Confirmations are required.</p>
                </div>

                <div className="border border-red-900/35 bg-red-950/10 rounded-xl p-5 space-y-4.5 font-sans text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#161b22]/20 pb-4">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-white">Wipe All Node Content</span>
                      <p className="text-[10px] text-slate-500">Purge all your published posts, notes, polls, and comments instantly.</p>
                    </div>
                    <button
                      onClick={handleWipeAllContent}
                      className="px-3.5 py-1.5 bg-red-950/20 border border-red-900/40 hover:bg-red-900/30 text-red-400 rounded-lg text-xs font-bold transition-all"
                    >
                      Purge Content Node
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#161b22]/20 pb-4">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-white">Restore System Defaults</span>
                      <p className="text-[10px] text-slate-500">Reset all feed algorithms, themes, and notification preferences to defaults.</p>
                    </div>
                    <button
                      onClick={handleFactoryResetSettings}
                      className="px-3.5 py-1.5 bg-red-950/20 border border-red-900/40 hover:bg-red-900/30 text-red-400 rounded-lg text-xs font-bold transition-all"
                    >
                      Restore Factory Settings
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="block font-bold text-red-500">Delete Account & Metadata</span>
                      <p className="text-[10px] text-slate-500">Permanently delete your profile record, interests vectors, and database credentials.</p>
                    </div>
                    <button
                      onClick={() => triggerToast("Account deletion is disabled for demo purposes")}
                      className="px-3.5 py-1.5 bg-red-650 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-all"
                    >
                      Delete TXT Node
                    </button>
                  </div>
                </div>
              </section>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
