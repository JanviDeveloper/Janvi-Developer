"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND, MANIFESTO_TOOLS } from "@/data/portfolio";

gsap.registerPlugin(ScrollTrigger);

const SCRAMBLE_SYMBOLS = "#%&*+=<>/[]{}_}=?";
const FAST_TEXT = "THE MACHINES MAKE IT FAST.";
const PROMPT_TEXT = "Anyone can prompt.";
const CLICK_TIMES = [5.25, 7.75, 7.87, 13.35, 20.66];
const DWELL_TIMES = [1.95, 5.5, 9.98, 14.17, 16.6, 20.55];
const RAW_DURATION = 21.55;
const DWELL_HOLD = 1.8;
const TOTAL_TIMELINE_SPAN = RAW_DURATION + DWELL_TIMES.length * DWELL_HOLD;

/**
 * Maps linear scroll progress [0..1] onto raw timeline time [0..21.55s]
 * pausing 1.8s at each of the 6 dwell beats.
 */
function mapScrollToTimeline(progress: number): number {
  let u = Math.max(0, Math.min(1, progress)) * TOTAL_TIMELINE_SPAN;
  let prev = 0;
  for (const dwell of DWELL_TIMES) {
    const seg = dwell - prev;
    if (u <= seg) return prev + u;
    u -= seg;
    if (u <= DWELL_HOLD) return dwell;
    u -= DWELL_HOLD;
    prev = dwell;
  }
  return Math.min(RAW_DURATION, prev + u);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t));
}

