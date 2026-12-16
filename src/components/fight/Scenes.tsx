import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Check,
  CheckSquare,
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

export const MOVES_STEPS = CONTENT.moves.length;
export function MovesScene({ sub }: { sub: number }) {
  const [selected, setSelected] = useState(sub);
  const [rotStep, setRotStep] = useState(sub);

  useEffect(() => {
    setSelected(sub);
    setRotStep((prev) => {
      const n = CONTENT.moves.length;
      const curMod = ((prev % n) + n) % n;
      let diff = sub - curMod;
      if (diff > n / 2) diff -= n;
      if (diff < -n / 2) diff += n;
      return prev + diff;
    });
    sfx.blip();
  }, [sub]);

  const selectMove = (idx: number) => {
    const n = CONTENT.moves.length;
    const norm = ((idx % n) + n) % n;
    setRotStep((prev) => {
      const curMod = ((prev % n) + n) % n;
      let diff = norm - curMod;
      if (diff > n / 2) diff -= n;
      if (diff < -n / 2) diff += n;
      return prev + diff;
    });
    setSelected(norm);
    sfx.blip();
  };

  const current = CONTENT.moves[selected] ?? CONTENT.moves[0]!;
  const [curTitle, curDesc, curTip] = current;
  const ActiveIcon = MOVE_ICONS[selected] ?? Target;
  const wheelDeg = -rotStep * 36;
  const arcRadius = 45;
  const arcCirc = 2 * Math.PI * arcRadius;
  const arcOffset = arcCirc * (1 - (selected + 1) / CONTENT.moves.length);

  return (
    <div className="moves-scene">
      <div className="moves-head">
        <span className="kicker">Prompt Playbook</span>
        <h2>10 Moves to Improve Your AI Prompts</h2>
      </div>

      <div className="moves-dial-layout">
        <div className="moves-orbit-wrap">
          <div className="orbit-pointer" aria-hidden>
            <span className="orbit-pointer-dot" />
          </div>

          <svg className="moves-svg-dial" viewBox="0 0 100 100" aria-hidden>
            <circle className="dial-track-bg" cx="50" cy="50" r={arcRadius} />
            <circle
              className="dial-track-arc"
              cx="50"
              cy="50"
              r={arcRadius}
              strokeDasharray={arcCirc}
              strokeDashoffset={arcOffset}
            />
          </svg>

          <div className="moves-wheel" style={{ transform: `rotate(${wheelDeg}deg)` }}>
            <div className="moves-wheel-track" aria-hidden />
            {CONTENT.moves.map(([title], i) => {
              const angle = i * 36;
              return (
                <div
                  key={`sp-${title}`}
                  className="orbit-spoke"
                  style={{ transform: `rotate(${angle}deg)` }}
                  aria-hidden
                >
                  <span className={`spoke-line ${i === selected ? "active" : ""}`} />
                </div>
              );
            })}
            {CONTENT.moves.map(([title], i) => {
              const angle = i * 36;
              const isActive = i === selected;
              const isDone = i < selected;
              const Icon = MOVE_ICONS[i] ?? Target;
              return (
                <button
                  type="button"
                  key={title}
                  onClick={() => selectMove(i)}
                  className={`orbit-node ${isActive ? "active" : isDone ? "done" : ""}`}
                  style={{
                    transform: `rotate(${angle}deg) translateY(calc(-1 * var(--orbit-r))) rotate(${-angle - wheelDeg}deg)${isActive ? " scale(1.16)" : ""}`,
                  }}
                  aria-label={`Move ${i + 1}: ${title}`}
                  title={`${i + 1}. ${title}`}
                >
                  <Icon size={14} className="orbit-node-ico" aria-hidden />
                  <span className="orbit-node-num">{String(i + 1).padStart(2, "0")}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="moves-dial-core"
            onClick={() => selectMove(selected + 1)}
            aria-label="Rotate dial to next move"
          >
            <div className="core-ring" aria-hidden />
            <div className="core-glow" aria-hidden />
            <ActiveIcon size={30} className="core-icon" />
            <span className="core-num">{String(selected + 1).padStart(2, "0")}</span>
            <span className="core-tap">TAP TO ROTATE ↻</span>
          </button>
        </div>

        <article className="move-spotlight" key={selected}>
          <div className="move-spot-progress" aria-hidden>
            <div
              className="move-spot-progress-fill"
              style={{ width: `${((selected + 1) / CONTENT.moves.length) * 100}%` }}
            />
          </div>
          <div className="move-spot-meta">
            <span>MOVE {selected + 1} OF 10</span>
            <div className="move-spot-nav">
              <button
                type="button"
                className="spot-step-btn"
                onClick={() => selectMove(selected - 1)}
                aria-label="Previous move"
              >
                ◀
              </button>
              <button
                type="button"
                className="spot-step-btn"
                onClick={() => selectMove(selected + 1)}
                aria-label="Next move"
              >
                ▶
              </button>
            </div>
          </div>
          <h3>{curTitle}</h3>
          <p className="move-spot-desc">{curDesc}</p>
          <p className="move-spot-tip">
            <strong>Clinical Example:</strong> {curTip}
          </p>
          <div className="move-dots-row" role="tablist" aria-label="Select move">
            {CONTENT.moves.map(([title], i) => (
              <button
                type="button"
                key={title}
                role="tab"
                aria-selected={i === selected}
                onClick={() => selectMove(i)}
                className={`move-step-pill ${i === selected ? "active" : ""}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </article>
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
