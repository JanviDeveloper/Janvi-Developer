"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ALL_WORK_PROJECTS, ProjectItem } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";
import { HudChrome } from "@/components/HudChrome";
import { Navbar } from "@/components/Navbar";
import { CinematicIntro } from "@/components/CinematicIntro";
import { WebGLStage } from "@/components/WebGLStage";
import { HeroIdentity } from "@/components/HeroIdentity";
import { SelectedWork } from "@/components/SelectedWork";
import { CaseStudyModal } from "@/components/CaseStudyModal";
import { ManifestoSection } from "@/components/ManifestoSection";
import { ServicesSection } from "@/components/ServicesSection";
import { AboutSection } from "@/components/AboutSection";
import { ContactFooter } from "@/components/ContactFooter";

gsap.registerPlugin(ScrollTrigger);

export default function HomePage() {
  const lenisRef = useRef<Lenis | null>(null);
  const identityRef = useRef<HTMLElement | null>(null);

  const [introVisible, setIntroVisible] = useState(true);
  const [introProgress, setIntroProgress] = useState(0);
  const [introChapterIdx, setIntroChapterIdx] = useState(0);

  const [soundOn, setSoundOn] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [disciplineProgress, setDisciplineProgress] = useState(0);
  const [activeChapterIndex, setActiveChapterIndex] = useState(1);
  const [activeSection, setActiveSection] = useState("identity");
  const [heroVisible, setHeroVisible] = useState(true);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [glitchCount, setGlitchCount] = useState(0);

  useEffect(() => {
    const unsubscribe = soundEngine.subscribe(setSoundOn);

    // Restore persisted sound preference cleanly and unlock AudioContext on first gesture
    if (soundEngine.getStoredPreference()) {
      soundEngine.setEnabled(true, false);
    }

    const onUnlockGesture = () => {
      soundEngine.unlockFromGesture();
    };
    window.addEventListener("pointerdown", onUnlockGesture, { passive: true });
    window.addEventListener("keydown", onUnlockGesture, { passive: true });

    // M hotkey toggles sound globally; Escape / keystrokes respect active inputs
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (!isInput && (e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        soundEngine.setEnabled(!soundEngine.isEnabled());
      } else if (!isInput && e.key.length === 1) {
        soundEngine.playKey(0.5);
      }
    };

    const onVisibility = () => {
      soundEngine.handleVisibilityChange();
    };

    // Global spatial hover & click SFX across interactive elements
    let lastHoverHost: HTMLElement | null = null;
    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as HTMLElement | null;
      const host = target?.closest(
        "a, button, [role='button'], .svc-row, [data-cursor-box]"
      ) as HTMLElement | null;
      if (!host) {
        lastHoverHost = null;
        return;
      }
      if (host === lastHoverHost) return;
      lastHoverHost = host;
      soundEngine.playHover(e.clientX / Math.max(1, window.innerWidth));
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const host = target?.closest("a, button, [role='button']") as HTMLElement | null;
      if (!host || host.hasAttribute("data-sound-toggle")) return;
      soundEngine.playClick(e.clientX / Math.max(1, window.innerWidth));
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      unsubscribe();
      window.removeEventListener("pointerdown", onUnlockGesture);
      window.removeEventListener("keydown", onUnlockGesture);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  // Sync active chapter chord to ambient harmonic pad
  useEffect(() => {
    const chIdx = introVisible ? introChapterIdx : activeChapterIndex;
    soundEngine.setChapter(chIdx);
  }, [activeChapterIndex, introChapterIdx, introVisible]);

  // Initialize Lenis smooth scroll + GSAP ScrollTrigger sync
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    document.documentElement.classList.add("lenis");

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      document.documentElement.classList.remove("lenis");
    };
  }, []);

  // Open project if URL hash matches any project id on mount
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    const found = ALL_WORK_PROJECTS.find((p) => p.id === hash);
    if (found) {
      setIntroVisible(false);
      setActiveProject(found);
    }
  }, []);

  // Scroll tracking for HUD timecode, chapter indicator, scroll-velocity audio, and Hero->Discipline progress
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();

    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const now = performance.now();
      const dt = Math.max(0.016, (now - lastScrollTime) / 1000);
      const pxPerSec = Math.abs(y - lastScrollY) / dt;
      lastScrollY = y;
      lastScrollTime = now;
      soundEngine.onScrollVelocity(pxPerSec);

      const totalP = docHeight > 0 ? Math.max(0, Math.min(1, y / docHeight)) : 0;
      setScrollProgress(totalP);

      // Compute Hero -> Discipline progress
      const idEl = identityRef.current;
      let dp = 0;
      if (idEl) {
        const rect = idEl.getBoundingClientRect();
        const run = Math.max(1, rect.height - window.innerHeight);
        dp = Math.max(0, Math.min(1, -rect.top / run));
        setDisciplineProgress(dp);
        setHeroVisible(rect.bottom > 0);
      }

      // Determine active chapter & section
      const workEl = document.getElementById("work");
      const mfEl = document.getElementById("manifesto");
      const svcEl = document.getElementById("services");
      const abtEl = document.getElementById("about");
      const cntEl = document.getElementById("contact");

      const mid = window.innerHeight * 0.42;

      if (cntEl && cntEl.getBoundingClientRect().top <= mid) {
        setActiveChapterIndex(7);
        setActiveSection("contact");
      } else if (abtEl && abtEl.getBoundingClientRect().top <= mid) {
        setActiveChapterIndex(6);
        setActiveSection("about");
      } else if (svcEl && svcEl.getBoundingClientRect().top <= mid) {
        setActiveChapterIndex(5);
        setActiveSection("services");
      } else if (mfEl && mfEl.getBoundingClientRect().top <= mid) {
        setActiveChapterIndex(4);
        setActiveSection("manifesto");
      } else if (workEl && workEl.getBoundingClientRect().top <= mid) {
        setActiveChapterIndex(3);
        setActiveSection("work");
      } else if (dp >= 0.64) {
        setActiveChapterIndex(2);
        setActiveSection("identity");
      } else {
        setActiveChapterIndex(1);
        setActiveSection("identity");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.setEnabled(!soundEngine.isEnabled());
  }, []);

  const handleOpenProject = useCallback((project: ProjectItem) => {
    soundEngine.playOpen();
    setActiveProject(project);
  }, []);

  const handleNavigate = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.25 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleCloseProject = useCallback(() => {
    soundEngine.playClose();
    setActiveProject(null);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  return (
    <main className="relative min-h-screen bg-[#0C0815] text-[#EDECF1]">
      {/* Fixed 3D Three.js Stage */}
      <WebGLStage
        disciplineProgress={disciplineProgress}
        heroVisible={heroVisible && !introVisible}
        introVisible={introVisible}
        glitchTrigger={glitchCount}
      />

      {/* Persistent Viewport HUD Chrome + Custom Figma Cursor */}
      <HudChrome
        activeChapterIndex={introVisible ? introChapterIdx : activeChapterIndex}
        scrollProgress={scrollProgress}
        introActive={introVisible}
        introProgress={introProgress}
      />

      {/* Fixed Top Navigation + Mobile Menu Drawer */}
      {!introVisible && (
        <Navbar
          activeSection={activeSection}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onReplayFilm={() => {
            soundEngine.playOpen();
            setIntroProgress(0);
            setIntroChapterIdx(0);
            setIntroVisible(true);
          }}
          onNavigate={handleNavigate}
        />
      )}

      {/* 02. Cinematic Intro / Brand Film */}
      <CinematicIntro
        visible={introVisible}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onProgress={(p, chIdx) => {
          setIntroProgress(p);
          setIntroChapterIdx(chIdx);
        }}
        onComplete={() => setIntroVisible(false)}
      />

      {/* 03. Main Hero & 04. Discipline */}
      <HeroIdentity
        sectionRef={identityRef}
        disciplineProgress={disciplineProgress}
        onWatchFilm={() => {
          soundEngine.playOpen();
          setIntroProgress(0);
          setIntroChapterIdx(0);
          setIntroVisible(true);
        }}
        onSeeWork={() => handleNavigate("work")}
        onConnect={() => handleNavigate("contact")}
        onTitleHover={() => {
          soundEngine.playGlitch();
          setGlitchCount((c) => c + 1);
        }}
      />

      {/* 05. Selected Work / Sticky Stacked Portfolio */}
      <SelectedWork onOpenProject={handleOpenProject} />

      {/* 06. Manifesto */}
      <ManifestoSection />

      {/* 07. Services & 08. Tools / Stack Ticker */}
      <ServicesSection />

      {/* 09. About Section */}
      <AboutSection />

      {/* 10. Contact & 11. Footer */}
      <ContactFooter
        onBackToTop={() => {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { duration: 1.4 });
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />

      {/* Interactive Case Study Modal */}
      <CaseStudyModal
        project={activeProject}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onClose={handleCloseProject}
        onSelectProject={(p) => setActiveProject(p)}
      />
    </main>
  );
}