function easeInPower3(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

function easeOutPower2(t: number): number {
  const x = 1 - clamp01(t);
  return 1 - x * x;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number, s = 3): number {
  const x = clamp01(t) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

function seg(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/** Sample point along M3 15 C 60 7, 120 21, 180 12 S 270 9, 297 13 */
function sampleUnderlineBezier(u: number): { xNorm: number; yNorm: number } {
  const t = clamp01(u);
  if (t <= 0.6) {
    const k = t / 0.6;
    const ik = 1 - k;
    const x =
      ik * ik * ik * 3 +
      3 * ik * ik * k * 60 +
      3 * ik * k * k * 120 +
      k * k * k * 180;
    const y =
      ik * ik * ik * 15 +
      3 * ik * ik * k * 7 +
      3 * ik * k * k * 21 +
      k * k * k * 12;
    return { xNorm: x / 300, yNorm: y / 24 };
  }
  const k = (t - 0.6) / 0.4;
  const ik = 1 - k;
  // Reflected control point of C(..., 120 21, 180 12) is (240, 3)
  const x =
    ik * ik * ik * 180 +
    3 * ik * ik * k * 240 +
    3 * ik * k * k * 270 +
    k * k * k * 297;
  const y =
    ik * ik * ik * 12 +
    3 * ik * ik * k * 3 +
    3 * ik * k * k * 9 +
    k * k * k * 13;
  return { xNorm: x / 300, yNorm: y / 24 };
}

function getFastScrambleText(revealProgress: number): string {
  const len = FAST_TEXT.length;
  const locked = Math.floor(clamp01(revealProgress) * len);
  if (locked >= len) return FAST_TEXT;
  const trailLen = Math.min(7, len - locked);
  let out = FAST_TEXT.slice(0, locked);
  for (let i = 0; i < trailLen; i++) {
    const ch = FAST_TEXT[locked + i];
    if (ch === " ") {
      out += " ";
    } else {
      const idx = Math.floor(revealProgress * 40 + i * 5) % SCRAMBLE_SYMBOLS.length;
      out += SCRAMBLE_SYMBOLS[idx];
    }
  }
  return out;
}

export function ManifestoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const tasteRef = useRef<HTMLSpanElement>(null);
  const lockBtnRef = useRef<HTMLDivElement>(null);
  const graphicRef = useRef<HTMLSpanElement>(null);
  const seeRef = useRef<HTMLSpanElement>(null);
  const goodWordRef = useRef<HTMLSpanElement>(null);
  const endSqRef = useRef<HTMLSpanElement>(null);

  const [tlTime, setTlTime] = useState(0);
  const [anchors, setAnchors] = useState({
    w: 1280,
    h: 800,
    tasteTL: { x: 420, y: 310 },
    tasteBR: { x: 860, y: 460 },
    lockCenter: { x: 830, y: 295 },
    graphicCenter: { x: 640, y: 390 },
    seeCenter: { x: 780, y: 470 },
    underlineRect: { x: 260, y: 575, w: 760, h: 26 },
    endSqCenter: { x: 1080, y: 540 },
  });

  // Track section scroll progress via GSAP ScrollTrigger (matches reference start: "top 55%")
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 55%",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        setTlTime(mapScrollToTimeline(self.progress));
      },
    });

    return () => {
      st.kill();
      document.documentElement.classList.remove("hud-light");
    };
  }, []);

  // Toggle light HUD mode during Beat 05 so top/bottom dark scrims hide cleanly on #EDECF1
  const isHudLight = tlTime >= 15.0 && tlTime <= 21.0;
  useEffect(() => {
    document.documentElement.classList.toggle("hud-light", isHudLight);
  }, [isHudLight]);

  const beat2Mounted = tlTime >= 2.55;
  const beat3Mounted = tlTime >= 6.2;
  const beat4Mounted = tlTime >= 10.6;
  const beat5Mounted = tlTime >= 18.05;

  // Measure DOM anchors inside pinned viewport for accurate cursor / wipe targeting
  useEffect(() => {
    const measure = () => {
      const pin = pinRef.current;
      if (!pin) return;
      const pr = pin.getBoundingClientRect();
      const rel = (r: DOMRect | undefined) =>
        r
          ? {
              left: r.left - pr.left,
              top: r.top - pr.top,
              right: r.right - pr.left,
              bottom: r.bottom - pr.top,
              cx: r.left - pr.left + r.width / 2,
              cy: r.top - pr.top + r.height / 2,
              w: r.width,
              h: r.height,
            }
          : null;

      const tR = rel(tasteRef.current?.getBoundingClientRect());
      const lR = rel(lockBtnRef.current?.getBoundingClientRect());
      const gR = rel(graphicRef.current?.getBoundingClientRect());
      const sR = rel(seeRef.current?.getBoundingClientRect());
      const gwR = rel(goodWordRef.current?.getBoundingClientRect());
      const sqR = rel(endSqRef.current?.getBoundingClientRect());

      setAnchors((prev) => ({
        w: pr.width || prev.w,
        h: pr.height || prev.h,
        tasteTL: tR ? { x: tR.left - 8, y: tR.top - 6 } : prev.tasteTL,
        tasteBR: tR ? { x: tR.right + 8, y: tR.bottom + 6 } : prev.tasteBR,
        lockCenter: lR ? { x: lR.cx, y: lR.cy } : prev.lockCenter,
        graphicCenter: gR ? { x: gR.cx, y: gR.cy } : prev.graphicCenter,
        seeCenter: sR ? { x: sR.cx, y: sR.cy } : prev.seeCenter,
        underlineRect: gwR
          ? { x: gwR.left, y: gwR.bottom + 4, w: gwR.w, h: Math.max(18, gwR.h * 0.14) }
          : prev.underlineRect,
        endSqCenter: sqR ? { x: sqR.cx, y: sqR.cy } : prev.endSqCenter,
      }));
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (pinRef.current) ro.observe(pinRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [beat2Mounted, beat3Mounted, beat4Mounted, beat5Mounted]);

  const { w, h } = anchors;

  // Determine active beat visibility
  const b1Active = tlTime < 2.7;
  const b2Active = tlTime >= 2.55 && tlTime < 6.35;
  const b3Active = tlTime >= 6.2 && tlTime < 10.7;
  const b4Active = tlTime >= 10.6 && tlTime < 15.6;
  const b5LightVisible = tlTime >= 14.25 && tlTime <= 21.45;

  // Tool Reel (Beats 01 & 02)
  const rollTools = useMemo(
    () => [...MANIFESTO_TOOLS, ...MANIFESTO_TOOLS, ...MANIFESTO_TOOLS],
    []
  );
  const rollProgress =
    tlTime <= 2.6
      ? (tlTime / 2.6) * 0.4
      : 0.4 + Math.min(1, (tlTime - 2.6) / 3.4) * 0.6;
  const toolIdx = Math.min(
    MANIFESTO_TOOLS.length - 1,
    Math.floor(rollProgress * MANIFESTO_TOOLS.length)
  );
  const weekNum = Math.min(52, 1 + Math.round(rollProgress * 51));

  // Beat 01: Words rise in & out
  const b1Words = ["THE", "TOOLS", "CHANGE", "EVERY", "WEEK."];
  const b1EbAlpha = tlTime < 2.15 ? easeOutPower2(seg(tlTime, 0.15, 0.5)) : 1 - seg(tlTime, 2.15, 2.5);

  // Beat 02: TASTE DOESN'T. + Marquee + Lock
  const b2EbAlpha =
    tlTime < 5.75 ? easeOutPower2(seg(tlTime, 2.6, 2.95)) : 1 - seg(tlTime, 5.75, 6.15);
  const marqP = easeInOutCubic(seg(tlTime, 4.05, 4.75));
  const showMarq = tlTime >= 4.05 && tlTime < 4.78;
  const isTasteSelected = tlTime >= 4.75 && tlTime < 5.75;
  const isTasteLocked = tlTime >= 5.25 && tlTime < 6.0;
  const sq2Scale = tlTime < 5.65 ? easeOutBack(seg(tlTime, 3.6, 3.95)) : 1 - seg(tlTime, 5.65, 5.95);

  // Beat 03: NEXT GEN CREATIVE / GRAPHIC -> AI / DESIGNER
  const b3EbAlpha =
    tlTime < 10.1 ? easeOutPower2(seg(tlTime, 6.3, 6.65)) : 1 - seg(tlTime, 10.1, 10.5);
  const b3ExitY = -seg(tlTime, 10.1, 10.55) * 40;
  const b3ExitAlpha = 1 - seg(tlTime, 10.15, 10.55);
  const graphicIn = easeOutExpo(seg(tlTime, 6.3, 6.95));
  const designerIn = easeOutExpo(seg(tlTime, 6.45, 7.1));
  const graphicHighlighted = tlTime >= 7.75 && tlTime < 8.2;
  const isTypingAI = tlTime >= 8.2 && tlTime < 8.8;
  const aiWord = tlTime < 8.2 ? "GRAPHIC" : tlTime < 8.45 ? "A" : "AI";
  const aiIsLavender = tlTime >= 8.8;
  const aiBoxSelected = tlTime >= 9.05 && tlTime < 10.15;
  const ngcLineP = seg(tlTime, 9.1, 9.85);
  const ngcChars = "NEXT GEN CREATIVE".split("");
  const yearAlpha = seg(tlTime, 9.6, 10.0);

  // Beat 04: > ANYONE CAN PROMPT. FEW CAN SEE.
  const b4EbAlpha =
    tlTime < 14.8 ? easeOutPower2(seg(tlTime, 10.7, 11.05)) : 1 - seg(tlTime, 14.8, 15.3);
  const gtVisible = tlTime >= 10.7;
  const promptTypedCount = Math.round(seg(tlTime, 10.75, 12.05) * PROMPT_TEXT.length);
  const b4CaretOn = tlTime >= 10.55 && tlTime <= 12.25;
  const enterOn = tlTime >= 12.05;
  const enterHit = tlTime >= 12.25 && tlTime <= 12.7;
  const fewCanOpacity =
    tlTime < 12.4
      ? 0
      : tlTime < 13.45
      ? 0.45 * seg(tlTime, 12.4, 13.0)
      : lerp(0.45, 1, easeOutPower2(seg(tlTime, 13.45, 14.1)));
  const fewCanBlur = (1 - easeOutPower2(seg(tlTime, 13.45, 14.1))) * 14;
  const afP = seg(tlTime, 13.35, 14.45);
  const afScale = 1.4 - easeOutExpo(seg(tlTime, 13.35, 13.85)) * 0.4;
  const afAlpha = tlTime >= 13.35 && tlTime <= 14.5 ? 1 - seg(tlTime, 13.9, 14.5) : 0;

  // Beat 05: Light Circle Wipe + Fast Scramble + Echo Stack + I MAKE IT GOOD. + Pen Underline
  const maxR = Math.hypot(w, h) * 1.08;
  const openR = easeInOutCubic(seg(tlTime, 14.25, 15.55)) * maxR;
  const closeP = easeInOutCubic(seg(tlTime, 20.7, 21.35));
  const isClosing = tlTime >= 20.7;
  const wipeOrigin = isClosing ? anchors.endSqCenter : anchors.seeCenter;
  const wipeRadius = isClosing ? (1 - closeP) * maxR : openR;

  // Sub-beat 5A: THE MACHINES MAKE IT FAST.
  const fastVisible = tlTime >= 14.95 && tlTime <= 18.05;
  const fastReveal = seg(tlTime, 15.0, 15.9);
  const fastDisplayed = getFastScrambleText(fastReveal);
  const echoProgress = seg(tlTime, 17.2, 17.75);
  const fastAccelP = seg(tlTime, 17.55, 18.0);
  const fastShiftY = -fastAccelP * fastAccelP * (h * 0.42);
  const fastAlpha = 1 - seg(tlTime, 17.65, 18.0);
  const b5EbAlpha =
    tlTime < 17.15
      ? seg(tlTime, 14.95, 15.3)
      : tlTime < 18.1
      ? 1 - seg(tlTime, 17.1, 17.25)
      : 1 - seg(tlTime, 20.8, 21.2);

  // Sub-beat 5B: I MAKE IT GOOD.
  const goodVisible = tlTime >= 18.05;
  const goodWords = ["I", "MAKE", "IT"];
  const goodChars = ["G", "O", "O", "D"];
  const endSqScale =
    tlTime < 21.15
      ? easeOutBack(seg(tlTime, 19.1, 19.45))
      : 1 - seg(tlTime, 21.15, 21.35);
  const underlineDrawP = seg(tlTime, 19.4, 20.35);

  // Floating Lavender Multiplayer Cursor ("Janvi") choreography across Beats 01–05
  const cursorState = useMemo(() => {
    const startX = w * 0.88;
    const startY = h + 40;
    let x = startX;
    let y = startY;
    let opacity = 0;

    if (tlTime >= 3.3 && tlTime < 4.05) {
      const k = easeInOutCubic(seg(tlTime, 3.3, 4.0));
      x = lerp(startX, anchors.tasteTL.x, k);
      y = lerp(startY, anchors.tasteTL.y, k);
      opacity = seg(tlTime, 3.3, 3.55);
    } else if (tlTime >= 4.05 && tlTime < 4.8) {
      const k = easeInOutCubic(seg(tlTime, 4.05, 4.75));
      x = lerp(anchors.tasteTL.x, anchors.tasteBR.x, k);
      y = lerp(anchors.tasteTL.y, anchors.tasteBR.y, k);
      opacity = 1;
    } else if (tlTime >= 4.8 && tlTime < 5.85) {
      const k = easeInOutCubic(seg(tlTime, 4.8, 5.2));
      x = lerp(anchors.tasteBR.x, anchors.lockCenter.x, k);
      y = lerp(anchors.tasteBR.y, anchors.lockCenter.y, k);
      opacity = 1;
    } else if (tlTime >= 5.85 && tlTime < 7.1) {
      const k = easeInOutCubic(seg(tlTime, 5.85, 6.6));
      x = lerp(anchors.lockCenter.x, w * 0.8, k);
      y = lerp(anchors.lockCenter.y, h * 0.82, k);
      opacity = 1;
    } else if (tlTime >= 7.1 && tlTime < 9.1) {
      const k = easeInOutCubic(seg(tlTime, 7.1, 7.7));
      x = lerp(w * 0.8, anchors.graphicCenter.x, k);
      y = lerp(h * 0.82, anchors.graphicCenter.y, k);
      opacity = 1;
    } else if (tlTime >= 9.1 && tlTime < 12.7) {
      const k = easeInOutCubic(seg(tlTime, 9.1, 9.8));
      x = lerp(anchors.graphicCenter.x, w * 0.76, k);
      y = lerp(anchors.graphicCenter.y, h * 0.84, k);
      opacity = 1;
    } else if (tlTime >= 12.7 && tlTime < 14.35) {
      const k = easeInOutCubic(seg(tlTime, 12.7, 13.3));
      x = lerp(w * 0.76, anchors.seeCenter.x, k);
      y = lerp(h * 0.84, anchors.seeCenter.y, k);
      opacity = 1;
    } else if (tlTime >= 14.35 && tlTime < 18.65) {
      const k = easeInOutCubic(seg(tlTime, 14.35, 15.15));
      x = lerp(anchors.seeCenter.x, w * 0.74, k);
      y = lerp(anchors.seeCenter.y, h * 0.8, k);
      opacity = 1;
    } else if (tlTime >= 18.65 && tlTime < 19.4) {
      const k = easeInOutCubic(seg(tlTime, 18.65, 19.3));
      const u0 = sampleUnderlineBezier(0);
      x = lerp(w * 0.74, anchors.underlineRect.x + u0.xNorm * anchors.underlineRect.w, k);
      y = lerp(h * 0.8, anchors.underlineRect.y + u0.yNorm * anchors.underlineRect.h, k);
      opacity = 1;
    } else if (tlTime >= 19.4 && tlTime < 20.37) {
      const k = seg(tlTime, 19.4, 20.35);
      const pt = sampleUnderlineBezier(k);
      x = anchors.underlineRect.x + pt.xNorm * anchors.underlineRect.w;
      y = anchors.underlineRect.y + pt.yNorm * anchors.underlineRect.h;
      opacity = 1;
    } else if (tlTime >= 20.37 && tlTime < 20.85) {
      const k = easeInOutCubic(seg(tlTime, 20.37, 20.62));
      const u1 = sampleUnderlineBezier(1);
      x = lerp(anchors.underlineRect.x + u1.xNorm * anchors.underlineRect.w, anchors.endSqCenter.x, k);
      y = lerp(anchors.underlineRect.y + u1.yNorm * anchors.underlineRect.h, anchors.endSqCenter.y, k);
      opacity = 1;
    } else if (tlTime >= 20.85) {
      const k = easeInOutCubic(seg(tlTime, 20.85, 21.45));
      x = lerp(anchors.endSqCenter.x, w + 80, k);
      y = lerp(anchors.endSqCenter.y, h * 1.12, k);
      opacity = 1 - seg(tlTime, 21.1, 21.4);
    }

    const isPen = tlTime >= 19.3 && tlTime <= 20.43;

    // Click press scale & expanding ripple ring
    let clickScale = 1;
    let rippleProgress = -1;
    for (const ct of CLICK_TIMES) {
      const d = tlTime - ct;
      if (d >= 0 && d <= 0.09) clickScale = 0.84;
      if (d >= 0 && d <= 0.34) rippleProgress = d / 0.34;
    }

    return {
      x,
      y,
      opacity,
      isPen,
      isFlip: x > w - 96,
      clickScale,
      rippleProgress,
    };
  }, [tlTime, w, h, anchors]);

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="relative z-20 bg-[#0C0815] text-[#EDECF1]"
      style={{ height: "640vh" }}
    >
      <div
        ref={pinRef}
        className="mf-pin sticky top-0 h-[100vh] w-full overflow-hidden flex items-center justify-center"
      >
        {/* Dark 3D Perspective Grid Floor & Radial-Violet Backdrop (Beats 01–04) */}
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
              <stop offset="72%" stopColor="#1A1030" />
              <stop offset="100%" stopColor="#110920" />
            </linearGradient>
            <radialGradient id="mf-horizon-glow" cx="50%" cy="56%" r="54%">
              <stop offset="0%" stopColor="rgba(180, 161, 251, 0.16)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <rect width="1440" height="900" fill="url(#mf-sky)" />
          <rect width="1440" height="900" fill="url(#mf-horizon-glow)" />
          {[-1800, -1350, -960, -640, -390, -195, 0, 195, 390, 640, 960, 1350, 1800].map(
            (dx, i) => (
              <line
                key={`v-${i}`}
                x1={720 + dx * 0.25}
                y1="495"
                x2={720 + dx}
                y2="900"
                stroke="rgba(148, 122, 224, 0.22)"
                strokeWidth="1"
              />
            )
          )}
          {[500, 512, 528, 548, 574, 608, 650, 704, 770, 850].map((y, i) => (
            <line
              key={`h-${i}`}
              x1="0"
              y1={y}
              x2="1440"
              y2={y}
              stroke={`rgba(148, 122, 224, ${0.07 + i * 0.018})`}
              strokeWidth="1"
            />
          ))}
        </svg>

        {/* Background Outlined Tool Reel across Beats 01 & 02 */}
        {tlTime < 6.1 && (
          <div
            className="mf-roll absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none select-none z-[1]"
            style={{
              opacity: tlTime < 5.4 ? 1 : 1 - seg(tlTime, 5.4, 6.1),
              maskImage:
                "linear-gradient(180deg, transparent, #000 36%, #000 64%, transparent)",
              WebkitMaskImage:
                "linear-gradient(180deg, transparent, #000 36%, #000 64%, transparent)",
            }}
            aria-hidden="true"
          >
            <div
              className="mf-roll-track flex flex-col items-center gap-4 will-change-transform"
              style={{
                transform: `translate3d(0, ${((0.5 - rollProgress) * 1400).toFixed(1)}px, 0)`,
              }}
            >
              {rollTools.map((tool, i) => (
                <div
                  key={`${tool}-${i}`}
                  className="font-display font-black uppercase text-[clamp(80px,15vw,300px)] leading-[0.86] tracking-[-0.04em] text-transparent whitespace-nowrap"
                  style={{ WebkitTextStroke: "1px rgba(237, 236, 241, 0.36)" }}
                >
                  {tool}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Beat 01: THE TOOLS CHANGE EVERY WEEK. */}
        {b1Active && (
          <div className="mf-b1 relative z-10 w-full h-full flex flex-col items-center justify-between px-[var(--m)] py-24 md:py-28 text-center">
            <div
              className="mf-eb font-mono text-[length:var(--t-label)] tracking-[0.12em] text-[#A4A2A9]"
              style={{
                opacity: b1EbAlpha,
                transform: `translateY(${(1 - easeOutPower2(seg(tlTime, 0.15, 0.5))) * 10}px)`,
              }}
            >
              01 / 05
            </div>

            <h2 className="font-display font-black uppercase text-[clamp(46px,7.6vw,156px)] leading-[0.88] tracking-[-0.035em] max-w-[14ch]">
              {b1Words.map((word, idx) => {
                const enter = easeOutExpo(seg(tlTime, 0.55 + idx * 0.08, 1.45 + idx * 0.08));
                const exit = easeInPower3(seg(tlTime, 2.1 + idx * 0.04, 2.6 + idx * 0.04));
                const yPct = (1 - enter) * 125 - exit * 125;
                return (
                  <span
                    key={word}
                    className="inline-block overflow-clip align-bottom mr-[0.22em] last:mr-0"
                  >
                    <span
                      className="inline-block will-change-transform"
                      style={{ transform: `translate3d(0, ${yPct.toFixed(2)}%, 0)` }}
                    >
                      {word}
                    </span>
                  </span>
                );
              })}
            </h2>

            <div
              className="mf-week flex flex-wrap items-center justify-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em]"
              style={{
                opacity:
                  tlTime < 2.1 ? seg(tlTime, 0.4, 0.8) : 1 - seg(tlTime, 2.1, 2.55),
              }}
            >
              <span className="px-[11px] pt-[7px] pb-[6px] border border-[var(--hud-line)] bg-[#0C0815]/70 text-[#EDECF1]">
                WEEK {String(weekNum).padStart(2, "0")}
              </span>
              <span className="px-[11px] pt-[7px] pb-[6px] border border-[#B4A1FB]/55 bg-[#0C0815]/70 text-[#EDECF1]">
                NEW:{" "}
                <span className="text-[#B4A1FB]">
                  {MANIFESTO_TOOLS[toolIdx]?.toUpperCase()}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Beat 02: TASTE DOESN'T. (with marquee drag + Lock) */}
        {b2Active && (
          <div className="mf-b2 relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center">
            <div
              className="mf-eb font-mono text-[length:var(--t-label)] tracking-[0.12em] text-[#A4A2A9] mb-[calc(clamp(16px,1.8vw,32px)+30px)]"
              style={{ opacity: b2EbAlpha }}
            >
              02 / 05
            </div>

            <h2 className="font-display font-black uppercase text-[clamp(64px,14.5vw,280px)] leading-[0.82] tracking-[-0.045em]">
              <span ref={tasteRef} className="relative inline-block px-3">
                {"TASTE".split("").map((ch, i) => {
                  const enter = easeOutExpo(seg(tlTime, 2.65 + i * 0.06, 3.45 + i * 0.06));
                  const exit = easeInPower3(seg(tlTime, 5.65 + i * 0.012, 6.15 + i * 0.012));
                  const yPct = (1 - enter) * 125 - exit * 125;
                  return (
                    <span key={i} className="inline-block overflow-clip align-bottom">
                      <span
                        className="inline-block will-change-transform"
                        style={{ transform: `translate3d(0, ${yPct.toFixed(2)}%, 0)` }}
                      >
                        {ch}
                      </span>
                    </span>
                  );
                })}

                {/* Dragged Marquee Rect */}
                {showMarq && (
                  <span
                    className="absolute border border-[#B4A1FB]/95 bg-[#B4A1FB]/10 pointer-events-none"
                    style={{
                      left: 0,
                      top: 0,
                      width: `${(marqP * 100).toFixed(2)}%`,
                      height: `${(marqP * 100).toFixed(2)}%`,
                    }}
                  />
                )}

                {/* Selected / Locked Figma Frame */}
                {isTasteSelected && (
                  <span className="absolute -inset-1 border border-[#B4A1FB] pointer-events-none">
                    {!isTasteLocked && (
                      <>
                        <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                      </>
                    )}
                    <div
                      ref={lockBtnRef}
                      className={`absolute -top-7 right-0 inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] transition-colors ${
                        isTasteLocked
                          ? "bg-[#B4A1FB] text-[#0B0911]"
                          : "bg-[#140C23] border border-[#B4A1FB] text-[#B4A1FB]"
                      }`}
                    >
                      <svg width="10" height="11" viewBox="0 0 10 11" fill="none">
                        <rect
                          x="1.5"
                          y="4.8"
                          width="7"
                          height="5.2"
                          rx="1"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
                        <path
                          d={isTasteLocked ? "M3 4.8V3.2a2 2 0 0 1 4 0v1.6" : "M3 4.8V3a2 2 0 0 1 3.8-.8"}
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{isTasteLocked ? "Locked" : "Lock"}</span>
                    </div>
                  </span>
                )}
              </span>

              <br />

              <span className="inline-flex items-baseline">
                {"DOESN’T".split("").map((ch, i) => {
                  const enter = easeOutExpo(seg(tlTime, 3.0 + i * 0.04, 3.75 + i * 0.04));
                  const exit = easeInPower3(seg(tlTime, 5.7 + i * 0.012, 6.2 + i * 0.012));
                  const yPct = (1 - enter) * 125 - exit * 125;
                  return (
                    <span key={i} className="inline-block overflow-clip align-bottom">
                      <span
                        className="inline-block will-change-transform"
                        style={{ transform: `translate3d(0, ${yPct.toFixed(2)}%, 0)` }}
                      >
                        {ch}
                      </span>
                    </span>
                  );
                })}
                <span
                  className="inline-block w-[0.12em] h-[0.12em] bg-[#B4A1FB] ml-[0.06em] will-change-transform"
                  style={{ transform: `scale(${Math.max(0, sq2Scale).toFixed(3)})` }}
                />
              </span>
            </h2>
          </div>
        )}

        {/* Beat 03: NEXT GEN CREATIVE / GRAPHIC -> AI / DESIGNER / 2026- */}
        {b3Active && (
          <div
            className="mf-b3 relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center will-change-transform"
            style={{
              opacity: b3ExitAlpha,
              transform: `translate3d(0, ${b3ExitY.toFixed(1)}%, 0)`,
            }}
          >
            <div
              className="mf-eb font-mono text-[length:var(--t-label)] tracking-[0.12em] text-[#A4A2A9] mb-6"
              style={{ opacity: b3EbAlpha }}
            >
              03 / 05
            </div>

            <div className="mf-lockup flex flex-col items-center leading-[0.84] tracking-[-0.035em] font-display font-black uppercase">
              {/* Line 1: NEXT GEN CREATIVE with horizontal sweep bar */}
              <div className="relative inline-block mb-3">
                <div className="text-[clamp(18px,3.2vw,54px)] text-[#EDECF1]/85 tracking-[0.04em] whitespace-nowrap">
                  {ngcChars.map((ch, idx) => {
                    const reveal = seg(tlTime, 9.1 + (idx / ngcChars.length) * 0.45, 9.75);
                    return (
                      <span
                        key={idx}
                        className="inline-block"
                        style={{
                          opacity: tlTime >= 9.1 ? reveal : 0.45,
                          transform: `translateY(${
                            tlTime >= 9.1 ? ((1 - reveal) * ((idx % 3) - 1) * 10).toFixed(1) : 0
                          }px)`,
                        }}
                      >
                        {ch === " " ? "\u00A0" : ch}
                      </span>
                    );
                  })}
                </div>
                {ngcLineP > 0 && ngcLineP < 1 && (
                  <span
                    className="absolute inset-x-0 top-1/2 h-[3px] bg-white -translate-y-1/2 origin-left pointer-events-none"
                    style={{
                      transform: `translateY(-50%) scaleX(${
                        ngcLineP < 0.5 ? ngcLineP * 2 : (1 - ngcLineP) * 2
                      })`,
                    }}
                  />
                )}
              </div>

              {/* Line 2: GRAPHIC -> AI */}
              <div className="overflow-clip py-1">
                <div
                  className="will-change-transform"
                  style={{
                    opacity: graphicIn,
                    transform: `translate3d(0, ${((1 - graphicIn) * 110).toFixed(1)}%, 0)`,
                  }}
                >
                  <span
                    ref={graphicRef}
                    className={`relative inline-flex items-center px-3 text-[clamp(62px,11.5vw,220px)] leading-[0.84] transition-colors ${
                      graphicHighlighted ? "bg-[#B4A1FB]/40" : ""
                    } ${aiIsLavender ? "text-[#B4A1FB]" : "text-[#EDECF1]"}`}
                  >
                    <span>{aiWord}</span>
                    {isTypingAI && (
                      <span
                        className="inline-block w-[max(2px,0.05em)] h-[0.88em] bg-[#B4A1FB] ml-1"
                        style={{ animation: "blink-dot 1.05s steps(1) infinite" }}
                      />
                    )}
                    {aiBoxSelected && (
                      <span className="absolute -inset-1 border border-[#B4A1FB] pointer-events-none">
                        <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#0C0815] border border-[#B4A1FB]" />
                        <span className="hidden md:block absolute top-0 right-[calc(100%+10px)] px-2 py-0.5 bg-[#B4A1FB] text-[#0B0911] font-mono text-[10px] tracking-[0.06em] normal-case whitespace-nowrap">
                          AI designer
                        </span>
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Line 3: DESIGNER */}
              <div className="overflow-clip">
                <div
                  className="text-[clamp(56px,10.5vw,204px)] leading-[0.84] text-[#EDECF1] will-change-transform"
                  style={{
                    opacity: designerIn,
                    transform: `translate3d(0, ${((1 - designerIn) * 110).toFixed(1)}%, 0)`,
                  }}
                >
                  DESIGNER
                </div>
              </div>
            </div>

            <div
              className="font-mono text-[length:var(--t-label)] text-[#B4A1FB] tracking-[0.2em] mt-[1.4vw]"
              style={{ opacity: yearAlpha }}
            >
              2026—
            </div>
          </div>
        )}

        {/* Beat 04: > ANYONE CAN PROMPT. FEW CAN SEE. */}
        {b4Active && (
          <div className="mf-b4 relative z-10 w-full h-full flex flex-col items-center justify-center px-[var(--m)] text-center">
            <div
              className="mf-eb font-mono text-[length:var(--t-label)] tracking-[0.12em] text-[#A4A2A9] mb-6"
              style={{ opacity: b4EbAlpha }}
            >
              04 / 05
            </div>

            <div className="font-display font-black uppercase text-[clamp(34px,7.2vw,136px)] leading-[0.9] tracking-[-0.04em]">
              {/* Line 1: > Anyone can prompt. + ENTER */}
              <div className="inline-flex flex-wrap items-center justify-center gap-2 md:gap-3 mb-3">
                <span
                  className="font-mono text-[#B4A1FB]"
                  style={{ opacity: gtVisible ? 1 : 0 }}
                >
                  &gt;
                </span>
                <span>{PROMPT_TEXT.slice(0, promptTypedCount)}</span>
                {b4CaretOn && (
                  <span
                    className="inline-block w-[max(2px,0.05em)] h-[0.88em] bg-[#B4A1FB]"
                    style={{ animation: "blink-dot 1.05s steps(1) infinite" }}
                  />
                )}
                {enterOn && (
                  <span
                    className={`hidden md:inline-flex items-center justify-center px-2.5 py-1 text-[13px] font-mono border border-[#B4A1FB] transition-colors ${
                      enterHit ? "bg-[#B4A1FB] text-[#0B0911]" : "text-[#B4A1FB]"
                    }`}
                  >
                    ENTER ↵
                  </span>
                )}
              </div>

              <br />

              {/* Line 2: FEW CAN SEE. */}
              <div
                style={{
                  opacity: fewCanOpacity,
                  filter: `blur(${fewCanBlur.toFixed(2)}px)`,
                }}
              >
                FEW CAN{" "}
                <span ref={seeRef} className="relative inline-block px-2 text-[#B4A1FB]">
                  SEE
                  {afAlpha > 0.01 && (
                    <span
                      className="mf-af absolute -inset-1.5 pointer-events-none"
                      style={{
                        opacity: afAlpha,
                        transform: `scale(${afScale.toFixed(3)})`,
                      }}
                    >
                      <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#B4A1FB]" />
                      <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#B4A1FB]" />
                      <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#B4A1FB]" />
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#B4A1FB]" />
                    </span>
                  )}
                </span>
                .
              </div>
            </div>
          </div>
        )}

        {/* Beat 05: Light Canvas Inversion (#EDECF1 clean surface, Fast Echo Stack + I MAKE IT GOOD.) */}
        {b5LightVisible && (
          <div
            className="mf-light absolute inset-0 z-20 bg-[#EDECF1] text-[#0B0911] flex flex-col items-center justify-center px-[var(--m)] text-center overflow-hidden"
            style={{
              clipPath: `circle(${Math.max(0, wipeRadius).toFixed(1)}px at ${wipeOrigin.x.toFixed(
                1
              )}px ${wipeOrigin.y.toFixed(1)}px)`,
            }}
          >
            {/* 05 / 05 Counter Pill pinned cleanly near top */}
            <div
              className="mf-eb absolute top-[calc(var(--frame)+84px)] md:top-[16%] left-1/2 -translate-x-1/2 z-30 font-mono text-[length:var(--t-label)] tracking-[0.12em] text-[#0B0911]/55 bg-[#EDECF1] px-2.5 py-0.5"
              style={{ opacity: b5EbAlpha }}
            >
              05 / 05
            </div>

            {/* Sub-beat 5A: THE MACHINES MAKE IT FAST. (Scramble Typing + 8 Stacked Outline Echo Rows) */}
            {fastVisible && (
              <div
                className="mf-fast absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none px-4"
                style={{
                  opacity: fastAlpha,
                  maskImage:
                    "linear-gradient(180deg, transparent 6%, #000 36%, #000 64%, transparent 94%)",
                  WebkitMaskImage:
                    "linear-gradient(180deg, transparent 6%, #000 36%, #000 64%, transparent 94%)",
                }}
              >
                <div
                  className="mf-fast-t flex flex-col items-center gap-1 md:gap-2 will-change-transform"
                  style={{ transform: `translate3d(0, ${fastShiftY.toFixed(1)}px, 0)` }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((rowIdx) => {
                    const isMid = rowIdx === 4;
                    const dist = Math.abs(rowIdx - 4);
                    const echoIn = isMid
                      ? 1
                      : clamp01((echoProgress - (dist - 1) * 0.14) / 0.35);

                    return (
                      <div
                        key={rowIdx}
                        className={`font-mono font-medium uppercase whitespace-nowrap tracking-[0.04em] leading-[1.35] text-[clamp(18px,4.1vw,78px)] ${
                          isMid ? "text-[#0B0911]" : "text-transparent"
                        }`}
                        style={
                          isMid
                            ? undefined
                            : {
                                WebkitTextStroke: "1px rgba(11, 9, 17, 0.38)",
                                opacity: echoIn * (1 - dist * 0.16),
                              }
                        }
                      >
                        {isMid ? fastDisplayed : FAST_TEXT}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sub-beat 5B: I MAKE IT GOOD. + Hand-drawn Pen Underline */}
            {goodVisible && (
              <div className="relative z-10 flex flex-col items-center justify-center">
                {/* I MAKE IT */}
                <div className="font-display font-black uppercase text-[clamp(32px,5.2vw,96px)] leading-[0.9] tracking-[-0.04em] mb-2 md:mb-3">
                  {goodWords.map((word, i) => {
                    const enter = easeOutExpo(seg(tlTime, 18.1 + i * 0.07, 19.0 + i * 0.07));
                    return (
                      <span
                        key={word}
                        className="inline-block overflow-clip align-bottom mr-[0.22em] last:mr-0"
                      >
                        <span
                          className="inline-block will-change-transform"
                          style={{
                            transform: `translate3d(0, ${((1 - enter) * 125).toFixed(2)}%, 0)`,
                          }}
                        >
                          {word}
                        </span>
                      </span>
                    );
                  })}
                </div>

                {/* Massive GOOD + Lavender Square Period + Pen Underline */}
                <div className="inline-flex items-baseline font-display font-black uppercase text-[clamp(74px,19vw,310px)] leading-[0.8] tracking-[-0.05em]">
                  <span ref={goodWordRef} className="relative inline-block">
                    {goodChars.map((ch, i) => {
                      const enter = easeOutExpo(
                        seg(tlTime, 18.3 + i * 0.08, 19.45 + i * 0.08)
                      );
                      return (
                        <span key={i} className="inline-block overflow-clip align-bottom">
                          <span
                            className="inline-block will-change-transform"
                            style={{
                              transform: `translate3d(0, ${((1 - enter) * 125).toFixed(2)}%, 0)`,
                            }}
                          >
                            {ch}
                          </span>
                        </span>
                      );
                    })}

                    {/* Hand-drawn SVG Lavender Underline */}
                    <svg
                      className="absolute left-0 w-full overflow-visible pointer-events-none"
                      style={{
                        top: "calc(100% + 4px)",
                        height: "clamp(16px, 2.2vw, 34px)",
                      }}
                      viewBox="0 0 300 24"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M3 15 C 60 7, 120 21, 180 12 S 270 9, 297 13"
                        fill="none"
                        stroke="#B4A1FB"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray="320"
                        strokeDashoffset={(1 - underlineDrawP) * 320}
                      />
                    </svg>
                  </span>

                  {/* Lavender Square Period */}
                  <span
                    ref={endSqRef}
                    className="inline-block w-[0.16em] h-[0.16em] bg-[#B4A1FB] ml-[0.06em] will-change-transform"
                    style={{
                      transform: `scale(${Math.max(0, endSqScale).toFixed(3)})`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating Lavender Multiplayer Cursor ("Janvi") + Pen Mode + Click Ripple */}
        {cursorState.opacity > 0.01 && (
          <div
            className="mf-cur absolute top-0 left-0 z-30 pointer-events-none will-change-transform"
            style={{
              opacity: cursorState.opacity,
              transform: `translate3d(${cursorState.x.toFixed(1)}px, ${cursorState.y.toFixed(
                1
              )}px, 0) scale(${cursorState.clickScale})`,
            }}
            aria-hidden="true"
          >
            {/* Click Ripple Ring */}
            {cursorState.rippleProgress >= 0 && (
              <span
                className="absolute -left-[14px] -top-[14px] w-[28px] h-[28px] rounded-full border-[1.5px] border-[#B4A1FB] pointer-events-none"
                style={{
                  transform: `scale(${(0.3 + easeOutExpo(cursorState.rippleProgress) * 1.3).toFixed(
                    3
                  )})`,
                  opacity: 1 - cursorState.rippleProgress,
                }}
              />
            )}

            {cursorState.isPen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="-mt-4 -ml-0.5">
                <path
                  d="M3 21L7.5 19.5L19.5 7.5C20.3 6.7 20.3 5.4 19.5 4.6L19.4 4.5C18.6 3.7 17.3 3.7 16.5 4.5L4.5 16.5L3 21Z"
                  fill="#B4A1FB"
                  stroke="#0C0815"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path d="M14 7L17 10" stroke="#0C0815" strokeWidth="1.4" />
              </svg>
            ) : (
              <svg width="18" height="20" viewBox="0 0 18 20" fill="#B4A1FB">
                <path
                  d="M1 1L16 9.5L9 11.5L6.5 18.5L1 1Z"
                  stroke="#0C0815"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            <span
              className={`absolute top-4 px-2 py-0.5 font-mono text-[11px] font-medium bg-[#B4A1FB] text-[#0B0911] whitespace-nowrap shadow-sm ${
                cursorState.isFlip ? "right-4" : "left-3"
              }`}
            >
              {BRAND.firstName}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
