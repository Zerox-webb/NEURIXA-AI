"use client"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Pill, ArrowRight, ShieldAlert, AlertTriangle, AlertCircle, Info } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import DrugInput from "@/components/analyze/DrugInput"
import toast from "react-hot-toast"

export default function DrugInteraction() {
  const { drugNames: drugs, addDrug, removeDrug, language } = useSession()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const handleCheck = async () => {
    if (drugs.length < 2) {
      toast.error("Please add at least 2 medications to check interactions.")
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const { data } = await axios.post("/drugs/interaction/check", {
        drugs,
        language
      })
      setResult(data)
      toast.success("Interaction screening complete.")
    } catch (err: any) {
      const msg = getErrorMessage(err, "Failed to check drug interactions. Please try again.")
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left List Builder */}
      <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl space-y-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Pill className="text-cyan-400" size={24} />
            <h2 className="text-xl font-bold text-white font-heading">Drug Interaction</h2>
          </div>

          <p className="text-white/50 text-xs leading-relaxed mb-4">
            Verify conflicts, metabolic pathways competition, or pharmacological interactions for patient medications.
          </p>

          <DrugInput
            drugs={drugs}
            onAdd={addDrug}
            onRemove={removeDrug}
          />
        </div>

        <button
          onClick={handleCheck}
          disabled={loading || drugs.length < 2}
          className="w-full py-4 mt-6 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Mapping Conflicts..." : "Verify Safety"}
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Right Result Pane */}
      <div className="lg:col-span-2 space-y-6">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <div className="h-full min-h-[40vh] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-white/2">
              <ShieldAlert className="text-white/20 mb-4 animate-pulse" size={48} />
              <p className="text-white/60 font-medium">Ready for drug screening</p>
              <p className="text-white/40 text-xs mt-1 max-w-sm">
                Add at least two medications on the left panel to screen for potential drug-drug conflicts.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[40vh] rounded-3xl border border-white/5 bg-white/2 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-4" />
              <p className="text-white font-medium">Checking drug matrices...</p>
              <p className="text-white/40 text-xs mt-1">Cross-referencing metabolic properties and clinical database parameters</p>
            </div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Interaction Summary Banner */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 flex items-start gap-4">
                <AlertCircle className="text-cyan-400 w-6 h-6 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold">Safety Summary</span>
                  <p className="text-white font-medium text-sm leading-relaxed">
                    {result.llm_explanation?.summary}
                  </p>
                </div>
              </div>

              {/* Detailed Conflicts list */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Detected Drug Conflicts</h3>
                
                {result.llm_explanation?.detailed_interactions?.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-green-500/20 bg-green-500/5 text-center text-green-300 font-medium text-sm">
                    ✅ No drug interactions detected by our classifier and models for this set of medications.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {result.llm_explanation?.detailed_interactions?.map((item: any, idx: number) => {
                      const severity = item.severity?.toLowerCase() || "low"
                      const colorClass = 
                        severity === "critical"
                          ? "bg-red-500/10 border-red-500/30 text-red-300"
                          : severity === "high"
                          ? "bg-orange-500/10 border-orange-500/30 text-orange-300"
                          : severity === "medium"
                          ? "bg-yellow-500/10 border-yellow-500/30 text-yellow-300"
                          : "bg-green-500/10 border-green-500/30 text-green-300"

                      return (
                        <div key={idx} className={`p-5 rounded-2xl border transition-all hover:scale-[1.01] ${colorClass}`}>
                          <div className="flex flex-wrap items-center gap-2 mb-3">
                            <AlertTriangle size={18} className="shrink-0" />
                            <span className="text-white font-bold text-sm">
                              {item.drug_a?.toUpperCase()} + {item.drug_b?.toUpperCase()}
                            </span>
                            <span className={`ml-auto px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              severity === "critical" ? "bg-red-500/30 text-red-300" : severity === "high" ? "bg-orange-500/30 text-orange-300" : severity === "medium" ? "bg-yellow-500/30 text-yellow-300" : "bg-green-500/30 text-green-300"
                            }`}>
                              {severity}
                            </span>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div>
                              <p className="text-white/50 font-bold uppercase tracking-wider text-[10px]">What Happens</p>
                              <p className="text-white/80 mt-0.5 leading-relaxed">{item.what_happens}</p>
                            </div>
                            
                            {item.symptoms_to_watch?.length > 0 && (
                              <div>
                                <p className="text-white/50 font-bold uppercase tracking-wider text-[10px]">Symptoms to Watch For</p>
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {item.symptoms_to_watch.map((sym: string, sIdx: number) => (
                                    <span key={sIdx} className="bg-white/5 px-2 py-0.5 rounded text-[10px] text-white/70 border border-white/5">
                                      {sym}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="pt-2 border-t border-white/10 flex gap-2 items-start text-white/85">
                              <Info size={14} className="mt-0.5 shrink-0 text-cyan-400" />
                              <p><strong className="text-white">Recommendation:</strong> {item.recommendation}</p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Disclaimer */}
              {result.llm_explanation?.disclaimer && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <p className="text-white/40 text-xs leading-relaxed">{result.llm_explanation.disclaimer}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
