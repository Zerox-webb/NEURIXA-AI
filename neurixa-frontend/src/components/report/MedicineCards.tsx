"use client";

import { DrugProfile } from "@/types/neurixa";
import { Pill, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import axios from "@/lib/axios";
import MedicationProfile from "./MedicationProfile";

interface MedicineCardsProps {
  medicines: DrugProfile[];
  language?: string;
  patientConditions?: string[];
  dangerousInteractions?: any[];
}

function MedicationProfileLoader({
  drug,
  language,
  patientConditions,
  currentDrugs,
  dangerousInteractions,
}: {
  drug: DrugProfile;
  language: string;
  patientConditions: string[];
  currentDrugs: string[];
  dangerousInteractions: any[];
}) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchEnhancedData = async () => {
      setLoading(true);
      setError(null);
      try {
        const langCode = {
          "English": "en",
          "Hindi": "hi",
          "Punjabi": "pa",
          "Tamil": "ta"
        }[language] || "en";

        // Fetch parallelly using Promise.all
        const [compRes, contraRes, suggRes] = await Promise.all([
          axios.get(`/drugs/composition/${encodeURIComponent(drug.name)}?language=${langCode}`),
          axios.post(`/drugs/contraindications?drug_name=${encodeURIComponent(drug.name)}&language=${langCode}`, patientConditions),
          axios.post(`/drugs/suggest-alternatives?language=${langCode}`, {
            current_drugs: currentDrugs,
            patient_conditions: patientConditions,
            dangerous_interactions: dangerousInteractions,
            patient_allergies: [],
          }),
        ]);

        if (active) {
          setProfile({
            brand_name: drug.name,
            generic_name: drug.generic || "Unknown",
            drug_class: drug.category || "General",
            what_this_medicine_does: compRes.data.summary || drug.purpose || "Prescribed treatment.",
            when_doctors_prescribe_it: drug.purpose || "Prescribed treatment.",
            how_to_take_it: drug.dosage || "As directed by physician.",
            standard_dosage: drug.dosage || "As directed by physician.",
            max_daily_dose: "Refer to package instructions.",
            is_veterinary: drug.is_veterinary,
            chemical_composition: compRes.data.composition,
            composition_summary: compRes.data.summary,
            contraindications: contraRes.data.contraindications,
            contraindication_summary: contraRes.data.summary,
            pregnancy_safety: contraRes.data.pregnancy_safety,
            child_safety: contraRes.data.child_safety,
            safer_alternatives: suggRes.data.suggestions,
            suggestion_overall_message: suggRes.data.overall_message,
            disclaimer: suggRes.data.disclaimer,
          });
        }
      } catch (err: any) {
        console.error("Failed to fetch enhanced drug info:", err);
        if (active) {
          setError("Failed to compile advanced profile. Displaying standard summary.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchEnhancedData();
    return () => {
      active = false;
    };
  }, [drug, language, patientConditions, currentDrugs, dangerousInteractions]);

  if (loading) {
    return (
      <div className="glass-panel p-8 rounded-3xl border border-glass-border flex flex-col items-center justify-center space-y-4 min-h-[250px]">
        <Loader2 className="w-8 h-8 text-accent-cyan animate-spin" />
        <p className="text-sm text-slate-400 font-mono tracking-widest uppercase">
          Synthesizing advanced profile for {drug.name}...
        </p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="glass-panel p-6 md:p-8 rounded-3xl border border-glass-border space-y-4">
        <div className="flex items-center justify-between border-b border-glass-border/30 pb-4">
          <div>
            <h4 className="text-2xl font-heading font-bold text-white flex items-center gap-3">
              {drug.name}
            </h4>
            {drug.generic && (
              <p className="text-sm text-slate-400 font-light mt-1">
                Generic: <span className="text-slate-300 font-medium">{drug.generic}</span>
              </p>
            )}
          </div>
          <span className="text-xs font-bold tracking-widest uppercase px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full">
            Basic Mode
          </span>
        </div>
        <p className="text-xs text-amber-400/80 bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">
          ⚠️ {error || "Unable to reach advanced intelligence engine. Displaying cached profile."}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-300">
          <div>
            <span className="text-xs font-mono text-slate-500 block">Dosage Info</span>
            {drug.dosage || "Standard dosing."}
          </div>
          <div>
            <span className="text-xs font-mono text-slate-500 block">Contraindications</span>
            {drug.contraindications?.join(", ") || "None."}
          </div>
        </div>
      </div>
    );
  }

  return <MedicationProfile drug={profile} language={language} />;
}

export default function MedicineCards({
  medicines,
  language = "English",
  patientConditions = [],
  dangerousInteractions = [],
}: MedicineCardsProps) {
  if (!medicines || medicines.length === 0) {
    return (
      <div className="glass-panel p-8 rounded-3xl border border-glass-border text-center text-slate-500 font-light italic">
        No medication profiles registered.
      </div>
    );
  }

  const currentDrugs = medicines.map((m) => m.name);

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center text-accent-purple">
          <Pill size={20} />
        </div>
        <div>
          <h3 className="text-xl font-heading font-bold text-white">Medication Profiles</h3>
          <p className="text-xs text-slate-500 font-light">
            Cataloged profiles, generic names, chemical compositions, and dosage sheets.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {medicines.map((med, idx) => (
          <MedicationProfileLoader
            key={idx}
            drug={med}
            language={language}
            patientConditions={patientConditions}
            currentDrugs={currentDrugs}
            dangerousInteractions={dangerousInteractions}
          />
        ))}
      </div>
    </div>
  );
}

