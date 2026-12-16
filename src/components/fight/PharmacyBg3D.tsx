import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { disposeObject3D, isSoftwareRenderer, startThreeLoop } from "@/lib/three-utils";

interface FloatBody {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  ampY: number;
  ampX: number;
  speed: number;
  phase: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

function makeCapsuleMesh(
  radius: number,
  halfLen: number,
  colorA: number,
  colorB: number,
): THREE.Group {
  const g = new THREE.Group();
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, halfLen),
  ];
  for (let a = 0.1; a <= Math.PI / 2 + 0.01; a += Math.PI / 14) {
    profile.push(new THREE.Vector2(radius * Math.cos(a), halfLen + radius * Math.sin(a)));
  }
  const geoTop = new THREE.LatheGeometry(profile, 20);
  const geoBot = geoTop.clone();
  geoBot.rotateZ(Math.PI);

  const matA = new THREE.MeshStandardMaterial({
    color: colorA,
    roughness: 0.24,
    metalness: 0.08,
    transparent: true,
    opacity: 0.34,
  });
  const matB = new THREE.MeshStandardMaterial({
    color: colorB,
    roughness: 0.26,
    metalness: 0.08,
    transparent: true,
    opacity: 0.34,
  });
  const seam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, radius * 0.12, 20),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.3,
      metalness: 0.4,
      transparent: true,
      opacity: 0.3,
    }),
  );

  g.add(new THREE.Mesh(geoTop, matA), new THREE.Mesh(geoBot, matB), seam);
  return g;
}

function makeScoredTablet(radius: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.3,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.4, 22), mat);
  body.rotation.x = Math.PI / 2;
  const groove = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.72, radius * 0.09, radius * 0.44),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.35 }),
  );
  g.add(body, groove);
  return g;
}

function makeMedicalVial(scale: number, liquidColor: number): THREE.Group {
  const g = new THREE.Group();

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38 * scale, 0.38 * scale, 1.04 * scale, 20),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.18,
      metalness: 0.12,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31 * scale, 0.31 * scale, 0.56 * scale, 18),
    new THREE.MeshStandardMaterial({
      color: liquidColor,
      emissive: liquidColor,
      emissiveIntensity: 0.28,
      roughness: 0.25,
      transparent: true,
      opacity: 0.36,
    }),
  );
  liquid.position.y = -0.14 * scale;

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2 * scale, 0.28 * scale, 0.22 * scale, 16),
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.2,
      transparent: true,
      opacity: 0.16,
    }),
  );
  neck.position.y = 0.62 * scale;

  const crimpCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.16 * scale, 16),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.65,
      transparent: true,
      opacity: 0.26,
    }),
  );
  crimpCap.position.y = 0.77 * scale;

  g.add(liquid, glass, neck, crimpCap);
  return g;
}

function makeDiagnosticLoupe(scale: number, rimColor: number): THREE.Group {
  const g = new THREE.Group();
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.52 * scale, 0.065 * scale, 10, 28),
    new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: 0.25,
      metalness: 0.6,
      transparent: true,
      opacity: 0.26,
    }),
  );
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49 * scale, 0.49 * scale, 0.05 * scale, 24),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  lens.rotation.x = Math.PI / 2;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055 * scale, 0.072 * scale, 0.64 * scale, 12),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.6,
      transparent: true,
      opacity: 0.24,
    }),
  );
  handle.position.set(0.44 * scale, -0.52 * scale, 0);
  handle.rotation.z = 0.68;
  g.add(lens, bezel, handle);
  return g;
}

function makeMedicalCross(size: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const armW = size * 0.34;
  const depth = size * 0.18;
  const shape = new THREE.Shape();
  const h = size * 0.5;
  const a = armW * 0.5;
  shape.moveTo(-a, h);
  shape.lineTo(a, h);
  shape.lineTo(a, a);
  shape.lineTo(h, a);
  shape.lineTo(h, -a);
  shape.lineTo(a, -a);
  shape.lineTo(a, -h);
  shape.lineTo(-a, -h);
  shape.lineTo(-a, -a);
  shape.lineTo(-h, -a);
  shape.lineTo(-h, a);
  shape.lineTo(-a, a);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: size * 0.04,
    bevelSize: size * 0.03,
    bevelSegments: 1,
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.14,
    transparent: true,
    opacity: 0.24,
  });
  g.add(new THREE.Mesh(geo, mat));
  return g;
}

function makeBenzeneRing(radius: number, bondColor: number, atomColor: number): THREE.Group {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: bondColor,
    roughness: 0.3,
    metalness: 0.4,
    transparent: true,
    opacity: 0.22,
  });
  const atomMat = new THREE.MeshStandardMaterial({
    color: atomColor,
    emissive: atomColor,
    emissiveIntensity: 0.16,
    roughness: 0.26,
    transparent: true,
    opacity: 0.26,
  });

  const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.07, 8, 6), ringMat);
  g.add(torus);

  const atomGeo = new THREE.SphereGeometry(radius * 0.15, 10, 10);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const atom = new THREE.Mesh(atomGeo, atomMat);
    atom.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    g.add(atom);
  }
  return g;
}

