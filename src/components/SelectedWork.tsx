"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ALL_WORK_PROJECTS,
  PROJECTS,
  ProjectItem,
  WorkCategory,
} from "@/data/portfolio";
import { SwapText } from "./SwapText";
import { soundEngine } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

interface SelectedWorkProps {
  onOpenProject: (project: ProjectItem) => void;
}

const CATEGORIES: Array<"ALL" | WorkCategory> = [
  "ALL",
  "CORPORATE & B2B",
  "FASHION & LIFESTYLE",
  "CREATIVE & EVENTS",
  "HEALTH & WELLNESS",
  "TECH & SERVICES",
];

function ProjectSingleVisual({ project }: { project: ProjectItem }) {
  return (
    <div className="relative w-full h-full bg-[#090711] overflow-hidden">
      <img
        src={project.image}
        alt={`${project.title} — ${project.type}`}
        className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C0815]/80 via-[#0C0815]/10 to-[#0C0815]/30 pointer-events-none" />
      <div className="wk-tag absolute top-4 left-4 z-20 px-2.5 py-1 bg-[#0C0815]/85 border border-[#EDECF1]/25 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#EDECF1]">
        {project.tag}
      </div>
      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 pointer-events-none">
        <div>
          <div className="mono text-[10px] text-[#B4A1FB] mb-1">
            {project.category}
          </div>
          <div className="font-display font-black uppercase text-xl md:text-3xl tracking-[-0.03em] text-[#EDECF1]">
            {project.title}
          </div>
        </div>
        <span className="mono text-[10px] bg-[#0C0815]/85 px-2.5 py-1 border border-[#EDECF1]/30 text-[#EDECF1] shrink-0">
          {project.domain}
        </span>
      </div>
    </div>
  );
}

/**
 * Reference Screenshot 2: 5-card curved 3D horizontal fan with rounded corners + mirror floor reflection
 * used on the lead showcase card (01 / 06).
 */
