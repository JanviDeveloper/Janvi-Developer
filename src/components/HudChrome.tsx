"use client";

import React, { useEffect, useRef, useState } from "react";
import { BRAND, CHAPTERS } from "@/data/portfolio";

interface HudChromeProps {
  activeChapterIndex: number;
  scrollProgress: number;
  introActive: boolean;
  introProgress: number;
}

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—";

function formatTimecode(seconds: number): string {
  const totalFrames = Math.max(0, Math.min(18 * 30, Math.floor(seconds * 30)));
  const secs = Math.floor(totalFrames / 30);
  const frames = totalFrames % 30;
  const ss = String(secs).padStart(2, "0");
  const ff = String(frames).padStart(2, "0");
  return `00:00:${ss}:${ff}`;
}

export function HudChrome({
  activeChapterIndex,
  scrollProgress,
  introActive,
  introProgress,
}: HudChromeProps) {
  const chapter = CHAPTERS[activeChapterIndex] ?? CHAPTERS[1];
  const targetChapterText = `${chapter.num} / ${chapter.total} — ${chapter.label}`;
  const [scrambledChapter, setScrambledChapter] = useState(targetChapterText);

  // Character-scramble transition on section/chapter change
  useEffect(() => {
    let frame = 0;
    const totalFrames = 8;
    const interval = window.setInterval(() => {
      frame += 1;
      const ratio = frame / totalFrames;
      const lockedCount = Math.floor(ratio * targetChapterText.length);
      const next = targetChapterText
        .split("")
        .map((char, idx) => {
          if (idx < lockedCount || char === " ") return char;
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join("");
      setScrambledChapter(next);
      if (frame >= totalFrames) {
        window.clearInterval(interval);
        setScrambledChapter(targetChapterText);
      }
    }, 16);
    return () => window.clearInterval(interval);
  }, [targetChapterText]);

  // Custom desktop cursor state
  const cursorRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const selRef = useRef<HTMLDivElement>(null);
  const [cursorLabel, setCursorLabel] = useState<string>("");
  const [selRect, setSelRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const isFine = window.matchMedia("(pointer: fine)").matches;
    if (!isFine) return;
    document.documentElement.classList.add("has-custom-cursor");

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (coordRef.current) {
        const cx = String(Math.round(e.clientX)).padStart(4, "0");
        const cy = String(Math.round(e.clientY)).padStart(4, "0");
        coordRef.current.textContent = `X ${cx} Y ${cy}`;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;

      const labelHost = el?.closest("[data-cursor-label]") as HTMLElement | null;
      const nextLabel = labelHost?.getAttribute("data-cursor-label") ?? "";
      setCursorLabel((prev) => (prev === nextLabel ? prev : nextLabel));

      const boxHost = el?.closest("[data-cursor-box]") as HTMLElement | null;
      if (boxHost) {
        const rect = boxHost.getBoundingClientRect();
        setSelRect({
          left: Math.round(rect.left),
          top: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      } else {
        setSelRect((prev) => (prev ? null : prev));
      }
    };

    const tick = () => {
      curX += (targetX - curX) * 0.32;
      curY += (targetY - curY) * 0.32;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
      }
      if (coordRef.current) {
        coordRef.current.style.transform = `translate3d(${curX + 14}px, ${curY + 12}px, 0)`;
      }
      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${curX + 16}px, ${curY + 28}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onScrollClear = () => {
      setSelRect((prev) => (prev ? null : prev));
      setCursorLabel((prev) => (prev ? "" : prev));
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScrollClear, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScrollClear);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const currentProgress = introActive ? introProgress : scrollProgress;
  const currentTimeSec = currentProgress * 18;
  const timecode = formatTimecode(currentTimeSec);

  return (
    <>
      {/* Persistent HUD border + rulers + grid crosshairs */}
      <div className="hud" aria-hidden="true">
        <div className="hud-frame" />
        <div className="hud-ruler--top" />
        <div className="hud-ruler--left" />
        <span
          className="hud-cross"
          style={{ left: "calc(var(--frame) + var(--col) * 4)", top: "var(--frame)" }}
        />
        <span
          className="hud-cross"
          style={{ left: "calc(var(--frame) + var(--col) * 8)", top: "var(--frame)" }}
        />
        <span
          className="hud-cross"
          style={{ left: "var(--frame)", top: "calc(var(--frame) + var(--col) * 4)" }}
        />
        <span
          className="hud-cross"
          style={{ right: "calc(var(--frame) - 8px)", bottom: "var(--frame)" }}
        />
      </div>

      {/* Top/Bottom scroll readability scrims */}
      <div className="chrome-scrim--top" aria-hidden="true" />
      <div className="chrome-scrim--bottom" aria-hidden="true" />

      {/* Bottom Timecode + Chapter + Geo + Progress bar */}
      <div className="hud-bottom" aria-hidden="true">
        <div className="hud-bottom-grid">
          <div className="tabular-nums">{timecode}</div>
          <div className="hud-chapter">{scrambledChapter}</div>
          <div className="hud-geo">{BRAND.geo}</div>
        </div>
        <div className="hud-bar">
          <i style={{ "--scroll-p": currentProgress } as React.CSSProperties} />
        </div>
      </div>

      {/* Fixed right-edge Nominee tab */}
      <a
        id="awwwards"
        href="#work"
        className="hidden md:flex fixed right-0 top-[42%] z-[55] w-[37px] h-[120px] bg-white text-[#0B0911] flex-col items-center justify-between py-3 shadow-sm transition-transform duration-300 hover:-translate-x-1"
        aria-label="Site of the Day Nominee"
      >
        <span className="font-display font-black text-[15px] tracking-tight leading-none">
          W.
        </span>
        <span
          className="font-display font-bold text-[11px] tracking-tight"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          Nominee
        </span>
      </a>

      {/* Custom Figma-style desktop cursor + live X/Y coordinates */}
      <div
        ref={cursorRef}
        className="hidden md:block fixed top-0 left-0 w-[19px] h-[19px] pointer-events-none z-[120] mix-blend-difference"
        aria-hidden="true"
      >
        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-white -translate-x-1/2" />
        <span className="absolute top-1/2 left-0 right-0 h-px bg-white -translate-y-1/2" />
      </div>

      <div
        ref={coordRef}
        className="hidden md:block fixed top-0 left-0 pointer-events-none z-[119] mix-blend-difference font-mono text-[9.5px] tracking-[0.12em] text-white/65 whitespace-nowrap"
        aria-hidden="true"
      >
        X 0523 Y 0509
      </div>

      {/* Dynamic Figma Selection Box on interactive targets */}
      {selRect && (
        <div
          ref={selRef}
          className="hidden md:block fixed pointer-events-none z-[115] border border-[#B4A1FB]/80 transition-all duration-150 ease-out"
          style={{
            left: selRect.left,
            top: selRect.top,
            width: selRect.width,
            height: selRect.height,
          }}
          aria-hidden="true"
        >
          <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
          <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
          <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
          <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
          <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#B4A1FB] text-[#0B0911] font-mono text-[10px] leading-none whitespace-nowrap">
            {selRect.width} × {selRect.height}
          </span>
        </div>
      )}

      {/* Sliding Cursor Pill Label */}
      <div
        ref={labelRef}
        className={`hidden md:block fixed top-0 left-0 pointer-events-none z-[121] overflow-hidden transition-opacity duration-200 ${
          cursorLabel ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      >
        <div className="bg-[#EDECF1] text-[#0B0911] font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] px-2.5 py-1 whitespace-nowrap">
          {cursorLabel}
        </div>
      </div>
    </>
  );
}
