# Phase 2 E2E testing

These tests run only against Firebase Auth and Firestore emulators using the
reserved `demo-saudi-events` project ID. They do not require production
Firebase credentials and must never be pointed at a production project.

## Run locally

1. Install dependencies and browser: `npm install && npx playwright install chromium`.
2. Set the emulator and public Firebase variables used by the `phase-2-e2e` job
   in `.github/workflows/ci.yml`.
3. Build the app with `npm run build`.
4. Run seed and browser tests in one emulator session:
   `npx firebase emulators:exec --only auth,firestore --project demo-saudi-events "node scripts/e2e/seed.mjs && npm run test:e2e"`.

The seed and test commands must share the same emulator session because emulator
data is reset when the emulator process exits. The test identities use reserved
`.example.test` email addresses and fixed passwords. They exist only in the
emulator and are not real user accounts.

## Coverage

- Customer/provider conversation creation, messages, unread/read flow, and message notifications.
- Authentication and participant authorization failures.
- Review eligibility, duplicate prevention, administrator approval, and provider rating aggregation.
- Complaint submission, administrator reply, status transition, and audit events.
- Notification recipient authorization and read action.
- Browser sign-in and customer/admin interaction with messages, reviews, and complaints.

Playwright API assertions and emulator-side Firestore assertions validate server
workflows and persisted side effects; browser assertions validate the customer
and administrator UI flows. This is an emulator-backed E2E suite, not a
production smoke test.
