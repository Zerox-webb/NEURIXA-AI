"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cpu, ShieldAlert, Loader2 } from "lucide-react";

interface AnalysisLoaderProps {
  title?: string;
  subtitle?: string;
  stages?: string[];
}

const DEFAULT_STAGES = [
  "Initializing diagnostic pipelines...",
  "Parsing symptoms & history...",
  "Querying clinical datasets...",
  "Running AI disease prediction models...",
  "Cross-checking drug interactions...",
  "Generating safety matrices...",
  "Finalizing clinical analysis report...",
];

export default function AnalysisLoader({
  title = "Analyzing Clinical Parameters",
  subtitle = "Cross-referencing global medical databases and generating safety reports.",
  stages = DEFAULT_STAGES,
}: AnalysisLoaderProps) {
  const [currentStageIdx, setCurrentStageIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStageIdx((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, 1500);

    return () => clearInterval(interval);
  }, [stages.length]);

  return (
    <div className="w-full max-w-xl mx-auto glass-panel p-8 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl shadow-2xl relative select-none flex flex-col items-center text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center relative">
        <Loader2 size={32} className="text-cyan-400 animate-spin absolute" />
        <Cpu size={24} className="text-cyan-400 animate-pulse" />
      </div>

      <div className="space-y-2">
        <h3 className="font-heading font-extrabold text-2xl text-white tracking-tight">{title}</h3>
        <p className="text-sm text-white/50 font-light max-w-md mx-auto">{subtitle}</p>
      </div>

      {/* Progress Line */}
      <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5 max-w-sm">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 shadow-glow-cyan"
          initial={{ width: "0%" }}
          animate={{ width: `${((currentStageIdx + 1) / stages.length) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Active Stage Indicator */}
      <div className="h-6 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={currentStageIdx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="text-xs font-mono font-semibold tracking-wider text-cyan-400 uppercase"
          >
            {stages[currentStageIdx]}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Clinical Disclaimer Block */}
      <div className="w-full p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-left">
        <ShieldAlert className="text-amber-400 mt-0.5 shrink-0" size={16} />
        <p className="text-[11px] text-white/60 leading-relaxed font-light">
          Medical AI diagnostics: processing compound-level safety matrices. Please do not close or navigate away from this tab until the analysis is finalized.
        </p>
      </div>
    </div>
  );
}
