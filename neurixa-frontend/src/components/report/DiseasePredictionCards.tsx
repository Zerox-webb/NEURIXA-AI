"use client";

import { DiseasePrediction } from "@/types/neurixa";
import { BrainCircuit, Activity } from "lucide-react";

interface DiseasePredictionCardsProps {
  predictions: DiseasePrediction[];
}

export default function DiseasePredictionCards({ predictions }: DiseasePredictionCardsProps) {
  if (!predictions || predictions.length === 0) {
    return (
      <div className="glass-panel p-8 rounded-3xl border border-glass-border text-center text-slate-500 font-light italic">
        No disease predictions compiled.
      </div>
    );
  }

  const getUrgencyBadge = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "text-red-400 bg-red-950/20 border-red-800/40 animate-pulse";
      case "HIGH":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      case "MEDIUM":
        return "text-amber-400 bg-amber-500/10 border-amber-500/20";
      default:
        return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent-cyan/10 border border-accent-cyan/20 flex items-center justify-center text-accent-cyan">
          <BrainCircuit size={20} />
        </div>
        <div>
          <h3 className="text-xl font-heading font-bold text-white">Disease Diagnostic Predictions</h3>
          <p className="text-xs text-slate-500 font-light">
            Algorithmic predictions mapping active patient symptoms to clinical datasets.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {predictions.map((pred, idx) => {
          const pct = Math.min(Math.max(pred.confidence * 100, 0), 100).toFixed(1);
          
          return (
            <div
              key={idx}
              className="glass-panel p-6 rounded-3xl border border-glass-border flex flex-col justify-between h-[160px] hover:border-glass-border-hover transition-all"
            >
              <div className="flex justify-between items-start gap-4">
                <h4 className="text-lg font-heading font-bold text-white tracking-tight truncate">
                  {pred.disease_name}
                </h4>
                <span
                  className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${getUrgencyBadge(
                    pred.severity
                  )}`}
                >
                  {pred.severity} Severity
                </span>
              </div>

              {/* Progress bar tracking confidence */}
              <div className="space-y-2 mt-4">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Confidence Score</span>
                  <span className="text-accent-cyan font-mono">{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-accent-purple shadow-glow-cyan transition-all duration-1000 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
