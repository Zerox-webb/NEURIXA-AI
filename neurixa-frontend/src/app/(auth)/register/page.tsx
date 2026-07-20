"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import gsap from "gsap";
import { Lock, Mail, User, ShieldAlert, KeyRound } from "lucide-react";
import axios from "@/lib/axios";
import { useAuth } from "@/hooks/useAuth";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [showGoogle, setShowGoogle] = useState(false);
  const [isMockGoogle, setIsMockGoogle] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { setCredentials } = useAuth();

  const handleMockGoogleClick = () => {
    toast.error("Google Client ID is missing. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID in neurixa-frontend/.env.local to enable real Google Sign-In.", {
      duration: 5000,
    });
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const handleGoogleLogin = async (response: any) => {
    setIsLoading(true);
    try {
      // 1. Submit Google ID token to backend
      const loginRes = await axios.post("/auth/google", {
        credential: response.credential,
      });

      const token = loginRes.data.access_token;
      
      // Keep token momentarily in localStorage for me call context
      localStorage.setItem("neurixa_token", token);

      // 2. Fetch User Profile Info
      const profileRes = await axios.get("/auth/me");

      // 3. Dispatch to Redux + Synced local storage
      setCredentials(token, {
        email: profileRes.data.email,
        full_name: profileRes.data.full_name,
        language_preference: profileRes.data.language_preference || "en",
      });

      toast.success("Welcome to NEURIXA, " + profileRes.data.full_name + "!");
      
      // Animate out and redirect
      gsap.to(cardRef.current, {
        opacity: 0,
        y: -20,
        duration: 0.3,
        onComplete: () => router.push("/dashboard"),
      });
    } catch (err: any) {
      console.error(err);
      toast.error("Google sign-in failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // GSAP entrance reveal
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.9, y: 30 },
        { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "power3.out" }
      );
      gsap.fromTo(
        ".auth-stagger",
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, delay: 0.2, ease: "power2.out" }
      );
    });

    // Initialize Google Sign-In
    const initGoogle = () => {
      if (typeof window !== "undefined" && (window as any).google?.accounts?.id) {
        const client_id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
        if (!client_id || client_id.trim() === "" || client_id.includes("your_google_client_id")) {
          console.warn("Google Client ID is not configured. Google Sign-In is running in mock mode.");
          setIsMockGoogle(true);
          setShowGoogle(true);
          return;
        }
        setIsMockGoogle(false);
        setShowGoogle(true);
        try {
          (window as any).google.accounts.id.initialize({
            client_id: client_id,
            callback: handleGoogleLogin,
          });
          // Small delay to ensure Ref container is mounted and available
          setTimeout(() => {
            if (googleBtnRef.current) {
              (window as any).google.accounts.id.renderButton(
                googleBtnRef.current,
                { theme: "dark", size: "large", width: "100%" }
              );
            }
          }, 100);
        } catch (err) {
          console.error("Failed to initialize Google login:", err);
          setIsMockGoogle(true);
        }
      }
    };

    initGoogle();
    const interval = setInterval(() => {
      if ((window as any).google?.accounts?.id) {
        initGoogle();
        clearInterval(interval);
      }
    }, 500);

    return () => {
      ctx.revert();
      clearInterval(interval);
    };
  }, []);

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      // 1. Submit Registration
      const regRes = await axios.post("/auth/register", {
        email: data.email,
        password: data.password,
        full_name: data.fullName,
      });

      const token = regRes.data.access_token;
      
      // Temporary token for next context
      localStorage.setItem("neurixa_token", token);

      // 2. Fetch User Profile Info
      const profileRes = await axios.get("/auth/me");

      // 3. Update Redux store state
      setCredentials(token, {
        email: profileRes.data.email,
        full_name: profileRes.data.full_name,
        language_preference: profileRes.data.language_preference || "en",
      });

      toast.success("Welcome to NEURIXA, " + profileRes.data.full_name + "!");
      
      // Animate transition and redirect to Dashboard
      gsap.to(cardRef.current, {
        opacity: 0,
        y: -20,
        duration: 0.3,
        onComplete: () => router.push("/dashboard"),
      });
    } catch (err: any) {
      if (err.response?.status === 400) {
        toast.error("An account with this email already exists.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-transparent px-6 relative select-none">
      {/* Background glowing spheres */}
      <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-accent-cyan/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-accent-purple/10 blur-[120px] rounded-full pointer-events-none" />

      <div
        ref={cardRef}
        className="w-full max-w-md glass-panel p-8 md:p-10 rounded-3xl relative z-10 border border-glass-border shadow-2xl"
      >
        {/* App Logo Header */}
        <div className="auth-stagger text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-accent-cyan to-accent-purple flex items-center justify-center mx-auto mb-4 shadow-glow-cyan">
            <span className="font-heading font-bold text-2xl text-bg-void">N</span>
          </div>
          <h2 className="font-heading font-bold text-3xl text-white">Create Account</h2>
          <p className="text-xs text-accent-cyan tracking-wider font-semibold uppercase mt-1">
            SMARTER PREDICTIONS. SAFER TREATMENTS.
          </p>
        </div>

        {/* Tab switch */}
        <div className="auth-stagger flex justify-center border-b border-glass-border mb-8 pb-3 gap-6">
          <Link
            href="/login"
            className="font-heading font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Login
          </Link>
          <span className="font-heading font-semibold text-white relative cursor-default">
            Register
            <span className="absolute bottom-[-13px] left-0 w-full h-[2px] bg-accent-cyan shadow-glow-cyan" />
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Full Name input field */}
          <div className="auth-stagger space-y-1 relative">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-2">
              Full Name
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <User size={16} />
              </span>
              <input
                {...register("fullName")}
                type="text"
                placeholder="Dr. Evelyn Carter"
                className="w-full bg-white/[0.03] border border-glass-border rounded-xl pl-11 pr-4 py-3.5 text-white placeholder-slate-600 focus:border-accent-cyan focus:bg-white/[0.06] transition-all text-sm"
              />
            </div>
            {errors.fullName && (
              <p className="text-xs text-severe flex items-center gap-1.5 mt-1.5 font-light">
                <ShieldAlert size={12} /> {errors.fullName.message}
              </p>
            )}
          </div>

          {/* Email input field */}
          <div className="auth-stagger space-y-1 relative">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-2">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <Mail size={16} />
              </span>
              <input
                {...register("email")}
                type="email"
                placeholder="evelyn@neurixa.ai"
                className="w-full bg-white/[0.03] border border-glass-border rounded-xl pl-11 pr-4 py-3.5 text-white placeholder-slate-600 focus:border-accent-cyan focus:bg-white/[0.06] transition-all text-sm"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-severe flex items-center gap-1.5 mt-1.5 font-light">
                <ShieldAlert size={12} /> {errors.email.message}
              </p>
            )}
          </div>

          {/* Password input field */}
          <div className="auth-stagger space-y-1 relative">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-2">
              Password (min. 8 characters)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <Lock size={16} />
              </span>
              <input
                {...register("password")}
                type="password"
                placeholder="••••••••"
                className="w-full bg-white/[0.03] border border-glass-border rounded-xl pl-11 pr-4 py-3.5 text-white placeholder-slate-600 focus:border-accent-cyan focus:bg-white/[0.06] transition-all text-sm"
              />
            </div>
            {errors.password && (
              <p className="text-xs text-severe flex items-center gap-1.5 mt-1.5 font-light">
                <ShieldAlert size={12} /> {errors.password.message}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="auth-stagger w-full py-4 mt-8 rounded-xl font-bold btn-primary-gradient flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-bg-void border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                Register Account <KeyRound size={16} />
              </>
            )}
          </button>
        </form>

        {showGoogle && (
          <>
            <div className="auth-stagger my-6 flex items-center justify-center gap-3">
              <span className="h-[1px] w-full bg-glass-border" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">Or continue with</span>
              <span className="h-[1px] w-full bg-glass-border" />
            </div>

            {isMockGoogle ? (
              <button
                type="button"
                onClick={handleMockGoogleClick}
                className="auth-stagger w-full py-3.5 px-4 rounded-xl border border-glass-border bg-white text-bg-void hover:bg-slate-100 transition-all font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-md text-sm"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Sign up with Google
              </button>
            ) : (
              <div className="auth-stagger flex justify-center w-full" ref={googleBtnRef} />
            )}
          </>
        )}

        <p className="auth-stagger text-xs text-center text-slate-500 mt-8">
          AI predictions. Consult a licensed doctor for clinical advice.
        </p>
      </div>
    </div>
  );
}
