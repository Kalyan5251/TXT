"use client";

import { use, useState } from "react";
import Link from "next/link";
import { 
  Sparkles, Calendar, Bookmark, ShieldCheck, Info, User, 
  Building2, GitBranch, ArrowLeft, ArrowUpRight, HelpCircle 
} from "lucide-react";

// Mock Data lookup by slug
const TRACK_DATA: Record<string, {
  title: string;
  category: string;
  summary: string;
  aiInsights: string;
  people: string[];
  orgs: string[];
  related: { title: string; slug: string }[];
  events: {
    id: string;
    title: string;
    date: string;
    description: string;
    citations: string[];
  }[];
}> = {
  "artificial-intelligence": {
    title: "Artificial Intelligence",
    category: "Technology",
    summary: "Large language models (LLMs) are transitioning from simple pattern-completion interfaces to agentic systems capable of complex tool invocation, background task loops, and sub-10ms latency metrics. Standard transformer architecture limits are being bypassed via mixture-of-experts (MoE) optimizations and local embedded hardware designs.",
    aiInsights: "Focus has shifted entirely from model parameters to inference cost optimization. Speculative decoding combined with small edge models doing verification is the leading architecture path.",
    people: ["Demis Hassabis", "Sam Altman", "Yann LeCun"],
    orgs: ["Google DeepMind", "OpenAI", "Meta AI"],
    related: [
      { title: "Electric Vehicles", slug: "electric-vehicles" },
      { title: "Cyber Security", slug: "cyber-security" }
    ],
    events: [
      {
        id: "ai-1",
        title: "Agentic Loop frameworks standardise on JSON Schema structures",
        date: "July 6, 2026",
        description: "Open-source developer loops confirm convergence on strict structured output schemas. Standard REST bindings are being superseded by compiler-enforced state structures, dropping code execution failure rates to under 1%.",
        citations: ["Vercel AI SDK Core", "OpenAI Developer Registry"]
      },
      {
        id: "ai-2",
        title: "Speculative Decoding achieves sub-10ms validation rates",
        date: "June 28, 2026",
        description: "By pairing a 2B parameter draft model with a 70B parameter target model, research teams achieved standard generation speeds resembling local terminal throughput, mitigating roundtrip latency.",
        citations: ["arXiv:2606.1923", "DeepMind Systems Research"]
      },
      {
        id: "ai-3",
        title: "Mixture-of-Experts routing overhead drops via physical cache layers",
        date: "June 15, 2026",
        description: "Specialized memory layouts in hardware foundations now dynamically preload expert model parameters based on early query tokens, bypassing network pipeline stalls.",
        citations: ["NVIDIA Architecture Whitepaper"]
      }
    ]
  },
  "electric-vehicles": {
    title: "Electric Vehicles",
    category: "Industry",
    summary: "The global automotive transition concentrates heavily on cell chemistry economics and battery pack integration. Solid-state cell packaging is shifting from laboratory testing prototypes to commercial assembly designs, targeting high safety thresholds and rapid charging cycles.",
    aiInsights: "Silicon-dominant anode mixtures demonstrate the highest capacity gains, though physical swelling issues continue to demand robust pack structural compression bindings.",
    people: ["Elon Musk", "RJ Scaringe", "Mate Rimac"],
    orgs: ["Tesla", "Rivian", "BYD Auto"],
    related: [
      { title: "Space Exploration", slug: "space-exploration" },
      { title: "Global Semiconductors", slug: "semiconductors" }
    ],
    events: [
      {
        id: "ev-1",
        title: "Solid-state prototype cells demonstrate 800-cycle thermal stability",
        date: "July 4, 2026",
        description: "Laboratory cells containing silicon-dominant anode structures retained 92% structural capacity under consecutive charge-discharge protocols at high operating temperatures.",
        citations: ["Battery Technology Journal", "CleanEnergy Index"]
      },
      {
        id: "ev-2",
        title: "Gigafactory assembly lines transition to structural pack integration",
        date: "June 20, 2026",
        description: "By utilizing the battery casing as the structural undercarriage floor of the vehicle frame, total manufacturing weight was reduced by 140kg, yielding an 8% range extension.",
        citations: ["AutoTech News Digest", "Engineering Design Weekly"]
      }
    ]
  },
  "space-exploration": {
    title: "Space Exploration",
    category: "Science",
    summary: "Space access paradigms are governed entirely by rocket system reusability. Heavy-lift validation series are focus points for lunar payload logistics and private satellite mesh orbits.",
    aiInsights: "Direct hot-staging thermal tile survival is the critical engineering constraint for continuous booster reuse cycles.",
    people: ["Gwynne Shotwell", "Bill Nelson", "Peter Beck"],
    orgs: ["SpaceX", "NASA", "Rocket Lab"],
    related: [
      { title: "Electric Vehicles", slug: "electric-vehicles" }
    ],
    events: [
      {
        id: "sp-1",
        title: "Hypersonic reentry validation achieves clean landing splashdown",
        date: "July 1, 2026",
        description: "Aerodynamic control surfaces and primary structural tiling successfully resisted plasma flow corridors, confirming tile longevity claims.",
        citations: ["AeroTech Journal", "SpaceFlight Now"]
      }
    ]
  }
};

interface TrackPageProps {
  params: Promise<{ slug: string }>;
}

