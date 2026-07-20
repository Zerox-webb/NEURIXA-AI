"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let isMovingTimeout: NodeJS.Timeout;

    // Track mouse coordinates
    const onMouseMove = (e: MouseEvent) => {
      const { clientX: x, clientY: y } = e;

      // Position the dot instantly
      gsap.to(dot, { x, y, duration: 0.1, ease: "power2.out" });
      // Position the trailing ring with a slight delay
      gsap.to(ring, { x, y, duration: 0.35, ease: "power2.out" });

      // Dynamic Traversal: Mark body as actively traversing
      document.body.classList.add("is-traversing");
      clearTimeout(isMovingTimeout);
      isMovingTimeout = setTimeout(() => {
        document.body.classList.remove("is-traversing");
      }, 500); // Debounced 500ms ensures zero rapid state switching
    };

    // Track hover states for interactive targets
    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "BUTTON" ||
        target.tagName === "A" ||
        target.closest("button") ||
        target.closest("a") ||
        target.closest(".bento-card") ||
        target.closest(".glass-panel") ||
        target.closest(".cursor-pointer")
      ) {
        setIsHovered(true);
      } else {
        setIsHovered(false);
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseover", onMouseOver);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
      clearTimeout(isMovingTimeout);
    };
  }, []);

  return (
    <>
      {/* Active center dot */}
      <div
        ref={dotRef}
        className="custom-cursor-dot fixed top-0 left-0 w-2 h-2 -ml-1 -mt-1 rounded-full z-[9999] pointer-events-none transition-transform duration-200 ease-out hidden md:block"
        style={{ transform: "translate3d(-100px, -100px, 0)" }}
      />
      {/* Trailing neon glow ring */}
      <div
        ref={ringRef}
        className={`custom-cursor-ring fixed top-0 left-0 rounded-full z-[9998] pointer-events-none transition-all duration-300 ease-out hidden md:block ${
          isHovered ? "is-hovered" : ""
        }`}
        style={{ transform: "translate3d(-100px, -100px, 0)" }}
      />
    </>
  );
}
