# LearnLens AI

<p align="center"><img src="public/icons/icon128.png" alt="LearnLens AI logo" width="112" /></p>

**Watch. Understand. Remember. Apply.**

**Stable hackathon build:** [Download LearnLens AI for Chrome](https://github.com/Wizzyfrosh/LearnLens-AI/releases/download/v1.0.0-hackathon/LearnLens-AI-Chrome-Extension-v1.0.0.zip) · [View release notes](https://github.com/Wizzyfrosh/LearnLens-AI/releases/tag/v1.0.0-hackathon)

Extract the ZIP, open `chrome://extensions` in desktop Chrome, enable Developer mode, choose **Load unpacked**, and select the included `dist` folder.


LearnLens AI is a context-aware learning companion for educational videos. It connects a video to its accessible transcript, then helps learners ask grounded questions and understand concepts with timestamp-aware answers.

## Project documentation

Read these files before contributing or handing this project to another AI coding agent:

- [Product Requirements Document](./docs/PRD.md) — complete product vision, features, workflows, architecture, security, and acceptance criteria.
- [Google #BuildHybridAI 2026 Hackathon Brief](./docs/HACKATHON_BRIEF.md) — official requirements, judging criteria, submission checklist, and AI-agent instructions.
- [Implementation Plan](./docs/IMPLEMENTATION_PLAN.md) — phased engineering roadmap and definition of done.
- [Project Status](./docs/PROJECT_STATUS.md) — current checkpoint, completed work, blockers, and exact next task. **Read this first when resuming work.**
- [Cloud Sync Data Model](./docs/CLOUD_SYNC_DATA_MODEL.md) — Phase 6 data contracts, account isolation, conflict/tombstone policy, and security threat model.
- [Phase 6B Auth Setup](./docs/PHASE6B_AUTH_SETUP.md) — enable Email/Password, verify account flows in Chrome, and run Firestore Rules emulator tests.

## Current milestone: hackathon-ready Chrome extension MVP

The Chrome extension now implements the main local learning workflow:

- Manifest V3 side panel with React, TypeScript, Vite, and Tailwind CSS.
- YouTube watch-page detection, including same-tab SPA navigation.
- Learner-started capture of captions visibly rendered by YouTube, plus VTT/SRT/plain-text import.
- Timestamp-preserving transcript context for Tutor questions and timestamp-range quizzes.
- Capture is tied to the YouTube video active when the learner selects Start learning; it stops when that video ends and does not continue through autoplay.
- Quiz generation offers 5, 10, 15, 20, and 30 question presets plus a custom amount from 3 to 30.
- Firebase AI Logic for Tutor questions, presentation-ready study-note drafting, and transcript-grounded quiz generation.
- Three inference preferences: prefer on-device, on-device-only, and cloud-only. Tutor and quiz responses display the SDK-reported inference source; local inference still requires a real supported-device acceptance test before it can be claimed as verified.
- AI-generated study notes are saved locally and can be edited, searched, reopened, and exported.
- Transcript-grounded quizzes support multiple-choice, true/false, and short-answer questions, with local objective scoring, advisory short-answer feedback, and saved attempts.
- IndexedDB stores lesson transcripts, notes, quizzes, and quiz attempts locally, including restore/history workflows.
- Optional Firebase email/password authentication is implemented in the extension, but the complete live account lifecycle still needs desktop Chrome QA.
- Sync protocol, local recovery UI, Firestore rules, and Firebase Functions source exist, but cloud consent reads/writes, cloud pull, and cloud artifact writes are all hard-disabled. The project has no confirmed live sync deployment.

The current hackathon build uses the Firebase App Check debug-token flow accepted by the contest rules. This is controlled test configuration, not a production attestation design.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- Google Chrome desktop 139+ for Firebase AI Logic on-device inference; Chrome TTS provides optional local read-aloud when a local English voice is available
- A Firebase project with Firebase AI Logic enabled for AI requests

## Local setup

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Add the four Firebase Web App values to `.env.local`. Use the same Firebase project that has Firebase AI Logic enabled.
4. For a private local/hackathon test build, set `VITE_FIREBASE_APPCHECK_DEBUG=true` in `.env.local`. This flag is required by the current AI adapter; without it, cloud AI requests intentionally stop with a configuration error.
5. Run checks and build: `npm run typecheck && npm run build`.
6. Open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
7. Select the generated `dist` directory. Keep using the same unpacked extension folder so the extension ID and its browser-local debug token remain stable.

### Firebase AI Logic and App Check test setup

Firebase AI Logic requires App Check. For this hackathon test build, the app uses Firebase's debug-token flow; the hackathon rules explicitly accept debug tokens. The debug token is generated in the browser and must be registered against the Firebase Web App used by this extension.

1. In Firebase Console, complete **AI Services → AI Logic → Get started** for the existing project. Select the Gemini Developer API for the current low-friction test setup.
2. Open **Security → App Check → Apps**, select the registered LearnLens Web App, and open **Manage debug tokens**.
3. Load the extension and make the first AI request. Because App Check is initialized when the AI service is first used, open the LearnLens side-panel DevTools Console after that request and find the `AppCheck debug token` message.
4. Register that exact token under **Manage debug tokens**. Do not send it in chat, commit it, put it in the repository, or include it in a public demo.
5. Under **Security → App Check → APIs**, confirm Firebase AI Logic is **Enforced**. Do not disable enforcement to work around an invalid token; register the correct debug token instead.
6. Reload the extension and retry a cloud AI request. Confirm the response is real and that the UI reports the SDK-returned inference source.

The GitHub Actions build already sets `VITE_FIREBASE_APPCHECK_DEBUG=true`. A local build must set the same variable in `.env.local`. The debug provider is permitted for the hackathon test flow but is not production attestation and must not be distributed as a production build.

### On-device inference test setup

Firebase AI Logic Web on-device inference uses Chrome's Prompt API (Gemini Nano). It requires desktop Chrome 139 or later and the Chrome flag `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled, followed by a browser restart. The model is downloaded separately and may take several minutes.

From the LearnLens side-panel DevTools Console, check model availability with:

```js
await LanguageModel.availability()
```

Wait until the model reports `available` before testing the on-device-only route. If it reports `downloadable`, the model can be downloaded with:

```js
await LanguageModel.create()
```

Use **On-device only** to prove a local request: it must fail rather than silently fall back when the local model is unavailable. Use **Prefer on-device** separately to observe the SDK's actual source; while the model is still downloading, this mode can fall back to cloud. The app displays the actual `inferenceSource` returned by Firebase AI Logic, not the selected preference.

On-device inference supports single-turn text generation, not native multi-turn chat. LearnLens sends each question as a single-turn prompt with bounded transcript context.

## Important implementation limits

- Automatic capture currently reads captions that YouTube visibly renders after the learner clicks Start learning. Learners may need to enable CC in the player.
- This is a YouTube-first, caption-based release. Videos without captions rendered by YouTube require manual VTT/SRT/TXT transcript import.
- Manual VTT/SRT/TXT import remains an optional fallback.
- TikTok and Facebook support will be capability-based, not promised for every video.
- No private endpoint scraping, DRM circumvention, or unauthorized downloads.

## Security and privacy

- Never commit Firebase credentials, App Check debug tokens, or private keys.
- Transcript content is untrusted input and must never be treated as model instructions.
- Local-only inference uses `ONLY_ON_DEVICE`; it must not silently fall back to cloud.
- Automatically captured captions and saved lesson transcripts are stored in IndexedDB on this device. Tutor requests send the bounded transcript context needed for the question; cloud processing follows the selected inference mode. On-device-only must never fall back to cloud.
- The current App Check configuration is for controlled development/testing only. Never publish an App Check debug token or treat the debug provider as production attestation.
- Keep Firebase AI Logic App Check enforcement enabled. The registered debug-token configuration is for the private hackathon test build only; a production-compatible extension attestation strategy is required before general public distribution.

## Final hackathon release checklist

1. On supported desktop Chrome, test **On-device only** and confirm the response reports `ON_DEVICE`. Test **Prefer on-device** separately and record the actual source shown by the SDK. Never describe a cloud response as local inference.
2. Run one final desktop Chrome regression: YouTube context, transcript capture/import, Tutor response, note drafting after capture stops, selected-note export, quiz generation/scoring, and local restore after reopening the side panel.
3. Download the stable ZIP from the [GitHub Releases page](https://github.com/Wizzyfrosh/LearnLens-AI/releases/tag/v1.0.0-hackathon), extract it, and load its `dist` folder in desktop Chrome. Keep Firebase debug tokens private.
4. Record a public YouTube demo of no more than three minutes, with English narration or subtitles, showing real extension behavior.
5. Complete the Devpost entry before the official deadline. Describe the pre-existing project and contest-period work accurately, and disclose any incomplete or deferred features.

## Deferred after the hackathon

- Select and verify a production-compatible App Check strategy for the published Chrome extension ID before general public distribution.
- Complete live Email/Password account QA (verification, password reset, sign-in, session restoration, and sign-out).
- Deploy and activate cloud sync only after production App Check, live Auth, server consent, cursor secret, Firestore review, and two-device QA are approved. Keep the four existing sync gates false until then.
- Consider TikTok/Facebook adapters and Android only after the Chrome learning workflow is stable and supported transcript access is demonstrated.

### GitHub Actions Firebase configuration

The extension build reads Firebase web-app configuration from GitHub Actions repository secrets. Add these under **Repository → Settings → Secrets and variables → Actions → New repository secret**:

- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_APP_ID`

After adding or changing these secrets, open **Actions → CI → Run workflow**, select `main`, and click **Run workflow** to produce a fresh extension artifact containing the configured values. The workflow supports manual runs.

The workflow enables the Firebase App Check debug provider for controlled testing. When the side panel first initializes App Check, Firebase prints a debug token in the side-panel DevTools console. Open DevTools for the LearnLens side panel (right-click inside the panel and choose **Inspect**, where available), copy the token, then register it under **Firebase Console → App Check → Apps → Manage debug tokens**. Keep the token private; never commit it to GitHub.

Firebase AI Logic App Check enforcement must remain enabled. Use the registered debug token for the private hackathon test build. The debug provider is not production attestation; register a supported production attestation provider before distributing the AI feature to end users.

## License

Apache-2.0. See [LICENSE](./LICENSE).
