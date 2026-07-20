"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Settings,
  User,
  Shield,
  Languages,
  Database,
  Radio,
  FileCheck2,
  Lock
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/hooks/useAuth";

export default function SettingsPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "Clinical Practitioner");
  const [email, setEmail] = useState(user?.email || "doctor@neurixa.ai");
  const [department, setDepartment] = useState("Cardiology & Internal Medicine");
  const [licenseNumber, setLicenseNumber] = useState("LIC-2026-9847-X");
  const [langDefault, setLangDefault] = useState(user?.language_preference || "en");

  useEffect(() => {
    // GSAP entry stagger
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".settings-fade",
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power2.out" }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Practitioner configuration saved!");
  };

  return (
    <div ref={containerRef} className="max-w-4xl mx-auto space-y-8 select-none">
      {/* Title */}
      <div className="settings-fade border-b border-glass-border/30 pb-6">
        <h1 className="text-3xl font-heading font-bold text-white tracking-tight flex items-center gap-3">
          <Settings className="text-accent-cyan" size={28} />
          System Settings & Profile
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-light">
          Configure practitioner license details, clinical parameters, and system connections.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile and Details Card */}
        <div className="md:col-span-2 space-y-6">
          <div className="settings-fade glass-panel p-6 md:p-8 rounded-3xl border border-glass-border space-y-6">
            <h3 className="text-lg font-heading font-bold text-white flex items-center gap-2 border-b border-glass-border/30 pb-3">
              <User size={18} className="text-accent-cyan" /> Practitioner Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white/[0.02] border border-glass-border rounded-xl px-4 py-3 text-white text-sm focus:border-accent-cyan outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full bg-white/[0.01] border border-glass-border/50 rounded-xl px-4 py-3 text-slate-500 text-sm outline-none cursor-not-allowed"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                  Clinical Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-white/[0.02] border border-glass-border rounded-xl px-4 py-3 text-white text-sm focus:border-accent-cyan outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                  Medical License ID
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full bg-white/[0.02] border border-glass-border rounded-xl px-4 py-3 text-white text-sm focus:border-accent-cyan outline-none"
                />
              </div>
            </div>
          </div>

          {/* Preferences Card */}
          <div className="settings-fade glass-panel p-6 md:p-8 rounded-3xl border border-glass-border space-y-6">
            <h3 className="text-lg font-heading font-bold text-white flex items-center gap-2 border-b border-glass-border/30 pb-3">
              <Languages size={18} className="text-accent-purple" /> Portal Localization Preferences
            </h3>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                  Default Language Localization
                </label>
                <span className="text-xs text-slate-500 font-light block mb-2">
                  Sets default text translation parameters for patient diagnostic reports.
                </span>
                <select
                  value={langDefault}
                  onChange={(e) => setLangDefault(e.target.value)}
                  className="w-full bg-white/[0.02] border border-glass-border rounded-xl px-4 py-3 text-slate-300 text-sm focus:border-accent-purple outline-none cursor-pointer"
                >
                  <option value="en" className="bg-[#090e1a] text-white">English (US)</option>
                  <option value="Hindi" className="bg-[#090e1a] text-white">Hindi (हिंदी)</option>
                  <option value="Punjabi" className="bg-[#090e1a] text-white">Punjabi (ਪੰਜਾਬੀ)</option>
                  <option value="Tamil" className="bg-[#090e1a] text-white">Tamil (தமிழ்)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="settings-fade flex justify-end">
            <button
              type="submit"
              className="px-6 py-3.5 rounded-xl font-bold btn-primary-gradient cursor-pointer shadow-glow-cyan"
            >
              Save Configuration
            </button>
          </div>
        </div>

        {/* Database & Security sidebar */}
        <div className="space-y-6">
          <div className="settings-fade glass-panel p-6 rounded-3xl border border-glass-border space-y-4">
            <h4 className="font-heading font-bold text-white flex items-center gap-2 text-md">
              <Database size={16} className="text-accent-cyan" /> Core Database Status
            </h4>
            <div className="space-y-3.5 pt-2 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-glass-border">
                <span className="text-slate-400">Database Engine</span>
                <span className="text-white font-medium font-mono">MongoDB Atlas</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-glass-border">
                <span className="text-slate-400">Connection Flags</span>
                <span className="text-emerald-400 font-semibold font-mono flex items-center gap-1">
                  <Radio size={10} className="animate-pulse" /> Active
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-glass-border">
                <span className="text-slate-400">Models Vector</span>
                <span className="text-accent-cyan font-semibold font-mono">ICD-10 (GBM)</span>
              </div>
            </div>
          </div>

          <div className="settings-fade glass-panel p-6 rounded-3xl border border-glass-border space-y-4">
            <h4 className="font-heading font-bold text-white flex items-center gap-2 text-md">
              <Lock size={16} className="text-accent-purple" /> Encryption Parameters
            </h4>
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Practitioner token parameters are cryptographically secured using HmacSHA256 tokens.
            </p>
            <div className="space-y-3.5 pt-2 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-glass-border">
                <span className="text-slate-400">Secret Token</span>
                <span className="text-slate-500 font-mono font-medium">HS256 (AES)</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-glass-border">
                <span className="text-slate-400">Token Expire</span>
                <span className="text-slate-500 font-mono font-medium">3600 seconds</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
