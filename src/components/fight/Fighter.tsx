import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeObject3D, isSoftwareRenderer, startThreeLoop } from "@/lib/three-utils";

export type FighterAction =
  "idle" | "ready" | "attack" | "hurt" | "clash" | "dizzy" | "finisher" | "dead" | "charged";

export const NAMES = { gemini: "GEMINI", claude: "CLAUDE" };

/** Crisp inline SVG badge for small 34px card headers (instant load, zero extra WebGL context). */
export function Logo3D({
  side,
  className = "",
}: {
  side: "gemini" | "claude";
  className?: string;
}) {
  if (side === "gemini") {
    return (
      <svg
        viewBox="0 0 64 64"
        className={`svg-brand-icon ${className}`}
        aria-label="Google Gemini icon"
      >
        <defs>
          <radialGradient id="gem-blue-base" cx="56%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="100%" stopColor="#2563EB" />
          </radialGradient>
          <radialGradient id="gem-red-top" cx="42%" cy="10%" r="48%">
            <stop offset="0%" stopColor="#EA4335" />
            <stop offset="55%" stopColor="#EA4335" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#EA4335" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gem-gold-left" cx="8%" cy="50%" r="46%">
            <stop offset="0%" stopColor="#FBBC04" />
            <stop offset="60%" stopColor="#FBBC04" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FBBC04" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gem-green-bot" cx="44%" cy="92%" r="48%">
            <stop offset="0%" stopColor="#34A853" />
            <stop offset="55%" stopColor="#34A853" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#34A853" stopOpacity="0" />
          </radialGradient>
          <clipPath id="gem-star-clip">
            <path d="M32 3 C34.2 21.5 42.5 29.8 61 32 C42.5 34.2 34.2 42.5 32 61 C29.8 42.5 21.5 34.2 3 32 C21.5 29.8 29.8 21.5 32 3 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#gem-star-clip)">
          <rect width="64" height="64" fill="url(#gem-blue-base)" />
          <rect width="64" height="64" fill="url(#gem-red-top)" />
          <rect width="64" height="64" fill="url(#gem-gold-left)" />
          <rect width="64" height="64" fill="url(#gem-green-bot)" />
        </g>
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 64 46"
      className={`svg-brand-icon ${className}`}
      aria-label="Claude mascot icon"
    >
      <rect x="8" y="4" width="48" height="28" rx="4" fill="#d26e4e" />
      <rect x="2" y="14" width="8" height="10" rx="2" fill="#d26e4e" />
      <rect x="54" y="14" width="8" height="10" rx="2" fill="#d26e4e" />
      <rect x="14" y="31" width="6" height="11" rx="2" fill="#d26e4e" />
      <rect x="23" y="31" width="6" height="11" rx="2" fill="#d26e4e" />
      <rect x="35" y="31" width="6" height="11" rx="2" fill="#d26e4e" />
      <rect x="44" y="31" width="6" height="11" rx="2" fill="#d26e4e" />
      <rect x="18" y="11" width="5" height="9" rx="1.5" fill="#ffffff" />
      <rect x="41" y="11" width="5" height="9" rx="1.5" fill="#ffffff" />
    </svg>
  );
}

/**
 * Samples the authentic Google Gemini 4-point sparkle contour:
 * deep concave astroid-like curves with sleek rounded tips matching gemini_star.png.
 */
function buildGeminiStarGroup() {
  const root = new THREE.Group();

  const R = 1.72;
  const shape = new THREE.Shape();
  // Smooth rounded-tip astroid/superellipse contour: |x/R|^p + |y/R|^p = 1 with p = 0.56
  // plus gentle tip softening so all 4 points have crisp, clean rounded caps like the official logo.
  const pts: THREE.Vector2[] = [];
  const samples = 240;
  const p = 0.56;
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const cx = Math.cos(t);
    const sy = Math.sin(t);
    const sx = Math.sign(cx) * Math.pow(Math.abs(cx), 2 / p - 2) * cx;
    const yy = Math.sign(sy) * Math.pow(Math.abs(sy), 2 / p - 2) * sy;
    // Polar astroid with subtle round tip floor
    const denom = Math.pow(Math.pow(Math.abs(cx), p) + Math.pow(Math.abs(sy), p), 1 / p);
    const r = R / denom;
    // Slightly round only the outermost 3% of each tip so bevels never pinch
    const tipSoft = Math.min(r, R * 0.965);
    const px = cx * tipSoft;
    const py = sy * tipSoft;
    void sx;
    void yy;
    pts.push(new THREE.Vector2(px, py));
  }

  shape.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i]!.x, pts[i]!.y);
  }
  shape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.08,
    bevelSegments: 10,
    curveSegments: 64,
  });
  starGeo.center();

  // Official Google Gemini 4-color radial distribution (matching gemini_star.png):
  // Dominant rich Google Blue across center + right tip, Red at top, Gold/Yellow at left, Green at bottom.
  const pos = starGeo.getAttribute("position") as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cBlue = new THREE.Color(0x3186ff);
  const cRed = new THREE.Color(0xea4335);
  const cGold = new THREE.Color(0xfbbc04);
  const cGreen = new THREE.Color(0x34a853);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / R;
    const y = pos.getY(i) / R;

    // Start from rich saturated Google Blue across the core & right lobe
    tmp.copy(cBlue);

    // Top lobe red influence (centered near top-left/top tip)
    const dRed = Math.hypot(x + 0.08, y - 0.88);
    const wRed = Math.pow(Math.max(0, 1 - dRed / 1.05), 1.45);
    tmp.lerp(cRed, Math.min(1, wRed * 1.15));

    // Left lobe gold/amber influence
    const dGold = Math.hypot(x + 0.92, y);
    const wGold = Math.pow(Math.max(0, 1 - dGold / 0.96), 1.45);
    tmp.lerp(cGold, Math.min(1, wGold * 1.15));

    // Bottom lobe emerald green influence
    const dGreen = Math.hypot(x + 0.08, y + 0.88);
    const wGreen = Math.pow(Math.max(0, 1 - dGreen / 1.05), 1.45);
    tmp.lerp(cGreen, Math.min(1, wGreen * 1.15));

    // Keep right lobe crisp royal Google Blue
    const dRight = Math.hypot(x - 0.72, y);
    const wRight = Math.pow(Math.max(0, 1 - dRight / 0.9), 1.5);
    tmp.lerp(cBlue, wRight * 0.85);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  starGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const starMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    emissive: 0x0f2b6b,
    emissiveIntensity: 0.12,
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  root.add(starMesh);

  return { root, mainMat: starMat, starMesh };
}

