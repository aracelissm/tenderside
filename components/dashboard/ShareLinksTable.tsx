"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Copy, Loader2, Trash2 } from "lucide-react";
import { revokeShareLink } from "@/app/actions/share";
import {
  isShareExpired,
  isShareRevoked,
  isShareTokenActive,
  type ShareTokenRow,
} from "@/lib/db/share-status";

function formatWhen(iso: string | null): string {
  if (!iso) return "Never";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "Unknown";
  }
}

function statusOf(row: ShareTokenRow): {
  label: string;
  color: string;
  bg: string;
} {
  if (isShareRevoked(row.revoked_at)) {
    return {
      label: "Revoked",
      color: "#C98A5C",
      bg: "rgba(201, 138, 92, 0.14)",
    };
  }
  if (isShareExpired(row.expires_at)) {
    return {
      label: "Expired",
      color: "#8C8577",
      bg: "rgba(140, 133, 119, 0.16)",
    };
  }
  return {
    label: "Active",
    color: "#D4AF37",
    bg: "rgba(212, 175, 55, 0.14)",
  };
}

function maskToken(token: string): string {
  if (token.length <= 10) return token;
  return `${token.slice(0, 6)}…${token.slice(-4)}`;
}

type Props = {
  links: ShareTokenRow[];
  origin: string;
};

export function ShareLinksTable({ links: initial, origin }: Props) {
  const router = useRouter();
  const [links, setLinks] = useState(initial);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setLinks(initial);
  }, [initial]);

  async function handleCopy(row: ShareTokenRow) {
    const url = `${origin}/share/${row.token}/view`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(row.id);
      window.setTimeout(() => {
        setCopiedId((c) => (c === row.id ? null : c));
      }, 1800);
    } catch {
      setError("Could not copy link.");
    }
  }

  function handleRevoke(row: ShareTokenRow) {
    if (
      !confirm(
        "Revoke this share link?\n\nAnyone with the URL will lose access immediately."
      )
    ) {
      return;
    }

    const previous = links;
    setError(null);
    setPendingId(row.id);

    setLinks((current) =>
      current.map((l) =>
        l.id === row.id
          ? { ...l, revoked_at: new Date().toISOString() }
          : l
      )
    );

    startTransition(async () => {
      const result = await revokeShareLink(row.id);
      setPendingId(null);

      if (!result.success) {
        setLinks(previous);
        setError(result.error ?? "Revoke failed");
        return;
      }

      router.refresh();
    });
  }

  if (links.length === 0) {
    return (
      <div className="px-5 py-16 text-center" role="status">
        <p
          className="text-lg"
          style={{
            fontFamily: "var(--font-display)",
            color: "#F1E4C6",
          }}
        >
          No share links yet
        </p>
        <p className="mt-2 text-sm" style={{ color: "#8C8577" }}>
          Create a link from your Manual to invite someone who loves you.
        </p>
      </div>
    );
  }

  return (
    <div>
      {error ? (
        <p
          className="border-b px-4 py-3 text-sm sm:px-5"
          style={{
            borderColor: "rgba(245, 239, 226, 0.08)",
            color: "#C98A5C",
          }}
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr
              className="border-b text-[11px] uppercase tracking-[0.14em]"
              style={{
                borderColor: "rgba(245, 239, 226, 0.08)",
                color: "#8C8577",
              }}
            >
              <th className="px-5 py-3 font-medium">Link</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Views</th>
              <th className="px-5 py-3 font-medium">Last viewed</th>
              <th className="px-5 py-3 font-medium">Expires</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {links.map((row) => {
              const status = statusOf(row);
              const busy = isPending && pendingId === row.id;
              const active = isShareTokenActive({
                revokedAt: row.revoked_at,
                expiresAt: row.expires_at,
              });

              return (
                <tr
                  key={row.id}
                  className="border-b transition-colors last:border-b-0 hover:bg-[rgba(212,175,55,0.04)]"
                  style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
                >
                  <td
                    className="px-5 py-3.5 font-mono text-sm"
                    style={{ color: "#F1E4C6" }}
                    title={row.token}
                  >
                    /share/{maskToken(row.token)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider"
                      style={{ color: status.color, background: status.bg }}
                    >
                      {status.label}
                    </span>
                  </td>
                  <td
                    className="px-5 py-3.5 text-sm tabular-nums"
                    style={{ color: "#F5EFE2" }}
                  >
                    {row.view_count}
                  </td>
                  <td
                    className="whitespace-nowrap px-5 py-3.5 text-sm tabular-nums"
                    style={{ color: "#B8B2A6" }}
                  >
                    {formatWhen(row.last_viewed_at)}
                  </td>
                  <td
                    className="whitespace-nowrap px-5 py-3.5 text-sm tabular-nums"
                    style={{ color: "#B8B2A6" }}
                  >
                    {row.expires_at ? formatWhen(row.expires_at) : "Never"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(row)}
                        className="inline-flex items-center gap-1 text-sm transition-opacity hover:opacity-80"
                        style={{ color: "#D4AF37" }}
                        aria-label="Copy share link"
                      >
                        <Copy size={14} aria-hidden />
                        {copiedId === row.id ? "Copied" : "Copy"}
                      </button>
                      {active ? (
                        <button
                          type="button"
                          onClick={() => handleRevoke(row)}
                          disabled={isPending}
                          className="inline-flex items-center gap-1 text-sm transition-opacity hover:opacity-80 disabled:opacity-40"
                          style={{ color: "#C98A5C" }}
                          aria-label="Revoke share link"
                        >
                          {busy ? (
                            <Loader2
                              size={14}
                              className="animate-spin"
                              aria-hidden
                            />
                          ) : (
                            <Trash2 size={14} aria-hidden />
                          )}
                          Revoke
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="lg:hidden">
        {links.map((row) => {
          const status = statusOf(row);
          const busy = isPending && pendingId === row.id;
          const active = isShareTokenActive({
            revokedAt: row.revoked_at,
            expiresAt: row.expires_at,
          });

          return (
            <li
              key={row.id}
              className="border-b px-4 py-4 last:border-b-0"
              style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
            >
              <div className="min-w-0">
                <p className="font-mono text-sm" style={{ color: "#F1E4C6" }}>
                  /share/{maskToken(row.token)}
                </p>
                <span
                  className="mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider"
                  style={{ color: status.color, background: status.bg }}
                >
                  {status.label}
                </span>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div>
                    <dt style={{ color: "#8C8577" }}>Views</dt>
                    <dd className="tabular-nums" style={{ color: "#F5EFE2" }}>
                      {row.view_count}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ color: "#8C8577" }}>Last viewed</dt>
                    <dd style={{ color: "#B8B2A6" }}>
                      {formatWhen(row.last_viewed_at)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt style={{ color: "#8C8577" }}>Expires</dt>
                    <dd style={{ color: "#B8B2A6" }}>
                      {row.expires_at ? formatWhen(row.expires_at) : "Never"}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-3 flex gap-4">
                <button
                  type="button"
                  onClick={() => handleCopy(row)}
                  className="inline-flex items-center gap-1 text-sm"
                  style={{ color: "#D4AF37" }}
                >
                  <Copy size={14} aria-hidden />
                  {copiedId === row.id ? "Copied" : "Copy"}
                </button>
                {active ? (
                  <button
                    type="button"
                    onClick={() => handleRevoke(row)}
                    disabled={isPending}
                    className="inline-flex items-center gap-1 text-sm disabled:opacity-40"
                    style={{ color: "#C98A5C" }}
                  >
                    {busy ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden />
                    ) : (
                      <Trash2 size={14} aria-hidden />
                    )}
                    Revoke
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
