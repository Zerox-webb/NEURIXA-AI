"use client"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { AlertCircle, ArrowRight, Activity, Clock, ShieldAlert, Sparkles, AlertTriangle } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import toast from "react-hot-toast"

export default function AdverseEffects() {
  const { drugNames: drugs, language } = useSession()
  const [drugName, setDrugName] = useState("")
  const [patientConditions, setPatientConditions] = useState("")
  const [patientAge, setPatientAge] = useState(30)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  useEffect(() => {
    if (drugs.length > 0 && !drugName) {
      setDrugName(drugs[0])
    }
  }, [drugs])

  const handleCheck = async () => {
    if (!drugName.trim()) {
      toast.error("Please enter a medication name.")
      return
    }

    setLoading(true)
    setResult(null)

    const conditionsList = patientConditions
      .split(",")
      .map(c => c.trim())
      .filter(c => c.length > 0)

    try {
      const { data } = await axios.post("/agent/adverse-effects", {
        drug_name: drugName,
        patient_conditions: conditionsList,
        patient_age: patientAge,
        language
      })
      setResult(data)
      toast.success("Adverse effects report generated successfully.")
    } catch (err: any) {
      const msg = getErrorMessage(err, "Failed to fetch adverse effects. Please try again.")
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
            <AlertCircle className="text-cyan-400" size={24} />
            <h2 className="text-xl font-bold text-white font-heading">Adverse Effects</h2>
          </div>

          <p className="text-white/50 text-xs leading-relaxed">
            Screen side-effects for a specific medication. Enter patient details to flag specific risks.
          </p>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Medication Name</label>
            <input
              type="text"
              value={drugName}
              onChange={e => setDrugName(e.target.value)}
              placeholder="e.g. Paracetamol, Ibuprofen..."
              className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
            />

            {drugs.length > 0 && (
              <div className="space-y-1 pt-2">
                <span className="text-white/45 text-[10px] uppercase font-bold block">Active Session Drugs:</span>
                <div className="flex flex-wrap gap-1.5">
                  {drugs.map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDrugName(d)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition-all cursor-pointer ${
                        drugName.toLowerCase() === d.toLowerCase()
                          ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400 font-bold"
                          : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Patient Conditions (optional)</label>
            <textarea
              value={patientConditions}
              onChange={e => setPatientConditions(e.target.value)}
              placeholder="e.g. Gastric Ulcer, Chronic Kidney Disease"
              rows={2}
              className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Age</label>
              <input
                type="number"
                value={patientAge}
                onChange={e => setPatientAge(Number(e.target.value))}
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
          disabled={loading || !drugName.trim()}
          className="w-full py-4 mt-6 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Screening Side Effects..." : "Screen Side Effects"}
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Right Result Pane */}
      <div className="lg:col-span-2 space-y-6">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <div className="h-full min-h-[40vh] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-white/2">
              <ShieldAlert className="text-white/20 mb-4 animate-pulse" size={48} />
              <p className="text-white/60 font-medium">Ready for side-effect screening</p>
              <p className="text-white/40 text-xs mt-1 max-w-sm">
                Enter a drug name and optional health details on the left to review potential adverse effects.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[40vh] rounded-3xl border border-white/5 bg-white/2 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-4" />
              <p className="text-white font-medium">Screening clinical studies...</p>
              <p className="text-white/40 text-xs mt-1">Analyzing metabolic interactions, organ load thresholds, and patient risks</p>
            </div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Summary */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5">
                <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold mb-1">Clinical Overview</span>
                <p className="text-white font-medium text-sm leading-relaxed">{result.summary}</p>
              </div>

              {/* Specific Warnings */}
              {result.specific_to_this_patient?.length > 0 && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5 space-y-3">
                  <p className="text-red-400 font-bold text-sm flex items-center gap-1.5">
                    <AlertTriangle size={18} /> High Risk Warning for You
                  </p>
                  <div className="space-y-3">
                    {result.specific_to_this_patient.map((item: any, idx: number) => (
                      <div key={idx} className="bg-red-500/10 border border-red-500/10 p-3 rounded-xl">
                        <span className="text-white font-bold text-xs block">{item.effect}</span>
                        <p className="text-red-200/80 text-xs mt-1 leading-relaxed">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Common Side Effects */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1">
                  <Activity size={16} className="text-cyan-400" /> Common Side Effects
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.common_effects?.map((item: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl border border-white/10 bg-slate-900/40 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-bold text-sm">{item.effect}</span>
                        <span className="text-[10px] text-white/50 font-bold bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                          {item.how_common}
                        </span>
                      </div>
                      <p className="text-white/70 text-xs leading-relaxed">{item.simple_description}</p>
                      <div className="pt-2 border-t border-white/5 text-[11px] text-cyan-300">
                        <strong>Advice:</strong> {item.what_to_do}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rare but Serious */}
              {result.rare_but_serious?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1">
                    <ShieldAlert size={16} className="text-red-400" /> Rare but Serious Symptoms
                  </h3>
                  <div className="space-y-3">
                    {result.rare_but_serious.map((item: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-xl border border-orange-500/20 bg-orange-500/5 space-y-2">
                        <span className="text-white font-bold text-sm block">{item.effect}</span>
                        <p className="text-white/70 text-xs leading-relaxed">{item.simple_description}</p>
                        
                        {item.warning_signs?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.warning_signs.map((sign: string, sIdx: number) => (
                              <span key={sIdx} className="bg-white/5 border border-white/5 px-2 py-0.5 rounded text-[10px] text-orange-200">
                                ⚠️ {sign}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="text-red-300 text-[11px] pt-1 leading-relaxed">
                          <strong>Emergency action:</strong> {item.action}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
