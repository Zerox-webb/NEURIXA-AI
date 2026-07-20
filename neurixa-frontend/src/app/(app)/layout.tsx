"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import { useAuth } from "@/hooks/useAuth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, token } = useAuth();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // 1. Sync or verify access tokens
    const storedToken = typeof window !== "undefined" ? localStorage.getItem("neurixa_token") : null;
    
    if (!isAuthenticated && !storedToken) {
      const handle = setTimeout(() => {
        router.replace("/login");
      }, 0);
      return () => clearTimeout(handle);
    } else {
      setChecking(false);
    }
  }, [isAuthenticated, token, router]);

  if (checking) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center bg-transparent select-none">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-accent-cyan to-accent-purple flex items-center justify-center mb-6 shadow-glow-cyan animate-pulse">
          <span className="font-heading font-bold text-2xl text-bg-void">N</span>
        </div>
        <div className="w-6 h-6 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500 font-mono tracking-widest uppercase mt-4">
          Securing session...
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-screen bg-transparent relative overflow-hidden">
      {/* Dynamic backdrop glows */}
      <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-accent-cyan/5 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-64 w-[450px] h-[450px] bg-accent-purple/5 blur-[150px] rounded-full pointer-events-none" />

      {/* Persistent Sidebar */}
      <Sidebar />

      {/* Main workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8 relative z-10">
          {children}
        </main>
      </div>
    </div>
  );
}
