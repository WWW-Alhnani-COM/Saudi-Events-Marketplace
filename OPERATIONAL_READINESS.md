# Operational Readiness Review

## Review scope
This document records a source-level review of the existing booking, communication, account, and finance workflows before the final validation pass. It does not claim that live-user journeys have been manually exercised in production.

## Existing workflow coverage in the repository
- Account access: customer/provider login paths, role and active-account checks, and password reset flow.
- Provider onboarding: provider applications, administrative review, experimental manual verification state, and restrictions on unverified-provider actions.
- Marketplace: service categories, provider category assignments, published-service discovery, favorites, and customer cart.
- Orders and bookings: server-side order creation, provider availability checks, booking slot and lock records, conflict prevention, order status transitions, and accepted quotation confirmation.
- Communication: authenticated conversations and messages, internal notifications, post-completion reviews, and support tickets/dispute handling.
- Access control: Firestore rules deny direct client writes to server-managed orders, quotations, messages, notifications, reviews, booking locks, and financial records.
- Firebase production deployment: Firestore rules and indexes have a dedicated workflow; Firebase Storage deployment is intentionally excluded while Storage remains uninitialized in the experimental release.

## Finance workflow added in this branch
- Admin-configured platform commission rate.
- Batched reconciliation of completed orders into an internal financial ledger and draft invoice records.
- Customer-owned invoice and financial-history views.
- Verified-provider financial history and demo payout requests.
- Admin approval/rejection of demo payout requests.
- Internal expense records and demo summary metrics.
- Finance-only audit trail and permission-scoped Firestore access.

## Production safety boundaries
- No real payment gateway, external service, bank transfer, refund, or money collection is performed.
- Demo invoice records are not tax invoices, receipts, or proof of payment.
- Demo payout approval does not move money.
- Firebase Storage uploads remain deferred; the existing release notice for unavailable file uploads must remain in place.
- Do not create test users, mutate customer/provider records, or generate demo financial records in production as part of automated validation.

## Validation intentionally deferred
Per the user's instruction, no tests, lint, production build, emulator checks, browser smoke tests, or production data mutations are to be run until the implementation in this branch is complete. The final validation pass should run against this branch and use Firebase emulators/test fixtures where possible. Production verification must be read-only and must not create or alter real user data.

## Remaining validation required after implementation
1. Run repository lint and production build.
2. Run booking lifecycle unit tests and Firestore rules tests, including the financial-record permission tests.
3. Run Playwright E2E and Firebase Emulator scenarios for customer/provider/admin flows.
4. Confirm the finance reconciliation API is idempotent across multiple 100-order pages, keeps a stable commission rate during a run, and does not change order/payment status.
5. Confirm payout requests cannot exceed the provider's available demo balance and that approved/rejected decisions are one-time only.
6. Confirm financial records and finance audit logs are inaccessible to unrelated users and staff without `finance.manage`.
7. After PR approval and merge, confirm the Firestore deployment workflow succeeds, then inspect the Render deployment status. Do not report deployment success until both are observed.
