"use client";

import { SafetyAlert } from "@/types/neurixa";
import { AlertTriangle, AlertOctagon, CheckSquare } from "lucide-react";

interface SafetyAlertBannerProps {
  alerts: SafetyAlert[];
}

export default function SafetyAlertBanner({ alerts }: SafetyAlertBannerProps) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div className="space-y-4 animate-fade-in w-full">
      {alerts.map((alert, idx) => {
        const isCritical = alert.urgency_level === "CRITICAL" || alert.urgency_level === "HIGH";
        
        return (
          <div
            key={idx}
            className={`p-6 rounded-3xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all ${
              isCritical
                ? "bg-red-500/5 border-red-500/30 shadow-glow-red animate-pulse"
                : "bg-amber-500/5 border-amber-500/30 shadow-glow-amber"
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isCritical
                    ? "bg-red-500/10 border-red-500/20 text-red-400"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                }`}
              >
                {isCritical ? <AlertOctagon size={24} /> : <AlertTriangle size={24} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full border ${
                      isCritical
                        ? "bg-red-500/10 border-red-500/20 text-red-400"
                        : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                    }`}
                  >
                    {alert.alert_type} Alert
                  </span>
                  <span
                    className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-0.5 rounded-full border ${
                      isCritical
                        ? "bg-red-500/15 border-red-500/30 text-red-500 font-bold"
                        : "bg-amber-500/15 border-amber-500/30 text-amber-500 font-bold"
                    }`}
                  >
                    {alert.urgency_level}
                  </span>
                </div>
                <h4 className="text-lg font-heading font-bold text-white mt-2">
                  {alert.message}
                </h4>
              </div>
            </div>

            {/* Required clinical action */}
            <div className="w-full md:w-auto p-4 rounded-2xl bg-white/[0.02] border border-glass-border flex items-start gap-3 min-w-[280px]">
              <CheckSquare className="text-accent-cyan mt-0.5 shrink-0" size={16} />
              <div>
                <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider block">
                  Action Required
                </span>
                <span className="text-xs text-slate-300 font-light mt-0.5 block">
                  {alert.action_required}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
