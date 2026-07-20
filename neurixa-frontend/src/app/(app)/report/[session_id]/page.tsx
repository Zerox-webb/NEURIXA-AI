"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import {
  FileText,
  Printer,
  ChevronLeft,
  Globe,
  Radio,
  FileCheck2,
  RefreshCcw,
  Loader2
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "@/lib/axios";
import { FinalOutput } from "@/types/neurixa";
import SafetyAlertBanner from "@/components/report/SafetyAlertBanner";
import DiseasePredictionCards from "@/components/report/DiseasePredictionCards";
import MedicineCards from "@/components/report/MedicineCards";
import DrugInteractionMatrix from "@/components/report/DrugInteractionMatrix";
import LLMStream from "@/components/report/LLMStream";

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.session_id as string;
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeOutput, setActiveOutput] = useState<FinalOutput | null>(null);
  const [selectedLang, setSelectedLang] = useState("English");
  const [isTranslating, setIsTranslating] = useState(false);

  // 1. Fetch original report data
  const { data: originalReport, isLoading, isError } = useQuery<FinalOutput>({
    queryKey: ["report", sessionId],
    queryFn: async () => {
      const res = await axios.get(`/output/${sessionId}`);
      return res.data;
    },
  });

  // 2. Set active output state once fetched
  useEffect(() => {
    if (originalReport) {
      setActiveOutput(originalReport);
    }
  }, [originalReport]);

  // 3. GSAP Entry Animation
  useEffect(() => {
    if (activeOutput) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".report-fade",
          { opacity: 0, y: 25 },
          { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: "power3.out" }
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [activeOutput]);

  const handleTranslate = async (lang: string) => {
    if (lang === "English") {
      setActiveOutput(originalReport || null);
      setSelectedLang("English");
      toast.success("Reverted to original English report.");
      return;
    }

    setIsTranslating(true);
    setSelectedLang(lang);

    try {
      const res = await axios.post("/translate/", {
        session_id: sessionId,
        target_language: lang,
      });

      // Swap report parameters to the translated variant
      setActiveOutput(res.data.translated_output);
      toast.success(`Report localized to ${lang}!`);
    } catch (err) {
      toast.error(`Translation to ${lang} failed. Reverting.`);
      setSelectedLang("English");
      setActiveOutput(originalReport || null);
    } finally {
      setIsTranslating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-bg-void select-none">
        <Loader2 size={36} className="text-accent-cyan animate-spin" />
        <span className="text-sm text-slate-500 font-mono tracking-widest uppercase mt-4">
          Loading diagnostic report...
        </span>
      </div>
    );
  }

  if (isError || !activeOutput) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 select-none">
        <div className="w-12 h-12 rounded-2xl bg-severe/10 border border-severe/20 flex items-center justify-center text-severe mb-4">
          <FileText size={24} />
        </div>
        <h3 className="text-xl font-heading font-bold text-white mb-2">Report Not Found</h3>
        <p className="text-sm text-slate-400 max-w-sm mb-6 leading-relaxed">
          The requested clinical session parameters were not found in the database.
        </p>
        <button
          onClick={() => router.push("/dashboard")}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white/5 border border-glass-border hover:bg-white/10 text-white flex items-center gap-2 cursor-pointer transition-all"
        >
          <ChevronLeft size={16} /> Return to Dashboard
        </button>
      </div>
    );
  }

  const hasAlerts = activeOutput.safety_alerts && activeOutput.safety_alerts.length > 0;

  return (
    <div ref={containerRef} className="space-y-8 select-none print:bg-white print:text-black print:p-0">
      {/* Header controls bar */}
      <div className="report-fade flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-glass-border/30 pb-6 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/dashboard")}
            className="p-2.5 rounded-xl bg-white/5 border border-glass-border text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-heading font-bold text-white tracking-tight flex items-center gap-2.5">
              <FileCheck2 className="text-accent-cyan" size={24} />
              Session Clinical Matrix
            </h1>
            <p className="text-xs text-slate-500 font-mono tracking-wide mt-0.5">
              ID: {activeOutput.session_id} • Compiled:{" "}
              {new Date(activeOutput.timestamp).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
        </div>

        {/* Translation & Print Widget */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-white/5 border border-glass-border px-3.5 py-2 rounded-xl">
            <Globe size={16} className="text-accent-cyan shrink-0" />
            <select
              value={selectedLang}
              disabled={isTranslating}
              onChange={(e) => handleTranslate(e.target.value)}
              className="bg-transparent text-sm text-slate-200 outline-none border-none cursor-pointer pr-4 font-medium"
            >
              <option value="English" className="bg-[#090e1a] text-white">English</option>
              <option value="Hindi" className="bg-[#090e1a] text-white">Hindi (हिंदी)</option>
              <option value="Punjabi" className="bg-[#090e1a] text-white">Punjabi (ਪੰਜਾਬੀ)</option>
              <option value="Tamil" className="bg-[#090e1a] text-white">Tamil (தமிழ்)</option>
            </select>
          </div>

          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/5 border border-glass-border hover:bg-white/10 text-white flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer size={16} /> Print Sheet
          </button>
        </div>
      </div>

      {/* Translation loading banner */}
      {isTranslating && (
        <div className="p-4 rounded-2xl bg-accent-cyan/5 border border-accent-cyan/20 flex items-center justify-center gap-3 animate-pulse text-accent-cyan text-sm">
          <Loader2 size={16} className="animate-spin" />
          <span>Translating clinical data variables...</span>
        </div>
      )}

      {/* Active Translation Indicator */}
      {selectedLang !== "English" && !isTranslating && (
        <div className="p-4 rounded-2xl bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-between gap-4 text-xs text-[#C084FC]">
          <span>
            Displaying localized translation for <strong>{selectedLang}</strong>. Some technical terms may remain structured.
          </span>
          <button
            onClick={() => handleTranslate("English")}
            className="px-3 py-1 rounded bg-[#7C3AED]/20 border border-[#7C3AED]/30 text-[#E9D5FF] font-semibold hover:bg-[#7C3AED]/40 transition-colors"
          >
            Revert to English
          </button>
        </div>
      )}

      {/* SAFETY WARNING ALERTS */}
      {hasAlerts && (
        <div className="report-fade w-full">
          <SafetyAlertBanner alerts={activeOutput.safety_alerts} />
        </div>
      )}

      {/* SCAN SUMMARY & FINDINGS */}
      {activeOutput.scan_details && (
        <div className="report-fade glass-panel p-6 rounded-3xl border border-glass-border space-y-4">
          <h3 className="text-lg font-heading font-bold text-white flex items-center gap-2">
            <FileText size={18} className="text-accent-cyan" />
            Scan Summary & Findings
          </h3>
          <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
            {activeOutput.llm_recommendations}
          </div>
        </div>
      )}

      {/* DIAGNOSTIC CARDS GRID */}
      <div className="report-fade w-full">
        <DiseasePredictionCards predictions={activeOutput.disease_predictions} />
      </div>

      {/* DRUG MATRIX INTERACTION ROW */}
      <div className="report-fade w-full">
        <DrugInteractionMatrix interactions={activeOutput.drug_interactions} />
      </div>

      {/* LLM Synthesis Explainer Stream */}
      <div className="report-fade w-full print:hidden">
        <LLMStream
          sessionId={sessionId}
          symptoms={activeOutput.disease_predictions?.map((p) => p.disease_name) || []}
          drugs={activeOutput.medicine_details?.map((m) => m.name) || []}
          scanDetails={activeOutput.scan_details}
        />
      </div>

      {/* MEDICATIONS PROFILE SHEET */}
      <div className="report-fade w-full">
        <MedicineCards
          medicines={activeOutput.medicine_details}
          language={selectedLang}
          patientConditions={activeOutput.disease_predictions?.map((p) => p.disease_name) || []}
          dangerousInteractions={activeOutput.drug_interactions || []}
        />
      </div>

      {/* Clinical Disclaimer Block */}
      <div className="report-fade p-6 rounded-3xl bg-white/[0.01] border border-glass-border flex flex-col gap-2">
        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest block">
          Clinical Guidance Disclaimer
        </span>
        <p className="text-xs text-slate-400 leading-relaxed font-light">
          {activeOutput.disclaimer?.text ||
            "Attention: NEURIXA AI analysis predictions are for information verification purposes only and must not be used as a stand-alone diagnostic recommendation. Clinical audits are required."}
        </p>
      </div>
    </div>
  );
}
