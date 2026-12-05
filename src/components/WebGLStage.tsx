"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { HERO_ORBIT_TOOLS } from "@/data/portfolio";

interface WebGLStageProps {
  disciplineProgress: number;
  heroVisible: boolean;
}

function drawToolGlyph(ctx: CanvasRenderingContext2D, name: string, cx: number, cy: number) {
  ctx.save();
  ctx.strokeStyle = "#FFFFFF";
  ctx.fillStyle = "#FFFFFF";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const key = name.toLowerCase();
  if (key.includes("meta")) {
    // Infinity loop
    ctx.beginPath();
    ctx.bezierCurveTo(cx - 40, cy - 22, cx - 10, cy - 22, cx, cy);
    ctx.bezierCurveTo(cx + 10, cy + 22, cx + 40, cy + 22, cx + 40, cy);
    ctx.bezierCurveTo(cx + 40, cy - 22, cx + 10, cy - 22, cx, cy);
    ctx.bezierCurveTo(cx - 10, cy + 22, cx - 40, cy + 22, cx - 40, cy);
    ctx.stroke();
  } else if (key.includes("webflow")) {
    ctx.font = "900 italic 66px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("W", cx, cy + 4);
  } else if (key.includes("adobe")) {
    ctx.font = "900 66px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("A", cx, cy + 4);
  } else if (key.includes("framer")) {
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 28);
    ctx.lineTo(cx + 22, cy - 28);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx - 22, cy);
    ctx.lineTo(cx + 22, cy + 28);
    ctx.lineTo(cx - 22, cy + 28);
    ctx.closePath();
    ctx.stroke();
  } else if (key.includes("figma")) {
    // Figma modular circles
    ctx.beginPath();
    ctx.arc(cx - 10, cy - 18, 9, 0, Math.PI * 2);
    ctx.arc(cx + 10, cy - 18, 9, 0, Math.PI * 2);
    ctx.arc(cx - 10, cy, 9, 0, Math.PI * 2);
    ctx.arc(cx + 10, cy, 9, 0, Math.PI * 2);
    ctx.arc(cx - 10, cy + 18, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (key.includes("claude")) {
    // Starburst rays
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 7, cy + Math.sin(ang) * 7);
      ctx.lineTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
      ctx.stroke();
    }
  } else if (key.includes("next")) {
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "700 30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", cx, cy + 2);
  } else {
    // Geometric cube / spark mark
    ctx.strokeRect(cx - 20, cy - 20, 40, 40);
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
  }
  ctx.restore();
}

