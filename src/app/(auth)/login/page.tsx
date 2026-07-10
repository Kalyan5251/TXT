"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/feed");
  };

  const handleGoogleLogin = async () => {
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (authError) {
      setError(authError.message);
    }
  };

  return (
    <div className="h-screen w-screen flex bg-[#07090e] text-slate-100 font-sans overflow-hidden">
      {/* Left side: Login form */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 overflow-y-auto scroll-thin">
        {/* Header Logo */}
        <div className="flex items-center gap-1 select-none">
          <span className="font-mono font-black text-sm tracking-wider text-white">TXT</span>
          <span className="w-1 h-1 rounded-full bg-blue-500 mt-1"></span>
        </div>

        {/* Form panel */}
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white font-serif">Welcome back</h1>
            <p className="text-xs text-slate-500">Sign in to your TXT account to continue.</p>
          </div>

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg">
              {error}
            </div>
          )}

          {/* Social login */}
          <button
            onClick={handleGoogleLogin}
            type="button"
            className="w-full py-2.5 bg-[#0e1117] border border-[#21262d] hover:bg-[#161b22] text-slate-300 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#161b22]"></div>
            <span className="flex-shrink mx-4 text-[9px] text-slate-500 uppercase tracking-widest font-mono">or continue with email</span>
            <div className="flex-grow border-t border-[#161b22]"></div>
          </div>

          {/* Email form */}
          <form onSubmit={handleLogin} className="space-y-4">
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
                className="w-full px-3.5 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-600"
                placeholder="alex@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-slate-400" htmlFor="password">
                  Password
                </label>
                <Link href="#" className="text-xs text-blue-500 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-600"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 py-1 select-none">
              <input
                id="keep-signed"
                type="checkbox"
                defaultChecked
                className="rounded bg-[#0e1117] border-[#21262d] text-blue-600 focus:ring-0 focus:ring-offset-0 w-4 h-4 cursor-pointer"
              />
              <label htmlFor="keep-signed" className="text-xs text-slate-400 cursor-pointer">
                Keep me signed in for 30 days
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* Create account redirect */}
          <p className="text-center text-xs text-slate-400">
            Don't have an account?{" "}
            <Link href="/signup" className="text-blue-500 font-semibold hover:underline">
              Create one free
            </Link>
          </p>
        </div>

        {/* Footer copyright */}
        <div className="text-[10px] text-slate-600 text-center md:text-left select-none">
          © 2025 TXT Technologies Inc.
        </div>
      </div>

      {/* Right side: Promo graphic panel */}
      <div className="hidden md:flex w-1/2 bg-[#0c0e14] border-l border-[#161b22] flex-col justify-center p-12 relative overflow-hidden select-none">
        
        {/* Background abstract layout elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-blue-500/5 rounded-full border border-blue-500/10 pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-blue-500/5 rounded-full border border-blue-500/10 pointer-events-none"></div>
        
        <div className="max-w-md mx-auto space-y-8 z-10 text-center md:text-left">
          {/* Promo Icon Logo */}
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
