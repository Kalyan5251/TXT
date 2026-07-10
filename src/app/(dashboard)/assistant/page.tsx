"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, User, Sparkles, AlertCircle } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: { title: string; source: string }[];
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: "m1",
    role: "assistant",
    content: "Welcome to the TXT AI Assistant. I can synthesize answers across your followed topics, tracking sources directly. How can I help you understand the world today?",
  }
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    // Simulated API request mapping source citations
    setTimeout(() => {
      let assistantReply = "";
      let citations: { title: string; source: string }[] = [];

      const query = input.toLowerCase();
      if (query.includes("ai") || query.includes("artificial")) {
        assistantReply = "Recent updates in Artificial Intelligence highlight a significant reduction in model generation latency, dropping below 10ms per token [Source #1]. Speculative decoding configurations paired with Mixture-of-Experts routing architectures have mitigated serialization bottlenecks [Source #2].";
        citations = [
          { title: "DeepMind Systems Research: Speculative Decoding", source: "DeepMind" },
          { title: "NVIDIA Architecture Whitepaper: Cache Pipelines", source: "NVIDIA" },
        ];
      } else if (query.includes("battery") || query.includes("ev") || query.includes("electric")) {
        assistantReply = "Electric vehicle chemistry has demonstrated a notable transition with silicon-blend solid-state cell prototypes achieving stability over 800 charge-discharge cycles [Source #1]. Additionally, structural pack integrations are removing casing weight, extending driving range by 8% [Source #2].";
        citations = [
          { title: "Solid-State Cycle Stability Assessments", source: "Battery Tech Journal" },
          { title: "Gigafactory Assembly Reductions", source: "AutoTech Weekly" },
        ];
      } else {
        assistantReply = "To formulate a precise answer, I reviewed active track records in space exploration, artificial intelligence, and electric vehicles. No direct matching events occurred in the immediate log, but related research implies that structural optimization and latency reduction remains the dominant target across all three vectors.";
        citations = [
          { title: "TXT System Synapse Logs", source: "System Index" }
        ];
      }

      const assistantMessage: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: assistantReply,
        citations,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setLoading(false);
    }, 1200);
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0a0c10] text-[#e2e8f0]">
      {/* Left panel: Chat canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-[#161b22] px-8 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-500" />
            <h1 className="text-base font-bold text-white font-serif">AI Assistant</h1>
          </div>
          <span className="text-[10px] text-slate-500 font-mono font-bold">MODEL: GEMINI-1.5-FLASH</span>
        </header>

        {/* Chat Thread */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-thin">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-4 max-w-3xl ${
                message.role === "user" ? "ml-auto flex-row-reverse" : ""
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                  message.role === "user"
                    ? "bg-blue-600/10 border border-blue-500/20 text-blue-400"
                    : "bg-[#0e1117] border border-[#21262d] text-white"
                }`}
              >
                {message.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Bubble */}
              <div className="space-y-3 max-w-[85%]">
                <div
                  className={`p-4 rounded-xl text-xs leading-relaxed border ${
                    message.role === "user"
                      ? "bg-blue-600/10 border-blue-500/20 text-blue-100"
                      : "bg-[#0e1117] border-[#21262d] text-slate-300 font-sans shadow-sm"
                  }`}
                >
                  {message.content}
                </div>

                {/* Citations List */}
                {message.citations && message.citations.length > 0 && (
                  <div className="p-3 bg-[#0e1117] border border-[#21262d] rounded-xl space-y-2 max-w-md animate-fadeIn">
                    <span className="block text-[9px] font-bold text-slate-500 tracking-wider uppercase font-mono">Citations Provenance:</span>
                    <div className="space-y-1">
                      {message.citations.map((c, i) => (
                        <div key={i} className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-white transition-colors cursor-pointer">
                          <span className="text-[10px] font-bold text-blue-400 font-mono">[Source #{i + 1}]</span>
                          <span className="underline truncate">{c.title}</span>
                          <span className="text-[9px] text-slate-500">({c.source})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex gap-4 max-w-3xl">
              <div className="w-8 h-8 rounded-lg bg-[#0e1117] border border-[#21262d] flex items-center justify-center text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-[#0e1117] border border-[#21262d] p-4 rounded-xl text-xs text-slate-400 font-mono flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400 animate-spin" /> Synthesizing sources...
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-[#161b22] bg-[#0a0c10] flex-shrink-0">
          <form onSubmit={handleSend} className="max-w-3xl mx-auto flex gap-2">
            <input
              type="text"
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question about AI latency, battery prototypes, etc."
              className="flex-1 px-4 py-2.5 text-xs bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4.5 h-4.5" /> Send
            </button>
          </form>
        </div>
      </div>

      {/* Right panel: Active Context information */}
      <div className="w-80 border-l border-[#161b22] bg-[#0a0c10] p-6 space-y-6 flex-shrink-0 hidden lg:block select-none overflow-y-auto scroll-thin">
        <div className="space-y-4">
          <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Session Scope</h2>
          <p className="text-xs text-slate-500 leading-relaxed font-sans">
            Your assistant session is automatically grounded in your followed Tracks. Queries will prioritize these sources for citation extraction.
          </p>
        </div>

        <div className="space-y-3">
          <span className="block text-[10px] font-bold text-slate-500 tracking-wider uppercase font-mono">Grounded Tracks</span>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-300 bg-[#0e1117] p-2 rounded-lg border border-[#21262d]">
              <span className="w-2 h-2 rounded-full bg-blue-500 shadow"></span> Artificial Intelligence
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300 bg-[#0e1117] p-2 rounded-lg border border-[#21262d]">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow"></span> Electric Vehicles
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300 bg-[#0e1117] p-2 rounded-lg border border-[#21262d]">
              <span className="w-2 h-2 rounded-full bg-purple-500 shadow"></span> Space Exploration
            </div>
          </div>
        </div>

        <div className="p-4 bg-[#0e1117] border border-[#21262d] rounded-xl flex gap-3 text-xs text-slate-500 leading-relaxed font-sans">
          <AlertCircle className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
          <span>The assistant does not search general web engines. All claims represent syntheses of records contained in active tracks.</span>
        </div>
      </div>
    </div>
  );
}
