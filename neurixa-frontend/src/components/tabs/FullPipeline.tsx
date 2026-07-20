"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Zap, User, Clock, Heart, Activity, ArrowRight, ShieldAlert, Sparkles } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import SymptomInput from "@/components/analyze/SymptomInput"
import DrugInput from "@/components/analyze/DrugInput"
import AnalysisLoader from "@/components/analyze/AnalysisLoader"
import toast from "react-hot-toast"

const STAGES_13 = [
  "Initializing clinical workspace...",
  "Validating patient age and demographic profile...",
  "Parsing symptom checklist and severity metrics...",
  "Connecting to NEURIXA classification nodes...",
  "Ingesting patient symptoms payload...",
  "Generating secure diagnostic session token...",
  "Extracting medication list from context...",
  "Cross-checking metabolic drug-drug conflict matrix...",
  "Mapping compound-level adverse effects and warnings...",
  "Compiling clinician reviews and patient sentiment...",
  "Synthesizing AI disease-symptom-drug correlations...",
  "Finalizing clinical report structures...",
  "Redirecting to clinical report workspace..."
]

export default function FullPipeline() {
  const router = useRouter()
  const { symptoms, drugNames: drugs, addSymptom, removeSymptom, addDrug, removeDrug, language } = useSession()

  // Local patient parameters
  const [age, setAge] = useState("30")
  const [gender, setGender] = useState("male")
  const [duration, setDuration] = useState("1-2 days")
  const [severity, setSeverity] = useState("moderate")
  const [isRunning, setIsRunning] = useState(false)

  const handleExecute = async () => {
    if (symptoms.length === 0) {
      toast.error("Please add at least one symptom.")
      return
    }

    setIsRunning(true)

    try {
      // Stage 1: Symptoms Ingestion
      const symptomsRes = await axios.post("/input/symptoms", {
        symptoms,
        age: parseInt(age) || 30,
        gender,
        duration,
        severity,
        language
      })

      const sessionId = symptomsRes.data.session_id
      if (!sessionId) {
        throw new Error("Failed to initialize session ID from backend.")
      }

      // Stage 2: Drugs Ingestion (Optional, skipped if empty)
      if (drugs.length > 0) {
        await axios.post(`/input/drugs?session_id=${sessionId}`, {
          names: drugs
        })
      }

      // Stage 3: Generate Final Output Report
      await axios.post(`/output/generate?session_id=${sessionId}`)

      // Success & Redirection
      toast.success("Clinical report generated successfully!")
      router.push(`/report/${sessionId}`)
    } catch (err: any) {
      const msg = getErrorMessage(err, "Pipeline execution failed. Please verify inputs.")
      toast.error(msg)
      setIsRunning(false)
    }
  }

  return (
    <div className="py-4">
      <AnimatePresence mode="wait">
        {isRunning ? (
          <motion.div
            key="running"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex items-center justify-center min-h-[50vh] py-12"
          >
            <AnalysisLoader
              title="Executing Diagnostic Pipeline"
              subtitle="Sequencing 13-stage diagnostic workflow, building multi-model clinical report."
              stages={STAGES_13}
            />
          </motion.div>
        ) : (
          <motion.div
            key="input-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left Panel: Unified Inputs */}
            <div className="lg:col-span-2 space-y-6">
              {/* Header */}
              <div className="glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl" />
                
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
                    <Zap className="text-cyan-400 animate-pulse" size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white font-heading">Diagnostics Orchestrator</h2>
                    <p className="text-white/50 text-xs mt-0.5">
                      Unified clinical ingestion pipeline spanning symptom analysis, classifiers, and drug check.
                    </p>
                  </div>
                </div>
              </div>

              {/* Symptoms Input Section */}
              <div className="glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="text-cyan-400 w-4 h-4" /> Symptoms Checklist
                </h3>
                <SymptomInput
                  symptoms={symptoms}
                  onAdd={addSymptom}
                  onRemove={removeSymptom}
                />
              </div>

              {/* Medications Input Section */}
              <div className="glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="text-purple-400 w-4 h-4" /> Medications Profile
                </h3>
                <DrugInput
                  drugs={drugs}
                  onAdd={addDrug}
                  onRemove={removeDrug}
                />
              </div>
            </div>

            {/* Right Panel: Patient Parameters & Action */}
            <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Demographic Profile</h3>

                {/* Age */}
                <div className="space-y-2">
                  <label className="text-white/70 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-cyan-400" /> Age
                  </label>
                  <input
                    type="number"
                    value={age}
                    onChange={e => setAge(e.target.value)}
                    placeholder="e.g. 30"
                    min="1" max="120"
                    className="w-full bg-white/5 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
                  />
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <label className="text-white/70 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                    <Heart className="w-3.5 h-3.5 text-cyan-400" /> Gender
                  </label>
                  <div className="flex gap-2">
                    {["Male", "Female", "Other"].map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g.toLowerCase())}
                        className={`flex-1 py-2.5 rounded-xl text-xs border transition-all duration-200 cursor-pointer font-medium ${
                          gender === g.toLowerCase()
                            ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400 font-bold"
                            : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration */}
                <div className="space-y-2">
                  <label className="text-white/70 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" /> Duration
                  </label>
                  <select
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
                  >
                    {[
                      "Just started today",
                      "1-2 days",
                      "3-7 days",
                      "1-2 weeks",
                      "More than 2 weeks",
                      "More than a month"
                    ].map(d => (
                      <option key={d} value={d} className="bg-slate-950">
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Severity */}
                <div className="space-y-2">
                  <label className="text-white/70 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" /> Severity
                  </label>
                  <div className="flex gap-2">
                    {[
                      { value: "mild", label: "Mild", emoji: "🟢" },
                      { value: "moderate", label: "Medium", emoji: "🟡" },
                      { value: "severe", label: "Severe", emoji: "🔴" }
                    ].map(s => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setSeverity(s.value)}
                        className={`flex-1 py-2.5 rounded-xl text-[10px] border transition-all duration-200 flex flex-col items-center gap-1 cursor-pointer font-medium ${
                          severity === s.value
                            ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400 font-bold"
                            : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                        }`}
                      >
                        <span>{s.emoji}</span>
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language (Readonly Global indication) */}
                <div className="space-y-2">
                  <label className="text-white/45 text-[10px] uppercase font-bold tracking-wider">Preferred Language</label>
                  <div className="w-full bg-white/5 border border-white/10 text-white/70 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
                    <span className="capitalize">{language === "pa" ? "Punjabi" : language === "ta" ? "Tamil" : language === "hi" ? "Hindi" : "English"}</span>
                    <span className="text-white/40 text-xs">Global Preference</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleExecute}
                  disabled={symptoms.length === 0}
                  className="w-full py-4 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>Run Pipeline</span>
                  <ArrowRight size={16} />
                </button>

                <div className="w-full p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5">
                  <ShieldAlert className="text-amber-400 shrink-0 mt-0.5" size={14} />
                  <p className="text-[10px] text-white/60 leading-relaxed font-light">
                    The orchestrator sequences multiple API calls to build your clinical dashboard. Ensure all parameters are set correctly.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
