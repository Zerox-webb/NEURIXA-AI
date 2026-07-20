"use client"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Star, MessageSquare, ArrowRight, ShieldCheck, HelpCircle, Activity, Info } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import toast from "react-hot-toast"

export default function DrugReviews() {
  const { drugNames: drugs, language } = useSession()
  const [drugName, setDrugName] = useState("")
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

    try {
      const { data } = await axios.get(`/agent/drug-reviews/${drugName}`, {
        params: { language }
      })
      setResult(data)
      toast.success("Reviews fetched successfully.")
    } catch (err: any) {
      const msg = getErrorMessage(err, "Failed to fetch drug reviews. Please try again.")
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
            <Star className="text-cyan-400 fill-cyan-400" size={24} />
            <h2 className="text-xl font-bold text-white font-heading">Drug Reviews</h2>
          </div>

          <p className="text-white/50 text-xs leading-relaxed">
            Search patient reviews and ratings from our training database.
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
            <label className="block text-[10px] font-bold text-white/45 uppercase tracking-wider">Language</label>
            <div className="w-full bg-white/5 border border-white/10 text-white/70 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
              <span className="capitalize">{language === "pa" ? "Punjabi" : language === "ta" ? "Tamil" : language === "hi" ? "Hindi" : "English"}</span>
              <span className="text-white/40 text-xs">Global</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleCheck}
          disabled={loading || !drugName.trim()}
          className="w-full py-4 mt-6 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Reading Reviews Database..." : "Fetch Patient Reviews"}
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Right Result Pane */}
      <div className="lg:col-span-2 space-y-6">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <div className="h-full min-h-[40vh] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-white/2">
              <MessageSquare className="text-white/20 mb-4 animate-bounce" size={48} />
              <p className="text-white/60 font-medium">Ready to load reviews</p>
              <p className="text-white/40 text-xs mt-1 max-w-sm">
                Enter a medicine name on the left to aggregate rating stats, conditions treated, and patient satisfaction surveys.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[40vh] rounded-3xl border border-white/5 bg-white/2 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-4" />
              <p className="text-white font-medium">Loading dataset files...</p>
              <p className="text-white/40 text-xs mt-1">Indexing in-memory dict nodes and summarizing patient opinions</p>
            </div>
          )}

          {result && result.error && (
            <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 text-center text-red-300 text-sm font-medium">
              ❌ {result.error}
            </div>
          )}

          {result && !result.error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Overall Ratings Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold">Average Patient Rating</span>
                  <span className="text-cyan-400 font-extrabold text-3xl mt-1 flex items-center gap-1">
                    {result.average_rating} <Star size={24} className="fill-cyan-400" />
                  </span>
                  <span className="text-white/30 text-[10px] mt-1">out of 10 stars</span>
                </div>

                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold">Total Reviews Analysed</span>
                  <span className="text-white font-extrabold text-3xl mt-1">{result.total_reviews}</span>
                  <span className="text-white/30 text-[10px] mt-1">historical clinical cases</span>
                </div>

                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-2">
                  <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold text-center">Primary Conditions Treated</span>
                  <div className="flex flex-wrap gap-1 justify-center max-h-[10vh] overflow-y-auto">
                    {Object.keys(result.top_conditions || {}).map((cond, idx) => (
                      <span key={idx} className="bg-white/5 border border-white/10 text-[10px] px-2 py-0.5 rounded text-white/80">
                        {cond}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Patient opinion summary */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5">
                <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold mb-1">Pharmacist Opinion Summary</span>
                <p className="text-white font-medium text-sm leading-relaxed">{result.llm_summary?.overall_summary}</p>
              </div>

              {/* Likes / Dislikes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {result.llm_summary?.what_patients_liked?.length > 0 && (
                  <div className="bg-green-500/5 border border-green-500/20 rounded-2xl p-5">
                    <p className="text-green-400 font-bold text-xs uppercase tracking-wider mb-3">👍 What Patients Liked</p>
                    <ul className="space-y-2">
                      {result.llm_summary.what_patients_liked.map((item: string, idx: number) => (
                        <li key={idx} className="text-white/85 text-xs flex items-start gap-2">
                          <span className="text-green-400 mt-0.5">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.llm_summary?.what_patients_disliked?.length > 0 && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5">
                    <p className="text-red-400 font-bold text-xs uppercase tracking-wider mb-3">👎 What Patients Disliked</p>
                    <ul className="space-y-2">
                      {result.llm_summary.what_patients_disliked.map((item: string, idx: number) => (
                        <li key={idx} className="text-white/85 text-xs flex items-start gap-2">
                          <span className="text-red-400 mt-0.5">✗</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Rating distribution charts */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-3">
                <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold">Rating Distribution (1-10)</span>
                <div className="space-y-1.5">
                  {Array.from({ length: 10 }, (_, i) => 10 - i).map((score) => {
                    const count = result.rating_distribution?.[score] || 0
                    const percent = result.total_reviews > 0 ? (count / result.total_reviews) * 100 : 0
                    return (
                      <div key={score} className="flex items-center gap-3 text-xs">
                        <span className="w-4 font-bold text-white/55 text-right">{score}★</span>
                        <div className="flex-1 bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percent}%` }}
                            transition={{ duration: 0.5 }}
                            className="bg-cyan-500 h-full shadow-glow-cyan"
                          />
                        </div>
                        <span className="w-8 text-white/40 text-right">{Math.round(percent)}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Pharmacist note */}
              {result.llm_summary?.pharmacist_note && (
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 flex gap-2 items-start text-xs text-white/95">
                  <Info size={16} className="mt-0.5 shrink-0 text-cyan-400" />
                  <div>
                    <span className="font-bold text-cyan-400 block mb-0.5 uppercase tracking-wider text-[10px]">Pharmacist Consultation Note</span>
                    <p>{result.llm_summary.pharmacist_note}</p>
                  </div>
                </div>
              )}

              {/* Disclaimer */}
              {result.llm_summary?.disclaimer && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <p className="text-white/40 text-xs leading-relaxed">{result.llm_summary.disclaimer}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
