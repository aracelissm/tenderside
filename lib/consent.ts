/**
 * The consent copy version (CLAUDE.md §5).
 *
 * Three things must be affirmatively agreed before the conversation begins:
 *   1. AI disclosure     — the user knows they're talking with an AI guide (§5.1)
 *   2. Recording consent — responses are stored and used to compose the manual,
 *                          "wiretap-grade" (§5.2)
 *   3. Age attestation   — 18 or older (§5.4)
 *
 * The record itself lives in Postgres (`consent_records`, migration 019),
 * written by `acceptConsent` in app/actions/consent.ts with the database clock.
 * Checking it is `hasCurrentConsent` in lib/auth/consent.ts.
 */

/**
 * Bump whenever the consent copy on /begin changes: the version is part of the
 * record, and bumping it sends every user back through the gate once.
 */
export const CONSENT_VERSION = "2026-12-04.v2";
