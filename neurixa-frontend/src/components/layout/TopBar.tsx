"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { User, Bell, Radio, Sun, Moon } from "lucide-react";

export default function TopBar() {
  const { user } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDark = document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };
  
  // Clean readable calendar date
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <header className="h-20 bg-glass border-b border-glass-border flex items-center justify-between px-8 backdrop-blur-xl relative z-15 transition-all">
      {/* Search/Context indicator */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
          <Radio size={12} className="animate-pulse" />
          <span>Core Link Established</span>
        </div>
        <span className="text-xs text-slate-500 font-medium font-mono hidden md:inline">
          {today}
        </span>
      </div>

      {/* User Information */}
      <div className="flex items-center gap-6">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle clinical workspace visual theme"
          className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] border border-glass-border bg-white/[0.01] hover:border-glass-border-hover transition-all cursor-pointer flex items-center justify-center shrink-0"
        >
          {theme === "dark" ? (
            <Sun size={18} className="text-amber-400 animate-spin-slow" />
          ) : (
            <Moon size={18} className="text-accent-purple" />
          )}
        </button>

        {/* Mock Notification bell */}
        <button className="relative p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] border border-glass-border bg-white/[0.01] hover:border-glass-border-hover transition-all cursor-pointer">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent-cyan shadow-glow-cyan" />
        </button>

        {/* Doctor Identity Cards */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-sm font-semibold text-white block">
              {user?.full_name || "Clinical Practitioner"}
            </span>
            <span className="text-[10px] text-slate-500 font-mono tracking-wide block">
              {user?.email || "staff@neurixa.ai"}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-glass-border flex items-center justify-center text-accent-cyan shadow-glow-cyan">
            <User size={18} />
          </div>
        </div>
      </div>
    </header>
  );
}
