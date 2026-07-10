"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Calendar, ArrowUpRight, Trash2 } from "lucide-react";

// Mock bookmarked data registry
const INITIAL_BOOKMARKS = [
  {
    id: "b1",
    title: "speculative-decoding-benchmarks.pdf",
    trackTitle: "Artificial Intelligence",
    trackSlug: "artificial-intelligence",
    date: "July 6, 2026",
    excerpt: "Empirical evaluations demonstrating latency decreases below 10ms per token using tiered target draft models.",
  },
  {
    id: "b2",
    title: "Solid-state prototype cells demonstrate 800-cycle thermal stability",
    trackTitle: "Electric Vehicles",
    trackSlug: "electric-vehicles",
    date: "July 4, 2026",
    excerpt: "Laboratory cells containing silicon-dominant anode structures retained 92% structural capacity under consecutive charge-discharge protocols.",
  }
];

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState(INITIAL_BOOKMARKS);

  const removeBookmark = (id: string) => {
    setBookmarks(bookmarks.filter((b) => b.id !== id));
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      {/* Header Bar */}
      <header className="h-16 border-b border-[#161b22] px-8 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-blue-500" />
          <h1 className="text-base font-bold text-white font-serif">Saved Bookmarks</h1>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-thin">
        <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono">
          Saved Nodes ({bookmarks.length})
        </div>

        {bookmarks.length > 0 ? (
          <div className="space-y-3 max-w-3xl">
            {bookmarks.map((bm) => (
              <div key={bm.id} className="bg-[#0e1117] border border-[#21262d] rounded-xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 shadow-md group">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono font-bold">
                      <Link href={`/tracks/${bm.trackSlug}`} className="text-blue-400 hover:underline uppercase tracking-wide">
                        {bm.trackTitle}
                      </Link>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {bm.date}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-200 mt-2 font-serif group-hover:text-white transition-colors">
                      {bm.title}
                    </h3>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => removeBookmark(bm.id)}
                      className="p-2 bg-[#161b22] border border-[#21262d] hover:bg-red-950/20 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                      title="Remove Bookmark"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/tracks/${bm.trackSlug}`}
                      className="p-2 bg-[#161b22] border border-[#21262d] text-slate-400 hover:text-white rounded-lg transition-colors"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed font-sans">
                  {bm.excerpt}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 border border-dashed border-[#21262d] bg-[#0e1117] rounded-xl text-center text-xs text-slate-500 font-mono">
            No bookmarks saved. Check feed or tracks to bookmark important information.
          </div>
        )}
      </div>
    </div>
  );
}
