"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CheckCircle2, ShieldAlert, Cpu } from "lucide-react";

interface PipelineProgressProps {
  currentStageIdx: number;
}

const STAGES = [
  "Receiving Input",
  "OCR & Image Processing",
  "Data Processing & Normalization",
  "AI/ML Disease Analysis",
  "Medicine Detection",
  "Multi-Drug Interaction Analysis",
  "RAG Knowledge Retrieval",
  "LLM Analysis & Reasoning",
  "Safety Alert Check",
  "Disclaimer Generation",
  "Final Output Assembly",
  "Translation Ready",
  "Complete ✓",
];

export default function PipelineProgress({ currentStageIdx }: PipelineProgressProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Light up active step using GSAP pulse shadows
    const activeSelector = `.stage-${currentStageIdx}`;
    gsap.fromTo(
      activeSelector,
      { boxShadow: "0 0 0px rgba(0, 212, 255, 0)" },
      {
        boxShadow: "0 0 15px rgba(0, 212, 255, 0.4)",
        duration: 0.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      }
    );
  }, [currentStageIdx]);

  return (
    <div
      ref={containerRef}
      className="glass-panel p-8 rounded-3xl border border-glass-border max-w-2xl mx-auto shadow-2xl relative select-none w-full"
    >
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-accent-cyan/10 border border-accent-cyan/20 flex items-center justify-center mx-auto mb-4 animate-spin-slow">
          <Cpu size={24} className="text-accent-cyan" />
        </div>
        <h2 className="font-heading font-bold text-2xl text-white">Analyzing Medical Profile</h2>
        <p className="text-sm text-slate-400 mt-1 font-light">
          Parsing symptoms, cross-checking compounds, and compiling safety matrices.
        </p>
      </div>

      {/* Progress timeline tracker bar */}
      <div className="relative pl-6 border-l border-glass-border space-y-3.5 max-h-[380px] overflow-y-auto pr-2">
        {STAGES.map((stage, idx) => {
          const isDone = idx < currentStageIdx;
          const isActive = idx === currentStageIdx;
          
          return (
            <div
              key={idx}
              className={`stage-${idx} flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                isActive
                  ? "bg-accent-cyan/10 border-accent-cyan text-accent-cyan shadow-glow-cyan"
                  : isDone
                  ? "bg-emerald-500/[0.02] border-emerald-500/20 text-emerald-400"
                  : "bg-white/[0.01] border-glass-border text-slate-600"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-semibold tracking-wider">
                  Stage {(idx + 1).toString().padStart(2, "0")}
                </span>
                <span className="text-sm font-semibold">{stage}</span>
              </div>
              <div>
                {isDone ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : isActive ? (
                  <div className="w-4 h-4 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full border border-slate-700 bg-slate-900" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Clinical Warning Banner */}
      <div className="mt-8 p-4 rounded-2xl bg-severe/10 border border-severe/20 flex items-start gap-3">
        <ShieldAlert className="text-severe mt-0.5 shrink-0" size={16} />
        <p className="text-xs text-slate-400 leading-relaxed font-light">
          Warning: Evaluating million-pair drug matrices. Do not close or navigate away from this screen until analysis completes.
        </p>
      </div>
    </div>
  );
}
