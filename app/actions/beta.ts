"use server";

import { createClient } from "@/lib/supabase/server";
import { syncShareManuals } from "@/lib/db/beta-manual";
import {
  BETA_MAX_FREE_TEXT,
  BETA_QUESTIONS,
  type BetaAnswer,
} from "@/lib/questionnaire/beta";

export type SaveResult = { success: true } | { success: false; error: string };

/**
 * Saves one answer for the signed-in user. Row-level security (migration 020)
 * also limits writes to the caller's own rows; the checks here keep bad input
 * out and give friendly errors.
 *
 * Never log answer content: only error codes.
 */
export async function saveBetaAnswer(
  questionId: string,
  answer: BetaAnswer
): Promise<SaveResult> {
  const question = BETA_QUESTIONS.find((q) => q.id === questionId);
  if (!question) return { success: false, error: "That question doesn't exist." };

  // Only accept the offered picks (they're starters, not free input).
  const picks = [...new Set(answer.picks)].filter((p) =>
    question.quickPicks.includes(p)
  );
  const freeText = String(answer.freeText ?? "").trim().slice(0, BETA_MAX_FREE_TEXT);
  const skipped = Boolean(answer.skipped) && picks.length === 0 && freeText === "";

  if (!skipped && picks.length === 0 && freeText === "") {
    return { success: false, error: "Add an answer, or choose Skip." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Please sign in again to continue." };

  const { error } = await supabase.from("beta_answers").upsert(
    {
      user_id: user.id,
      question_id: questionId,
      picks,
      free_text: freeText,
      skipped,
    },
    { onConflict: "user_id,question_id" }
  );

  if (error) {
    console.error("[beta] saveBetaAnswer failed:", error.code);
    return { success: false, error: "We couldn't save that. Please try again." };
  }

  // If they've already shared, keep each shared copy in step with their edits.
  // Best effort: the answer itself is already saved.
  try {
    await syncShareManuals(await loadBetaAnswers());
  } catch {
    console.error("[beta] syncShareManuals failed");
  }
  return { success: true };
}

/** The signed-in user's saved answers, keyed by question id. */
export async function loadBetaAnswers(): Promise<Record<string, BetaAnswer>> {
  const supabase = await createClient();

  // Signing out re-renders the current page for a moment with no session. That
  // isn't an error: there is simply nothing to load, so skip the database.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return {};

  const { data, error } = await supabase
    .from("beta_answers")
    .select("question_id, picks, free_text, skipped");

  if (error) {
    console.error("[beta] loadBetaAnswers failed:", error.code);
    return {};
  }

  const out: Record<string, BetaAnswer> = {};
  for (const row of data ?? []) {
    out[row.question_id as string] = {
      picks: (row.picks as string[]) ?? [],
      freeText: (row.free_text as string) ?? "",
      skipped: Boolean(row.skipped),
    };
  }
  return out;
}

/**
 * Permanently deletes everything the signed-in person gave us for the beta:
 * their saved answers and every shared copy of them. Share links are removed
 * with their copies (database cascade), so every link they sent stops working
 * at once. The sign-in itself stays so they can start again, and the consent
 * record is kept as proof of what they agreed to.
 *
 * Shared copies go first: that is what other people can see. Running it again
 * is safe if the second step failed.
 */
export async function deleteMyAnswers(): Promise<SaveResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Please sign in again to continue." };

  const { error: manualsError } = await supabase
    .from("manuals")
    .delete()
    .eq("user_id", user.id);
  if (manualsError) {
    console.error("[beta] deleteMyAnswers manuals failed:", manualsError.code);
    return { success: false, error: "We couldn't delete everything. Please try again." };
  }

  const { error: answersError } = await supabase
    .from("beta_answers")
    .delete()
    .eq("user_id", user.id);
  if (answersError) {
    console.error("[beta] deleteMyAnswers answers failed:", answersError.code);
    return { success: false, error: "We couldn't delete everything. Please try again." };
  }

  return { success: true };
}
