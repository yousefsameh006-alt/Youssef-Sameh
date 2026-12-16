import { useEffect, useState } from "react";
import { CONTENT, heartsAfter, type RoundData } from "@/lib/fight-content";
import { sfx } from "@/lib/sfx";
import { Fighter, type FighterAction, NAMES } from "./Fighter";
import { Hearts } from "./Hearts";

export const ROUND_STEPS = 10;

export function FightRound({
  round,
  sub,
  shake,
}: {
  round: RoundData;
  sub: number;
  shake: (big?: boolean) => void;
}) {
  const exIndex = sub >= 1 && sub <= 8 ? Math.floor((sub - 1) / 2) : -1;
  const isHit = exIndex >= 0 && (sub - 1) % 2 === 1;
  const isKO = sub === 9;
  const hits = Math.min(4, Math.floor(sub / 2));
  const hearts = heartsAfter(round, hits, false);
  const [koDone, setKoDone] = useState(false);
  const shown = heartsAfter(round, hits, isKO && koDone);
  const ex = exIndex >= 0 ? round.exchanges[exIndex] : undefined;
  const loser = round.winner === "claude" ? "gemini" : "claude";

  useEffect(() => {
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    setKoDone(false);
    if (sub === 0) {
      sfx.gong();
      at(1300, () => {
        sfx.slam();
        shake();
      });
    } else if (isHit && ex) {
      sfx.whoosh();
      if (ex.winner === "draw") {
        at(420, () => {
          sfx.clash();
          shake();
        });
      } else {
        at(420, () => {
          sfx.punch();
          shake();
        });
        at(650, () => sfx.heart());
      }
    } else if (exIndex >= 0) {
      sfx.blip();
    } else if (isKO) {
      sfx.riser();
      at(1500, () => sfx.whoosh());
      at(1850, () => {
        sfx.heavy();
        shake(true);
        setKoDone(true);
      });
      at(2300, () => sfx.ko());
      at(3800, () => sfx.fanfare());
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, round.number]);

  const attackClass = (side: "gemini" | "claude"): FighterAction => {
    if (isKO) return side === round.winner ? "finisher" : koDone ? "dead" : "dizzy";
    if (!isHit || !ex) return "ready";
    if (ex.winner === "draw") return "clash";
    return ex.winner === side ? "attack" : "hurt";
  };

  const gAct = attackClass("gemini");
  const cAct = attackClass("claude");

  return (
    <div className="fight">
      <header className="hud">
        <div className="hud-side hud-gemini">
          <div className="hud-name">{NAMES.gemini}</div>
          <Hearts count={isKO ? shown.gemini : hearts.gemini} side="gemini" />
        </div>
        <div className="hud-center">
          <div className="hud-round">ROUND {round.number}</div>
          <div className="hud-sub">{round.title}</div>
        </div>
        <div className="hud-side hud-claude">
          <div className="hud-name">{NAMES.claude}</div>
          <Hearts count={isKO ? shown.claude : hearts.claude} side="claude" />
        </div>
      </header>

      <div className="arena">
        <div className="arena-glow" aria-hidden />
        <Fighter side="gemini" action={gAct} className={`pos-left act-${gAct}`} />
        <Fighter side="claude" action={cAct} className={`pos-right act-${cAct}`} />
        {isHit && ex && (
          <div className={`impact impact-${ex.winner}`} key={`i-${sub}`}>
            <i className="impact-ring" />
            <i className="impact-ring impact-ring-2" />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        )}
        {isHit && ex && (
          <div className={`hit-stamp hit-stamp-${ex.winner}`} key={`s-${sub}`}>
            {ex.winner === "draw" ? "CLASH! — DRAW" : `${NAMES[ex.winner]} HITS!`}
            <small>{ex.reason}</small>
          </div>
        )}
        {sub === 0 && (
          <div className="banner-stack">
            <div className="banner banner-round">ROUND {round.number}</div>
            <div className="banner banner-fight">FIGHT!</div>
          </div>
        )}
        {isKO && (
          <div className="banner-stack">
            <div className="banner banner-finish">FINISH IT!</div>
            {koDone && <div className="banner banner-ko">K.O.</div>}
            {koDone && (
              <div className={`banner banner-wins banner-wins-${round.winner}`}>
                {NAMES[round.winner]} WINS
              </div>
            )}
          </div>
        )}
      </div>

      <section className="exchange">
        {ex ? (
          <>
            <article
              className={`ex-card ex-gemini ${isHit ? (ex.winner === "gemini" ? "win" : ex.winner === "draw" ? "tie" : "lose") : ""}`}
              key={`eg-${exIndex}`}
            >
              <h3>Gemini</h3>
              <p>{ex.gemini}</p>
            </article>
            <div className="ex-criterion" key={`ec-${exIndex}`}>
              <span>Criterion {exIndex + 1} of 4</span>
              <strong>{ex.criterion}</strong>
            </div>
            <article
              className={`ex-card ex-claude ${isHit ? (ex.winner === "claude" ? "win" : ex.winner === "draw" ? "tie" : "lose") : ""}`}
              key={`ecl-${exIndex}`}
            >
              <h3>Claude</h3>
              <p>{ex.claude}</p>
            </article>
          </>
        ) : isKO ? (
          <p className={`ex-overall ex-overall-${round.winner} ${koDone ? "show" : ""}`}>
            <b>Round {round.number} Verdict:</b> {round.overall}
            {round.number === 1 && <em> Round loser: {NAMES[loser]} — Pathology scored a draw.</em>}
          </p>
        ) : (
          <p className="ex-hint">
            {CONTENT.rounds.length} Rounds · 4 Clinical Criteria Each · Press Next or → to Reveal
          </p>
        )}
      </section>
    </div>
  );
}
