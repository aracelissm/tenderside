import { requireConsent } from "@/lib/auth/consent";

/** AI disclosure + recording consent + 18+ must be on record first (CLAUDE.md §5). */
export default async function CreateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireConsent("/create");
  return children;
}
