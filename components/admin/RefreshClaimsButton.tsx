"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { refreshSessionForRoleClaim } from "@/lib/auth/refresh-role";
import { Button } from "@/components/ui/Button";

export function RefreshClaimsButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      await refreshSessionForRoleClaim();
      router.refresh();
    });
  }

  return (
    <Button onClick={handleClick} disabled={pending} size="sm">
      {pending ? "Refreshing session…" : "Refresh session (re-issue JWT)"}
    </Button>
  );
}
