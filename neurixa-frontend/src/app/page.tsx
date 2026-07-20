"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Brain,
  Shield,
  Activity,
  FileText,
  Search,
  Globe,
  ArrowRight,
  TrendingUp,
  Cpu,
  CheckCircle,
  Menu,
  X,
  Sun,
  Moon
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);


export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const bentoRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();

  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDark = document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  useEffect(() => {
    // 1. Stagger entrance for Hero Content
    const heroTl = gsap.timeline();
    heroTl.fromTo(
      ".hero-stagger",
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 1, stagger: 0.15, ease: "power3.out" }
    );

    // 2. Bento cards reveal on scroll
    gsap.fromTo(
      ".bento-card",
      { opacity: 0, y: 50, scale: 0.95 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        stagger: 0.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: bentoRef.current,
          start: "top 75%",
          toggleActions: "play none none none",
        },
      }
    );

    // 3. Timeline progression animations
    const steps = gsap.utils.toArray(".timeline-step");
    steps.forEach((step: any, idx: number) => {
      gsap.fromTo(
        step,
        { opacity: 0, x: idx % 2 === 0 ? -40 : 40 },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: step,
            start: "top 80%",
            toggleActions: "play none none none",
          },
        }
      );
    });

    // 4. Antigravity Mouse-Follow 3D Parallax Animation & Glowing Sphere Expansion
    let resetTimeout: NodeJS.Timeout;

    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const xPos = (clientX / window.innerWidth - 0.5) * 35; // Max 35px translation
      const yPos = (clientY / window.innerHeight - 0.5) * 35;

      // Gently drift, scale up, and brighten the background glowing spheres when traversing!
      gsap.to(".sphere-cyan", { x: -xPos * 0.8, y: -yPos * 0.8, scale: 1.15, opacity: 0.9, duration: 2.4, ease: "power3.out" });
      gsap.to(".sphere-rose", { x: -xPos * 0.5, y: -yPos * 0.5, scale: 1.15, opacity: 0.9, duration: 2.4, ease: "power3.out" });
      gsap.to(".sphere-purple", { x: -xPos * 1.2, y: -yPos * 1.2, scale: 1.15, opacity: 0.9, duration: 2.4, ease: "power3.out" });

      // Gently float the hero elements in 3D perspective based on mouse position
      gsap.to(".hero-float", {
        x: xPos * 0.4,
        y: yPos * 0.4,
        rotateX: -yPos * 0.12,
        rotateY: xPos * 0.12,
        duration: 1.8,
        ease: "power3.out"
      });

      // Smoothly restore glowing spheres to standard rest states once mouse traversing stops
      clearTimeout(resetTimeout);
      resetTimeout = setTimeout(() => {
        gsap.to(".sphere-cyan", { scale: 1.0, opacity: 0.6, duration: 3.2, ease: "power3.out" });
        gsap.to(".sphere-rose", { scale: 1.0, opacity: 0.6, duration: 3.2, ease: "power3.out" });
        gsap.to(".sphere-purple", { scale: 1.0, opacity: 0.6, duration: 3.2, ease: "power3.out" });
      }, 400);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      clearTimeout(resetTimeout);
    };
  }, []);

  const featureCards = [
    {
      title: "Disease Prediction",
      desc: "Deep diagnosis prediction using symptom patterns matched to ICD-10 medical records.",
      icon: Brain,
      badge: "AI Prediction",
      colorClass: "text-accent-cyan",
      bgClass: "bg-accent-cyan/10 border-accent-cyan/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(0,212,255,0.25)] hover:border-accent-cyan/40",
    },
    {
      title: "Drug Interaction Analysis",
      desc: "Simultaneous compound evaluation matching contraindications across multi-drug profiles.",
      icon: Shield,
      badge: "Clinical Safety",
      colorClass: "text-accent-purple",
      bgClass: "bg-accent-purple/10 border-accent-purple/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(124,58,237,0.25)] hover:border-accent-purple/40",
    },
    {
      title: "Clinical Symptom Classifier",
      desc: "Predictive neural engines matching patient symptom matrices to verified disease models.",
      icon: Activity,
      badge: "Disease Classifier",
      colorClass: "text-emerald-400",
      bgClass: "bg-emerald-500/10 border-emerald-500/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(16,185,129,0.25)] hover:border-emerald-500/40",
    },
    {
      title: "OCR Medical Report Reading",
      desc: "Fast OCR parser extracting dense text from medical logs, prescriptions and scan results.",
      icon: FileText,
      badge: "Smart OCR",
      colorClass: "text-amber-400",
      bgClass: "bg-amber-500/10 border-amber-500/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(245,158,11,0.25)] hover:border-amber-500/40",
    },
    {
      title: "LLM Recommendations",
      desc: "Actionable summaries explaining clinical matrix predictions in structured patient terms.",
      icon: Search,
      badge: "Expert Agent",
      colorClass: "text-rose-400",
      bgClass: "bg-rose-500/10 border-rose-500/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(244,63,94,0.25)] hover:border-rose-500/40",
    },
    {
      title: "Multilingual Output",
      desc: "On-the-fly localizations of safety alerts, predictions and medicine sheets into 4 major dialects.",
      icon: Globe,
      badge: "Universal Access",
      colorClass: "text-cyan-400",
      bgClass: "bg-cyan-500/10 border-cyan-500/20",
      glowClass: "hover:shadow-[0_0_25px_rgba(34,211,238,0.25)] hover:border-cyan-500/40",
    },
  ];

  const pipelineStages = [
    { label: "Receiving Input", desc: "Consolidating symptom lists, prescription records, and uploaded scans." },
    { label: "OCR & Image Processing", desc: "Running document parser to digitize PDFs, scripts and radiography images." },
    { label: "Data Processing & Normalization", desc: "Structuring clinical keywords, clean spelling, and standardized terminology." },
    { label: "AI/ML Disease Analysis", desc: "Running predictive models on symptom matrices to identify conditions." },
    { label: "Medicine Detection", desc: "Cataloging prescription chemical compositions and generic formulas." },
    { label: "Multi-Drug Interaction Analysis", desc: "Cross-referencing drug-to-drug safety vectors to uncover overlapping risks." },
    { label: "RAG Knowledge Retrieval", desc: "Retrieving verified drug datasheets and peer-reviewed journals." },
    { label: "LLM Analysis & Reasoning", desc: "Processing combined diagnostics to form accessible clinical narratives." },
    { label: "Safety Alert Check", desc: "Scans alerts database for severe compound conflicts and clinical red-lines." },
    { label: "Disclaimer Generation", desc: "Contextualizing statements stating clear boundaries for patient review." },
    { label: "Final Output Assembly", desc: "Organizing disease models, warnings, and schedules into structured reports." },
    { label: "Translation Ready", desc: "Translating full diagnosis fields into patient-preferred local dialects." },
    { label: "Complete ✓", desc: "Session report signed, compiled, and securely served to dashboard." },
  ];

  return (
    <div ref={containerRef} className="relative w-full min-h-screen bg-transparent overflow-x-hidden select-none">

      {/* Vibrant Background Glowing Spheres */}
      <div className="sphere-cyan absolute top-[-100px] left-1/4 w-[500px] h-[500px] bg-accent-cyan/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="sphere-rose absolute top-[30vh] right-[10%] w-[450px] h-[450px] bg-rose-500/10 blur-[140px] rounded-full pointer-events-none" />
      <div className="sphere-purple absolute bottom-[20vh] left-[15%] w-[600px] h-[600px] bg-accent-purple/10 blur-[150px] rounded-full pointer-events-none" />

      {/* --- TOP NAVBAR --- */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-bg-void/80 backdrop-blur-md border-b border-glass-border">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-accent-cyan to-accent-purple flex items-center justify-center shadow-glow-cyan">
              <span className="font-heading font-bold text-xl text-bg-void">N</span>
            </div>
            <div>
              <span className="font-heading font-bold text-xl tracking-tight text-white block">NEURIXA</span>
              <span className="text-[10px] text-accent-cyan tracking-wider font-semibold uppercase block -mt-1">
                Medical AI
              </span>
            </div>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-6">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle visual theme"
              className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] border border-glass-border bg-white/[0.01] hover:border-glass-border-hover transition-all cursor-pointer flex items-center justify-center shrink-0"
            >
              {theme === "dark" ? (
                <Sun size={18} className="text-amber-400 animate-spin-slow" />
              ) : (
                <Moon size={18} className="text-accent-purple" />
              )}
            </button>

            <Link
              href="/login"
              className="text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-white text-bg-void hover:bg-accent-cyan hover:shadow-glow-cyan transition-all cursor-pointer"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Menu Icon */}
          <button
            className="md:hidden text-slate-300 hover:text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-20 left-0 w-full bg-bg-void/95 border-b border-glass-border flex flex-col p-6 gap-4 animate-fade-in">
            {/* Mobile Theme Toggle Row */}
            <div className="flex items-center justify-between py-2 border-b border-glass-border">
              <span className="text-sm text-slate-400 font-medium">Visual Theme</span>
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] border border-glass-border bg-white/[0.01] transition-all cursor-pointer flex items-center justify-center shrink-0"
              >
                {theme === "dark" ? (
                  <Sun size={18} className="text-amber-400" />
                ) : (
                  <Moon size={18} className="text-accent-purple" />
                )}
              </button>
            </div>

            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 text-slate-300 hover:text-white font-medium border-b border-glass-border"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 rounded-xl bg-white text-bg-void font-bold hover:bg-accent-cyan transition-all"
            >
              Get Started
            </Link>
          </div>
        )}
      </nav>

      {/* --- HERO SECTION --- */}
      <section
        ref={heroRef}
        style={{ perspective: "1000px" }}
        className="relative min-h-screen flex flex-col justify-center items-center px-6 pt-32 pb-20 max-w-7xl mx-auto text-center"
      >
        <div className="hero-float flex flex-col items-center justify-center w-full">
          <div className="hero-stagger mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent-cyan/10 border border-accent-cyan/20">
            <Cpu size={14} className="text-accent-cyan animate-pulse" />
            <span className="text-xs font-semibold tracking-wider text-accent-cyan uppercase">
              NEURIXA CORE v2.0 Live
            </span>
          </div>

          <h1 className="hero-stagger text-5xl md:text-8xl font-heading font-bold text-white tracking-tight leading-none mb-6">
            NEURIXA AI
          </h1>
          
          <p className="hero-stagger text-gradient-cyan-purple font-heading font-extrabold text-xl md:text-3xl tracking-widest uppercase mb-8 max-w-4xl">
            SMARTER PREDICTIONS. SAFER TREATMENTS.
          </p>

          <p className="hero-stagger text-base md:text-xl text-slate-400 max-w-2xl mb-12 leading-relaxed font-light">
            An advanced medical reasoning companion designed to parse symptoms, cross-examine multi-drug safety, decrypt scans, and stream patient-centered clinical guides.
          </p>

          <div className="hero-stagger flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold btn-primary-gradient flex items-center justify-center gap-2 cursor-pointer"
            >
              Start Diagnosis <ArrowRight size={18} />
            </Link>
            <a
              href="#timeline"
              className="w-full sm:w-auto px-8 py-4 rounded-xl font-semibold bg-white/5 border border-glass-border hover:bg-white/10 hover:border-glass-border-hover transition-all text-white flex items-center justify-center gap-2"
            >
              Clinical Pipeline
            </a>
          </div>

          {/* Dynamic Metric Sparks */}
          <div className="hero-stagger mt-24 grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-5xl border-y border-glass-border py-8 bg-white/[0.01] backdrop-blur-sm rounded-3xl px-6">
            <div>
              <p className="text-3xl md:text-4xl font-heading font-bold text-accent-cyan">94.8%</p>
              <p className="text-xs uppercase tracking-widest text-slate-400 mt-1">Diagnosis Precision</p>
            </div>
            <div>
              <p className="text-3xl md:text-4xl font-heading font-bold text-accent-purple">2.4M+</p>
              <p className="text-xs uppercase tracking-widest text-slate-400 mt-1">Interaction Maps</p>
            </div>
            <div>
              <p className="text-3xl md:text-4xl font-heading font-bold text-white">4 Dialects</p>
              <p className="text-xs uppercase tracking-widest text-slate-400 mt-1">Fully Supported</p>
            </div>
            <div>
              <p className="text-3xl md:text-4xl font-heading font-bold text-emerald-400">&lt; 3s</p>
              <p className="text-xs uppercase tracking-widest text-slate-400 mt-1">Response Latency</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- FEATURE BENTO GRID --- */}
      <section ref={bentoRef} className="optimize-rendering py-24 px-6 max-w-7xl mx-auto border-t border-glass-border/30">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-4">
            Advanced Clinical Capabilities
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Explore the multi-layered neural diagnostic modules acting in unison.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featureCards.map((feat, idx) => (
            <div
              key={idx}
              className={`bento-card glass-panel glass-panel-hover p-8 rounded-3xl flex flex-col justify-between h-[280px] transition-all duration-300 ${feat.glowClass}`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${feat.colorClass} ${feat.bgClass}`}>
                  <feat.icon size={24} />
                </div>
                <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${feat.bgClass} ${feat.colorClass}`}>
                  {feat.badge}
                </span>
              </div>
              <div>
                <h3 className="text-xl font-heading font-bold text-white mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed font-light">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- HOW IT WORKS 13-STEP TIMELINE --- */}
      <section
        id="timeline"
        ref={timelineRef}
        className="optimize-rendering py-24 px-6 max-w-4xl mx-auto border-t border-glass-border/30"
      >
        <div className="text-center mb-20">
          <span className="text-xs tracking-widest uppercase text-accent-cyan font-bold block mb-2">
            Automated Diagnosis
          </span>
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-4">
            The 13-Stage AI Pipeline
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            From raw input, through compound checks, to instant patient localizations.
          </p>
        </div>

        {/* Timeline body */}
        <div className="relative border-l border-glass-border pl-6 md:pl-10 ml-4 md:ml-8 space-y-12">
          {pipelineStages.map((stage, idx) => (
            <div
              key={idx}
              className="timeline-step relative group transition-all"
            >
              {/* Timeline marker node */}
              <div className="absolute -left-[31px] md:-left-[47px] top-1.5 w-4 h-4 rounded-full bg-bg-void border-2 border-accent-cyan flex items-center justify-center group-hover:bg-accent-cyan transition-all group-hover:shadow-glow-cyan">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-cyan group-hover:bg-bg-void" />
              </div>

              {/* Card Container */}
              <div className="glass-panel p-6 rounded-2xl group-hover:border-accent-cyan/30 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <h3 className="font-heading font-bold text-white text-lg flex items-center gap-3">
                    <span className="text-xs text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/20 px-2 py-0.5 rounded font-mono">
                      Stage {idx + 1}
                    </span>
                    {stage.label}
                  </h3>
                  <CheckCircle size={16} className="text-accent-cyan/60 group-hover:text-accent-cyan transition-colors" />
                </div>
                <p className="text-sm text-slate-400 font-light leading-relaxed">
                  {stage.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- CTA FOOTER DISCLAIMER --- */}
      <footer className="border-t border-glass-border bg-glass py-16 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent-cyan to-accent-purple flex items-center justify-center font-heading font-bold text-bg-void">
              N
            </div>
            <span className="font-heading font-bold text-white text-lg">NEURIXA AI</span>
          </div>

          <div className="flex gap-6 text-sm text-slate-400">
            <Link href="/login" className="hover:text-white transition-colors cursor-pointer">Sign In</Link>
            <Link href="/register" className="hover:text-white transition-colors cursor-pointer">Register</Link>
            <a href="mailto:support@neurixa.ai" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>

        <div className="max-w-6xl mx-auto border-t border-glass-border/30 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p className="text-center md:text-left max-w-xl">
            Disclaimer: NEURIXA AI is an analytical prediction framework and does not substitute professional medical services, diagnostics or treatment. Emergency services: 112.
          </p>
          <p>© 2026 NEURIXA AI. Smarter Predictions. Safer Treatments.</p>
        </div>
      </footer>
    </div>
  );
}
