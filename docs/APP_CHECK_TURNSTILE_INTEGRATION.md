# Turnstile-backed Firebase App Check integration

## Branch scope

This branch is based on the current `main` release and selectively ports the existing Turnstile CustomProvider proof of concept. It does not merge the experimental branch history.

## What is staged

- Server-side challenge session, rate-limit, Turnstile Siteverify, and App Check token-issuance services under `functions/src/app-check-poc/`.
- Three HTTPS bootstrap endpoints exported from `functions/src/index.ts`.
- Firestore rules deny all client access to challenge state.
- Firestore TTL configuration covers challenge sessions, rate-limit records, and global budget shards.
- Isolated extension CustomProvider, HTTP client, iframe presenter, and hosted challenge-page source under `poc/`.
- Unit tests for challenge sessions, service orchestration, rate limits, HTTP boundary, and Turnstile validation.

## Fail-closed deployment defaults

The following Functions parameters default to disabled or empty:

- `APP_CHECK_CHALLENGE_ENABLED=false`
- `APP_CHECK_CHALLENGE_GLOBAL_BUDGET_ENABLED=false`
- `APP_CHECK_CHALLENGE_EXTENSION_ORIGIN=""`

The challenge endpoints reject requests while the master switch is false. No Turnstile secret, site key, challenge hostname, extension origin, or Firebase project setting is committed. No deployment is performed by this branch.

## Deliberately not wired into the production extension yet

The current `src/services/firebase-ai.ts` still initializes the development debug App Check provider for cloud inference. The isolated provider code under `poc/turnstile-extension/` has not yet been connected to the production Auth lifecycle or cloud AI initialization.

Do not remove the debug-provider path or enable the challenge switch until all of the following are complete:

1. A separate Firebase test project is selected and its Firebase App ID is confirmed.
2. A stable hosted challenge domain and Turnstile site key are provisioned; the secret remains in Firebase Functions Secret Manager.
3. The extension's stable ID is known and the exact `chrome-extension://<id>` origin is configured.
4. Hosted-page CSP uses an HTTP response header with the exact extension origin in `frame-ancestors`; the extension manifest allows only the selected hosted page and Functions endpoints.
5. Firebase Auth and App Check share the same Firebase app instance, and the provider refuses unauthenticated or unverified users.
6. Token acquisition, expiry, refresh, sign-out, challenge cancellation, and cloud inference are tested in desktop Chrome without a debug token.
7. Functions emulator tests and a real test-project token issuance test pass.

## Security notes

- Turnstile is an abuse-friction signal, not cryptographic proof that a request came from an untampered extension. Do not describe this as strong extension attestation.
- CORS and the extension Origin header are browser boundaries, not authentication. Every endpoint verifies the Firebase ID token server-side and requires a verified email.
- Challenge sessions and polling credentials are one-time, short-lived, UID-bound, and stored with hashes where appropriate.
- The server-side Siteverify secret must never be sent to the extension or hosted page.
- Firebase Admin App Check token issuance is privileged. Keep endpoints rate-limited, monitor abuse, and retain a conservative global budget before enabling.
- Automatic refresh in the proof of concept is intentionally disabled. A production rollout must design and test refresh behavior rather than leaving users with expiring tokens or unexpectedly opening a challenge while the side panel is inactive.

## Current status

This is an integration branch with server endpoints gated off and client code isolated. It is not production-ready, not deployed, and does not change the stable `v1.0.0-hackathon` release.

## Environment status (2026-11-29)

- The Firebase test project `learnlens-app-check-lab` remains on the Spark plan. Creating `TURNSTILE_SECRET` through Firebase Functions Secret Manager was blocked because the project must be upgraded to Blaze to enable `secretmanager.googleapis.com`.
- The project will remain on Spark. Do not upgrade billing, deploy Functions, or enable the challenge bootstrap switch as part of this prototype.
- A Cloudflare Turnstile widget named `LearnLens AI Test` has been created for `learnlens-lab.workers.dev`, `localhost`, and `127.0.0.1`. Its public site key is intentionally supplied at runtime and is not committed here. The private secret has not been configured in Firebase and must never be placed in extension code, the hosted page, Git, or chat.
- The account-level Workers subdomain `learnlens-lab.workers.dev` exists, but no Worker or hosted challenge page is deployed.
- CI passed on the integration branch, but this proves automated code checks only. No live Siteverify call, Firebase App Check token mint, or Chrome end-to-end flow has been completed.

**Current disposition:** safe, undeployed prototype. The stable `main` branch and `v1.0.0-hackathon` release remain unchanged.
