/**
 * The 9 beta questions (revised Dec 4, 2026 — see tenderside-questions-revised.md).
 *
 * Beta runs as a plain questionnaire (no AI chat). The longer 9-section /
 * 47-question set in ./sections.ts is kept for the later full version.
 *
 * Rules (from the draft): one idea per question, plain words, easy → deeper →
 * love. Every question is skippable. Quick picks are a starting point, never
 * the whole answer; the free-text box is always there. Q6 and Q9 have no picks
 * on purpose.
 *
 * Copy here is the founder's. Don't reword it without being asked.
 */

export type BetaQuestion = {
  id: string;
  prompt: string;
  /** One short example in the founder's voice, to unblock a blank page. */
  example: string;
  /** Optional starters. Empty = free text only. */
  quickPicks: readonly string[];
  /** The "in your own words" label above the text box. */
  freeTextPrompt: string;
};

export const BETA_QUESTIONS: readonly BetaQuestion[] = [
  {
    id: "b1",
    prompt: "What makes you feel safe?",
    example: "I feel safe when people listen without trying to fix me.",
    quickPicks: ["Just listen", "A hug", "Time to think", "Sit with me quietly"],
    freeTextPrompt: "In your own words, what makes you feel safe?",
  },
  {
    id: "b2",
    prompt: 'When you say "I\'m fine", what do you usually mean?',
    example: "Most of the time it means I'm tired, not mad.",
    quickPicks: [
      "I'm tired, not mad",
      "I don't want to fight, I want to feel heard",
      "I need a hug, not advice",
      "Ask again later",
      "I need space, not silence",
    ],
    freeTextPrompt: 'What does "I\'m fine" usually mean for you?',
  },
  {
    id: "b3",
    prompt: 'When you say "okay", what do you usually mean?',
    example: "Sometimes I mean I'm hurt, but I want to see you.",
    quickPicks: ["I'm hurt", "We're good", "I need time", "I don't know yet"],
    freeTextPrompt: 'Tell me about a time you said "okay" and meant something else.',
  },
  {
    id: "b4",
    prompt: "When you're upset, what do you do first? How can someone tell?",
    example: "I go quiet and look away.",
    quickPicks: [
      "I go quiet",
      "I need to leave the room",
      "I joke about it",
      "I keep doing normal things",
    ],
    freeTextPrompt: "What do you do, and what should someone notice?",
  },
  {
    id: "b5",
    prompt: "How do you like to be comforted? What makes it worse?",
    example: "Don't try to fix it first. Just hear me.",
    quickPicks: [
      "Listen first",
      "Hug me",
      "Give me time alone, then come back",
      "Ask me what I need",
    ],
    freeTextPrompt: "What helps, and what doesn't help at all?",
  },
  {
    id: "b6",
    prompt: "What is hard for you to say out loud, even to people you love?",
    example: "I'm hurt. I need you.",
    quickPicks: [],
    freeTextPrompt: "In your own words, what's hard to say, and why?",
  },
  {
    id: "b7",
    prompt: "What did you learn growing up about showing feelings?",
    example: "I learned to say I'm fine and keep going.",
    quickPicks: [
      "I could be sad",
      "I had to be strong",
      "Feelings were too much",
      "We didn't talk about it",
    ],
    freeTextPrompt: "What did home teach you about feelings?",
  },
  {
    id: "b8",
    prompt: "After a fight or a hurt moment, how do you want someone to come back to you?",
    example: "Come back calm, don't pretend nothing happened.",
    quickPicks: ["Say sorry first", "Give me space, then talk", "A hug", "Just be near me"],
    freeTextPrompt: "What helps you feel close again?",
  },
  {
    id: "b9",
    prompt: "What makes you feel most loved and seen?",
    example: "When someone remembers the small things.",
    quickPicks: [],
    freeTextPrompt: "What's a small thing that makes you feel really loved?",
  },
];

export const BETA_QUESTION_IDS = BETA_QUESTIONS.map((q) => q.id);

export const BETA_MAX_FREE_TEXT = 4000;

/** What we store per question. `skipped` means the person chose to pass. */
export type BetaAnswer = {
  picks: string[];
  freeText: string;
  skipped: boolean;
};

/**
 * Plain-text version of one answer, exactly what the person chose and wrote:
 * their picks on the first line, then their own words. No rewriting.
 * Returns "" when there's nothing to show (skipped or empty).
 */
export function answerToText(answer: BetaAnswer | undefined): string {
  if (!answer || answer.skipped) return "";
  const picks = answer.picks.join(", ");
  const own = answer.freeText.trim();
  return [picks, own].filter(Boolean).join("\n\n");
}
