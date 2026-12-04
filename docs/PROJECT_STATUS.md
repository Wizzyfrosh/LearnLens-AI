# LearnLens AI — Project Status and Continuity Checklist

**Last updated:** 2026-11-29  
**Repository:** https://github.com/Wizzyfrosh/LearnLens-AI  
**Branch:** main  
**Extension version:** 0.1.0  
**Current checkpoint:** Hackathon Submission Sprint (November 28–30, 2026). The Tutor keeps typed questions and local Read Aloud only. Push-to-talk and the microphone permission flow have been removed from the release candidate after the user reported that Chrome granted microphone access but did not provide usable local speech recognition. The latest capture-reliability fix keeps the YouTube content script self-contained as a classic script; CI now rejects content-script bundles that contain ES module imports/exports or dynamic module loading. The learner installed the fresh artifact and confirmed in desktop Chrome that capture attaches, each caption appears exactly once, transcript segments continue updating, the lesson-end/autoplay boundary behaves correctly, and Tutor Read Aloud plus typed questions still work. Phases 4 and 5 are complete and user-confirmed in desktop Chrome. The user has confirmed that the Firebase App Check debug token is registered for the matching Web App and that Firebase AI Logic works in the extension for AI-generated study notes and Tutor questions. The successful user test did not record its actual inference source, so Gemini Nano/on-device execution remains unverified. The latest main baseline at this audit is `957236651de501617e4c19e83b9a132af3aefdfc`; its GitHub Actions CI run `46184161152` passed typecheck, 172 unit tests, 11 Firestore Rules emulator tests, 29 Functions emulator tests, production build, extension package verification, and artifact upload. All four cloud sync gates remain false; the Turnstile POC remains isolated in draft PR #2.

> Phase 4/5 behavior was manually tested by the user. Phase 6 source and emulator behavior is CI-verified only. The new Account inbox/recovery UI has not yet been manually tested in desktop Chrome, and no live Firebase or two-device sync test has been completed.

## 2026-11-29 — YouTube-first scope and capture reliability update

- Audio transcription is removed from the current product. The UI, Firebase audio service, tab-audio permissions, offscreen processor, WAV encoder, and related tests are being removed; the remaining transcript paths are YouTube-visible captions and manual VTT/SRT/TXT import.
- Each automatic capture session is bound to the YouTube video ID active when the learner starts. A native media `ended` listener stops capture, the service worker persists the captured video ID, and late captions tagged for another video are rejected.
- On YouTube SPA context changes, the last captured caption snapshot is saved under the previous video before the panel follows the new video, preserving the previous lesson in History.
- Quiz generation now defaults to 10 questions and supports preset counts up to 30 plus custom 3–30 question amounts. The AI adapter and transcript-grounded validator enforce the same limit.
- AI Notes now use a presentation-ready teaching structure with a short slide outline and talking points.

## 2026-11-29 — Capture bundle regression and Tutor Read Aloud scope

- Caption duplication was fixed at the reader source: the MutationObserver and polling fallback now emit only when visible caption text changes; an empty cue resets the boundary so genuinely repeated words can appear again later. Unit tests cover repeated text, changed cues, empty cues, and reappearance.
- The user reported that Start learning repeatedly failed with “LearnLens could not attach its YouTube capture reader”. Source review found that both the background service worker and the YouTube content-script entry imported `src/content/capture-lifecycle.ts`. In a multi-entry Vite build this can be extracted into a shared ES module, while Manifest V3 `content_scripts` are loaded as classic scripts. The background worker now contains its own small lifecycle predicates, leaving the YouTube entry with no runtime import shared with the worker.
- Extension package verification now checks the generated content-script bundle for static imports/exports, dynamic `import()`, and `import.meta`. CI must prove that `assets/youtube.js` is self-contained before an artifact is used.
- The content reader remains YouTube-page injected code: it reads captions rendered by the YouTube player and sends caption segments through extension runtime messages to the side panel. It must not open another tab or navigate the learner away from the lesson.
- Push-to-talk, local speech recognition, microphone permission UI/page, and their services/tests have been removed from this release candidate. Keep typed Tutor questions and Chrome TTS Read Aloud; do not request microphone permissions or capture microphone audio.
- The reader still depends on captions being enabled and visibly rendered by YouTube. The learner's 2026-11-29 desktop-Chrome acceptance test passed: capture attached, segments updated, each visible caption appeared once, and lesson end/autoplay boundaries behaved correctly.
- The video-bound behavior remains: capture is tied to the video ID that was active when Start learning was selected, stops on media end or a video-ID change, and rejects late caption messages for another video. Autoplay must not silently start a new lesson capture.

## 2026-11-28 — Hackathon Submission Sprint / Firebase AI Logic checkpoint

