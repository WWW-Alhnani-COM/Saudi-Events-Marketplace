# Provider Workspace — Functional Review

Review date: 2026-12-02  
Reviewed branch: `feature/provider-profile-services-settings`

## Scope and outcome

This review covers four provider-facing areas: dashboard, business profile, service/product management, and account settings. The review compares the implemented workflows with the current repository data model, Firebase ownership rules, and the existing moderation model.

| Area | Implemented and reviewed | Result |
|---|---|---|
| Provider dashboard | Authenticated account loading; provider/provider-pending role validation; stale-session state reset; live service, product, and order counts; published-product count; pending-service and active-order counts; recent orders; shortcuts to services, products, and business profile | Core dashboard workflow covered |
| Business profile | Owner-scoped provider lookup and snapshot; business/contact details; city and service areas; categories; website/social links; logo upload; portfolio uploads and display; image count/type/size validation; contact and URL validation; redirect on signed-out session | Core profile editing covered |
| Service management | Owner-scoped live service list; search and status filters; edit service details, pricing rows, quantities, coverage areas, and media; pause/unpause published services; delete unpublished services; verification gate | Core service-management workflow covered |
| Product management | Owner-scoped live catalog; create/edit products; SKU/category/price/stock; variants; image and gallery upload; search/status filters; low-stock indicator; pause/unpause published products; delete unpublished products; verification gate and administrator moderation | Core product-management workflow covered |
| Account settings | Display name, phone, city, in-platform notification preferences, password-reset email, logout; pending providers may edit only their own permitted user fields; phone validation and stale-session protection | Core account-settings workflow covered |

## Fixes made during this review

1. Corrected the account-settings phone-number regular expression so valid numeric phone numbers are accepted.
2. Allowed active `provider_pending` accounts to access account settings, consistent with the existing self-update permissions in Firestore rules. The role itself remains immutable to the provider.
3. Hid the settings form until the authenticated account has loaded and reset form values when the authenticated account changes.
4. Added a valid `providerPaused` boolean to product edits. This supports older product documents that predate the field while preserving the current paused/unpaused state.
5. Added provider-scoped duplicate SKU validation, a 50-variant limit, and a positive final-price check for each product variant.
6. Cleared product/service/dashboard state on account changes to prevent stale records from remaining visible after a session switch.
7. Validated the provider account role and active status before rendering the provider workspace; missing user records now produce a visible error instead of an indefinite loading state.
8. Added product and published-product metrics and direct management links to the provider dashboard.
9. Hardened business-profile phone, email, website, and social-link validation; reset editable fields when the account changes and redirect signed-out users to provider login.
10. Added regression tests for legacy product updates and pending-provider account-settings permissions.
11. Added an emulator-backed Playwright journey for provider dashboard metrics, business-profile updates, service editing, legacy-product editing, account phone validation, and mobile bottom navigation.
12. Prevented the business-profile form from becoming editable before its first Firestore snapshot has hydrated, avoiding user edits being overwritten by the initial data load.

## Security and data preservation

- `firestore.rules` and `storage.rules` were not modified.
- Provider ownership continues to be determined by the authenticated UID and existing `ownerUid` fields.
- Providers cannot approve themselves or publish services/products. Administrator moderation remains authoritative.
- Existing provider IDs, account roles, approval/verification states, and stored records were not migrated or rewritten.
- Uploads continue to use the existing provider-owned Storage paths and rules.

## Explicit limitations retained

These are not silently represented as completed features:

- Removing a portfolio/product/service image from its displayed list removes its Firestore reference; it does not delete the underlying Storage object. Storage deletion was not introduced because the current Storage rules do not provide a dedicated owner-delete workflow.
- The product catalog stores current stock quantities and variants, but it does not provide a stock-movement ledger, barcode scanning, or automated inventory reconciliation.
- Account settings do not provide email-address changes, multi-factor authentication setup, or management of other active sessions. Password recovery uses Firebase's email reset flow.
- Dashboard revenue/payout reporting remains in the separate finance and analytics areas; the dashboard counts are operational counts, not financial balances.
- Visual verification on physical mobile devices and the live Development deployment still requires a manual browser/device pass. Automated CI does not prove every visual state or real-user workflow.

## Validation record

- GitHub Actions run [#46805854472](https://github.com/WWW-Alhnani-COM/Saudi-Events-Marketplace/actions/runs/46805854472) passed for code commit `7c2d89591c79aed11b0f90220dea9c9bbc8c3e9a`.
- Booking lifecycle tests passed; Firestore security rules tests passed (33 tests); ESLint passed with 0 errors and 9 warnings; production build passed; all 13 Playwright E2E tests passed, including provider dashboard, business-profile update, service edit, legacy-product edit, account phone validation, and mobile navigation.
- The nine ESLint warnings are non-blocking: five are in existing customer/admin code and four are `<img>` optimization warnings in provider profile, product, and service components.
- No pull request, merge to `main`, or production deployment is part of this review.
