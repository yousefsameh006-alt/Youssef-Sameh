import { useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  BadgeCheck,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  RefreshCw,
  ShieldAlert,
  Target,
  UserCheck,
  X,
} from "lucide-react";
import { CONTENT } from "@/lib/fight-content";
import { sfx } from "@/lib/sfx";
import caseImg from "@/assets/case_leg.jpg.asset.json";
import { DancingClaude3D } from "./DancingClaude3D";
import { Fighter, Logo3D, NAMES } from "./Fighter";
import { MovesStage3D } from "./MovesStage3D";
import { PillHook3D } from "./PillHook3D";

const MOVE_ICONS = [
  Target,
  UserCheck,
  ClipboardList,
  CheckSquare,
  ShieldAlert,
  LayoutGrid,
  ImageIcon,
  Microscope,
  BadgeCheck,
  RefreshCw,
] as const;

type Shake = (big?: boolean) => void;

export function TitleScene({ shake, onOpenCase }: { shake: Shake; onOpenCase: () => void }) {
  useEffect(() => {
    sfx.blip();
  }, []);

  return (
    <div className="title-scene">
      <div className="title-head">
        <div className="title-kicker">A PATHOLOGY SHOWDOWN</div>
        <h1 className="title-main" aria-label={CONTENT.title}>
          <span className="title-grad">{CONTENT.title}</span>
        </h1>
        <p className="title-sub">{CONTENT.subtitle}</p>
      </div>

      <div className="title-pill-stage">
        <PillHook3D onOpened={onOpenCase} shake={shake} />
      </div>

      <div className="roster">
        <span className="roster-label">Our Team</span>
        <ul>
          {CONTENT.team.map((n, i) => (
            <li key={n} style={{ animationDelay: `${0.2 + i * 0.06}s` }}>
              {n}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CaseScene() {
  useEffect(() => {
    sfx.whoosh();
  }, []);
  return (
    <div className="case-scene">
      <div className="case-photo">
        <img
          src={caseImg.url}
          alt="Clinical photo: red, shiny, swollen lower leg"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
        <div className="scanline" />
        <span className="case-label">PATIENT FILE · LOWER LEG</span>
      </div>
      <div className="case-text">
        <span className="kicker">Case File</span>
        <h2>The Patient</h2>
        <p>{CONTENT.caseText}</p>
        <ul className="tags">
          {CONTENT.caseTags.map((t, i) => (
            <li key={t} style={{ animationDelay: `${0.2 + i * 0.07}s` }}>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function VsScene({ shake }: { shake: Shake }) {
  useEffect(() => {
    sfx.fight();
    const t = window.setTimeout(() => {
      sfx.hit();
      shake(true);
    }, 650);
    return () => window.clearTimeout(t);
  }, [shake]);
  return (
    <div className="vs-scene">
      <div className="vs-half vs-left">
        <Fighter side="gemini" />
        <div className="vs-name">
          {NAMES.gemini}
          <small>Google · the Visionary</small>
        </div>
      </div>
      <div className="vs-half vs-right">
        <Fighter side="claude" />
        <div className="vs-name">
          {NAMES.claude}
          <small>Anthropic · the Strategist</small>
        </div>
      </div>
      <div className="vs-mark">VS</div>
      <div className="vs-caption">Round 1: without the prompt · Round 2: with the prompt</div>
    </div>
  );
}

export const PROMPT_STEPS = 5;
export function PromptScene({ sub }: { sub: number }) {
  useEffect(() => {
    if (sub === 0) sfx.riser();
    else if (sub >= 4) sfx.up();
    else sfx.powerup();
  }, [sub]);
  return (
    <div className="prompt-scene">
      <span className="kicker">Power-up unlocked</span>
      <h2>
        The Secret Weapon: <em>The Structured Prompt</em>
      </h2>
      <p className="prompt-example">Example: {CONTENT.promptExample}</p>
      <div className="prompt-cards">
        {CONTENT.promptParts.map((p, i) => (
          <article key={p.key} className={`p-card ${i < sub ? "on" : ""}`}>
            <span className="p-num">0{i + 1}</span>
            <h3>{p.key}</h3>
            <p>{p.text}</p>
          </article>
        ))}
      </div>
      <div className={`prompt-load ${sub >= 4 ? "on" : ""}`}>
        <Fighter
          side="gemini"
          size="sm"
          action={sub >= 4 ? "charged" : "idle"}
          className={sub >= 4 ? "charged" : ""}
        />
        <div className="load-beam">
          <span>POWER-UP LOADED INTO BOTH FIGHTERS</span>
        </div>
        <Fighter
          side="claude"
          size="sm"
          action={sub >= 4 ? "charged" : "idle"}
          className={sub >= 4 ? "charged" : ""}
        />
      </div>
    </div>
  );
}

export function UpgradeScene({ side }: { side: "gemini" | "claude" }) {
  useEffect(() => {
    sfx.powerup();
    const t = window.setTimeout(() => sfx.up(), 380);
    return () => window.clearTimeout(t);
  }, [side]);

  const rows = CONTENT.upgrades[side];

  return (
    <div className={`upgrade-scene up-${side}`}>
      <div className="up-fighter">
        <Fighter side={side} action="charged" className="charged" />
        <div className="vs-name">
          {NAMES[side]}
          <small>Character Upgrade</small>
        </div>
        <div className="up-level-badge">LEVEL UP · STRUCTURED PROMPT</div>
      </div>

      <div className="up-list" role="table" aria-label={`${NAMES[side]} upgrade comparison`}>
        <div className="up-scan-beam" aria-hidden />
        <div className="up-row up-head" role="row">
          <span role="columnheader">Clinical Aspect</span>
          <span role="columnheader">Without Prompt</span>
          <span role="columnheader">After R·T·C·O Upgrade</span>
        </div>
        {rows.map(([aspect, before, after], i) => (
          <div
            className="up-row"
            role="row"
            key={aspect}
            style={{ animationDelay: `${0.08 + i * 0.07}s` }}
          >
            <span role="cell" className="up-aspect">
              {aspect}
            </span>
            <span role="cell" className="up-before">
              <X size={14} className="up-icon-x" aria-hidden />
              <span>{before}</span>
            </span>
            <span role="cell" className="up-after">
              <Check size={15} className="up-icon-check" aria-hidden />
              <span>{after}</span>
            </span>
          </div>
        ))}
        {side === "claude" && <p className="up-conclusion">{CONTENT.upgradeConclusion}</p>}
      </div>
    </div>
  );
}

export function FinalScene() {
  useEffect(() => {
    sfx.win();
    const t = window.setTimeout(() => sfx.fanfare(), 350);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="final-scene">
      <div className="final-winner">
        <div className="crown">★ WINNER · CLAUDE ★</div>
        <DancingClaude3D size="lg" />
        <p className="final-dance-caption">Structured consistency takes the belt</p>
      </div>

      <div className="final-cards">
        <article className="f-card f-claude">
          <div className="f-card-head">
            <div className="f-badge-logo">
              <Logo3D side="claude" />
            </div>
            <h3>Why Claude wins</h3>
          </div>
          <p>{CONTENT.final.winner}</p>
        </article>

        <article className="f-card f-gemini">
          <div className="f-card-head">
            <div className="f-badge-logo">
              <Logo3D side="gemini" />
            </div>
            <h3>Gemini&apos;s credit</h3>
          </div>
          <p>{CONTENT.final.geminiCredit}</p>
        </article>

        <article className="f-card f-gold">
          <div className="f-card-head">
            <span className="f-rtco">R·T·C·O</span>
            <h3>Real winner of the whole fight</h3>
          </div>
          <p>{CONTENT.final.realWinner}</p>
        </article>

        <p className="disclaimer">{CONTENT.final.disclaimer}</p>
      </div>
    </div>
  );
}

const MOVE_SHORT_LABELS = [
  "Be Specific",
  "Define Role",
  "Full Context",
  "Requirements",
  "Negative Rules",
  "Output Format",
  "Visual Refs",
  "Detail Level",
  "Verification",
  "Iterate",
] as const;

export const MOVES_STEPS = CONTENT.moves.length;
export function MovesScene({ sub }: { sub: number }) {
  const total = CONTENT.moves.length;
  const [selected, setSelected] = useState(sub);
  const [sweepKey, setSweepKey] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    setSelected(sub);
    setSweepKey((k) => k + 1);
    setTilt({ rx: 0, ry: 0 });
    sfx.blip();
  }, [sub]);

  const selectMove = (idx: number) => {
    const norm = ((idx % total) + total) % total;
    if (norm === selected) return;
    setSelected(norm);
    setSweepKey((k) => k + 1);
    setTilt({ rx: 0, ry: 0 });
    sfx.whoosh();
  };

  const handleActivePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Number((-ny * 7).toFixed(2)),
      ry: Number((nx * 9).toFixed(2)),
    });
  };

  const handleActivePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const getCircularOffset = (i: number) => {
    let diff = i - selected;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div className="moves-scene">
      <MovesStage3D activeIndex={selected} total={total} />

      <header className="moves-head">
        <div className="moves-head-top">
          <span className="kicker">Prompt Playbook</span>
          <span className="moves-counter tabular-nums">
            MOVE {String(selected + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
        <h2>10 Moves to Improve Your AI Prompts</h2>
      </header>

      <div className="moves-stage-viewport">
        <button
          type="button"
          className="moves-arrow moves-arrow-prev"
          onClick={() => selectMove(selected - 1)}
          aria-label="Previous move"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="moves-carousel" role="region" aria-label="10 Moves 3D Showcase">
          {CONTENT.moves.map(([title, desc, tip], i) => {
            const offset = getCircularOffset(i);
            const abs = Math.abs(offset);
            const isActive = offset === 0;
            const isClickableSide = abs === 1;
            const Icon = MOVE_ICONS[i] ?? Target;

            const tx =
              offset === 0 ? 0 : Math.sign(offset) * (abs === 1 ? 310 : abs === 2 ? 495 : 600);
            const tz = offset === 0 ? 24 : abs === 1 ? -95 : abs === 2 ? -210 : -340;
            const ry = offset === 0 ? tilt.ry : -Math.sign(offset) * (abs === 1 ? 22 : 36);
            const rx = isActive ? tilt.rx : 0;
            const sc = isActive ? 1 : abs === 1 ? 0.8 : abs === 2 ? 0.62 : 0.48;
            const opacity = isActive ? 1 : abs === 1 ? 0.65 : abs === 2 ? 0.22 : 0;

            return (
              <article
                key={title}
                onClick={isClickableSide ? () => selectMove(i) : undefined}
                onPointerMove={isActive ? handleActivePointerMove : undefined}
                onPointerLeave={isActive ? handleActivePointerLeave : undefined}
                aria-hidden={abs > 2}
                className={`move-card-3d ${isActive ? "is-active" : ""} ${
                  isClickableSide ? "is-side" : ""
                } ${i < selected ? "is-done" : ""}`}
                style={{
                  transform: `translate3d(${tx}px, ${abs * 6}px, ${tz}px) rotateY(${ry}deg) rotateX(${rx}deg) scale(${sc})`,
                  opacity,
                  visibility: abs > 2 ? "hidden" : "visible",
                  zIndex: 20 - abs,
                  pointerEvents: abs <= 1 ? "auto" : "none",
                }}
              >
                <div className="move-card-sheen" key={isActive ? `sw-${sweepKey}` : undefined} />
                <span className="move-corner tl" aria-hidden />
                <span className="move-corner tr" aria-hidden />
                <span className="move-corner bl" aria-hidden />
                <span className="move-corner br" aria-hidden />

                <div className="move-card-top">
                  <div className="move-emblem">
                    <Icon size={22} aria-hidden />
                  </div>
                  <div className="move-index-block">
                    <span className="move-index-label">COMBO MOVE</span>
                    <strong className="move-index-num tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </strong>
                  </div>
                </div>

                <h3 className="move-card-title">{title}</h3>
                <p className="move-card-desc">{desc}</p>

                <div className="move-card-divider" aria-hidden />

                <div className="move-card-example">
                  <span className="move-example-label">Clinical Example</span>
                  <p>{tip}</p>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          className="moves-arrow moves-arrow-next"
          onClick={() => selectMove(selected + 1)}
          aria-label="Next move"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="moves-command-dock" role="tablist" aria-label="Select move">
        <div className="moves-dock-track" aria-hidden>
          <div
            className="moves-dock-fill"
            style={{ transform: `scaleX(${(selected + 1) / total})` }}
          />
        </div>
        <div className="moves-dock-grid">
          {CONTENT.moves.map(([title], i) => {
            const Icon = MOVE_ICONS[i] ?? Target;
            const isActive = i === selected;
            const isDone = i < selected;
            return (
              <button
                type="button"
                key={title}
                role="tab"
                aria-selected={isActive}
                onClick={() => selectMove(i)}
                title={`${i + 1}. ${title}`}
                className={`dock-move-btn ${isActive ? "active" : isDone ? "done" : ""}`}
              >
                <span className="dock-move-head">
                  <Icon size={13} aria-hidden />
                  <span className="dock-move-num tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="dock-move-name">{MOVE_SHORT_LABELS[i] ?? title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ThanksScene({ onRestart }: { onRestart: () => void }) {
  const [countdown, setCountdown] = useState(9);

  useEffect(() => {
    sfx.win();
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        const next = prev > 0 ? prev - 1 : 9;
        sfx.blip();
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="thanks-scene">
      <div className="thanks-header">
        <span className="kicker">Clinical AI Showdown · Finale</span>
        <h2 className="thanks-title">THANK YOU!</h2>
        <p className="thanks-q">Any Questions?</p>
      </div>
      <div className="thanks-stage thanks-stage-solo">
        <DancingClaude3D size="lg" labCoat />
      </div>
      <div className="thanks-footer-row">
        <div className="thanks-continue">
          <span className="continue-label">CONTINUE?</span>
          <span className="continue-num">{countdown}</span>
        </div>
        <div className="thanks-divider" aria-hidden />
        <button className="btn-start" onClick={onRestart}>
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
}
