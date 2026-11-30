# Phase 2 E2E testing

These tests run only against Firebase Auth and Firestore emulators using the
reserved `demo-saudi-events` project ID. They do not require production
Firebase credentials and must never be pointed at a production project.

## Run locally

1. Install dependencies and browser: `npm install && npx playwright install chromium`.
2. Set the emulator and public Firebase variables listed in the CI workflow.
3. Start the emulators and seed test identities/data:
   `npx firebase emulators:exec --only auth,firestore --project demo-saudi-events "node scripts/e2e/seed.mjs"`.
4. Build with `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` and the demo project variables.
5. Run `npx firebase emulators:exec --only auth,firestore --project demo-saudi-events "npm run test:e2e"`.

The test identities use reserved `.example.test` email addresses and fixed
passwords. They exist only in the emulator and are not real user accounts.

## Coverage

- Customer/provider conversation creation, messages, unread/read flow.
- Authentication and participant authorization failures.
- Review eligibility, duplicate prevention, and administrator approval.
- Complaint submission, administrator reply, and status transition.
- Notification recipient authorization and read action.
- Browser sign-in and customer communication/review/complaint screens.

Playwright API assertions validate server workflows; browser assertions validate
the customer UI routes and login flow. This is an emulator-backed E2E suite,
not a production smoke test.
