"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  History,
  Settings,
  LogOut,
  ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/hooks/useAuth";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const menuItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "New Analysis", href: "/analyze", icon: Activity },
    { label: "History", href: "/history", icon: History },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    router.push("/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-glass border-r border-glass-border flex flex-col justify-between py-8 px-4 backdrop-blur-xl relative z-20">
      <div className="space-y-8">
        {/* Brand/Logo Header */}
        <div className="flex items-center gap-3 px-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-accent-cyan to-accent-purple flex items-center justify-center shadow-glow-cyan">
            <span className="font-heading font-bold text-lg text-bg-void">N</span>
          </div>
          <div>
            <span className="font-heading font-bold text-lg text-white block tracking-tight">NEURIXA</span>
            <span className="text-[9px] text-accent-cyan tracking-wider font-semibold uppercase block -mt-1">
              Medical AI Portal
            </span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${
                  isActive
                    ? "bg-accent-cyan/10 border border-accent-cyan/20 text-accent-cyan shadow-glow-cyan"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.03] border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} className={isActive ? "text-accent-cyan" : "text-slate-400 group-hover:text-white transition-colors"} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                <ChevronRight
                  size={14}
                  className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                    isActive ? "text-accent-cyan opacity-100" : "text-slate-600"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Logout Action */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-severe hover:bg-severe/10 border border-transparent transition-all w-full cursor-pointer"
      >
        <LogOut size={18} />
        <span className="text-sm font-medium">Log Out</span>
      </button>
    </aside>
  );
}
