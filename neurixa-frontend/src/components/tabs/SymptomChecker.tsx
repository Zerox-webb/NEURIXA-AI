"use client"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Shield, AlertTriangle, ArrowRight, User, Clock, Heart, HelpCircle, Activity } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import SymptomInput from "@/components/analyze/SymptomInput"
import toast from "react-hot-toast"

export default function SymptomChecker() {
  const { symptoms, addSymptom, removeSymptom, language } = useSession()
  const [age, setAge] = useState(30)
  const [gender, setGender] = useState("male")
  const [duration, setDuration] = useState("2 days")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const handleCheck = async () => {
    if (symptoms.length === 0) {
      toast.error("Please add at least one symptom.")
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const { data } = await axios.post("/agent/symptom-checker", {
        symptoms,
        age,
        gender,
        duration,
        language
      })
      setResult(data)
      toast.success("Symptom check complete.")
    } catch (err: any) {
      const msg = getErrorMessage(err, "Failed to analyze symptoms. Please try again.")
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Input Pane */}
      <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl space-y-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="text-cyan-400" size={24} />
            <h2 className="text-xl font-bold text-white font-heading">Symptom Checker</h2>
          </div>

          <div className="space-y-2">
            <SymptomInput
              symptoms={symptoms}
              onAdd={addSymptom}
              onRemove={removeSymptom}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
              >
                <option value="male" className="bg-slate-950">Male</option>
                <option value="female" className="bg-slate-950">Female</option>
                <option value="other" className="bg-slate-950">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Duration</label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 3 days"
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-white/45 uppercase tracking-wider">Language</label>
              <div className="w-full bg-white/5 border border-white/10 text-white/70 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
                <span className="capitalize">{language === "pa" ? "Punjabi" : language === "ta" ? "Tamil" : language === "hi" ? "Hindi" : "English"}</span>
                <span className="text-white/40 text-xs">Global</span>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleCheck}
          disabled={loading || symptoms.length === 0}
          className="w-full py-4 mt-6 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Analysing Symptoms..." : "Analyze Symptoms"}
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Right Result Pane */}
      <div className="lg:col-span-2 space-y-6">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full min-h-[40vh] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-white/2"
            >
              <HelpCircle className="text-white/20 mb-4 animate-bounce" size={48} />
              <p className="text-white/60 font-medium">Ready for diagnostics</p>
              <p className="text-white/40 text-xs mt-1 max-w-sm">
                Enter your current symptoms and run analysis to check for possible conditions and receive custom medical guidance.
              </p>
            </motion.div>
          )}

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full min-h-[40vh] rounded-3xl border border-white/5 bg-white/2 flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-4" />
              <p className="text-white font-medium">Dr. NEURIXA is thinking...</p>
              <p className="text-white/40 text-xs mt-1">Cross-referencing symptom databases with neural predictions</p>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Diagnosis Greeting */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5">
                <p className="text-white font-medium text-sm leading-relaxed">{result.greeting}</p>
                <div className="mt-3 p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs text-white/50 block uppercase tracking-wider">Most Likely Diagnosis</span>
                    <span className="text-white font-bold text-base">{result.most_likely}</span>
                  </div>
                  <span className="text-cyan-400 bg-cyan-400/20 text-xs font-bold px-3 py-1 rounded-full uppercase">
                    primary match
                  </span>
                </div>
              </div>

              {/* Possible Conditions */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Possible Conditions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.possible_conditions?.map((cond: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl border border-white/10 bg-slate-900/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-white font-bold text-sm">{cond.name}</span>
                        <span className="text-[10px] text-cyan-400 font-bold bg-cyan-400/15 border border-cyan-400/30 px-2 py-0.5 rounded-full">
                          {Math.round(cond.confidence * 100)}% Match
                        </span>
                      </div>
                      <p className="text-white/70 text-xs leading-relaxed">{cond.simple_explanation}</p>
                      <div className="text-[11px] text-white/50 pt-1">
                        <strong className="text-white/70 font-semibold">Care:</strong> {cond.typical_treatment}
                      </div>
                      <span className={`inline-block px-2 py-0.5 text-[9px] font-bold rounded uppercase mt-2 ${
                        cond.severity === "serious" ? "bg-red-500/20 text-red-300" : cond.severity === "moderate" ? "bg-yellow-500/20 text-yellow-300" : "bg-green-500/20 text-green-300"
                      }`}>
                        {cond.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Care Guidelines */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Red Flags & Emergency */}
                {result.red_flags?.length > 0 && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5">
                    <p className="text-red-400 font-bold text-sm mb-3 flex items-center gap-1.5">
                      <AlertTriangle size={18} /> Red Flag Warnings
                    </p>
                    <ul className="space-y-2">
                      {result.red_flags.map((flag: string, idx: number) => (
                        <li key={idx} className="text-red-200/80 text-xs flex items-start gap-2">
                          <span className="w-1.5 h-1.5 bg-red-400 rounded-full mt-1.5 shrink-0" />
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Home Care */}
                {result.home_care?.length > 0 && (
                  <div className="bg-green-500/5 border border-green-500/20 rounded-2xl p-5">
                    <p className="text-green-400 font-bold text-sm mb-3 flex items-center gap-1.5">
                      <Heart size={18} /> Home Care Actions
                    </p>
                    <ul className="space-y-2">
                      {result.home_care.map((item: string, idx: number) => (
                        <li key={idx} className="text-green-200/80 text-xs flex items-start gap-2">
                          <span className="w-1.5 h-1.5 bg-green-400 rounded-full mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Referrals & Precaution Badges */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-3">
                  <div>
                    <span className="text-xs text-white/50 uppercase tracking-wider block font-semibold">Specialist Recommendation</span>
                    <span className="text-white font-bold text-sm">{result.type_of_doctor || "Primary Care Physician"}</span>
                  </div>
                  <div>
                    <span className="text-xs text-white/50 uppercase tracking-wider block font-semibold">Urgency Guidelines</span>
                    <span className="text-white/80 text-xs leading-relaxed">{result.when_to_see_doctor}</span>
                  </div>
                </div>

                {result.precautions?.length > 0 && (
                  <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5">
                    <p className="text-blue-400 font-bold text-sm mb-3 flex items-center gap-1.5">
                      <Shield size={18} /> Precautionary Advice
                    </p>
                    <ul className="space-y-2">
                      {result.precautions.map((p: string, idx: number) => (
                        <li key={idx} className="text-white/70 text-xs flex items-start gap-2">
                          <span className="w-1 h-1 bg-cyan-400 rounded-full mt-1.5 shrink-0" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Disclaimer */}
              {result.disclaimer && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <p className="text-white/40 text-xs leading-relaxed">{result.disclaimer}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
