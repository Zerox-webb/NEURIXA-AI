"use client";

import { useEffect, useRef } from "react";

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }> = [];

    let resizeTimeout: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        initParticles();
      }, 150);
    };

    const initParticles = () => {
      particles = [];
      const count = Math.min(Math.floor(window.innerWidth / 12), 120);
      for (let i = 0; i < count; i++) {
        const colorVal = Math.random();
        let color = "rgba(0, 212, 255, 0.25)"; // Cyan
        if (colorVal > 0.66) color = "rgba(124, 58, 237, 0.25)"; // Purple
        else if (colorVal > 0.33) color = "rgba(244, 63, 94, 0.25)"; // Rose

        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.22, // Halved for ultra-slow majestic weightless drift
          vy: (Math.random() - 0.5) * 0.22, // Halved for ultra-slow majestic weightless drift
          radius: Math.random() * 2.5 + 1,
          color,
        });
      }
    };

    let mouse = { x: -1000, y: -1000 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseClick = (e: MouseEvent) => {
      const clickX = e.clientX;
      const clickY = e.clientY;
      // Spawn 12 explosive floating colorful particles!
      for (let k = 0; k < 12; k++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1.4 + 0.6; // Slow-motion fluid explosions
        const colorVal = Math.random();
        let color = "rgba(0, 212, 255, 0.6)"; // High opacity Cyan
        if (colorVal > 0.66) color = "rgba(124, 58, 237, 0.6)"; // High opacity Purple
        else if (colorVal > 0.33) color = "rgba(244, 63, 94, 0.6)"; // High opacity Rose

        particles.push({
          x: clickX,
          y: clickY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 3 + 1.5,
          color,
        });
      }
      // Keep particle limit under 200 to maintain perfect 60fps performance
      if (particles.length > 200) {
        particles.splice(0, particles.length - 200);
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleMouseClick);
    
    // Initial sync resize
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Radial glow gradient matching mouse
      if (mouse.x > -1000) {
        const glow = ctx.createRadialGradient(mouse.x, mouse.y, 50, mouse.x, mouse.y, 300);
        glow.addColorStop(0, "rgba(0, 212, 255, 0.05)");
        glow.addColorStop(1, "rgba(2, 8, 23, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        // Bounce borders
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        // Attract lightly to mouse
        if (mouse.x > -1000) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 180) {
            p.x += (dx / dist) * 0.12; // Slower organic pull
            p.y += (dy / dist) * 0.12; // Slower organic pull
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      });

      // Draw connection lines with gorgeous solid styling (avoiding linear gradient creation bottleneck)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            
            // Faded connection thread using first particle's color signature
            ctx.strokeStyle = particles[i].color.replace("0.25", "0.08").replace("0.6", "0.15");
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleMouseClick);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none w-full h-full" />;
}
