"use client";

import React, { useState } from "react";
import { X, Plus, Activity } from "lucide-react";
import { useSession } from "@/hooks/useSession";

const COMMON_SYMPTOMS = [
  "Fever",
  "Dry Cough",
  "Chest Pain",
  "Fatigue",
  "Shortness of Breath",
  "Headache",
  "Sore Throat",
  "Nausea",
];

interface SymptomInputProps {
  symptoms?: string[];
  onAdd?: (s: string) => void;
  onRemove?: (s: string) => void;
}

export default function SymptomInput({
  symptoms: propsSymptoms,
  onAdd,
  onRemove,
}: SymptomInputProps = {}) {
  const [inputValue, setInputValue] = useState("");
  const session = useSession();

  const symptoms = propsSymptoms !== undefined ? propsSymptoms : session.symptoms;

  const handleAddSymptom = (s: string) => {
    const trimmed = s.trim();
    if (!trimmed) return;
    if (onAdd) {
      onAdd(trimmed);
    } else {
      session.addSymptom(trimmed);
    }
  };

  const handleRemoveSymptom = (s: string) => {
    if (onRemove) {
      onRemove(s);
    } else {
      session.removeSymptom(s);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleAdd = () => {
    const val = inputValue.trim();
    if (val) {
      handleAddSymptom(val);
      setInputValue("");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Activity size={16} className="text-accent-cyan" />
          Patient Symptoms
        </label>
        <span className="text-xs text-slate-500 font-light mt-0.5 block">
          Type symptoms and press Enter to append chips to the clinical context.
        </span>
      </div>

      {/* Input container */}
      <div className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. Severe chest pain, Migraine, Cough"
          className="flex-1 bg-white/[0.03] border border-glass-border rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:border-accent-cyan focus:bg-white/[0.06] transition-all text-sm outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="px-4 py-3 bg-white/5 border border-glass-border hover:bg-accent-cyan hover:text-bg-void hover:border-accent-cyan rounded-xl text-slate-300 transition-all flex items-center justify-center cursor-pointer"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Suggestion list */}
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider mr-1">
          Suggestions:
        </span>
        {COMMON_SYMPTOMS.map((sym) => {
          const isAdded = symptoms.includes(sym);
          return (
            <button
              key={sym}
              type="button"
              disabled={isAdded}
              onClick={() => handleAddSymptom(sym)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                isAdded
                  ? "bg-slate-800/20 border-slate-800/40 text-slate-600 cursor-not-allowed"
                  : "bg-white/[0.02] border-glass-border text-slate-400 hover:text-white hover:border-slate-500 cursor-pointer"
              }`}
            >
              {sym}
            </button>
          );
        })}
      </div>

      {/* Symptom Tag Chips Grid */}
      <div className="flex flex-wrap gap-2 pt-2">
        {symptoms.map((sym) => (
          <span
            key={sym}
            className="inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-xl bg-accent-cyan/10 border border-accent-cyan/20 text-accent-cyan text-sm shadow-glow-cyan animate-fade-in"
          >
            {sym}
            <button
              type="button"
              onClick={() => handleRemoveSymptom(sym)}
              className="text-accent-cyan hover:text-white hover:bg-accent-cyan/20 p-0.5 rounded-lg transition-all cursor-pointer"
            >
              <X size={14} />
            </button>
          </span>
        ))}

        {symptoms.length === 0 && (
          <span className="text-xs text-slate-600 font-light italic">
            No symptoms cataloged. Please input at least one.
          </span>
        )}
      </div>
    </div>
  );
}