function makeDnaHelix(height: number, radius: number): THREE.Group {
  const g = new THREE.Group();
  const turns = 2.2;
  const ptsA: THREE.Vector3[] = [];
  const ptsB: THREE.Vector3[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * height;
    const ang = t * Math.PI * 2 * turns;
    ptsA.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
    ptsB.push(
      new THREE.Vector3(Math.cos(ang + Math.PI) * radius, y, Math.sin(ang + Math.PI) * radius),
    );
  }
  const curveA = new THREE.CatmullRomCurve3(ptsA);
  const curveB = new THREE.CatmullRomCurve3(ptsB);

  const matA = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.24,
    roughness: 0.3,
    transparent: true,
    opacity: 0.32,
  });
  const matB = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xc2410c,
    emissiveIntensity: 0.24,
    roughness: 0.3,
    transparent: true,
    opacity: 0.32,
  });
  const rungMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    transparent: true,
    opacity: 0.24,
  });

  g.add(
    new THREE.Mesh(new THREE.TubeGeometry(curveA, 22, 0.072, 6, false), matA),
    new THREE.Mesh(new THREE.TubeGeometry(curveB, 22, 0.072, 6, false), matB),
  );

  const rungCount = 10;
  for (let i = 1; i < rungCount; i++) {
    const t = i / rungCount;
    const p1 = curveA.getPointAt(t);
    const p2 = curveB.getPointAt(t);
    const rungGeo = new THREE.CylinderGeometry(0.032, 0.032, p1.distanceTo(p2), 6);
    const rung = new THREE.Mesh(rungGeo, rungMat);
    rung.position.copy(p1).add(p2).multiplyScalar(0.5);
    rung.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    g.add(rung);
  }
  return g;
}

