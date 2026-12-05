"use client";

import React, { useEffect, useRef, useState } from "react";
import { BRAND, DISCIPLINE_TAGS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";
import { assetUrl } from "@/lib/assets";

interface HeroIdentityProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  disciplineProgress: number; // 0 = Hero, 1 = Discipline
  onWatchFilm: () => void;
  onSeeWork: () => void;
}

const FOCUS_LABELS = ["/ BRAND IDENTITY", "/ MOTION & FILM", "/ AI CONTENT"];

export function HeroIdentity({
  sectionRef,
  disciplineProgress,
  onWatchFilm,
  onSeeWork,
}: HeroIdentityProps) {
  const [focusIdx, setFocusIdx] = useState(0);
  const [silLightUrl, setSilLightUrl] = useState<string | null>(null);
  const [silDarkUrl, setSilDarkUrl] = useState<string | null>(null);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const processedRef = useRef(false);

  // Cycle TrueFocus bracketed label
  useEffect(() => {
    const id = window.setInterval(() => {
      setFocusIdx((i) => (i + 1) % FOCUS_LABELS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  // Extract transparent cutout silhouette from /images/hero-silhouette.jpg
  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = assetUrl("/images/hero-silhouette.jpg");
    img.onload = () => {
      const w = img.width;
      const h = img.height;
      const cLight = document.createElement("canvas");
      cLight.width = w;
      cLight.height = h;
      const ctxL = cLight.getContext("2d");

      const cDark = document.createElement("canvas");
      cDark.width = w;
      cDark.height = h;
      const ctxD = cDark.getContext("2d");

      if (!ctxL || !ctxD) return;
      ctxL.drawImage(img, 0, 0);
      const dataL = ctxL.getImageData(0, 0, w, h);
      const dataD = ctxD.createImageData(w, h);

      const pxL = dataL.data;
      const pxD = dataD.data;

      for (let i = 0; i < pxL.length; i += 4) {
        const lum = (pxL[i] + pxL[i + 1] + pxL[i + 2]) / 3;
        const alpha = lum < 36 ? 0 : Math.min(255, Math.round(((lum - 36) / 140) * 255));
        // Light silhouette (#E8E6F0)
        pxL[i] = 232;
        pxL[i + 1] = 230;
        pxL[i + 2] = 240;
        pxL[i + 3] = alpha;

        // Dark silhouette (#0B0911)
        pxD[i] = 11;
        pxD[i + 1] = 9;
        pxD[i + 2] = 17;
        pxD[i + 3] = alpha;
      }

      ctxL.putImageData(dataL, 0, 0);
      ctxD.putImageData(dataD, 0, 0);
      setSilLightUrl(cLight.toDataURL("image/png"));
      setSilDarkUrl(cDark.toDataURL("image/png"));
    };
  }, []);

  // Subtle silhouette parallax
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 18;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      setPointerOffset({ x: nx, y: ny });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Smooth phase interpolation
  const heroFade = Math.max(0, 1 - disciplineProgress * 2.1);
  const discReveal = Math.max(0, Math.min(1, (disciplineProgress - 0.32) / 0.42));
  const invertBlend = Math.max(0, Math.min(1, (disciplineProgress - 0.25) / 0.35));

  return (
    <section
      id="identity"
      ref={sectionRef}
      style={{ height: "var(--hero-run)" }}
      className="relative z-10"
      data-stage-drag="true"
    >
      <div
        className="pin sticky top-0 h-[100vh] w-full overflow-hidden flex flex-col justify-between"
        data-cursor-label={disciplineProgress < 0.35 ? "DRAG" : ""}
      >
        {/* Background light canvas transition (dark radial lives behind WebGL stage) */}
        <div
          className="absolute inset-0 pointer-events-none bg-[#EDECF1]"
          style={{ opacity: invertBlend }}
        />

        {/* Giant Discipline Background Text ("AI DESIGNER") */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden px-4"
          style={{
            opacity: discReveal,
            transform: `scale(${0.94 + discReveal * 0.06})`,
          }}
        >
          <div className="font-display font-black uppercase text-[#0B0911] text-[clamp(52px,13.6vw,250px)] leading-[0.82] tracking-[-0.045em] text-center whitespace-nowrap">
            AI DESIGNER
          </div>
        </div>

        {/* Centered Silhouette Figure */}
        <div
          className="absolute inset-x-0 bottom-0 flex items-end justify-center pointer-events-none select-none"
          style={{
            transform: `translate3d(${pointerOffset.x}px, ${pointerOffset.y * 0.4}px, 0) scale(${
              1 + disciplineProgress * 0.14
            })`,
          }}
        >
          <div className="relative h-[86vh] md:h-[90vh] aspect-[3/4] flex items-end justify-center">
            {silLightUrl && (
              <img
                src={silLightUrl}
                alt=""
                className="w-full h-full object-contain object-bottom"
                style={{ opacity: 1 - invertBlend }}
              />
            )}
            {silDarkUrl && (
              <img
                src={silDarkUrl}
                alt=""
                className="absolute inset-0 w-full h-full object-contain object-bottom"
                style={{ opacity: invertBlend }}
              />
            )}
          </div>
        </div>

        {/* Hero Typography Overlay with Dynamic Mix-Blend Difference Masking — Screenshot 1 */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none mix-blend-difference px-6"
          style={{
            opacity: heroFade < 0.99 ? heroFade : undefined,
            transform: `translateY(${-disciplineProgress * 45}px)`,
          }}
        >
          <div className="relative inline-flex flex-col items-start px-3 md:px-5 py-2 md:py-3">
            {/* 4 Corner Brackets framing the Name Block */}
            <span className="hidden md:block absolute top-6 left-0 w-3.5 h-3.5 border-t border-l border-white/45" />
            <span className="hidden md:block absolute top-6 right-0 w-3.5 h-3.5 border-t border-r border-white/45" />
            <span className="hidden md:block absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-white/45" />
            <span className="hidden md:block absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-white/45" />

            <div className="font-display font-black uppercase text-white text-[clamp(18px,2.4vw,44px)] leading-none tracking-[-0.02em] mb-1">
              I’M
            </div>
            <h1 className="font-display font-black uppercase text-white text-[17.5vw] md:text-[9.8vw] leading-[0.86] tracking-[-0.03em] m-0 md:whitespace-nowrap">
              {BRAND.fullName}
            </h1>
            <div className="hidden md:block font-mono text-[10px] tracking-[0.14em] text-white/60 mt-3">
              [ 02 / {BRAND.fullName} ]
            </div>
          </div>
        </div>

        {/* Bottom-left Intro statement as direct mix-blend-difference child of .pin so it inverts cleanly over silhouette */}
        <div
          className="absolute left-[var(--m)] right-[var(--m)] md:right-auto bottom-[calc(var(--frame)+124px)] md:bottom-[calc(var(--frame)+56px)] z-20 pointer-events-none select-none mix-blend-difference"
          style={{
            opacity: heroFade < 0.99 ? heroFade : undefined,
          }}
        >
          <p className="hero-intro font-display font-medium text-[clamp(18px,1.55vw,30px)] leading-[1.2] tracking-[-0.02em] max-w-[24ch] text-white m-0">
            I design brands, films and content with human taste, at AI speed.
          </p>
        </div>

        {/* Hero Foreground UI (.hero-ui) */}
        <div
          className="hero-ui relative z-20 h-full w-full flex flex-col justify-between px-[var(--m)] pt-[calc(var(--frame)+78px)] pb-[calc(var(--frame)+56px)] pointer-events-none"
          style={{
            opacity: heroFade < 0.99 ? heroFade : undefined,
            pointerEvents: heroFade > 0.25 ? "auto" : "none",
          }}
        >
          {/* Top-left cycling TrueFocus discipline list */}
          <div className="hero-sub flex flex-col items-start gap-1.5 pointer-events-none">
            {FOCUS_LABELS.map((label, idx) => {
              const active = idx === focusIdx;
              return (
                <div
                  key={label}
                  className={`relative px-2 py-0.5 font-mono text-[length:var(--t-label)] tracking-[0.1em] uppercase transition-all duration-300 ${
                    active ? "text-[#EDECF1]" : "text-[#A4A2A9]/65 blur-[0.6px]"
                  }`}
                >
                  {active && (
                    <span className="tf-frame absolute inset-0 pointer-events-none">
                      <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-[#B4A1FB]" />
                      <span className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-[#B4A1FB]" />
                      <span className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-[#B4A1FB]" />
                      <span className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-[#B4A1FB]" />
                    </span>
                  )}
                  {label}
                </div>
              );
            })}
          </div>

          {/* Bottom Row: Spacer left, Scroll cue center, CTAs right */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="hidden md:block w-[24ch]" aria-hidden="true" />

            {/* Center vertical scroll cue */}
            <div className="hero-scroll hidden md:flex flex-col items-center gap-2 pb-1">
              <div className="scroll-cue-line" />
            </div>

            {/* Right CTAs */}
            <div className="hero-ctas grid grid-cols-2 md:flex items-center gap-2.5 md:gap-3 pointer-events-auto">
              <button
                type="button"
                className="btn--solid whitespace-nowrap h-[46px] md:h-auto px-3 md:px-[22px] text-[10.5px] md:text-[length:var(--t-label)] shadow-[0_0_0_1px_#0B0911] md:shadow-none"
                onClick={() => {
                  soundEngine.playTick(580, 0.04);
                  onSeeWork();
                }}
              >
                <span>SEE THE WORK ↓</span>
              </button>
              <button
                type="button"
                className="btn--ghost whitespace-nowrap h-[46px] md:h-auto px-3 md:px-[22px] text-[10.5px] md:text-[length:var(--t-label)]"
                onClick={() => {
                  soundEngine.playTick(680, 0.04);
                  onWatchFilm();
                }}
              >
                <span>▶ WATCH THE FILM</span>
              </button>
            </div>
          </div>
        </div>

        {/* Discipline Foreground Copy (.discipline) — 03 / 08 — DISCIPLINE */}
        <div
          id="discipline"
          className="discipline absolute inset-0 z-20 flex flex-col justify-between px-[var(--m)] pt-[calc(var(--frame)+84px)] pb-[calc(var(--frame)+68px)] pointer-events-none"
          style={{ opacity: discReveal }}
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            {/* Top-left lede */}
            <div className="max-w-[16ch]">
              <div className="mono text-[#0B0911]/60 mb-3">03 / DISCIPLINE</div>
              <p className="discipline-lede font-display font-bold text-[#0B0911] text-[clamp(22px,2.2vw,40px)] leading-[1.04] tracking-[-0.025em] m-0">
                Designed by eye. Scaled with AI.
              </p>
            </div>

            {/* Top-right discipline tags with scroll-filled lavender checkboxes */}
            <div className="discipline-tags flex flex-wrap md:flex-col md:items-end gap-2 md:gap-2.5">
              {DISCIPLINE_TAGS.map((tag, idx) => {
                const threshold = 0.35 + idx * 0.1;
                const filled = disciplineProgress >= threshold;
                return (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-2.5 px-2.5 py-1 md:p-0 bg-[#EDECF1] md:bg-transparent border border-[#0B0911]/20 md:border-0 font-mono text-[10px] md:text-[length:var(--t-label)] text-[#0B0911] tracking-[0.1em] uppercase"
                  >
                    <span>{tag}</span>
                    <span
                      className="inline-block w-[0.55em] h-[0.55em] border border-[#0B0911] transition-colors duration-300"
                      style={{
                        backgroundColor: filled ? "#B4A1FB" : "transparent",
                        borderColor: filled ? "#0B0911" : "rgba(11, 9, 17, 0.45)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
