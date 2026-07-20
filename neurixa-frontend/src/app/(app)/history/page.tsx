"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import {
  History,
  Search,
  Filter,
  Calendar,
  AlertTriangle,
  ChevronRight,
  Loader2,
  Trash2
} from "lucide-react";
import axios from "@/lib/axios";
import { FinalOutput } from "@/types/neurixa";

export default function HistoryPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL"); // ALL, TODAY, WEEK, MONTH

  // Fetch complete reports list from database
  const { data: reports = [], isLoading, refetch } = useQuery<FinalOutput[]>({
    queryKey: ["history-full"],
    queryFn: async () => {
      const res = await axios.get("/output/history");
      return res.data;
    },
  });

  useEffect(() => {
    // GSAP entry reveals
    if (!isLoading && reports.length > 0) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".history-fade",
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: "power2.out" }
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading, reports]);

  // Filtering calculations
  const filteredReports = reports.filter((report) => {
    // 1. Keyword search matches session_id, medicines, or disease predictions
    const matchesKeyword =
      report.session_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.medicine_details?.some((m) => m.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      report.disease_predictions?.some((p) => p.disease_name.toLowerCase().includes(searchTerm.toLowerCase()));

    // 2. Severity check matches top predictions or alerts
    let matchesSeverity = true;
    if (severityFilter !== "ALL") {
      const highestDiseaseSeverity = report.disease_predictions?.some(
        (p) => p.severity.toUpperCase() === severityFilter
      );
      const highestAlertSeverity = report.safety_alerts?.some(
        (a) => a.urgency_level.toUpperCase() === severityFilter
      );
      matchesSeverity = highestDiseaseSeverity || highestAlertSeverity;
    }

    // 3. Date check
    let matchesDate = true;
    if (dateFilter !== "ALL") {
      const reportDate = new Date(report.timestamp);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - reportDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (dateFilter === "TODAY") {
        matchesDate = diffDays <= 1 && reportDate.getDate() === today.getDate();
      } else if (dateFilter === "WEEK") {
        matchesDate = diffDays <= 7;
      } else if (dateFilter === "MONTH") {
        matchesDate = diffDays <= 30;
      }
    }

    return matchesKeyword && matchesSeverity && matchesDate;
  });

  const getSeverityBadge = (report: FinalOutput) => {
    const alerts = report.safety_alerts || [];
    if (alerts.length === 0) return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    const hasCritical = alerts.some((a) => a.urgency_level === "CRITICAL" || a.urgency_level === "HIGH");
    if (hasCritical) return "text-red-400 bg-red-500/10 border-red-500/20 animate-pulse font-semibold";
    return "text-amber-400 bg-amber-500/10 border-amber-500/20";
  };

  const getTopDisease = (report: FinalOutput) => {
    if (report.scan_details) {
      return `Scan: ${report.scan_details.scan_type}`;
    }
    if (!report.disease_predictions || report.disease_predictions.length === 0) return "Normal / Clear";
    const sorted = [...report.disease_predictions].sort((a, b) => b.confidence - a.confidence);
    return `${sorted[0].disease_name} (${(sorted[0].confidence * 100).toFixed(1)}%)`;
  };

  return (
    <div ref={containerRef} className="space-y-8 select-none">
      {/* Page Title */}
      <div className="history-fade flex items-center justify-between border-b border-glass-border/30 pb-6">
        <div>
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight flex items-center gap-3">
            <History className="text-accent-cyan" size={28} />
            Diagnostic Session Log
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-light">
            Search, filter, and review previously compiled patient analysis sheets.
          </p>
        </div>
      </div>

      {/* Filter and Search Action controls bar */}
      <div className="history-fade grid grid-cols-1 md:grid-cols-4 gap-4 bg-white/[0.01] border border-glass-border p-4 rounded-2xl">
        {/* Search */}
        <div className="md:col-span-2 relative flex items-center">
          <Search className="absolute left-4 text-slate-500" size={16} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Session ID, symptoms or medication names..."
            className="w-full bg-white/[0.02] border border-glass-border rounded-xl pl-11 pr-4 py-3 text-white placeholder-slate-600 focus:border-accent-cyan focus:bg-white/[0.05] transition-all text-sm outline-none"
          />
        </div>

        {/* Severity filter */}
        <div className="relative flex items-center bg-white/[0.02] border border-glass-border px-3.5 py-3 rounded-xl gap-2">
          <Filter className="text-accent-cyan" size={16} />
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-transparent text-sm text-slate-300 outline-none border-none cursor-pointer pr-4 font-medium w-full"
          >
            <option value="ALL" className="bg-[#090e1a] text-white">All Severities</option>
            <option value="LOW" className="bg-[#090e1a] text-white">Low Severity</option>
            <option value="MEDIUM" className="bg-[#090e1a] text-white">Medium Severity</option>
            <option value="HIGH" className="bg-[#090e1a] text-white">High Severity</option>
            <option value="CRITICAL" className="bg-[#090e1a] text-white">Critical Severity</option>
          </select>
        </div>

        {/* Date Filter */}
        <div className="relative flex items-center bg-white/[0.02] border border-glass-border px-3.5 py-3 rounded-xl gap-2">
          <Calendar className="text-accent-purple" size={16} />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-transparent text-sm text-slate-300 outline-none border-none cursor-pointer pr-4 font-medium w-full"
          >
            <option value="ALL" className="bg-[#090e1a] text-white">All Timestamps</option>
            <option value="TODAY" className="bg-[#090e1a] text-white">Today</option>
            <option value="WEEK" className="bg-[#090e1a] text-white">Last 7 days</option>
            <option value="MONTH" className="bg-[#090e1a] text-white">Last 30 days</option>
          </select>
        </div>
      </div>

      {/* Reports Table Panel */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Loader2 size={36} className="text-accent-cyan animate-spin" />
          <span className="text-xs text-slate-500 font-mono tracking-widest uppercase mt-4">
            Retrieving history list...
          </span>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="history-fade py-20 text-center flex flex-col items-center justify-center border border-dashed border-glass-border rounded-3xl bg-white/[0.005]">
          <History size={40} className="text-slate-600 mb-3 animate-pulse" />
          <h4 className="text-lg font-heading font-bold text-white mb-1">No Diagnostic Logs Found</h4>
          <p className="text-xs text-slate-500 font-light max-w-xs">
            No matches found for search queries or filters. Try adjusting inputs.
          </p>
        </div>
      ) : (
        <div className="history-fade glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.01] text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6 pl-8">Session ID</th>
                  <th className="py-4 px-6">Timestamp</th>
                  <th className="py-4 px-6">Medicines Checked</th>
                  <th className="py-4 px-6">Top Disease / Match</th>
                  <th className="py-4 px-6">Risk Profile</th>
                  <th className="py-4 px-6 text-right pr-8">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/30">
                {filteredReports.map((report) => (
                  <tr key={report.session_id} className="hover:bg-white/[0.01] transition-colors group">
                    {/* Session ID */}
                    <td className="py-5 px-6 pl-8 font-mono text-xs text-slate-400 group-hover:text-accent-cyan transition-colors">
                      {report.session_id.substring(0, 12)}...
                    </td>

                    {/* Date */}
                    <td className="py-5 px-6 text-slate-400">
                      {new Date(report.timestamp).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      <span className="text-[10px] text-slate-600 block mt-0.5 font-mono">
                        {new Date(report.timestamp).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </td>

                    {/* Medicines Checked */}
                    <td className="py-5 px-6 max-w-xs">
                      <div className="flex flex-wrap gap-1">
                        {report.medicine_details?.slice(0, 3).map((med, mIdx) => (
                          <span
                            key={mIdx}
                            className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-glass-border text-slate-300"
                          >
                            {med.name}
                          </span>
                        ))}
                        {report.medicine_details && report.medicine_details.length > 3 && (
                          <span className="text-[10px] px-2 py-0.5 text-slate-500 font-medium">
                            +{report.medicine_details.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Top Disease */}
                    <td className="py-5 px-6 text-white font-medium">
                      {getTopDisease(report)}
                    </td>

                    {/* Risk Severity */}
                    <td className="py-5 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getSeverityBadge(
                          report
                        )}`}
                      >
                        {report.safety_alerts?.length || 0} Alerts
                      </span>
                    </td>

                    {/* View CTA */}
                    <td className="py-5 px-6 text-right pr-8">
                      <Link
                        href={`/report/${report.session_id}`}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/5 border border-glass-border text-white hover:bg-accent-cyan hover:text-bg-void hover:border-accent-cyan transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        Open Analysis <ChevronRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
