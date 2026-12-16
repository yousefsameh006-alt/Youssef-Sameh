import { MAX_HEARTS } from "@/lib/fight-content";

export function Hearts({ count, side }: { count: number; side: "gemini" | "claude" }) {
  return (
    <div className={`hearts hearts-${side}`} aria-label={`${count} of ${MAX_HEARTS} hearts left`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => {
        const alive = side === "gemini" ? i < count : MAX_HEARTS - 1 - i < count;
        return (
          <svg key={i} viewBox="0 0 24 22" className={`heart ${alive ? "alive" : "broken"}`}>
            <path className="heart-l" d="M12 21 2.5 11.5A5.6 5.6 0 0 1 12 4.2V21Z" />
            <path className="heart-r" d="M12 21 21.5 11.5A5.6 5.6 0 0 0 12 4.2V21Z" />
          </svg>
        );
      })}
    </div>
  );
}
