import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import mascotImg from "@/assets/claude_mascot.png.asset.json";
import { disposeObject3D, isSoftwareRenderer, startThreeLoop } from "@/lib/three-utils";

export function DancingClaude3D({
  size = "lg",
  labCoat = false,
}: {
  size?: "md" | "lg";
  labCoat?: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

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
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.6;

    // Pulled-back camera + responsive aspect framing so Claude moves freely without canvas clipping
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 45);
    camera.position.set(0, 0.15, labCoat ? 6.1 : 5.8);
    camera.lookAt(0, -0.02, 0);

    const key = new THREE.DirectionalLight(0xffffff, 1.32);
    key.position.set(4, 6, 7.5);
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a5f, 0.68);
    const warmRim = new THREE.PointLight(0xf4a285, 7, 18);
    warmRim.position.set(-4.5, 2.2, 3.5);
    const coolRim = new THREE.PointLight(0x38bdf8, 6, 18);
    coolRim.position.set(4.5, 1.5, 3.5);
    scene.add(key, hemi, warmRim, coolRim);

    // Calibrated Anthropic terracotta
    const terracottaMat = new THREE.MeshPhysicalMaterial({
      color: 0xd26e4e,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.24,
      clearcoatRoughness: 0.26,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const mascotRoot = new THREE.Group();
    const bodyRig = new THREE.Group();
    mascotRoot.add(bodyRig);

    const torso = new THREE.Mesh(new RoundedBoxGeometry(1.94, 1.28, 0.8, 5, 0.13), terracottaMat);
    torso.position.set(0, 0.12, 0);
    bodyRig.add(torso);

    const eyeGeo = new RoundedBoxGeometry(0.19, 0.35, 0.1, 3, 0.04);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.56, 0.37, 0.38);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.56, 0.37, 0.38);
    bodyRig.add(leftEye, rightEye);

    const armGeo = new RoundedBoxGeometry(0.46, 0.36, 0.44, 4, 0.09);
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.98, 0.02, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, terracottaMat);
    leftArmMesh.position.set(-0.22, 0, 0);
    leftArmPivot.add(leftArmMesh);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.98, 0.02, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, terracottaMat);
    rightArmMesh.position.set(0.22, 0, 0);
    rightArmPivot.add(rightArmMesh);
    bodyRig.add(leftArmPivot, rightArmPivot);

    // Detailed tailored white pharmacist / doctor coat + ID badge + stethoscope
    if (labCoat) {
      const coatMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0x1e3a5f,
        emissiveIntensity: 0.06,
        roughness: 0.44,
        metalness: 0.02,
        clearcoat: 0.18,
        sheen: 0.55,
        sheenColor: new THREE.Color(0xe0f2fe),
      });
      const lapelMat = new THREE.MeshPhysicalMaterial({
        color: 0xf1f5f9,
        roughness: 0.38,
        metalness: 0.04,
      });
      const scrubMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.5,
      });
      const buttonMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.24,
        metalness: 0.48,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.16,
        metalness: 0.9,
      });

      const scrubV = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.74, 0.1, 3, 0.04), scrubMat);
      scrubV.position.set(0, -0.18, 0.38);
      bodyRig.add(scrubV);

      const coatBack = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.96, 0.9, 5, 0.12), coatMat);
      coatBack.position.set(0, -0.15, -0.02);
      bodyRig.add(coatBack);

      const panelGeo = new RoundedBoxGeometry(0.84, 0.88, 0.16, 4, 0.06);
      const leftPanel = new THREE.Mesh(panelGeo, coatMat);
      leftPanel.position.set(-0.62, -0.18, 0.4);
      const rightPanel = new THREE.Mesh(panelGeo, coatMat);
      rightPanel.position.set(0.62, -0.18, 0.4);
      bodyRig.add(leftPanel, rightPanel);

      const skirtGeo = new RoundedBoxGeometry(0.96, 0.38, 0.92, 4, 0.07);
      const leftSkirt = new THREE.Mesh(skirtGeo, coatMat);
      leftSkirt.position.set(-0.56, -0.58, 0.01);
      const rightSkirt = new THREE.Mesh(skirtGeo, coatMat);
      rightSkirt.position.set(0.56, -0.58, 0.01);
      bodyRig.add(leftSkirt, rightSkirt);

      const lapelGeo = new RoundedBoxGeometry(0.28, 0.48, 0.1, 3, 0.04);
      const leftLapel = new THREE.Mesh(lapelGeo, lapelMat);
      leftLapel.position.set(-0.27, 0.05, 0.46);
      leftLapel.rotation.z = 0.28;
      const rightLapel = new THREE.Mesh(lapelGeo, lapelMat);
      rightLapel.position.set(0.27, 0.05, 0.46);
      rightLapel.rotation.z = -0.28;
      bodyRig.add(leftLapel, rightLapel);

      const btnGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.035, 16);
      [-0.14, -0.32, -0.5].forEach((by) => {
        const btn = new THREE.Mesh(btnGeo, buttonMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0.24, by, 0.48);
        bodyRig.add(btn);
      });

      // Left pocket + medical cross + clipped pen
      const chestPocket = new THREE.Mesh(
        new RoundedBoxGeometry(0.42, 0.3, 0.06, 3, 0.02),
        lapelMat,
      );
      chestPocket.position.set(-0.62, -0.08, 0.47);
      bodyRig.add(chestPocket);

      const crossMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.26,
        metalness: 0.12,
      });
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.17, 0.03), crossMat);
      cV.position.set(-0.66, -0.09, 0.5);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.055, 0.03), crossMat);
      cH.position.set(-0.66, -0.09, 0.5);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), steelMat);
      pen.position.set(-0.5, 0.06, 0.49);
      pen.rotation.z = -0.1;
      bodyRig.add(cV, cH, pen);

      // Right lapel clinical ID badge
      const idBadge = new THREE.Mesh(
        new RoundedBoxGeometry(0.32, 0.22, 0.04, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.2 }),
      );
      idBadge.position.set(0.62, -0.04, 0.48);
      const idHeader = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.06, 0.045),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      idHeader.position.set(0.62, 0.02, 0.485);
      bodyRig.add(idBadge, idHeader);

      // Hip pockets
      const hipGeo = new RoundedBoxGeometry(0.46, 0.26, 0.05, 3, 0.02);
      const hipL = new THREE.Mesh(hipGeo, lapelMat);
      hipL.position.set(-0.64, -0.48, 0.47);
      const hipR = new THREE.Mesh(hipGeo, lapelMat);
      hipR.position.set(0.64, -0.48, 0.47);
      bodyRig.add(hipL, hipR);

      // Sleeves
      const sleeveGeo = new RoundedBoxGeometry(0.32, 0.44, 0.52, 4, 0.07);
      const leftSleeve = new THREE.Mesh(sleeveGeo, coatMat);
      leftSleeve.position.set(-0.08, 0, 0);
      leftArmPivot.add(leftSleeve);

      const rightSleeve = new THREE.Mesh(sleeveGeo, coatMat);
      rightSleeve.position.set(0.08, 0, 0);
      rightArmPivot.add(rightSleeve);

      // Stethoscope tubing + dual chest diaphragm
      const scopeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.36, 0.24, 0.45),
        new THREE.Vector3(-0.22, -0.14, 0.51),
        new THREE.Vector3(0.0, -0.33, 0.53),
        new THREE.Vector3(0.24, -0.12, 0.51),
        new THREE.Vector3(0.38, 0.24, 0.45),
      ]);
      const scopeTube = new THREE.Mesh(
        new THREE.TubeGeometry(scopeCurve, 28, 0.036, 12, false),
        scrubMat,
      );
      bodyRig.add(scopeTube);

      const chestPiece = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.055, 24),
        steelMat,
      );
      chestPiece.rotation.x = Math.PI / 2;
      chestPiece.position.set(0.0, -0.34, 0.53);
      bodyRig.add(chestPiece);
    }

    const legGeo = new RoundedBoxGeometry(0.24, 0.48, 0.4, 4, 0.07);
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

    mascotRoot.scale.setScalar(labCoat ? 1.18 : 1.08);

    // Soft glowing holographic clinical floor halo (never looks like a hard cropped pedestal)
    const floorHalo = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.56, 56),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      }),
    );
    floorHalo.rotation.x = -Math.PI / 2;
    floorHalo.position.set(0, -1.16, 0);

    const floorInner = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
      }),
    );
    floorInner.rotation.x = -Math.PI / 2;
    floorInner.position.set(0, -1.17, 0);
    scene.add(floorHalo, floorInner);

    // Wide celebration sparkles + tiny capsules floating across the open stage
    const sparkGroup = new THREE.Group();
    const sparkGeo = new THREE.OctahedronGeometry(0.072, 0);
    const sparkColors = [0x38bdf8, 0x2dd4bf, 0xf4a285, 0xffffff];
    const sparks = Array.from({ length: 16 }, (_, i) => {
      const m = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length]! }),
      );
      const a = (i / 16) * Math.PI * 2;
      sparkGroup.add(m);
      return {
        mesh: m,
        angle: a,
        rad: (labCoat ? 2.1 : 1.75) + (i % 4) * 0.34,
        yBase: -0.35 + (i % 5) * 0.42,
      };
    });
    scene.add(sparkGroup);
    scene.add(mascotRoot);

    const resize = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const baseZ = labCoat ? 6.1 : 5.8;
      camera.position.z = w / h < 1.05 ? baseZ + 0.9 : baseZ;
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
      const beat = t * 6.2;
      const bounce = Math.abs(Math.sin(beat));

      // Celebratory 360 twirl every ~5.2 seconds when in solo lab-coat finale mode
      const spinPhase = (t % 5.2) / 5.2;
      const twirl =
        labCoat && spinPhase > 0.78
          ? Math.sin(((spinPhase - 0.78) / 0.22) * Math.PI * 0.5) * Math.PI * 2
          : 0;

      mascotRoot.position.y = -0.06 + bounce * 0.25;
      mascotRoot.position.x = Math.sin(beat * 0.5) * (labCoat ? 0.36 : 0.14);
      mascotRoot.rotation.y = Math.sin(beat * 0.5) * 0.38 + twirl;
      mascotRoot.rotation.z = Math.sin(beat * 0.5) * 0.065;

      bodyRig.rotation.z = Math.sin(beat) * 0.08;
      bodyRig.scale.set(1 + (1 - bounce) * 0.045, 0.96 + bounce * 0.065, 1);

      leftArmPivot.rotation.z = 0.42 + Math.sin(beat) * 0.58;
      rightArmPivot.rotation.z = -0.42 + Math.sin(beat) * 0.58;

      legPivots[0]!.rotation.x = Math.sin(beat) * 0.52;
      legPivots[1]!.rotation.x = -Math.sin(beat) * 0.52;
      legPivots[2]!.rotation.x = Math.sin(beat) * 0.52;
      legPivots[3]!.rotation.x = -Math.sin(beat) * 0.52;

      const blinkCycle = t % 3.2;
      const eyeScaleY = blinkCycle > 3.05 ? 0.25 : 1;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      floorHalo.scale.setScalar(0.95 + bounce * 0.08);
      sparkGroup.rotation.y = t * 0.75;
      for (const s of sparks) {
        s.mesh.position.set(
          Math.cos(s.angle) * s.rad,
          s.yBase + Math.sin(t * 2.8 + s.angle) * 0.28,
          Math.sin(s.angle) * s.rad,
        );
        s.mesh.rotation.x = t * 2.2;
        s.mesh.rotation.y = t * 1.8;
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
  }, [labCoat]);

  return (
    <div className={`dancing-claude dancing-claude-${size}`}>
      {!fallback ? (
        <div
          ref={mountRef}
          className="dancing-claude-canvas"
          aria-label={
            labCoat ? "Dancing Claude in white doctor coat" : "Happy dancing Claude mascot"
          }
        />
      ) : (
        <img
          src={mascotImg.url}
          alt="Happy dancing Claude mascot"
          className="dancing-claude-fallback"
          draggable={false}
        />
      )}
    </div>
  );
}
