"use client"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search, Plus, X, User, Calendar,
  Clock, AlertTriangle, ChevronDown,
  ChevronUp, Heart, Apple, Moon,
  Pill, Activity
} from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"

import SymptomInput from "@/components/analyze/SymptomInput"
import { useSession } from "@/hooks/useSession"
import toast from "react-hot-toast"

// ─── STEP 1: INPUT FORM ──────────────────────────────
function InputForm({ onSubmit, loading }: { onSubmit: (data: any) => void; loading: boolean }) {
  const { symptoms, addSymptom, removeSymptom, language } = useSession()
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [duration, setDuration] = useState("")
  const [severity, setSeverity] = useState("moderate")

  const handleSubmit = () => {
    if (symptoms.length === 0) {
      toast.error("Please add at least one symptom.")
      return
    }
    if (!age) {
      toast.error("Please enter your age.")
      return
    }
    if (!gender) {
      toast.error("Please select your gender.")
      return
    }
    if (!duration) {
      toast.error("Please select a duration.")
      return
    }
    onSubmit({ symptoms, age: parseInt(age), gender, duration, severity, language })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Header */}
      <div className="text-center space-y-2">
        <div className="text-5xl mb-4">🩺</div>
        <h2 className="text-2xl font-bold text-white font-heading">
          Tell Me How You Are Feeling
        </h2>
        <p className="text-white/50 text-sm">
          Answer a few simple questions and Dr. NEURIXA
          will analyse your symptoms
        </p>
      </div>

      {/* Symptom Input (Centralized Component) */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
        <SymptomInput
          symptoms={symptoms}
          onAdd={addSymptom}
          onRemove={removeSymptom}
        />
      </div>

      {/* Patient Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Age */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <label className="text-white/70 text-sm font-medium flex items-center gap-2 mb-3">
            <User className="w-4 h-4 text-cyan-400" /> Your Age
          </label>
          <input
            type="number"
            value={age}
            onChange={e => setAge(e.target.value)}
            placeholder="e.g. 25"
            min="1" max="120"
            className="w-full bg-white/10 border border-white/20 text-white placeholder-white/30 rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50"
          />
        </div>

        {/* Gender */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <label className="text-white/70 text-sm font-medium flex items-center gap-2 mb-3">
            <Heart className="w-4 h-4 text-cyan-400" /> Gender
          </label>
          <div className="flex gap-2">
            {["Male", "Female", "Other"].map(g => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`flex-1 py-3 rounded-xl text-sm border transition-all duration-200 cursor-pointer ${
                  gender === g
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
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <label className="text-white/70 text-sm font-medium flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-cyan-400" /> How long?
          </label>
          <select
            value={duration}
            onChange={e => setDuration(e.target.value)}
            className="w-full bg-white/10 border border-white/20 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50"
          >
            <option value="" className="bg-[#020817]">
              Select duration
            </option>
            {[
              "Just started today",
              "1-2 days",
              "3-7 days",
              "1-2 weeks",
              "More than 2 weeks",
              "More than a month"
            ].map(d => (
              <option key={d} value={d} className="bg-[#020817]">
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Severity */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <label className="text-white/70 text-sm font-medium flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-cyan-400" /> How bad is it?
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
                className={`flex-1 py-3 rounded-xl text-xs border transition-all duration-200 flex flex-col items-center gap-1 cursor-pointer ${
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
      </div>

      {/* Analyse Button */}
      <button
        onClick={handleSubmit}
        disabled={loading || symptoms.length === 0 || !age || !gender || !duration}
        className="w-full bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-2xl py-4 text-lg transition-all duration-200 shadow-lg shadow-cyan-500/20 cursor-pointer"
      >
        {loading ? "🔍 Analysing your symptoms..." : "🩺 Analyse My Symptoms"}
      </button>

      <p className="text-white/20 text-xs text-center">
        ⚕️ AI analysis only — not a substitute for real medical advice
      </p>
    </div>
  )
}

// ─── STEP 2: RESULTS PAGE ────────────────────────────
function ResultsPage({ data, onReset }: { data: any; onReset: () => void }) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  const urgencyColors: Record<string, string> = {
    green: "bg-green-500/20 border-green-500/30 text-green-400",
    yellow: "bg-yellow-500/20 border-yellow-500/30 text-yellow-400",
    orange: "bg-orange-500/20 border-orange-500/30 text-orange-400",
    red: "bg-red-500/20 border-red-500/30 text-red-400"
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Emergency Banner */}
      {data.emergency && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-red-500/20 border-2 border-red-500/60 rounded-2xl p-5 flex items-center gap-4 animate-pulse"
        >
          <AlertTriangle className="text-red-400 w-10 h-10 shrink-0" />
          <div>
            <p className="text-red-300 font-bold text-lg">
              🚨 This may be a Medical Emergency
            </p>
            <p className="text-red-300/80 text-sm mt-1">
              {data.emergency_message}
            </p>
            <p className="text-white font-bold mt-2">
              Call 112 immediately
            </p>
          </div>
        </motion.div>
      )}

      {/* Doctor Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-cyan-500/10 border border-cyan-500/20 rounded-2xl p-6 flex gap-4"
      >
        <div className="text-4xl shrink-0">🤖</div>
        <div>
          <p className="text-cyan-400 text-xs font-semibold mb-1 uppercase tracking-wider">
            Dr. NEURIXA
          </p>
          <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">
            {data.greeting}
          </p>
        </div>
      </motion.div>

      {/* Conditions Found */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
      >
        <h3 className="text-white font-bold text-lg flex items-center gap-2">
          🧠 What I Found
        </h3>

        {data.conditions?.map((condition: any, i: number) => (
          <div
            key={i}
            className={`rounded-2xl border p-5 space-y-4 ${
              condition.is_most_likely
                ? "border-cyan-500/40 bg-cyan-500/10 ring-1 ring-cyan-500/20"
                : "border-white/10 bg-white/5"
            }`}
          >

            {/* Condition Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                {condition.is_most_likely && (
                  <span className="text-xs bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-full px-3 py-0.5 mb-2 inline-block font-semibold">
                    ⭐ Most Likely
                  </span>
                )}
                <h4 className="text-white font-extrabold text-lg">
                  {condition.simple_name}
                </h4>
                <p className="text-white/40 text-xs">{condition.name}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-3xl">{condition.severity_emoji}</p>
                <p className="text-white font-extrabold text-xl mt-1">
                  {condition.confidence_percent}%
                </p>
                <p className="text-white/40 text-xs">match</p>
              </div>
            </div>

            {/* Confidence Bar */}
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden border border-white/5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${condition.confidence_percent}%` }}
                transition={{ duration: 1, delay: 0.3 }}
                className={`h-full rounded-full ${
                  condition.confidence_percent > 70
                    ? "bg-cyan-500 shadow-glow-cyan"
                    : condition.confidence_percent > 40
                    ? "bg-yellow-500 shadow-glow-yellow"
                    : "bg-white/30"
                }`}
              />
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  label: "What is it?",
                  value: condition.simple_explanation,
                  icon: "💡"
                },
                {
                  label: "How it feels",
                  value: condition.what_it_feels_like,
                  icon: "🫀"
                },
                {
                  label: "What causes it",
                  value: condition.what_causes_it,
                  icon: "🔬"
                },
                {
                  label: "Recovery time",
                  value: condition.typical_recovery,
                  icon: "⏱️"
                }
              ].map((item, j) => (
                <div key={j} className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <p className="text-white/40 text-xs mb-1 font-semibold flex items-center gap-1">
                    <span>{item.icon}</span> <span>{item.label}</span>
                  </p>
                  <p className="text-white/80 text-sm leading-relaxed">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Good News */}
            {condition.good_news && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                <p className="text-green-400 text-sm font-semibold">
                  ✅ {condition.good_news}
                </p>
              </div>
            )}
          </div>
        ))}
      </motion.div>

      {/* Collapsible Sections */}
      {[
        {
          id: "home_care",
          title: "🏠 What You Can Do at Home",
          content: (
            <div className="space-y-3">
              {data.home_care?.map((step: any, i: number) => (
                <div key={i} className="flex items-start gap-3 bg-white/5 rounded-xl p-4 border border-white/5">
                  <span className="text-2xl shrink-0">{step.icon}</span>
                  <div>
                    <p className="text-white font-bold text-sm">
                      Step {step.step || (i + 1)}: {step.action}
                    </p>
                    <p className="text-white/50 text-xs mt-1 leading-relaxed">
                      {step.reason}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        },
        {
          id: "medicines",
          title: "💊 Suggested Medicines",
          content: (
            <div className="space-y-3">
              {data.medicines?.map((med: any, i: number) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-bold">
                        {med.icon} {med.name}
                      </p>
                      <p className="text-white/50 text-xs">
                        {med.purpose}
                      </p>
                    </div>
                    {med.doctor_needed && (
                      <span className="text-yellow-400 text-xs bg-yellow-500/10 border border-yellow-500/20 rounded-full px-2.5 py-1 font-semibold">
                        ⚕️ Ask doctor first
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/5 rounded-lg p-2">
                      <p className="text-white/40">Dose</p>
                      <p className="text-white font-medium">{med.dosage}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2">
                      <p className="text-white/40">When</p>
                      <p className="text-white font-medium">{med.when_to_take}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2">
                      <p className="text-white/40">Duration</p>
                      <p className="text-white font-medium">{med.how_long}</p>
                    </div>
                  </div>
                  {med.do_not_take_if && (
                    <p className="text-red-400 text-xs">
                      🚫 Do not take if: {med.do_not_take_if}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )
        },
        {
          id: "diet",
          title: "🍎 Diet Advice",
          content: (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-green-400 text-sm font-semibold">
                    ✅ Eat More
                  </p>
                  {data.diet_advice?.eat_more?.map((item: any, i: number) => (
                    <div key={i} className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                      <p className="text-white text-sm font-bold">
                        {item.food}
                      </p>
                      <p className="text-white/50 text-xs mt-1">{item.reason}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="text-red-400 text-sm font-semibold">
                    🚫 Avoid
                  </p>
                  {data.diet_advice?.avoid?.map((item: any, i: number) => (
                    <div key={i} className="bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                      <p className="text-white text-sm font-bold">
                        {item.food}
                      </p>
                      <p className="text-white/50 text-xs mt-1">{item.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
                <p className="text-blue-400 text-xs mb-1 font-semibold">💧 Hydration</p>
                <p className="text-white/80 text-sm">
                  {data.diet_advice?.hydration}
                </p>
              </div>
            </div>
          )
        },
        {
          id: "lifestyle",
          title: "🌿 Lifestyle Tips",
          content: (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.lifestyle_tips?.map((tip: any, i: number) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <p className="text-2xl mb-2">{tip.icon}</p>
                  <p className="text-white/50 text-xs uppercase tracking-wider font-bold">{tip.category}</p>
                  <p className="text-white/80 text-sm mt-1 leading-relaxed">{tip.tip}</p>
                </div>
              ))}
            </div>
          )
        },
        {
          id: "warnings",
          title: "🚨 Warning Signs to Watch For",
          content: (
            <div className="space-y-3">
              {data.warning_signs?.map((warn: any, i: number) => (
                <div
                  key={i}
                  className={`rounded-xl border p-4 ${
                    warn.is_emergency
                      ? "bg-red-500/20 border-red-500/40"
                      : "bg-yellow-500/10 border-yellow-500/20"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl shrink-0">
                      {warn.is_emergency ? "🚨" : "⚠️"}
                    </span>
                    <div>
                      <p className="text-white font-bold text-sm">
                        {warn.sign}
                      </p>
                      <p className={`text-sm mt-1 font-semibold ${
                        warn.is_emergency ? "text-red-300" : "text-yellow-300"
                      }`}>
                        👉 {warn.action}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        }
      ].map(section => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden"
        >
          <button
            onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
            className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all cursor-pointer"
          >
            <span className="text-white font-semibold">
              {section.title}
            </span>
            {expandedSection === section.id
              ? <ChevronUp className="w-5 h-5 text-white/40" />
              : <ChevronDown className="w-5 h-5 text-white/40" />
            }
          </button>
          <AnimatePresence>
            {expandedSection === section.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-5 pb-5"
              >
                {section.content}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ))}

      {/* When to See Doctor */}
      {data.when_to_see_doctor && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border p-5 ${urgencyColors[data.when_to_see_doctor.urgency_color] || urgencyColors.green}`}
        >
          <p className="font-bold text-lg mb-1">
            🏥 When to See a Doctor
          </p>
          <p className="text-sm opacity-90 leading-relaxed">
            {data.when_to_see_doctor.message}
          </p>
          <p className="text-sm mt-2 font-bold">
            👨‍⚕️ Recommend consult with: {data.when_to_see_doctor.doctor_type}
          </p>
        </motion.div>
      )}

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 border border-white/10 rounded-2xl p-5"
      >
        <p className="text-cyan-400 text-sm font-semibold mb-2 uppercase tracking-wider">
          📋 Summary
        </p>
        <p className="text-white/80 text-sm leading-relaxed">
          {data.summary_for_patient}
        </p>
      </motion.div>

      {/* Disclaimer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white/5 border border-white/10 rounded-2xl p-5 text-center space-y-3"
      >
        <p className="text-white/40 text-xs leading-relaxed">
          {data.disclaimer}
        </p>
        <p className="text-cyan-400 text-sm font-bold">
          🏥 Please visit your nearest doctor or clinic for proper diagnosis and treatment
        </p>
      </motion.div>

      {/* Start Over */}
      <button
        onClick={onReset}
        className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white rounded-2xl py-4 transition-all duration-200 cursor-pointer font-semibold shadow-inner"
      >
        🔄 Check Different Symptoms
      </button>
    </div>
  )
}

// ─── MAIN COMPONENT ──────────────────────────────────
export default function DiseasePrediction() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (formData: any) => {
    setLoading(true)
    try {
      const { data } = await axios.post("/disease/diagnose", formData)
      setResult(data)
    } catch (err: any) {
      const msg = getErrorMessage(err, "Failed to analyze symptoms. Please try again.")
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="py-6">
      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <InputForm onSubmit={handleSubmit} loading={loading} />
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ResultsPage
              data={result}
              onReset={() => setResult(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
