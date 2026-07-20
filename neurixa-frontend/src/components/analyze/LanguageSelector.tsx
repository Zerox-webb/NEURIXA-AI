"use client";

import { useSession } from "@/hooks/useSession";
import { Globe } from "lucide-react";

export default function LanguageSelector() {
  const { language, setLanguage } = useSession();

  return (
    <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl backdrop-blur-md">
      <Globe size={14} className="text-cyan-400 shrink-0" />
      <span className="text-xs text-white/50 hidden sm:inline">Language:</span>
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="bg-transparent text-xs text-slate-200 outline-none border-none cursor-pointer pr-4 font-semibold font-sans focus:ring-0"
      >
        <option value="en" className="bg-[#090e1a] text-white">English</option>
        <option value="hi" className="bg-[#090e1a] text-white">Hindi (हिंदी)</option>
        <option value="pa" className="bg-[#090e1a] text-white">Punjabi (ਪੰਜਾਬੀ)</option>
        <option value="ta" className="bg-[#090e1a] text-white">Tamil (தமிழ்)</option>
      </select>
    </div>
  );
}