function buildClaudeMascotGroup() {
  const mascotRoot = new THREE.Group();
  const bodyRig = new THREE.Group();
  mascotRoot.add(bodyRig);

  // Grounded, authentic Anthropic warm terracotta (rich satin finish, not neon-lit)
  const terracottaMat = new THREE.MeshPhysicalMaterial({
    color: 0xd26e4e,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const torso = new THREE.Mesh(new RoundedBoxGeometry(1.92, 1.26, 0.78, 5, 0.12), terracottaMat);
  torso.position.set(0, 0.12, 0);
  bodyRig.add(torso);

  const eyeGeo = new RoundedBoxGeometry(0.19, 0.35, 0.1, 3, 0.04);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.56, 0.34, 0.37);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.56, 0.34, 0.37);
  bodyRig.add(leftEye, rightEye);

  const armGeo = new RoundedBoxGeometry(0.42, 0.36, 0.44, 4, 0.08);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.96, 0.02, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, terracottaMat);
  leftArmMesh.position.set(-0.18, 0, 0);
  leftArmPivot.add(leftArmMesh);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.96, 0.02, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, terracottaMat);
  rightArmMesh.position.set(0.18, 0, 0);
  rightArmPivot.add(rightArmMesh);
  bodyRig.add(leftArmPivot, rightArmPivot);

  const legGeo = new RoundedBoxGeometry(0.24, 0.46, 0.4, 4, 0.07);
  const legXs = [-0.72, -0.38, 0.38, 0.72];
  const legPivots = legXs.map((lx) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, -0.5, 0);
    const mesh = new THREE.Mesh(legGeo, terracottaMat);
    mesh.position.set(0, -0.2, 0);
    pivot.add(mesh);
    mascotRoot.add(pivot);
    return pivot;
  });

  // Scale Claude cleanly so its silhouette matches Gemini's commanding size across all slides
  mascotRoot.scale.setScalar(1.25);

  return {
    root: mascotRoot,
    bodyRig,
    leftEye,
    rightEye,
    leftArmPivot,
    rightArmPivot,
    legPivots,
    mainMat: terracottaMat,
  };
}

