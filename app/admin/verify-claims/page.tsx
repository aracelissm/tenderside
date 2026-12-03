import { requireAdmin } from "@/lib/auth/profile";
import { verifyClaimPropagation } from "@/lib/auth/jwt";
import { RefreshClaimsButton } from "@/components/admin/RefreshClaimsButton";

export const metadata = {
  title: "Verify JWT Claims · Admin",
};

export default async function VerifyClaimsPage() {
  // Must be admin via profile (works even if claim is missing)
  await requireAdmin();
  const report = await verifyClaimPropagation();

  const statusColor = report.rolesMatch
    ? "var(--accent-teal)"
    : report.claimPropagated
      ? "var(--gold-300)"
      : "#c98a8a";

  return (
    <div>
      <h1
        className="mb-2"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 32,
          color: "var(--antique-gold)",
        }}
      >
        JWT claim propagation
      </h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-secondary)" }}>
        Confirms that <code>user_role</code> from the Custom Access Token hook
        matches <code>profiles.role</code>.
      </p>

      <div
        className="mb-6 rounded-2xl border p-6"
        style={{
          background: "var(--surface-2)",
          borderColor: "var(--border-default)",
        }}
      >
        <div
          className="mb-4 text-[11px] uppercase tracking-[0.14em]"
          style={{
            fontFamily: "var(--font-mono)",
            color: statusColor,
          }}
        >
          {report.rolesMatch
            ? "Propagated · Match"
            : report.claimPropagated
              ? "Propagated · Mismatch"
              : "Claim missing"}
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt style={{ color: "var(--text-tertiary)" }}>JWT user_role</dt>
            <dd
              className="mt-1 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {report.user_role_claim ?? "—"}
            </dd>
          </div>
          <div>
            <dt style={{ color: "var(--text-tertiary)" }}>profiles.role</dt>
            <dd
              className="mt-1 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {report.profile_role ?? "—"}
            </dd>
          </div>
          <div>
            <dt style={{ color: "var(--text-tertiary)" }}>Token expires</dt>
            <dd
              className="mt-1 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {report.tokenExpiresAt
                ? new Date(report.tokenExpiresAt).toLocaleString()
                : "—"}
            </dd>
          </div>
          <div>
            <dt style={{ color: "var(--text-tertiary)" }}>JWT present</dt>
            <dd
              className="mt-1 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {report.jwtPresent ? "Yes" : "No"}
            </dd>
          </div>
        </dl>
      </div>

      {report.notes.length > 0 ? (
        <ul
          className="mb-8 space-y-2 text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          {report.notes.map((note) => (
            <li key={note}>· {note}</li>
          ))}
        </ul>
      ) : null}

      <RefreshClaimsButton />
    </div>
  );
}
