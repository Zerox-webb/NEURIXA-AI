"use client"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { FlaskConical, AlertTriangle, Lightbulb,
         ChevronDown, ChevronUp, Shield } from "lucide-react"

interface ChemicalIngredient {
  name: string;
  molecular_formula: string;
  concentration: string;
  role: string;
  simple_name: string;
  what_it_does: string;
  why_its_in_medicine: string;
  is_safe_for_most_people: boolean;
  common_name_people_know: string;
}

interface Contraindication {
  condition: string;
  level: "NEVER_USE" | "USE_WITH_CAUTION" | "MONITOR_CLOSELY";
  simple_condition_name: string;
  why_dangerous_simple: string;
  what_can_happen: string;
  what_to_do: string;
  emoji_warning: string;
  relevant_to_this_patient?: boolean;
}

interface SuggestedAlternative {
  drug_name: string;
  generic_name: string;
  why_safer: string;
  replaces: string;
  how_to_take: string;
  how_to_take_it?: string; // fallback in case LLM or service uses how_to_take_it
  what_to_watch_for: string[];
  confidence_score: number;
  doctor_approval_needed: boolean;
}

interface MedicationProfileProps {
  drug: {
    brand_name: string;
    generic_name: string;
    drug_class: string;
    what_this_medicine_does: string;
    when_doctors_prescribe_it: string;
    how_to_take_it: string;
    standard_dosage: string;
    max_daily_dose: string;
    is_veterinary: boolean;
    chemical_composition: ChemicalIngredient[];
    composition_summary: string;
    contraindications: Contraindication[];
    contraindication_summary: string;
    pregnancy_safety: string;
    child_safety: string;
    safer_alternatives: SuggestedAlternative[];
    suggestion_overall_message?: string;
    disclaimer: string;
  };
  language: string;
}

