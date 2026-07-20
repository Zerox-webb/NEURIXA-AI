"use client"
import { useState } from "react"
import { motion } from "framer-motion"
import { BriefcaseMedical, Stethoscope, Link, AlertTriangle, Activity, FileText, Star } from "lucide-react"

import { useSession } from "@/hooks/useSession"
import MedicalAgent from "@/components/tabs/MedicalAgent"
import SymptomChecker from "@/components/tabs/SymptomChecker"
import DrugInteraction from "@/components/tabs/DrugInteraction"
import AdverseEffects from "@/components/tabs/AdverseEffects"
import DiseasePrediction from "@/components/tabs/DiseasePrediction"
import MedicalOCR from "@/components/tabs/MedicalOCR"
import DrugReviews from "@/components/tabs/DrugReviews"
import PatientContextBanner from "@/components/analyze/PatientContextBanner"

const TABS = [
  { id: "agent", label: "Medical AI Agent", icon: BriefcaseMedical, component: MedicalAgent },
  { id: "symptom", label: "Symptom Checker", icon: Stethoscope, component: SymptomChecker },
  { id: "interaction", label: "Drug Interaction", icon: Link, component: DrugInteraction },
  { id: "adverse", label: "Adverse Effects", icon: AlertTriangle, component: AdverseEffects },
  { id: "disease", label: "Disease Prediction", icon: Activity, component: DiseasePrediction },
  { id: "ocr", label: "Medical OCR", icon: FileText, component: MedicalOCR },
  { id: "reviews", label: "Drug Review", icon: Star, component: DrugReviews },
]

export default function AnalyzePage() {
  const [activeTab, setActiveTab] = useState("agent")
  const { symptoms, drugNames, uploadedFiles } = useSession()

  const ActiveComponent = TABS.find(tab => tab.id === activeTab)?.component || MedicalAgent

  const getStatusDot = (tabId: string) => {
    if (tabId === "ocr") {
      if (uploadedFiles.length > 0) return <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
    } else if (tabId === "symptom" || tabId === "disease") {
      if (symptoms.length > 0) return <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
    } else if (tabId === "interaction") {
      if (drugNames.length >= 2) return <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
      if (drugNames.length === 1) return <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
    } else if (tabId === "adverse" || tabId === "reviews") {
      if (drugNames.length > 0) return <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
    }
    return null
  }

  const getTabCount = (tabId: string) => {
    if (tabId === "ocr") return uploadedFiles.length
    if (tabId === "symptom" || tabId === "disease") return symptoms.length
    if (tabId === "interaction" || tabId === "adverse" || tabId === "reviews") return drugNames.length
    return 0
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 px-4 sm:px-6">
      {/* Premium Header */}
      <div>
        <h1 className="text-4xl font-extrabold text-white font-heading tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-purple-400 bg-clip-text text-transparent">
          Clinical Diagnostics Wizard
        </h1>
        <p className="text-white/50 text-sm mt-1">
          Access the full suite of clinical classifiers, LLM consultation agents, and patient safety screens.
        </p>
      </div>

      {/* Patient Context Banner */}
      <PatientContextBanner onSwitchTab={setActiveTab} />

      {/* Tabs list with horizontal scrolling wrapper */}
      <div className="flex border-b border-white/10 overflow-x-auto scrollbar-none pb-2 select-none gap-2">
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab
          const Icon = tab.icon
          const count = getTabCount(tab.id)
          const dot = getStatusDot(tab.id)

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-2xl transition-all duration-300 shrink-0 cursor-pointer ${
                isActive ? "text-cyan-400 bg-white/5 border border-white/10" : "text-white/60 hover:text-white hover:bg-white/2"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 bg-cyan-400/5 rounded-2xl -z-10"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Icon size={18} className={isActive ? "text-cyan-400 animate-pulse" : "text-white/40"} />
              <span>{tab.label}</span>
              {count > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10 text-white/80 font-bold border border-white/10">
                  {count}
                </span>
              )}
              {dot}
            </button>
          )
        })}
      </div>

      {/* Render Component Container */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full optimize-rendering"
      >
        <ActiveComponent />
      </motion.div>
    </div>
  )
}
