"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";

// Mock database registry for search
const SEARCH_DATABASE = [
  {
    id: "s1",
    type: "track",
    title: "Artificial Intelligence",
    slug: "artificial-intelligence",
    category: "Technology",
    description: "Agentic executions, speculative decoding systems, and Mixture-of-Experts cache optimization layers.",
  },
  {
    id: "s2",
    type: "track",
    title: "Electric Vehicles",
    slug: "electric-vehicles",
    category: "Industry",
    description: "Solid-state cell prototyping cycles, silicon-blend anodes, and structural casing integration.",
  },
  {
    id: "s3",
    type: "track",
    title: "Space Exploration",
    slug: "space-exploration",
    category: "Science",
    description: "Reusable rocket launcher stages, plasma reentry shield tiling, and lunar transport modules.",
  },
  {
    id: "s4",
    type: "article",
    title: "speculative-decoding-benchmarks.pdf",
    slug: "artificial-intelligence",
    category: "AI Research",
    description: "Empirical evaluations demonstrating latency decreases below 10ms per token using tiered target draft models.",
  },
  {
    id: "s5",
    type: "article",
    title: "silicon-anode-thermal-swelling.docx",
    slug: "electric-vehicles",
    category: "Battery Chem",
    description: "Structural compression requirements for high-cycle lithium battery anode cells in heavy packaging configurations.",
  },
  {
    id: "s6",
    type: "event",
    title: "Reusable Booster achieves ocean platform splashdown",
    slug: "space-exploration",
    category: "Space Mission",
    description: "Autonomous guidance algorithms executed consecutive control surface alignment adjustments, successfully stabilizing descent trajectory.",
  }
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "track" | "article" | "event">("all");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const results = SEARCH_DATABASE.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.description.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase());

    const matchesFilter = filter === "all" || item.type === filter;

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      {/* Header Bar */}
      <header className="h-16 border-b border-[#161b22] px-8 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-500" />
          <h1 className="text-base font-bold text-white font-serif font-medium">Search Registry</h1>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-thin">
        {/* Search Form */}
        <form onSubmit={handleSearch} className="max-w-2xl space-y-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, indexed research files, or timeline logs..."
              className="w-full pl-11 pr-4 py-3 bg-[#0e1117] border border-[#21262d] rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-md"
            />
            <Search className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
          </div>

          {/* Filter Chips */}
          <div className="flex gap-2 select-none">
            {(["all", "track", "article", "event"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilter(type)}
                className={`px-3.5 py-1.5 text-xs rounded-lg border transition-colors capitalize font-semibold ${
                  filter === type
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-[#0e1117] border-[#21262d] text-slate-400 hover:border-slate-800 hover:text-white"
                }`}
              >
                {type === "all" ? "Show All" : `${type}s`}
              </button>
            ))}
          </div>
        </form>

        {/* Results Stream */}
        <section className="space-y-4 max-w-3xl">
          <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono">
            Search Results ({results.length})
          </div>

          {results.length > 0 ? (
            <div className="space-y-3">
              {results.map((res) => (
                <div key={res.id} className="bg-[#0e1117] border border-[#21262d] rounded-xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 shadow-md group">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded">
                          {res.type}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono font-bold uppercase">CATEGORY: {res.category}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-200 mt-2 font-serif group-hover:text-white transition-colors">
                        {res.title}
                      </h3>
                    </div>

                    <Link
                      href={`/tracks/${res.slug}`}
                      className="text-slate-500 hover:text-white transition-colors p-2 bg-[#161b22] border border-[#21262d] rounded-lg"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    {res.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 border border-dashed border-[#21262d] bg-[#0e1117] rounded-xl text-center text-xs text-slate-500 font-mono">
              No matching records discovered in the index.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