- Submission target: November 30, 2026, 2:00 PM Pacific Time (11:00 PM WAT).
- Critical path: verify the existing Firebase AI Logic integration in the actual extension; then complete product regression, release packaging, demo recording, and Devpost submission.
- The repository code uses Firebase AI Logic with `GoogleAIBackend`, three inference preferences (`PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, and `ONLY_IN_CLOUD`), and maps the SDK-reported `inferenceSource` into the UI contract.
- App Check debug mode is enabled by the CI build for hackathon testing. The debug token must be generated in the browser and registered against the matching Firebase Web App. Firebase AI Logic App Check enforcement must remain enabled. The debug provider is not production attestation.
- Fixed the local-build documentation gap: `.env.example` now exposes `VITE_FIREBASE_APPCHECK_DEBUG` as false by default, and README explains setting it to true only in a private test build, registering the generated debug token, checking AI Logic App Check enforcement, and preparing Chrome Prompt API on-device inference.
- Latest documentation commits: `7f4de5a7c0770a5ba6d8da22f660bb498dd994b9` (`.env.example`) and `f4dd355d0890589cda84c9aab91c9c8665248a34` (README).
- CI run `46181675261` for the current main head was pending at this checkpoint; verify its final result before using the artifact.
- **User-confirmed runtime result (2026-11-28):** The user generated the App Check debug token from the Chrome extension's side-panel DevTools, registered it in Firebase Console for the matching Web App, and confirmed Firebase AI Logic works in the extension for AI-generated study notes and Tutor questions. Do not ask the user to repeat debug-token registration or initial AI setup.
- The user's confirmation establishes a successful real extension-to-Firebase AI Logic workflow. It does not by itself establish which inference source was returned or prove on-device-only behavior.
- Remaining hybrid acceptance: verify `ONLY_ON_DEVICE` on supported desktop Chrome and confirm the returned source is `ON_DEVICE`; verify `PREFER_ON_DEVICE` source reporting and no cloud fallback under `ONLY_ON_DEVICE`. Cloud-only is already functionally confirmed by the user at the general AI Logic workflow level, but the exact mode used in that test was not recorded.
- Do not deploy or enable optional cloud sync for the submission. Keep all four production sync gates disabled. Do not merge the Turnstile POC before submission.


## 2026-11-28 — Release acceptance audit / hardening checkpoint

- Inspected the latest main commit and its exact GitHub Actions run. The baseline CI passed all automated checks and uploaded the Chrome extension package listed above.
- Confirmed from source that Tutor and quiz flows select among Firebase AI Logic's three inference modes and map the SDK-reported `inferenceSource`. `ONLY_ON_DEVICE` awaits device-model initialization; the SDK documents that unavailable on-device-only inference should fail rather than use cloud. `PREFER_ON_DEVICE` may use the cloud while the local model is not ready.
- The current Tutor/quiz cloud inference model identifier is `gemini-3.5-flash-lite`. Audio transcription is no longer part of the current product scope.
- User-confirmed desktop Chrome testing covers the core Phase 4/5 behavior and working Firebase AI Logic for notes/Tutor. Actual inference source was not captured in that test. The remaining hybrid acceptance is a supported Chrome test that selects On-device only and visibly receives `ON_DEVICE`, plus a separate Prefer on-device source check.
- The quiz validator previously accepted any output count from 3 to 10 even when the learner selected a specific count. The release-hardening branch now passes the requested count into validation and rejects mismatched AI output; a regression test covers this.
- The baseline has no committed npm lockfile and CI currently installs with `npm install`; this makes dependency resolution less reproducible than `npm ci`. Record as a post-submission hygiene item unless there is time to add and verify the lockfile without destabilizing the release.
- Account/auth live lifecycle QA and the Account sync/recovery UI remain unverified in desktop Chrome. They are not required for the primary demo path; do not demo them as live cloud sync.
- The current main baseline remains the reference until the release-hardening PR passes CI and is merged.

## 2026-11-28 — Cloud sync and disabled-feature audit

**Audited against current `main` source:** `src/services/sync-transport.ts`, `src/services/sync-pull-client.ts`, `src/services/sync-settings-client.ts`, `functions/src/index.ts`, `functions/src/sync-settings.ts`, `firestore.rules`, `src/ui/App.tsx`, `src/services/firebase-ai.ts`, and repository root contents.

### Cloud sync gates — all disabled

- `SYNC_CLOUD_WRITES_ENABLED = false`: `dispatchSyncRequest` is a hard-fail stub and performs no network/Firestore request.
- `SYNC_CLOUD_PULL_ENABLED = false`: `pullSyncCategoryFromFirebase` rejects before Firebase callable invocation.
- `SYNC_SERVER_CONSENT_READS_ENABLED = false`: Account UI does not fetch persisted server consent.
- `SYNC_SERVER_CONSENT_WRITES_ENABLED = false`: consent submission and withdrawal do not call the server.
- Local category choices and local claim preparation can be stored in IndexedDB; the UI explicitly says these choices do not upload records. They are not server consent and not cloud sync.
- Local notes, quizzes, attempts and lesson data continue to work in IndexedDB; this is not disabled by the cloud-sync gates.

### Backend/deployment status

- Firebase Functions source exports `getSyncSettings`, `updateSyncSettings`, `syncMutation`, and `syncPull`; all use `enforceAppCheck: true` and verified caller checks.
- No `.firebaserc` exists at repository root; current repository evidence does not show a bound/deployed production Firebase Functions project.
- Firestore rules allow only the authenticated account's sync-settings document under the defined verified-auth policy; all other artifact document reads/writes are denied by the catch-all rule.
- Sync cursor signing requires `SYNC_CURSOR_HMAC_KEY`; deployment documentation says this Secret Manager key must be configured before deploying pull.
- The server-side sync implementation being present in source and emulator-tested does not mean the live sync backend is deployed or enabled.

### Other disabled, gated, or deferred capabilities

- **Production App Check for the Chrome extension:** not approved. The current AI adapter uses a debug provider. User confirmed the registered debug token works for Firebase AI Logic; that is hackathon/test configuration, not production attestation for distributing the extension.
- **Audio transcription:** removed from the current YouTube-first MVP. The extension should not request tab-audio capture permissions, open an offscreen audio processor, upload audio chunks, or show audio-transcription UI.
- **On-device inference:** code paths exist for prefer-on-device and on-device-only. User-confirmed AI Logic success does not yet establish that Gemini Nano ran locally or that `inferenceSource` was `ON_DEVICE`; record that separately when tested on supported Chrome hardware.
- **Authentication:** email/password account flows are implemented; OAuth popup/redirect providers are deferred. Live sign-in, verification, password reset and account-switch QA must be tracked separately from AI Logic success.
- **Automatic captions:** capture depends on captions rendered by the YouTube player; videos without accessible/rendered captions require manual transcript import. A capture session ends with its YouTube media item or when its video ID changes.
- **TikTok/Facebook adapters and Android companion:** deferred roadmap items, not part of the current Chrome hackathon critical path.
- **Turnstile custom App Check POC:** isolated in draft PR #2 and intentionally not merged into `main` or required for the hackathon debug-token flow.

### Rationale

Cloud artifact sync is intentionally withheld because the extension's debug App Check provider is not production attestation, live Auth and deployment have not been approved, the sync backend is not deployed, and two-device end-to-end QA has not passed. Enabling only one gate would create an inconsistent or unsafe partial release. Keep all four sync gates false until the complete production release criteria are satisfied.


## 1. Latest verified build

- **Baseline CI run:** https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46184161152
- **Baseline commit:** `957236651de501617e4c19e83b9a132af3aefdfc` (main).
- **Result:** SUCCESS.
- **Passed:** TypeScript typecheck; 15 Vitest files / 172 unit tests; 11 Firestore Rules emulator tests; 29 Firebase Functions/Admin emulator tests; production build; Chrome extension package verification; artifact upload.
- **Artifact:** `learnlens-chrome-extension` (artifact ID `15279300798`), 170,173 bytes; expires 2026-12-28.
- **Package/manifest version:** 0.1.0.
- **Important:** This CI run built the baseline main commit. It verifies the repository build and emulator suites, not live Firebase deployment, on-device inference, account lifecycle QA, or production App Check compatibility. The release-hardening branch must pass its own PR CI before merging.


## 2. Phase 4 — Study notes and local persistence

**Implemented**
- IndexedDB schema version 5 stores lessons, timestamp-free notes, quizzes, and quiz attempts.
- Existing version-4 notes, quizzes, and quiz attempts are retained during migration.
- Legacy note timestamp metadata is stripped and the separate timestamp-bookmark object store is deleted.
- Latest saved lesson can be restored even when the extension opens on a non-YouTube tab.
- Notes can be created, edited, deleted, and searched.
- Manual edits autosave locally; AI-generated study notes are automatically saved as note records.
- AI note generation asks for natural, structured educator-style notes and removes timestamp/cue labels.
- Saved notes export to PDF (browser print dialog), Word-compatible DOC, TXT, Markdown, and CSV.

**Bookmark decision**
- The separate bookmark feature was removed at the user's request. It was a jump-back marker to a timestamp, not a note-taking feature. New UI has no bookmark tab or caption bookmark buttons. The v5 migration removes old bookmark data; lesson notes and quiz history are preserved.

**Automated coverage**
- IndexedDB tests cover note persistence/CRUD, latest-session restore, schema upgrades, and cascade deletion.
- Version-3 and version-4 migration tests cover retention of lesson data; the version-4 case also checks preservation of quizzes and attempts while removing the bookmark store.

**Desktop Chrome verification — passed**
- Confirmed migration works against the installed v4 database.
- Confirmed generated notes persist across reload and lesson restore.
- Confirmed note editing/autosave, creation, navigation, and deletion.
- Confirmed the five export formats work and export only the selected note.

## 3. Phase 5 — Quiz system and learning loop

**Implemented**
- Quiz generation supports multiple choice, true/false, and short answers.
- Generation supports whole lesson, topic, and timestamp-range coverage.
- AI output is validated against the lesson transcript; timestamp labels are normalized during evidence comparison.
- Objective questions are scored locally; short-answer AI feedback is advisory and excluded from the objective score.
- Correct options display a green check; incorrect selected options display red after submission.
- Each graded question displays a clear result, correct answer where needed, and explanation.
- Quiz definitions and attempts persist locally.
- Quiz history includes a review action that reopens the saved quiz with the submitted answers and feedback.
- Weak topics are tracked for revision.

**Automated/user verification**
- Quiz evidence timestamp regression fix passed CI run 45874261486.
- The user confirmed quiz generation worked after that fix.
- Automated grading, history, and migration tests are included in the latest passing CI run.

**Desktop Chrome verification — passed**
- Confirmed quiz grading and answer feedback behavior.
- Confirmed correct/incorrect answer visual states.
- Confirmed answer explanations display correctly.
- Confirmed saved quiz attempts can be reopened with their original answers and feedback.

## 4. Phase 4–5 final acceptance — complete

- [x] Update/load the latest 0.1.0 extension package in desktop Chrome while retaining the existing extension identity where possible.
- [x] Confirm old saved lesson notes survive the v4 → v5 migration and no timestamp fields appear in notes.
- [x] Confirm generated and manually edited notes survive reload and can be reopened.
- [x] Confirm all five note export choices work.
- [x] Confirm there is no separate bookmark tab or bookmark control.
- [x] Confirm objective quiz grading colors, correct-answer indicators, and explanations.
- [x] Confirm Quiz history reopens a prior attempt with its stored answers and feedback.
- [x] Confirm existing lesson capture and tutor behavior still work after the update.

**Sign-off:** The user confirmed all applicable Phase 4 and Phase 5 checks passed in desktop Chrome. Both phases are complete.

## 5. Other roadmap boundaries

- The removed audio transcription path is not part of the release acceptance scope.
- TikTok/Facebook adapters, the cloud sync engine, and Android companion remain future work. Firebase Auth and the initial deny-by-default Firestore Rules are implemented, but live Auth QA and the production App Check gate remain open.
- Keep the extension version at 0.1.0 unless the user explicitly requests a version change.
- Never commit `.env.local`, API keys, App Check secrets, or private learner data.

## 6. Phase 6 — Optional cloud sync (Phase 6B in progress)

**Current state:** Phase 6A design and the initial Phase 6B Auth/Rules implementation are complete. The cloud sync engine and learning-artifact Firestore writes have not been implemented.

**Repository findings**
- Firebase AI Logic and development App Check wiring exist; a shared Firebase app module and Firebase email/password Auth service are now implemented.
- The existing App Check provider still explicitly uses a debug token. That is suitable only for controlled development/testing, not production sync protection.
- `firestore.rules` and `firebase.json` now configure deny-by-default rules and the Firestore Emulator. No `.firebaserc` has been bound to a live project and no live rules deployment has occurred.
- Email/Password must still be enabled in Firebase Console for the exact project referenced by the extension build secrets.
- The current IndexedDB workflow remains the source of truth for local learning data.

**Non-negotiable design constraints**
- Sign-in and cloud sync remain optional; signed-out learners retain full local functionality.
- Sync is explicit opt-in, with a clear explanation of what data leaves the device.
- Initial sync scope: notes, quiz definitions, quiz attempts, and minimal lesson metadata.
- Captured transcript segments stay local by default; there is no audio-capture feature in the YouTube-first MVP.
- Firestore rules must deny by default and enforce authenticated per-user ownership.
- Production-compatible App Check for a Chrome extension must be resolved before sync is enabled. Do not ship the debug-token provider as production attestation.
- Account switching, offline writes, conflict handling, deletion propagation, and local/cloud data export must be designed and tested.

**Next exact task:** Configure the Email/Password provider in the confirmed Firebase project, then run the Account-tab desktop Chrome tests in `docs/PHASE6B_AUTH_SETUP.md`. Do not deploy rules to a live project without confirming its project ID and reviewing the deny-by-default effect. Do not enable production sync until the extension App Check strategy is verified.


## 2026-11-26 follow-up — notes navigation and 10-question quiz reliability
- Note workspace: saved note titles are now a navigation list; the main editor shows one selected note at a time. Export writes only the selected note (not all notes) and includes the note title in the export filename.
- Quiz generation: answer keys for multiple-choice and short-answer items must be contiguous transcript quotes, not inferred or paraphrased. Cloud output allowance increased to 8192 tokens. The UI now makes up to two regeneration attempts when strict validation rejects the first result.
- Regression coverage: added a valid 10-question quiz response test.
- Latest CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/45886269511 — SUCCESS for TypeScript, unit tests, production build, Chrome package verification, and artifact upload.
- Extension version remains 0.1.0.
- User confirmed the updated note navigation/selected-note export and live 10-question quiz tests passed in desktop Chrome. Phase 4 and Phase 5 are signed off.


## 2026-11-26 — Phase 4–5 runtime sign-off
- User reported that all testing is complete and all tested behaviors worked.
- Phase 4: local lesson persistence, notes CRUD/autosave/navigation, selected-note export, and the tested migration/restore workflow are signed off.
- Phase 5: quiz generation (including 10 questions), transcript-grounded answer validation, grading visuals/feedback, and saved-attempt review are signed off.
- Latest code remains at extension version 0.1.0. No version bump was requested.
- Next phase is Phase 6 — Optional Cloud Sync. Cloud sync must remain opt-in; local-only lesson storage remains the default and transcripts must not sync by default.


## 2026-11-26 — Phase 6 kickoff
- Phase 4 and Phase 5 are formally complete following the user's confirmation that all runtime tests passed.
- Phase 6 roadmap is now decomposed into security/data design, identity and Firebase security, and opt-in sync engine/user controls.
- No Phase 6 code has been implemented yet. The immediate work is schema/security design, not blindly adding Firestore writes.
- Important blocker: current App Check uses a development debug token. A production-compatible Chrome-extension attestation approach is required before cloud sync can be enabled.


## 2026-11-26 — Phase 6A data-model audit complete

**Audited IndexedDB v5**
- Confirmed four active stores: `learningSessions`, `learningNotes`, `learningQuizzes`, and `quizAttempts`. The v5 migration removed `learningBookmarks`.
- Session records contain `transcriptText`; therefore raw local session records must never be serialized directly to Firestore.
- Note, quiz, and attempt IDs are UUIDs. YouTube session IDs are the YouTube video ID; manually imported session IDs are UUIDs.
- Notes and session metadata are mutable; quizzes and attempts are currently append-only in the UI. Local deletes are physical and cascade to child records, so sync needs outbox/tombstone writes in the same local transaction.
- Existing records have no account owner, device ID, remote revision, outbox, or tombstone metadata.

**Data model decisions**
- Added [Cloud Sync Data Model](./CLOUD_SYNC_DATA_MODEL.md) defining cloud DTO allow-lists, Firestore paths under `users/{uid}`, v6 local sync metadata/outbox stores, revision compare-and-set, conflict copies, child tombstones, account-switch safeguards, and the threat model.
- Full transcript text, transcript segments, tutor prompts/conversations, tokens, and browser state are excluded from v1 sync. Quiz evidence quotes and learner answers are included only when their respective sync categories are explicitly enabled.
- Selected email/password as the first Auth method, with verification and password-reset flows. OAuth popup/redirect is deferred.
- Phase 6A was completed before Auth or sync implementation began; the subsequent Phase 6B implementation is recorded below. No learning-artifact Firestore writes or sync engine have been implemented.

**Open production gate**
- Current App Check code uses the debug provider. Firebase's web App Check docs describe reCAPTCHA Enterprise Web keys with configured domains but do not establish compatibility with the Chrome extension origin. Verify this with the actual installed extension ID or a secure hosted attestation design before enabling sync. Never replace this with a public token-minting endpoint or a bundled secret.


## 2026-11-26 — Phase 6B Auth and Firestore Rules implementation

**Implemented**
- `src/services/firebase-app.ts` centralizes the Firebase default app so AI Logic and Auth do not create competing app instances.
- `src/services/firebase-auth.ts` uses `firebase/auth/web-extension` for Manifest V3 email/password Auth, account creation, verification email, resend/reload, password reset, sign-out, and session state subscription.
- Added the Account workspace in the side panel. Sign-in remains optional and does not turn on sync or upload local content. Local notes, lessons, and quizzes remain available when signed out.
- Added Identity Toolkit and Secure Token host permissions to the extension manifest.
- Added `firestore.rules` with default-deny behavior. A verified user can access their own strictly shaped `users/{uid}/settings/sync` document; every learning artifact path remains denied until sync is implemented.
- Added Firestore Emulator config and eight security rules tests under `tests/firestore.rules.test.mjs`.
- Added Auth error-message tests under `src/services/firebase-auth.test.ts`.

**CI evidence**
- Run: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/45897242224
- Commit: `70029037ca678209c70014c09f5066d87942a05a`
- Result: SUCCESS.
- TypeScript: passed.
- Unit tests: 7 files, 50 tests passed.
- Firestore Emulator Rules: 8 tests passed.
- Production build, extension package verification, and artifact upload: passed.
- Extension version remains 0.1.0.

**Still required before Phase 6B sign-off**
- Enable Email/Password in Firebase Console for the exact project referenced by the GitHub Actions Firebase secrets.
- Update the existing unpacked extension without changing its ID, then test account creation, verification email, sign-in, session restore, password reset, and sign-out in desktop Chrome.
- Confirm local learning remains available and unchanged when signed out. No live Firestore rules were deployed and no sync writes are present.
- Resolve the production App Check strategy before any production sync release.

See [Phase 6B Auth Setup](./PHASE6B_AUTH_SETUP.md) for the console setup and manual QA checklist.


## 2026-11-26 — Phase 6C local sync foundation

**Implemented**
- IndexedDB schema v7 adds `syncMetadata`, `syncOutbox`, `syncDevice`, and local-only `syncPreferences`; existing v5 learning data is preserved and not automatically claimed or queued.
- Added account-bound entity claiming and guards that prevent one account from reassigning another account's local entity.
- Added coalesced outbox operations, stable retry operation IDs, base revisions, retry metadata, acknowledgement checks, and cancellation of never-uploaded upserts on local deletion.
- Added an installation-scoped device ID.
- Integrated account-claimed outbox updates atomically with lesson metadata changes, note/quiz/attempt saves, note deletion, quiz deletion with attempt children, and lesson deletion with all child artifacts. Transcript-only lesson autosaves never enqueue lesson metadata; unclaimed records remain local-only.
- Added allow-listed DTO mappers for lesson metadata, notes, quizzes, and quiz attempts. Full transcript/audio and unrecognized local fields are excluded.
- Added size and timestamp validation plus YouTube URL canonicalization/sanitization.
- Added Account-tab category preferences and a local record-count/ownership preview for verified users. Choices are saved only in IndexedDB; saving them does not claim records or upload data.
- Added IndexedDB migration/outbox and DTO privacy regression tests.

**Not yet implemented / no live cloud writes**
- There is no explicit first-claim confirmation, account-switch orchestration, background sync runner, Firestore artifact write, pull cursor, conflict resolver, or tombstone propagation.
- Live Firebase Email/Password configuration and desktop Chrome Auth flow remain unverified by the user.
- Production-compatible App Check remains a hard release gate. Do not enable or deploy learning-artifact sync.

**CI**
- Latest successful run: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/45899842079
- Result: SUCCESS — TypeScript, 8 Vitest files / 67 tests, 8 Firestore Emulator Rules tests, production build, extension package verification, and artifact upload.
- Package version remains 0.1.0.

**Next engineering task:** Add explicit first-claim confirmation and account-switch isolation around the category preview. Keep the sync runner and Firestore artifact writes disabled until live Auth QA and production App Check are approved.


## 2026-11-27 — Phase 6.1 protocol finalization and Phase 6.2 backend foundation
- Phase 6.1 completed: the client enforces quiz-attempt dependency on quiz definitions; the server policy requires an active same-lesson quiz and known question IDs; quiz deletion is blocked while synced attempts remain active.
- Pull contract finalized with category-scoped bounded pages, opaque checkpoints (including completed-page checkpoint), strict payload validation, safe merge classification, remote-only artifact behavior, and transcript-preserving lesson tombstones.
- Phase 6.2 source foundation added in a separate Firebase Functions v2 workspace. The two callables enforce verified Firebase Auth and App Check. One handles explicit server-side sync consent; the other applies a mutation transactionally and writes the immutable feed event, receipt, and entity together.
- The current branch still has no .firebaserc binding and no live Functions deployment. Firebase project ID/Firestore region, live email-verification QA, and production Chrome App Check remain release gates.
- The extension transport remains hard-disabled; no learning artifact is uploaded by this build.


## 2026-11-27 — Phase 6.2 backend implementation
- Added a separate Node.js 22 Firebase Functions v2 workspace with callables for account sync settings and single-request artifact mutation.
- Callables require verified Firebase Auth and enforce App Check. UID derives only from the callable Auth context, never the request body.
- Admin mutation transactions validate settings, payload allow-lists and revisions; atomically write entity state, receipt, device metadata, feed counter and immutable change event.
- Conflicts preserve local and remote snapshots in separate documents to stay below Firestore's per-document size limit.
- Quiz attempt writes require the referenced quiz and all referenced question IDs to exist. Quiz deletion is blocked while active attempts reference it.
- Emulator tests cover settings consent, mutation apply/replay/key collision, conflicts, quiz dependencies and concurrent feed sequence allocation.
- No Firebase project is bound; no Functions deployment or client cloud write is enabled. Live Auth QA, production extension App Check, Firestore region confirmation and the client pull implementation remain required.


## 2026-11-27 — Phase 6.2 signed pull endpoint added
- Added the server syncPull callable. It requires verified Firebase Auth and App Check, validates server-side category consent, and reads a bounded category-scoped feed.
- Opaque HMAC-SHA-256 cursors bind authenticated UID, device ID, category, fixed snapshot and scan position. The cursor signing key is accessed through Firebase Secret Manager only.
- Pull pages return up to 100 matching changes while scanning at most 500 metadata-only feed records. Each matching payload is stored separately and fetched only when selected; page payloads are capped at 4 MiB using canonical JSON byte accounting. Final checkpoints are reusable for the next bounded snapshot. Gaps, malformed changes and cursor tampering are rejected.
- The endpoint is not deployed. Before deployment, the Firebase project and region must be confirmed, SYNC_CURSOR_HMAC_KEY must be created in Secret Manager, live Auth QA must pass, and production Chrome App Check must be approved.
- Client-side pull orchestration, IndexedDB cursor persistence and merge application remain outstanding. The extension sync transport is still hard-disabled.

- The change feed now separates small immutable event metadata from immutable payload snapshots. Pull scans a metadata projection, then fetches only the requested category's selected payloads in parallel, avoiding oversized Firestore reads and callable responses.


## 2026-11-27 — Phase 6.2 server backend CI sign-off
- Verified commit: `add73cb4efa55c8b68c684b51e11fd350bdcaeb0`.
- CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46038659615 — SUCCESS.
- Extension unit tests: 13 files / 141 tests passed.
- Firestore Rules emulator: 10 tests passed.
- Firebase Functions/Admin emulator: 25 tests passed.
- TypeScript, production build, extension package verification and artifact upload passed.
- The syncMutation endpoint applies immutable request snapshots transactionally, with SHA-256 idempotency, revision conflict preservation, device metadata and an ordered feed.
- The syncPull endpoint provides signed UID/device/category-bound cursors, fixed snapshot pagination, metadata-only feed scans and separate immutable payload snapshots. Payload pages are capped at 4 MiB and scan at most 500 metadata records.
- The extension version remains 0.1.0 and `SYNC_CLOUD_WRITES_ENABLED` remains false. No Firebase project is configured or deployed.
- Remaining release blockers: verify the Firebase project ID and Firestore region; complete live email/password Auth QA in desktop Chrome; approve/test production App Check for the published extension ID; set `SYNC_CURSOR_HMAC_KEY` in Secret Manager; then implement the client pull applier/cursor persistence and two-device end-to-end tests.


## 2026-11-27 — Phase 6.3 local pull application CI sign-off

- Verified commit: `350b5d235bab0349913d36ec127f1e2c2c429058`.
- CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46049475428 — SUCCESS.
- IndexedDB schema v11 adds `syncPullCursors` and `syncRemoteArtifacts`; the v10 migration preserves existing learning records and transcript text.
- `applyLocalSyncPullPage` validates a page and applies its local merge decisions in one IndexedDB readwrite transaction, committing the opaque per-account/device/category checkpoint in that same transaction.
- The applier preserves unclaimed records, records owned by another local account, pending local edits, open conflicts, and local transcripts. Missing parents and other unsafe-to-merge artifacts are retained separately in the remote-only store.
- A page is fully validated, then repeated events for one entity are collapsed to the highest-sequence event before local application. The checkpoint still advances through the complete validated page.
- Regression coverage includes v10-to-v11 migration, ownership isolation, pending local changes, tombstones, remote-only records, duplicate pages, and repeated revisions. All 150 unit tests pass.
- `functions/src/sync-pull.ts` provides the server callable, but the extension has no client pull orchestrator or callable transport yet. `src/services/sync-engine.ts` prepares local mutation batches only; `src/services/sync-transport.ts` remains a fail-closed stub and `SYNC_CLOUD_WRITES_ENABLED` remains false.
- The Account UI currently saves category preferences and first-claim selections locally only. It does not persist server-side sync consent, invoke pull/mutation callables, or expose the new remote-only artifact inbox.
- No `.firebaserc` binding or live Functions deployment is present. `SYNC_CURSOR_HMAC_KEY` has not been configured in Secret Manager. Live email/password Auth QA, a production-compatible App Check strategy for the published extension ID, and two-device tests remain outstanding.
- Keep the extension version at 0.1.0. Do not enable cloud reads/writes or deploy until the Firebase project/region, Auth, production App Check, secret, consent flow, and end-to-end safety gates are explicitly verified.


## 2026-11-27 — Phase 6.3 gated pull client and remote recovery CI sign-off

- Verified commit: `33ba8f5c2b02ccb3b9590bee2d79300c1c1c44c2`.
- CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46050902816 — SUCCESS.
- Extension unit tests: 14 Vitest files / 158 tests passed. Firestore Rules emulator: 10 tests passed. Firebase Functions/Admin emulator: 25 tests passed. TypeScript, production build, Chrome package verification and artifact upload passed.
- `src/services/sync-pull-client.ts` adds a Firebase `syncPull` callable wrapper and a transport-independent bounded page runner. It validates each response against the local scan watermark, resumes with the committed opaque cursor, and applies a page through the atomic IndexedDB applier. A run processes at most three pages by default (hard maximum 20).
- Pull requires the currently signed-in UID to match the requested account, a verified email, and the category to be selected locally. The server independently checks verified Auth, App Check and server-side category consent.
- `SYNC_CLOUD_PULL_ENABLED` is explicitly `false`. The callable has not been invoked against Firebase. `SYNC_CLOUD_WRITES_ENABLED` also remains `false`; mutation dispatch remains a fail-closed stub.
- The Account workspace now displays remote-only records belonging to the signed-in account and supports copying/downloading recovery JSON.
- `restoreRemoteSyncArtifactAsLocalCopy` restores eligible records with a new ID, without claiming ownership or queuing an upload. Notes/quizzes/attempts require the local parent lesson; attempts also require the matching local quiz. Lesson metadata restoration creates an empty-transcript local shell. The original remote-only snapshot remains in the inbox and is marked as recovered.
- No live server consent is being written. The local category preferences and first-claim flow are still local-only; the UI must not be treated as server consent.
- Remaining gates: wire explicit consent to `updateSyncSettings`; verify live Firebase project ID and Firestore region; complete live Auth QA; approve production App Check for the published extension ID; create `SYNC_CURSOR_HMAC_KEY` in Secret Manager; deploy only after review; then manually verify read-only pull and recovery in desktop Chrome and across two devices.
- The new Account inbox/recovery UI has not been manually tested in desktop Chrome. CI does not substitute for that runtime verification.
- Keep extension version 0.1.0. Do not enable either cloud gate or deploy until all production and end-to-end safety checks are explicitly approved.


## 2026-11-27 — Phase 6.4 explicit sync-consent client foundation CI sign-off

- Verified commit: `1002b6b5e8ff6353c0753d471a386df00180b148`.
- CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46052131112 — SUCCESS.
- Extension unit tests: 15 Vitest files / 167 tests passed. Firestore Rules emulator: 11 tests passed. Firebase Functions/Admin emulator: 26 tests passed. TypeScript, production build, Chrome package verification and artifact upload passed.
- Added `src/services/sync-settings-client.ts` for the `updateSyncSettings` callable. It verifies the requested UID matches the signed-in account, requires a verified email, obtains an Auth token, validates the exact category map and validates the server's confirmation response. The transport is injectable for tests.
- `SYNC_SERVER_CONSENT_WRITES_ENABLED` is hard-coded to `false`. The Firebase wrapper checks this before reading Auth, initializing Functions/App Check, or making a network request. No server-consent write has been attempted.
- Account UI now offers an explicit consent review step with selected categories and a required acknowledgement. It distinguishes sync scope from the separate audio-transcription permission.
- Full transcript text and the complete caption stream are excluded from sync. If Quizzes are selected, short evidence excerpts attached to quiz questions are included.
- Backend validation and Firestore Rules reject enabled consent with zero selected categories. Attempts still require Quiz definitions.
- Reviewing consent does not claim records, queue uploads, or enable pull/writes. Local category choices and local first-claim behavior remain on-device only.
- Consent status retrieval and the two-step withdrawal/status control were completed in Phase 6.5. Both server-consent read and write gates remain disabled pending a production App Check decision and live Auth QA.
- No live Firebase project is deployed. Production App Check, live Auth QA, Firebase project/region confirmation, Secret Manager cursor key setup, live consent QA, and two-device pull testing remain release gates.
- Keep extension version 0.1.0. Do not enable server consent, cloud pull, or artifact writes until the production release gates are explicitly reviewed and approved.


## 2026-11-27 — Phase 6.5 persisted consent status and withdrawal foundation CI sign-off

- Verified commit: `231f2704c62f33f1df39379564ccec9586f3f384`.
- CI: https://github.com/Wizzyfrosh/LearnLens-AI/actions/runs/46064286669 — SUCCESS.
- Extension unit tests: 15 Vitest files / 172 tests passed. Firestore Rules emulator: 11 tests passed. Firebase Functions/Admin emulator: 29 tests passed. TypeScript, production build, Chrome package verification, and artifact upload passed.
- Added the authenticated `getSyncSettings` callable. It enforces Firebase verified Auth and App Check, derives the UID only from callable auth context, and returns only that user's persisted settings.
- Backend status distinguishes an account with no saved setting (`configured:false`) from an explicit disabled/withdrawn setting (`configured:true, enabled:false`). Configured records include the server timestamp in milliseconds. Malformed stored consent fails closed rather than being reinterpreted.
- The `updateSyncSettings` callable now returns the persisted status after a successful write. The client validates the response and provides `withdrawSyncSettingsForFirebase`, which disables consent and clears all category flags.
- Withdrawal changes consent only. It blocks future sync authorization through the server settings check; it does not delete cloud records that may already have been uploaded. A separate deletion workflow would be required for that.
- Account UI now has a persisted-consent status panel, server categories, last-updated time, and a two-step withdrawal review. It distinguishes unknown/not checked from unconfigured and withdrawn.
- `SYNC_SERVER_CONSENT_READS_ENABLED` and `SYNC_SERVER_CONSENT_WRITES_ENABLED` are both hard-coded to `false`. The status UI therefore reports that server state is unknown in this build; it does not infer cloud consent from local category preferences. No Firebase read or write has been attempted.
- `SYNC_CLOUD_PULL_ENABLED` and `SYNC_CLOUD_WRITES_ENABLED` remain false. No live Firebase call, deployment, or two-device sync test has occurred.
- Next gates: approve a production App Check approach for the published extension ID, complete live Auth QA, verify Firebase project/region, create the pull cursor HMAC secret, deploy after explicit review, then manually test saved consent read/withdrawal and read-only two-device pull in desktop Chrome.
- Keep extension version 0.1.0. Do not open the read/write gates or deploy without explicit production-security approval.


## 2026-11-27 — Phase 6.6 production App Check architecture assessment

- Current implementation in `src/services/firebase-ai.ts` initializes the Firebase Web App Check SDK with a debug provider only. It is explicitly development-only and is not a production attestation strategy.
- Firebase's documented built-in web App Check provider is reCAPTCHA Enterprise. Its setup requires a Web-type key with allowed web domains. Firebase's documentation does not explicitly establish that a `chrome-extension://<id>` origin is a supported web domain or that the built-in provider works in a Manifest V3 extension context. Do not assume compatibility without an actual proof-of-concept using the final published extension ID.
- Chrome Manifest V3 requires extension-page executable code to be packaged with the extension and restricts extension-page script sources. Do not solve reCAPTCHA integration by injecting remotely hosted JavaScript into extension pages. A separately hosted challenge page/iframe may be evaluated, but it must be reviewed against Chrome Web Store policy and tested with extension CSP.
- Firebase documents a custom App Check provider whose client `getToken()` exchanges proof of authenticity with a server-side token acquisition service. This is an extensibility mechanism, not proof by itself. A custom endpoint that accepts a bundled extension secret, a caller-supplied extension ID, or an unverified origin is not attestation and must not mint App Check tokens.
- A hosted reCAPTCHA/Turnstile challenge can add bot friction, but it does not cryptographically prove that the caller is the genuine installed extension. Chrome extension IDs and request Origin headers are not secrets or sufficient standalone attestation. Treat any challenge-backed custom provider as abuse mitigation, not strong app identity.
- Recommended security posture: keep Firebase Auth verified-UID authorization, per-account data ownership, server-side consent, schema validation, rate limits/quotas, and audit controls as the primary controls. App Check should remain an additional abuse barrier. Do not weaken or remove `enforceAppCheck:true` from sync callables merely to make the extension work.
- No provider has been selected or enabled. No Firebase App Check console changes, production key creation, endpoint deployment, Firebase deployment, or live request has been performed.
- Next engineering task: create a minimal isolated proof-of-concept for the final Chrome Web Store extension ID and compare (A) built-in reCAPTCHA Enterprise on the extension context, and (B) a hosted challenge + custom App Check provider with server-side verification and abuse controls. Record compatibility, CSP impact, token minting, quotas/cost, replay resistance, and Chrome Web Store policy before selecting one.
- Keep all four cloud gates disabled: `SYNC_SERVER_CONSENT_READS_ENABLED`, `SYNC_SERVER_CONSENT_WRITES_ENABLED`, `SYNC_CLOUD_PULL_ENABLED`, and `SYNC_CLOUD_WRITES_ENABLED`. Keep extension version 0.1.0.
- References: Firebase [App Check overview](https://firebase.google.com/docs/app-check), [Web reCAPTCHA Enterprise provider](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider), [custom App Check provider](https://firebase.google.com/docs/app-check/web/custom-provider), and Chrome [Manifest V3 security changes](https://developer.chrome.com/docs/extensions/develop/migrate/improve-security).

## 2026-11-27 — Phase 6.6 isolated App Check compatibility harness implemented

**Implemented on branch `phase-6-6-app-check-poc`**
- Added `poc/app-check-extension/`, a separate Manifest V3 extension that tests Firebase's built-in `ReCaptchaEnterpriseProvider` from an actual `chrome-extension://` page.
- The harness captures Content Security Policy violations, requests a single App Check token after a manual button click, and deliberately never prints or persists the token.
- It has a separate manifest, name, version (0.0.1), build output and extension ID. The LearnLens product manifest, App Check service, Firebase Auth, sync transport and product extension version remain unchanged.
- Added `npm run poc:app-check:verify` for standalone typecheck, build and package/CSP verification.
- CI now builds and uploads a separate `learnlens-app-check-poc` artifact alongside the normal LearnLens extension artifact. CI result is pending until the branch is validated by a PR run.

**Current evidence / limitations**
- Official Firebase documentation describes reCAPTCHA Enterprise Web keys with allowed web domains; it does not explicitly document a `chrome-extension://<id>` origin as a supported key domain or App Check Web runtime.
- Chrome MV3 extension-page CSP disallows remote JavaScript sources in `script-src`. Host permissions or `connect-src` allowances do not override this restriction. The lab keeps CSP strict so the actual failure can be observed rather than hidden.
- Firebase Authentication's permission to add a `chrome-extension://<id>` URI to its authorized-domain list is a separate feature and does not prove reCAPTCHA Enterprise domain compatibility.
- The harness has not yet been run in desktop Chrome. A dedicated non-production Firebase Web App/App Check registration and reCAPTCHA Enterprise site key are prerequisites. No existing LearnLens App Check registration should be changed to run the test.
- Because LearnLens is not published, this temporary test ID cannot satisfy final production verification. Repeat with the final Chrome Web Store ID before provider approval.

**Custom-provider assessment**
- Firebase supports custom App Check providers and Admin SDK token creation after server-side authenticity verification. A hosted score-based challenge remains bot friction, not proof of genuine extension identity.
- The documented custom token TTL range is 30 minutes to 7 days; do not design around a sub-30-minute Firebase App Check token.
- The hosted-challenge path is documented as a candidate flow only. It has not been deployed or enabled. The interactive refresh design, one-time session verification, risk/hostname/action validation, replay handling, rate limits, quota/cost controls and Chrome Web Store review remain open.

**Security state**
- No production provider selected. No Firebase Console changes, key creation, token-minting endpoint, secret, deployment, live token request, cloud sync request or two-device test occurred.
- Keep `SYNC_SERVER_CONSENT_READS_ENABLED`, `SYNC_SERVER_CONSENT_WRITES_ENABLED`, `SYNC_CLOUD_PULL_ENABLED` and `SYNC_CLOUD_WRITES_ENABLED` false.
- Keep LearnLens product extension version 0.1.0.
- Detailed steps and findings: `docs/PHASE6_6_APPCHECK_POC.md` and `poc/app-check-extension/README.md`.
