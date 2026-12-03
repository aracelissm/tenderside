"use client";

import { useEffect, useRef } from "react";

/**
 * Fires once on mount to record a share-link view.
 * Drop into the recipient Manual view page.
 */
export function TrackShareView({ token }: { token: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || !token) return;
    sent.current = true;

    fetch(`/api/share/${encodeURIComponent(token)}/view`, {
      method: "POST",
    }).catch(() => {
      /* non-blocking */
    });
  }, [token]);

  return null;
}
