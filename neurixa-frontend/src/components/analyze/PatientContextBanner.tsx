"use client";

import { useSession } from "@/hooks/useSession";
import { X, Play, Trash2, Activity } from "lucide-react";
import toast from "react-hot-toast";

interface PatientContextBannerProps {
  onSwitchTab?: (tabId: string) => void;
}

export default function PatientContextBanner({ onSwitchTab }: PatientContextBannerProps) {
  const { symptoms, drugNames, removeSymptom, removeDrug, resetSession } = useSession();

  const handleClear = () => {
    resetSession();
    toast.success("Active session reset successfully.");
  };

  const hasData = symptoms.length > 0 || drugNames.length > 0;

  if (!hasData) return null;

  return (
    <div className="glass-panel p-4 rounded-2xl border border-white/10 bg-slate-950/20 backdrop-blur-md mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-cyan-400" />
          <h4 className="text-xs font-extrabold uppercase tracking-widest text-white">Active Patient Context</h4>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {/* Symptoms Tags */}
          {symptoms.map((symptom) => (
            <span
              key={symptom}
              className="inline-flex items-center gap-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs px-2.5 py-1 rounded-full font-medium"
            >
              {symptom}
              <button
                onClick={() => removeSymptom(symptom)}
                className="hover:text-cyan-200 transition-colors cursor-pointer"
              >
                <X size={12} />
              </button>
            </span>
          ))}

          {/* Drugs Tags */}
          {drugNames.map((drug) => (
            <span
              key={drug}
              className="inline-flex items-center gap-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs px-2.5 py-1 rounded-full font-medium"
            >
              {drug}
              <button
                onClick={() => removeDrug(drug)}
                className="hover:text-purple-200 transition-colors cursor-pointer"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={handleClear}
          className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 border border-white/10 text-white/70 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 flex items-center gap-1.5 cursor-pointer transition-all"
        >
          <Trash2 size={12} /> Clear Context
        </button>

        {onSwitchTab && (
          <button
            onClick={() => onSwitchTab("pipeline")}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center gap-1.5 cursor-pointer shadow-glow-cyan transition-all"
          >
            <Play size={12} className="fill-black" /> Run Full Pipeline
          </button>
        )}
      </div>
    </div>
  );
}
