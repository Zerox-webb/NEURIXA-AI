"use client";

import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, File, Image as ImageIcon, X, Check } from "lucide-react";
import toast from "react-hot-toast";

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void;
  onFileClear: () => void;
}

export default function FileUploadZone({ onFileSelect, onFileClear }: FileUploadZoneProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setSelectedFile(file);
        onFileSelect(file);
        toast.success(`Loaded file: ${file.name}`);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxFiles: 1,
  });

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    onFileClear();
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <UploadCloud size={16} className="text-accent-cyan" />
          Clinical Reports & Documents
        </label>
        <span className="text-xs text-slate-500 font-light mt-0.5 block">
          Upload prescriptions, clinical logs, lab results, or medical PDF files to analyze with OCR.
        </span>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[160px] relative ${
          isDragActive
            ? "border-accent-cyan bg-accent-cyan/5"
            : selectedFile
            ? "border-emerald-500/50 bg-emerald-500/[0.02]"
            : "border-glass-border hover:border-slate-500 bg-white/[0.01] hover:bg-white/[0.03]"
        }`}
      >
        <input {...getInputProps()} />

        {selectedFile ? (
          <div className="space-y-3 flex flex-col items-center animate-fade-in w-full">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              {selectedFile.type.includes("image") ? <ImageIcon size={22} /> : <File size={22} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-white max-w-xs truncate mx-auto">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500 mt-1 font-mono">
                {formatSize(selectedFile.size)} • {selectedFile.type.split("/")[1]?.toUpperCase() || "File"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/5 border border-glass-border text-slate-300 hover:bg-severe hover:text-white hover:border-severe transition-all inline-flex items-center gap-1.5 cursor-pointer mt-2"
            >
              <X size={12} /> Remove file
            </button>
          </div>
        ) : (
          <div className="space-y-3 flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-glass-border flex items-center justify-center text-slate-400">
              <UploadCloud size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-200">
                {isDragActive ? "Drop the file here" : "Drag & drop clinical files here"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports PDF, JPEG, and PNG (Max 5MB)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