function Fighter3DCanvas({ side, action }: { side: "gemini" | "claude"; action: FighterAction }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const actionRef = useRef<FighterAction>(action);
  const actionAtRef = useRef<number>(performance.now());

  useEffect(() => {
    if (actionRef.current !== action) {
      actionRef.current = action;
      actionAtRef.current = performance.now();
    }
  }, [action]);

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
    renderer.toneMappingExposure = side === "gemini" ? 1.08 : 0.96;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = side === "gemini" ? 0.85 : 0.52;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.08, 6.2);
    camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight(0xffffff, side === "gemini" ? 1.35 : 1.15);
    key.position.set(3.5, 5, 7);
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.55);
    const rim = new THREE.PointLight(side === "gemini" ? 0x60a5fa : 0xe89578, 8, 16);
    rim.position.set(side === "gemini" ? -4 : 4, 2, 3);
    scene.add(key, hemi, rim);

    const geminiObj = side === "gemini" ? buildGeminiStarGroup() : null;
    const claudeObj = side === "claude" ? buildClaudeMascotGroup() : null;
    const subject = geminiObj ? geminiObj.root : claudeObj!.root;
    scene.add(subject);

    const resize = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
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

    const stopLoop = startThreeLoop(renderer, isSw, (t) => {
      const act = actionRef.current;
      const elapsedAct = (performance.now() - actionAtRef.current) / 1000;

      if (geminiObj) {
        const { root, starMesh, mainMat } = geminiObj;
        const speedMul = act === "charged" ? 1.8 : act === "attack" || act === "finisher" ? 2.8 : 1;
        root.position.y = Math.sin(t * 2.2) * 0.08;
        starMesh.rotation.y = Math.sin(t * 1.15 * speedMul) * 0.42;
        starMesh.rotation.x = Math.cos(t * 0.85 * speedMul) * 0.14;

        if (act === "attack" || act === "finisher") {
          mainMat.emissive.setHex(0x2563eb);
          mainMat.emissiveIntensity = 0.32;
          root.rotation.z = Math.sin(t * 14) * 0.08;
          root.scale.setScalar(act === "finisher" ? 1.15 : 1.07);
        } else if (act === "hurt") {
          const flash = elapsedAct > 0.35 && elapsedAct < 0.75 ? 1 : 0;
          mainMat.emissive.setHex(flash ? 0xf43f5e : 0x0f2b6b);
          mainMat.emissiveIntensity = flash ? 0.85 : 0.12;
          root.rotation.z = Math.sin(t * 28) * 0.16;
          root.scale.setScalar(0.95);
        } else if (act === "dead") {
          mainMat.emissive.setHex(0x0f172a);
          mainMat.emissiveIntensity = 0.04;
          root.scale.setScalar(0.84);
        } else {
          mainMat.emissive.setHex(act === "charged" ? 0x2563eb : 0x0f2b6b);
          mainMat.emissiveIntensity = act === "charged" ? 0.24 : 0.12;
          root.rotation.z = act === "dizzy" ? Math.sin(t * 7) * 0.22 : 0;
          root.scale.setScalar(1);
        }
      }

      if (claudeObj) {
        const {
          root,
          bodyRig,
          leftEye,
          rightEye,
          leftArmPivot,
          rightArmPivot,
          legPivots,
          mainMat,
        } = claudeObj;
        const beat = t * (act === "charged" || act === "finisher" ? 7.2 : 4.6);
        const bounce = Math.abs(Math.sin(beat));
        const faceLeft = -0.22;

        root.position.y = -0.05 + bounce * 0.14;
        root.rotation.y = faceLeft + Math.sin(beat * 0.5) * 0.22;

        if (act === "attack" || act === "finisher") {
          bodyRig.rotation.z = 0.16;
          leftArmPivot.rotation.z = 0.8 + Math.sin(beat * 1.6) * 0.45;
          rightArmPivot.rotation.z = -0.25 + Math.cos(beat * 1.6) * 0.3;
          mainMat.emissive.setHex(0xd26e4e);
          mainMat.emissiveIntensity = 0.18;
          root.scale.setScalar(act === "finisher" ? 1.34 : 1.29);
        } else if (act === "hurt") {
          const flash = elapsedAct > 0.35 && elapsedAct < 0.75 ? 1 : 0;
          mainMat.emissive.setHex(flash ? 0xf43f5e : 0x000000);
          mainMat.emissiveIntensity = flash ? 0.65 : 0;
          bodyRig.rotation.z = -0.24;
          root.scale.setScalar(1.18);
        } else if (act === "dizzy") {
          mainMat.emissive.setHex(0x000000);
          mainMat.emissiveIntensity = 0;
          bodyRig.rotation.z = Math.sin(t * 7) * 0.18;
          leftEye.scale.y = 0.35;
          rightEye.scale.y = 0.35;
          root.scale.setScalar(1.22);
        } else if (act === "dead") {
          mainMat.emissive.setHex(0x000000);
          mainMat.emissiveIntensity = 0;
          root.scale.setScalar(1.05);
        } else {
          mainMat.emissive.setHex(act === "charged" ? 0x9a3412 : 0x000000);
          mainMat.emissiveIntensity = act === "charged" ? 0.12 : 0;
          bodyRig.rotation.z = Math.sin(beat) * 0.05;
          leftArmPivot.rotation.z = 0.28 + Math.sin(beat) * 0.32;
          rightArmPivot.rotation.z = -0.28 - Math.sin(beat) * 0.32;
          root.scale.setScalar(1.25);
        }

        if (act !== "dizzy") {
          const blink = t % 3.6 > 3.45 ? 0.25 : 1;
          leftEye.scale.y = blink;
          rightEye.scale.y = blink;
        }

        legPivots[0]!.rotation.x = Math.sin(beat) * 0.32;
        legPivots[1]!.rotation.x = -Math.sin(beat) * 0.32;
        legPivots[2]!.rotation.x = Math.sin(beat) * 0.32;
        legPivots[3]!.rotation.x = -Math.sin(beat) * 0.32;
      }

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposeObject3D(scene);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, [side]);

  if (fallback) {
    return (
      <div className="fighter-3d-fallback">
        <Logo3D side={side} />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fighter-3d-canvas"
      aria-label={side === "gemini" ? "Google Gemini 3D fighter" : "Claude 3D mascot fighter"}
    />
  );
}

export function Fighter({
  side,
  className = "",
  size = "lg",
  action = "idle",
}: {
  side: "gemini" | "claude";
  className?: string;
  size?: "sm" | "lg";
  action?: FighterAction;
}) {
  return (
    <div className={`fighter fighter-${side} fighter-${size} ${className}`}>
      <div className="fighter-body">
        <div className="fighter-aura" />
        <Fighter3DCanvas side={side} action={action} />
      </div>
      <div className="fighter-ring" />
      <div className="fighter-shadow" />
    </div>
  );
}
