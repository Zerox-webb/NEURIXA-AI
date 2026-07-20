"use client"
import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Send, AlertTriangle, Pill, Shield, HelpCircle, Activity, Brain } from "lucide-react"
import axios from "@/lib/axios"
import ReactMarkdown from "react-markdown"
import { useSession } from "@/hooks/useSession"

// Helper to extract string from react elements recursively
const getStringContent = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getStringContent).join('');
  if (node.props && node.props.children) return getStringContent(node.props.children);
  return '';
};

// Normalize XML-like tags to handle nesting and duplicates
function normalizeMedicalTags(text: string): string {
  if (!text) return "";
  
  const tags = ["problem", "precaution", "medication", "reason"];
  let result = text;
  
  for (const tag of tags) {
    const openTag = `<${tag}>`;
    const closeTag = `</${tag}>`;
    
    let parts = [];
    let searchIdx = 0;
    let isOpen = false;
    
    while (searchIdx < result.length) {
      const nextOpen = result.toLowerCase().indexOf(openTag, searchIdx);
      const nextClose = result.toLowerCase().indexOf(closeTag, searchIdx);
      
      if (nextOpen === -1 && nextClose === -1) {
        parts.push(result.substring(searchIdx));
        break;
      }
      
      if (nextOpen !== -1 && (nextClose === -1 || nextOpen < nextClose)) {
        parts.push(result.substring(searchIdx, nextOpen));
        if (!isOpen) {
          parts.push(openTag);
          isOpen = true;
        }
        searchIdx = nextOpen + openTag.length;
      } else {
        parts.push(result.substring(searchIdx, nextClose));
        if (isOpen) {
          parts.push(closeTag);
          isOpen = false;
        }
        searchIdx = nextClose + closeTag.length;
      }
    }
    
    if (isOpen) {
      parts.push(closeTag);
    }
    
    result = parts.join("");
  }
  
  return result;
}

// Preprocess XML-like tags to Markdown links so ReactMarkdown renders them inline
function preprocessMessage(text: string): string {
  if (!text) return "";
  const cleaned = normalizeMedicalTags(text);
  return cleaned.replace(
    /<(problem|precaution|medication|reason)>([\s\S]*?)<\/(\1)>/gi,
    (match, tag, content) => {
      return `[${content}](#type-${tag.toLowerCase()})`;
    }
  );
}

interface MedicalHighlightProps {
  type: string;
  children: React.ReactNode;
}

function MedicalHighlight({ type, children }: MedicalHighlightProps) {
  const getIcon = (size: number) => {
    switch (type) {
      case "problem":
        return <AlertTriangle size={size} className="text-rose-400 shrink-0 inline-block align-middle mr-1" />;
      case "precaution":
        return <Shield size={size} className="text-amber-400 shrink-0 inline-block align-middle mr-1" />;
      case "medication":
        return <Pill size={size} className="text-cyan-400 shrink-0 inline-block align-middle mr-1" />;
      case "reason":
        return <Brain size={size} className="text-purple-400 shrink-0 inline-block align-middle mr-1" />;
      default:
        return null;
    }
  };

  let badgeStyles = "";
  switch (type) {
    case "problem":
      badgeStyles = "bg-rose-500/20 text-rose-300 border-rose-500/30 hover:bg-rose-500/30";
      break;
    case "precaution":
      badgeStyles = "bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30";
      break;
    case "medication":
      badgeStyles = "bg-cyan-500/20 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/30";
      break;
    case "reason":
      badgeStyles = "bg-purple-500/20 text-purple-300 border-purple-500/30 hover:bg-purple-500/30";
      break;
  }

  return (
    <span className={`inline px-2 py-0.5 rounded-lg text-xs font-semibold border mx-1 align-baseline transition-all duration-200 ${badgeStyles}`}>
      {getIcon(12)}
      <span>{children}</span>
    </span>
  );
}

