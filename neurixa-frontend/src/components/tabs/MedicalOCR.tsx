"use client"
import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Upload, FileText, Pill, ShieldAlert, ArrowRight, Eye, RefreshCw, AlertCircle, ArrowUpRight } from "lucide-react"
import axios, { getErrorMessage } from "@/lib/axios"
import { useSession } from "@/hooks/useSession"
import toast from "react-hot-toast"

interface MedicalOCRProps {
  onSwitchTab?: (tabId: string) => void;
}

export default function MedicalOCR({ onSwitchTab }: MedicalOCRProps) {
  const [file, setFile] = useState<File | null>(null)
  const { language, setLanguage, addDrug, addSymptom, addUploadedFile } = useSession()
  const [loading, setLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [result, setResult] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      setFile(droppedFile)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  const handleProcess = async () => {
    if (!file) return

    setLoading(true)
    setResult(null)
    setUploadProgress(10)

    try {
      const formData = new FormData()
      formData.append("file", file)

      // Upload file with correct multipart/form-data content type
      const uploadRes = await axios.post("/input/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })

      setUploadProgress(50)

      const filePath = uploadRes.data.file_path

      // Run OCR extract
      const { data } = await axios.post("/ocr/extract", {
        file_path: filePath,
        language
      })

      setUploadProgress(100)
      setResult(data)
      addUploadedFile({
        name: file.name,
        type: file.type,
        size: file.size
      })
      toast.success("Document analyzed successfully.")
    } catch (err: any) {
      const msg = getErrorMessage(err, "OCR processing failed. Please try again.")
      toast.error(msg)
      setUploadProgress(0)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setResult(null)
    setUploadProgress(0)
  }

  const handleSendToInteraction = () => {
    if (result?.detected_drugs?.length > 0) {
      result.detected_drugs.forEach((drug: string) => addDrug(drug))
      toast.success(`Sent ${result.detected_drugs.length} medicines to Drug Interaction check.`)
      if (onSwitchTab) onSwitchTab("interaction")
    }
  }

  const handleSendToDisease = () => {
    if (result?.diagnoses?.length > 0) {
      result.diagnoses.forEach((diag: string) => addSymptom(diag))
      toast.success(`Sent ${result.diagnoses.length} terms to Disease Prediction.`)
      if (onSwitchTab) onSwitchTab("disease")
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Input Pane */}
      <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-white/10 bg-slate-950/40 backdrop-blur-xl space-y-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="text-cyan-400" size={24} />
            <h2 className="text-xl font-bold text-white font-heading">Medical OCR</h2>
          </div>

          <p className="text-white/50 text-xs leading-relaxed">
            Upload prescription scans, lab reports, or health records (PDF, PNG, JPG). We use optical recognition to read and explain them.
          </p>

          {/* Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white/10 hover:border-cyan-500/30 bg-white/2 hover:bg-white/5 rounded-2xl p-8 text-center cursor-pointer transition-all duration-200"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*,application/pdf"
              className="hidden"
            />
            <Upload className="text-white/30 mx-auto mb-3" size={32} />
            <p className="text-white text-xs font-semibold">
              {file ? file.name : "Drag & drop file here or click to browse"}
            </p>
            <p className="text-white/30 text-[10px] mt-1">
              Supports PDF, PNG, JPG up to 10MB
            </p>
          </div>

          {/* Thumbnail Preview */}
          {file && (
            <div className="mt-3 relative w-full h-32 rounded-xl overflow-hidden border border-white/10 bg-slate-900 flex items-center justify-center">
              {file.type.startsWith("image/") ? (
                <img src={URL.createObjectURL(file)} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-white/50 p-2">
                  <FileText size={28} />
                  <span className="text-xs truncate max-w-[200px] font-mono">{file.name}</span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">Target Explanation Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-500/50 transition-all"
            >
              <option value="en" className="bg-slate-950">English</option>
              <option value="hi" className="bg-slate-950">Hindi (हिंदी)</option>
              <option value="pa" className="bg-slate-950">Punjabi (ਪੰਜਾਬੀ)</option>
              <option value="ta" className="bg-slate-950">Tamil (தமிழ்)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {file && (
            <button
              onClick={handleProcess}
              disabled={loading}
              className="w-full py-4 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 cursor-pointer shadow-glow-cyan transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Extracting Text..." : "Process Document"}
              <ArrowRight size={16} />
            </button>
          )}

          {result && (
            <button
              onClick={handleReset}
              className="w-full py-3 rounded-xl text-xs font-semibold bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw size={12} /> Upload Another File
            </button>
          )}
        </div>
      </div>

      {/* Right Result Pane */}
      <div className="lg:col-span-2 space-y-6">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <div className="h-full min-h-[40vh] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-white/2">
              <Eye className="text-white/20 mb-4 animate-pulse" size={48} />
              <p className="text-white/60 font-medium">Ready for document scanner</p>
              <p className="text-white/40 text-xs mt-1 max-w-sm">
                Upload a medical prescription or clinical scan on the left and run analysis.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[40vh] rounded-3xl border border-white/5 bg-white/2 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-4" />
              <p className="text-white font-medium">Processing optical recognition...</p>
              <div className="w-48 bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5 mt-2">
                <div className="bg-cyan-500 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
              </div>
              <p className="text-white/40 text-xs mt-2">
                {uploadProgress < 50 ? "Uploading file..." : "Extracting language parameters..."}
              </p>
            </div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Doctor OCR Summary */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 flex items-start gap-4">
                <AlertCircle className="text-cyan-400 w-6 h-6 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-[10px] text-white/50 uppercase tracking-wider block font-bold">Dr. NEURIXA Analysis</span>
                  <p className="text-white font-medium text-sm leading-relaxed whitespace-pre-wrap">
                    {result.summary}
                  </p>
                </div>
              </div>

              {/* Detected Entities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Detected Drugs */}
                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="text-green-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Pill size={16} /> Detected Medicines
                    </p>
                    {result.detected_drugs?.length > 0 && onSwitchTab && (
                      <button
                        onClick={handleSendToInteraction}
                        className="text-[10px] font-bold text-green-400 hover:text-green-300 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        Send to Matrix <ArrowUpRight size={10} />
                      </button>
                    )}
                  </div>
                  {result.detected_drugs?.length === 0 ? (
                    <p className="text-white/30 text-xs italic">No medicines identified.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {result.detected_drugs.map((drug: string, idx: number) => (
                        <span key={idx} className="bg-green-500/10 border border-green-500/20 text-green-300 text-xs px-2.5 py-1 rounded-full font-medium">
                          {drug}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Detected Diagnoses */}
                <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <FileText size={16} /> Diagnostic Terms
                    </p>
                    {result.diagnoses?.length > 0 && onSwitchTab && (
                      <button
                        onClick={handleSendToDisease}
                        className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        Send to Predictions <ArrowUpRight size={10} />
                      </button>
                    )}
                  </div>
                  {result.diagnoses?.length === 0 ? (
                    <p className="text-white/30 text-xs italic">No conditions identified.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {result.diagnoses.map((diag: string, idx: number) => (
                        <span key={idx} className="bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs px-2.5 py-1 rounded-full font-medium">
                          {diag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Raw text */}
              <div className="glass-panel p-5 rounded-2xl border border-white/10 bg-white/5 space-y-2">
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider">Raw Extracted Text</label>
                <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl max-h-[40vh] overflow-y-auto text-white/60 text-xs font-mono leading-relaxed">
                  {result.extracted_text}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
