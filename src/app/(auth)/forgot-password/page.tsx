"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });

    if (resetError) {
      setError(resetError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  return (
    <div className="h-screen w-screen flex bg-[#07090e] text-slate-100 font-sans overflow-hidden">
      {/* Left side: Form panel */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 overflow-y-auto scroll-thin">
        {/* Header Logo */}
        <div className="flex items-center gap-1 select-none flex-shrink-0">
          <span className="font-mono font-black text-sm tracking-wider text-white">TXT</span>
          <span className="w-1 h-1 rounded-full bg-blue-500 mt-1"></span>
        </div>

        {/* Form */}
        <div className="max-w-md w-full mx-auto space-y-6 py-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white font-serif">Reset password</h1>
            <p className="text-xs text-slate-500">
              Enter your email address and we'll send you a link to reset your credentials.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg">
              {error}
            </div>
          )}

          {success ? (
            <div className="p-6 bg-green-950/30 border border-green-900/50 text-green-400 rounded-lg text-center space-y-4">
              <h3 className="font-bold text-sm font-serif">Link Dispatched</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Check your inbox! We've sent a password reset link to your email address.
              </p>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors inline-block"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400" htmlFor="email">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650"
                  placeholder="alex@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? "Sending reset link..." : "Send reset link"}
              </button>
            </form>
          )}

          {/* Login redirect */}
          <p className="text-center text-xs text-slate-400">
            Remember your credentials?{" "}
            <Link href="/login" className="text-blue-500 font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        {/* Footer copyright */}
        <div className="text-[10px] text-slate-600 text-center md:text-left select-none flex-shrink-0">
          © 2025 TXT Technologies Inc.
        </div>
      </div>

      {/* Right side: Promo panel */}
      <div className="hidden md:flex w-1/2 bg-[#0c0e14] border-l border-[#161b22] flex-col justify-center p-12 relative overflow-hidden select-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-blue-500/5 rounded-full border border-blue-500/10 pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-blue-500/5 rounded-full border border-blue-500/10 pointer-events-none"></div>
        
        <div className="max-w-md mx-auto space-y-8 z-10 text-center md:text-left">
          <div className="w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center mx-auto md:mx-0 shadow-lg">
            <span className="font-mono font-black text-xl text-blue-400">T</span>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl font-bold font-serif text-white tracking-tight leading-tight">
              "The Information Operating System"
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed font-sans">
              Understand the world through text, context, knowledge, and trustworthy AI.
            </p>
          </div>

          <div className="space-y-3.5 text-xs text-slate-400">
            <div className="flex items-center justify-center md:justify-start gap-3">
              <span className="w-2 h-2 rounded-full bg-blue-500 shadow"></span>
              <span>200+ curated knowledge tracks</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-3">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow"></span>
              <span>AI with full source attribution</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-3">
              <span className="w-2 h-2 rounded-full bg-purple-500 shadow"></span>
              <span>Connected knowledge graph</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
