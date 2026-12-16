import { createFileRoute } from "@tanstack/react-router";
import { FightShow } from "@/components/fight/FightShow";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Diagnosis with AI — Gemini vs Claude" },
      {
        name: "description",
        content:
          "A fighting-game presentation: Gemini vs Claude diagnosing one pathology case, with and without a structured prompt.",
      },
      { property: "og:title", content: "Diagnosis with AI — Gemini vs Claude" },
      {
        property: "og:description",
        content: "Gemini vs Claude on one pathology case, with and without a structured prompt.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FightShow,
});
