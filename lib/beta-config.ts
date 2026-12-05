/**
 * Beta window. Launch: Sun Dec 6, 2026, 7pm ET. Length: 6 weeks.
 * End: Sun Jan 17, 2027, 7pm ET = 2027-01-18 00:00:00 UTC.
 *
 * Share links must not work past this moment. The database enforces it
 * (migration 023); this constant keeps the app's own expiry and the copy in
 * step with it. Keep both in sync if the date ever moves.
 */
export const BETA_ENDS_AT = new Date("2027-01-18T00:00:00Z");
export const BETA_ENDS_LABEL = "January 17";

/** Never later than the end of the beta; "no expiry" becomes the end date. */
export function clampToBetaEnd(date: Date | null): Date {
  if (!date || date.getTime() > BETA_ENDS_AT.getTime()) return BETA_ENDS_AT;
  return date;
}
