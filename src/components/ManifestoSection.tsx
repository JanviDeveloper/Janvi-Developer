"use client";

import React, { useEffect, useRef, useState } from "react";
import { BRAND, MANIFESTO_TOOLS } from "@/data/portfolio";

export function ManifestoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = rect.height - window.innerHeight;
        if (scrollable > 0) {
          const next = Math.max(0, Math.min(1, -rect.top / scrollable));
          setP(next);
        }
      }
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Determine active beat (0..4)
  const beat =
    p < 0.21 ? 0 : p < 0.4 ? 1 : p < 0.56 ? 2 : p < 0.76 ? 3 : 4;

  // Beat 02 drag marquee progress
  const dragP = Math.max(0, Math.min(1, (p - 0.22) / 0.14));
  // Beat 03 strikethrough progress
  const strikeP = Math.max(0, Math.min(1, (p - 0.43) / 0.08));
  const aiHighlight = p >= 0.49 && p < 0.56;
  // Beat 04 autofocus progress
  const afP = Math.max(0, Math.min(1, (p - 0.62) / 0.1));
  // Beat 05 circle clip inversion & pen underline
  const circleP = Math.max(0, Math.min(1, (p - 0.76) / 0.09));
  const goodP = Math.max(0, Math.min(1, (p - 0.82) / 0.12));

  // Floating Figma multiplayer cursor coordinates (in viewport %)
  const cursorPos = (() => {
    if (beat === 0) return { x: 74, y: 34, pen: false };
    if (beat === 1) return { x: 24 + dragP * 28, y: 44 + dragP * 14, pen: false };
    if (beat === 2) return { x: 42, y: 54, pen: false };
    if (beat === 3) return { x: 67, y: 57, pen: false };
    return { x: 38 + goodP * 28, y: 66, pen: true };
  })();

  const isLightBeat = beat === 4 && circleP > 0.15;

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="relative z-20 bg-[#0C0815] text-[#EDECF1]"
      style={{ height: "640vh" }}
    >
      <div className="mf-pin sticky top-0 h-[100vh] w-full overflow-hidden flex items-center justify-center">
        {/* Perspective 3D Grid Floor & Night-Violet Backdrop (matching Screenshot 3) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mf-sky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0C0815" />
              <stop offset="48%" stopColor="#120A22" />
              <stop offset="68%" stopColor="#1B1033" />
              <stop offset="100%" stopColor="#140B26" />
            </linearGradient>
            <radialGradient id="mf-horizon-glow" cx="50%" cy="62%" r="55%">
              <stop offset="0%" stopColor="rgba(180, 161, 251, 0.16)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <rect width="1440" height="900" fill="url(#mf-sky)" />
          <rect width="1440" height="900" fill="url(#mf-horizon-glow)" />

          {/* Perspective receding floor lines from horizon y=495 */}
          {[-1800, -1350, -960, -640, -390, -195, 0, 195, 390, 640, 960, 1350, 1800].map(
            (dx, i) => (
              <line
                key={`v-${i}`}
                x1={720 + dx * 0.25}
                y1="495"
                x2={720 + dx}
                y2="900"
                stroke="rgba(148, 122, 224, 0.24)"
                strokeWidth="1"
              />
            )
          )}
          {/* Exponentially spaced horizontal floor depth lines */}
          {[500, 512, 528, 548, 574, 608, 650, 704, 770, 850].map((y, i) => (
            <line
              key={`h-${i}`}
              x1="0"
              y1={y}
              x2="1440"
              y2={y}
              stroke={`rgba(148, 122, 224, ${0.08 + i * 0.02})`}
              strokeWidth="1"
            />
          ))}
        </svg>

        {/* Beat 01: THE TOOLS CHANGE EVERY WEEK. */}
        {beat === 0 && (
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-between px-[var(--m)] py-28">
            <div className="mono text-[#A4A2A9]">01 / 05</div>

            {/* Vertical Outlined Tool Ticker Backdrop */}
            <div className="relative w-full flex flex-col items-center justify-center text-center">
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden opacity-35 pointer-events-none select-none">
                <div className="font-display font-black uppercase text-[clamp(48px,9vw,130px)] leading-[0.9] tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_rgba(237,236,241,0.4)]">
                  {MANIFESTO_TOOLS[Math.floor((p / 0.21) * MANIFESTO_TOOLS.length) % MANIFESTO_TOOLS.length]}
                </div>
              </div>

              <h2 className="relative z-10 font-display font-black uppercase text-[clamp(40px,8vw,146px)] leading-[0.86] tracking-[-0.04em] max-w-[14ch]">
                THE TOOLS CHANGE EVERY WEEK.
              </h2>
            </div>

            <div className="flex items-center gap-3 mono text-[10.5px]">
              <span className="px-2.5 py-1 border border-[#EDECF1]/25 text-[#A4A2A9]">
                WEEK {21 + Math.round((p / 0.21) * 29)}
              </span>
              <span className="px-2.5 py-1 border border-[#B4A1FB]/60 bg-[#B4A1FB]/15 text-[#B4A1FB]">
                NEW: KREA / VEO / MAGNIFIC
              </span>
            </div>
          </div>
        )}

        {/* Beat 02: TASTE DOESN'T. */}
        {beat === 1 && (
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center">
            <div className="mono text-[#A4A2A9] mb-8">02 / 05</div>
            <h2 className="font-display font-black uppercase text-[clamp(56px,14vw,240px)] leading-[0.84] tracking-[-0.045em]">
              <span className="relative inline-block px-3">
                TASTE
                {/* Dragged Figma Selection Box */}
                <span
                  className="absolute inset-0 border border-[#B4A1FB] pointer-events-none"
                  style={{
                    opacity: dragP > 0.1 ? 1 : 0,
                    transform: `scale(${0.86 + dragP * 0.14})`,
                  }}
                >
                  <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                  <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                  <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                  <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                  <span className="absolute -top-6 left-0 px-2 py-0.5 bg-[#B4A1FB] text-[#0B0911] font-mono text-[10px]">
                    Taste
                  </span>
                  <span className="absolute -top-6 right-0 px-2 py-0.5 bg-[#140C23] border border-[#B4A1FB] text-[#B4A1FB] font-mono text-[10px]">
                    🔒 Locked
                  </span>
                </span>
              </span>
              <br />
              DOESN’T<span className="sq" />
            </h2>
          </div>
        )}

        {/* Beat 03: NEXT GEN CREATIVE -> AI DESIGNER */}
        {beat === 2 && (
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center">
            <div className="mono text-[#A4A2A9] mb-8">03 / 05</div>
            <div className="relative inline-block mb-6">
              <span className="font-display font-black uppercase text-[clamp(26px,4.5vw,76px)] leading-[0.9] tracking-[-0.03em] text-[#A4A2A9]/60">
                NEXT GEN CREATIVE
              </span>
              <span
                className="absolute left-0 top-1/2 h-[4px] bg-[#B4A1FB] -translate-y-1/2"
                style={{ width: `${strikeP * 100}%` }}
              />
            </div>

            <h2 className="font-display font-black uppercase text-[clamp(52px,11vw,190px)] leading-[0.84] tracking-[-0.045em]">
              <span
                className={`px-2 transition-colors duration-200 ${
                  aiHighlight ? "bg-[#B4A1FB] text-[#0B0911]" : "text-[#EDECF1]"
                }`}
              >
                AI
              </span>{" "}
              DESIGNER
            </h2>
            <div className="mono text-[#B4A1FB] mt-6 tracking-[0.16em]">2026—</div>
          </div>
        )}

        {/* Beat 04: > ANYONE CAN PROMPT. FEW CAN [SEE]. */}
        {beat === 3 && (
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center">
            <div className="mono text-[#A4A2A9] mb-6">04 / 05</div>
            <h2 className="font-display font-black uppercase text-[clamp(36px,7.6vw,138px)] leading-[0.88] tracking-[-0.04em]">
              <span className="inline-flex items-center gap-3">
                <span className="text-[#B4A1FB]">&gt;</span>
                <span>ANYONE CAN PROMPT.</span>
                <span className="hidden md:inline-flex items-center justify-center px-2 py-0.5 text-[18px] bg-[#B4A1FB] text-[#0B0911] font-mono align-middle">
                  ↵
                </span>
              </span>
              <br />
              <span>
                FEW CAN{" "}
                <span className="relative inline-block px-3 text-[#B4A1FB]">
                  SEE
                  {/* 4 Lavender Autofocus Corner Brackets */}
                  <span
                    className="absolute inset-0 pointer-events-none transition-transform duration-300"
                    style={{ transform: `scale(${1.12 - afP * 0.12})` }}
                  >
                    <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#B4A1FB]" />
                    <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#B4A1FB]" />
                    <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#B4A1FB]" />
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#B4A1FB]" />
                  </span>
                </span>
                .
              </span>
            </h2>
          </div>
        )}

        {/* Beat 05: Light Canvas Inversion ("THE MACHINES MAKE IT FAST. I MAKE IT GOOD.") */}
        {beat === 4 && (
          <div
            className="absolute inset-0 z-20 bg-[#EDECF1] text-[#0B0911] flex flex-col items-center justify-center px-[var(--m)] text-center"
            style={{
              clipPath: `circle(${circleP * 150}% at 50% 50%)`,
            }}
          >
            <div className="mono text-[#0B0911]/60 mb-6">05 / 05</div>
            <div className="mono text-[#0B0911]/75 tracking-[0.16em] mb-5">
              THE MACHINES MAKE IT FAST.
            </div>
            <h2 className="font-display font-black uppercase text-[clamp(36px,7vw,116px)] leading-[0.88] tracking-[-0.04em]">
              I MAKE IT{" "}
              <span className="relative inline-block text-[1.45em] md:text-[1.85em] leading-[0.8]">
                GOOD
                {/* Hand-drawn SVG lavender underline */}
                <svg
                  className="absolute -bottom-3 left-0 w-full h-5 overflow-visible pointer-events-none"
                  viewBox="0 0 300 24"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 4 16 Q 150 4 296 14"
                    fill="none"
                    stroke="#B4A1FB"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray="320"
                    strokeDashoffset={320 - Math.min(1, goodP * 1.4) * 320}
                  />
                </svg>
              </span>
              <span className="sq" />
            </h2>
          </div>
        )}

        {/* Floating Lavender Figma Multiplayer Cursor */}
        <div
          className="mf-cur absolute z-30 pointer-events-none transition-all duration-300 ease-out"
          style={{
            left: `${cursorPos.x}%`,
            top: `${cursorPos.y}%`,
          }}
          aria-hidden="true"
        >
          {cursorPos.pen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#B4A1FB">
              <path d="M12 2L19 13L15 21H9L5 13L12 2Z" stroke="#0B0911" strokeWidth="1.5" />
            </svg>
          ) : (
            <svg width="18" height="20" viewBox="0 0 18 20" fill="#B4A1FB">
              <path d="M1 1L16 9.5L9 11.5L6.5 18.5L1 1Z" stroke="#0B0911" strokeWidth="1.2" />
            </svg>
          )}
          <span
            className={`ml-3 -mt-1 inline-block px-2 py-0.5 font-mono text-[10px] font-medium rounded-sm ${
              isLightBeat
                ? "bg-[#0B0911] text-[#EDECF1]"
                : "bg-[#B4A1FB] text-[#0B0911]"
            }`}
          >
            {BRAND.firstName}
          </span>
        </div>
      </div>
    </section>
  );
}
