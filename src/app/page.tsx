"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/supabase/auth-context";
import Link from "next/link";
import { 
  Sparkles, ShieldCheck, HeartHandshake, Eye, ArrowUpRight, 
  ChevronRight, Brain, BarChart, Settings, Compass, Search, 
  Bookmark, Bot, Check, X, ShieldAlert, Calendar, Home, Layers
} from "lucide-react";

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push("/feed");
    }
  }, [user, router]);
  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 font-sans overflow-y-auto scroll-thin selection:bg-blue-500/30">
      
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-50 bg-[#07090e]/80 backdrop-blur-md border-b border-[#161b22]/50 px-6 sm:px-12 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-1.5 select-none">
          <span className="font-mono font-black text-xl tracking-wider text-white">TXT</span>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1"></span>
        </div>
        
        {/* Navigation links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400 select-none">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#tracks" className="hover:text-white transition-colors">Tracks</a>
          <a href="#ai" className="hover:text-white transition-colors">AI</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
        </nav>

        {/* Auth Buttons */}
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link href="/login" className="text-slate-400 hover:text-white transition-colors">
            Log in
          </Link>
          <Link
            href="/signup"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-semibold"
          >
            Get started free
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 pt-16 sm:pt-24 pb-12 flex flex-col items-center text-center max-w-4xl mx-auto space-y-8 select-none">
        {/* Release Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#161b22] border border-[#30363d]/60 text-xs font-medium text-blue-400 shadow-sm animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Now in public beta — the future of information understanding
        </div>

        {/* Main Header */}
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight text-white max-w-3xl">
          The Information <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-500">Operating System</span>
        </h1>
        
        {/* Subtitle */}
        <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed font-sans">
          TXT helps you understand the world through text, context, knowledge, and trustworthy AI. 
          Not a news feed. Not a chatbot. A system for real comprehension.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 w-full sm:w-auto">
          <Link
            href="/signup"
            className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-colors text-center"
          >
            Start for free
          </Link>
          <a
            href="#features"
            className="w-full sm:w-auto px-8 py-3.5 bg-[#0e1117] border border-[#30363d] hover:bg-[#161b22] text-slate-300 rounded-lg text-sm font-semibold transition-colors text-center"
          >
            See how it works
          </a>
        </div>
      </section>

      {/* App UI Preview Mockup */}
      <section className="px-6 py-8 max-w-5xl mx-auto">
        <div className="bg-[#0c0e14] border border-[#21262d] rounded-xl overflow-hidden shadow-2xl pulse-glow flex h-[480px]">
          {/* Mock Sidebar */}
          <div className="w-48 bg-[#07090e] border-r border-[#161b22]/50 p-4 space-y-6 hidden sm:block">
            <div className="flex items-center gap-1.5 px-2">
              <span className="font-mono font-bold text-xs text-white">txt.so</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-500 rounded"><Home className="w-3.5 h-3.5" /> Home</div>
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-500 rounded"><Compass className="w-3.5 h-3.5" /> Explore</div>
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-white bg-[#161b22] rounded font-semibold"><Layers className="w-3.5 h-3.5 text-blue-500" /> Tracks</div>
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-500 rounded"><Search className="w-3.5 h-3.5" /> Search</div>
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-500 rounded"><Bookmark className="w-3.5 h-3.5" /> Saved</div>
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-500 rounded"><Bot className="w-3.5 h-3.5" /> AI Assistant</div>
            </div>
          </div>

          {/* Mock Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* Center Area */}
            <div className="flex-1 p-6 space-y-4 overflow-y-auto scroll-thin border-r border-[#161b22]/50">
              <span className="text-[10px] uppercase font-mono font-bold text-blue-400">Artificial Intelligence Track</span>
              <h2 className="text-xl font-bold text-white font-serif leading-snug">
                OpenAI releases GPT-5 with reasoning capabilities
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                A breakthrough in large language model reasoning. GPT-5 demonstrates significant improvements in multi-step logic, coding tasks, and scientific analysis...
              </p>
              <div className="p-3 bg-[#0a0c10] border border-[#21262d] rounded-lg space-y-1.5">
                <span className="text-[9px] uppercase font-mono text-amber-500 flex items-center gap-1 font-bold">
                  <Sparkles className="w-3 h-3 animate-spin" /> AI Summary available
                </span>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  14 sources synthesized • 3 min read
                </p>
              </div>
            </div>

            {/* Right Panel */}
            <div className="w-48 p-4 bg-[#07090e] space-y-4 hidden md:block">
              <span className="text-[9px] font-bold text-slate-500 tracking-wider uppercase font-mono">Key Entities</span>
              <div className="space-y-1 text-xs">
                <div className="text-white flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-blue-500"></span> OpenAI</div>
                <div className="text-white flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-blue-500"></span> Sam Altman</div>
                <div className="text-white flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-blue-500"></span> GPT-5</div>
              </div>
              <span className="block text-[9px] font-bold text-slate-500 tracking-wider uppercase font-mono pt-2">Related</span>
              <div className="space-y-1 text-[10px]">
                <div className="text-slate-400 bg-[#161b22]/50 px-2 py-1 rounded border border-[#21262d]">Machine Learning</div>
                <div className="text-slate-400 bg-[#161b22]/50 px-2 py-1 rounded border border-[#21262d]">LLMs</div>
                <div className="text-slate-400 bg-[#161b22]/50 px-2 py-1 rounded border border-[#21262d]">Reasoning</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section className="px-6 py-12 border-y border-[#161b22] select-none max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        <div>
          <span className="block text-3xl font-black text-white">50K+</span>
          <span className="text-xs text-slate-500 font-medium">Knowledge workers</span>
        </div>
        <div>
          <span className="block text-3xl font-black text-white">2M+</span>
          <span className="text-xs text-slate-500 font-medium">Topics tracked</span>
        </div>
        <div>
          <span className="block text-3xl font-black text-white">98%</span>
          <span className="text-xs text-slate-500 font-medium">Source accuracy</span>
        </div>
        <div>
          <span className="block text-3xl font-black text-white">140+</span>
          <span className="text-xs text-slate-500 font-medium">Countries</span>
        </div>
      </section>

      {/* Problem Section (Information vs Understanding) */}
      <section className="px-6 py-20 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 select-none">
        <div className="space-y-4">
          <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">The Problem</span>
          <h2 className="text-3xl font-black text-white font-serif tracking-tight leading-tight">
            Information is abundant.<br />Understanding is rare.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed font-sans">
            We are drowning in content — news, reports, threads, papers, feeds. 
            But volume isn't comprehension. Speed isn't understanding. TXT was built to change that.
          </p>
          <div className="space-y-2.5 pt-4 text-xs font-medium text-slate-500">
            <div className="flex items-center gap-2 text-red-600/70"><X className="w-4 h-4 flex-shrink-0" /> Endless scrolling without context or depth</div>
            <div className="flex items-center gap-2"><X className="w-4 h-4 flex-shrink-0" /> Fragmented sources with no unified view</div>
            <div className="flex items-center gap-2"><X className="w-4 h-4 flex-shrink-0" /> AI that generates answers but hides sources</div>
            <div className="flex items-center gap-2"><X className="w-4 h-4 flex-shrink-0" /> No system for building actual knowledge</div>
          </div>
        </div>

        <div className="bg-[#0e1117] border border-[#21262d] p-8 rounded-xl space-y-6 flex flex-col justify-center">
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-slate-100 text-sm">Structured tracks that build understanding over time</h4>
            </div>
          </div>
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-slate-100 text-sm">Multi-source synthesis with full attribution</h4>
            </div>
          </div>
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-slate-100 text-sm">AI that explains its reasoning and cites its sources</h4>
            </div>
          </div>
          <div className="flex gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-slate-100 text-sm">A knowledge graph that connects ideas and entities</h4>
            </div>
          </div>
        </div>
      </section>

      {/* "How TXT Works" Section */}
      <section className="px-6 py-16 border-t border-[#161b22] bg-[#0c0e14]/50 select-none">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">How TXT Works</span>
            <h2 className="text-3xl font-black text-white font-serif tracking-tight">Understanding in three steps</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center font-bold text-xs text-blue-400 font-mono">1</div>
              <h3 className="font-bold text-white text-sm">Choose your Tracks</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                Follow topics that matter to you — from AI and geopolitics to biotech and economics. Each Track is a living knowledge stream.
              </p>
            </div>

            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center font-bold text-xs text-blue-400 font-mono">2</div>
              <h3 className="font-bold text-white text-sm">TXT synthesizes context</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                Our system connects sources, identifies key entities, builds timelines, and surfaces the context you need to understand — not just read.
              </p>
            </div>

            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center font-bold text-xs text-blue-400 font-mono">3</div>
              <h3 className="font-bold text-white text-sm">Ask your AI Assistant</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                When you need to go deeper, ask. The AI cites its sources, shows its reasoning, and connects ideas across your entire knowledge base.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid Section */}
      <section id="features" className="px-6 py-20 border-t border-[#161b22] select-none max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">Core Features</span>
          <h2 className="text-3xl font-black text-white font-serif tracking-tight">Built for serious knowledge work</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 hover:border-slate-800 transition-colors">
            <span className="w-8 h-8 rounded bg-[#161b22] flex items-center justify-center text-blue-500"><Layers className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Knowledge Tracks</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Structured topic streams that build your understanding progressively. Follow AI, science, markets, or any domain.
            </p>
          </div>

          <div className="p-6 bg-[#0e1117] border border-blue-600 rounded-xl space-y-3 shadow-lg shadow-blue-500/5">
            <span className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white"><ShieldCheck className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Trustworthy AI</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Ask questions and get answers with full source attribution. The AI shows its work — no hallucinations, no black boxes.
            </p>
          </div>

          <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 hover:border-slate-800 transition-colors">
            <span className="w-8 h-8 rounded bg-[#161b22] flex items-center justify-center text-blue-500"><Brain className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Knowledge Graph</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              See how ideas, people, companies, and events connect. Understand the relationships that give context its meaning.
            </p>
          </div>

          <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 hover:border-slate-800 transition-colors">
            <span className="w-8 h-8 rounded bg-[#161b22] flex items-center justify-center text-blue-500"><Calendar className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Event Timelines</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Every major development tracked chronologically. See how a story evolved, not just where it stands today.
            </p>
          </div>

          <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 hover:border-slate-800 transition-colors">
            <span className="w-8 h-8 rounded bg-[#161b22] flex items-center justify-center text-blue-500"><Search className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Deep Search</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Search across topics, entities, events, and research. Find what you need without leaving the context you were reading in.
            </p>
          </div>

          <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-3 hover:border-slate-800 transition-colors">
            <span className="w-8 h-8 rounded bg-[#161b22] flex items-center justify-center text-blue-500"><Bookmark className="w-4.5 h-4.5" /></span>
            <h3 className="font-bold text-white text-sm">Knowledge Library</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Save, organize, and annotate anything. Build a personal knowledge base that grows with you and connects your own research.
            </p>
          </div>
        </div>
      </section>

      {/* Tracks Selection Grid */}
      <section id="tracks" className="px-6 py-20 border-t border-[#161b22] select-none bg-[#0c0e14]/50">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">Tracks</span>
            <h2 className="text-3xl font-black text-white font-serif tracking-tight">Follow what matters to you</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">Tracks are structured knowledge streams built for depth, not virality.</p>
          </div>

          {/* Tracks pills */}
          <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
            {["Artificial Intelligence", "Geopolitics", "Biotechnology", "Financial Markets", "Climate Science", "Space Exploration", "Quantum Computing", "Cybersecurity", "Economic Policy", "Neuroscience"].map((track) => (
              <span
                key={track}
                className="px-4 py-2 rounded-lg bg-[#0e1117] border border-[#21262d] text-xs font-medium text-slate-300 hover:text-white cursor-pointer hover:border-slate-700 transition-colors"
              >
                {track}
              </span>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link href="/signup" className="inline-flex items-center gap-1 text-xs font-bold text-blue-500 hover:text-blue-400 font-mono tracking-tight uppercase hover:underline">
              Browse all 200+ tracks <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* AI Trust section */}
      <section id="ai" className="px-6 py-20 border-t border-[#161b22] max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center select-none">
        <div className="space-y-4">
          <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">AI Assistant</span>
          <h2 className="text-3xl font-black text-white font-serif tracking-tight leading-tight">
            AI that earns your trust through transparency
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed font-sans">
            Unlike generic AI chat, TXT's assistant is grounded in your Tracks, cites every source, and shows you exactly how it reasoned its way to an answer.
          </p>
          <div className="space-y-2 pt-2 text-xs text-slate-400">
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Every answer comes with source attribution</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Contextually aware of your Track history</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Explain, summarize, compare, or go deeper</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Research mode for multi-source analysis</div>
          </div>
        </div>

        {/* AI Chat Window Mockup */}
        <div className="bg-[#0c0e14] border border-[#21262d] rounded-xl overflow-hidden shadow-xl p-4 space-y-4">
          <div className="flex justify-between items-center border-b border-[#161b22] pb-2 text-[10px] font-mono text-slate-500">
            <span>TXT AI Assistant</span>
            <span className="text-green-500">• Research mode</span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed">
            <div className="bg-[#161b22]/40 border border-[#21262d] p-3 rounded-lg text-slate-400">
              Explain the geopolitical implications of the latest AI export restrictions
            </div>
            
            <div className="bg-white/5 border border-[#21262d] p-3 rounded-lg text-slate-200 space-y-2">
              <p>The recent AI chip export controls signal a fundamental shift in how states treat AI as a strategic asset comparable to nuclear technology. Three key implications...</p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[9px] font-mono">
                <span className="bg-[#161b22] text-slate-400 border border-[#21262d] px-1.5 py-0.5 rounded">Reuters</span>
                <span className="bg-[#161b22] text-slate-400 border border-[#21262d] px-1.5 py-0.5 rounded">FT Analysis</span>
                <span className="bg-[#161b22] text-slate-400 border border-[#21262d] px-1.5 py-0.5 rounded">CSIS Report</span>
                <span className="text-slate-500 self-center">+4 sources</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              placeholder="Ask a follow-up..."
              className="flex-1 bg-[#07090e] border border-[#21262d] px-3 py-1.5 rounded-lg text-xs text-slate-400 focus:outline-none"
            />
            <button className="px-3 py-1.5 bg-blue-600 rounded-lg text-xs font-semibold text-white">Send</button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-6 py-20 border-t border-[#161b22] select-none bg-[#0c0e14]/50">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold text-blue-500 uppercase tracking-widest">Testimonials</span>
            <h2 className="text-3xl font-black text-white font-serif tracking-tight">Trusted by knowledge workers</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <p className="text-xs leading-relaxed text-slate-400 italic font-serif">
                "TXT replaced four different tools for me. The AI actually understands context, and every answer links back to real sources. Finally."
              </p>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-white">MW</div>
                <div>
                  <span className="block text-xs font-bold text-white">Marcus Webb</span>
                  <span className="block text-[10px] text-slate-500">Strategy Analyst, Deloitte</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <p className="text-xs leading-relaxed text-slate-400 italic font-serif">
                "As a researcher, source trust is everything. TXT shows work — I can see exactly where every insight came from."
              </p>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-white">PM</div>
                <div>
                  <span className="block text-xs font-bold text-white">Dr. Priya Mehta</span>
                  <span className="block text-[10px] text-slate-500">Research Lead, MIT</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-4">
              <p className="text-xs leading-relaxed text-slate-400 italic font-serif">
                "I use TXT every morning. It's the only information tool that makes me feel smarter after using it, not just more informed."
              </p>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-white">JE</div>
                <div>
                  <span className="block text-xs font-bold text-white">Jonas Eriksson</span>
                  <span className="block text-[10px] text-slate-500">Founder & CEO</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20 border-t border-[#161b22] text-center max-w-4xl mx-auto space-y-6 select-none">
        <h2 className="text-3xl sm:text-4xl font-black text-white font-serif tracking-tight leading-tight">
          Start understanding the<br />world differently.
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Join 50,000+ researchers, analysts, and knowledge workers. Free to start, no credit card required.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/signup"
            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-colors"
          >
            Create free account
          </Link>
          <a
            href="mailto:sales@txt.so"
            className="px-8 py-3 bg-[#0e1117] border border-[#21262d] hover:bg-[#161b22] text-slate-300 rounded-lg text-sm font-semibold transition-colors"
          >
            Talk to sales
          </a>
        </div>
        <p className="text-[10px] text-slate-600">Free plan available • No credit card required • Cancel anytime</p>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#161b22] bg-[#07090e] px-6 sm:px-12 py-12 select-none">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 text-xs text-slate-500">
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-black text-sm text-white">TXT</span>
              <span className="w-1 h-1 rounded-full bg-blue-500"></span>
            </div>
            <p className="max-w-xs leading-relaxed">
              The Information Operating System. Understand the world through text, context, and trustworthy AI.
            </p>
            <p className="text-[10px] text-slate-600">© 2026 TXT Technologies Inc. All rights reserved.</p>
          </div>

          <div className="space-y-3">
            <span className="block font-bold text-white uppercase tracking-wider text-[10px] font-mono">Product</span>
            <div className="flex flex-col gap-2">
              <a href="#" className="hover:text-white transition-colors">Features</a>
              <a href="#" className="hover:text-white transition-colors">Tracks</a>
              <a href="#" className="hover:text-white transition-colors">AI Assistant</a>
              <a href="#" className="hover:text-white transition-colors">Knowledge Graph</a>
              <a href="#" className="hover:text-white transition-colors">Pricing</a>
            </div>
          </div>

          <div className="space-y-3">
            <span className="block font-bold text-white uppercase tracking-wider text-[10px] font-mono">Developers</span>
            <div className="flex flex-col gap-2">
              <a href="#" className="hover:text-white transition-colors">Documentation</a>
              <a href="#" className="hover:text-white transition-colors">API</a>
              <a href="#" className="hover:text-white transition-colors">Changelog</a>
              <a href="#" className="hover:text-white transition-colors">Status</a>
            </div>
          </div>

          <div className="space-y-3">
            <span className="block font-bold text-white uppercase tracking-wider text-[10px] font-mono">Company</span>
            <div className="flex flex-col gap-2">
              <a href="#" className="hover:text-white transition-colors">About</a>
              <a href="#" className="hover:text-white transition-colors">Blog</a>
              <a href="#" className="hover:text-white transition-colors">Careers</a>
              <a href="#" className="hover:text-white transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
