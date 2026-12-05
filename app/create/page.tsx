import { BetaQuestionnaire } from "@/components/beta/BetaQuestionnaire";
import { loadBetaAnswers } from "@/app/actions/beta";

export const metadata = {
  title: "Your questions",
  description: "Nine questions about you.",
};

export default async function CreatePage() {
  const initialAnswers = await loadBetaAnswers();
  return <BetaQuestionnaire initialAnswers={initialAnswers} />;
}