export default function MedicationProfile({ drug, language }: MedicationProfileProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [expandedContra, setExpandedContra] = useState<number | null>(null)

  return (
    <div className="rounded-2xl border border-white/10
                    bg-white/5 backdrop-blur-xl p-6 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {drug.brand_name}
          </h2>
          <p className="text-cyan-400 text-sm">{drug.generic_name}</p>
          <p className="text-white/50 text-xs mt-1">{drug.drug_class}</p>
        </div>
        {drug.is_veterinary && (
          <span className="bg-purple-500/20 text-purple-300
                           border border-purple-500/30 rounded-full
                           px-3 py-1 text-xs">
            🐾 Veterinary
          </span>
        )}
      </div>

      {/* Human friendly summary */}
      <div className="bg-cyan-500/10 border border-cyan-500/20
                      rounded-xl p-4">
        <p className="text-white/80 text-sm leading-relaxed">
          💊 {drug.what_this_medicine_does}
        </p>
        <p className="text-white/60 text-xs mt-2">
          📋 {drug.when_doctors_prescribe_it}
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-white/10 pb-2 overflow-x-auto scrollbar-thin">
        {[
          { id: "overview", label: "Overview", icon: "💊" },
          { id: "composition", label: "What's Inside", icon: "🔬" },
          { id: "contraindications", label: "Who Should Avoid It", icon: "⚠️" },
          { id: "suggestions", label: "Safer Options", icon: "✅" }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm transition-all whitespace-nowrap
              ${activeTab === tab.id
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                : "text-white/50 hover:text-white/80"
              }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {[
              { label: "How to Take It", value: drug.how_to_take_it, icon: "💊" },
              { label: "Standard Dose", value: drug.standard_dosage, icon: "⚖️" },
              { label: "Max Daily Dose", value: drug.max_daily_dose, icon: "🛑" },
              { label: "Pregnancy Safety", value: drug.pregnancy_safety, icon: "🤰" },
              { label: "Safe for Children", value: drug.child_safety, icon: "👶" }
            ].map(item => (
              <div key={item.label}
                   className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white/50 text-xs mb-1">
                  {item.icon} {item.label}
                </p>
                <p className="text-white text-sm leading-relaxed">
                  {item.value}
                </p>
              </div>
            ))}
          </motion.div>
        )}

        {/* COMPOSITION TAB */}
        {activeTab === "composition" && (
          <motion.div
            key="composition"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Summary */}
            <div className="bg-blue-500/10 border border-blue-500/20
                            rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FlaskConical className="text-blue-400 w-4 h-4" />
                <span className="text-blue-400 text-sm font-medium">
                  What is this medicine made of?
                </span>
              </div>
              <p className="text-white/80 text-sm">
                {drug.composition_summary}
              </p>
            </div>

            {/* Each ingredient */}
            {drug.chemical_composition?.map((ingredient, i) => (
              <div key={i}
                   className="bg-white/5 border border-white/10
                              rounded-xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-white font-semibold">
                      {ingredient.simple_name}
                    </p>
                    <p className="text-white/40 text-xs">
                      {ingredient.name} • {ingredient.molecular_formula}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs border
                      ${ingredient.role === "Active"
                        ? "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
                        : "bg-white/10 text-white/50 border-white/10"
                      }`}>
                      {ingredient.role === "Active"
                        ? "⚡ Active" : "🧪 Inactive"}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs border
                      ${ingredient.is_safe_for_most_people
                        ? "bg-green-500/20 text-green-400 border-green-500/30"
                        : "bg-red-500/20 text-red-400 border-red-500/30"
                      }`}>
                      {ingredient.is_safe_for_most_people
                        ? "✅ Generally Safe" : "⚠️ Check with doctor"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-white/40 text-xs mb-1">
                      What it does
                    </p>
                    <p className="text-white/80 text-sm">
                      {ingredient.what_it_does}
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-white/40 text-xs mb-1">
                      Why it's included
                    </p>
                    <p className="text-white/80 text-sm">
                      {ingredient.why_its_in_medicine}
                    </p>
                  </div>
                </div>

                {ingredient.common_name_people_know && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20
                                  rounded-lg p-3">
                    <p className="text-yellow-400 text-xs">
                      💡 You may know this as: {ingredient.common_name_people_know}
                    </p>
                  </div>
                )}

                <p className="text-white/30 text-xs font-mono">
                  Concentration: {ingredient.concentration}
                </p>
              </div>
            ))}
          </motion.div>
        )}

        {/* CONTRAINDICATIONS TAB */}
        {activeTab === "contraindications" && (
          <motion.div
            key="contraindications"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Summary */}
            <div className="bg-red-500/10 border border-red-500/20
                            rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="text-red-400 w-4 h-4" />
                <span className="text-red-400 text-sm font-medium">
                  Who should be careful with this medicine?
                </span>
              </div>
              <p className="text-white/80 text-sm">
                {drug.contraindication_summary}
              </p>
            </div>

            {/* Pregnancy + Child safety */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-pink-500/10 border border-pink-500/20
                              rounded-xl p-4">
                <p className="text-pink-400 text-sm font-medium mb-2">
                  🤰 Pregnancy
                </p>
                <p className="text-white/80 text-sm">
                  {drug.pregnancy_safety}
                </p>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20
                              rounded-xl p-4">
                <p className="text-blue-400 text-sm font-medium mb-2">
                  👶 Children
                </p>
                <p className="text-white/80 text-sm">
                  {drug.child_safety}
                </p>
              </div>
            </div>

            {/* Each contraindication */}
            {drug.contraindications?.map((contra, i) => (
              <div key={i}
                   className={`rounded-xl border p-4 cursor-pointer
                     transition-all duration-200
                     ${contra.relevant_to_this_patient
                       ? "border-red-500/40 bg-red-500/10 ring-1 ring-red-500/30"
                       : "border-white/10 bg-white/5"
                     }`}
                   onClick={() => setExpandedContra(
                     expandedContra === i ? null : i
                   )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl shrink-0">{contra.emoji_warning}</span>
                    <div>
                      <p className="text-white font-medium">
                        {contra.simple_condition_name}
                      </p>
                      <p className="text-white/40 text-xs">
                        {contra.condition}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto">
                    {contra.relevant_to_this_patient && (
                      <span className="bg-red-500/30 text-red-300
                                       rounded-full px-2 py-0.5 text-xs
                                       border border-red-500/40">
                        ⚠️ Applies to you
                      </span>
                    )}
                    <span className={`px-2 py-1 rounded-full text-xs border
                      ${contra.level === "NEVER_USE"
                        ? "bg-red-500/20 text-red-400 border-red-500/30"
                        : contra.level === "USE_WITH_CAUTION"
                        ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                        : "bg-blue-500/20 text-blue-400 border-blue-500/30"
                      }`}>
                      {contra.level === "NEVER_USE" ? "🚫 Never Use"
                       : contra.level === "USE_WITH_CAUTION"
                       ? "⚠️ Use With Caution"
                       : "👁️ Monitor Closely"}
                    </span>
                    {expandedContra === i
                      ? <ChevronUp className="w-4 h-4 text-white/40 shrink-0" />
                      : <ChevronDown className="w-4 h-4 text-white/40 shrink-0" />
                    }
                  </div>
                </div>

                <AnimatePresence>
                  {expandedContra === i && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 space-y-3 overflow-hidden"
                    >
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-white/40 text-xs mb-1">
                          Why is it dangerous?
                        </p>
                        <p className="text-white/80 text-sm">
                          {contra.why_dangerous_simple}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-white/40 text-xs mb-1">
                          What could happen?
                        </p>
                        <p className="text-white/80 text-sm">
                          {contra.what_can_happen}
                        </p>
                      </div>
                      <div className="bg-green-500/10 border border-green-500/20
                                      rounded-lg p-3">
                        <p className="text-green-400 text-xs mb-1">
                          ✅ What should you do?
                        </p>
                        <p className="text-white/80 text-sm">
                          {contra.what_to_do}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </motion.div>
        )}

        {/* SUGGESTIONS TAB */}
        {activeTab === "suggestions" && (
          <motion.div
            key="suggestions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Overall message from LLM */}
            <div className="bg-green-500/10 border border-green-500/20
                            rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="text-green-400 w-4 h-4" />
                <span className="text-green-400 text-sm font-medium">
                  AI Pharmacist Recommendation
                </span>
              </div>
              <p className="text-white/80 text-sm leading-relaxed">
                {drug.suggestion_overall_message}
              </p>
            </div>

            {/* Each suggestion */}
            {drug.safer_alternatives?.map((alt, i) => (
              <div key={i}
                   className="bg-white/5 border border-white/10
                              rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-bold text-lg">
                      {alt.drug_name}
                    </p>
                    <p className="text-cyan-400 text-sm">{alt.generic_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/40 text-xs">Confidence</p>
                    <p className="text-green-400 font-bold">
                      {Math.round(alt.confidence_score * 100)}%
                    </p>
                  </div>
                </div>

                {/* Replaces */}
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-red-400 line-through">
                    {alt.replaces}
                  </span>
                  <span className="text-white/40">→</span>
                  <span className="text-green-400">{alt.drug_name}</span>
                </div>

                {/* Why safer */}
                <div className="bg-green-500/10 border border-green-500/20
                                rounded-lg p-3">
                  <p className="text-green-400 text-xs mb-1">
                    ✅ Why this is safer for you
                  </p>
                  <p className="text-white/80 text-sm">{alt.why_safer}</p>
                </div>

                {/* How to take */}
                <div className="bg-blue-500/10 border border-blue-500/20
                                rounded-lg p-3">
                  <p className="text-blue-400 text-xs mb-1">
                    💊 How to take it
                  </p>
                  <p className="text-white/80 text-sm">{alt.how_to_take_it || alt.how_to_take}</p>
                </div>

                {/* Side effects to watch */}
                <div>
                  <p className="text-white/40 text-xs mb-2">
                    👁️ Things to watch for
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {alt.what_to_watch_for?.map((effect, j) => (
                      <span key={j}
                            className="bg-yellow-500/10 border border-yellow-500/20
                                       text-yellow-300 rounded-full px-3 py-1 text-xs">
                        {effect}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Doctor approval warning */}
                {alt.doctor_approval_needed && (
                  <div className="bg-red-500/10 border border-red-500/20
                                  rounded-lg p-3 flex items-center gap-2">
                    <AlertTriangle className="text-red-400 w-4 h-4 shrink-0" />
                    <p className="text-red-300 text-xs font-medium">
                      Always get your doctor's approval before switching medicines
                    </p>
                  </div>
                )}
              </div>
            ))}

            {/* Disclaimer */}
            <div className="bg-white/5 border border-white/10
                            rounded-xl p-4 text-center">
              <p className="text-white/40 text-xs">
                ⚕️ {drug.disclaimer}
              </p>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}
