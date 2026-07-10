"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Eye, EyeOff, Check } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [signUpUsername, setSignUpUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (signUpUsername.length < 3) {
      setError("Username must be at least 3 characters.");
      setLoading(false);
      return;
    }
    if (/\s/.test(signUpUsername)) {
      setError("Username cannot contain spaces.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          username: signUpUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
        },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  const handleGoogleSignup = async () => {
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

  const isEmailValid = email.includes("@") && email.includes(".");
  const getPasswordStrength = () => {
    if (!password) return 0;
    let strength = 0;
    if (password.length >= 6) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    return strength;
  };
  const passwordStrength = getPasswordStrength();

  return (
    <div className="h-screen w-screen flex bg-[#07090e] text-slate-100 font-sans overflow-hidden">
      {/* Left side: Signup form */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 sm:p-12 overflow-y-auto scroll-thin">
        {/* Header Logo */}
        <div className="flex items-center gap-1 select-none flex-shrink-0">
          <span className="font-mono font-black text-sm tracking-wider text-white">TXT</span>
          <span className="w-1 h-1 rounded-full bg-blue-500 mt-1"></span>
        </div>

        {/* Form panel */}
        <div className="max-w-md w-full mx-auto space-y-6 py-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white font-serif">Create your account</h1>
            <p className="text-xs text-slate-500">
              Start understanding the world differently. Free forever, no credit card required.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-xs rounded-lg">
              {error}
            </div>
          )}

          {success ? (
            <div className="p-6 bg-green-950/30 border border-green-900/50 text-green-400 rounded-lg text-center space-y-4">
              <h3 className="font-bold text-sm font-serif">Registration Successful</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                We've sent a verification link to your email. Please check your inbox and verify your address.
              </p>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors inline-block"
                >
                  Proceed to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Social login */}
              <button
                onClick={handleGoogleSignup}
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

              {/* Form */}
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400" htmlFor="full-name">
                      Full Name
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650"
                      placeholder="Alex Morgan"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400" htmlFor="username">
                      Username
                    </label>
                    <input
                      id="username"
                      type="text"
                      required
                      value={signUpUsername}
                      onChange={(e) => setSignUpUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-650"
                      placeholder="alex_morgan"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400" htmlFor="email">
                    Email address
                  </label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#0e1117] border border-[#21262d] rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-white placeholder-slate-600"
                      placeholder="alex@example.com"
                    />
                    {isEmailValid && (
                      <Check className="w-4 h-4 text-blue-500 absolute right-3.5 top-3.5" />
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400" htmlFor="password">
                    Password
                  </label>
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

                  {/* Password strength meter */}
                  {password && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1 h-1 w-full">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`flex-1 h-full rounded transition-all duration-300 ${
                              passwordStrength >= bar
                                ? "bg-green-500"
                                : "bg-[#21262d]"
                            }`}
                          ></div>
                        ))}
                      </div>
                      <span className="block text-[10px] text-green-500 font-semibold font-mono">
                        {passwordStrength >= 3 ? "Strong password" : passwordStrength === 2 ? "Moderate password" : "Weak password"}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>
              </form>
            </>
          )}

          {/* Terms & Privacy */}
          <p className="text-[10px] text-slate-600 leading-normal text-center max-w-sm mx-auto">
            By signing up you agree to our{" "}
            <Link href="#" className="underline">Terms of Service</Link> and{" "}
            <Link href="#" className="underline">Privacy Policy</Link>.
          </p>

          {/* Login redirect */}
          <p className="text-center text-xs text-slate-400">
            Already have an account?{" "}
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
