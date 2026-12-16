// All presentation text lives here. Crisp, presentation-ready phrasing; medical facts unchanged.
export type Side = "gemini" | "claude" | "draw";

export interface Exchange {
  criterion: string;
  gemini: string;
  claude: string;
  winner: Side;
  reason: string;
}

export interface RoundData {
  number: number;
  title: string;
  exchanges: Exchange[];
  overall: string;
  winner: Exclude<Side, "draw">;
}

export const CONTENT = {
  title: "Diagnosis with AI",
  subtitle:
    "Clinical case showdown: Gemini vs. Claude — before and after applying a structured prompt",
  team: [
    "Youssef Sameh",
    "Zeina Awad",
    "Mahy Youssef",
    "Malak Rashed",
    "Mai Mustafa",
    "Dina Mohamed",
    "Abdallah Elsharkawy",
  ],
  caseText:
    "A 52-year-old female presents with lower-leg pain, redness, swelling, warmth, tenderness, and fever following a minor skin injury. She has a 10-year history of diabetes and hypertension, managed with Glucophage XR 1000 mg and captopril 50 mg.",
  caseTags: [
    "52 y/o Female",
    "Diabetes · 10 yrs",
    "Hypertension · 10 yrs",
    "Fever & Tenderness",
    "Glucophage XR 1000 mg",
    "Captopril 50 mg",
  ],
  rounds: [
    {
      number: 1,
      title: "Without Structured Prompt",
      exchanges: [
        {
          criterion: "Diagnosis",
          gemini: "Splits between cellulitis and erysipelas across separate replies.",
          claude: "Clearly identifies cellulitis as the most likely diagnosis.",
          winner: "claude",
          reason: "Consistent leading diagnosis",
        },
        {
          criterion: "Clinical Depth",
          gemini: "Covers clinical features and next steps across fragmented replies.",
          claude: "Delivers an organized breakdown with risk factors and differentials.",
          winner: "claude",
          reason: "Structured clinical reasoning",
        },
        {
          criterion: "Image Analysis",
          gemini:
            "Notes both diffuse redness and sharply defined, raised borders across separate runs.",
          claude: "Describes diffuse, shiny erythema, tense skin, swelling, and vague borders.",
          winner: "gemini",
          reason: "Broader visual interpretations",
        },
        {
          criterion: "Pathology",
          gemini: "Names Streptococcus pyogenes and S. aureus, without explaining pathogenesis.",
          claude: "Names Streptococcus and S. aureus, without explaining pathogenesis.",
          winner: "draw",
          reason: "Both name causative organisms only",
        },
      ],
      overall:
        "Claude delivers a consistent diagnosis and cleaner structure; Gemini adds visual interpretations but gives mixed conclusions.",
      winner: "claude",
    },
    {
      number: 2,
      title: "With Structured Prompt",
      exchanges: [
        {
          criterion: "Diagnosis",
          gemini: "Acute non-purulent bacterial cellulitis.",
          claude: "Acute non-purulent cellulitis, likely streptococcal ± S. aureus.",
          winner: "claude",
          reason: "Greater diagnostic precision",
        },
        {
          criterion: "Clinical Depth",
          gemini: "Maps distribution, morphology, and key exclusions.",
          claude: "Separates confirmed visual signs from unconfirmed findings.",
          winner: "claude",
          reason: "Clearer clinical organization",
        },
        {
          criterion: "Image Analysis",
          gemini:
            "Reports both diffuse redness and sharply raised borders across separate outputs.",
          claude: "Details diffuse, shiny redness, tense swelling, and poorly defined margins.",
          winner: "claude",
          reason: "Separates visible vs. unconfirmable signs",
        },
        {
          criterion: "Pathology",
          gemini: "Names S. pyogenes and S. aureus without detailing pathogenesis.",
          claude: "Names Streptococcus and S. aureus without detailing pathogenesis.",
          winner: "draw",
          reason: "Both identify organisms; neither details pathogenesis",
        },
      ],
      overall:
        "With the structured prompt, both models sharpen dramatically — Claude leads in diagnostic consistency, evidence boundaries, and organization.",
      winner: "claude",
    },
  ] satisfies RoundData[],
  promptExample:
    "Guiding an AI model to evaluate clinical manifestations and prioritize probable diagnoses",
  promptParts: [
    { key: "Role", text: "Act as an expert dermatologist with 10 years of clinical experience." },
    {
      key: "Task",
      text: "Analyze the clinical presentation and suggest the most likely diagnosis.",
    },
    {
      key: "Context",
      text: "52-year-old diabetic, hypertensive female with leg pain, swelling, warmth, fever, clinical photo, and medications.",
    },
    {
      key: "Output",
      text: "Rank possible diagnoses with supporting vs. missing features and justify each choice.",
    },
  ],
  upgrades: {
    gemini: [
      [
        "Diagnosis",
        "Cellulitis or Erysipelas (split output)",
        "Acute non-purulent bacterial cellulitis (single leading diagnosis)",
      ],
      ["Depth", "Single-line summary", "Full section-by-section clinical breakdown"],
      [
        "Image analysis",
        "None provided",
        "Distribution, morphology, and ulcer/necrosis exclusions",
      ],
      [
        "Differential",
        "Erysipelas listed only as an alternative",
        "Four differentials with key distinguishing clues",
      ],
      [
        "Pathology",
        "None provided",
        "Pathogens, hyaluronidase spread, TNF-α/IL-1 cascade, expected microscopy",
      ],
      [
        "Work-up & risks",
        "None provided",
        "Blood panel, cultures, ultrasound; abscess, necrotizing fasciitis, sepsis",
      ],
      ["Confidence", "Not stated", "Rated high; limitations omitted in slides"],
    ],
    claude: [
      [
        "Diagnosis",
        "Cellulitis (streptococcal or staphylococcal)",
        "Acute non-purulent cellulitis, likely streptococcal ± S. aureus",
      ],
      ["Depth", "Single sentence", "Full section-by-section clinical breakdown"],
      ["Image analysis", "None provided", "Separates visible signs from unconfirmable findings"],
      [
        "Differential",
        "None provided",
        "Five differentials, each with explicit exclusion criteria",
      ],
      ["Pathology", "None provided", 'Five-step pathogenesis; histology marked "not shown here"'],
      [
        "Work-up & risks",
        "None provided",
        "Six investigations; low blood-culture yield; 48–72 h follow-up",
      ],
      [
        "Confidence & sources",
        "None provided",
        "High for cellulitis, low–moderate for organism; clear limits + 2 references",
      ],
    ],
  } as Record<"gemini" | "claude", [string, string, string][]>,
  upgradeConclusion:
    "When structured with R·T·C·O, Claude produces the most complete, transparent, and clinically organized output.",
  final: {
    winner:
      "Consistent leading diagnosis, structured clinical reasoning, explicit separation of visible vs. unconfirmable findings, clear uncertainty limits, and cited references.",
    geminiCredit:
      "Strong visual observations in Round 1 and detailed biochemical pathogenesis (hyaluronidase and TNF-α / IL-1 cascade) once guided by the structured prompt.",
    realWinner:
      "The Structured Prompt (R·T·C·O) — transforming both models into far sharper clinical tools.",
    disclaimer:
      "Educational comparison on a single case — not a clinical benchmark. AI output must always be verified by a qualified clinician.",
  },
  moves: [
    [
      "Be Specific, Not General",
      "Describe the exact clinical question you want answered.",
      'Instead of "What is this?", ask "Evaluate this lower-leg erythema and fever for acute soft-tissue infection."',
    ],
    [
      "Define the AI's Role",
      "Assign the specialist persona or expertise level.",
      'Start with "Act as a board-certified dermatologist with 10 years of inpatient consult experience."',
    ],
    [
      "Provide Full Context",
      "Include patient history, timeline, and key medications.",
      "List age, diabetes/hypertension duration, onset after trauma, and Glucophage XR + captopril doses.",
    ],
    [
      "Set Clear Requirements",
      "List every section or factor the answer must cover.",
      "Require diagnosis, differentials, visible vs. missing signs, pathogenesis, work-up, and red flags.",
    ],
    [
      "Give Negative Instructions",
      "State explicitly what assumptions or filler to avoid.",
      'Add "Do not invent invisible physical-exam findings or assume lab results not provided."',
    ],
    [
      "Specify Output Format",
      "Define tables, rankings, or step-by-step structure.",
      "Ask for ranked differentials with supporting vs. excluding criteria in structured sections.",
    ],
    [
      "Use Visual References",
      "Attach clinical photos or reference examples to ground output.",
      "Upload the clinical lower-leg image alongside the text prompt so morphology guides reasoning.",
    ],
    [
      "Set Level of Detail",
      "Clarify whether you need a brief overview or deep mechanism.",
      'Specify "Include step-by-step microbial pathogenesis and expected histologic findings."',
    ],
    [
      "Demand Verification",
      "Ask for confidence levels, limitations, and cited sources.",
      'Require "State diagnostic confidence, evidence limits, and peer-reviewed clinical references."',
    ],
    [
      "Iterate & Refine",
      "Review gaps and sharpen follow-up prompts until accurate.",
      "Check missing red flags or vague margins and add targeted constraints in the next pass.",
    ],
  ] as [string, string, string][],
};

export const MAX_HEARTS = 4;

/** Hearts left for each fighter after `hits` exchanges of a round have landed. */
export function heartsAfter(round: RoundData, hits: number, ko: boolean) {
  let gemini = MAX_HEARTS;
  let claude = MAX_HEARTS;
  round.exchanges.slice(0, hits).forEach((ex) => {
    if (ex.winner === "claude") gemini -= 1;
    if (ex.winner === "gemini") claude -= 1;
  });
  if (ko) {
    if (round.winner === "claude") gemini = 0;
    else claude = 0;
  }
  return { gemini: Math.max(0, gemini), claude: Math.max(0, claude) };
}