export const PharmacyBg3D = memo(function PharmacyBg3D({
  sceneId,
  pulseTick = 0,
}: {
  sceneId: string;
  pulseTick?: number;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const accentRef = useRef(0x2dd4bf);
  const isFightRef = useRef(false);
  const pulseImpulseRef = useRef(0);

  useEffect(() => {
    if (sceneId === "up-claude" || sceneId === "final") accentRef.current = 0xf97316;
    else if (sceneId === "up-gemini" || sceneId === "vs") accentRef.current = 0x3b82f6;
    else if (sceneId === "case") accentRef.current = 0xfb7185;
    else accentRef.current = 0xfacc15;

    isFightRef.current = sceneId === "r1" || sceneId === "r2";
    pulseImpulseRef.current = 1;
  }, [sceneId, pulseTick]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const isSw = isSoftwareRenderer(renderer);
    // Keep background overlay at 1x DPR so foreground WebGL & CSS flips remain locked at 60fps
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    // Transparent 3D overlay scene so the dark ambient video shows subtly behind floating 3D props
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 0, 18);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 1.25);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(8, 12, 14);
    const rimLeft = new THREE.PointLight(0x3b82f6, 18, 44);
    rimLeft.position.set(-12, 3, 5);
    const rimRight = new THREE.PointLight(0xf97316, 18, 44);
    rimRight.position.set(12, -1, 5);
    const centerGlow = new THREE.PointLight(0xfacc15, 13, 38);
    centerGlow.position.set(0, 1, -5);
    scene.add(hemi, keyLight, rimLeft, rimRight, centerGlow);

    // Twin DNA Helices framing the clinical backdrop
    const helixLeft = makeDnaHelix(13, 1.02);
    helixLeft.position.set(-10.8, 0, -9.5);
    helixLeft.rotation.z = 0.18;
    const helixRight = makeDnaHelix(13, 1.02);
    helixRight.position.set(10.8, 0, -9.5);
    helixRight.rotation.z = -0.18;
    scene.add(helixLeft, helixRight);

    // Expanding diagnostic pulse wave ring triggered on slide flips and combat hits
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.04, 32), pulseRingMat);
    pulseRing.position.set(0, 0, -6);
    scene.add(pulseRing);

    const world = new THREE.Group();
    scene.add(world);
    const bodies: FloatBody[] = [];

    const capsulePalettes: [number, number][] = [
      [0x3b82f6, 0xe2e8f0],
      [0xfacc15, 0xf8fafc],
      [0xf97316, 0xf1f5f9],
      [0x60a5fa, 0xfacc15],
    ];
    const vialColors = [0x3b82f6, 0xf97316, 0xfacc15, 0x60a5fa];

    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spreadX = side * (4.8 + ((i * 2.3) % 9.2));
      const spreadY = ((i * 3.6) % 11) - 5.5;
      const spreadZ = -3.4 - ((i * 2.1) % 11);
      let meshGroup: THREE.Group;

      const kind = i % 6;
      if (kind === 0) {
        const [cA, cB] = capsulePalettes[i % capsulePalettes.length]!;
        meshGroup = makeCapsuleMesh(0.27 + (i % 2) * 0.05, 0.4, cA, cB);
      } else if (kind === 1) {
        meshGroup = makeMedicalVial(0.82 + (i % 2) * 0.14, vialColors[i % vialColors.length]!);
      } else if (kind === 2) {
        meshGroup = makeDiagnosticLoupe(0.82 + (i % 2) * 0.14, i % 2 === 0 ? 0x3b82f6 : 0xfacc15);
      } else if (kind === 3) {
        const crossColors = [0xfacc15, 0x3b82f6, 0xf97316, 0x60a5fa];
        meshGroup = makeMedicalCross(0.74 + (i % 2) * 0.16, crossColors[i % crossColors.length]!);
      } else if (kind === 4) {
        meshGroup = makeScoredTablet(0.44 + (i % 2) * 0.08, i % 2 === 0 ? 0x93c5fd : 0xfde047);
      } else {
        meshGroup = makeBenzeneRing(0.7 + (i % 2) * 0.15, 0x60a5fa, 0xfacc15);
      }

      meshGroup.position.set(spreadX, spreadY, spreadZ);
      meshGroup.rotation.set(i * 0.65, i * 0.95, i * 0.35);
      world.add(meshGroup);

      bodies.push({
        group: meshGroup,
        baseX: spreadX,
        baseY: spreadY,
        baseZ: spreadZ,
        ampY: 0.4 + (i % 4) * 0.16,
        ampX: 0.22 + (i % 3) * 0.1,
        speed: 0.44 + (i % 5) * 0.1,
        phase: i * 0.85,
        rotX: ((i % 3) - 1) * 0.18 + 0.08,
        rotY: 0.24 + (i % 4) * 0.08,
        rotZ: (i % 2 === 0 ? 1 : -1) * 0.12,
      });
    }

    const ptCount = 72;
    const ptPos = new Float32Array(ptCount * 3);
    for (let i = 0; i < ptCount; i++) {
      ptPos[i * 3] = (Math.random() - 0.5) * 34;
      ptPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      ptPos[i * 3 + 2] = -18 + Math.random() * 22;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(ptPos, 3));
    const ptMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.09,
      transparent: true,
      opacity: 0.28,
    });
    const particles = new THREE.Points(ptGeo, ptMat);
    scene.add(particles);

    let mx = 0;
    let my = 0;
    const onPointer = (e: PointerEvent) => {
      mx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      my = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const resize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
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

    const targetColor = new THREE.Color(accentRef.current);
    let ringPhase = 1;
    const stopLoop = startThreeLoop(
      renderer,
      isSw,
      (elapsed, dt) => {
        targetColor.setHex(accentRef.current);
        centerGlow.color.lerp(targetColor, Math.min(1, dt * 3));
        pulseRingMat.color.copy(centerGlow.color);

        if (pulseImpulseRef.current > 0.5) {
          pulseImpulseRef.current = 0;
          ringPhase = 0;
        }
        ringPhase = Math.min(1, ringPhase + dt * 1.2);
        pulseRing.scale.setScalar(0.85 + ringPhase * 6.2);
        pulseRingMat.opacity = (1 - ringPhase) * 0.2;

        const fightBoost = isFightRef.current ? 1.8 : 1;
        const surge = 1 + (1 - ringPhase) * 1.4;

        const targetZ = 18 - (1 - ringPhase) * 0.9;
        camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 5);
        camera.position.x += (mx * 1.6 - camera.position.x) * Math.min(1, dt * 3);
        camera.position.y += (-my * 1.0 - camera.position.y) * Math.min(1, dt * 3);
        camera.lookAt(0, 0, -4);

        helixLeft.rotation.y += dt * 0.38 * fightBoost * surge;
        helixLeft.position.y = Math.sin(elapsed * 0.7) * 0.3;
        helixRight.rotation.y -= dt * 0.38 * fightBoost * surge;
        helixRight.position.y = Math.cos(elapsed * 0.7) * 0.3;

        for (const b of bodies) {
          b.group.position.y =
            b.baseY + Math.sin(elapsed * b.speed * fightBoost + b.phase) * b.ampY;
          b.group.position.x =
            b.baseX + Math.cos(elapsed * b.speed * 0.6 * fightBoost + b.phase) * b.ampX;
          b.group.rotation.x += b.rotX * dt * surge;
          b.group.rotation.y += b.rotY * dt * surge;
          b.group.rotation.z += b.rotZ * dt * surge;
        }
        particles.rotation.y += dt * 0.028 * fightBoost * surge;

        renderer.render(scene, camera);
      },
      { maxFps: 30 },
    );

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className={`bg-3d-wrap ${fallback ? "fallback" : ""}`} aria-hidden>
      {!fallback && <div ref={mountRef} className="bg-3d-canvas" />}
    </div>
  );
});
