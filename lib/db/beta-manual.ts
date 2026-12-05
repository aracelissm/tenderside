import { listMyManuals, upsertMyManual } from "@/lib/db/manuals";
import {
  BETA_QUESTIONS,
  BETA_QUESTION_IDS,
  answerToText,
  type BetaAnswer,
} from "@/lib/questionnaire/beta";

/** Title the recipient sees. Copy is the founder's call. */
export const BETA_MANUAL_TITLE = "Understanding me";

/**
 * During beta there is no AI-written manual: the manual IS the person's own
 * answers, keyed by question id (b1..b9). Skipped and empty answers are left
 * out. Pass `keys` to limit it to the questions the person chose to share.
 */
export function buildManualContent(
  answers: Record<string, BetaAnswer>,
  keys?: readonly string[]
): Record<string, string> {
  const content: Record<string, string> = {};
  for (const q of BETA_QUESTIONS) {
    if (keys && !keys.includes(q.id)) continue;
    const text = answerToText(answers[q.id]);
    if (text) content[q.id] = text;
  }
  return content;
}

/** Keeps only real question ids, in question order, no duplicates. */
export function cleanSelection(keys: readonly string[]): string[] {
  const wanted = new Set(keys);
  return BETA_QUESTION_IDS.filter((id) => wanted.has(id));
}

/**
 * Each share link gets its OWN `manuals` row holding only the answers chosen
 * for that link. Answers that weren't chosen are never in that row, so there is
 * nothing for a recipient (or a bug) to leak. The chosen question ids are kept
 * in `answers.keys` so later edits can refresh the right copy.
 * Returns the new manual id, or null.
 */
export async function createShareManual(
  answers: Record<string, BetaAnswer>,
  keys: readonly string[]
): Promise<string | null> {
  const selection = cleanSelection(keys);
  const saved = await upsertMyManual({
    id: null,
    title: BETA_MANUAL_TITLE,
    content: buildManualContent(answers, selection),
    answers: { keys: selection },
  });
  return saved?.id ?? null;
}

/**
 * After the person edits an answer, refresh every shared copy so a link always
 * shows their current words for the questions it was created with. A copy with
 * no recorded `keys` (made before selection existed) means "everything".
 */
export async function syncShareManuals(
  answers: Record<string, BetaAnswer>
): Promise<void> {
  const manuals = await listMyManuals();
  for (const m of manuals) {
    const raw = (m.answers as { keys?: unknown } | null)?.keys;
    const keys = Array.isArray(raw)
      ? cleanSelection(raw.filter((k): k is string => typeof k === "string"))
      : undefined;
    await upsertMyManual({
      id: m.id,
      title: BETA_MANUAL_TITLE,
      content: buildManualContent(answers, keys),
      answers: keys ? { keys } : {},
    });
  }
}