function ProjectFanShowcase({
  project,
  featuredIndex,
}: {
  project: ProjectItem;
  featuredIndex: number;
}) {
  const [activeOffset, setActiveOffset] = useState(0);

  // Pick 5 real project images centered around this project
  const fanSlides = useMemo(() => {
    const pIdx = ALL_WORK_PROJECTS.findIndex((p) => p.id === project.id);
    const total = ALL_WORK_PROJECTS.length;
    return [-2, -1, 0, 1, 2].map((delta) => {
      const idx = (pIdx + delta + total) % total;
      return ALL_WORK_PROJECTS[idx];
    });
  }, [project.id]);

  // Keep project's own card centered; cycle only while hovering the showcase frame
  const [hoveredFan, setHoveredFan] = useState(false);

  useEffect(() => {
    if (!hoveredFan) {
      setActiveOffset(0);
      return;
    }
    const id = window.setInterval(() => {
      setActiveOffset((v) => (v + 1) % 5);
    }, 2400);
    return () => window.clearInterval(id);
  }, [hoveredFan]);

  return (
    <div
      className="relative w-full h-full bg-[#090612] flex flex-col items-center justify-center overflow-hidden px-3 md:px-6"
      onPointerEnter={() => setHoveredFan(true)}
      onPointerLeave={() => setHoveredFan(false)}
    >
      {/* Ambient top-center night violet stage glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 75% 58% at 50% 34%, rgba(56, 31, 108, 0.55) 0%, rgba(16, 10, 29, 0.92) 60%, #07050D 100%)",
        }}
      />

      {/* Curved 3D Fan of 5 Website Cards */}
      <div
        className="relative z-10 w-full h-[68%] flex items-center justify-center"
        style={{ perspective: "1300px" }}
      >
        {fanSlides.map((slide, idx) => {
          const rawPos = ((idx - activeOffset + 5) % 5) - 2; // -2 .. +2
          const abs = Math.abs(rawPos);
          const isCenter = rawPos === 0;
          return (
            <div
              key={`${slide.id}-${idx}`}
              className="absolute w-[48%] md:w-[34%] aspect-[4/5] rounded-[12px] overflow-hidden border transition-all duration-700 ease-out shadow-2xl bg-[#110D1D]"
              style={{
                borderColor: isCenter
                  ? "rgba(237, 236, 241, 0.42)"
                  : "rgba(237, 236, 241, 0.16)",
                transform: `translateX(${rawPos * 62}%) translateZ(${
                  -abs * 75
                }px) rotateY(${rawPos * -11}deg) scale(${1 - abs * 0.08})`,
                zIndex: 10 - abs,
                opacity: 1 - abs * 0.14,
              }}
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090612]/90 via-transparent to-[#090612]/35" />
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between font-mono text-[8.5px] text-[#EDECF1]/85">
                <span className="px-1.5 py-0.5 bg-[#0C0815]/80 border border-[#EDECF1]/20">
                  {slide.num}
                </span>
                <span className="px-1.5 py-0.5 bg-[#0C0815]/80 text-[#B4A1FB]">
                  {slide.category.split(" ")[0]}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3">
                <div className="font-display font-black uppercase text-[12px] md:text-[15px] leading-[0.95] text-[#EDECF1] truncate">
                  {slide.title}
                </div>
                <div className="font-mono text-[8.5px] text-[#A4A2A9] truncate mt-0.5">
                  {slide.domain}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Glossy Mirror Floor Reflection (matching Screenshot 2) */}
      <div
        className="relative z-10 w-full h-[18%] flex items-start justify-center overflow-hidden pointer-events-none opacity-30 -mt-1"
        style={{
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)",
        }}
      >
        {fanSlides.map((slide, idx) => {
          const rawPos = ((idx - activeOffset + 5) % 5) - 2;
          const abs = Math.abs(rawPos);
          return (
            <div
              key={`ref-${slide.id}-${idx}`}
              className="absolute w-[48%] md:w-[34%] aspect-[4/5] rounded-[12px] overflow-hidden transition-all duration-700 ease-out"
              style={{
                transform: `translateX(${rawPos * 62}%) scaleY(-0.55) scaleX(${
                  1 - abs * 0.08
                })`,
                transformOrigin: "top center",
                filter: "blur(2px)",
              }}
            >
              <img
                src={slide.image}
                alt=""
                className="w-full h-full object-cover object-top"
              />
            </div>
          );
        })}
      </div>

      {/* Bottom-left live domain & counter pill (like "Airback / ad 01 of 21") */}
      <div className="absolute bottom-4 left-4 z-20 px-2.5 py-1 bg-[#0C0815]/90 border border-[#EDECF1]/20 font-mono text-[10.5px] text-[#EDECF1]">
        {project.domain} / 0{featuredIndex + 1} of 06
      </div>
    </div>
  );
}

export function SelectedWork({ onOpenProject }: SelectedWorkProps) {
  const stackRef = useRef<HTMLDivElement>(null);
  const [activeCat, setActiveCat] = useState<"ALL" | WorkCategory>("ALL");
  const [query, setQuery] = useState("");
  const [hoveredArchive, setHoveredArchive] = useState<{
    project: ProjectItem;
    dir: "top" | "bottom";
  } | null>(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".wk-item");
      items.forEach((item, index) => {
        if (index === items.length - 1) return;
        const inner = item.querySelector(".wk-inner");
        const shade = item.querySelector(".wk-shade");
        const nextItem = items[index + 1];
        if (!inner || !nextItem) return;

        gsap
          .timeline({
            scrollTrigger: {
              trigger: nextItem,
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
          })
          .to(
            inner,
            {
              rotation: -4.5,
              yPercent: -12,
              scale: 0.94,
              ease: "none",
            },
            0
          )
          .to(
            shade,
            {
              opacity: 0.38,
              ease: "none",
            },
            0
          );
      });
    }, stackRef);

    return () => ctx.revert();
  }, []);

  const filteredProjects = useMemo(() => {
    return ALL_WORK_PROJECTS.filter((p) => {
      const matchesCat = activeCat === "ALL" || p.category === activeCat;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.services.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeCat, query]);

  const handleFrameMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1200px) rotateY(${rx * 10}deg) rotateX(${-ry * 8}deg)`;
  };

  const handleFrameLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = "perspective(1200px) rotateY(0deg) rotateX(0deg)";
  };

  return (
    <section
      id="work"
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] border-t border-[#EDECF1]/30 -mt-[100vh]"
    >
      {/* Work Section Header */}
      <div className="work-head px-[var(--m)] pt-24 md:pt-32 pb-14">
        <div className="eyebrow mb-8">
          <span className="eyebrow-box">04</span>
          <span>SELECTED WORK</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-9">
            <h2 id="h-work" className="sec-title">
              SELECTED
              <br />
              WORK<span className="sq" />
            </h2>
          </div>
          <div className="md:col-span-3">
            <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.45] m-0">
              Selected projects across web, e-commerce, brand and film — plus all{" "}
              {ALL_WORK_PROJECTS.length} live client websites in the index below.
            </p>
          </div>
        </div>

        {/* Quick-jump index */}
        <div className="work-index hidden md:grid grid-cols-6 gap-4 mt-14 pt-5 border-t border-[var(--line)]">
          {PROJECTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundEngine.playTick(540, 0.03);
                const el = document.getElementById(`wk-${p.id}`);
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="swap-trigger text-left font-mono text-[length:var(--t-label)] text-[#A4A2A9] hover:text-[#EDECF1] transition-colors flex items-center gap-2 truncate"
            >
              <span className="text-[#B4A1FB]">0{i + 1}</span>
              <SwapText text={p.title.split(" ")[0]} />
            </button>
          ))}
        </div>
      </div>

      {/* Sticky Stacked Project Cards (Exact Screenshot 2 Layout + 5-Card Curved Fan) */}
      <div ref={stackRef} className="wk-stack relative">
        {PROJECTS.map((project, idx) => {
          const isEven = idx % 2 === 1;
          return (
            <article
              key={project.id}
              id={`wk-${project.id}`}
              className="wk-item sticky top-0 min-h-[100vh] w-full flex items-center overflow-hidden border-t border-[#EDECF1]/12"
              style={{ backgroundColor: project.tint }}
            >
              <div className="wk-shade absolute inset-0 bg-[#040306] opacity-0 pointer-events-none z-30" />

              <div className="wk-inner relative z-10 w-full px-[var(--m)] py-20 md:pt-20 md:pb-24 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-[2.2vw] items-center origin-center will-change-transform">
                {/* Media Frame (8 Cols) */}
                <div
                  className={`${
                    isEven ? "md:col-span-8 md:order-1" : "md:col-span-8 md:order-2"
                  } order-1`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    data-cursor-box="true"
                    data-cursor-label="VIEW CASE →"
                    onClick={() => {
                      soundEngine.playTick(620, 0.04);
                      onOpenProject(project);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onOpenProject(project);
                      }
                    }}
                    onPointerMove={handleFrameMove}
                    onPointerLeave={handleFrameLeave}
                    className="wk-frame group relative w-full h-[320px] md:h-[min(70vh,46vw)] border border-[#EDECF1]/16 overflow-hidden transition-transform duration-300 ease-out cursor-pointer"
                  >
                    <div className="wk-par w-full h-full">
                      {idx === 0 ? (
                        <ProjectFanShowcase project={project} featuredIndex={idx} />
                      ) : (
                        <ProjectSingleVisual project={project} />
                      )}
                    </div>

                    <div className="wk-sel hidden md:block absolute inset-0 border border-white/0 group-hover:border-white/75 transition-colors duration-300 pointer-events-none z-20" />
                  </div>
                </div>

                {/* Project Info (4 Cols — Screenshot 2 Metadata Spec Layout) */}
                <div
                  className={`wk-info flex flex-col justify-center ${
                    isEven ? "md:col-span-4 md:order-2" : "md:col-span-4 md:order-1"
                  } order-2`}
                >
                  <div className="mono text-[#A4A2A9] mb-3">0{idx + 1} / 06</div>

                  <h3 className="wk-title mb-6">{project.title}</h3>

                  {/* 1px divider + TYPE / SERVICES rows like Screenshot 2 */}
                  <div className="border-t border-[var(--line)] pt-5 mb-5 space-y-2.5">
                    <div className="grid grid-cols-[88px_1fr] items-center gap-3 mono text-[10.5px]">
                      <span className="text-[#A4A2A9]/75">TYPE</span>
                      <span className="flex flex-wrap items-center gap-2 text-[#EDECF1]">
                        <span>{project.type}</span>
                        {project.badge && (
                          <span className="px-2 py-0.5 border border-[#EDECF1]/35 text-[#EDECF1]/85 text-[9.5px]">
                            {project.badge}
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-[88px_1fr] items-start gap-3 mono text-[10.5px]">
                      <span className="text-[#A4A2A9]/75">SERVICES</span>
                      <span className="text-[#EDECF1]/90">{project.services}</span>
                    </div>
                  </div>

                  <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.5] mb-8 max-w-[38ch]">
                    {project.desc}
                  </p>

                  <div className="flex flex-wrap items-center gap-5">
                    <button
                      type="button"
                      className="px-5 py-3 border border-[#EDECF1]/35 bg-transparent text-[#EDECF1] font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#EDECF1] hover:text-[#0B0911] transition-colors"
                      onClick={() => {
                        soundEngine.playTick(620, 0.04);
                        onOpenProject(project);
                      }}
                    >
                      VIEW CASE →
                    </button>

                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => soundEngine.playTick(560, 0.03)}
                      className="mono text-[#A4A2A9] hover:text-[#B4A1FB] transition-colors"
                    >
                      VISIT LIVE ↗
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* COMPLETE ARCHIVE — ALL 31 LIVE PROJECTS */}
      <div
        id="all-work"
        className="relative z-20 bg-[#0C0815] px-[var(--m)] py-24 md:py-32 border-t border-[#EDECF1]/25"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <div className="eyebrow mb-4">
              <span className="eyebrow-box">ARCHIVE</span>
              <span>ALL {ALL_WORK_PROJECTS.length} CLIENT WEBSITES</span>
            </div>
            <h3 className="font-display font-black uppercase text-[clamp(34px,5.2vw,84px)] leading-[0.88] tracking-[-0.04em] m-0">
              COMPLETE INDEX<span className="sq" />
            </h3>
          </div>

          <div className="w-full md:w-[320px]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="FILTER BY NAME OR DOMAIN..."
              aria-label="Filter projects"
              className="w-full bg-[#140C23]/60 border border-[#EDECF1]/25 focus:border-[#B4A1FB] outline-none px-4 py-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#EDECF1] placeholder:text-[#A4A2A9]/60 transition-colors"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-10">
          {CATEGORIES.map((cat) => {
            const count =
              cat === "ALL"
                ? ALL_WORK_PROJECTS.length
                : ALL_WORK_PROJECTS.filter((p) => p.category === cat).length;
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundEngine.playTick(540, 0.03);
                  setActiveCat(cat);
                }}
                className={`px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] border transition-colors ${
                  active
                    ? "bg-[#B4A1FB] text-[#0B0911] border-[#B4A1FB]"
                    : "bg-transparent text-[#A4A2A9] border-[#EDECF1]/20 hover:border-[#EDECF1]/60 hover:text-[#EDECF1]"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* 31-Project Numbered Editorial Rows with Thumbnails */}
        <div className="border-t border-[var(--line)]">
          {filteredProjects.map((project) => {
            const isHovered = hoveredArchive?.project.id === project.id;
            const dir = isHovered ? hoveredArchive.dir : "bottom";
            return (
              <div
                key={project.id}
                data-dir={dir}
                onPointerEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const d =
                    e.clientY - rect.top < rect.height / 2 ? "top" : "bottom";
                  setHoveredArchive({ project, dir: d });
                  setPreviewPos({ x: e.clientX, y: e.clientY });
                }}
                onPointerMove={(e) => {
                  setPreviewPos({ x: e.clientX, y: e.clientY });
                }}
                onPointerLeave={() => setHoveredArchive(null)}
                className={`svc-row py-4 md:py-5 px-2 md:px-4 ${
                  isHovered ? "is-hover" : ""
                }`}
              >
                <div className="svc-wipe" aria-hidden="true" />

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-[4vw_96px_1.4fr_1fr_1fr_auto] gap-y-3 gap-x-4 items-center">
                  <div className="mono opacity-70 hidden md:block">
                    {project.num}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTick(600, 0.04);
                      onOpenProject(project);
                    }}
                    className="w-full md:w-[96px] aspect-[16/10] border border-current/25 overflow-hidden bg-[#140C23] shrink-0"
                    aria-label={`Open ${project.title}`}
                  >
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>

                  <div className="flex items-center gap-3">
                    <span className="mono opacity-65 md:hidden">
                      {project.num}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTick(600, 0.04);
                        onOpenProject(project);
                      }}
                      className="text-left font-display font-black uppercase text-[clamp(20px,2vw,32px)] leading-none tracking-[-0.03em]"
                    >
                      {project.title}
                    </button>
                  </div>

                  <div className="mono text-[10.5px] opacity-75">
                    {project.type}
                  </div>

                  <div className="mono text-[10.5px] opacity-75 truncate">
                    {project.domain}
                  </div>

                  <div className="flex items-center gap-5 md:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTick(600, 0.04);
                        onOpenProject(project);
                      }}
                      className="mono text-[10.5px] underline underline-offset-4 hover:opacity-75"
                    >
                      CASE →
                    </button>
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => soundEngine.playTick(660, 0.04)}
                      className="px-3 py-1.5 border border-current font-mono text-[10.5px] uppercase tracking-[0.1em] hover:bg-[#B4A1FB] hover:text-[#0B0911] hover:border-[#B4A1FB] transition-colors whitespace-nowrap"
                    >
                      LIVE SITE ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredProjects.length === 0 && (
            <div className="py-12 text-center mono text-[#A4A2A9]">
              NO PROJECTS MATCHING &ldquo;{query}&rdquo;
            </div>
          )}
        </div>

        {/* Desktop Floating Live Preview Card on Row Hover */}
        {hoveredArchive && (
          <div
            className="hidden lg:block fixed pointer-events-none z-40 w-[300px] aspect-[16/10] border border-[#B4A1FB]/60 bg-[#0C0815] overflow-hidden shadow-2xl"
            style={{
              left: Math.min(
                previewPos.x + 28,
                (typeof window !== "undefined" ? window.innerWidth : 1440) - 340
              ),
              top: Math.max(80, previewPos.y - 110),
            }}
          >
            <img
              src={hoveredArchive.project.image}
              alt=""
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 bg-[#0C0815]/90 border-t border-[#EDECF1]/15 flex items-center justify-between font-mono text-[9.5px] text-[#EDECF1]">
              <span>{hoveredArchive.project.domain}</span>
              <span className="text-[#B4A1FB]">{hoveredArchive.project.num}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
