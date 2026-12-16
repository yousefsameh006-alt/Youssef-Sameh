import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeObject3D, isSoftwareRenderer, startThreeLoop } from "@/lib/three-utils";
import { sfx } from "@/lib/sfx";

export function PillHook3D({
  onOpened,
  shake,
}: {
  onOpened: () => void;
  shake: (big?: boolean) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [hovered, setHovered] = useState(false);
  const stateRef = useRef({ opened: false, openAt: 0, hover: false });
  const timerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stateRef.current.hover = hovered;
  }, [hovered]);

  const triggerOpen = useCallback(() => {
    if (stateRef.current.opened) return;
    stateRef.current.opened = true;
    stateRef.current.openAt = performance.now();
    setOpened(true);
    sfx.unlock();
    sfx.startMusic();
    sfx.riser();
    burstTimerRef.current = window.setTimeout(() => {
      sfx.open();
      shake(true);
    }, 260);
    timerRef.current = window.setTimeout(() => {
      onOpened();
    }, 1520);
  }, [onOpened, shake]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "BUTTON") return;
        e.preventDefault();
        triggerOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    };
  }, [triggerOpen]);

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
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 1.12;

    // Wide full-screen camera so bursting halves and particles travel cleanly across the entire page
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    let baseCamZ = 8.4;
    camera.position.set(0, 0.08, baseCamZ);

    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(4, 7, 7);
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a5f, 0.72);
    const blueSide = new THREE.PointLight(0x3b82f6, 26, 22);
    blueSide.position.set(-5.5, 1.2, 3.5);
    const orangeSide = new THREE.PointLight(0xd97757, 26, 22);
    orangeSide.position.set(5.5, 1.2, 3.5);
    const burstLight = new THREE.PointLight(0x38bdf8, 0, 22);
    burstLight.position.set(0, 0, 2.5);
    scene.add(key, hemi, blueSide, orangeSide, burstLight);

    // High-detail realistic clinical two-tone capsule with metallic dosage band & inner liner
    const R = 0.54;
    const H = 0.66;
    const profile: THREE.Vector2[] = [new THREE.Vector2(R, 0), new THREE.Vector2(R, H)];
    for (let a = 0.08; a <= Math.PI / 2 + 0.01; a += Math.PI / 28) {
      profile.push(new THREE.Vector2(R * Math.cos(a), H + R * Math.sin(a)));
    }

    const makeHalf = (color: number, bandColor: number, dir: 1 | -1) => {
      const g = new THREE.Group();
      const lathe = new THREE.LatheGeometry(profile, 56);
      lathe.rotateZ((dir * Math.PI) / 2);

      // Glossy clearcoated outer capsule gel shell
      const shell = new THREE.Mesh(
        lathe,
        new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.12,
          metalness: 0.04,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.35,
        }),
      );

      // Subtle glossy highlight dosage ring around each half
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(R * 1.005, 0.022, 12, 48),
        new THREE.MeshStandardMaterial({
          color: bandColor,
          roughness: 0.22,
          metalness: 0.65,
        }),
      );
      band.rotation.y = Math.PI / 2;
      band.position.x = -dir * 0.28;

      // Brushed titanium locking collar at the center seam
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.13, 40, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.55 }),
      );
      collar.rotateZ(Math.PI / 2);
      collar.position.x = -dir * 0.05;

      // Crisp clean inner pharmaceutical wall revealed when split
      const cap = new THREE.Mesh(
        new THREE.CircleGeometry(R * 0.96, 40),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 }),
      );
      cap.rotateY((-dir * Math.PI) / 2);

      g.add(shell, band, collar, cap);
      return g;
    };

    const leftHalf = makeHalf(0x3b82f6, 0x93c5fd, 1);
    const rightHalf = makeHalf(0xd97757, 0xfdba74, -1);

    // Glowing fracture seam ring
    const seamRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const seamRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 48), seamRingMat);
    seamRing.rotation.y = Math.PI / 2;

    // Luminous core bloom sphere
    const coreFlashMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
    });
    const coreFlash = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), coreFlashMat);
    coreFlash.visible = false;

    // Dual counter-tilted shockwave rings sweeping wide across viewport
    const shockMatA = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const shockA = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.032, 12, 56), shockMatA);
    shockA.visible = false;

    const shockMatB = new THREE.MeshBasicMaterial({
      color: 0xf4a285,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const shockB = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.026, 12, 56), shockMatB);
    shockB.visible = false;

    // 48 multi-shaped clinical micro-granules & sparkling crystals erupting widely
    const coreGroup = new THREE.Group();
    const sphereGeo = new THREE.SphereGeometry(0.064, 12, 12);
    const crystalGeo = new THREE.OctahedronGeometry(0.076, 0);
    const beadColors = [0x38bdf8, 0x2dd4bf, 0xf8fafc, 0x60a5fa, 0xf4a285];
    const beads: {
      mesh: THREE.Mesh;
      dir: THREE.Vector3;
      base: THREE.Vector3;
      speed: number;
      spin: number;
    }[] = [];

    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: beadColors[i % beadColors.length]!,
        emissive: beadColors[i % beadColors.length]!,
        emissiveIntensity: 0.65,
        roughness: 0.16,
      });
      const m = new THREE.Mesh(i % 2 === 0 ? crystalGeo : sphereGeo, mat);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 48);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * 1.15,
        Math.sin(phi) * Math.sin(theta) * 0.9,
        Math.cos(phi) * 0.85,
      ).normalize();
      const base = dir.clone().multiplyScalar(0.14 + (i % 3) * 0.06);
      m.position.copy(base);
      m.scale.setScalar(0.55 + (i % 4) * 0.22);
      coreGroup.add(m);
      beads.push({
        mesh: m,
        dir,
        base,
        speed: 2.3 + (i % 5) * 0.45,
        spin: (i % 2 === 0 ? 1 : -1) * (4.5 + (i % 4)),
      });
    }
    coreGroup.visible = false;

    const pill = new THREE.Group();
    pill.add(leftHalf, rightHalf, seamRing, coreFlash, shockA, shockB, coreGroup);
    pill.scale.setScalar(1.42);
    scene.add(pill);

    // Twin sleek orbital clinical scanner rings
    const ringMatA = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
    });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.014, 12, 80), ringMatA);
    ringA.rotation.set(Math.PI * 0.38, 0.25, 0);

    const ringMatB = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.22,
    });
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.01, 10, 80), ringMatB);
    ringB.rotation.set(-Math.PI * 0.32, -0.35, 0);
    scene.add(ringA, ringB);

    let mx = 0;
    let my = 0;
    const onPointer = (e: PointerEvent) => {
      mx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      my = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const resize = () => {
      const b = el.getBoundingClientRect();
      const w = Math.max(1, b.width);
      const h = Math.max(1, b.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      baseCamZ = w / h < 1 ? 11.4 : 8.4;
      camera.position.z = baseCamZ;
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

    let ry = 0;
    const stopLoop = startThreeLoop(renderer, isSw, (elapsed, dt) => {
      if (!stateRef.current.opened) {
        ry = elapsed * 0.72;
        const targetScale = stateRef.current.hover ? 1.56 : 1.42;
        const nextScale = THREE.MathUtils.lerp(pill.scale.x, targetScale, Math.min(1, dt * 8));
        pill.scale.setScalar(nextScale);
        pill.rotation.set(my * 0.42, ry + mx * 0.55, -0.34 + Math.sin(elapsed) * 0.05);
        pill.position.y = Math.sin(elapsed * 1.5) * 0.1;
        ringA.rotation.z = elapsed * 0.42;
        ringA.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.8) * 0.1;
        ringB.rotation.z = -elapsed * 0.32;
        ringB.rotation.y = -0.35 + Math.cos(elapsed * 0.65) * 0.12;
      } else {
        const dtOpen = (performance.now() - stateRef.current.openAt) / 1000;

        if (dtOpen < 0.26) {
          // Stage 1: Charge, snap horizontal & illuminate fracture ring
          const c = dtOpen / 0.26;
          const vib = Math.sin(dtOpen * 90) * 0.04 * c;
          const targetRy = Math.round(ry / (2 * Math.PI)) * 2 * Math.PI;
          ry += (targetRy - ry) * Math.min(1, dt * 15);
          pill.rotation.set(0, ry, -0.34 * (1 - c) + vib);
          pill.position.set(vib * 0.7, Math.cos(dtOpen * 72) * 0.03 * c, 0);
          pill.scale.setScalar(1.42 + c * 0.18);
          seamRingMat.opacity = c * 0.95;
          seamRing.scale.setScalar(1 + c * 0.4);
          ringA.scale.setScalar(1 - c * 0.25);
          ringMatA.opacity = 0.35 + c * 0.55;
          ringB.scale.setScalar(1 - c * 0.18);
          ringMatB.opacity = 0.25 + c * 0.45;
          burstLight.intensity = c * 30;
        } else {
          // Stage 2 & 3: Wide unclipped open-screen burst across full viewport
          const k = Math.min((dtOpen - 0.26) / 1.18, 1);
          const easeOut = 1 - Math.pow(1 - k, 3);
          const easeBack = 1 + 2.1 * Math.pow(k - 1, 3) + 1.1 * Math.pow(k - 1, 2);

          coreGroup.visible = true;
          coreFlash.visible = true;
          shockA.visible = true;
          shockB.visible = true;

          pill.position.set(0, 0, 0);
          pill.scale.setScalar(1.6 - easeOut * 0.15);
          pill.rotation.set(0, ry + easeOut * 0.18, 0);

          leftHalf.position.x = -easeBack * 2.45;
          leftHalf.position.y = Math.sin(k * Math.PI) * 0.36;
          leftHalf.rotation.z = easeOut * 0.48;
          leftHalf.rotation.y = -easeOut * 0.52;

          rightHalf.position.x = easeBack * 2.45;
          rightHalf.position.y = -Math.sin(k * Math.PI) * 0.28;
          rightHalf.rotation.z = -easeOut * 0.44;
          rightHalf.rotation.y = easeOut * 0.52;

          seamRingMat.opacity = Math.max(0, 1 - k * 3.2);
          seamRing.scale.setScalar(1.4 + k * 3.0);

          coreFlash.scale.setScalar(0.55 + easeOut * 4.2);
          coreFlashMat.opacity = Math.max(0, (1 - k * 1.6) * 0.88);

          shockA.scale.setScalar(0.65 + easeOut * 4.2);
          shockA.rotation.set(easeOut * 1.15, easeOut * 1.35, 0);
          shockMatA.opacity = Math.max(0, (1 - k * 1.15) * 0.92);

          shockB.scale.setScalar(0.5 + easeOut * 3.6);
          shockB.rotation.set(-easeOut * 1.05, -easeOut * 1.25, 0.5);
          shockMatB.opacity = Math.max(0, (1 - k * 1.2) * 0.85);

          burstLight.intensity = Math.max(0, (1 - k) * 60);
          ringA.scale.setScalar(0.75 + easeOut * 3.2);
          ringMatA.opacity = Math.max(0, 0.65 * (1 - k * 1.35));
          ringB.scale.setScalar(0.82 + easeOut * 2.8);
          ringMatB.opacity = Math.max(0, 0.5 * (1 - k * 1.4));

          for (const b of beads) {
            const swirl = easeOut * 0.72;
            const px = b.base.x + b.dir.x * easeOut * b.speed;
            const py = b.base.y + b.dir.y * easeOut * b.speed;
            const pz = b.base.z + b.dir.z * easeOut * b.speed;
            b.mesh.position.set(
              px * Math.cos(swirl) - pz * Math.sin(swirl),
              py,
              px * Math.sin(swirl) + pz * Math.cos(swirl),
            );
            b.mesh.rotation.x += b.spin * dt;
            b.mesh.rotation.y += b.spin * dt;
            b.mesh.scale.setScalar(Math.max(0.06, 1.12 - k * 0.72));
          }

          camera.position.z = baseCamZ - Math.pow(Math.max(0, k - 0.35) / 0.65, 2) * 1.9;
        }
      }
      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposeObject3D(scene);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      className={`pill-hook ${opened ? "opened" : ""}`}
      onClick={triggerOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="button"
      tabIndex={0}
      aria-label="Tap the 3D capsule pill to open the patient case"
    >
      {!fallback ? (
        <div ref={mountRef} className="pill-canvas-wrap pill-canvas-full" />
      ) : (
        <div className={`pill-fallback ${opened ? "open" : ""}`}>
          <i className="half-a" />
          <i className="half-b" />
        </div>
      )}
      <div className={`pill-flash ${opened ? "go" : ""}`} aria-hidden />
    </div>
  );
}
