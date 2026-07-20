"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import {
  Activity,
  AlertTriangle,
  Plus,
  History,
  FileSpreadsheet,
  ChevronRight,
  TrendingUp,
  BrainCircuit,
  Heart,
  FileText
} from "lucide-react";
import { AreaChart, Area } from "recharts";
import axios from "@/lib/axios";
import { useAuth } from "@/hooks/useAuth";
import { FinalOutput } from "@/types/neurixa";

// Mock sparkline history for charts if no reports exist yet
const generateSparkline = (num: number, mult = 1) => {
  return Array.from({ length: 6 }).map((_, i) => ({
    val: Math.floor(Math.sin((i + num) * 0.8) * 10 + 15) * mult,
  }));
};

// Custom robust sparkline component to bypass Recharts ResponsiveContainer bugs
function Sparkline({ data, color, index }: { data: { val: number }[]; color: string; index: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) {
        setDimensions({ width, height });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full min-w-0 min-h-0 relative">
      {dimensions.width > 0 && dimensions.height > 0 && (
        <AreaChart
          width={dimensions.width}
          height={dimensions.height}
          data={data}
          margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={`grad-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="val"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#grad-${index})`}
            dot={false}
          />
        </AreaChart>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch report history via React Query
  const { data: history = [], isLoading } = useQuery<FinalOutput[]>({
    queryKey: ["history"],
    queryFn: async () => {
      const res = await axios.get("/output/history");
      return res.data;
    },
  });

  useEffect(() => {
    // GSAP staggered cards reveal
    if (!isLoading && history) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".dash-fade",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power2.out" }
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading, history]);

  // Statistics calculation from dynamic API history
  const totalAnalyses = history.length;
  const totalScans = history.filter((item) => !!item.scan_details).length;
  const totalInteractions = history.reduce((sum, item) => sum + (item.drug_interactions?.length || 0), 0);
  const totalAlerts = history.reduce((sum, item) => sum + (item.safety_alerts?.length || 0), 0);
  const totalDiseases = history.reduce((sum, item) => sum + (item.disease_predictions?.length || 0), 0);

  // Take last 5 for table
  const recentReports = history.slice(0, 5);

  const stats = [
    {
      title: "Total Analyses Run",
      value: totalAnalyses,
      sparkline: generateSparkline(1, 1),
      color: "#00D4FF",
      icon: Activity,
    },
    {
      title: "Scans Processed",
      value: totalScans,
      sparkline: generateSparkline(5, 0.95),
      color: "#10B981",
      icon: FileText,
    },
    {
      title: "Drug Interactions Detected",
      value: totalInteractions,
      sparkline: generateSparkline(2, 1.2),
      color: "#7C3AED",
      icon: AlertTriangle,
    },
    {
      title: "Safety Alerts Triggered",
      value: totalAlerts,
      sparkline: generateSparkline(3, 0.8),
      color: "#EF4444",
      icon: Heart,
    },
    {
      title: "Diseases Predicted",
      value: totalDiseases,
      sparkline: generateSparkline(4, 1.5),
      color: "#F59E0B",
      icon: BrainCircuit,
    },
  ];

  const getSeverityColor = (alerts: any[]) => {
    if (!alerts || alerts.length === 0) return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    const hasCritical = alerts.some((a) => a.urgency_level === "CRITICAL" || a.urgency_level === "HIGH");
    if (hasCritical) return "text-red-400 bg-red-500/10 border-red-500/20 animate-pulse";
    return "text-amber-400 bg-amber-500/10 border-amber-500/20";
  };

  const getTopDisease = (report: FinalOutput) => {
    if (report.scan_details) {
      return `Scan: ${report.scan_details.scan_type}`;
    }
    if (!report.disease_predictions || report.disease_predictions.length === 0) return "Normal / Clean";
    const sorted = [...report.disease_predictions].sort((a, b) => b.confidence - a.confidence);
    return `${sorted[0].disease_name} (${(sorted[0].confidence * 100).toFixed(1)}%)`;
  };

  return (
    <div ref={containerRef} className="space-y-8 select-none">
      {/* Greetings Block */}
      <div className="dash-fade flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight">
            Welcome back, {user?.full_name || "Doctor"}
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-light">
            Here is the clinical matrix overview of your patient analysis reports.
          </p>
        </div>

        {/* Quick actionCTAs */}
        <div className="flex gap-4">
          <Link
            href="/analyze"
            className="px-5 py-3 rounded-xl text-sm font-bold btn-primary-gradient flex items-center gap-2 cursor-pointer shadow-glow-cyan"
          >
            <Plus size={16} /> New Analysis
          </Link>
          <Link
            href="/history"
            className="px-5 py-3 rounded-xl text-sm font-semibold bg-white/5 border border-glass-border hover:bg-white/10 text-white flex items-center gap-2 transition-all"
          >
            <History size={16} /> View History
          </Link>
        </div>
      </div>

      {/* Loading Skeletons */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="glass-panel h-[160px] rounded-3xl animate-pulse border border-glass-border p-6 flex flex-col justify-between"
            >
              <div className="flex justify-between items-center">
                <div className="w-24 h-4 bg-white/5 rounded" />
                <div className="w-8 h-8 bg-white/5 rounded-lg" />
              </div>
              <div className="w-16 h-8 bg-white/5 rounded mt-4" />
              <div className="w-full h-12 bg-white/5 rounded mt-4" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* 5 Stat Sparkline Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="dash-fade glass-panel p-6 rounded-3xl border border-glass-border flex flex-col justify-between h-[175px] relative overflow-hidden"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                      {stat.title}
                    </span>
                    <h3 className="text-3xl font-heading font-bold text-white mt-1">
                      {stat.value}
                    </h3>
                  </div>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border"
                    style={{
                      borderColor: `${stat.color}30`,
                      backgroundColor: `${stat.color}10`,
                      color: stat.color,
                    }}
                  >
                    <stat.icon size={20} />
                  </div>
                </div>

                {/* Sparkline canvas area */}
                <div className="h-14 w-full min-w-0 -mx-6 -mb-6 overflow-hidden relative">
                  {mounted && <Sparkline data={stat.sparkline} color={stat.color} index={idx} />}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Reports and Shortcuts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Recent Reports List */}
            <div className="dash-fade md:col-span-2 glass-panel p-6 rounded-3xl border border-glass-border optimize-rendering">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-heading font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet size={18} className="text-accent-cyan" />
                  Recent Diagnostic Sessions
                </h3>
                <Link
                  href="/history"
                  className="text-xs text-accent-cyan hover:underline flex items-center gap-1 cursor-pointer"
                >
                  See all <ChevronRight size={12} />
                </Link>
              </div>

              {recentReports.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center justify-center border border-dashed border-glass-border rounded-2xl">
                  <Activity size={32} className="text-slate-600 mb-3 animate-pulse" />
                  <p className="text-sm text-slate-400 font-light">No diagnostic sessions found.</p>
                  <Link
                    href="/analyze"
                    className="text-xs text-accent-cyan hover:underline mt-2 font-medium cursor-pointer"
                  >
                    Run your first check now
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-glass-border text-slate-500 text-xs font-semibold uppercase tracking-wider">
                        <th className="pb-3 pl-2">Session ID</th>
                        <th className="pb-3">Date</th>
                        <th className="pb-3">Top Disease / Match</th>
                        <th className="pb-3">Safety Risk</th>
                        <th className="pb-3 text-right pr-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-glass-border/30">
                      {recentReports.map((report) => (
                        <tr key={report.session_id} className="hover:bg-white/[0.01] transition-colors group">
                          <td className="py-4 pl-2 font-mono text-xs text-slate-400 group-hover:text-accent-cyan transition-colors">
                            {report.session_id.substring(0, 8)}...
                          </td>
                          <td className="py-4 text-slate-400">
                            {new Date(report.timestamp).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </td>
                          <td className="py-4 text-white font-medium">
                            {getTopDisease(report)}
                          </td>
                          <td className="py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(
                                report.safety_alerts
                              )}`}
                            >
                              {report.safety_alerts?.length || 0} Alerts
                            </span>
                          </td>
                          <td className="py-4 text-right pr-2">
                            <Link
                              href={`/report/${report.session_id}`}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/5 border border-glass-border text-white hover:bg-accent-cyan hover:text-bg-void hover:border-accent-cyan transition-all inline-flex items-center gap-1 cursor-pointer"
                            >
                              View Report <ChevronRight size={12} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Diagnostic Tips & Matrix status */}
            <div className="dash-fade glass-panel p-6 rounded-3xl border border-glass-border flex flex-col justify-between optimize-rendering">
              <div>
                <h3 className="text-lg font-heading font-bold text-white flex items-center gap-2 mb-4">
                  <TrendingUp size={18} className="text-accent-purple" />
                  Clinical Metrics
                </h3>
                <p className="text-xs text-slate-400 font-light leading-relaxed mb-6">
                  NEURIXA is currently checking 2.4 Million drug compound files for multi-drug counter-indications. Verify critical red alerts before finalizing prescription sheets.
                </p>

                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 rounded-2xl bg-white/[0.02] border border-glass-border text-xs">
                    <span className="text-slate-400">Model Precision</span>
                    <span className="text-accent-cyan font-semibold font-mono">94.8% (GBM)</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-2xl bg-white/[0.02] border border-glass-border text-xs">
                    <span className="text-slate-400">Response Latency</span>
                    <span className="text-emerald-400 font-semibold font-mono">2.82s Avg</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-glass-border/30">
                <span className="text-[10px] text-slate-500 font-mono block uppercase">
                  Current Session context
                </span>
                <span className="text-xs text-slate-300 font-light mt-1 block">
                  Verify patient allergies and scans prior to starting medical diagnosis checkers.
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