function createSquareToolCardTexture(code: string, name: string, idx: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Deep obsidian card surface matching reference Screenshot 1
    ctx.fillStyle = "rgba(9, 7, 15, 0.94)";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(237, 236, 241, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);

    // Subtle top-right lavender dot
    ctx.fillStyle = "#B4A1FB";
    ctx.fillRect(228, 18, 8, 8);

    // Top-left FIG code
    ctx.fillStyle = "rgba(164, 162, 169, 0.72)";
    ctx.font = "500 13px monospace";
    ctx.fillText(code, 18, 28);

    // Center crisp white vector glyph
    drawToolGlyph(ctx, name, 128, 114);

    // Clean label below glyph
    ctx.fillStyle = "#EDECF1";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name, 128, 198);

    // Bottom-right micro index
    ctx.fillStyle = "rgba(164, 162, 169, 0.55)";
    ctx.font = "500 12px monospace";
    ctx.textAlign = "right";
    ctx.fillText(`${idx + 1}/11`, 236, 236);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export function WebGLStage({ disciplineProgress, heroVisible }: WebGLStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(disciplineProgress);
  const visibleRef = useRef(heroVisible);

  progressRef.current = disciplineProgress;
  visibleRef.current = heroVisible;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0.3, 11);

    // Deep purple 3D perspective floor grid matching Screenshot 3
    const gridGroup = new THREE.Group();
    const gridBottom = new THREE.GridHelper(48, 28, 0x5c3ea8, 0x3b2768);
    gridBottom.position.y = -3.4;
    (gridBottom.material as THREE.Material).transparent = true;
    (gridBottom.material as THREE.Material).opacity = 0.42;
    gridGroup.add(gridBottom);

    const gridTop = new THREE.GridHelper(48, 28, 0x5c3ea8, 0x2d1d52);
    gridTop.position.y = 4.5;
    (gridTop.material as THREE.Material).transparent = true;
    (gridTop.material as THREE.Material).opacity = 0.16;
    gridGroup.add(gridTop);
    scene.add(gridGroup);

    // Square orbiting 3D Tool Cards arranged in an arc above/around the head
    const orbitGroup = new THREE.Group();
    const cardMeshes: THREE.Mesh[] = [];
    const cardGeo = new THREE.PlaneGeometry(1.42, 1.42);

    HERO_ORBIT_TOOLS.forEach((tool, idx) => {
      const tex = createSquareToolCardTexture(tool.code, tool.name, idx);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(cardGeo, mat);
      const angle = (idx / HERO_ORBIT_TOOLS.length) * Math.PI * 2;
      mesh.userData = {
        baseAngle: angle,
        radiusX: 4.1 + (idx % 2) * 0.55,
        radiusZ: 3.1,
        yBase: 1.05 + Math.sin(idx * 1.3) * 0.65,
      };
      orbitGroup.add(mesh);
      cardMeshes.push(mesh);
    });
    scene.add(orbitGroup);

    let isDragging = false;
    let lastX = 0;
    let dragAngleOffset = 0;
    let targetDragOffset = 0;
    let pointerX = 0;
    let pointerY = 0;

    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-stage-drag]")) {
        isDragging = true;
        lastX = e.clientX;
      }
    };
    const onMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (isDragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        targetDragOffset += dx * 0.006;
      }
    };
    const onUp = () => {
      isDragging = false;
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!visibleRef.current) return;

      const t = clock.getElapsedTime();
      const dp = progressRef.current;

      dragAngleOffset += (targetDragOffset - dragAngleOffset) * 0.08;

      camera.position.x += (pointerX * 0.42 - camera.position.x) * 0.05;
      camera.position.y += (0.3 - pointerY * 0.22 - camera.position.y) * 0.05;
      camera.position.z = 11 - dp * 2.4;
      camera.lookAt(0, 0.1, 0);

      const cardOpacity = Math.max(0, 1 - dp * 1.45);
      cardMeshes.forEach((mesh) => {
        const { baseAngle, radiusX, radiusZ, yBase } = mesh.userData;
        const a = baseAngle + t * 0.13 + dragAngleOffset;
        mesh.position.x = Math.cos(a) * radiusX;
        mesh.position.z = Math.sin(a) * radiusZ - 1.1;
        mesh.position.y = yBase + Math.sin(t * 0.85 + baseAngle) * 0.14;
        mesh.lookAt(camera.position.x * 0.3, mesh.position.y, 13);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = cardOpacity * (mesh.position.z > -0.6 ? 0.96 : 0.45);
      });

      gridGroup.rotation.y = dragAngleOffset * 0.12;
      renderer.render(scene, camera);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", onResize);
      cardGeo.dispose();
      cardMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[1]"
      style={{
        opacity: heroVisible ? 1 - Math.max(0, Math.min(1, (disciplineProgress - 0.25) / 0.35)) : 0,
        transition: "opacity 0.35s ease",
        background:
          "radial-gradient(ellipse 74% 62% at 50% 56%, #1D1234 0%, #140C23 48%, #0C0815 100%)",
      }}
      aria-hidden="true"
    >
      {/* Faint architectural column/row grid overlay matching Screenshot 1 */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(180,161,251,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(180,161,251,0.06) 1px, transparent 1px)",
          backgroundSize: "var(--col) var(--col)",
        }}
      />
      <canvas
        ref={canvasRef}
        className="stage w-full h-full block pointer-events-none"
      />
    </div>
  );
}
