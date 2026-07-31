import { CreateFlow } from "@/components/mvp/CreateFlow";

export const metadata = {
  title: "Create Your Manual",
  description: "Answer ten honest questions. We’ll turn them into your Human Manual.",
};

export default function CreatePage() {
  return <CreateFlow />;
}
