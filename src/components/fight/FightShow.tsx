import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import caseImg from "@/assets/case_leg.jpg.asset.json";
import { CONTENT } from "@/lib/fight-content";
import { sfx } from "@/lib/sfx";
import { FightRound, ROUND_STEPS } from "./FightRound";
import { PharmacyBg3D } from "./PharmacyBg3D";
import {
  CaseScene,
  FinalScene,
  MOVES_STEPS,
  MovesScene,
  PROMPT_STEPS,
  PromptScene,
  ThanksScene,
  TitleScene,
  UpgradeScene,
  VsScene,
} from "./Scenes";

const SCENES = [
  { id: "title", label: "Open Case", steps: 1, autoMs: 3600 },
  { id: "case", label: "Case", steps: 1, autoMs: 5500 },
  { id: "vs", label: "VS", steps: 1, autoMs: 4200 },
  { id: "r1", label: "Round 1", steps: ROUND_STEPS, autoMs: 3600 },
  { id: "prompt", label: "Prompt", steps: PROMPT_STEPS, autoMs: 2600 },
  { id: "r2", label: "Round 2", steps: ROUND_STEPS, autoMs: 3600 },
  { id: "up-gemini", label: "Gemini upgrade", steps: 1, autoMs: 5500 },
  { id: "up-claude", label: "Claude upgrade", steps: 1, autoMs: 5500 },
  { id: "final", label: "Winner", steps: 1, autoMs: 6500 },
  { id: "moves", label: "10 Moves", steps: MOVES_STEPS, autoMs: 2400 },
  { id: "thanks", label: "Thank you", steps: 1, autoMs: 999999 },
] as const;

const BG_VIDEO_SRC = "/assets/aistudio/motionsites-background-98f359af__1__4ca03b98.mp4";