function HighlightedText({ text }: { text: string }) {
  if (!text) return null;
  return (
    <ReactMarkdown
      components={{
        p: ({ children }: any) => <span>{children}</span>,
        a: ({ href, children, ...props }: any) => {
          if (href?.startsWith("#type-")) {
            const type = href.substring(6);
            return <MedicalHighlight type={type}>{children}</MedicalHighlight>;
          }
          return (
            <a href={href} target="_blank" rel="noreferrer" className="text-cyan-400 hover:text-cyan-300 underline font-medium" {...props}>
              {children}
            </a>
          );
        }
      }}
    >
      {preprocessMessage(text)}
    </ReactMarkdown>
  );
}

export default function MedicalAgent() {
  const [messages, setMessages] = useState<any[]>([
    {
      role: "agent",
      content: `👋 Hello! I'm **Dr. NEURIXA**, your AI Medical Assistant.
I can help you with: 🔬 Analysing your symptoms 💊 Checking drug interactions ⚠️ Explaining side effects 🌿 Giving health precautions 💡 Suggesting medicines (always with doctor approval)
Tell me what's bothering you today, and I'll do my best to help!`,
      cards: [],
      health_assessment: [],
      treatment_plan: {},
      precautions: [],
      suggested_medicines: [],
      emergency: false,
      follow_up_questions: []
    }
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const { language, setLanguage } = useSession()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMsg = { role: "user", content: input }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const { data } = await axios.post("/agent/chat", {
        message: input,
        conversation_history: history,
        user_profile: {},
        language
      })

      const agentMsg = {
        role: "agent",
        content: data.agent_message,
        cards: data.cards || [],
        health_assessment: data.health_assessment || [],
        treatment_plan: data.treatment_plan || {},
        precautions: data.precautions || [],
        suggested_medicines: data.suggested_medicines || [],
        emergency: data.emergency || false,
        follow_up_questions: data.follow_up_questions || [],
        disclaimer: data.disclaimer,
        dataset_results: data.dataset_results || null
      }

      setMessages(prev => [...prev, agentMsg])
      setHistory(prev => [
        ...prev,
        { role: "user", content: input },
        { role: "assistant", content: data.agent_message }
      ])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          role: "agent",
          content: "- ⚠️ **I'm having trouble connecting right now.**\n- Please try again in a few moments.",
          cards: [],
          health_assessment: [],
          treatment_plan: {},
          precautions: [],
          suggested_medicines: [],
          emergency: false,
          follow_up_questions: []
        }
      ])
    } finally {
      setLoading(false)
    }
  };

  return (
    <div className="flex flex-col h-[80vh] rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl overflow-hidden shadow-2xl transition-all duration-300">
      {/* Unified Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/60 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-xl">
            🤖
          </div>
          <div>
            <p className="text-white font-semibold">Dr. NEURIXA</p>
            <p className="text-green-400 text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse inline-block"></span>
              Online — AI Medical Assistant
            </p>
          </div>
        </div>

        {/* Language Selection Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/50">Language:</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-white/5 border border-white/10 text-white text-xs rounded-xl px-2 py-1.5 outline-none focus:border-cyan-500/50"
          >
            <option value="en" className="bg-slate-950 text-white">English</option>
            <option value="hi" className="bg-slate-950 text-white">Hindi (हिंदी)</option>
            <option value="pa" className="bg-slate-950 text-white">Punjabi (ਪੰਜਾਬੀ)</option>
            <option value="ta" className="bg-slate-950 text-white">Tamil (தமிழ்)</option>
          </select>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin">
          <AnimatePresence>
            {messages.map((msg: any, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 ${
                  msg.role === "agent" ? "bg-cyan-500/20 border border-cyan-500/30" : "bg-purple-500/20 border border-purple-500/30"
                }`}>
                  {msg.role === "agent" ? "🤖" : "👤"}
                </div>

                <div className="flex flex-col gap-3 max-w-[80%] relative">
                  {/* Emergency Alert */}
                  {msg.emergency && (
                    <div className="bg-red-500/20 border border-red-500/40 rounded-2xl p-4 flex items-center gap-3 animate-pulse">
                      <AlertTriangle className="text-red-400 w-6 h-6 shrink-0" />
                      <div>
                        <p className="text-red-300 font-bold text-sm">
                          🚨 POSSIBLE MEDICAL EMERGENCY
                        </p>
                        <p className="text-red-200/80 text-xs">
                          Call 112 or visit your nearest emergency room immediately.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Message bubble */}
                  <div className={`rounded-2xl p-4 text-sm leading-relaxed relative transition-all duration-300 ${
                    msg.role === "agent"
                      ? "bg-white/10 text-white/90 rounded-tl-none border border-white/5"
                      : "bg-cyan-500/20 text-white rounded-tr-none border border-cyan-500/10"
                  }`}>
                    {msg.role === "agent" ? (
                      <div className="prose prose-invert text-sm max-w-none text-white/90 space-y-4 [&_strong]:text-white [&_strong]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1">
                        <ReactMarkdown
                          components={{
                            a: ({ href, children, ...props }: any) => {
                              if (href?.startsWith("#type-")) {
                                const type = href.substring(6);
                                return <MedicalHighlight type={type}>{children}</MedicalHighlight>;
                              }
                              return (
                                <a href={href} target="_blank" rel="noreferrer" className="text-cyan-400 hover:text-cyan-300 underline font-medium" {...props}>
                                  {children}
                                </a>
                              );
                            }
                          }}
                        >
                          {preprocessMessage(msg.content)}
                        </ReactMarkdown>

                        {/* Inline Summarized Sections */}
                        {msg.role === "agent" && (
                          <div className="space-y-4 mt-4 pt-4 border-t border-white/10 text-white/90 leading-relaxed font-sans">
                            {/* Health Assessment */}
                            {msg.health_assessment && msg.health_assessment.length > 0 && (
                              <div className="bg-slate-950/45 border border-indigo-500/10 rounded-xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                                  <Activity size={13} />
                                  Health Assessment
                                </div>
                                <ul className="space-y-2 !list-none !pl-0 !m-0">
                                  {msg.health_assessment.map((item: any, idx: number) => (
                                    <li key={idx} className="bg-white/[0.01] border border-white/5 rounded-lg p-2.5">
                                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                                        <span className="font-semibold text-white">
                                          <HighlightedText text={item.condition} />
                                        </span>
                                        {item.confidence !== undefined && (
                                          <span className="text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full px-1.5 py-0.5">
                                            {(item.confidence * 100).toFixed(0)}% Match
                                          </span>
                                        )}
                                      </div>
                                      {item.confidence !== undefined && (
                                        <div className="w-full bg-white/[0.05] rounded-full h-1 mb-2 overflow-hidden">
                                          <div 
                                            className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1 rounded-full transition-all duration-500" 
                                            style={{ width: `${(item.confidence * 100)}%` }}
                                          />
                                        </div>
                                      )}
                                      {item.explanation && (
                                        <p className="text-xs text-white/70 leading-relaxed mb-2 m-0">
                                          <HighlightedText text={item.explanation} />
                                        </p>
                                      )}
                                      {item.symptoms_detected && item.symptoms_detected.length > 0 && (
                                        <div className="flex flex-wrap gap-1 items-center">
                                          <span className="text-[9px] text-white/40 uppercase font-semibold mr-1">Symptoms:</span>
                                          {item.symptoms_detected.map((sym: string, sIdx: number) => (
                                            <span key={sIdx} className="text-[9px] bg-white/5 text-white/80 border border-white/5 rounded-md px-1.5 py-0.5">
                                              {sym.replace(/_/g, ' ')}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Treatment Plan */}
                            {((msg.treatment_plan && (
                              (msg.treatment_plan.home_care && msg.treatment_plan.home_care.length > 0) ||
                              (msg.treatment_plan.suggested_medicines && msg.treatment_plan.suggested_medicines.length > 0) ||
                              (msg.treatment_plan.safer_alternatives && msg.treatment_plan.safer_alternatives.length > 0)
                            )) || (msg.suggested_medicines && msg.suggested_medicines.length > 0)) && (
                              <div className="bg-slate-950/45 border border-cyan-500/10 rounded-xl p-3.5 space-y-3">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
                                  <Pill size={13} />
                                  Treatment Plan
                                </div>

                                {/* Home Care */}
                                {msg.treatment_plan?.home_care && msg.treatment_plan.home_care.length > 0 && (
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-bold text-cyan-300/80 uppercase tracking-wide">
                                      🏠 Home Care Advice
                                    </div>
                                    <ul className="space-y-1.5 !list-none !pl-0 !m-0">
                                      {msg.treatment_plan.home_care.map((tip: string, idx: number) => (
                                        <li key={idx} className="text-xs text-white/80 flex items-start gap-1.5 bg-white/[0.01] border border-white/5 rounded-lg p-2">
                                          <span className="text-cyan-400 font-bold shrink-0">•</span>
                                          <div>
                                            <HighlightedText text={tip} />
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {/* Suggested OTC Medications */}
                                {((msg.suggested_medicines && msg.suggested_medicines.length > 0) || 
                                  (msg.treatment_plan?.suggested_medicines && msg.treatment_plan.suggested_medicines.length > 0)) && (
                                  <div className="space-y-2">
                                    <div className="text-[10px] font-bold text-cyan-300/80 uppercase tracking-wide">
                                      💊 Suggested OTC Medications
                                    </div>
                                    <div className="space-y-2">
                                      {(msg.suggested_medicines || msg.treatment_plan.suggested_medicines).map((med: any, idx: number) => (
                                        <div key={idx} className="bg-white/[0.01] border border-cyan-500/10 rounded-lg p-2.5">
                                          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                                            <span className="font-semibold text-white text-xs flex items-center gap-1">
                                              <Pill size={12} className="text-cyan-400" />
                                              <HighlightedText text={med.name} />
                                            </span>
                                            {med.doctor_approval_needed && (
                                              <span className="text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full px-1.5 py-0.5">
                                                👨‍⚕️ Rx Required
                                              </span>
                                            )}
                                          </div>
                                          <div className="grid grid-cols-2 gap-2 mb-2 bg-white/[0.02] rounded-lg p-2 border border-white/5">
                                            <div>
                                              <p className="text-[9px] text-white/40 uppercase m-0">Purpose</p>
                                              <p className="text-xs text-white/80 font-medium m-0">{med.purpose || "N/A"}</p>
                                            </div>
                                            <div>
                                              <p className="text-[9px] text-white/40 uppercase m-0">Dosage</p>
                                              <p className="text-xs text-white/80 font-medium m-0">{med.dosage || "As advised"}</p>
                                            </div>
                                          </div>
                                          {med.warning && (
                                            <div className="text-[11px] text-white/70 border-t border-white/5 pt-1.5 flex items-start gap-1">
                                              <span className="text-amber-400 font-bold shrink-0">⚠️ Warning:</span>
                                              <span className="leading-relaxed">
                                                <HighlightedText text={med.warning} />
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Safer Alternatives */}
                                {msg.treatment_plan?.safer_alternatives && msg.treatment_plan.safer_alternatives.length > 0 && (
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-bold text-teal-300/85 uppercase tracking-wide">
                                      🌿 Safer Alternatives
                                    </div>
                                    <div className="space-y-1.5">
                                      {msg.treatment_plan.safer_alternatives.map((alt: any, idx: number) => (
                                        <div key={idx} className="flex items-start gap-2 bg-teal-500/5 border border-teal-500/10 rounded-lg p-2 text-xs">
                                          <span className="w-4 h-4 rounded-full bg-teal-500/20 flex items-center justify-center shrink-0 text-teal-400 text-[10px] font-bold">
                                            ✓
                                          </span>
                                          <div>
                                            <div className="font-semibold text-white mb-0.5">
                                              <HighlightedText text={alt.name} />
                                            </div>
                                            <p className="text-white/60 text-[11px] leading-relaxed m-0">
                                              <HighlightedText text={alt.reason_why} />
                                            </p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Precautions Section */}
                            {msg.precautions && msg.precautions.length > 0 && (
                              <div className="bg-slate-950/45 border border-amber-500/10 rounded-xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
                                  <Shield size={13} />
                                  Precautions & Safety
                                </div>
                                <ul className="space-y-2 !list-none !pl-0 !m-0">
                                  {msg.precautions.map((prec: any, idx: number) => {
                                    let categoryColor = "bg-white/5 text-white/70 border-white/10";
                                    const categoryLower = (prec.category || "").toLowerCase();
                                    if (categoryLower.includes("diet") || categoryLower.includes("food")) {
                                      categoryColor = "bg-green-500/20 text-green-300 border-green-500/30";
                                    } else if (categoryLower.includes("lifestyle") || categoryLower.includes("rest")) {
                                      categoryColor = "bg-indigo-500/20 text-indigo-300 border-indigo-500/30";
                                    } else if (categoryLower.includes("medicine") || categoryLower.includes("drug")) {
                                      categoryColor = "bg-cyan-500/20 text-cyan-300 border-cyan-500/30";
                                    } else if (categoryLower.includes("activity") || categoryLower.includes("exercise")) {
                                      categoryColor = "bg-rose-500/20 text-rose-300 border-rose-500/30";
                                    }

                                    return (
                                      <li key={idx} className={`rounded-xl p-3 border ${
                                        prec.important 
                                          ? "bg-amber-500/5 border-amber-500/25"
                                          : "bg-white/[0.01] border-white/5"
                                      }`}>
                                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                                          <span className={`text-[8px] font-bold uppercase tracking-wider border rounded px-1.5 py-0.5 ${categoryColor}`}>
                                            {prec.category || "General"}
                                          </span>
                                          {prec.important && (
                                            <span className="text-[8px] font-bold bg-amber-500 text-black rounded px-1 py-0.5 tracking-wider uppercase">
                                              CRITICAL
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-xs text-white/90 font-medium mb-1.5 leading-relaxed">
                                          <HighlightedText text={prec.instruction} />
                                        </div>
                                        {prec.reason_why && (
                                          <div className="text-[11px] text-white/60 bg-white/[0.02] border border-white/5 rounded-lg p-2 flex items-start gap-1.5">
                                            <Brain size={12} className="text-purple-400 shrink-0 mt-0.5" />
                                            <p className="leading-relaxed m-0">
                                              <HighlightedText text={`**Why:** ${prec.reason_why}`} />
                                            </p>
                                          </div>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>

                  {/* Follow-up Questions - Visible everywhere */}
                  {msg.follow_up_questions && msg.follow_up_questions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.follow_up_questions.map((q: string, j: number) => (
                        <button key={j}
                                onClick={() => setInput(q)}
                                className="bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 hover:border-cyan-500/30 rounded-full px-3 py-1.5 text-xs transition-all duration-200 cursor-pointer flex items-center gap-1 shadow-sm font-semibold"
                        >
                          <HelpCircle size={12} className="text-cyan-400" /> {q}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Disclaimer */}
                  {msg.disclaimer && (
                    <div className="bg-white/5 border border-white/5 rounded-xl p-3">
                      <p className="text-white/40 text-xs leading-relaxed">
                        {msg.disclaimer}
                      </p>
                      <p className="text-cyan-400 text-xs mt-2 font-medium flex items-center gap-1">
                        🏥 Please visit your nearest doctor or clinic for proper diagnosis and treatment.
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3"
            >
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-sm">
                🤖
              </div>
              <div className="bg-white/10 rounded-2xl rounded-tl-none px-5 py-4 flex items-center gap-1.5 border border-white/5">
                {[0, 1, 2].map(i => (
                  <motion.div key={i}
                    className="w-2.5 h-2.5 bg-cyan-400 rounded-full"
                    animate={{ y: [0, -6, 0] }}
                    transition={{
                      repeat: Infinity, duration: 0.8,
                      delay: i * 0.2
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-white/10 bg-slate-900/60 shrink-0">
          <div className="flex gap-3">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendMessage()}
              placeholder="Tell Dr. NEURIXA your symptoms, medicines or health concerns..."
              className="flex-1 bg-white/5 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-all duration-200"
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold rounded-xl px-5 py-3 transition-all duration-200 flex items-center gap-2 cursor-pointer shadow-glow-cyan"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-white/25 text-[10px] mt-2 text-center flex items-center justify-center gap-1">
            ⚕️ AI assistant only — not a substitute for real clinical diagnostics
          </p>
        </div>
      </div>
    </div>
  )
}