export default function TrackPage({ params }: TrackPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;
  const data = TRACK_DATA[slug] || {
    title: "Unknown Topic",
    category: "Uncategorized",
    summary: "This track has no active metadata.",
    aiInsights: "No insights generated.",
    people: [],
    orgs: [],
    related: [],
    events: []
  };

  const [followed, setFollowed] = useState(true);
  const [bookmarkedEvents, setBookmarkedEvents] = useState<string[]>([]);

  const toggleBookmark = (eventId: string) => {
    if (bookmarkedEvents.includes(eventId)) {
      setBookmarkedEvents(bookmarkedEvents.filter((id) => id !== eventId));
    } else {
      setBookmarkedEvents([...bookmarkedEvents, eventId]);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0c10] text-[#e2e8f0] overflow-hidden select-none">
      {/* Header Bar */}
      <header className="h-16 border-b border-[#161b22] px-8 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/feed" className="p-2 bg-[#0e1117] border border-[#21262d] rounded-lg text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-lg font-bold text-white font-serif">{data.title}</h1>
            <span className="text-[10px] bg-blue-500/10 border border-blue-500/30 text-blue-400 px-2 py-0.5 rounded-full font-mono uppercase tracking-wide">
              {data.category}
            </span>
          </div>
        </div>

        <button
          onClick={() => setFollowed(!followed)}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors border ${
            followed
              ? "bg-[#0e1117] border-[#21262d] text-slate-400 hover:text-white"
              : "bg-blue-600 border-blue-500 text-white hover:bg-blue-500"
          }`}
        >
          {followed ? "Following" : "Follow Track"}
        </button>
      </header>

      {/* Main Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Scroll Panel: Timeline */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-thin">
          <div className="flex items-center justify-between border-b border-[#161b22] pb-4">
            <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Topic Timeline</h2>
            <span className="text-[10px] text-slate-500 font-mono font-bold">{data.events.length} chronological updates</span>
          </div>

          <div className="relative border-l border-[#161b22] pl-6 ml-3 space-y-8 py-2">
            {data.events.map((event) => (
              <div key={event.id} className="relative space-y-2 animate-fadeIn">
                {/* Timeline Dot */}
                <div className="absolute -left-[31px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-[#0a0c10] flex items-center justify-center shadow"></div>

                {/* Event Card */}
                <div className="bg-[#0e1117] border border-[#21262d] rounded-xl p-6 hover:border-slate-700 transition-colors space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono font-bold">
                      <Calendar className="w-3.5 h-3.5" />
                      {event.date}
                    </span>
                    <button
                      onClick={() => toggleBookmark(event.id)}
                      className="text-slate-500 hover:text-white transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          bookmarkedEvents.includes(event.id)
                            ? "fill-blue-500 text-blue-400"
                            : ""
                        }`}
                      />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-slate-100 font-serif leading-snug">
                    {event.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans mt-2">
                    {event.description}
                  </p>

                  {/* Event Citations */}
                  <div className="pt-3 border-t border-[#161b22] flex flex-wrap items-center gap-2 mt-4">
                    <span className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">Citations:</span>
                    {event.citations.map((cit, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-[#161b22] text-slate-300 rounded text-[10px] border border-[#21262d] hover:border-slate-600 cursor-pointer"
                      >
                        {cit}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Scroll Panel: Track Insights */}
        <div className="w-80 border-l border-[#161b22] bg-[#0a0c10] overflow-y-auto p-6 space-y-6 flex-shrink-0 scroll-thin select-none">
          {/* AI Track Summary */}
          <div className="p-5 bg-blue-950/15 border border-blue-500/20 rounded-xl space-y-3 shadow-md shadow-blue-500/5">
            <div className="flex items-center gap-2 text-blue-400">
              <Sparkles className="w-4 h-4" />
              <h2 className="text-xs font-bold tracking-tight uppercase font-mono">AI Generated Summary</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-400 font-sans">
              {data.summary}
            </p>
            <div className="flex items-center gap-1.5 text-[9px] text-slate-500 font-mono pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-500/70" /> Fully verifiable via timeline sources
            </div>
          </div>

          {/* AI Insights & Debate */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-slate-400" />
              <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">AI Debate & Insights</h2>
            </div>
            <div className="p-4 border border-[#21262d] bg-[#0e1117] rounded-xl text-xs leading-relaxed text-slate-400 font-sans shadow">
              {data.aiInsights}
            </div>
          </div>

          {/* Key Entities */}
          <div className="border-t border-[#161b22] pt-4 space-y-4">
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" /> Key People
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.people.map((p, i) => (
                  <span key={i} className="px-2 py-0.5 bg-[#0e1117] text-slate-300 rounded text-xs border border-[#21262d]">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" /> Organizations
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.orgs.map((o, i) => (
                  <span key={i} className="px-2 py-0.5 bg-[#0e1117] text-slate-300 rounded text-xs border border-[#21262d]">
                    {o}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-slate-500" /> Related Topics
              </h3>
              <div className="space-y-1">
                {data.related.map((rel, i) => (
                  <Link
                    key={i}
                    href={`/tracks/${rel.slug}`}
                    className="flex justify-between items-center px-2 py-1.5 bg-[#0e1117] hover:bg-[#161b22] border border-[#21262d] rounded text-xs text-slate-300 hover:text-white transition-colors"
                  >
                    {rel.title}
                    <ArrowUpRight className="w-3 h-3 text-slate-500" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