function createVideoSrc(): { url: string; revoke: boolean } {
  if (
    typeof window === "undefined" ||
    typeof URL.createObjectURL !== "function" ||
    !BG_VIDEO_SRC.startsWith("data:")
  ) {
    return { url: BG_VIDEO_SRC, revoke: false };
  }
  try {
    const commaIdx = BG_VIDEO_SRC.indexOf(",");
    if (commaIdx < 0) return { url: BG_VIDEO_SRC, revoke: false };
    const header = BG_VIDEO_SRC.slice(5, commaIdx);
    const mime = header.split(";")[0] || "video/mp4";
    const bin = atob(BG_VIDEO_SRC.slice(commaIdx + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return { url: URL.createObjectURL(blob), revoke: true };
  } catch {
    return { url: BG_VIDEO_SRC, revoke: false };
  }
}

const BgVideo = memo(function BgVideo() {
  const { url, revoke } = useMemo(() => createVideoSrc(), []);

  useEffect(() => {
    return () => {
      if (revoke) URL.revokeObjectURL(url);
    };
  }, [revoke, url]);

  return (
    <video
      className="bg-video"
      src={url}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
    />
  );
});

export function FightShow() {
  const [scene, setScene] = useState(0);
  const [sub, setSub] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [muted, setMuted] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const lastWheel = useRef(0);

  useEffect(() => {
    const img = new Image();
    img.src = caseImg.url;
    void img.decode?.().catch(() => undefined);
  }, []);

  const ensureAudio = useCallback(() => {
    sfx.unlock();
    if (!sfx.isMuted()) {
      sfx.startMusic();
    }
  }, []);

  const shake = useCallback((big?: boolean) => {
    const el = stageRef.current;
    if (!el) return;
    const cls = big ? "shake-big" : "shake";
    el.classList.remove("shake", "shake-big");
    void el.offsetWidth;
    el.classList.add(cls);
  }, []);

  const go = useCallback(
    (stepDir: 1 | -1) => {
      ensureAudio();
      const cur = SCENES[scene];
      if (!cur) return;
      setDir(stepDir);
      if (stepDir === 1) {
        if (sub < cur.steps - 1) {
          setSub(sub + 1);
        } else if (scene < SCENES.length - 1) {
          setScene(scene + 1);
          setSub(0);
          sfx.whoosh();
        }
      } else {
        if (sub > 0) {
          setSub(sub - 1);
        } else if (scene > 0) {
          const p = SCENES[scene - 1]!;
          setScene(scene - 1);
          setSub(p.steps - 1);
          sfx.whoosh();
        }
      }
    },
    [ensureAudio, scene, sub],
  );

  const jump = useCallback(
    (i: number) => {
      ensureAudio();
      setDir(i >= scene ? 1 : -1);
      setScene(i);
      setSub(0);
      sfx.whoosh();
    },
    [ensureAudio, scene],
  );

  const skipScene = useCallback(() => {
    ensureAudio();
    const cur = SCENES[scene];
    if (!cur) return;
    setDir(1);
    if (sub < cur.steps - 1) {
      setSub(cur.steps - 1);
      sfx.blip();
    } else if (scene < SCENES.length - 1) {
      setScene(scene + 1);
      setSub(0);
      sfx.whoosh();
    }
  }, [ensureAudio, scene, sub]);

  const restart = useCallback(() => {
    ensureAudio();
    setDir(-1);
    setAutoPlay(false);
    setScene(0);
    setSub(0);
    sfx.whoosh();
  }, [ensureAudio]);

  const toggleMute = useCallback(() => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    sfx.setMuted(nextMuted);
    if (!nextMuted) {
      sfx.unlock();
      sfx.startMusic();
      sfx.blip();
    }
  }, [muted]);

  const toggleAuto = useCallback(() => {
    ensureAudio();
    setAutoPlay((a) => !a);
    sfx.blip();
  }, [ensureAudio]);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!autoPlay) return;
    const cur = SCENES[scene];
    if (!cur) return;
    if (scene === SCENES.length - 1 && sub >= cur.steps - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => go(1), cur.autoMs);
    return () => window.clearTimeout(timer);
  }, [autoPlay, scene, sub, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (scene === 0) {
        if ([" ", "Enter", "ArrowRight", "ArrowDown", "PageDown"].includes(k)) {
          // Opening the 3D pill is mandatory to start from the title scene
          return;
        }
      }
      if (
        ["ArrowRight", "ArrowDown", "PageDown"].includes(k) ||
        ((k === " " || k === "Enter") && targetTag !== "BUTTON")
      ) {
        e.preventDefault();
        go(1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) {
        e.preventDefault();
        go(-1);
      } else if (k.toLowerCase() === "m") {
        toggleMute();
      } else if (k.toLowerCase() === "a") {
        toggleAuto();
      } else if (k.toLowerCase() === "s") {
        skipScene();
      } else if (k.toLowerCase() === "r") {
        restart();
      } else if (k.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 20) return;
      const now = Date.now();
      if (now - lastWheel.current < 850) return;
      lastWheel.current = now;
      go(e.deltaY > 0 ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [scene, go, toggleMute, toggleAuto, skipScene, restart, toggleFullscreen]);

  const cur = SCENES[scene]!;
  const rounds = CONTENT.rounds;

  const openCaseFromPill = useCallback(() => {
    setDir(1);
    setScene((s) => (s === 0 ? 1 : s));
    setSub(0);
    sfx.whoosh();
  }, []);

  const body = useMemo(() => {
    switch (cur.id) {
      case "title":
        return <TitleScene shake={shake} onOpenCase={openCaseFromPill} />;
      case "case":
        return <CaseScene />;
      case "vs":
        return <VsScene shake={shake} />;
      case "r1":
        return <FightRound round={rounds[0]!} sub={sub} shake={shake} />;
      case "prompt":
        return <PromptScene sub={sub} />;
      case "r2":
        return <FightRound round={rounds[1]!} sub={sub} shake={shake} />;
      case "up-gemini":
        return <UpgradeScene side="gemini" />;
      case "up-claude":
        return <UpgradeScene side="claude" />;
      case "final":
        return <FinalScene />;
      case "moves":
        return <MovesScene sub={sub} />;
      case "thanks":
        return <ThanksScene onRestart={restart} />;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur.id, sub, shake, openCaseFromPill, restart]);

  return (
    <div className={`show scene-${cur.id}`}>
      <BgVideo />
      <div className="bg-dark-veil" aria-hidden="true" />
      <PharmacyBg3D sceneId={cur.id} pulseTick={scene * 100 + sub} />
      <div className="bg-tint" />
      <div className="vignette" />

      <nav className="topbar">
        <span className="topbar-brand">{CONTENT.title}</span>
        <div className="dots" role="progressbar" aria-label="Scene progress">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              className={`dot ${i === scene ? "on" : i < scene ? "done" : ""}`}
              onClick={() => jump(i)}
              aria-label={`Go to ${s.label}`}
              title={s.label}
            />
          ))}
        </div>
        <div className="top-actions">
          <button
            className={`tb-btn ${autoPlay ? "on" : ""}`}
            onClick={toggleAuto}
            aria-pressed={autoPlay}
            title="Auto-play (A)"
          >
            {autoPlay ? <Pause size={13} /> : <Play size={13} />}
            <span>AUTO</span>
          </button>
          <button className="tb-btn" onClick={skipScene} title="Skip animation (S)">
            <SkipForward size={13} />
            <span>SKIP</span>
          </button>
          <button
            className={`tb-btn ${!muted ? "on" : ""}`}
            onClick={toggleMute}
            aria-pressed={!muted}
            title="Sound (M)"
          >
            {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            <span>{muted ? "MUTED" : "SOUND"}</span>
          </button>
          <button
            className={`tb-btn ${isFullscreen ? "on" : ""}`}
            onClick={toggleFullscreen}
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>FULL</span>
          </button>
          <button className="tb-btn" onClick={restart} title="Restart (R)">
            <RotateCcw size={13} />
            <span>RESTART</span>
          </button>
        </div>
      </nav>

      <main
        className="stage"
        ref={stageRef}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            e.currentTarget.classList.remove("shake", "shake-big");
          }
        }}
      >
        <div className="scene-sweep" key={`sw-${scene}-${sub}`} aria-hidden />
        <section className={`scene scene-dir-${dir}`} key={cur.id} aria-live="polite">
          {body}
        </section>
      </main>

      <footer className="controls">
        <button onClick={() => go(-1)} aria-label="Back" disabled={scene === 0 && sub === 0}>
          ◀ BACK
        </button>
        <span className="controls-label">
          {cur.id === "title" ? "Tap the 3D Pill to Begin" : cur.label}
          {cur.steps > 1 ? ` · ${sub + 1}/${cur.steps}` : ""}
        </span>
        {cur.id !== "title" && cur.id !== "thanks" && (
          <button
            className="controls-next"
            onClick={() => (scene === SCENES.length - 1 ? restart() : go(1))}
            aria-label="Next"
          >
            NEXT ▶
          </button>
        )}
      </footer>
    </div>
  );
}
