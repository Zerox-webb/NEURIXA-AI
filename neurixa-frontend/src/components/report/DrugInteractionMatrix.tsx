"use client";

import { InteractionResult } from "@/types/neurixa";
import { AlertCircle, ShieldCheck, HelpCircle } from "lucide-react";

interface DrugInteractionMatrixProps {
  interactions: InteractionResult[];
}

export default function DrugInteractionMatrix({ interactions }: DrugInteractionMatrixProps) {
  if (!interactions || interactions.length === 0) {
    return (
      <div className="glass-panel p-8 rounded-3xl border border-glass-border text-center flex flex-col items-center justify-center py-12">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
          <ShieldCheck size={24} />
        </div>
        <h4 className="text-lg font-heading font-bold text-white mb-1">No Compound Interferences</h4>
        <p className="text-xs text-slate-500 font-light max-w-sm">
          No warnings or safety counter-indications mapped inside active prescription drugs.
        </p>
      </div>
    );
  }

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CONTRAINDICATED":
        return "text-red-400 bg-red-950/20 border-red-800/40 font-bold";
      case "SEVERE":
        return "text-red-500 bg-red-500/10 border-red-500/20";
      case "MODERATE":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      case "MILD":
        return "text-amber-400 bg-amber-500/10 border-amber-500/20";
      default:
        return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent-cyan/10 border border-accent-cyan/20 flex items-center justify-center text-accent-cyan">
          <AlertCircle size={20} />
        </div>
        <div>
          <h3 className="text-xl font-heading font-bold text-white">Drug Interaction Matrix</h3>
          <p className="text-xs text-slate-500 font-light">
            Compound interferences warning vectors and clinical adjustments.
          </p>
        </div>
      </div>

      <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-glass-border bg-white/[0.01] text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">Drug A</th>
                <th className="py-4 px-6">Drug B</th>
                <th className="py-4 px-6">Mechanism</th>
                <th className="py-4 px-6">Physiological Effect</th>
                <th className="py-4 px-6">Risk Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/30">
              {interactions.map((inter, idx) => (
                <tr key={idx} className="hover:bg-white/[0.01] transition-colors group">
                  <td className="py-4 px-6 text-white font-semibold">{inter.drug_a}</td>
                  <td className="py-4 px-6 text-white font-semibold">{inter.drug_b}</td>
                  <td className="py-4 px-6 text-slate-300 font-light leading-relaxed max-w-xs">
                    {inter.mechanism}
                  </td>
                  <td className="py-4 px-6 text-slate-400 font-light leading-relaxed max-w-xs">
                    {inter.effect}
                    {inter.recommendation && (
                      <span className="block text-xs text-accent-cyan mt-1.5 font-medium font-sans">
                        💡 Rec: {inter.recommendation}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 ${getSeverityStyle(
                        inter.severity
                      )}`}
                    >
                      {inter.severity === "CONTRAINDICATED" && (
                        <AlertCircle size={12} className="text-red-400 animate-bounce" />
                      )}
                      {inter.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
