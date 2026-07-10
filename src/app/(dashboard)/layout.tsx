"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, Compass, Bell, Mail, Bot, Bookmark, User, 
  MoreHorizontal, Sparkles, Pin, Plus, X, Sliders, Settings
} from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { createClient } from "@/lib/supabase/client";

// Stylized K logo matching user screenshot
export const StylizedKLogo = ({ className = "w-full h-full" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="black" />
    <path d="M 33 18 L 47 18 L 47 43 L 68 18 L 81 18 L 53 50 L 81 82 L 68 82 L 47 57 L 47 82 L 33 82 Z" fill="white" fillRule="evenodd" clipRule="evenodd" />
  </svg>
);

// Custom Two-Line Menu matching screenshot
const TwoLinesMenu = () => (
  <svg className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="4" y1="9" x2="20" y2="9" />
    <line x1="4" y1="15" x2="16" y2="15" />
  </svg>
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Draggable Floating Anti-Gravity Menu (FAB) Position state
  const [fabPos, setFabPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentSnap, setCurrentSnap] = useState<"br" | "bl" | "tr" | "tl" | "bc" | "tc">("br");
  const fabRef = useRef<HTMLDivElement>(null);

  // Initialize FAB in bottom-right corner on viewport mount
  useEffect(() => {
    const updateFabPos = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w < 768) {
        setFabPos({ x: w - 76, y: h - 100 });
      }
    };
    updateFabPos();
    window.addEventListener("resize", updateFabPos);
    return () => window.removeEventListener("resize", updateFabPos);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - fabPos.x, y: e.clientY - fabPos.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    setFabPos({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const padding = 20;

    // Distances to snap locations
    const snaps = {
      tl: { x: padding, y: padding + 60 },
      tr: { x: w - 76, y: padding + 60 },
      bl: { x: padding, y: h - 90 },
      br: { x: w - 76, y: h - 90 },
      bc: { x: w / 2 - 28, y: h - 90 },
      tc: { x: w / 2 - 28, y: padding + 60 },
    };

    let nearestSnap = "br" as keyof typeof snaps;
    let minDistance = Infinity;

    Object.entries(snaps).forEach(([key, coords]) => {
      const dist = Math.hypot(fabPos.x - coords.x, fabPos.y - coords.y);
      if (dist < minDistance) {
        minDistance = dist;
        nearestSnap = key as keyof typeof snaps;
      }
    });

    setFabPos(snaps[nearestSnap]);
    setCurrentSnap(nearestSnap);
  };

  const getMenuItems = () => {
    const items = [
      { name: "Home Feed", icon: Home, href: "/feed" },
      { name: "New Post", icon: Sparkles, href: "/feed/create?type=post" },
      { name: "New Article", icon: Compass, href: "/feed/create?type=article" },
      { name: "Create Poll", icon: Sliders, href: "/feed/create?type=poll" },
      { name: "Profile", icon: User, href: "/profile" },
    ];

    let baseAngle = 0;
    let angleRange = 90;

    switch (currentSnap) {
      case "br":
        baseAngle = 180;
        angleRange = 90;
        break;
      case "bl":
        baseAngle = 270;
        angleRange = 90;
        break;
      case "tr":
        baseAngle = 90;
        angleRange = 90;
        break;
      case "tl":
        baseAngle = 0;
        angleRange = 90;
        break;
      case "bc":
        baseAngle = 180;
        angleRange = 180;
        break;
      case "tc":
        baseAngle = 0;
        angleRange = 180;
        break;
    }

    return items.map((item, index) => {
      const step = angleRange / (items.length - 1);
      const angle = baseAngle + index * step;
      const angleRad = (angle * Math.PI) / 180;
      const radius = 75;
      const x = Math.cos(angleRad) * radius;
      const y = Math.sin(angleRad) * radius;
      return { ...item, x, y };
    });
  };
  const { user, profile: authProfile, signOut } = useAuth();
  const name = authProfile?.full_name || (authProfile?.email ? "TXT User" : "");
  const handle = authProfile?.username || authProfile?.email?.split("@")[0] || "";

  const [navMode, setNavMode] = useState<"sidebar" | "antigravity">("sidebar");
  const [loadingNavMode, setLoadingNavMode] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchNavPreference = async () => {
      try {
        const supabase = createClient();
        let { data, error } = await supabase
          .from("user_settings")
          .select("navigation_mode")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        
        if (!data) {
          const { data: newPref } = await supabase
            .from("user_settings")
            .insert({ user_id: user.id, navigation_mode: "sidebar" })
            .select("navigation_mode")
            .single();
          if (newPref) {
            setNavMode(newPref.navigation_mode as any);
          }
        } else {
          setNavMode(data.navigation_mode as any);
        }
      } catch (e) {
        console.warn("Error loading navigation preference:", e);
      } finally {
        setLoadingNavMode(false);
      }
    };
    fetchNavPreference();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    const channel = supabase
      .channel("realtime-nav-preference")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_settings", filter: `user_id=eq.${user.id}` },
        (payload: any) => {
          if (payload.new && payload.new.navigation_mode) {
            setNavMode(payload.new.navigation_mode);
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const supabaseClient = createClient();

    const fetchUnreadCount = async () => {
      try {
        const { count, error } = await supabaseClient
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("recipient_id", user.id)
          .eq("is_read", false);

        if (!error && count !== null) {
          setUnreadNotificationsCount(count);
        }
      } catch (e) {
        console.warn("Error loading unread notification count:", e);
      }
    };

    fetchUnreadCount();

    // Subscribe to realtime notification changes
    const channel = supabaseClient
      .channel(`realtime-unread-count-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` },
        () => {
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [user]);

  const navItems = [
    { name: "Home", href: "/feed", icon: Home },
    { name: "Explore", href: "/explore", icon: Compass },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Messages", href: "/messages", icon: Mail },
    { name: "AI Assistant", href: "/assistant", icon: Bot },
    { name: "Bookmarks", href: "/bookmarks", icon: Bookmark },
    { name: "Profile", href: "/profile", icon: User },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen w-screen bg-[#0a0c10] text-[#e2e8f0] overflow-hidden">
      
      {/* Collapsible Sidebar - Animates width */}
      <aside 
        className={`bg-[#0a0c10] border-r border-[#161b22] flex-col h-full flex-shrink-0 select-none justify-between p-3.5 transition-all duration-300 ease-in-out ${
          navMode === "antigravity" ? "hidden" : "hidden md:flex"
        } ${isExpanded ? "w-64" : "w-20"}`}
      >
        <div className="space-y-6 flex flex-col items-center isExpanded:items-stretch">
          
          {/* Logo - Click to toggle sidebar expansion */}
          <div 
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center justify-center py-2 cursor-pointer hover:opacity-80 select-none self-center h-10 gap-0.5"
          >
            <span className="font-mono font-black text-xl tracking-wider text-white transition-all duration-300">
              {isExpanded ? "TXT" : "T"}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2"></span>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1 w-full">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href) || (item.name === "Home" && pathname === "/feed");
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center rounded-xl transition-all duration-300 py-3 relative ${
                    isExpanded ? "px-4 justify-start" : "justify-center px-0"
                  } ${
                    isActive
                      ? "bg-[#161b22] text-white"
                      : "text-slate-400 hover:bg-[#161b22]/40 hover:text-white"
                  }`}
                >
                  <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-blue-500" : "text-slate-400"}`} />
                  
                  {/* Label - slide / fade */}
                  <span className={`font-semibold text-xs tracking-tight transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden ${
                    isExpanded ? "opacity-100 max-w-[120px] ml-3.5" : "opacity-0 max-w-0"
                  }`}>
                    {item.name}
                  </span>

                  {/* Unread badge */}
                  {item.name === "Notifications" && unreadNotificationsCount > 0 && (
                    isExpanded ? (
                      <span className="ml-auto bg-blue-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full font-mono scale-90">
                        {unreadNotificationsCount > 25 ? "25+" : unreadNotificationsCount}
                      </span>
                    ) : (
                      <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full"></span>
                    )
                  )}
                </Link>
              );
            })}


          </nav>

        </div>

        {/* Footer actions: Toggle Menu and User Info */}
        <div className="space-y-4 flex flex-col items-center w-full">

          {/* Double line menu button (Screenshot specific) */}
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-blue-500 bg-[#0e1117] shadow shadow-blue-500/20 group hover:border-blue-400 hover:bg-[#161b22] transition-all"
            title="Expand Menu"
          >
            <TwoLinesMenu />
          </button>

          {/* User Widget */}
          <div className="relative w-full">
            {showUserMenu && (
              <div className="absolute bottom-14 left-2 right-2 bg-slate-900 border border-[#21262d] rounded-xl p-2 shadow-2xl z-50 space-y-1 animate-scaleUp">
                <div className="px-2.5 py-1 text-[9px] text-slate-500 font-mono uppercase tracking-wider">Account Control</div>
                <button
                  onClick={async () => {
                    setShowUserMenu(false);
                    await signOut();
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs text-red-400 hover:bg-[#161b22] hover:text-red-300 rounded-lg transition-colors font-bold font-sans"
                >
                  Sign Out of Node
                </button>
              </div>
            )}
            <div 
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="pt-3 border-t border-[#161b22]/50 w-full flex items-center justify-center isExpanded:justify-between px-1 cursor-pointer hover:bg-[#161b22]/15 rounded-xl transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center select-none flex-shrink-0 bg-[#0e1117] border border-[#21262d]">
                  {authProfile?.avatar_url ? (
                    <img src={authProfile.avatar_url} className="w-full h-full object-cover" alt="User avatar" />
                  ) : (
                    <StylizedKLogo className="w-full h-full" />
                  )}
                </div>
                <div className={`truncate transition-all duration-300 ease-in-out ${
                  isExpanded ? "opacity-100 max-w-[120px]" : "opacity-0 max-w-0 overflow-hidden"
                }`}>
                  <span className="block text-xs font-bold text-white truncate leading-tight flex items-center gap-1">
                    {name}
                  </span>
                  <span className="block text-[10px] text-slate-500 truncate leading-none mt-1">
                    {handle.startsWith("@") ? handle : `@${handle}`}
                  </span>
                </div>
              </div>
              {isExpanded && <MoreHorizontal className="w-4 h-4 text-slate-500 cursor-pointer hover:text-white" />}
            </div>
          </div>
        </div>

      </aside>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0a0c10] relative">
        {children}
      </div>

      {/* GLOBAL FLOATING ANTI-GRAVITY MENU (FAB & Curved layout) */}
      <div className={navMode === "sidebar" ? "block md:hidden" : "block"}>
        
        {/* Anti-Gravity Drag FAB */}
        <div
          ref={fabRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={() => {
            if (!isDragging) setMenuOpen(!menuOpen);
          }}
          style={{
            position: "fixed",
            left: `${fabPos.x}px`,
            top: `${fabPos.y}px`,
            touchAction: "none"
          }}
          className={`w-14 h-14 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg cursor-pointer pointer-events-auto select-none z-50 transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(147,51,234,0.6)] ${
            menuOpen ? "ring-4 ring-purple-500/30 rotate-45" : ""
          } duration-300`}
        >
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>

        {/* Backdrop overlay */}
        {menuOpen && (
          <div 
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
        )}

        {/* Curved Menu Items */}
        {menuOpen && (
          <div
            style={{
              position: "fixed",
              left: `${fabPos.x + 28}px`,
              top: `${fabPos.y + 28}px`,
            }}
            className="z-50 select-none pointer-events-none"
          >
            {getMenuItems().map((item, index) => {
              const IconComp = item.icon;
              return (
                <Link key={index} href={item.href} onClick={() => setMenuOpen(false)}>
                  <button
                    style={{
                      position: "absolute",
                      transform: `translate(${item.x}px, ${item.y}px)`,
                      left: "-20px",
                      top: "-20px",
                    }}
                    className="w-10 h-10 bg-slate-900 border border-purple-500/40 text-purple-300 hover:text-white rounded-full flex items-center justify-center shadow-lg pointer-events-auto shadow-purple-500/20 active:scale-90 hover:border-purple-400 hover:bg-[#161b22] hover:shadow-[0_0_12px_rgba(147,51,234,0.5)] transition-all duration-300"
                    title={item.name}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                </Link>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
