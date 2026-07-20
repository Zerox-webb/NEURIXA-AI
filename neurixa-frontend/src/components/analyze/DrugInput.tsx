"use client";

import React, { useState } from "react";
import { X, Plus, Shield } from "lucide-react";
import { useSession } from "@/hooks/useSession";

const COMMON_DRUGS = [
  "Aspirin",
  "Ibuprofen",
  "Paracetamol",
  "Metformin",
  "Atorvastatin",
  "Lisinopril",
  "Warfarin",
  "Clopidogrel",
];

interface DrugInputProps {
  drugs?: string[];
  onAdd?: (d: string) => void;
  onRemove?: (d: string) => void;
}

export default function DrugInput({
  drugs: propsDrugs,
  onAdd,
  onRemove,
}: DrugInputProps = {}) {
  const [inputValue, setInputValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const session = useSession();

  const drugNames = propsDrugs !== undefined ? propsDrugs : session.drugNames;

  const handleAddDrug = (d: string) => {
    const trimmed = d.trim();
    if (!trimmed) return;
    if (onAdd) {
      onAdd(trimmed);
    } else {
      session.addDrug(trimmed);
    }
  };

  const handleRemoveDrug = (d: string) => {
    if (onRemove) {
      onRemove(d);
    } else {
      session.removeDrug(d);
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
      handleAddDrug(val);
      setInputValue("");
    }
  };

  const filteredSuggestions = inputValue
    ? COMMON_DRUGS.filter(
        (drug) =>
          drug.toLowerCase().includes(inputValue.toLowerCase()) &&
          !drugNames.some((d) => d.toLowerCase() === drug.toLowerCase())
      )
    : [];

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Shield size={16} className="text-accent-purple" />
          Medications Evaluated
        </label>
        <span className="text-xs text-slate-500 font-light mt-0.5 block">
          Enter prescribed drug names. Minimum 2 medications required for interaction analysis.
        </span>
      </div>

      {/* Input container */}
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            placeholder="e.g. Aspirin, Ibuprofen, Warfarin"
            className="w-full bg-white/[0.03] border border-glass-border rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:border-accent-purple focus:bg-white/[0.06] transition-all text-sm outline-none"
          />

          {/* Autocomplete Dropdown */}
          {isFocused && filteredSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-slate-950/90 border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50 backdrop-blur-xl">
              <ul className="divide-y divide-white/5">
                {filteredSuggestions.map((drug) => (
                  <li key={drug}>
                    <button
                      type="button"
                      onClick={() => {
                        handleAddDrug(drug);
                        setInputValue("");
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-white/80 hover:bg-accent-purple/20 hover:text-white transition-colors cursor-pointer"
                    >
                      {drug}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="px-4 py-3 bg-white/5 border border-glass-border hover:bg-accent-purple hover:text-white hover:border-accent-purple rounded-xl text-slate-300 transition-all flex items-center justify-center cursor-pointer"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Suggestions List */}
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider mr-1">
          Suggestions:
        </span>
        {COMMON_DRUGS.map((drug) => {
          const isAdded = drugNames.some((d) => d.toLowerCase() === drug.toLowerCase());
          return (
            <button
              key={drug}
              type="button"
              disabled={isAdded}
              onClick={() => handleAddDrug(drug)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                isAdded
                  ? "bg-slate-800/20 border-slate-800/40 text-slate-600 cursor-not-allowed"
                  : "bg-white/[0.02] border-glass-border text-slate-400 hover:text-white hover:border-slate-500 cursor-pointer"
              }`}
            >
              {drug}
            </button>
          );
        })}
      </div>

      {/* Drug tag chips list */}
      <div className="flex flex-wrap gap-2 pt-2">
        {drugNames.map((drug) => (
          <span
            key={drug}
            className="inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-xl bg-accent-purple/10 border border-accent-purple/20 text-accent-purple text-sm shadow-glow-purple animate-fade-in"
          >
            {drug}
            <button
              type="button"
              onClick={() => handleRemoveDrug(drug)}
              className="text-accent-purple hover:text-white hover:bg-accent-purple/20 p-0.5 rounded-lg transition-all cursor-pointer"
            >
              <X size={14} />
            </button>
          </span>
        ))}

        {drugNames.length === 0 && (
          <span className="text-xs text-slate-600 font-light italic">
            No medications loaded. Enforce at least two drugs.
          </span>
        )}

        {drugNames.length > 0 && drugNames.length < 2 && (
          <span className="text-xs text-severe font-light italic animate-pulse">
            Require at least 1 more medication to run counter-action evaluation.
          </span>
        )}
      </div>
    </div>
  );
}
