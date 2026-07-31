/**
 * Concise 10-question MVP questionnaire.
 * Maps into the Human Manual sections defined in the product docs.
 */

export type MvpQuestion = {
  id: string;
  prompt: string;
  helper?: string;
  input: "multiselect" | "text" | "letter";
  options?: readonly string[];
  mapsTo: string;
};

export const MVP_QUESTIONS: readonly MvpQuestion[] = [
  {
    id: "q1",
    prompt:
      "When something important is on your mind — a feeling, a frustration, a thought you can’t shake — what do you usually do with it?",
    input: "multiselect",
    options: [
      "Talk it through right away",
      "Write it down first",
      "Go quiet and process internally",
      "Wait until I feel safe enough to share",
    ],
    mapsTo: "How I Communicate",
  },
  {
    id: "q2",
    prompt:
      "Think of a moment when you felt truly heard by someone — not just listened to, but heard. What did they do that made the difference?",
    input: "text",
    mapsTo: "How I Communicate",
  },
  {
    id: "q3",
    prompt: "What makes you stop sharing?",
    input: "multiselect",
    options: [
      "Raised voices",
      "Being interrupted",
      "Dismissive body language",
      "Sarcasm or eye-rolling",
      'Being told I’m "too much" or "too sensitive"',
      "Feeling rushed",
    ],
    mapsTo: "How I Communicate",
  },
  {
    id: "q4",
    prompt:
      "Which of these emotional needs matter most to you — the ones that, when they’re met, make everything feel more okay?",
    input: "multiselect",
    options: [
      "Reassurance",
      "Consistency",
      "Honesty",
      "Gentleness",
      "Space to feel without fixing",
      "Quality time",
      "Verbal affirmation",
      "Patience",
    ],
    mapsTo: "What I Need to Feel Safe",
  },
  {
    id: "q5",
    prompt:
      "When stress builds and it all becomes too much, what usually happens to you?",
    input: "multiselect",
    options: [
      "I get sharp or need to fix things",
      "I pull away and need space",
      "I shut down and can’t think or speak",
      "I over-accommodate and say I’m fine",
    ],
    mapsTo: "What Happens When I’m Overwhelmed",
  },
  {
    id: "q6",
    prompt:
      "When you’re in that place, what actually helps — even if you can’t ask for it in the moment?",
    input: "multiselect",
    options: [
      "Space and silence",
      "Someone to sit with me quietly",
      "Physical touch (hug, hand)",
      "To be told it’s going to be okay",
      "A practical next step",
      "Time alone to regulate",
    ],
    mapsTo: "What Happens When I’m Overwhelmed",
  },
  {
    id: "q7",
    prompt: "When a disagreement starts, what’s your first instinct?",
    input: "multiselect",
    options: [
      "Address it head-on immediately",
      "Avoid it and hope it passes",
      "Go quiet and need time before responding",
      "Get defensive",
      "Try to smooth it over quickly",
    ],
    mapsTo: "How I Navigate Disagreements",
  },
  {
    id: "q8",
    prompt:
      "How do you most naturally show love? And how do you most want to receive it? (These can be different — that’s completely okay.)",
    input: "text",
    mapsTo: "How I Love & Want to Be Loved",
  },
  {
    id: "q9",
    prompt:
      "Is there a small thing — maybe something no one would think of — that always makes you feel loved or cared for?",
    input: "text",
    mapsTo: "How I Love & Want to Be Loved",
  },
  {
    id: "q10",
    prompt:
      "If you could make the people who love you understand one thing about you — one thing that would change everything — what would it be?",
    input: "letter",
    mapsTo: "What I Wish You Knew",
  },
] as const;

export const MANUAL_SECTIONS = [
  { id: "communication", title: "How I Communicate" },
  { id: "safety", title: "What I Need to Feel Safe" },
  { id: "overwhelm", title: "What Happens When I’m Overwhelmed" },
  { id: "conflict", title: "How I Navigate Disagreements" },
  { id: "love", title: "How I Love & Want to Be Loved" },
  { id: "wish", title: "What I Wish You Knew" },
] as const;
