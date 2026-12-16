import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { disposeObject3D, isSoftwareRenderer, startThreeLoop } from "@/lib/three-utils";

const MOVE_COLORS = [
  0xfacc15, // 01 yellow-gold
  0x3b82f6, // 02 gemini blue
  0xf97316, // 03 claude orange
  0xfde047, // 04 warm yellow
  0x60a5fa, // 05 sky blue
  0xfb923c, // 06 warm orange
  0xfacc15, // 07 gold
  0x3b82f6, // 08 blue
  0xf97316, // 09 orange
  0xfde047, // 10 finale gold
] as const;

const _tmpColor = new THREE.Color();

export function MovesStage3D({ activeIndex, total = 10 }: { activeIndex: number; total?: number }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const targetStepRef = useRef(activeIndex);
  const prevIndexRef = useRef(activeIndex);
  const pulseRef = useRef(0);

  useEffect(() => {
    const prev = ((prevIndexRef.current % total) + total) % total;
    const next = ((activeIndex % total) + total) % total;
    let diff = next - prev;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    targetStepRef.current += diff;
    prevIndexRef.current = next;
    pulseRef.current = 1;
  }, [activeIndex, total]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const isSw = isSoftwareRenderer(renderer);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 1.05, 8.6);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x0f172a, 1.15);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(4, 7, 6);
    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    fillLight.position.set(-4, -3, 5);
    const accentLight = new THREE.PointLight(0xfacc15, 14, 22);
    accentLight.position.set(0, 0.5, 3.8);
    const rimLeft = new THREE.PointLight(0x3b82f6, 10, 20);
    rimLeft.position.set(-5.5, 2, -2);
    const rimRight = new THREE.PointLight(0xf97316, 10, 20);
    rimRight.position.set(5.5, -1.5, -2);
    scene.add(hemi, keyLight, fillLight, accentLight, rimLeft, rimRight);

    const stageRig = new THREE.Group();
    stageRig.rotation.x = 0.24;
    scene.add(stageRig);

    // Outer calibrated holographic dial ring
    const outerRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.82,
      clearcoat: 0.4,
    });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.032, 12, 96), outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    stageRig.add(outerRing);

    // Secondary tilted gyroscopic arc
    const gyroRingMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.28,
      roughness: 0.26,
      metalness: 0.78,
      transparent: true,
      opacity: 0.72,
    });
    const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.024, 10, 84), gyroRingMat);
    gyroRing.rotation.x = Math.PI / 2.25;
    gyroRing.rotation.y = 0.28;
    stageRig.add(gyroRing);

    // Inner dashed segmented ticks
    const tickGroup = new THREE.Group();
    const tickGeo = new THREE.BoxGeometry(0.035, 0.02, 0.22);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.42,
    });
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.set(Math.sin(a) * 2.95, 0, Math.cos(a) * 2.95);
      tick.rotation.y = a;
      tickGroup.add(tick);
    }
    stageRig.add(tickGroup);

    // 10 orbiting node beacons representing the 10 moves
    const carouselGroup = new THREE.Group();
    stageRig.add(carouselGroup);

    const nodeGeo = new THREE.OctahedronGeometry(0.17, 0);
    const haloGeo = new THREE.TorusGeometry(0.28, 0.018, 8, 28);
    const nodes: { group: THREE.Group; core: THREE.Mesh; halo: THREE.Mesh; baseAngle: number }[] =
      [];

    for (let i = 0; i < total; i++) {
      const baseAngle = (i / total) * Math.PI * 2;
      const g = new THREE.Group();
      g.position.set(Math.sin(baseAngle) * 3.25, 0, Math.cos(baseAngle) * 3.25);

      const colorHex = MOVE_COLORS[i % MOVE_COLORS.length]!;
      const core = new THREE.Mesh(
        nodeGeo,
        new THREE.MeshPhysicalMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.24,
          roughness: 0.18,
          metalness: 0.65,
          clearcoat: 0.8,
        }),
      );
      const halo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.4,
        }),
      );
      halo.rotation.x = Math.PI / 2;
      g.add(core, halo);
      carouselGroup.add(g);
      nodes.push({ group: g, core, halo, baseAngle });
    }

    // Expanding shockwave ring on move change
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.54, 56), shockMat);
    shockRing.rotation.x = Math.PI / 2;
    stageRig.add(shockRing);

    let mx = 0;
    let my = 0;
    const onPointer = (e: PointerEvent) => {
      mx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      my = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const resize = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 1.25 ? 10.2 : 8.6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const onLost = (ev: Event) => {
      ev.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    let currentStep = targetStepRef.current;
    let shockPhase = 1;

    const stopLoop = startThreeLoop(renderer, isSw, (elapsed, dt) => {
      currentStep = THREE.MathUtils.damp(currentStep, targetStepRef.current, 6.5, dt);
      const activeIdx = ((Math.round(targetStepRef.current) % total) + total) % total;
      const targetColorHex = MOVE_COLORS[activeIdx % MOVE_COLORS.length]!;
      _tmpColor.setHex(targetColorHex);
      accentLight.color.lerp(_tmpColor, Math.min(1, dt * 5));
      shockMat.color.copy(accentLight.color);

      if (pulseRef.current > 0.5) {
        pulseRef.current = 0;
        shockPhase = 0;
      }
      shockPhase = Math.min(1, shockPhase + dt * 1.9);
      shockRing.scale.setScalar(0.8 + shockPhase * 2.2);
      shockMat.opacity = (1 - shockPhase) * 0.42;

      const stepAngle = -(currentStep / total) * Math.PI * 2;
      carouselGroup.rotation.y = stepAngle;
      tickGroup.rotation.y = stepAngle * 0.5 + elapsed * 0.08;
      gyroRing.rotation.z = elapsed * 0.35;

      stageRig.rotation.y = THREE.MathUtils.damp(stageRig.rotation.y, mx * 0.16, 4.5, dt);
      stageRig.rotation.x = THREE.MathUtils.damp(stageRig.rotation.x, 0.24 - my * 0.1, 4.5, dt);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]!;
        const isCurrent = i === activeIdx;
        const targetScale = isCurrent ? 1.55 : 0.82;
        const nextScale = THREE.MathUtils.damp(n.group.scale.x, targetScale, 8, dt);
        n.group.scale.setScalar(nextScale);
        n.group.position.y = Math.sin(elapsed * 2.2 + i * 0.6) * 0.1 + (isCurrent ? 0.18 : 0);
        n.core.rotation.y = elapsed * (isCurrent ? 2.1 : 0.7) + i;
        n.core.rotation.x = elapsed * 0.6;
        const mat = n.core.material as THREE.MeshPhysicalMaterial;
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          isCurrent ? 0.72 : 0.18,
          6,
          dt,
        );
        (n.halo.material as THREE.MeshBasicMaterial).opacity = isCurrent ? 0.85 : 0.24;
      }

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, [total]);

  return (
    <div className={`moves-stage-3d ${fallback ? "fallback" : ""}`} aria-hidden>
      {!fallback && <div ref={mountRef} className="moves-stage-3d-canvas" />}
    </div>
  );
}
