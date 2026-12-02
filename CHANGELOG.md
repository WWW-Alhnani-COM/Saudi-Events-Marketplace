## Provider portfolio and public profile

- Added a sanitized public provider profile document and customer-facing provider profile route with public business details, published services, published products, and portfolio media.
- Extended provider portfolio uploads to support JPG, PNG, WebP images and MP4/WebM videos up to 50 MB, with browser-side validation limiting video duration to 30 seconds.
- Kept phone numbers, email addresses, commercial-registration data, and private provider documents out of public profile data.
- Updated Firebase Firestore and Storage rules narrowly for sanitized public profiles and public portfolio media; provider uploads remain owner-only.
- Added a provider route error boundary with retry and dashboard recovery actions, plus responsive workspace typography and spacing improvements.

## [0.24.23] - 2026-12-02

### Fixed and Improved
- Complete the provider dashboard snapshot with product counts, active published-product counts, and direct links to service, product, and business-profile management.
- Validate provider business-profile phone numbers, email addresses, website URLs, and social links before saving; reset stale form data on account changes and redirect signed-out users to provider login.
- Prevent business-profile edits from racing the initial Firestore snapshot: the editable form now appears only after the owner-scoped profile data has hydrated.
- Fix account-settings phone validation, allow active pending-provider accounts to update their own permitted settings, and avoid displaying stale account data while a new session loads.
- Preserve a valid `providerPaused` boolean when editing legacy products, preserve each product's pause state, reject duplicate provider SKUs, cap variants at 50, and prevent variant prices from reaching zero or below.
- Clear provider dashboard, service, and product state when the authenticated account changes; validate the provider role and active state before displaying the provider workspace.

### Regression Coverage
- Add Firestore rules tests for legacy product updates that initialize a missing pause flag.
- Add Firestore rules tests confirming pending providers can update allowed personal settings without changing their account role.
- Add a Firebase Emulator-backed provider E2E flow covering dashboard metrics, business-profile updates, service editing, legacy-product editing, account phone validation, and mobile bottom navigation.
- Extend isolated E2E seed data with an approved/verified provider, a managed service, and a legacy product without the pause field.

### Security and Boundaries
- No Firestore or Storage security rules were changed.
- No provider/customer records, roles, approvals, verification states, or existing IDs were migrated or rewritten.
- Product/service publishing and approval remain administrator-controlled.
- No production deployment, merge to `main`, or external integration was performed.

### Validation
- GitHub Actions run [#46805854472](https://github.com/WWW-Alhnani-COM/Saudi-Events-Marketplace/actions/runs/46805854472) passed for code commit `7c2d89591c79aed11b0f90220dea9c9bbc8c3e9a`.
- Booking lifecycle tests passed; Firestore security rules tests passed (33 tests); ESLint completed with 0 errors and 9 warnings; production build passed; all 13 Playwright E2E tests passed, including the new provider workspace journey.

## [0.24.22] - 2026-12-02

### Fixed
- Initialize provider account-settings loading from Firebase client availability and keep authentication-driven state updates inside the auth-state subscription callback, removing the React set-state-in-effect lint error without changing access checks or account behavior.
- Include the authenticated UID in the business-profile snapshot effect dependencies so the ownership check always uses the current signed-in account.
- Remove the unused providerId state from service management; service ownership and verification checks remain unchanged.

### Validation
- Re-run the CI workflow for booking lifecycle tests, Firestore rules tests, E2E checks, ESLint, and the production build.
- No Firestore/Storage rules, user records, provider records, roles, permissions, deployment targets, or production resources are changed.

## [0.24.21] - 2026-12-02

### Improved
- Harden provider business-profile loading by preferring the active approved provider record, confirming document ownership before hydrating the editor, and validating website/social links.
- Normalize service-area and business-category entries to avoid duplicate values while preserving the existing provider document and verification fields.
- Add search and matching-result counts to provider service management across service names, descriptions, cities, and pricing labels.
- Add product catalog search across title, SKU, category, and description, plus a low-stock indicator for published, active products.
- Improve account-settings loading feedback and validate phone input before saving the existing owner-editable user fields.

### Security and boundaries
- Keep Firestore security rules and Storage permissions unchanged; provider ownership, verification, moderation, and administrator controls remain authoritative.
- Preserve provider IDs, owner UIDs, approval/verification state, service/product publication state, existing records, and current account role.
- Do not introduce payment, messaging, or other external integrations.

### Validation
- GitHub Actions and Render development deployment are pending for this change set.
- No production deployment or merge to main was performed.

## [0.24.20] - 2026-12-02

### Fixed
- Replace effect-driven clock state updates in provider analytics, quotations, and subscriptions with a shared external-clock subscription pattern.
- Keep time-dependent filtering and expiry reminders current without triggering React set-state-in-effect lint violations.

### Validation
- Automated validation is pending for this change set.

## [0.24.19] - 2026-12-02

### Improved
- Add selectable all-time, 30-day, 90-day, and 12-month filters to provider analytics.
- Add completion and cancellation/rejection rates plus average completed-order value for the selected period.
- Keep financial analytics explicitly limited to amounts recorded on completed orders; they are not payout balances or confirmed collections.

## [0.24.18] - 2026-12-02

### Fixed
- Move current-time reads in provider quotation expiry and subscription reminders into component effects to keep render calculations pure and satisfy ESLint React purity rules.

## [0.24.17] - 2026-12-02

### Improved
- Add search across provider orders by order ID, customer, event, city, and venue.
- Add status filtering to the provider requests workspace and show the matching result count.
- Preserve the existing order status transition controls, quotation actions, and customer messaging actions.

## [0.24.16] - 2026-12-02

### Improved
- Add quotation status summaries and filtering across sent, accepted, rejected, revision-requested, and expired offers.
- Detect expired sent quotations from their recorded validity date without mutating customer or order records.
- Show quotation terms, validity dates, and customer revision notes in the provider's quotation history.

### Boundaries
- Quotation expiry is a display-side status derived from the stored validity date; no automatic order cancellation or payment action is performed.

## [0.24.15] - 2026-12-02

### Improved
- Add searchable, newest-first provider finance ledger entries and status filtering for demo payout requests.
- Display payout and ledger timestamps, and clarify that available demo balance is revalidated transactionally by the server.
- Add subscription status filtering and an expiry reminder for active plans approaching or passing their recorded end date.
- Provide a direct support route for subscription renewal review without initiating payment or automatic renewal.

### Boundaries
- Finance remains a demo ledger; no real payout, payment collection, or bank integration is enabled.
- Subscription plan selection, pricing, activation, and renewal remain subject to manual administration.

## [0.24.14] - 2026-12-02

### Improved
- Expand the provider CRM with customer-level order history, repeat-customer indicators, and status-based filtering.
- Add direct phone and email actions using contact details already present in provider-readable orders.
- Keep the customer directory scoped to the authenticated provider's own approved business and its readable order records.

### Boundaries
- No unrestricted customer directory access or new customer personal-data collection is introduced.
- Customer history is derived from existing provider order records; no external CRM or messaging integration is enabled.

## [0.24.13] - 2026-12-02

### Improved
- Replace the raw JSON service-pricing editor with structured fields for option name, billing unit, price, and note.
- Preserve existing pricing option records while supporting add/remove actions and a 30-option limit.
- Validate every pricing option before saving service changes.

### Validation
- GitHub quality, Firestore security rules, booking lifecycle, production build, and phase-2 end-to-end checks passed for the release batch.
- Render development deployment completed successfully; the Next.js server reported Ready.

## [0.24.12] - 2026-12-02

### Improved
- Add previous/next month navigation to the provider availability calendar.
- Validate time slots before saving a day or applying a date range, rejecting invalid intervals and overlapping slots.

### Validation
- GitHub quality, Firestore security rules, booking lifecycle, production build, and phase-2 end-to-end checks passed.
- Render development deployment completed successfully; the Next.js server reported Ready.

## [0.24.11] - 2026-12-02

### Fixed
- Replace the notification listener's write-once mutable cleanup variable with a constant unsubscribe function.
- Start the Firestore notification subscription synchronously within the effect so cleanup is registered reliably even when preference loading is still pending.

### Validation
- The prior quality workflow identified one ESLint error (`prefer-const`) in the provider notifications page; the fix is committed for a fresh quality run.
- Booking lifecycle unit tests, Firestore security rules tests, and the production Next.js build had passed on the preceding commit.

## [0.24.10] - 2026-12-02

### Added
- Add a separate product image gallery with up to eight JPG, PNG, or WebP images, including per-image removal while editing.
- Preserve compatibility with products that only have the legacy primary image fields.
- Extend provider-owned product Firestore field allowlists to accept gallery metadata without changing server-controlled publication state.

### Validation
- Changes committed to the isolated provider-workspace development branch.
- Render auto-deploy triggered; verify build and Firebase Storage/Firestore behavior before treating the gallery as production-ready.

## [0.24.9] - 2026-12-02

### Added
- Add a provider support-request history showing request category, status, creation time, and replies from the administration team.
- Keep provider support requests separate from formal complaints and preserve the existing participant-scoped support-ticket reply access.

### Validation
- Isolated Render deployment triggered for the provider support history update.
- Confirm Firestore support-ticket queries and reply visibility in the development environment after deployment.

## [0.24.8] - 2026-12-02

### Added
- Add review status filters for provider review management.
- Allow providers to edit an existing reply to an approved review while preserving the existing Firestore owner and field-level restrictions.
- Keep review replies limited to the existing 1,000-character validation and approved reviews only.

### Validation
- Development deployment triggered for the review management update.
- Runtime review-reply behavior and role-based access remain to be verified against the development Firebase project.

## [0.24.7] - 2026-12-02

### Fixed
- Correct the provider subscription history Firestore listener syntax identified by the isolated Render build.
- Persist the selected support-request category instead of silently submitting every request under the same category.
- Retain the existing complaint submission API validation and server-side ownership checks.

### Validation
- The first build exposed a syntax error in the subscription history component; a correction was committed.
- A new isolated development build is running for the correction, followed by the queued support-category fix.
- No production deployment or merge to main was performed.

## [0.24.6] - 2026-12-02

### Added
- Add a dedicated provider subscription history page showing recorded plans, periods, amounts, and statuses.
- Add a clear support path for subscription and renewal requests; plan pricing and activation remain controlled by administrators.
- Apply saved in-app notification display preferences to the provider inbox without claiming to suppress server-side notification creation.

### Updated
- Add independent service gallery uploads and removal from the visible gallery, with an eight-image limit.
- Keep subscription, finance, and payment states explicitly manual/demo until an approved payment integration is connected.

### Validation
- Latest Render development deployment and Firebase Rules emulator validation are pending.
- Firebase Firestore and Storage rules must be deployed separately before the newly added client-side permissions are effective.

## [0.24.5] - 2026-12-02

### Added
- Complete business portfolio image uploads with per-file type and size validation and an eight-image limit.
- Add independent service gallery image management, retaining separate service and product workspaces.
- Add provider-controlled in-app notification preferences for orders, messages, quotations, reviews, and platform notices.

### Security
- Restrict provider portfolio and service gallery uploads to the authenticated owner, supported image formats, and a 5 MB per-file limit.
- Permit account owners to update only their notification preference field in addition to the existing profile fields.

### Validation
- Render production build on the isolated development service is pending after the latest changes.
- Firestore and Storage rules require deployment to the Firebase project before these new upload and preference permissions become active.

## [0.24.5] - 2026-12-02

### Added
- Replace the basic provider services table with a dedicated service-management workspace, keeping it separate from the products workspace.
- Add service editing for title, description, city, duration, quantity limits, service areas, and pricing options.
- Add provider-controlled pause/reactivation for published services without allowing providers to change moderation status.
- Add Firestore rules and tests ensuring only the owning verified provider can pause a published service while publication remains administrator-controlled.

### Boundaries
- Existing service creation flow remains at `/provider/services/new`.
- Provider edits do not grant permission to publish or approve services.
- Published services cannot be deleted directly by providers.

### Validation
- Development build and Firestore emulator tests are pending confirmation.

## [0.24.4] - 2026-12-02

### Added
- Add image and document attachments to conversations for JPG, PNG, WebP, PDF, TXT, and DOCX files up to 10 MB.
- Add participant-scoped Storage access for conversation attachments and server-side validation of attachment ownership, metadata, and size.
- Add provider account settings for display name, phone, and city, plus Firebase password-reset email and current-device sign-out actions.
- Add a monthly availability calendar and bulk date-range schedule application with partial-save reporting.

### Security and boundaries
- Conversation attachment access is restricted to authenticated conversation participants; message writes remain server-mediated.
- Account settings update only fields already permitted by the user's own Firestore record rules.
- Password reset uses Firebase's email flow; no passwords are displayed or stored by the page.
- Bulk availability applies the selected schedule to explicit dates and is not represented as a permanent recurring rule.

### Validation
- Development build and attachment/storage access checks are pending confirmation.

## [0.24.3] - 2026-12-02

### Added
- Add a dedicated detailed quotation builder for provider orders, supporting multiple line items, descriptions, quantities, unit prices, discounts, notes, and validity dates.
- Extend the authenticated quotation API to calculate itemized subtotals and totals server-side while retaining compatibility with existing total-only quotation submissions.
- Add a provider quotation history view and navigation entry.

### Security and boundaries
- Quotation creation remains server-side and verifies provider ownership, active status, approval, verification, and order eligibility.
- The API recalculates line totals and discount amounts instead of trusting a client-supplied final total.
- No payment collection or external document delivery is introduced.

### Validation
- Render build and quotation API regression checks are pending.

## [0.24.2] - 2026-12-02

### Added
- Add an editable business profile workspace for business contact details, service areas, website, social links, categories, description, and logo.
- Add a provider analytics page with order trends, status distribution, event-type breakdown, and summary indicators derived from provider-owned order records.
- Expose business profile and analytics sections in provider navigation.

### Security and boundaries
- Business profile edits use the existing provider ownership rules and do not alter verification, approval, or account status.
- Analytics use only orders readable by the authenticated provider. Financial totals are explicitly labeled as order-record totals, not settled balances.
- No external integrations or payment processing are enabled.

### Validation
- Render development build and emulator rule tests are pending confirmation.

## [0.24.1] - 2026-12-02

### Added
- Add a provider customer workspace that derives a searchable customer directory from the provider's own order records.
- Add a provider reviews workspace with review statistics, moderation status visibility, and replies to approved reviews.
- Extend provider navigation with dedicated Customers and Reviews sections.
- Permit a provider to read reviews belonging to their own provider profile and reply only to approved reviews, without changing ratings or moderation status.
- Add a composite Firestore index for provider review history and security-rule tests for review ownership and reply restrictions.

### Boundaries
- Customer contact details are shown only when already present in orders readable by that provider; no unrestricted user directory access is added.
- Providers cannot create, approve, reject, or edit customer ratings.
- Replies are internal platform data; no external messaging integration is enabled.

### Validation
- Firestore emulator tests and the Render development build are pending confirmation.

## [0.24.0] - 2026-12-02

### Added
- Add a dedicated provider products workspace at `/provider/products`, separate from bookable service management.
- Add product creation and editing with SKU, category, price, inventory quantity, variant options, and optional product image uploads.
- Add provider-side product status filtering, pausing/reactivation for published products, and deletion of unpublished products.
- Add owner-scoped Firestore rules for provider products; public reads are limited to active published products not paused by the provider.
- Add a composite Firestore index for provider product listings and Storage upload restrictions for product images.
- Add rule tests for product ownership, inventory updates, provider pausing, public visibility, and deletion boundaries.

### Security and boundaries
- Providers cannot self-publish products or alter moderation status; product publication remains administrator-controlled.
- Published products cannot be deleted directly by providers; they can be paused pending administrator action.
- Product creation and image upload require an approved and verified provider account.
- No payment, checkout, external inventory, or third-party integration is activated.

### Validation
- Firebase configuration deploy status is tracked separately from the branch changes.
- Product rules tests and application build are pending execution in the development environment.

## [0.23.8] - 2026-12-02

### Fixed
- Move the administration sign-out action from the top bar into the persistent sidebar footer, alongside the administrator account and homepage link.
- Reuse the dedicated sidebar logout styling and retain Firebase sign-out followed by navigation to `/admin/login`.

### Validation and boundaries
- This is a placement-only correction; no authentication flow, Firestore data, security rules, payment integrations, or external services are changed.

## [0.23.7] - 2026-12-02

### Improved
- Rename the customer More-page support shortcut to “المساعدة والشكاوى” while retaining its existing support workflow.
- Add a prominent sign-out action beneath the public marketplace homepage link in the customer More page; it uses the existing Firebase session logout flow.
- Add a persistent sign-out action to the administration top bar, ending the Firebase session and returning to the admin login page.

### Validation and boundaries
- No Firestore records, Firebase security rules, payment integrations, or external services are changed.
- GitHub Actions validation will run on the dedicated feature branch; production deployment will be reported separately.

## [0.23.6] - 2026-12-02

### Improved
- Expand the provider More-page marketplace-home action into a full-width card for clear, easy access while preserving the authenticated session.
- Add a dedicated full-width sign-out action directly beneath the homepage action, with a clear visual distinction and safe error feedback.

### Validation
- GitHub Actions checks will run on the feature branch; deployment and visual verification will be reported separately.

## [0.23.5] - 2026-12-02

### Fixed
- Scope the customer payments end-to-end heading assertion to the page main content and its level-two heading, avoiding a strict-mode collision with the matching header title.

### Validation
- GitHub Actions E2E rerun is triggered by this commit; final status will be reported after the workflow completes.

## [0.23.4] - 2026-12-02

### Improved
- Restore a consistent customer account header and mobile bottom navigation on the payments and invoices page.
- Replace customer favorites and notifications glyphs with accessible outline icons and clearer count badges.
- Refresh service-category and event-type discovery cards with clearer hierarchy, responsive grids, and compact mobile layouts.
- Prevent the provider More-page marketplace-home link from overflowing narrow mobile cards.

### Validation and boundaries
- Payment records and notices remain demo-only; no payment gateway or external integration was added.
- No production Firebase records, security rules, storage settings, or external integrations were changed.
- Responsive styles cover desktop, tablet, and narrow mobile breakpoints; visual browser verification is pending CI and manual review.

## [0.23.2] - 2026-12-02

## [0.23.3] - 2026-12-02

### Fixed
- Restore provider workspace header and navigation on complaints/disputes and finance pages.
- Normalize demo withdrawal fields and button sizing in the provider workspace.
- Improve the availability checkbox hit target and native checked-state interaction.
- Replace customer bottom-navigation and More-page glyphs with monochrome outline SVG icons.
- Add public marketplace homepage links to customer and provider More pages.
- Route the homepage account identity control to the authenticated user's primary workspace based on the active Firestore role, preserving the current session.
- Align the public header brand lockup with the provider workspace and constrain horizontal overflow across responsive workspace layouts.

### Notes
- No external integrations, payment services, messaging providers, storage services, production Firebase records, or security rules were changed.
- The deferred Phase 5 scope remains excluded.


### Improved — Responsive provider and customer workspaces
- Rework provider navigation into an administration-style desktop sidebar and retain the five-item mobile bottom navigation.
- Keep the provider workspace header sticky across routes, reuse the exact SAUDI EVENTS wordmark and mark from the public site header, and reduce the header actions to the notifications shortcut.
- Replace provider More popovers with a dedicated all-sections page and expose the same navigation shell on standalone provider pages and the provider conversation inbox.
- Preserve provider navigation and header chrome when opening a conversation route as a provider.
- Add a customer conversations section to the customer workspace More page; customers can open a conversation for one of their existing orders through the authenticated conversation API.
- Keep the customer mobile bottom navigation unchanged and place conversations in the More sections alongside orders and account communication tools.

### Validation and boundaries
- Pending GitHub Actions validation on this feature branch.
- Conversation access continues to use the existing authenticated API and participant authorization checks.
- No production records, Firestore rules, external integrations, storage settings, or deployment settings changed.
- No Phase 5 work is included.

## [0.23.1] - 2026-12-01

### Improved — Provider workspace visual consistency
- Replace the provider mobile navigation's repeated bullet with monochrome inline SVG icons and align its five-item interaction pattern with the customer workspace.
- Add a compact More menu for provider sections that do not fit in the primary mobile navigation.
- Apply consistent provider button, form-field, card, table, spacing, and mobile sizing rules using the existing design tokens.
- Bring provider availability, notifications, and support pages into a shared provider header and mobile navigation shell so those routes no longer appear detached from the workspace.
- Preserve provider-specific routes, labels, workflows, and authorization logic.

### Validation and boundaries
- Pending CI validation on this branch.
- No production records, Firebase rules, external integrations, storage settings, or deployment settings changed.
- This is a UI-only change; it does not implement Phase 5.

## [0.22.0] - 2026-12-01

### Added — Phase 4 workspace integration
- Add direct provider workspace access to availability management and the internal demo financial ledger from the shared top navigation.
- Rebalance the provider mobile navigation around the primary daily workflows: dashboard, requests, availability, demo finance, messages, and support.
- Add an account-security action in the customer profile settings to request a Firebase Authentication password-reset email without exposing or changing the password in the app.
- Add an administration dashboard shortcut hub for customer/provider directories, review moderation, support disputes, demo finance, and staff permissions.

### Safety and boundaries
- Password recovery uses the already-configured Firebase Authentication flow; the app does not receive or store the user's password.
- Financial views and payout actions remain demo-only; no payment, bank, or transfer integration is introduced.
- No production records, external provider integrations, file storage configuration, or deployment settings are changed.

### Validation
- Pending GitHub Actions validation on the dedicated phase-four branch.
- No production user data was created or modified.

## [0.21.2] - 2026-12-01

### Fixed
- Route provider payout-request audit events to the finance-only audit collection so the full lifecycle is visible to authorized finance administrators without exposing it through the general admin audit log.
- Add end-to-end finance coverage for the provider payout audit lifecycle and verify the audit record count.

### Validation
- GitHub Actions CI run [46714600795](https://github.com/WWW-Alhnani-COM/Saudi-Events-Marketplace/actions/runs/46714600795) passed on the feature branch.
- Booking lifecycle unit tests: 9 passed.
- Firestore Rules tests: 25 passed.
- Playwright E2E against isolated Firebase emulators: 12 passed, including booking/communication and new finance scenarios.
- ESLint and Next.js production build/TypeScript: passed.
- No production data was created or modified. Firestore production rules and Render deployment remain pending PR approval and merge.

## [0.21.1] - 2026-12-01

### Improved — Financial workflows and operational readiness
- Reconcile completed orders in pages of 100 using a persisted cursor, with idempotent per-order transactions and a commission-rate snapshot retained across the full multi-page run.
- Use the accepted quotation total as the financial gross amount when a completed order references a valid accepted quotation; otherwise use the sum of the order item totals.
- Add a separate finance audit collection and restrict its read access to administrators with `finance.manage` or full administrator privileges.
- Limit administrative finance listings to the latest 300 records per collection and expose the first 500 completed orders as a dashboard indicator.
- Require providers to be approved, active, and verified before reading their demo financial ledger or submitting payout requests.
- Add security-rule coverage for finance audit-log access and unauthorized writes.
- Document the operational readiness review, deferred validation plan, and the full demo-finance boundaries.

### Clarifications
- The reconciliation process is multi-request and paginated; it is not a single-request bulk operation.
- Approved demo payout requests remain reserved in the demo balance to prevent duplicate withdrawal requests; approval does not indicate a real transfer.
- The financial dashboard is an internal accounting simulation. Its totals are limited to the latest records returned by the API and are not statutory financial statements.

### Validation
- No test, lint, build, emulator, browser, or production data operation was run while implementation was being assembled, as requested. The complete validation pass is now the next step.

## [0.21.0] - 2026-11-30

### Added — Operational and demo financial workflows
- Add a dedicated admin finance workspace to configure the platform commission rate, reconcile completed orders into an internal ledger, create draft demo invoices, and review demo payout requests.
- Add provider financial history with a calculated demo balance and a server-validated payout-request workflow.
- Add administrator-only demo expense recording and summary indicators for gross order volume, commission revenue, expenses, and net commission after expenses.
- Add a dedicated finance.manage staff permission, enforced by both the finance API and Firestore Rules.
- Add customer invoice and financial-history page, clearly separating internal records from actual payment collection.
- Add server-only APIs for finance configuration, ledger reconciliation, invoice listing, payout requests, and administrative payout decisions.
- Generate one idempotent financial ledger entry and one draft demo invoice per eligible completed order; skip orders with missing amount or ownership data.
- Add audit records for financial reconciliation and keep payout decisions explicitly demo-only.

### Security
- Keep financial entries, invoices, payout requests, and finance settings read-only to browser clients; all financial writes go through authenticated server APIs.
- Restrict customer/provider financial reads to records owned by the authenticated account; the primary administrator and staff with finance.manage retain administrative access.
- Validate commission percentage and payout amount on the server, and prevent provider payout requests from exceeding the unreserved demo balance.

### Demo and compliance boundaries
- No payment gateway, bank, wallet, tax authority, or external service is connected.
- Invoice records are internal draft documents, not tax invoices, payment receipts, or proof of settlement.
- Payout requests and approvals are internal workflow statuses only; no real money is transferred.
- Commission rate is intentionally unset until configured by an administrator; reconciliation is blocked until then.
- Completed orders are reconciled in a single reconciliation request to stay within Firestore batch-write limits.

### Validation
- Per user instruction, no tests, lint, build, emulator run, or production smoke checks have been executed during implementation. All validation is deferred until the complete implementation is assembled.

## [0.20.1] - 2026-11-30

### Changed
- فصل نشر قواعد Firestore وفهارسه عن Firebase Storage حتى لا يمنع عدم تهيئة Storage نشر إعدادات قاعدة البيانات.
- أصبح GitHub Actions ينشر `firestore:rules` و`firestore:indexes` فقط، مع إظهار إشعار واضح بأن نشر Storage مؤجل خلال الإصدار التجريبي.
- إزالة اشتراط وجود ملف `storage.rules` من فحوص هذا المسار، مع الإبقاء على إعدادات وقواعد Storage في المستودع دون تعديل.

### Safety
- لا تتم تهيئة Firebase Storage أو إنشاء bucket أو نشر قواعد Storage ضمن هذا المسار.
- لا يتم توسيع صلاحيات Firestore أو Storage؛ يستخدم النشر اعتماد حساب الخدمة الحالي.

### Validation
- التحقق الآلي من وجود ملفات إعداد Firestore وتطابق مساراتها في `firebase.json` قبل النشر.
- يجب أن ينجح GitHub Actions بعد الدمج لتأكيد نشر قواعد Firestore وفهارسه فعلياً.

## [0.20.0] - 2026-11-30

### Added
- إنشاء محادثة داخلية مرتبطة بكل طلب، مع صندوق محادثات للعميل ومقدم الخدمة وسجل رسائل مرتب زمنياً.
- نقل إنشاء المحادثات والرسائل إلى APIs خادمية تتحقق من هوية المستخدم وملكية الطلب وأطراف المحادثة واعتماد مقدم الخدمة.
- إنشاء إشعارات داخلية تلقائية للرسائل وتغييرات حالات الطلب وعروض الأسعار والردود عليها والتقييمات.
- إضافة عداد الرسائل غير المقروءة وحالة قراءة المحادثة، مع إمكانية تحديد الإشعارات كمقروءة.
- إضافة صفحة تقييمات العميل بعد إتمام الطلب فقط، مع تقييم واحد لكل طلب وحالة انتظار مراجعة الإدارة.
- إضافة مساحة إدارية لاعتماد التقييم أو رفضه، وتحديث متوسط التقييم وعدد التقييمات للمقدم والخدمة عند الاعتماد.
- إضافة صفحات الشكاوى والنزاعات للعميل ومقدم الخدمة، مع ربط اختياري بطلب محدد وسجل متابعة الحالة داخل لوحة الإدارة.
- إضافة ردود إدارية على الشكاوى والبلاغات، مع عرض الردود لصاحب البلاغ في مساحتي العميل ومقدم الخدمة.
- إضافة سجل أحداث إداري لكل رد أو تغيير حالة، مع حفظ هوية المشرف ووقت الإجراء والحالة السابقة والجديدة.
- إرسال إشعار داخلي لصاحب البلاغ عند الرد أو تحديث الحالة، ونقل إجراءات الإدارة إلى API خادمي.

### Security
- منع الكتابة المباشرة من المتصفح إلى المحادثات ورسائلها والإشعارات والتقييمات وعروض الأسعار؛ تمر عمليات الإنشاء والتغيير عبر APIs تتحقق من رموز Firebase ID والأدوار والملكية.
- حصر قراءة المحادثات ورسائلها على أطراف المحادثة والإدارة، وحصر قراءة الإشعارات على المستلم والإدارة.
- قصر قراءة ردود البلاغات على صاحب البلاغ والإدارة، وسجل الأحداث على الإدارة، ومنع تعديل البلاغات مباشرة من المتصفح.
- منع إرسال تقييم قبل إتمام الطلب، ومنع تكرار التقييم للطلب نفسه باستخدام معرّف الطلب كسجل تقييم ثابت.
- إضافة اختبارات قواعد Firestore لمحاولات إنشاء تقييمات وإشعارات ومحادثات وعروض أسعار مباشرة من العميل.

### Limitations
- المراسلات في هذه المرحلة نصية داخل المنصة؛ لم يتم تفعيل إرسال SMS أو WhatsApp أو البريد أو أي خدمة خارجية.
- الشكاوى والتقييمات إجراءات داخلية؛ لا يوجد ربط بجهات حكومية أو بوابات دفع.
- اعتماد التقييم إداري قبل ظهوره للعموم، ولا يُنشر التقييم المرفوض.

### Validation
- إضافة اختبارات لقواعد الوصول إلى ردود البلاغات وسجل الأحداث ومنع التعديل المباشر.
- تشغيل اختبارات Firestore Rules وESLint وبناء Next.js عبر GitHub Actions على الفرع المستقل.

## [0.19.11] - 2026-11-30

### Changed
- السماح للإدارة باعتماد مقدم الخدمة تجريبياً حتى عند عدم رفع وثائق، مع تأكيد صريح قبل التنفيذ.
- تمييز الاعتماد التجريبي عن التحقق الحكومي، وإظهار تنبيه بأن السجل التجاري والهوية لم يتم التحقق منهما عبر الجهات الرسمية.
- إبقاء حالة الوثائق «لم تُرفع» عند اعتماد حساب بلا مستندات، وعدم وصفها بأنها معتمدة.
- إرسال إشعار لمقدم الخدمة يوضح أن الاعتماد تجريبي ولا يمثل تحققاً رسمياً.

### Safety
- لم تتم إضافة أي تكامل حكومي أو خارجي، ولم يتم تعديل بيانات Firebase الإنتاجية أو نشر قواعد Firebase.

## [0.19.10] - 2026-11-30

### Fixed
- توحيد مدة سجل أقفال الحجز مع مدة الحجز المجمعة المحسوبة من جميع الخدمات المختلفة.

### Admin
- إضافة اختيار صريح لصلاحية إدارة الطلبات عند إنشاء حساب مشرف التشغيل، وحفظها خادمياً ضمن قائمة صلاحيات مسموحة.

## [0.19.9] - 2026-11-30

### Security
- فرض تحقق خادمي صارم من تعريفات حقول تخصيص الخدمات وقيمها، بما يشمل تفرد المعرفات والأنواع والخيارات والحدود.
- تقييد إدارة الطلبات لموظفي الإدارة بصلاحية صريحة `orders.manage` بدلاً من منح جميع حسابات admin_staff صلاحية عامة.
- اشتراط بقاء سجل الحجز وجميع أقفاله نشطة ومتطابقة قبل قبول عرض السعر وتأكيد الموعد.

### Fixed
- توحيد الحد الأعلى للكمية في الطلب المباشر والسلة إلى 1000.
- حساب مدة حجز السلة بجمع مدد الخدمات المختلفة لدى مقدم الخدمة، مع عدم مضاعفة مدة الخدمة عند اختيار أكثر من بند تسعير للخدمة نفسها.

### Tests
- إضافة اختبارات لتعريفات التخصيص وقيمها ومدد الحجوزات المجمعة.

## [0.19.8] - 2026-11-30

### Fixed
- السماح بإضافة أكثر من خيار تسعير للخدمة نفسها في السلة، ثم تجميعها ضمن الطلب نفسه لمقدم الخدمة بدلاً من رفض السلة بسبب تكرار معرّف الخدمة.
- توضيح أن قبول عرض السعر إجراء داخلي ولا يعني تنفيذ دفع إلكتروني أو تحصيل أموال.

## [0.19.7] - 2026-11-30

### Security
- جعل إنشاء الطلبات وتغيير حالاتها وحذفها عبر Firestore من المتصفح مرفوضاً؛ جميعها تمر عبر APIs الخادمية التي تحدث سجلات الحجز والأقفال في المعاملة نفسها.
- نقل تحديث حالات الطلب من لوحة الإدارة إلى API الخادمي، وتقييد خيارات الحالات وفق دورة الطلب.
- تحديث اختبارات قواعد Firestore لمنع الإنشاء أو تغيير الحالة مباشرة من العميل ومقدم الخدمة.

## [0.19.6] - 2026-11-30

### Fixed
- توحيد إدخال اسم العميل وحفظه في الطلبات المباشرة وطلبات إتمام السلة.
- إخفاء إجراءات قبول أو رفض أو تعديل العروض التي أصبح طلبها مغلقاً أو انتقل إلى حالة غير قابلة للتفاوض.

## [0.19.5] - 2026-11-30

### Added
- حفظ أسماء حقول التخصيص مع قيمها داخل عناصر الطلب وعرضها بأسمائها الواضحة للعميل ومقدم الخدمة.
- حفظ اسم العميل المدخل في نموذج طلب الخدمة المباشر.
- إتمام قبول عرض السعر بمعاملة واحدة تحدّث حالة العرض والطلب والحجز وأقفال الموعد.

### Fixed
- تطبيق دورة انتقال حالات الطلب ومنع القفز بين الحالات، مع إظهار خيارات الحالة المسموحة فقط لمقدم الخدمة.
- رفض التواريخ غير الصحيحة تقويمياً، وتوحيد إنشاء أقفال الفترات الزمنية.
- اشتراط إعداد مقدم الخدمة لفترة توافر فعلية قبل قبول الحجز، والتحقق من وقوع مدة الخدمة كاملة داخلها.
- تحميل توافر مقدم الخدمة بعد استعادة جلسة الدخول، واستخدام التاريخ المحلي في شاشة إدارة المواعيد.

### Tests
- إضافة 6 اختبارات وحدات للتواريخ والأوقات وأقفال المواعيد وانتقالات الحالات.
- إضافة الاختبارات الجديدة إلى مسار CI بجانب Firestore Rules وESLint وبناء الإنتاج.

## [0.19.4] - 2026-11-30

### Fixed
- عدم السماح بإنشاء حجز قبل أن يحدد مقدم الخدمة توافر اليوم وفترة زمنية واحدة على الأقل.
- التحقق من وقوع مدة الحجز كاملة داخل إحدى فترات التوافر؛ اليوم المتاح دون فترات زمنية محددة لا يقبل حجوزات.

## [0.19.3] - 2026-11-30

### Fixed
- منع الرد على عروض الأسعار القديمة بعد انتقال الطلب إلى حالة لا تسمح بالتفاوض.
- منع إنشاء عروض أسعار جديدة على طلبات أُغلقت أو انتقلت إلى مرحلة التنفيذ.
- الحفاظ على تاريخ إنشاء سجل التوافر عند تحديثه وعدم استبداله بتاريخ تحديث جديد.

## [0.19.2] - 2026-11-30

### Fixed
- قبول عرض السعر من العميل أصبح معاملة خادمية ذرية تحدّث العرض والطلب وسجل الحجز وأقفال الموعد معاً.
- رفض العرض وطلب تعديله يمران عبر API يتحقق من ملكية العميل وحالة العرض والطلب.
- منع تحديث قبول/رفض عرض السعر مباشرة من المتصفح، مع إبقاء طلب التعديل محدوداً بقواعد Firestore.
- جعل وقت المناسبة إلزامياً في نموذج طلب عرض السعر وحفظ اسم العميل الذي أدخله ضمن الطلب.

### Validation
- إضافة اختبارات تمنع قبول أو رفض عروض الأسعار مباشرة من العميل عبر Firestore Rules.

## [0.19.1] - 2026-11-30

### Fixed
- توحيد التحقق من صحة تاريخ المناسبة فعلياً (بما في ذلك أيام الشهر والسنة الكبيسة) في الطلبات والحجوزات والتوافر.
- توحيد توليد أقفال المواعيد ذات الفواصل الخمس دقائق في مساري الطلب المباشر وإتمام السلة.
- تطبيق انتقالات حالات الطلب وفق دورة واضحة تمنع القفز من طلب جديد إلى مكتمل أو تعديل الطلب بعد إغلاقه.
- إعادة التحقق من جميع حقول السلة المؤثرة في إنشاء الطلب داخل معاملة Firestore لمنع الاعتماد على بيانات قديمة أثناء الإرسال.
- إصلاح تحميل ملف مقدم الخدمة في شاشة التوافر بعد استعادة جلسة Firebase Auth، واستخدام التاريخ المحلي بدلاً من UTC.

### Tests
- إضافة اختبارات وحدات للتواريخ والأوقات وأقفال الحجوزات وانتقالات حالات الطلب، وتشغيلها ضمن CI.

## [0.19.0] - 2026-11-30

### Added
- تحويل السلة إلى طلبات فعلية داخلية، مع تقسيم العناصر تلقائياً حسب مقدم الخدمة وإنشاء طلب مستقل لكل مقدم ضمن معاملة Firestore ذرية.
- التحقق الخادمي من نشر الخدمة واعتماد مقدمها وخيارات التسعير والكمية والتوافر قبل إرسال الطلبات، ثم حذف عناصر السلة بعد نجاح إنشاء جميع الطلبات فقط.
- إضافة نموذج موحد لبيانات المناسبة عند إتمام السلة، مع عرض تنبيه صريح بأن العملية لا تتضمن دفعاً إلكترونياً.
- إضافة مسار لطلب تعديل عرض السعر من العميل، وعرض طلبات التعديل لمقدم الخدمة لمتابعتها وإرسال عرض جديد.
- تمكين مقدم الخدمة من تعريف حقول تخصيص لكل خدمة عبر محرر مرئي (نص، رقم، قائمة خيارات، نعم/لا)، وعرض الحقول للعميل والتحقق من قيمها خادمياً قبل إنشاء الطلب.
- إضافة مدة حجز بالدقائق لكل خدمة، مع التحقق من المدة الكاملة ضمن نافذة توافر مقدم الخدمة.
- حفظ قيم التخصيص ضمن عناصر الطلبات المرسلة من السلة أو من صفحة تفاصيل الخدمة.

### Security
- توسيع قواعد Firestore بالحد الأدنى اللازم لحقول تخصيص الخدمات والسلة، مع إبقاء ملكية عناصر السلة محصورة بالعميل.
- التحقق من طلبات التخصيص وخياراتها وحدود الأرقام والاختيارات المسموح بها على الخادم، وعدم اعتماد السعر أو هوية مقدم الخدمة من بيانات السلة.

### Limitations
- الطلبات والعروض والحجوزات إجراءات تشغيلية داخلية تجريبية؛ لا توجد بوابة دفع أو تكامل خارجي أو تحصيل أموال.
- إعادة التسعير تتم بإرسال عرض جديد من مقدم الخدمة بعد ظهور طلب التعديل؛ لا توجد محادثة تفاوض لحظية أو محرر بنود متقدم ضمن هذه الدفعة.
- تعتمد أقفال المواعيد على فواصل زمنية بخطوة خمس دقائق، ولذلك قد تمنع موعداً متجاوراً بفارق أقل من خمس دقائق كإجراء تحفظي.
- طلبات السلة الكبيرة جداً التي تتجاوز حد عمليات Firestore الآمن يجب تقسيمها إلى دفعات أصغر.

### Validation
- تشغيل اختبارات Firestore Emulator وESLint وبناء Next.js عبر GitHub Actions قبل الدمج.
- لم يتم نشر قواعد Firebase أو تعديل بيانات الإنتاج أو النشر على Render ضمن هذا الفرع.

## [0.18.0] - 2026-11-30

### Added
- إضافة API لإدارة توافر مقدم الخدمة حسب التاريخ والفترات الزمنية، مع التحقق من ملكية الحساب وتوثيقه ومنع تداخل الفترات.
- اشتراط تاريخ ووقت صالحين للطلبات والتحقق من توافر اليوم والوقت قبل إنشاء الحجز.
- إنشاء سجل حجز ذري لكل مقدم خدمة وموعد لمنع تعارض الحجوزات عبر خدمات مقدم الخدمة.
- إضافة API موحد لتغيير حالة الطلب ومزامنة حالة سجل الموعد عند الإلغاء أو الرفض أو تحديث الطلب.

### Security
- إبقاء سجلات التوافر والحجوزات محكومة بالرفض الافتراضي في Firestore، وكتابتها من خادم موثوق فقط.
- إضافة اختبارات تمنع تزوير حجوزات المواعيد وتعديل سجلات التوافر مباشرة من المتصفح.

### Limitations
- هذه دفعة تأسيسية للمرحلة الأولى؛ تحويل السلة إلى طلبات مجمعة متعددة المزودين، واستكمال إدارة العروض وتخصيصات الخدمات ستُنجز في بقية المرحلة.
- لا توجد أي بوابة دفع أو خدمة خارجية مفعلة.

### Validation
- تشغيل اختبارات Firestore Emulator وESLint وبناء Next.js مطلوب عبر CI قبل الدمج.
- لم يتم تعديل بيانات الإنتاج أو نشر قواعد Firebase ضمن هذا الفرع.

## [0.17.0] - 2026-11-30

### Added
- استبدال خيار «حسابي» في شريط التنقل السفلي للعميل بخيار «المزيد»، وإضافة صفحة تجمع جميع أقسام مساحة العميل الحالية في بطاقات انتقال واضحة.
- إضافة قسم «المدفوعات والفواتير» بصفته صفحة معلومات تجريبية، مع توضيح صريح أن بوابات الدفع الإلكتروني المعتمدة غير مرتبطة وأن الدفع الحقيقي غير متاح.
- إضافة تنبيه موحد قابل لإعادة الاستخدام للتكاملات الخارجية، يوضح اسم الخدمة المطلوبة وأن الربط سيُنفذ بعد انتهاء مرحلة التجربة.
- توضيح أن التكاملات المستقبلية المحتملة تشمل بوابات الدفع، والرسائل وواتساب والإشعارات الفورية، والخرائط، وخدمات التحقق الحكومي والتجاري.

### Changed
- إبقاء جميع أقسام العميل وبياناتها الحالية متاحة من صفحة «المزيد» دون حذف وظائف القائمة الجانبية.

### Safety and integration policy
- لا تتم إضافة أو تفعيل أي بوابة دفع أو مزود تكامل خارجي ضمن هذا التحديث.
- لا يتم إرسال طلبات دفع أو بيانات إلى أي مزود خارجي، ولا يتم اعتبار المبالغ التقديرية مدفوعات فعلية.
- يجب استخدام تنبيه التكامل التجريبي وذكر اسم الخدمة المحددة في أي واجهة مستقبلية تعتمد على خدمة خارجية.

### Validation
- سيتم تشغيل ESLint واختبارات قواعد Firestore وبناء Next.js عبر GitHub Actions قبل الدمج.
- لم يتم تعديل بيانات الإنتاج أو إعدادات Firebase أو متغيرات Render.

## [0.16.1] - 2026-11-30

### Changed
- استبدال تبويب «المفضلة» في شريط التنقل السفلي بمساحة العميل بتبويب «السلة»، وربطه بقسم السلة الحالي مع إظهار عدد عناصرها.
- الإبقاء على المفضلة متاحة من القائمة الجانبية واختصار القلب بجانب الإشعارات دون حذف العناصر المحفوظة أو بياناتها.

### Validation
- سيتم تشغيل فحوصات ESLint وبناء Next.js عبر GitHub Actions قبل الدمج.

## [0.16.0] - 2026-11-30

### Added
- جعل هيدر الموقع يتعرف على جلسة العميل النشط على الجهاز، ويعرض اسم العميل ورابط مساحة الحساب وسلة التسوق بدلاً من زر تسجيل الدخول.
- ربط عداد السلة في الهيدر بمستندات العميل الفعلية في Firestore.
- تمكين إضافة الخدمة المنشورة إلى سلة العميل مع خيار التسعير والكمية والسعر التقديري والمدينة وتاريخ المناسبة وعدد الضيوف ومتطلبات التخصيص.
- تمكين حفظ الخدمة وإزالتها من المفضلة من صفحة تفاصيل الخدمة.
- تحسين عرض السلة بإجمالي تقديري لكل العناصر وتفاصيل الخيار والسعر والوحدة وتعديل الكمية وإزالة العناصر.
- إضافة اختصار المفضلة بأيقونة قلب بجانب الإشعارات في مساحة العميل، مع عداد العناصر المحفوظة.
- الإبقاء على المفضلة ضمن شريط التنقل السفلي للعميل وربطها بمستندات Firestore الخاصة بالحساب.

### Security
- توسيع قواعد Firestore لقوائم العميل مع إبقاء الملكية مقيدة بمعرّف المستخدم.
- السماح بتحديث الكمية والإجمالي التقديري فقط في عناصر السلة، ومنع تعديل مالك السجل وبياناته الأساسية من العميل.

### Validation
- سيتم التحقق من قواعد Firestore وESLint وبناء Next.js عبر GitHub Actions قبل الدمج.
- لا يتم تغيير بيانات العملاء الحالية أو حذف بيانات التخزين المحلي أثناء هذا التحديث.

# Changelog

## [0.16.0] - 2026-11-30

### Added
- Introduce a structured service taxonomy with 12 main marketplace categories and detailed subcategories, separate from the event-type taxonomy.
- Add an administration workflow to seed, create, activate/deactivate, and delete service categories, subcategories, and event types in Firestore.
- Let providers select a main service category and one or more subcategories during onboarding, and assign a main category, subcategory, and relevant event types to each service.
- Expand customer discovery with category shortcuts, event-type browsing, and filters for keyword, category, subcategory, city, price range, event type, and rating.
- Add administrator-controlled featured services and customer sections for featured providers, server-counted popular services, and published offers.
- Route live customer order creation through a validated server endpoint that verifies the customer, published service, and verified provider, validates pricing and quantity, and atomically increments the service popularity counter.
- Add responsive styling for the expanded customer discovery and taxonomy forms.

### Security and compatibility
- Extend Firestore allow-lists only for the new structured category fields while preserving administrator-only category management and existing provider ownership/verification checks.
- Keep legacy category labels readable while new taxonomy documents are seeded from the administration page.
- Popular-service ordering uses recorded order-to-service relationships; no synthetic popularity data is introduced.

### Validation
- Automated lint, Firestore rules tests, and production build are required through GitHub Actions before merge.
- The initial taxonomy seed is an explicit administrator action and is not executed automatically against production data.

## [0.15.1] - 2026-11-30

### Changed
- استبدال الشريط العلوي المبسط في صفحة إنشاء حساب مقدم الخدمة بمكوّن SiteHeader المشترك المستخدم في صفحة تسجيل دخول العميل، لتوحيد الشعار والتنقل وروابط الإجراءات والأبعاد والتجاوب.
- الإبقاء على نموذج التسجيل وسلوكه وحقوله دون تغيير.

### Validation
- تمت مراجعة تركيب الصفحة والتأكد من استخدام الهيدر المشترك في مسار التسجيل؛ نتائج ESLint والبناء ستُراجع ضمن CI لطلب السحب.

## [0.15.0] - 2026-11-30

### Changed
- تحسين واجهة تسجيل دخول العميل وروابط استعادة كلمة المرور والانتقال بين التسجيل والدخول، مع توحيد المحاذاة والمسافات وحالات التركيز.
- إضافة تبويبين واضحين لتسجيل الدخول بحسب نوع الحساب: العميل ومقدم الخدمة، مع التحقق من دور الحساب قبل توجيهه إلى المساحة الصحيحة.
- ربط زر تسجيل الدخول في الهيدر بواجهة اختيار نوع الحساب.
- توحيد زر التسجيل كمقدم خدمة مع الأزرار الأساسية، وتحسين واجهة العودة من استعادة كلمة المرور.
- إعادة توجيه مسار دخول مقدم الخدمة إلى واجهة تسجيل الدخول المشتركة مع تحديد تبويب مقدم الخدمة تلقائياً.

### Security
- استمرار التحقق من دور الحساب وحالة تفعيله من سجل المستخدم في Firestore قبل إتمام تسجيل الدخول، وعدم اعتبار اختيار التبويب بديلاً عن التحقق.

### Validation
- تم تحديث واجهات المصادقة ومساراتها؛ نتائج ESLint والبناء واختبارات CI ستُراجع ضمن Pull Request قبل الدمج.

## [0.14.0] - 2026-11-30

### Added
- إنشاء حساب مقدم الخدمة من لوحة الإدارة عبر البريد الإلكتروني وكلمة مرور أولية باستخدام Firebase Admin SDK من الخادم، مع إنشاء ملف المستخدم وملف مقدم الخدمة وطلب الانضمام والاشتراك المرتبط بالحساب في عملية واحدة.
- إضافة صفحة مستقلة لإدارة توثيق مقدمي الخدمات، مع إجراءات اعتماد ورفض لكل حساب وإشعارات حالة التوثيق.
- إضافة مساحة «الملف والوثائق» لمقدم الخدمة، مع رفع السجل التجاري ووثيقة العمل الحر وإثبات الهوية ووثائق أخرى بصيغ PDF والصور.
- إضافة روابط عرض مؤقتة للوثائق محمية بصلاحيات الإدارة وصالحة لخمس دقائق، بدلاً من حفظ روابط تنزيل عامة للوثائق الجديدة.
- إضافة تنبيه واضح بأن مراجعة الوثائق يدوية في النسخة الحالية، وأن التكامل الحكومي للتحقق الآلي مستقبلي وغير مفعّل.

### Changed
- استبدال حقل UID في نموذج إنشاء الاشتراك بالبريد الإلكتروني وإنشاء بيانات دخول مقدم الخدمة ضمن نفس العملية.
- إظهار أقسام مساحة مقدم الخدمة حتى قبل التوثيق، مع تعطيل إنشاء الخدمات وإجراءات الطلبات والعروض والمراسلات إلى حين اعتماد الوثائق.
- فرض شرط التوثيق في قواعد قاعدة البيانات قبل إنشاء الخدمات والطلبات وعروض الأسعار وإجراءات مقدم الخدمة والمحادثات.
- توحيد مظهر أزرار الإدارة وتوسيط أزرار التبويب والإجراءات، وتحسين بطاقات الإحصائيات.
- اعتماد IBM Plex Sans Arabic كخط عربي للواجهات مع بدائل نظامية.

### Security
- إبقاء ملفات التوثيق في مسارات خاصة، وتقييد رفعها بمالك الحساب والإدارة.
- منع مقدم الخدمة من تغيير حالة التوثيق بنفسه؛ اعتماد الوثائق يتم عبر واجهة الإدارة وخادم موثوق.
- إضافة اختبارات قواعد تمنع الحسابات غير الموثقة من إنشاء الخدمات أو استقبال الطلبات، وتسمح برفع الوثائق دون منح التوثيق الذاتي.

### Validation
- أُضيفت اختبارات Emulator لقواعد Firestore؛ نتيجة التشغيل النهائية وفحوصات ESLint وبناء الإنتاج ستظهر في CI لطلب السحب.
- لم تُنشر تغييرات قواعد Firestore أو التطبيق إلى الإنتاج ضمن هذا الفرع.

## [0.13.0] - 2026-11-30

### Changed
- استعادة بطاقات المؤشرات في لوحة الإدارة وتحسين تدرجها البصري وتجاوبها مع الشاشات.
- إضافة مخطط إجمالي بيانات المنصة ومخطط توزيع حالات الطلبات اعتماداً على البيانات الحقيقية المتاحة.
- تحويل زر التحديث إلى إجراء واضح يعيد جلب إجماليات المؤشرات دون إعادة تحميل الصفحة بالكامل.
- إزالة الشروحات التقنية ومعلومات مصدر البيانات من بطاقات العملاء ومقدمي الخدمات.
- إخفاء أسماء مزودي الخدمات التقنية من الواجهات الظاهرة للمستخدمين.
- توحيد أنماط الأزرار والبطاقات والجداول واللوحات في واجهات الإدارة.

### Validation
- تم إعداد التغييرات ضمن فرع مستقل، وسيتم التحقق عبر فحوصات CI وبناء الإنتاج قبل الدمج.
- لم يتم تعديل سجلات المستخدمين أو بيانات المنصة.

## [0.12.1] - 2026-11-30

### Fixed
- جعل مؤشرات لوحة الإدارة تعتمد على إجماليات Firestore الفعلية بدلاً من عدد السجلات المحمّلة في صفحات محدودة.
- توضيح حد السجلات المعروضة في الجداول حتى لا تُفهم على أنها كامل قاعدة البيانات.
- جعل إشعار «جميع المستخدمين» يمر على صفحات المستخدمين حتى النهاية، ثم يحفظ الإشعارات في دفعات Firestore لا تتجاوز حدود الدفعة.

### Validation
- يلزم نجاح CI (ESLint واختبارات قواعد Firestore وبناء الإنتاج) قبل دمج الإصلاحات.

## [0.12.0] - 2026-11-30

### Added
- Connect provider registration, sign-in, password recovery, profile, services, and incoming orders to Firebase.
- Upload provider business documents and logos to private Firebase Storage paths with owner/admin access rules.
- Create customer quote requests from published services and store them as Firestore orders tied to approved providers.
- Add provider quotations, customer accept/reject actions, in-app notifications, and order-linked real-time messaging.
- Replace seeded admin operational records with Firestore-backed dashboard metrics, order management, categories, subscriptions, banners, notifications, audit visibility, and role visibility.
- Add admin service moderation and subscription creation/activation after external payment verification.
- Extend Firestore rules, query indexes, Storage rules, and the Firebase deployment workflow.

### Security
- Enforce customer/provider ownership checks for orders, quotations, and conversations.
- Keep provider application documents private to their owner and active administrators.
- Keep administrator role changes and audit writes outside customer/provider browser permissions.

### Limitations
- Subscription activation in the admin UI is manual after payment verification; no payment gateway or financial settlement integration is included.
- Notifications are in-app Firestore records; push, SMS, and WhatsApp delivery are not configured.
- Service gallery uploads and automated audit event generation remain outside this integration.

## [0.11.5] - 2026-11-30

### Added
- Add Firebase email-based password recovery to customer accounts and administrator sign-in.
- Provide separate recovery states with accessible status feedback and safe, non-enumerating success messages.
- Improve customer authentication error handling for common Firebase credential, email, password, throttling, and network errors.

### Security
- Password recovery uses Firebase Authentication's hosted reset-email flow; no password or reset token is stored by the application.
- Administrator authorization remains enforced by the existing Firestore role and active-state check.

### Validation
- Automated lint, Firestore rules tests, and production build are delegated to the repository CI workflow for this branch.
- No production Firebase data or credentials were changed.

## [0.11.4] - 2026-11-30

### Added
- Add a dedicated GitHub Actions workflow to deploy Firestore security rules and composite indexes to the explicitly named Firebase project `saudi-events-marketplace`.
- Support manual deployment through workflow dispatch and automatic deployment when Firestore rules, indexes, or Firebase deployment configuration change on `main`.
- Authenticate using the repository secret `FIREBASE_SERVICE_ACCOUNT_JSON`; credentials are never stored in the repository or printed by workflow steps.
- Serialize production Firestore deployments to prevent overlapping rule/index releases.

### Deployment
- The workflow deploys only `firestore.rules` and `firestore.indexes.json`; it does not deploy Firebase Storage rules or application code.
- Deployment requires the service account represented by `FIREBASE_SERVICE_ACCOUNT_JSON` to have sufficient Firebase/Firestore permissions on `saudi-events-marketplace`.
- The workflow must be merged to `main` before it can be run. A successful GitHub Actions run is required to confirm production deployment.

## [0.11.3] - 2026-11-30

### Added
- Add automated Firestore security-rule tests using `@firebase/rules-unit-testing` and the local Firestore Emulator.
- Cover private provider-profile access, customer record isolation, approved/active provider order eligibility, UID-bound provider applications, and administrator role-promotion boundaries.
- Run the Firestore Emulator test suite in GitHub Actions before lint and production build.

### Validation
- CI installs Java 21 for the Firebase Emulator and runs `npm run test:rules` through `firebase emulators:exec`.
- Tests use the non-production project ID `demo-saudi-events`; they do not connect to or modify the production Firebase project.
- Emulator execution result is pending the GitHub Actions run triggered by this commit.

## [0.11.2] - 2026-11-30

### Security
- Restrict `providers/{providerId}` reads to the owning provider and active administrators because provider records contain private contact and commercial-registration data.
- Require provider application document IDs to match the authenticated UID, preventing duplicate application documents for one account.
- Require provider profiles to be both approved and active before customers can create orders.

### Documentation
- Expand the Firebase setup guide with the provider privacy boundary and explicit allow/deny checks to run before publishing Firestore rules.

### Validation
- Reviewed current Firestore queries and confirmed public provider discovery is derived from published services rather than direct reads of provider documents.
- Firebase Emulator rules tests and production deployment were not run as part of this change; deployment remains a separate, explicitly approved action.

## [0.11.0] - 2026-11-30

## 0.11.1 - 2026-11-30

### Fixed
- Defer the real customer/provider directory data load from the effect body to a scheduled task, avoiding the React ESLint `set-state-in-effect` violation while preserving cleanup on unmount.
- Keep the production build and TypeScript validation behavior unchanged; rerun lint and build in CI before merging.


### Real customer and provider data
- استبدال شاشتي إدارة مقدمي الخدمات والعملاء بواجهات تقرأ سجلات الحسابات الفعلية من Firestore بدلاً من بيانات العرض الثابتة وlocalStorage.
- عرض طلبات انضمام مقدمي الخدمات والملفات المعتمدة والخدمات المرتبطة بها، مع إمكانية اعتماد الطلب أو رفضه وتحديث سجلات التطبيق والملف الشخصي ضمن دفعة Firestore واحدة.
- عند الاعتماد، يُنشأ سجل `providers/{uid}` بحالة `approved` ويتحول دور المستخدم من `provider_pending` إلى `provider`. الاعتماد لا يمنح التحقق التجاري تلقائياً.
- إضافة دليل داخلي لاستقطاب المنشآت السعودية من مصادر تجارية عامة، مع تسجيل رابط المصدر واسم المصدر والمدينة والتصنيف ووسائل التواصل التجارية المنشورة وتاريخ التوثيق.
- تبقى المنشآت المضافة إلى الدليل مرشحين داخليين ولا تظهر للعملاء ولا تحصل على شارة موثّق قبل إثبات ملكية النشاط ومراجعته.
- إضافة إحصاءات بحث وتصفية وتحديث مباشر من Firestore، مع حالات تحميل وفراغ وأخطاء واضحة.
- إزالة الأسماء والبريد والأرقام التجريبية من شاشتي العملاء ومقدمي الخدمات؛ لا يتم إنشاء عملاء أو مقدمي خدمات وهميين.

### Security
- إضافة مجموعة `providerDirectoryLeads` بصلاحيات إدارية فقط.
- السماح للإدارة بتحويل دور حساب مقدم الخدمة من `provider_pending` إلى `provider` بعد اعتماد الطلب، دون السماح بتغيير أدوار العملاء أو المشرفين من المتصفح.
- إبقاء حسابات العملاء للقراءة الإدارية فقط في هذه المرحلة؛ تعليق الحسابات يتطلب مسار خادمي آمن عبر Firebase Admin.

### Data governance
- توثيق مصدر كل منشأة عامة وعدم إدخال معلومات اتصال شخصية غير منشورة.
- التحقق من السجل التجاري عبر خدمة وزارة التجارة الرسمية عند توفر بيانات السجل؛ إدخال رابط موقع تجاري أو دليل عام وحده لا يثبت الملكية.
- المراجع: https://mc.gov.sa/en/eservices/Pages/ServiceDetails.aspx?quot=&sID=91 و https://dgp.sdaia.gov.sa/wps/portal/pdp/knowledgecenter/details/PDPL/

### Verification and deployment
- يلزم تشغيل GitHub Actions وفحص بناء Next.js.
- يجب نشر `firestore.rules` إلى مشروع Firebase قبل استخدام دليل المنشآت أو اعتماد طلبات مقدمي الخدمات.
- لم يتم استيراد شركات عشوائية أو اختلاق حسابات؛ يبدأ الدليل فارغاً حتى تُضاف منشآت بمصدرها المنشور.

## [0.10.5] - 2026-11-29

### Customer navigation and discovery
- إنشاء صفحتي مسارات مستقلتين داخل مساحة العميل: `app/account/dashboard/services/page.tsx` للخدمات و`app/account/dashboard/providers/page.tsx` لمقدمي الخدمات، مع إعادة استخدام مكوّن مساحة العميل والتحقق من جلسة المستخدم ودوره.
- إضافة عرض كامل للخدمات المنشورة ومقدمي الخدمات داخل المساحة، بدلاً من تحويل العميل إلى صفحات الاستكشاف العامة.
- دعم تصفية قائمة الخدمات باسم مقدم الخدمة أو تصنيف الخدمة عند الانتقال من بطاقة مقدم الخدمة أو تصنيف الصفحة الرئيسية.
- ربط زر «استكشف الخدمات» الموجود في بطاقة الترحيب بالصفحة الرئيسية لمساحة العميل بالمسار `/account/dashboard/services`؛ لا يشير هذا التوثيق إلى زر الهيدر.
- تحويل زر تسجيل الدخول في الهيدر إلى نموذج دخول العميل مباشرة عبر `/account?mode=login`.
- إضافة حركة انتقال قصيرة للعنصر النشط في شريط التنقل السفلي، وتوحيد مظهره مع زر مقدمي الخدمات البارز (أيقونة دائرية مرتفعة مع تسمية)، مع إبقاء العناصر غير النشطة بالشكل البسيط.
- إضافة دعم تفضيل تقليل الحركة عبر `prefers-reduced-motion`.

### Fixed
- اشتقاق عنصر التنقل النشط وفلاتر الخدمات مباشرة من مسار URL ومعاملاته بدلاً من مزامنتها عبر تحديثات حالة متزامنة داخل `useEffect`.
- تهيئة وضع صفحة الحساب (تسجيل الدخول أو إنشاء الحساب) مباشرة من معامل `mode` في عنوان الصفحة.
- إحاطة مكونات قراءة معاملات URL بحدود `Suspense` المطلوبة في Next.js أثناء البناء والتصيير المسبق.

### Notes
- قوائم الخدمات ومقدمي الخدمات تعتمد على الخدمات المنشورة التي يعيدها استعلام Firebase الحالي.
- تفاصيل الخدمة تبقى على مسار تفاصيل الخدمة الحالي؛ التغيير هنا ينقل قوائم الاستكشاف إلى مساحة العميل.

## [0.10.4] - 2026-11-29

### Customer marketplace discovery
- إضافة قسمين إلى الصفحة الرئيسية لمساحة العميل لعرض الخدمات المنشورة ومقدمي الخدمات المستنتجين منها.
- تحميل بطاقات الاكتشاف من getPublishedServices في Firebase، مع إظهار السعر الابتدائي والمدينة والتصنيف عند توفرها.
- إضافة روابط مباشرة إلى تفاصيل الخدمة وصفحة استكشاف مقدمي الخدمات.
- إضافة عنصر مستقل في شريط التنقل الرسمي بعنوان «الخدمات ومقدمو الخدمات» يفتح صفحة الاستكشاف.
- إضافة تنسيقات متجاوبة لبطاقات الخدمات والمقدمين على الشاشات الصغيرة.

### Notes
- لا تظهر إلا الخدمات المنشورة والنشطة وفق استعلام Firebase الحالي.
- يتم تجميع مقدمي الخدمات من الخدمات المنشورة؛ الحسابات التي لم تنشر خدمة لا تظهر في هذا القسم.
- لا يتم عرض بيانات تقييم أو معلومات اتصال غير متوفرة في سجلات الخدمة.

## [0.10.3] - 2026-11-29

### Customer discovery and navigation
- إضافة روابط مباشرة من مساحة العميل إلى استكشاف الخدمات ومقدمي الخدمات.
- استبدال شريط الجوال ذي العناصر السبعة بشريط سفلي مخصص من خمسة عناصر: الرئيسية، الخدمات، مقدمو الخدمات كإجراء مركزي بارز، المفضلة، وحسابي.
- إضافة تبويب مستقل لاستعراض مقدمي الخدمات المستنتجين من الخدمات النشطة والمعتمدة المنشورة، مع المدينة وعدد الخدمات والتصنيفات.
- دعم فتح صفحة الاستكشاف مباشرة على تبويب الخدمات أو مقدمي الخدمات، مع إمكانية عرض خدمات مقدم محدد.
- الحفاظ على ربط المفضلة بحساب العميل عند استكشاف الخدمات.

### Data scope
- قائمة مقدمي الخدمات تُبنى من سجلات الخدمات المنشورة والنشطة في Firestore؛ لا تعرض حسابات مقدمي الخدمات التي لا تملك خدمة منشورة.
- لم تتم إضافة صفحة ملف مقدم خدمة مستقلة أو معلومات تواصل خاصة غير موجودة في سجلات الخدمات.

### Verification
- يلزم اجتياز ESLint وبناء Next.js قبل دمج التغيير.
- يلزم اختبار الاستكشاف والمفضلة على مشروع Firebase فعلي بعد نشر قواعد Firestore والفهارس المطلوبة.

## [0.10.2] - 2026-11-29

### Fixed
- إصلاح تعارض اسم متغير البحث في صفحة الاستكشاف مع دالة Firestore query، والذي تسبب في أخطاء TypeScript عند الاشتراك بتحديثات المفضلة.
- تأجيل تحديث مفضلة الزائر إلى microtask لتجنب تحديث الحالة المتزامن داخل useEffect وفق قواعد React Hooks.

### Verification
- تم تحديد هذه المشكلات من سجل GitHub Actions بعد تشغيل الفحوصات على الإصدار السابق.
- يلزم إعادة تشغيل ESLint وبناء Next.js والتحقق من نجاحهما قبل الدمج.

## [0.10.1] - 2026-11-29

### Fixed
- إصلاح أخطاء TypeScript في لوحة العميل الناتجة عن احتمال عدم تهيئة Firebase، مع تثبيت مراجع Auth وFirestore بعد التحقق من توفرها.
- تحويل شرط تاريخ المناسبة من قيمة غير معروفة إلى شرط منطقي صريح لتوافق JSX مع ReactNode.
- إكمال الاشتراك بحالة المصادقة في صفحة الاستكشاف، وتحميل مفضلة المستخدم المسجل من Firestore وتحديثها لحظياً.
- إزالة استيرادات غير مستخدمة كانت تظهر كتحذيرات أثناء فحص ESLint.

### Verification
- أظهر سجل CI السابق نجاح ESLint وفشل TypeScript أثناء بناء Next.js؛ أضيفت إصلاحات لهذه الأخطاء.
- يلزم انتظار إعادة تشغيل GitHub Actions للتحقق من نجاح بناء الإنتاج قبل الدمج.
- لا يتضمن هذا الإصلاح نشر قواعد Firebase أو اختبار اتصال حي بمشروع Firebase.

## [0.10.0] - 2026-11-29

### Customer portal
- إعادة تصميم مساحة العميل بهوية Saudi Events (Emerald & Champagne) مع تنقل موحد للشاشات الكبيرة والجوال.
- إضافة حالات تحميل وفراغ ورسائل أخطاء، وملخصات للطلبات النشطة والإشعارات والمفضلة.
- إضافة تحرير الاسم ورقم الهاتف والمدينة مع حفظها في ملف المستخدم في Firestore، مع إبقاء البريد الإلكتروني للقراءة فقط.
- عرض الطلبات والإشعارات وبلاغات الدعم من Firestore، وإتاحة تحديد الإشعارات كمقروءة.
- إضافة إدارة حذف عناصر السلة والمفضلة من الحساب.
- نقل العناصر المحفوظة سابقاً في localStorage إلى مجموعات حساب العميل في Firestore عند تسجيل الدخول، دون حذف النسخة المحلية.
- إضافة قواعد Firestore خاصة بمفضلة العميل وسلته تمنع القراءة أو الحذف من مستخدم آخر، وفهارس الاستعلام اللازمة.

### Deployment and verification
- يتطلب نشر تحديثات `firestore.rules` و`firestore.indexes.json` إلى مشروع Firebase المرتبط قبل تفعيل السلة والمفضلة وبلاغات الدعم بشكل سليم.
- لم يتم تنفيذ أو إثبات نشر قواعد Firebase من هذا التغيير.
- هذا التحديث لا يضيف بوابة دفع أو تدفق حجز/دفع مكتمل، ولا يحوّل نموذج طلب عرض السعر التجريبي في تفاصيل الخدمة إلى عملية طلب فعلية.
- يلزم تشغيل ESLint وNext.js build واختبار تدفقات Firebase الفعلية قبل اعتماد الإطلاق الإنتاجي.

## [0.9.4] - 2026-11-29

### Deployment
- إضافة `render.yaml` لنشر تطبيق Next.js كخدمة Render Node Web Service واحدة تشمل الواجهة ومسارات API.
- إضافة `RENDER_DEPLOYMENT.md` لتوثيق إعداد Blueprint ومتغيرات Firebase وخطوات التحقق بعد النشر.
- تحديث تعليمات Firebase وREADME وواجهة إدارة المشرفين لتشير إلى Render بدلاً من Vercel.
- استخدام `npm install` في أمر البناء لأن المستودع لا يحتوي حاليًا على ملف قفل npm.

### Notes
- لم يتم إنشاء خدمة Render أو تنفيذ Deploy من هذا التغيير.
- لم يتم دمج الفرع إلى `main`، ولم يتم تغيير مشروع Vercel.
- تجهيز الاستضافة لا يعني اكتمال ترحيل جميع وظائف المنصة إلى Firestore.

## [0.9.0] - 2026-11-29

### Added
- إضافة مساحة عمل للعميل بعد تسجيل الدخول تشمل الطلبات وتتبع حالاتها والسلة والمفضلة والإشعارات والإعدادات والدعم، مع تنقل سفلي للجوال وقائمة جانبية للشاشات الكبيرة.
- إضافة نموذج دعم للعميل ومقدم الخدمة مع إمكانية ربط البلاغ بمعرّف محادثة وإرفاق صورة اختيارية عبر Firebase Storage.
- إضافة واجهة إدارة المشرفين وإنشاء حسابات تشغيلية من خلال API خادمي يستخدم Firebase Admin SDK، مع السماح لحسابات admin_staff بالدخول إلى لوحة الإدارة.
- إضافة مسار إشعارات لمقدم الخدمة وتسجيل الخروج وروابط الدعم والتنقل السفلي.

### Security
- إضافة قواعد Firestore لبلاغات الدعم بحيث يقرأ المستخدم بلاغاته فقط، ويقرأ المشرفون البلاغات، ولا يغيّر الحالات إلا الإدارة.
- إضافة storage.rules لرفع صور البلاغات ضمن مسار خاص بالمستخدم وبحد أقصى 5 ميجابايت، وتقييد القراءة بصاحب الملف والإدارة.
- إنشاء حسابات المشرفين يتم عبر Firebase Admin SDK من الخادم ولا يتم منح دور إداري من المتصفح.

### Configuration required
- يتطلب إنشاء حسابات المشرفين إضافة FIREBASE_SERVICE_ACCOUNT_JSON كمتغير سري في Vercel لكل بيئة مطلوبة.
- يتطلب رفع صور الدعم نشر storage.rules إلى مشروع Firebase.
- يجب نشر firestore.rules وfirestore.indexes.json إلى Firebase قبل تفعيل إرسال البلاغات وقراءة مؤشرات التشغيل.

### Notes
- السلة والمفضلة الحالية تحفظان محلياً على الجهاز؛ ربطهما الدائم بحساب العميل لم يكتمل.
- إدارة بيانات مقدم الخدمة والطلبات لا تزال تتضمن أجزاء تجريبية في الشاشات القديمة، ولا تعتبر هذه التعديلات ترحيلاً كاملاً لكل عمليات المنصة إلى Firestore.
- لم يتم تأكيد نجاح البناء أو اختبار تدفق كامل على Firebase بعد.

### Added
- إنشاء مركز أداء إداري يقرأ مجموعات المستخدمين ومقدمي الخدمات والخدمات والطلبات وعروض الأسعار والمحادثات والاشتراكات والإشعارات وبلاغات الدعم من Firestore.
- إضافة تصفية زمنية ومؤشرات إجمالية ورسوم حركة زمنية وتوزيع حالات ومقارنة بين مجموعات البيانات باستخدام Recharts.
- إنشاء واجهة إدارية لمراجعة بلاغات الدعم وعرض تفاصيل البلاغ والرسائل والمرفقات المرتبطة بالمحادثة.
- إضافة روابط مركز الأداء والدعم إلى تنقل لوحة الإدارة وإزالة رابط قسم الصلاحيات من القائمة.

### Security and limitations
- تعتمد قراءة المؤشرات والبلاغات على قواعد Firestore وهوية المدير الحالية.
- تتطلب مجموعة supportTickets قواعد Firestore مخصصة قبل تفعيل استقبال البلاغات من حسابات المستخدمين.
- واجهة إدارة الحسابات الإدارية الإضافية ورفع مرفقات الدعم تتطلبان خدمة خلفية موثوقة وFirebase Storage Rules؛ لا يتم إنشاء حسابات إدارية بصلاحيات مرتفعة من المتصفح.
- مؤشرات الفترة الزمنية تستخدم تاريخ الإنشاء عند توفره؛ السجلات التي لا تحتوي تاريخاً ستظهر ضمن العد الإجمالي للفترة دون إدخالها في الرسم الزمني.
- لم يتم بعد إثبات نجاح البناء أو نشر المعاينة.

## [0.23.2] - 2026-12-02

### Changed
- تثبيت هيدر مساحة مقدم الخدمة وشريط التنقل في صفحات المساحة، بما فيها صندوق المحادثات وصفحة المحادثة المنفصلة.
- توحيد رأس مقدم الخدمة مع شعار الموقع الأصلي وإبقاء اختصار الإشعارات فقط في الهيدر.
- تحويل تنقل مقدم الخدمة على الشاشات الكبيرة إلى قائمة جانبية مستوحاة من لوحة الإدارة، مع الإبقاء على نمط التنقل السفلي في الهواتف.
- استبدال قائمة «المزيد» المنبثقة بصفحة مستقلة تعرض جميع أقسام مقدم الخدمة.
- إضافة المحادثات إلى مساحة العميل، وتجميع عناصر صفحة «المزيد» ضمن أقسام واضحة، مع وضع المحادثات تحت «التواصل والمتابعة».

### Notes
- فتح محادثة العميل يبدأ من طلب قائم؛ ويظل إنشاء المحادثة وإرسال الرسائل خاضعاً لتحقق الخادم من أطراف الطلب وصلاحيات الحساب.
- لم تتم إضافة تكاملات خارجية أو تغيير إعدادات Firebase أو بيانات الإنتاج.
- لم يتم دمج التغييرات إلى `main` ضمن هذا الطلب.

# سجل التغييرات

## [0.9.3] - 2026-11-29

### Fixed
- إعادة بناء تجاوب حاوية تصفية النتائج في صفحة الاستكشاف على سطح المكتب والتابلت والجوال.
- ضبط عرض عناصر التصفية والقوائم المنسدلة لمنع تجاوز عرض الشاشة أو انضغاط المحتوى.
- إبقاء خيارات التصنيف في شريط أفقي قابل للتمرير على الشاشات الصغيرة.
- توسيط محتويات Hero في الصفحة الرئيسية على الشاشات المكتبية، بما يشمل العنوان والوصف والبحث والتصنيفات.

### Firebase
- إضافة متغيرات إعداد Firebase Web App إلى مشروع Vercel الجديد لبيئات Production وPreview وDevelopment، باستخدام إعدادات مشروع Firebase المرتبط بالمشروع السابق.
- يلزم نشر جديد حتى تُضمّن متغيرات NEXT_PUBLIC_FIREBASE في حزمة Next.js.

### Verification
- تم تحديث `app/globals.css` على الفرع `main`.
- لم يتم بعد تأكيد اكتمال نشر الإصدار أو اختبار تسجيل الدخول على النطاق الجديد.

## [0.8.4] - 2026-11-29

### Changed
- جعل هيدر الموقع شبه شفاف مع تأثير ضبابي خفيف وحدود أكثر هدوءاً.
- تحديث هيدر لوحة الإدارة: زر القائمة في يمين الواجهة العربية، وهوية Saudi Events / Dashboard في الجهة المقابلة.
- نقل تبديل الوضع الفاتح والداكن وتسجيل الخروج إلى أسفل القائمة الجانبية، مع تصميم مستقل لكل إجراء ودعم القائمة المطوية.
- إضافة زخارف دائرية متدرجة في فوتر الموقع مستوحاة من حاوية «لكل مناسبة حكاية».
- الإبقاء على شريط تصنيفات الاستكشاف الأفقي القابل للتمرير على الشاشات الصغيرة.

### Notes
- لم يتم تغيير منطق المصادقة أو إجراء تسجيل الخروج؛ جرى نقل واجهته فقط.
- لم يتم تغيير مصدر بيانات التصفية أو سلوكها.

## [0.9.2] - 2026-11-29

### Improved
- تقوية التدرج الداكن فوق صورة Hero من الأعلى إلى الأسفل مع الحفاظ على وضوح العنوان ومربع البحث.
- توسيط عنوان قسم مقدمي الخدمات ورابط استكشف الجميع.
- توسيط أزرار تصنيفات مقدمي الخدمات وإبقاؤها في صف أفقي واحد، مع تمرير أفقي عند ضيق الشاشة بدلاً من انتقال الأزرار إلى صف جديد.
- تجميع خيارات التصنيف في صفحة استكشاف الخدمات داخل حاوية مخصصة؛ لتظهر أفقياً في صف واحد على الشاشات الصغيرة مع التوسيط والتمرير عند الحاجة.
- الحفاظ على وظائف روابط التصنيفات وسلوك التصفية الحالي دون تغيير منطق البيانات.

### Verification
- تم تعديل `app/page.tsx` و`app/explore/explore-client.tsx` و`app/globals.css` ورفع التغييرات إلى `main`.
- ينتظر التحقق من بناء Vercel بعد الالتزامات.

## [0.9.2] - 2026-11-29

### Improved
- تقوية التدرج الداكن فوق صورة Hero من الأعلى إلى الأسفل مع الحفاظ على وضوح العنوان ومربع البحث.
- توسيط عنوان قسم مقدمي الخدمات ورابط استكشف الجميع.
- توسيط أزرار تصنيفات مقدمي الخدمات وإبقاؤها في صف أفقي واحد، مع تمرير أفقي عند ضيق الشاشة بدلاً من انتقال الأزرار إلى صف جديد.
- تحويل خيارات تصنيف صفحة استكشاف الخدمات على الشاشات الصغيرة إلى أزرار أفقية متناسقة ومتمركزة، مع تمرير أفقي على الشاشات الأضيق.
- الحفاظ على وظائف روابط التصنيفات وسلوك التصفية الحالي دون تغيير منطق البيانات.

### Verification
- تم تعديل `app/page.tsx` و`app/globals.css` ورفع التغييرات إلى `main`.
- ينتظر التحقق من بناء Vercel بعد الالتزامات.

## [0.9.2] - 2026-11-29

### Updated
- تعزيز التدرج الداكن أعلى صورة Hero بتدرج رأسي يحسن وضوح العنوان مع إبقاء الصورة ظاهرة.
- توسيط أزرار تصنيفات مقدمي الخدمات في الصفحة الرئيسية ومنع التفافها إلى أسطر متعددة؛ عند ضيق العرض تبقى في صف واحد مع تمرير أفقي سلس.
- إعادة تنظيم أزرار تصنيف صفحة استكشاف الخدمات في شبكة متوازنة على الشاشات الواسعة وصف أفقي قابل للتمرير على الهواتف.
- إضافة اسم فئة واضح لمجموعة تصنيفات الاستكشاف حتى تستهدفها قواعد CSS دون التأثير على بقية مجموعات التصفية.

### Verification
- تم تعديل CSS ومكون تصفية الاستكشاف ورفع التغييرات إلى main.
- بانتظار اكتمال نشر Vercel للتحقق من ظهور التعديلات على النطاق الإنتاجي.

## [0.9.1] - 2026-11-29

### Fixed
- إصلاح اختفاء تنسيقات الصفحة الرئيسية بإضافة قواعد CSS لجميع أصناف `se-*` المستخدمة في `app/page.tsx`.
- استعادة تخطيط الواجهة الرئيسية: مساحة البطل والبحث، شبكة التصنيفات، بطاقات مقدمي الخدمات، قسم أنواع المناسبات، خطوات الاستخدام، ودعوة الانضمام.
- إضافة أحجام ومسافات وهوامش وحشوات وألوان وحدود وظلال وحالات تفاعل واضحة.
- إضافة نقاط تجاوب للشاشات اللوحية والهواتف مع تحويل البحث والبطاقات والشبكات إلى تخطيطات مناسبة للأحجام الصغيرة.
- الإبقاء على ألوان وهوية Saudi Events الحالية دون تعديل وظائف الصفحة أو منطق Firebase.

### Root Cause
- كانت `app/layout.tsx` تستورد `app/globals.css` بشكل صحيح، لكن ملف CSS لم يتضمن أي محددات للأصناف `se-*` التي تستخدمها الصفحة الرئيسية؛ لذلك ظهرت عناصر المحتوى دون تنسيق بينما بقي الهيدر ظاهراً بسبب أصنافه المنفصلة.

### Verification
- تم التحقق من وجود جميع أصناف الصفحة الرئيسية في المصدر، وإضافة قواعد CSS لها.
- يلزم التحقق من نتيجة بناء ونشر Vercel بعد هذا الالتزام قبل إعلان اكتمال الإصلاح إنتاجياً.

## [0.9.1] - 2026-11-29

### Changed
- إعادة تصميم الصفحة الرئيسية بهوية Saudi Events وفق اتجاه Luxury Minimal والألوان الزمردية والشامبانيا والعاجية.
- تحديث شريط التنقل والتذييل والعنوان والوصف وبيانات Open Graph إلى اسم Saudi Events.
- إضافة قسم Hero بصورة خلفية ومحرك بحث يمرر عبارة البحث والمدينة ونوع المناسبة إلى صفحة الاستكشاف.
- تنظيم التصنيفات في بطاقات مرئية، وإضافة عرض مختلط لمقدمي الخدمات من تخصصات مختلفة مع توضيح أن بيانات العرض أمثلة.
- إضافة أقسام أنواع المناسبات، خطوات الاستخدام، ودعوة الانضمام كمقدم خدمة.
- تحسين تخطيط الصفحة للشاشات الصغيرة والمتوسطة والكبيرة مع مراعاة RTL وتقليل الحركة عند تفضيل المستخدم ذلك.

### Notes
- صور الصفحة تستخدم روابط صور خارجية من Unsplash.
- بيانات مقدمي الخدمات والأسعار في قسم العرض أمثلة توضيحية وليست سجلات حقيقية أو مزودين معتمدين.
- لم يتم تغيير إعدادات Firebase أو قواعد Firestore أو مسارات الحسابات ولوحات الإدارة.
- لم يتم التحقق من نجاح نشر Vercel أو اجتياز build في هذه العملية.

## [0.9.0] - 2026-11-29

### Added
- ربط تسجيل العميل عبر Firebase Authentication وإنشاء ملفه في Firestore.
- إضافة صفحة حساب العميل على المسار `/account` للتسجيل وتسجيل الدخول والتحقق من نوع الحساب.
- ربط تسجيل مقدم الخدمة بإنشاء حساب Firebase Authentication وإرسال طلب انضمام في `providerApplications/{uid}` مع ملف مستخدم بدور `provider_pending`.
- إضافة طبقة بيانات أولية في `app/lib/firebase/marketplace.ts` لإنشاء طلبات مقدمي الخدمات والخدمات وقراءة الخدمات المنشورة.
- ربط صفحة استكشاف الخدمات بقراءة الخدمات المعتمدة المنشورة من Firestore بدلاً من قائمة الخدمات التجريبية.
- ربط إرسال الخدمة من نموذج مقدم الخدمة بعملية كتابة Firestore، مع حالة `pending` ومنع نشرها قبل الاعتماد.

### Security
- السماح بإنشاء ملف مستخدم بدور `provider_pending` فقط ضمن كتابة ذرية تتضمن طلب انضمام مطابقاً في `providerApplications`.
- إضافة الحقول الوصفية اللازمة لمخطط طلب الانضمام وقائمة سماح محددة لحقول إنشاء الخدمة.
- إبقاء اعتماد مقدم الخدمة ونشر الخدمة تحت صلاحية الإدارة.

### Limitations
- لم يتم ربط وحدات لوحة الإدارة أو الطلبات أو عروض الأسعار أو المحادثات أو الاشتراكات أو الإشعارات بعد؛ ما زالت هذه الوحدات بحاجة إلى ترحيل منفصل من بيانات العرض المحلية.
- لا يتم رفع الوثائق أو الصور؛ Firebase Storage غير مستخدم ولم يتم تغيير إعدادات الفوترة.
- لا بد من نشر قواعد Firestore المحدثة إلى مشروع Firebase قبل نجاح تسجيل مقدم الخدمة.
- لا تزال لوحة مقدم الخدمة تحتاج إلى استكمال جلب الخدمات السابقة والتحقق من جلسة الحساب في كل مساراتها.
- لم يتم اعتماد هذا الإصدار إنتاجياً قبل نجاح CI واختبار Firebase فعلياً.

# سجل التغييرات

## [0.8.3] - 2026-11-29

### Fixed
- إصلاح تهيئة بيانات العرض في لوحة مقدم الخدمة بتأجيل قراءة localStorage إلى ما بعد أول تصيير، مع تنظيف المؤقت عند إزالة المكوّن.
- إزالة توجيه ESLint غير المستخدم الذي كان يخفي موضع المخالفة بدلاً من حلها.
- التحقق من أن تسلسل `\
` المتبقي في لوحة الإدارة مستخدم داخل تصدير CSV كسطر جديد، وليس فاصل أسطر مكسوراً في مصدر TSX.

### Verification
- سجل CI السابق أكد نجاح `next build` وTypeScript على commit `996edacd`، مع فشل ESLint بسبب تهيئة الحالة في لوحة مقدم الخدمة.
- أُضيف إصلاح ESLint في commit `db070153`؛ نتيجة التشغيل الجديد مطلوبة قبل إعلان اجتياز CI.
- أخطاء Vercel على commits أقدم لا تثبت فشل المصدر الحالي؛ يجب إعادة بناء commit الإصلاح والتحقق من سجلات المشروعين.

## [0.8.2] - 2026-11-29

### Added
- توحيد البحث والتصفية حسب الحالة في جميع أقسام الإدارة: مقدمو الخدمات، العملاء، التصنيفات، الاشتراكات، الطلبات، المحتوى، الإشعارات، الأدوار، وسجل التدقيق.
- إضافة بحث فوري متعدد الحقول يشمل الاسم والمعرّف والمدينة والتصنيف وبيانات التواصل بحسب الصفحة.
- عرض عدد النتائج المطابقة مع تحديث الجداول مباشرة عند تغيير البحث أو الحالة.
- تحسين حالات التركيز ولوحة المفاتيح وتباين عناصر الجداول في الوضع الداكن.
- توحيد البحث والتصفية في أقسام التصنيفات والمحتوى والإشعارات والأدوار وسجل التدقيق، إلى جانب الأقسام الأربعة الأساسية.
- توحيد تنسيق حقول النماذج ولوحات الإضافة والتجاوب مع الهواتف.

### Notes
- البحث والتصفية يعملان على بيانات العرض المحلية الحالية؛ لا يمثلان استعلامات Firestore ولا يضيفان اتصالاً بقاعدة البيانات.
- لا تزال بيانات الصفحات تجريبية ومحفوظة محلياً في المتصفح.
- أضيف سير عمل GitHub Actions لتشغيل ESLint وبناء Next.js عند الدفع إلى main أو فتح Pull Request. لم يتوفر تأكيد نتيجة التشغيل ضمن أدوات الاتصال الحالية.


## [0.8.1] - 2026-11-29

### Changed
- إعادة تنسيق بطاقات مؤشرات لوحة الإدارة واللوحات والجداول باستخدام أنماط مستوحاة من لوحة ARZAQ، مع الحفاظ على ألوان وهوية مناسبات.
- تحسين التباين والحركة وحالات التحويم في البطاقات والروابط، وإضافة تنسيقات مكافئة للوضع الداكن والشاشات الصغيرة.

### Notes
- التغيير بصري في لوحة النظرة العامة؛ لم يتم توصيل المؤشرات أو بيانات الجداول بمصدر بيانات حي في هذا الإصدار.
- لم يتم نقل مكونات ARZAQ مباشرة؛ تمت مواءمة الأنماط مع بنية Next.js الحالية.


## [0.8.0] - 2026-11-29

### Changed
- تحديث هيكل لوحة الإدارة بالاستفادة من نمط التنقل في مستودع ARZAQ: قائمة جانبية قابلة للطي على الشاشات الكبيرة ودرج جانبي للأجهزة المحمولة.
- إضافة زر تبديل الوضع الفاتح/الداكن إلى شريط الإدارة مع إبقاء لوحة الألوان الأصلية لمنصة مناسبات (الأخضر الزمردي والشامبانيا).
- تحسين حالات التنقل النشط وإمكانية الوصول إلى أزرار فتح وإغلاق القائمة.
- الإبقاء على مسارات لوحة مناسبات ومكونات بياناتها وسلوك تسجيل الخروج عبر Firebase دون نقل منطق وظائف ARZAQ.

### Notes
- ARZAQ مشروع وظائف مستقل مبني بـ React وVite، وليس مكتبة مكونات قابلة للتركيب مباشرة داخل Next.js؛ تم اعتماد أنماط الواجهة والسلوك فقط وتكييفها.
- بيانات لوحة الإدارة ما زالت تجريبية ومحلية كما هو موثق أدناه؛ لم يتم ربطها بـ Firestore في هذا التحديث.
- يلزم التحقق من البناء والنشر الفعلي قبل اعتبار التحديث جاهزاً للإنتاج.

# سجل التغييرات

## [0.7.0] - 2026-11-29

### Added
- إضافة صفحة تسجيل دخول إدارية على المسار `/admin/login` باستخدام Firebase Authentication بالبريد الإلكتروني وكلمة المرور.
- التحقق بعد تسجيل الدخول من مستند `users/{uid}` في Firestore، واشتراط `role: "admin"` و`active: true`.
- حماية مسارات لوحة الإدارة عبر مكوّن تحقق يعيد المستخدم غير المسجل أو غير المصرح له إلى صفحة الدخول.
- إضافة إجراء تسجيل خروج ينهي جلسة Firebase Authentication من لوحة الإدارة.
- إضافة رسائل توضيحية لحالات نقص إعداد Firebase أو عدم امتلاك الحساب لصلاحية الإدارة.

### Security
- لا تُمنح صلاحية الإدارة اعتماداً على البريد الإلكتروني؛ المرجع هو سجل المستخدم في Firestore.
- تبقى قواعد Firestore هي طبقة الحماية الفعلية للبيانات، ولا يُعد إخفاء واجهة الإدارة بديلاً عنها.

### Notes
- لم يتم تشغيل lint أو build أو اختبار تسجيل الدخول على نشر فعلي في هذه الخطوة.
- يجب إضافة متغيرات `NEXT_PUBLIC_FIREBASE_*` إلى بيئة Vercel وإعادة النشر قبل تجربة صفحة الدخول على الموقع المنشور.
- وحدات الإدارة ما زالت تستخدم بيانات تجريبية و`localStorage`؛ لم يتم ترحيلها إلى Firestore بعد.
- يجب تغيير كلمة مرور حساب المدير التي سبق مشاركتها في المحادثة، وعدم إعادة استخدامها.

# سجل التغييرات

## [0.6.1] - 2026-11-29

### Security
- تشديد قواعد Firestore لمنع تعديل أدوار المستخدمين وحالات تفعيلهم من العميل.
- تقييد حقول تعديل ملفات مقدمي الخدمات والخدمات والطلبات وعروض الأسعار والمحادثات.
- اشتراط أن يكون مقدم الخدمة معتمداً قبل إنشاء طلب جديد.
- حصر إنشاء الرسائل بأحد أطراف المحادثة والتحقق من المرسل ونوع الرسالة.
- منع إنشاء سجلات التدقيق من تطبيق المتصفح؛ يجب أن تنشأ من خادم موثوق.
- تقييد حقول إنشاء طلبات الانضمام والطلبات وعروض الأسعار والتقييمات.
- الإبقاء على الرفض الافتراضي لأي مجموعة غير معرفة.

### Notes
- هذه قواعد أساس أكثر تشدداً وليست اعتماداً إنتاجياً نهائياً.
- لم يتم نشر القواعد أو اختبارها عبر Firebase Emulator؛ يجب اختبارها قبل استقبال مستخدمين حقيقيين.
- واجهات السوق ولوحات التحكم ما زالت تستخدم بيانات العرض وlocalStorage، ولم يتم ربطها بهذه القواعد بعد.
- يجب أن تتطابق أسماء الحقول في عمليات الكتابة والاستعلامات مع المخطط الموثق في FIREBASE_SETUP.md.

## [0.6.0] - 2026-11-29

### Added
- إضافة اعتماد Firebase Web SDK باستخدام تهيئة عميل واحدة قابلة لإعادة الاستخدام.
- قراءة إعدادات Firebase من متغيرات البيئة العامة بدلاً من تضمينها في ملفات المصدر.
- إضافة `.env.example` لتوضيح متغيرات إعداد تطبيق الويب.
- إضافة `firebase.json` لربط إعدادات Firestore بقواعد الحماية والفهارس.
- إضافة قواعد Firestore أولية للمستخدمين ومقدمي الخدمات والخدمات والطلبات وعروض الأسعار والاشتراكات والمحادثات والتقييمات والإشعارات والمحتوى وسجل الإدارة.
- إضافة تعريفات الفهارس المركبة المطلوبة للاستعلامات الأساسية.
- إضافة دليل إعداد Firebase وتفعيل البريد وكلمة المرور وإنشاء Firestore وتهيئة أول مدير.

### Security
- منع المستخدم من تعيين دور المدير من خلال إنشاء أو تحديث ملفه الشخصي.
- جعل الوصول الافتراضي للمجموعات غير المعرفة مرفوضاً.
- قصر إدارة التصنيفات والاشتراكات والبنرات وسجل الإدارة على المدير.

### Notes
- تمت إضافة أساس الاتصال والقواعد فقط؛ لم يتم بعد ترحيل الشاشات الحالية من بيانات العرض و`localStorage` إلى Firestore.
- لم يتم نشر قواعد Firestore إلى مشروع Firebase؛ يلزم تنفيذ خطوات `FIREBASE_SETUP.md` بحساب مالك المشروع.
- لم يتم تفعيل Authentication أو إنشاء قاعدة Firestore أو إنشاء حساب مدير من داخل ChatGPT.
- لم يتم تشغيل Firebase Emulator أو اختبارات lint/build، ولم يتم النشر.
- رفع الملفات غير مفعّل؛ لا يتم استخدام Firebase Storage في هذا الأساس.

يتم تسجيل التغييرات المهمة في هذا الملف بترتيب زمني عكسي، مع فصل التغييرات حسب الإصدار. عمليات إنشاء الملفات وتحديثها موثقة أيضاً في سجل GitHub كـ commits مستقلة.

## [0.5.0] - 2026-11-29

### Added
- إنشاء لوحة الإدارة المركزية على المسارات `/admin` و`/admin/dashboard`.
- إضافة مؤشرات عامة لعدد مقدمي الخدمات والعملاء والطلبات والتصنيفات والاشتراكات المعلقة.
- إنشاء صفحة مراجعة مقدمي الخدمات مع البحث والاعتماد والرفض وإعادة الطلب للمراجعة.
- إنشاء صفحة إدارة العملاء وتغيير حالة الحساب.
- إنشاء إدارة التصنيفات الرئيسية والفرعية مع دعم اختيار تصنيف أب من أي مستوى وتفعيل/إيقاف التصنيف.
- إنشاء صفحة إدارة الاشتراكات ومتابعة نوع الحساب والمدة والحالة، مع توحيد المزايا والصلاحيات.
- إنشاء صفحة إدارة الطلبات وتحديث الحالات وتصدير بيانات الطلبات التجريبية إلى CSV.
- إنشاء صفحة إدارة البنرات والمحتوى الترويجي مع حفظ المسودات والنشر التجريبي.
- إنشاء صفحة إدارة الإشعارات وإنشاء الإشعارات وتغيير حالاتها محلياً.
- إنشاء صفحة الأدوار والصلاحيات مع أدوار وصفية قابلة للإضافة والتفعيل والتعطيل.
- إنشاء سجل تدقيق محلي لعمليات لوحة الإدارة.
- إضافة تخزين محلي لبيانات لوحة الإدارة عبر `localStorage`.
- إضافة واجهة متجاوبة للوحة الإدارة مع قوائم جانبية وجداول ونماذج وحالاتها.

### Changed
- تحديث README لتوثيق مسارات واجهة مقدم الخدمة وحدود النموذج التجريبي.
- تحديث هذا السجل لتوثيق إصدار لوحة الإدارة.
- استيراد أنواع React صراحة في مكون مساحة العمل لتجنب الاعتماد على React namespace العام.

### Notes
- لا توجد مصادقة إدارية أو فرض صلاحيات أو قاعدة بيانات أو تحقق قانوني من الوثائق.
- إجراءات الاعتماد والرفض وتفعيل الاشتراك ونشر المحتوى والإشعارات محاكاة محلية فقط.
- بيانات العملاء ومقدمي الخدمات والطلبات والاشتراكات تجريبية وليست سجلات حقيقية.
- سجل التدقيق محفوظ في متصفح العرض ويمكن تغييره؛ لا يعد سجلاً أمنياً.
- لم يتم تشغيل `npm install` أو `npm run lint` أو `npm run build` في بيئة تنفيذ فعلية، ولم يتم نشر المشروع.

## [0.4.0] - 2026-11-29

### Added
- إنشاء مساحة عمل موحدة لواجهات مقدم الخدمة ومكون مشترك يعرض المحتوى حسب المسار.
- إنشاء مسار تسجيل مقدم الخدمة `/provider/register` مع اختيار فرد مستقل أو شركة/مؤسسة.
- إضافة حقول التسجيل وبيانات النشاط والمدينة والوثائق المناسبة لنوع الحساب.
- إضافة اختيار تصنيفات متعددة لحساب مقدم الخدمة الواحد.
- إنشاء لوحة مقدم الخدمة `/provider/dashboard` مع مؤشرات الخدمات والطلبات وحالة المراجعة وإجراءات سريعة.
- إنشاء صفحة إدارة الخدمات والمنتجات `/provider/services`.
- إنشاء صفحة إضافة خدمة أو منتج `/provider/services/new` مع اختيار التصنيف والمدينة ونوع العنصر.
- إضافة طرق تسعير متعددة لكل عنصر ووحدات قياس تشمل الفرد والكيلو والقطعة والساعة واليوم والمتر والطاولة والباقة والطلب المخصص.
- إضافة حقول الحد الأدنى والأعلى للكمية ومدة التنفيذ والخيارات الإضافية.
- إنشاء صفحة الطلبات `/provider/requests` مع حالات قابلة للتغيير داخل النموذج.
- إنشاء صفحة الاشتراك `/provider/subscription` بخياري شهري وسنوي مع توحيد المزايا والصلاحيات.
- إضافة تخزين محلي عبر `localStorage` للخدمات والطلبات التي ينشئها المستخدم في واجهة مقدم الخدمة.
- إضافة أنماط CSS متجاوبة للوحة مقدم الخدمة ونماذجها والجداول وحالاتها.
- ربط زر تسجيل مقدم الخدمة في رأس الموقع بمسار التسجيل الجديد.

### Changed
- تحديث README لتوثيق مسارات واجهة مقدم الخدمة وقواعد نموذج العمل وحدود المحاكاة.
- تحديث هذا السجل لتوثيق إصدار لوحة مقدم الخدمة.
- استيراد أنواع React صراحة في مكون مساحة العمل لتجنب الاعتماد على React namespace العام.

### Notes
- التسجيل وحفظ بيانات النشاط غير متصلين بخادم؛ رسالة الإرسال توضيح تجريبي فقط.
- اختيار الوثائق والصور لا يرفع الملفات إلى تخزين سحابي.
- لا توجد مصادقة أو قاعدة بيانات أو مراجعة إدارية فعلية أو نشر للخدمات.
- حالات الطلبات وتحديد الاشتراك محاكاة محلية، ولا يوجد دفع أو إشعارات أو مراسلات حقيقية.
- بيانات البداية تجريبية ويمكن تعديلها في واجهة النموذج.
- لم يتم تشغيل `npm install` أو `npm run lint` أو `npm run build` في بيئة تنفيذ فعلية.

## [0.3.0] - 2026-11-28

### Added
- إنشاء صفحة استكشاف الخدمات على المسار `/explore`.
- إضافة بحث فوري بالاسم ومقدم الخدمة والتصنيف والمدينة والكلمات الوصفية.
- إضافة تصفية حسب التصنيف والمدينة والسعر الابتدائي.
- إضافة ترتيب النتائج حسب التقييم والسعر.
- إضافة بطاقات خدمات تتضمن مقدم الخدمة والمدينة والتقييم والسعر الابتدائي.
- إنشاء صفحات تفاصيل مستقلة للخدمات على المسار `/services/[slug]`.
- إضافة خيارات تسعير متعددة تدعم الفرد والباقة والقطعة والساعة واليوم والمتر والطلب المخصص.
- إضافة التحكم بالكمية وحساب الإجمالي التقديري.
- إضافة نموذج تجريبي لطلب عرض السعر مع توضيح أنه لا يرسل أو يخزن البيانات.
- إضافة ست خدمات تجريبية موزعة على ستة تصنيفات وأربع مدن سعودية.
- تطوير الصفحة الرئيسية لتتضمن روابط الاستكشاف وخدمات مقترحة وخطوات الاستخدام.

### Changed
- توسيع ملف CSS لدعم صفحات الاستكشاف وتفاصيل الخدمة والطلب التجريبي.
- توحيد استخدام المكونات المشتركة في الصفحة الرئيسية وصفحات السوق.
- ضبط روابط التنقل المشتركة لتعمل من الصفحة الرئيسية والصفحات الداخلية.

### Notes
- أسماء مقدمي الخدمات والأسعار والتقييمات والبيانات المعروضة تجريبية وليست عروضاً تجارية حقيقية.
- المفضلة والبحث والتصفية وحساب الأسعار تعمل داخل الواجهة فقط ولا تحفظ بيانات المستخدم.
- نموذج طلب عرض السعر محاكاة محلية ولا ينشئ حجزاً أو يرسل رسالة إلى مقدم الخدمة.
- لا يوجد ربط بقاعدة بيانات أو مصادقة أو بوابة دفع أو محادثات فعلية.

## [0.2.0] - 2026-11-28

### Added
- إنشاء ملف مركزي لمتغيرات التصميم يشمل الألوان والمسافات والزوايا والظلال.
- إضافة مكونات واجهة مشتركة: Container وButtonLink وSectionHeading وEyebrow وCategoryCard.
- إنشاء مكوني الرأس والتذييل المشتركين للموقع.
- توثيق الهوية البصرية وقواعد الاستخدام في DESIGN_SYSTEM.md.
- إضافة أنماط أساسية للتركيز وإمكانية الوصول والاستجابة للشاشات المختلفة.

### Changed
- إعادة تنظيم CSS ليرتكز على متغيرات التصميم.
- إعادة بناء الصفحة الرئيسية لاستخدام المكونات المشتركة بدلاً من تكرار markup.
- تحسين بيانات الصفحة الوصفية وOpen Graph باللغة العربية.
- إزالة عنوان النطاق التجريبي غير المعتمد من إعدادات metadata.

## [0.1.0] - 2026-11-28

### Added
- تأسيس مشروع Next.js باستخدام App Router وTypeScript.
- إعداد إعدادات TypeScript وNext.js وESLint.
- إضافة تخطيط عربي باتجاه RTL وبيانات وصفية أساسية.
- اعتماد الهوية البصرية المبدئية Emerald & Champagne.
- إنشاء واجهة رئيسية أولية تعرض فكرة المنصة والتصنيفات الرئيسية.
- إضافة ملف README يشرح التشغيل والنطاق الحالي.
- إضافة ملف .gitignore للملفات المحلية والمولدة.

### Notes
- هذه واجهة تأسيسية للنموذج الأولي وليست نسخة إنتاجية.
- لم يتم ربط قاعدة بيانات أو خدمات دفع أو مصادقة أو رسائل أو حجوزات فعلية.
# سجل التغييرات

## [Unreleased] - 2026-12-02

### Fixed
- توحيد قراءة طلبات مقدم الخدمة باستخدام `providerUid` والتحقق من الملكية في قواعد Firestore، مع إضافة فهرس الطلبات المرتبطة بالمقدم.
- معالجة حالات فشل مستمعات Firestore في مساحة مقدم الخدمة برسائل واضحة بدلاً من ترك أخطاء الصلاحيات دون معالجة.
- تحسين تحميل صفحة تحليلات النشاط وإعادة المحاولة وحالات التحميل والبيانات الفارغة.
- إضافة اختبارات لقواعد قراءة الطلبات وتحديث الملف التجاري ونشر الملف العام المنقح مع منع تسريب حقول الاتصال الخاصة.

### Changed
- تحسين نماذج الملف التجاري والطلبات وعروض الأسعار، والبحث وفلاتر الخدمات وأزرار الإجراءات.
- توحيد تنسيق الحقول والجداول والأزرار والاستجابة للأجهزة الصغيرة في صفحات مقدم الخدمة.
- توضيح رسالة تعذر التحميل عند رصد خطأ صلاحيات.

## Provider portfolio and public profile

- Added a sanitized public provider profile document and customer-facing provider profile route with public business details, published services, published products, and portfolio media.
- Extended provider portfolio uploads to support JPG, PNG, WebP images and MP4/WebM videos up to 50 MB, with browser-side validation limiting video duration to 30 seconds.
- Kept phone numbers, email addresses, commercial-registration data, and private provider documents out of public profile data.
- Updated Firebase Firestore and Storage rules narrowly for sanitized public profiles and public portfolio media; provider uploads remain owner-only.
- Added a provider route error boundary with retry and dashboard recovery actions, plus responsive workspace typography and spacing improvements.

## [0.24.23] - 2026-12-02

### Fixed and Improved
- Complete the provider dashboard snapshot with product counts, active published-product counts, and direct links to service, product, and business-profile management.
- Validate provider business-profile phone numbers, email addresses, website URLs, and social links before saving; reset stale form data on account changes and redirect signed-out users to provider login.
- Prevent business-profile edits from racing the initial Firestore snapshot: the editable form now appears only after the owner-scoped profile data has hydrated.
- Fix account-settings phone validation, allow active pending-provider accounts to update their own permitted settings, and avoid displaying stale account data while a new session loads.
- Preserve a valid `providerPaused` boolean when editing legacy products, preserve each product's pause state, reject duplicate provider SKUs, cap variants at 50, and prevent variant prices from reaching zero or below.
- Clear provider dashboard, service, and product state when the authenticated account changes; validate the provider role and active state before displaying the provider workspace.

### Regression Coverage
- Add Firestore rules tests for legacy product updates that initialize a missing pause flag.
- Add Firestore rules tests confirming pending providers can update allowed personal settings without changing their account role.
- Add a Firebase Emulator-backed provider E2E flow covering dashboard metrics, business-profile updates, service editing, legacy-product editing, account phone validation, and mobile bottom navigation.
- Extend isolated E2E seed data with an approved/verified provider, a managed service, and a legacy product without the pause field.

### Security and Boundaries
- No Firestore or Storage security rules were changed.
- No provider/customer records, roles, approvals, verification states, or existing IDs were migrated or rewritten.
- Product/service publishing and approval remain administrator-controlled.
- No production deployment, merge to `main`, or external integration was performed.

### Validation
- GitHub Actions run [#46805854472](https://github.com/WWW-Alhnani-COM/Saudi-Events-Marketplace/actions/runs/46805854472) passed for code commit `7c2d89591c79aed11b0f90220dea9c9bbc8c3e9a`.
- Booking lifecycle tests passed; Firestore security rules tests passed (33 tests); ESLint completed with 0 errors and 9 warnings; production build passed; all 13 Playwright E2E tests passed, including the new provider workspace journey.

## [0.24.22] - 2026-12-02

### Fixed
- Initialize provider account-settings loading from Firebase client availability and keep authentication-driven state updates inside the auth-state subscription callback, removing the React set-state-in-effect lint error without changing access checks or account behavior.
- Include the authenticated UID in the business-profile snapshot effect dependencies so the ownership check always uses the current signed-in account.
- Remove the unused providerId state from service management; service ownership and verification checks remain unchanged.

### Validation
- Re-run the CI workflow for booking lifecycle tests, Firestore rules tests, E2E checks, ESLint, and the production build.
- No Firestore/Storage rules, user records, provider records, roles, permissions, deployment targets, or production resources are changed.

## [0.24.21] - 2026-12-02

### Improved
- Harden provider business-profile loading by preferring the active approved provider record, confirming document ownership before hydrating the editor, and validating website/social links.
- Normalize service-area and business-category entries to avoid duplicate values while preserving the existing provider document and verification fields.
- Add search and matching-result counts to provider service management across service names, descriptions, cities, and pricing labels.
- Add product catalog search across title, SKU, category, and description, plus a low-stock indicator for published, active products.
- Improve account-settings loading feedback and validate phone input before saving the existing owner-editable user fields.

### Security and boundaries
- Keep Firestore security rules and Storage permissions unchanged; provider ownership, verification, moderation, and administrator controls remain authoritative.
- Preserve provider IDs, owner UIDs, approval/verification state, service/product publication state, existing records, and current account role.
- Do not introduce payment, messaging, or other external integrations.

### Validation
- GitHub Actions and Render development deployment are pending for this change set.
- No production deployment or merge to main was performed.

## [0.24.20] - 2026-12-02

### Fixed
- Replace effect-driven clock state updates in provider analytics, quotations, and subscriptions with a shared external-clock subscription pattern.
- Keep time-dependent filtering and expiry reminders current without triggering React set-state-in-effect lint violations.

### Validation
- Automated validation is pending for this change set.

## [0.24.19] - 2026-12-02

### Improved
- Add selectable all-time, 30-day, 90-day, and 12-month filters to provider analytics.
- Add completion and cancellation/rejection rates plus average completed-order value for the selected period.
- Keep financial analytics explicitly limited to amounts recorded on completed orders; they are not payout balances or confirmed collections.

## [0.24.18] - 2026-12-02

### Fixed
- Move current-time reads in provider quotation expiry and subscription reminders into component effects to keep render calculations pure and satisfy ESLint React purity rules.

## [0.24.17] - 2026-12-02

### Improved
- Add search across provider orders by order ID, customer, event, city, and venue.
- Add status filtering to the provider requests workspace and show the matching result count.
- Preserve the existing order status transition controls, quotation actions, and customer messaging actions.

## [0.24.16] - 2026-12-02

### Improved
- Add quotation status summaries and filtering across sent, accepted, rejected, revision-requested, and expired offers.
- Detect expired sent quotations from their recorded validity date without mutating customer or order records.
- Show quotation terms, validity dates, and customer revision notes in the provider's quotation history.

### Boundaries
- Quotation expiry is a display-side status derived from the stored validity date; no automatic order cancellation or payment action is performed.

## [0.24.15] - 2026-12-02

### Improved
- Add searchable, newest-first provider finance ledger entries and status filtering for demo payout requests.
- Display payout and ledger timestamps, and clarify that available demo balance is revalidated transactionally by the server.
- Add subscription status filtering and an expiry reminder for active plans approaching or passing their recorded end date.
- Provide a direct support route for subscription renewal review without initiating payment or automatic renewal.

### Boundaries
- Finance remains a demo ledger; no real payout, payment collection, or bank integration is enabled.
- Subscription plan selection, pricing, activation, and renewal remain subject to manual administration.

## [0.24.14] - 2026-12-02

### Improved
- Expand the provider CRM with customer-level order history, repeat-customer indicators, and status-based filtering.
- Add direct phone and email actions using contact details already present in provider-readable orders.
- Keep the customer directory scoped to the authenticated provider's own approved business and its readable order records.

### Boundaries
- No unrestricted customer directory access or new customer personal-data collection is introduced.
- Customer history is derived from existing provider order records; no external CRM or messaging integration is enabled.

## [0.24.13] - 2026-12-02

### Improved
- Replace the raw JSON service-pricing editor with structured fields for option name, billing unit, price, and note.
- Preserve existing pricing option records while supporting add/remove actions and a 30-option limit.
- Validate every pricing option before saving service changes.

### Validation
- GitHub quality, Firestore security rules, booking lifecycle, production build, and phase-2 end-to-end checks passed for the release batch.
- Render development deployment completed successfully; the Next.js server reported Ready.

## [0.24.12] - 2026-12-02

### Improved
- Add previous/next month navigation to the provider availability calendar.
- Validate time slots before saving a day or applying a date range, rejecting invalid intervals and overlapping slots.

### Validation
- GitHub quality, Firestore security rules, booking lifecycle, production build, and phase-2 end-to-end checks passed.
- Render development deployment completed successfully; the Next.js server reported Ready.

## [0.24.11] - 2026-12-02

### Fixed
- Replace the notification listener's write-once mutable cleanup variable with a constant unsubscribe function.
- Start the Firestore notification subscription synchronously within the effect so cleanup is registered reliably even when preference loading is still pending.

### Validation
- The prior quality workflow identified one ESLint error (`prefer-const`) in the provider notifications page; the fix is committed for a fresh quality run.
- Booking lifecycle unit tests, Firestore security rules tests, and the production Next.js build had passed on the preceding commit.

## [0.24.10] - 2026-12-02

### Added
- Add a separate product image gallery with up to eight JPG, PNG, or WebP images, including per-image removal while editing.
- Preserve compatibility with products that only have the legacy primary image fields.
- Extend provider-owned product Firestore field allowlists to accept gallery metadata without changing server-controlled publication state.

### Validation
- Changes committed to the isolated provider-workspace development branch.
- Render auto-deploy triggered; verify build and Firebase Storage/Firestore behavior before treating the gallery as production-ready.

## [0.24.9] - 2026-12-02

### Added
- Add a provider support-request history showing request category, status, creation time, and replies from the administration team.
- Keep provider support requests separate from formal complaints and preserve the existing participant-scoped support-ticket reply access.

### Validation
- Isolated Render deployment triggered for the provider support history update.
- Confirm Firestore support-ticket queries and reply visibility in the development environment after deployment.

## [0.24.8] - 2026-12-02

### Added
- Add review status filters for provider review management.
- Allow providers to edit an existing reply to an approved review while preserving the existing Firestore owner and field-level restrictions.
- Keep review replies limited to the existing 1,000-character validation and approved reviews only.

### Validation
- Development deployment triggered for the review management update.
- Runtime review-reply behavior and role-based access remain to be verified against the development Firebase project.

## [0.24.7] - 2026-12-02

### Fixed
- Correct the provider subscription history Firestore listener syntax identified by the isolated Render build.
- Persist the selected support-request category instead of silently submitting every request under the same category.
- Retain the existing complaint submission API validation and server-side ownership checks.

### Validation
- The first build exposed a syntax error in the subscription history component; a correction was committed.
- A new isolated development build is running for the correction, followed by the queued support-category fix.
- No production deployment or merge to main was performed.

## [0.24.6] - 2026-12-02

### Added
- Add a dedicated provider subscription history page showing recorded plans, periods, amounts, and statuses.
- Add a clear support path for subscription and renewal requests; plan pricing and activation remain controlled by administrators.
- Apply saved in-app notification display preferences to the provider inbox without claiming to suppress server-side notification creation.

### Updated
- Add independent service gallery uploads and removal from the visible gallery, with an eight-image limit.
- Keep subscription, finance, and payment states explicitly manual/demo until an approved payment integration is connected.

### Validation
- Latest Render development deployment and Firebase Rules emulator validation are pending.
- Firebase Firestore and Storage rules must be deployed separately before the newly added client-side permissions are effective.

## [0.24.5] - 2026-12-02

### Added
- Complete business portfolio image uploads with per-file type and size validation and an eight-image limit.
- Add independent service gallery image management, retaining separate service and product workspaces.
- Add provider-controlled in-app notification preferences for orders, messages, quotations, reviews, and platform notices.

### Security
- Restrict provider portfolio and service gallery uploads to the authenticated owner, supported image formats, and a 5 MB per-file limit.
- Permit account owners to update only their notification preference field in addition to the existing profile fields.

### Validation
- Render production build on the isolated development service is pending after the latest changes.
- Firestore and Storage rules require deployment to the Firebase project before these new upload and preference permissions become active.

## [0.24.5] - 2026-12-02

### Added
- Replace the basic provider services table with a dedicated service-management workspace, keeping it separate from the products workspace.
- Add service editing for title, description, city, duration, quantity limits, service areas, and pricing options.
- Add provider-controlled pause/reactivation for published services without allowing providers to change moderation status.
- Add Firestore rules and tests ensuring only the owning verified provider can pause a published service while publication remains administrator-controlled.

### Boundaries
- Existing service creation flow remains at `/provider/services/new`.
- Provider edits do not grant permission to publish or approve services.
- Published services cannot be deleted directly by providers.

### Validation
- Development build and Firestore emulator tests are pending confirmation.

## [0.24.4] - 2026-12-02

### Added
- Add image and document attachments to conversations for JPG, PNG, WebP, PDF, TXT, and DOCX files up to 10 MB.
- Add participant-scoped Storage access for conversation attachments and server-side validation of attachment ownership, metadata, and size.
- Add provider account settings for display name, phone, and city, plus Firebase password-reset email and current-device sign-out actions.
- Add a monthly availability calendar and bulk date-range schedule application with partial-save reporting.

### Security and boundaries
- Conversation attachment access is restricted to authenticated conversation participants; message writes remain server-mediated.
- Account settings update only fields already permitted by the user's own Firestore record rules.
- Password reset uses Firebase's email flow; no passwords are displayed or stored by the page.
- Bulk availability applies the selected schedule to explicit dates and is not represented as a permanent recurring rule.

### Validation
- Development build and attachment/storage access checks are pending confirmation.

## [0.24.3] - 2026-12-02

### Added
- Add a dedicated detailed quotation builder for provider orders, supporting multiple line items, descriptions, quantities, unit prices, discounts, notes, and validity dates.
- Extend the authenticated quotation API to calculate itemized subtotals and totals server-side while retaining compatibility with existing total-only quotation submissions.
- Add a provider quotation history view and navigation entry.

### Security and boundaries
- Quotation creation remains server-side and verifies provider ownership, active status, approval, verification, and order eligibility.
- The API recalculates line totals and discount amounts instead of trusting a client-supplied final total.
- No payment collection or external document delivery is introduced.

### Validation
- Render build and quotation API regression checks are pending.

## [0.24.2] - 2026-12-02

### Added
- Add an editable business profile workspace for business contact details, service areas, website, social links, categories, description, and logo.
- Add a provider analytics page with order trends, status distribution, event-type breakdown, and summary indicators derived from provider-owned order records.
- Expose business profile and analytics sections in provider navigation.

### Security and boundaries
- Business profile edits use the existing provider ownership rules and do not alter verification, approval, or account status.
- Analytics use only orders readable by the authenticated provider. Financial totals are explicitly labeled as order-record totals, not settled balances.
- No external integrations or payment processing are enabled.

### Validation
- Render development build and emulator rule tests are pending confirmation.

## [0.24.1] - 2026-12-02

### Added
- Add a provider customer workspace that derives a searchable customer directory from the provider's own order records.
- Add a provider reviews workspace with review statistics, moderation status visibility, and replies to approved reviews.
- Extend provider navigation with dedicated Customers and Reviews sections.
- Permit a provider to read reviews belonging to their own provider profile and reply only to approved reviews, without changing ratings or moderation status.
- Add a composite Firestore index for provider review history and security-rule tests for review ownership and reply restrictions.

### Boundaries
- Customer contact details are shown only when already present in orders readable by that provider; no unrestricted user directory access is added.
- Providers cannot create, approve, reject, or edit customer ratings.
- Replies are internal platform data; no external messaging integration is enabled.

### Validation
- Firestore emulator tests and the Render development build are pending confirmation.

## [0.24.0] - 2026-12-02

### Added
- Add a dedicated provider products workspace at `/provider/products`, separate from bookable service management.
- Add product creation and editing with SKU, category, price, inventory quantity, variant options, and optional product image uploads.
- Add provider-side product status filtering, pausing/reactivation for published products, and deletion of unpublished products.
- Add owner-scoped Firestore rules for provider products; public reads are limited to active published products not paused by the provider.
- Add a composite Firestore index for provider product listings and Storage upload restrictions for product images.
- Add rule tests for product ownership, inventory updates, provider pausing, public visibility, and deletion boundaries.

### Security and boundaries
- Providers cannot self-publish products or alter moderation status; product publication remains administrator-controlled.
- Published products cannot be deleted directly by providers; they can be paused pending administrator action.
- Product creation and image upload require an approved and verified provider account.
- No payment, checkout, external inventory, or third-party integration is activated.

### Validation
- Firebase configuration deploy status is tracked separately from the branch changes.
- Product rules tests and application build are pending execution in the development environment.

## [0.23.8] - 2026-12-02

### Fixed
- Move the administration sign-out action from the top bar into the persistent sidebar footer, alongside the administrator account and homepage link.
- Reuse the dedicated sidebar logout styling and retain Firebase sign-out followed by navigation to `/admin/login`.

### Validation and boundaries
- This is a placement-only correction; no authentication flow, Firestore data, security rules, payment integrations, or external services are changed.

## [0.23.7] - 2026-12-02

### Improved
- Rename the customer More-page support shortcut to “المساعدة والشكاوى” while retaining its existing support workflow.
- Add a prominent sign-out action beneath the public marketplace homepage link in the customer More page; it uses the existing Firebase session logout flow.
- Add a persistent sign-out action to the administration top bar, ending the Firebase session and returning to the admin login page.

### Validation and boundaries
- No Firestore records, Firebase security rules, payment integrations, or external services are changed.
- GitHub Actions validation will run on the dedicated feature branch; production deployment will be reported separately.

## [0.23.6] - 2026-12-02

### Improved
- Expand the provider More-page marketplace-home action into a full-width card for clear, easy access while preserving the authenticated session.
- Add a dedicated full-width sign-out action directly beneath the homepage action, with a clear visual distinction and safe error feedback.

### Validation
- GitHub Actions checks will run on the feature branch; deployment and visual verification will be reported separately.

## [0.23.5] - 2026-12-02

### Fixed
- Scope the customer payments end-to-end heading assertion to the page main content and its level-two heading, avoiding a strict-mode collision with the matching header title.

### Validation
- GitHub Actions E2E rerun is triggered by this commit; final status will be reported after the workflow completes.

## [0.23.4] - 2026-12-02

### Improved
- Restore a consistent customer account header and mobile bottom navigation on the payments and invoices page.
- Replace customer favorites and notifications glyphs with accessible outline icons and clearer count badges.
- Refresh service-category and event-type discovery cards with clearer hierarchy, responsive grids, and compact mobile layouts.
- Prevent the provider More-page marketplace-home link from overflowing narrow mobile cards.

### Validation and boundaries
- Payment records and notices remain demo-only; no payment gateway or external integration was added.
- No production Firebase records, security rules, storage settings, or external integrations were changed.
- Responsive styles cover desktop, tablet, and narrow mobile breakpoints; visual browser verification is pending CI and manual review.

## [0.23.2] - 2026-12-02

## [0.23.3] - 2026-12-02

### Fixed
- Restore provider workspace header and navigation on complaints/disputes and finance pages.
- Normalize demo withdrawal fields and button sizing in the provider workspace.
- Improve the availability checkbox hit target and native checked-state interaction.
- Replace customer bottom-navigation and More-page glyphs with monochrome outline SVG icons.
- Add public marketplace homepage links to customer and provider More pages.
- Route the homepage account identity control to the authenticated user's primary workspace based on the active Firestore role, preserving the current session.
- Align the public header brand lockup with the provider workspace and constrain horizontal overflow across responsive workspace layouts.

### Notes
- No external integrations, payment services, messaging providers, storage services, production Firebase records, or security rules were changed.
- The deferred Phase 5 scope remains excluded.


### Improved — Responsive provider and customer workspaces
- Rework provider navigation into an administration-style desktop sidebar and retain the five-item mobile bottom navigation.
- Keep the provider workspace header sticky across routes, reuse the exact SAUDI EVENTS wordmark and mark from the public site header, and reduce the header actions to the notifications shortcut.
- Replace provider More popovers with a dedicated all-sections page and expose the same navigation shell on standalone provider pages and the provider conversation inbox.
- Preserve provider navigation and header chrome when opening a conversation route as a provider.
- Add a customer conversations section to the customer workspace More page; customers can open a conversation for one of their existing orders through the authenticated conversation API.
- Keep the customer mobile bottom navigation unchanged and place conversations in the More sections alongside orders and account communication tools.

### Validation and boundaries
- Pending GitHub Actions validation on this feature branch.
- Conversation access continues to use the existing authenticated API and participant authorization checks.
- No production records, Firestore rules, external integrations, storage settings, or deployment settings changed.
- No Phase 5 work is included.

## [0.23.1] - 2026-12-01

### Improved — Provider workspace visual consistency
- Replace the provider mobile navigation's repeated bullet with monochrome inline SVG icons and align its five-item interaction pattern with the customer workspace.
- Add a compact More menu for provider sections that do not fit in the primary mobile navigation.
- Apply consistent provider button, form-field, card, table, spacing, and mobile sizing rules using the existing design tokens.
- Bring provider availability, notifications, and support pages into a shared provider header and mobile navigation shell so those routes no longer appear detached from the workspace.
- Preserve provider-specific routes, labels, workflows, and authorization logic.

### Validation and boundaries
- Pending CI validation on this branch.
- No production records, Firebase rules, external integrations, storage settings, or deployment settings changed.
- This is a UI-only change; it does not implement Phase 5.

## [0.22.0] - 2026-12-01

### Added — Phase 4 workspace integration
- Add direct provider workspace access to availability management and the internal demo financial ledger from the shared top navigation.
- Rebalance the provider mobile navigation around the primary daily workflows: dashboard, requests, availability, demo finance, messages, and support.
- Add an account-security action in the customer profile settings to request a Firebase Authentication password-reset email without exposing or changing the password in the app.
- Add an administration dashboard shortcut hub for customer/provider directories, review moderation, support disputes, demo finance, and staff permissions.

### Safety and boundaries
- Password recovery uses the already-configured Firebase Authentication flow; the app does not receive or store the user's password.
- Financial views and payout actions remain demo-only; no payment, bank, or transfer integration is introduced.
- No production records, external provider integrations, file storage configuration, or deployment settings are changed.

### Validation
- Pending GitHub Actions validation on the dedicated phase-four branch.
- No production user data was created or modified.

## [0.21.2] - 2026-12-01

### Fixed
- Route provider payout-request audit events to the finance-only audit collection so the full lifecycle is visible to authorized finance administrators without exposing it through the general admin audit log.
- Add end-to-end finance coverage for the provider payout audit lifecycle and verify the audit record count.

### Validation
- GitHub Actions CI run [46714600795](https://github.com/WWW-Alhnani-COM/Saudi-Events-Marketplace/actions/runs/46714600795) passed on the feature branch.
- Booking lifecycle unit tests: 9 passed.
- Firestore Rules tests: 25 passed.
- Playwright E2E against isolated Firebase emulators: 12 passed, including booking/communication and new finance scenarios.
- ESLint and Next.js production build/TypeScript: passed.
- No production data was created or modified. Firestore production rules and Render deployment remain pending PR approval and merge.

## [0.21.1] - 2026-12-01

### Improved — Financial workflows and operational readiness
- Reconcile completed orders in pages of 100 using a persisted cursor, with idempotent per-order transactions and a commission-rate snapshot retained across the full multi-page run.
- Use the accepted quotation total as the financial gross amount when a completed order references a valid accepted quotation; otherwise use the sum of the order item totals.
- Add a separate finance audit collection and restrict its read access to administrators with `finance.manage` or full administrator privileges.
- Limit administrative finance listings to the latest 300 records per collection and expose the first 500 completed orders as a dashboard indicator.
- Require providers to be approved, active, and verified before reading their demo financial ledger or submitting payout requests.
- Add security-rule coverage for finance audit-log access and unauthorized writes.
- Document the operational readiness review, deferred validation plan, and the full demo-finance boundaries.

### Clarifications
- The reconciliation process is multi-request and paginated; it is not a single-request bulk operation.
- Approved demo payout requests remain reserved in the demo balance to prevent duplicate withdrawal requests; approval does not indicate a real transfer.
- The financial dashboard is an internal accounting simulation. Its totals are limited to the latest records returned by the API and are not statutory financial statements.

### Validation
- No test, lint, build, emulator, browser, or production data operation was run while implementation was being assembled, as requested. The complete validation pass is now the next step.

## [0.21.0] - 2026-11-30

### Added — Operational and demo financial workflows
- Add a dedicated admin finance workspace to configure the platform commission rate, reconcile completed orders into an internal ledger, create draft demo invoices, and review demo payout requests.
- Add provider financial history with a calculated demo balance and a server-validated payout-request workflow.
- Add administrator-only demo expense recording and summary indicators for gross order volume, commission revenue, expenses, and net commission after expenses.
- Add a dedicated finance.manage staff permission, enforced by both the finance API and Firestore Rules.
- Add customer invoice and financial-history page, clearly separating internal records from actual payment collection.
- Add server-only APIs for finance configuration, ledger reconciliation, invoice listing, payout requests, and administrative payout decisions.
- Generate one idempotent financial ledger entry and one draft demo invoice per eligible completed order; skip orders with missing amount or ownership data.
- Add audit records for financial reconciliation and keep payout decisions explicitly demo-only.

### Security
- Keep financial entries, invoices, payout requests, and finance settings read-only to browser clients; all financial writes go through authenticated server APIs.
- Restrict customer/provider financial reads to records owned by the authenticated account; the primary administrator and staff with finance.manage retain administrative access.
- Validate commission percentage and payout amount on the server, and prevent provider payout requests from exceeding the unreserved demo balance.

### Demo and compliance boundaries
- No payment gateway, bank, wallet, tax authority, or external service is connected.
- Invoice records are internal draft documents, not tax invoices, payment receipts, or proof of settlement.
- Payout requests and approvals are internal workflow statuses only; no real money is transferred.
- Commission rate is intentionally unset until configured by an administrator; reconciliation is blocked until then.
- Completed orders are reconciled in a single reconciliation request to stay within Firestore batch-write limits.

### Validation
- Per user instruction, no tests, lint, build, emulator run, or production smoke checks have been executed during implementation. All validation is deferred until the complete implementation is assembled.

## [0.20.1] - 2026-11-30

### Changed
- فصل نشر قواعد Firestore وفهارسه عن Firebase Storage حتى لا يمنع عدم تهيئة Storage نشر إعدادات قاعدة البيانات.
- أصبح GitHub Actions ينشر `firestore:rules` و`firestore:indexes` فقط، مع إظهار إشعار واضح بأن نشر Storage مؤجل خلال الإصدار التجريبي.
- إزالة اشتراط وجود ملف `storage.rules` من فحوص هذا المسار، مع الإبقاء على إعدادات وقواعد Storage في المستودع دون تعديل.

### Safety
- لا تتم تهيئة Firebase Storage أو إنشاء bucket أو نشر قواعد Storage ضمن هذا المسار.
- لا يتم توسيع صلاحيات Firestore أو Storage؛ يستخدم النشر اعتماد حساب الخدمة الحالي.

### Validation
- التحقق الآلي من وجود ملفات إعداد Firestore وتطابق مساراتها في `firebase.json` قبل النشر.
- يجب أن ينجح GitHub Actions بعد الدمج لتأكيد نشر قواعد Firestore وفهارسه فعلياً.

## [0.20.0] - 2026-11-30

### Added
- إنشاء محادثة داخلية مرتبطة بكل طلب، مع صندوق محادثات للعميل ومقدم الخدمة وسجل رسائل مرتب زمنياً.
- نقل إنشاء المحادثات والرسائل إلى APIs خادمية تتحقق من هوية المستخدم وملكية الطلب وأطراف المحادثة واعتماد مقدم الخدمة.
- إنشاء إشعارات داخلية تلقائية للرسائل وتغييرات حالات الطلب وعروض الأسعار والردود عليها والتقييمات.
- إضافة عداد الرسائل غير المقروءة وحالة قراءة المحادثة، مع إمكانية تحديد الإشعارات كمقروءة.
- إضافة صفحة تقييمات العميل بعد إتمام الطلب فقط، مع تقييم واحد لكل طلب وحالة انتظار مراجعة الإدارة.
- إضافة مساحة إدارية لاعتماد التقييم أو رفضه، وتحديث متوسط التقييم وعدد التقييمات للمقدم والخدمة عند الاعتماد.
- إضافة صفحات الشكاوى والنزاعات للعميل ومقدم الخدمة، مع ربط اختياري بطلب محدد وسجل متابعة الحالة داخل لوحة الإدارة.
- إضافة ردود إدارية على الشكاوى والبلاغات، مع عرض الردود لصاحب البلاغ في مساحتي العميل ومقدم الخدمة.
- إضافة سجل أحداث إداري لكل رد أو تغيير حالة، مع حفظ هوية المشرف ووقت الإجراء والحالة السابقة والجديدة.
- إرسال إشعار داخلي لصاحب البلاغ عند الرد أو تحديث الحالة، ونقل إجراءات الإدارة إلى API خادمي.

### Security
- منع الكتابة المباشرة من المتصفح إلى المحادثات ورسائلها والإشعارات والتقييمات وعروض الأسعار؛ تمر عمليات الإنشاء والتغيير عبر APIs تتحقق من رموز Firebase ID والأدوار والملكية.
- حصر قراءة المحادثات ورسائلها على أطراف المحادثة والإدارة، وحصر قراءة الإشعارات على المستلم والإدارة.
- قصر قراءة ردود البلاغات على صاحب البلاغ والإدارة، وسجل الأحداث على الإدارة، ومنع تعديل البلاغات مباشرة من المتصفح.
- منع إرسال تقييم قبل إتمام الطلب، ومنع تكرار التقييم للطلب نفسه باستخدام معرّف الطلب كسجل تقييم ثابت.
- إضافة اختبارات قواعد Firestore لمحاولات إنشاء تقييمات وإشعارات ومحادثات وعروض أسعار مباشرة من العميل.

### Limitations
- المراسلات في هذه المرحلة نصية داخل المنصة؛ لم يتم تفعيل إرسال SMS أو WhatsApp أو البريد أو أي خدمة خارجية.
- الشكاوى والتقييمات إجراءات داخلية؛ لا يوجد ربط بجهات حكومية أو بوابات دفع.
- اعتماد التقييم إداري قبل ظهوره للعموم، ولا يُنشر التقييم المرفوض.

### Validation
- إضافة اختبارات لقواعد الوصول إلى ردود البلاغات وسجل الأحداث ومنع التعديل المباشر.
- تشغيل اختبارات Firestore Rules وESLint وبناء Next.js عبر GitHub Actions على الفرع المستقل.

## [0.19.11] - 2026-11-30

### Changed
- السماح للإدارة باعتماد مقدم الخدمة تجريبياً حتى عند عدم رفع وثائق، مع تأكيد صريح قبل التنفيذ.
- تمييز الاعتماد التجريبي عن التحقق الحكومي، وإظهار تنبيه بأن السجل التجاري والهوية لم يتم التحقق منهما عبر الجهات الرسمية.
- إبقاء حالة الوثائق «لم تُرفع» عند اعتماد حساب بلا مستندات، وعدم وصفها بأنها معتمدة.
- إرسال إشعار لمقدم الخدمة يوضح أن الاعتماد تجريبي ولا يمثل تحققاً رسمياً.

### Safety
- لم تتم إضافة أي تكامل حكومي أو خارجي، ولم يتم تعديل بيانات Firebase الإنتاجية أو نشر قواعد Firebase.

## [0.19.10] - 2026-11-30

### Fixed
- توحيد مدة سجل أقفال الحجز مع مدة الحجز المجمعة المحسوبة من جميع الخدمات المختلفة.

### Admin
- إضافة اختيار صريح لصلاحية إدارة الطلبات عند إنشاء حساب مشرف التشغيل، وحفظها خادمياً ضمن قائمة صلاحيات مسموحة.

## [0.19.9] - 2026-11-30

### Security
- فرض تحقق خادمي صارم من تعريفات حقول تخصيص الخدمات وقيمها، بما يشمل تفرد المعرفات والأنواع والخيارات والحدود.
- تقييد إدارة الطلبات لموظفي الإدارة بصلاحية صريحة `orders.manage` بدلاً من منح جميع حسابات admin_staff صلاحية عامة.
- اشتراط بقاء سجل الحجز وجميع أقفاله نشطة ومتطابقة قبل قبول عرض السعر وتأكيد الموعد.

### Fixed
- توحيد الحد الأعلى للكمية في الطلب المباشر والسلة إلى 1000.
- حساب مدة حجز السلة بجمع مدد الخدمات المختلفة لدى مقدم الخدمة، مع عدم مضاعفة مدة الخدمة عند اختيار أكثر من بند تسعير للخدمة نفسها.

### Tests
- إضافة اختبارات لتعريفات التخصيص وقيمها ومدد الحجوزات المجمعة.

## [0.19.8] - 2026-11-30

### Fixed
- السماح بإضافة أكثر من خيار تسعير للخدمة نفسها في السلة، ثم تجميعها ضمن الطلب نفسه لمقدم الخدمة بدلاً من رفض السلة بسبب تكرار معرّف الخدمة.
- توضيح أن قبول عرض السعر إجراء داخلي ولا يعني تنفيذ دفع إلكتروني أو تحصيل أموال.

## [0.19.7] - 2026-11-30

### Security
- جعل إنشاء الطلبات وتغيير حالاتها وحذفها عبر Firestore من المتصفح مرفوضاً؛ جميعها تمر عبر APIs الخادمية التي تحدث سجلات الحجز والأقفال في المعاملة نفسها.
- نقل تحديث حالات الطلب من لوحة الإدارة إلى API الخادمي، وتقييد خيارات الحالات وفق دورة الطلب.
- تحديث اختبارات قواعد Firestore لمنع الإنشاء أو تغيير الحالة مباشرة من العميل ومقدم الخدمة.

## [0.19.6] - 2026-11-30

### Fixed
- توحيد إدخال اسم العميل وحفظه في الطلبات المباشرة وطلبات إتمام السلة.
- إخفاء إجراءات قبول أو رفض أو تعديل العروض التي أصبح طلبها مغلقاً أو انتقل إلى حالة غير قابلة للتفاوض.

## [0.19.5] - 2026-11-30

### Added
- حفظ أسماء حقول التخصيص مع قيمها داخل عناصر الطلب وعرضها بأسمائها الواضحة للعميل ومقدم الخدمة.
- حفظ اسم العميل المدخل في نموذج طلب الخدمة المباشر.
- إتمام قبول عرض السعر بمعاملة واحدة تحدّث حالة العرض والطلب والحجز وأقفال الموعد.

### Fixed
- تطبيق دورة انتقال حالات الطلب ومنع القفز بين الحالات، مع إظهار خيارات الحالة المسموحة فقط لمقدم الخدمة.
- رفض التواريخ غير الصحيحة تقويمياً، وتوحيد إنشاء أقفال الفترات الزمنية.
- اشتراط إعداد مقدم الخدمة لفترة توافر فعلية قبل قبول الحجز، والتحقق من وقوع مدة الخدمة كاملة داخلها.
- تحميل توافر مقدم الخدمة بعد استعادة جلسة الدخول، واستخدام التاريخ المحلي في شاشة إدارة المواعيد.

### Tests
- إضافة 6 اختبارات وحدات للتواريخ والأوقات وأقفال المواعيد وانتقالات الحالات.
- إضافة الاختبارات الجديدة إلى مسار CI بجانب Firestore Rules وESLint وبناء الإنتاج.

## [0.19.4] - 2026-11-30

### Fixed
- عدم السماح بإنشاء حجز قبل أن يحدد مقدم الخدمة توافر اليوم وفترة زمنية واحدة على الأقل.
- التحقق من وقوع مدة الحجز كاملة داخل إحدى فترات التوافر؛ اليوم المتاح دون فترات زمنية محددة لا يقبل حجوزات.

## [0.19.3] - 2026-11-30

### Fixed
- منع الرد على عروض الأسعار القديمة بعد انتقال الطلب إلى حالة لا تسمح بالتفاوض.
- منع إنشاء عروض أسعار جديدة على طلبات أُغلقت أو انتقلت إلى مرحلة التنفيذ.
- الحفاظ على تاريخ إنشاء سجل التوافر عند تحديثه وعدم استبداله بتاريخ تحديث جديد.

## [0.19.2] - 2026-11-30

### Fixed
- قبول عرض السعر من العميل أصبح معاملة خادمية ذرية تحدّث العرض والطلب وسجل الحجز وأقفال الموعد معاً.
- رفض العرض وطلب تعديله يمران عبر API يتحقق من ملكية العميل وحالة العرض والطلب.
- منع تحديث قبول/رفض عرض السعر مباشرة من المتصفح، مع إبقاء طلب التعديل محدوداً بقواعد Firestore.
- جعل وقت المناسبة إلزامياً في نموذج طلب عرض السعر وحفظ اسم العميل الذي أدخله ضمن الطلب.

### Validation
- إضافة اختبارات تمنع قبول أو رفض عروض الأسعار مباشرة من العميل عبر Firestore Rules.

## [0.19.1] - 2026-11-30

### Fixed
- توحيد التحقق من صحة تاريخ المناسبة فعلياً (بما في ذلك أيام الشهر والسنة الكبيسة) في الطلبات والحجوزات والتوافر.
- توحيد توليد أقفال المواعيد ذات الفواصل الخمس دقائق في مساري الطلب المباشر وإتمام السلة.
- تطبيق انتقالات حالات الطلب وفق دورة واضحة تمنع القفز من طلب جديد إلى مكتمل أو تعديل الطلب بعد إغلاقه.
- إعادة التحقق من جميع حقول السلة المؤثرة في إنشاء الطلب داخل معاملة Firestore لمنع الاعتماد على بيانات قديمة أثناء الإرسال.
- إصلاح تحميل ملف مقدم الخدمة في شاشة التوافر بعد استعادة جلسة Firebase Auth، واستخدام التاريخ المحلي بدلاً من UTC.

### Tests
- إضافة اختبارات وحدات للتواريخ والأوقات وأقفال الحجوزات وانتقالات حالات الطلب، وتشغيلها ضمن CI.

## [0.19.0] - 2026-11-30

### Added
- تحويل السلة إلى طلبات فعلية داخلية، مع تقسيم العناصر تلقائياً حسب مقدم الخدمة وإنشاء طلب مستقل لكل مقدم ضمن معاملة Firestore ذرية.
- التحقق الخادمي من نشر الخدمة واعتماد مقدمها وخيارات التسعير والكمية والتوافر قبل إرسال الطلبات، ثم حذف عناصر السلة بعد نجاح إنشاء جميع الطلبات فقط.
- إضافة نموذج موحد لبيانات المناسبة عند إتمام السلة، مع عرض تنبيه صريح بأن العملية لا تتضمن دفعاً إلكترونياً.
- إضافة مسار لطلب تعديل عرض السعر من العميل، وعرض طلبات التعديل لمقدم الخدمة لمتابعتها وإرسال عرض جديد.
- تمكين مقدم الخدمة من تعريف حقول تخصيص لكل خدمة عبر محرر مرئي (نص، رقم، قائمة خيارات، نعم/لا)، وعرض الحقول للعميل والتحقق من قيمها خادمياً قبل إنشاء الطلب.
- إضافة مدة حجز بالدقائق لكل خدمة، مع التحقق من المدة الكاملة ضمن نافذة توافر مقدم الخدمة.
- حفظ قيم التخصيص ضمن عناصر الطلبات المرسلة من السلة أو من صفحة تفاصيل الخدمة.

### Security
- توسيع قواعد Firestore بالحد الأدنى اللازم لحقول تخصيص الخدمات والسلة، مع إبقاء ملكية عناصر السلة محصورة بالعميل.
- التحقق من طلبات التخصيص وخياراتها وحدود الأرقام والاختيارات المسموح بها على الخادم، وعدم اعتماد السعر أو هوية مقدم الخدمة من بيانات السلة.

### Limitations
- الطلبات والعروض والحجوزات إجراءات تشغيلية داخلية تجريبية؛ لا توجد بوابة دفع أو تكامل خارجي أو تحصيل أموال.
- إعادة التسعير تتم بإرسال عرض جديد من مقدم الخدمة بعد ظهور طلب التعديل؛ لا توجد محادثة تفاوض لحظية أو محرر بنود متقدم ضمن هذه الدفعة.
- تعتمد أقفال المواعيد على فواصل زمنية بخطوة خمس دقائق، ولذلك قد تمنع موعداً متجاوراً بفارق أقل من خمس دقائق كإجراء تحفظي.
- طلبات السلة الكبيرة جداً التي تتجاوز حد عمليات Firestore الآمن يجب تقسيمها إلى دفعات أصغر.

### Validation
- تشغيل اختبارات Firestore Emulator وESLint وبناء Next.js عبر GitHub Actions قبل الدمج.
- لم يتم نشر قواعد Firebase أو تعديل بيانات الإنتاج أو النشر على Render ضمن هذا الفرع.

## [0.18.0] - 2026-11-30

### Added
- إضافة API لإدارة توافر مقدم الخدمة حسب التاريخ والفترات الزمنية، مع التحقق من ملكية الحساب وتوثيقه ومنع تداخل الفترات.
- اشتراط تاريخ ووقت صالحين للطلبات والتحقق من توافر اليوم والوقت قبل إنشاء الحجز.
- إنشاء سجل حجز ذري لكل مقدم خدمة وموعد لمنع تعارض الحجوزات عبر خدمات مقدم الخدمة.
- إضافة API موحد لتغيير حالة الطلب ومزامنة حالة سجل الموعد عند الإلغاء أو الرفض أو تحديث الطلب.

### Security
- إبقاء سجلات التوافر والحجوزات محكومة بالرفض الافتراضي في Firestore، وكتابتها من خادم موثوق فقط.
- إضافة اختبارات تمنع تزوير حجوزات المواعيد وتعديل سجلات التوافر مباشرة من المتصفح.

### Limitations
- هذه دفعة تأسيسية للمرحلة الأولى؛ تحويل السلة إلى طلبات مجمعة متعددة المزودين، واستكمال إدارة العروض وتخصيصات الخدمات ستُنجز في بقية المرحلة.
- لا توجد أي بوابة دفع أو خدمة خارجية مفعلة.

### Validation
- تشغيل اختبارات Firestore Emulator وESLint وبناء Next.js مطلوب عبر CI قبل الدمج.
- لم يتم تعديل بيانات الإنتاج أو نشر قواعد Firebase ضمن هذا الفرع.

## [0.17.0] - 2026-11-30

### Added
- استبدال خيار «حسابي» في شريط التنقل السفلي للعميل بخيار «المزيد»، وإضافة صفحة تجمع جميع أقسام مساحة العميل الحالية في بطاقات انتقال واضحة.
- إضافة قسم «المدفوعات والفواتير» بصفته صفحة معلومات تجريبية، مع توضيح صريح أن بوابات الدفع الإلكتروني المعتمدة غير مرتبطة وأن الدفع الحقيقي غير متاح.
- إضافة تنبيه موحد قابل لإعادة الاستخدام للتكاملات الخارجية، يوضح اسم الخدمة المطلوبة وأن الربط سيُنفذ بعد انتهاء مرحلة التجربة.
- توضيح أن التكاملات المستقبلية المحتملة تشمل بوابات الدفع، والرسائل وواتساب والإشعارات الفورية، والخرائط، وخدمات التحقق الحكومي والتجاري.

### Changed
- إبقاء جميع أقسام العميل وبياناتها الحالية متاحة من صفحة «المزيد» دون حذف وظائف القائمة الجانبية.

### Safety and integration policy
- لا تتم إضافة أو تفعيل أي بوابة دفع أو مزود تكامل خارجي ضمن هذا التحديث.
- لا يتم إرسال طلبات دفع أو بيانات إلى أي مزود خارجي، ولا يتم اعتبار المبالغ التقديرية مدفوعات فعلية.
- يجب استخدام تنبيه التكامل التجريبي وذكر اسم الخدمة المحددة في أي واجهة مستقبلية تعتمد على خدمة خارجية.

### Validation
- سيتم تشغيل ESLint واختبارات قواعد Firestore وبناء Next.js عبر GitHub Actions قبل الدمج.
- لم يتم تعديل بيانات الإنتاج أو إعدادات Firebase أو متغيرات Render.

## [0.16.1] - 2026-11-30

### Changed
- استبدال تبويب «المفضلة» في شريط التنقل السفلي بمساحة العميل بتبويب «السلة»، وربطه بقسم السلة الحالي مع إظهار عدد عناصرها.
- الإبقاء على المفضلة متاحة من القائمة الجانبية واختصار القلب بجانب الإشعارات دون حذف العناصر المحفوظة أو بياناتها.

### Validation
- سيتم تشغيل فحوصات ESLint وبناء Next.js عبر GitHub Actions قبل الدمج.

## [0.16.0] - 2026-11-30

### Added
- جعل هيدر الموقع يتعرف على جلسة العميل النشط على الجهاز، ويعرض اسم العميل ورابط مساحة الحساب وسلة التسوق بدلاً من زر تسجيل الدخول.
- ربط عداد السلة في الهيدر بمستندات العميل الفعلية في Firestore.
- تمكين إضافة الخدمة المنشورة إلى سلة العميل مع خيار التسعير والكمية والسعر التقديري والمدينة وتاريخ المناسبة وعدد الضيوف ومتطلبات التخصيص.
- تمكين حفظ الخدمة وإزالتها من المفضلة من صفحة تفاصيل الخدمة.
- تحسين عرض السلة بإجمالي تقديري لكل العناصر وتفاصيل الخيار والسعر والوحدة وتعديل الكمية وإزالة العناصر.
- إضافة اختصار المفضلة بأيقونة قلب بجانب الإشعارات في مساحة العميل، مع عداد العناصر المحفوظة.
- الإبقاء على المفضلة ضمن شريط التنقل السفلي للعميل وربطها بمستندات Firestore الخاصة بالحساب.

### Security
- توسيع قواعد Firestore لقوائم العميل مع إبقاء الملكية مقيدة بمعرّف المستخدم.
- السماح بتحديث الكمية والإجمالي التقديري فقط في عناصر السلة، ومنع تعديل مالك السجل وبياناته الأساسية من العميل.

### Validation
- سيتم التحقق من قواعد Firestore وESLint وبناء Next.js عبر GitHub Actions قبل الدمج.
- لا يتم تغيير بيانات العملاء الحالية أو حذف بيانات التخزين المحلي أثناء هذا التحديث.

# Changelog

## [0.16.0] - 2026-11-30

### Added
- Introduce a structured service taxonomy with 12 main marketplace categories and detailed subcategories, separate from the event-type taxonomy.
- Add an administration workflow to seed, create, activate/deactivate, and delete service categories, subcategories, and event types in Firestore.
- Let providers select a main service category and one or more subcategories during onboarding, and assign a main category, subcategory, and relevant event types to each service.
- Expand customer discovery with category shortcuts, event-type browsing, and filters for keyword, category, subcategory, city, price range, event type, and rating.
- Add administrator-controlled featured services and customer sections for featured providers, server-counted popular services, and published offers.
- Route live customer order creation through a validated server endpoint that verifies the customer, published service, and verified provider, validates pricing and quantity, and atomically increments the service popularity counter.
- Add responsive styling for the expanded customer discovery and taxonomy forms.

### Security and compatibility
- Extend Firestore allow-lists only for the new structured category fields while preserving administrator-only category management and existing provider ownership/verification checks.
- Keep legacy category labels readable while new taxonomy documents are seeded from the administration page.
- Popular-service ordering uses recorded order-to-service relationships; no synthetic popularity data is introduced.

### Validation
- Automated lint, Firestore rules tests, and production build are required through GitHub Actions before merge.
- The initial taxonomy seed is an explicit administrator action and is not executed automatically against production data.

## [0.15.1] - 2026-11-30

### Changed
- استبدال الشريط العلوي المبسط في صفحة إنشاء حساب مقدم الخدمة بمكوّن SiteHeader المشترك المستخدم في صفحة تسجيل دخول العميل، لتوحيد الشعار والتنقل وروابط الإجراءات والأبعاد والتجاوب.
- الإبقاء على نموذج التسجيل وسلوكه وحقوله دون تغيير.

### Validation
- تمت مراجعة تركيب الصفحة والتأكد من استخدام الهيدر المشترك في مسار التسجيل؛ نتائج ESLint والبناء ستُراجع ضمن CI لطلب السحب.

## [0.15.0] - 2026-11-30

### Changed
- تحسين واجهة تسجيل دخول العميل وروابط استعادة كلمة المرور والانتقال بين التسجيل والدخول، مع توحيد المحاذاة والمسافات وحالات التركيز.
- إضافة تبويبين واضحين لتسجيل الدخول بحسب نوع الحساب: العميل ومقدم الخدمة، مع التحقق من دور الحساب قبل توجيهه إلى المساحة الصحيحة.
- ربط زر تسجيل الدخول في الهيدر بواجهة اختيار نوع الحساب.
- توحيد زر التسجيل كمقدم خدمة مع الأزرار الأساسية، وتحسين واجهة العودة من استعادة كلمة المرور.
- إعادة توجيه مسار دخول مقدم الخدمة إلى واجهة تسجيل الدخول المشتركة مع تحديد تبويب مقدم الخدمة تلقائياً.

### Security
- استمرار التحقق من دور الحساب وحالة تفعيله من سجل المستخدم في Firestore قبل إتمام تسجيل الدخول، وعدم اعتبار اختيار التبويب بديلاً عن التحقق.

### Validation
- تم تحديث واجهات المصادقة ومساراتها؛ نتائج ESLint والبناء واختبارات CI ستُراجع ضمن Pull Request قبل الدمج.

## [0.14.0] - 2026-11-30

### Added
- إنشاء حساب مقدم الخدمة من لوحة الإدارة عبر البريد الإلكتروني وكلمة مرور أولية باستخدام Firebase Admin SDK من الخادم، مع إنشاء ملف المستخدم وملف مقدم الخدمة وطلب الانضمام والاشتراك المرتبط بالحساب في عملية واحدة.
- إضافة صفحة مستقلة لإدارة توثيق مقدمي الخدمات، مع إجراءات اعتماد ورفض لكل حساب وإشعارات حالة التوثيق.
- إضافة مساحة «الملف والوثائق» لمقدم الخدمة، مع رفع السجل التجاري ووثيقة العمل الحر وإثبات الهوية ووثائق أخرى بصيغ PDF والصور.
- إضافة روابط عرض مؤقتة للوثائق محمية بصلاحيات الإدارة وصالحة لخمس دقائق، بدلاً من حفظ روابط تنزيل عامة للوثائق الجديدة.
- إضافة تنبيه واضح بأن مراجعة الوثائق يدوية في النسخة الحالية، وأن التكامل الحكومي للتحقق الآلي مستقبلي وغير مفعّل.

### Changed
- استبدال حقل UID في نموذج إنشاء الاشتراك بالبريد الإلكتروني وإنشاء بيانات دخول مقدم الخدمة ضمن نفس العملية.
- إظهار أقسام مساحة مقدم الخدمة حتى قبل التوثيق، مع تعطيل إنشاء الخدمات وإجراءات الطلبات والعروض والمراسلات إلى حين اعتماد الوثائق.
- فرض شرط التوثيق في قواعد قاعدة البيانات قبل إنشاء الخدمات والطلبات وعروض الأسعار وإجراءات مقدم الخدمة والمحادثات.
- توحيد مظهر أزرار الإدارة وتوسيط أزرار التبويب والإجراءات، وتحسين بطاقات الإحصائيات.
- اعتماد IBM Plex Sans Arabic كخط عربي للواجهات مع بدائل نظامية.

### Security
- إبقاء ملفات التوثيق في مسارات خاصة، وتقييد رفعها بمالك الحساب والإدارة.
- منع مقدم الخدمة من تغيير حالة التوثيق بنفسه؛ اعتماد الوثائق يتم عبر واجهة الإدارة وخادم موثوق.
- إضافة اختبارات قواعد تمنع الحسابات غير الموثقة من إنشاء الخدمات أو استقبال الطلبات، وتسمح برفع الوثائق دون منح التوثيق الذاتي.

### Validation
- أُضيفت اختبارات Emulator لقواعد Firestore؛ نتيجة التشغيل النهائية وفحوصات ESLint وبناء الإنتاج ستظهر في CI لطلب السحب.
- لم تُنشر تغييرات قواعد Firestore أو التطبيق إلى الإنتاج ضمن هذا الفرع.

## [0.13.0] - 2026-11-30

### Changed
- استعادة بطاقات المؤشرات في لوحة الإدارة وتحسين تدرجها البصري وتجاوبها مع الشاشات.
- إضافة مخطط إجمالي بيانات المنصة ومخطط توزيع حالات الطلبات اعتماداً على البيانات الحقيقية المتاحة.
- تحويل زر التحديث إلى إجراء واضح يعيد جلب إجماليات المؤشرات دون إعادة تحميل الصفحة بالكامل.
- إزالة الشروحات التقنية ومعلومات مصدر البيانات من بطاقات العملاء ومقدمي الخدمات.
- إخفاء أسماء مزودي الخدمات التقنية من الواجهات الظاهرة للمستخدمين.
- توحيد أنماط الأزرار والبطاقات والجداول واللوحات في واجهات الإدارة.

### Validation
- تم إعداد التغييرات ضمن فرع مستقل، وسيتم التحقق عبر فحوصات CI وبناء الإنتاج قبل الدمج.
- لم يتم تعديل سجلات المستخدمين أو بيانات المنصة.

## [0.12.1] - 2026-11-30

### Fixed
- جعل مؤشرات لوحة الإدارة تعتمد على إجماليات Firestore الفعلية بدلاً من عدد السجلات المحمّلة في صفحات محدودة.
- توضيح حد السجلات المعروضة في الجداول حتى لا تُفهم على أنها كامل قاعدة البيانات.
- جعل إشعار «جميع المستخدمين» يمر على صفحات المستخدمين حتى النهاية، ثم يحفظ الإشعارات في دفعات Firestore لا تتجاوز حدود الدفعة.

### Validation
- يلزم نجاح CI (ESLint واختبارات قواعد Firestore وبناء الإنتاج) قبل دمج الإصلاحات.

## [0.12.0] - 2026-11-30

### Added
- Connect provider registration, sign-in, password recovery, profile, services, and incoming orders to Firebase.
- Upload provider business documents and logos to private Firebase Storage paths with owner/admin access rules.
- Create customer quote requests from published services and store them as Firestore orders tied to approved providers.
- Add provider quotations, customer accept/reject actions, in-app notifications, and order-linked real-time messaging.
- Replace seeded admin operational records with Firestore-backed dashboard metrics, order management, categories, subscriptions, banners, notifications, audit visibility, and role visibility.
- Add admin service moderation and subscription creation/activation after external payment verification.
- Extend Firestore rules, query indexes, Storage rules, and the Firebase deployment workflow.

### Security
- Enforce customer/provider ownership checks for orders, quotations, and conversations.
- Keep provider application documents private to their owner and active administrators.
- Keep administrator role changes and audit writes outside customer/provider browser permissions.

### Limitations
- Subscription activation in the admin UI is manual after payment verification; no payment gateway or financial settlement integration is included.
- Notifications are in-app Firestore records; push, SMS, and WhatsApp delivery are not configured.
- Service gallery uploads and automated audit event generation remain outside this integration.

## [0.11.5] - 2026-11-30

### Added
- Add Firebase email-based password recovery to customer accounts and administrator sign-in.
- Provide separate recovery states with accessible status feedback and safe, non-enumerating success messages.
- Improve customer authentication error handling for common Firebase credential, email, password, throttling, and network errors.

### Security
- Password recovery uses Firebase Authentication's hosted reset-email flow; no password or reset token is stored by the application.
- Administrator authorization remains enforced by the existing Firestore role and active-state check.

### Validation
- Automated lint, Firestore rules tests, and production build are delegated to the repository CI workflow for this branch.
- No production Firebase data or credentials were changed.

## [0.11.4] - 2026-11-30

### Added
- Add a dedicated GitHub Actions workflow to deploy Firestore security rules and composite indexes to the explicitly named Firebase project `saudi-events-marketplace`.
- Support manual deployment through workflow dispatch and automatic deployment when Firestore rules, indexes, or Firebase deployment configuration change on `main`.
- Authenticate using the repository secret `FIREBASE_SERVICE_ACCOUNT_JSON`; credentials are never stored in the repository or printed by workflow steps.
- Serialize production Firestore deployments to prevent overlapping rule/index releases.

### Deployment
- The workflow deploys only `firestore.rules` and `firestore.indexes.json`; it does not deploy Firebase Storage rules or application code.
- Deployment requires the service account represented by `FIREBASE_SERVICE_ACCOUNT_JSON` to have sufficient Firebase/Firestore permissions on `saudi-events-marketplace`.
- The workflow must be merged to `main` before it can be run. A successful GitHub Actions run is required to confirm production deployment.

## [0.11.3] - 2026-11-30

### Added
- Add automated Firestore security-rule tests using `@firebase/rules-unit-testing` and the local Firestore Emulator.
- Cover private provider-profile access, customer record isolation, approved/active provider order eligibility, UID-bound provider applications, and administrator role-promotion boundaries.
- Run the Firestore Emulator test suite in GitHub Actions before lint and production build.

### Validation
- CI installs Java 21 for the Firebase Emulator and runs `npm run test:rules` through `firebase emulators:exec`.
- Tests use the non-production project ID `demo-saudi-events`; they do not connect to or modify the production Firebase project.
- Emulator execution result is pending the GitHub Actions run triggered by this commit.

## [0.11.2] - 2026-11-30

### Security
- Restrict `providers/{providerId}` reads to the owning provider and active administrators because provider records contain private contact and commercial-registration data.
- Require provider application document IDs to match the authenticated UID, preventing duplicate application documents for one account.
- Require provider profiles to be both approved and active before customers can create orders.

### Documentation
- Expand the Firebase setup guide with the provider privacy boundary and explicit allow/deny checks to run before publishing Firestore rules.

### Validation
- Reviewed current Firestore queries and confirmed public provider discovery is derived from published services rather than direct reads of provider documents.
- Firebase Emulator rules tests and production deployment were not run as part of this change; deployment remains a separate, explicitly approved action.

## [0.11.0] - 2026-11-30

## 0.11.1 - 2026-11-30

### Fixed
- Defer the real customer/provider directory data load from the effect body to a scheduled task, avoiding the React ESLint `set-state-in-effect` violation while preserving cleanup on unmount.
- Keep the production build and TypeScript validation behavior unchanged; rerun lint and build in CI before merging.


### Real customer and provider data
- استبدال شاشتي إدارة مقدمي الخدمات والعملاء بواجهات تقرأ سجلات الحسابات الفعلية من Firestore بدلاً من بيانات العرض الثابتة وlocalStorage.
- عرض طلبات انضمام مقدمي الخدمات والملفات المعتمدة والخدمات المرتبطة بها، مع إمكانية اعتماد الطلب أو رفضه وتحديث سجلات التطبيق والملف الشخصي ضمن دفعة Firestore واحدة.
- عند الاعتماد، يُنشأ سجل `providers/{uid}` بحالة `approved` ويتحول دور المستخدم من `provider_pending` إلى `provider`. الاعتماد لا يمنح التحقق التجاري تلقائياً.
- إضافة دليل داخلي لاستقطاب المنشآت السعودية من مصادر تجارية عامة، مع تسجيل رابط المصدر واسم المصدر والمدينة والتصنيف ووسائل التواصل التجارية المنشورة وتاريخ التوثيق.
- تبقى المنشآت المضافة إلى الدليل مرشحين داخليين ولا تظهر للعملاء ولا تحصل على شارة موثّق قبل إثبات ملكية النشاط ومراجعته.
- إضافة إحصاءات بحث وتصفية وتحديث مباشر من Firestore، مع حالات تحميل وفراغ وأخطاء واضحة.
- إزالة الأسماء والبريد والأرقام التجريبية من شاشتي العملاء ومقدمي الخدمات؛ لا يتم إنشاء عملاء أو مقدمي خدمات وهميين.

### Security
- إضافة مجموعة `providerDirectoryLeads` بصلاحيات إدارية فقط.
- السماح للإدارة بتحويل دور حساب مقدم الخدمة من `provider_pending` إلى `provider` بعد اعتماد الطلب، دون السماح بتغيير أدوار العملاء أو المشرفين من المتصفح.
- إبقاء حسابات العملاء للقراءة الإدارية فقط في هذه المرحلة؛ تعليق الحسابات يتطلب مسار خادمي آمن عبر Firebase Admin.

### Data governance
- توثيق مصدر كل منشأة عامة وعدم إدخال معلومات اتصال شخصية غير منشورة.
- التحقق من السجل التجاري عبر خدمة وزارة التجارة الرسمية عند توفر بيانات السجل؛ إدخال رابط موقع تجاري أو دليل عام وحده لا يثبت الملكية.
- المراجع: https://mc.gov.sa/en/eservices/Pages/ServiceDetails.aspx?quot=&sID=91 و https://dgp.sdaia.gov.sa/wps/portal/pdp/knowledgecenter/details/PDPL/

### Verification and deployment
- يلزم تشغيل GitHub Actions وفحص بناء Next.js.
- يجب نشر `firestore.rules` إلى مشروع Firebase قبل استخدام دليل المنشآت أو اعتماد طلبات مقدمي الخدمات.
- لم يتم استيراد شركات عشوائية أو اختلاق حسابات؛ يبدأ الدليل فارغاً حتى تُضاف منشآت بمصدرها المنشور.

## [0.10.5] - 2026-11-29

### Customer navigation and discovery
- إنشاء صفحتي مسارات مستقلتين داخل مساحة العميل: `app/account/dashboard/services/page.tsx` للخدمات و`app/account/dashboard/providers/page.tsx` لمقدمي الخدمات، مع إعادة استخدام مكوّن مساحة العميل والتحقق من جلسة المستخدم ودوره.
- إضافة عرض كامل للخدمات المنشورة ومقدمي الخدمات داخل المساحة، بدلاً من تحويل العميل إلى صفحات الاستكشاف العامة.
- دعم تصفية قائمة الخدمات باسم مقدم الخدمة أو تصنيف الخدمة عند الانتقال من بطاقة مقدم الخدمة أو تصنيف الصفحة الرئيسية.
- ربط زر «استكشف الخدمات» الموجود في بطاقة الترحيب بالصفحة الرئيسية لمساحة العميل بالمسار `/account/dashboard/services`؛ لا يشير هذا التوثيق إلى زر الهيدر.
- تحويل زر تسجيل الدخول في الهيدر إلى نموذج دخول العميل مباشرة عبر `/account?mode=login`.
- إضافة حركة انتقال قصيرة للعنصر النشط في شريط التنقل السفلي، وتوحيد مظهره مع زر مقدمي الخدمات البارز (أيقونة دائرية مرتفعة مع تسمية)، مع إبقاء العناصر غير النشطة بالشكل البسيط.
- إضافة دعم تفضيل تقليل الحركة عبر `prefers-reduced-motion`.

### Fixed
- اشتقاق عنصر التنقل النشط وفلاتر الخدمات مباشرة من مسار URL ومعاملاته بدلاً من مزامنتها عبر تحديثات حالة متزامنة داخل `useEffect`.
- تهيئة وضع صفحة الحساب (تسجيل الدخول أو إنشاء الحساب) مباشرة من معامل `mode` في عنوان الصفحة.
- إحاطة مكونات قراءة معاملات URL بحدود `Suspense` المطلوبة في Next.js أثناء البناء والتصيير المسبق.

### Notes
- قوائم الخدمات ومقدمي الخدمات تعتمد على الخدمات المنشورة التي يعيدها استعلام Firebase الحالي.
- تفاصيل الخدمة تبقى على مسار تفاصيل الخدمة الحالي؛ التغيير هنا ينقل قوائم الاستكشاف إلى مساحة العميل.

## [0.10.4] - 2026-11-29

### Customer marketplace discovery
- إضافة قسمين إلى الصفحة الرئيسية لمساحة العميل لعرض الخدمات المنشورة ومقدمي الخدمات المستنتجين منها.
- تحميل بطاقات الاكتشاف من getPublishedServices في Firebase، مع إظهار السعر الابتدائي والمدينة والتصنيف عند توفرها.
- إضافة روابط مباشرة إلى تفاصيل الخدمة وصفحة استكشاف مقدمي الخدمات.
- إضافة عنصر مستقل في شريط التنقل الرسمي بعنوان «الخدمات ومقدمو الخدمات» يفتح صفحة الاستكشاف.
- إضافة تنسيقات متجاوبة لبطاقات الخدمات والمقدمين على الشاشات الصغيرة.

### Notes
- لا تظهر إلا الخدمات المنشورة والنشطة وفق استعلام Firebase الحالي.
- يتم تجميع مقدمي الخدمات من الخدمات المنشورة؛ الحسابات التي لم تنشر خدمة لا تظهر في هذا القسم.
- لا يتم عرض بيانات تقييم أو معلومات اتصال غير متوفرة في سجلات الخدمة.

## [0.10.3] - 2026-11-29

### Customer discovery and navigation
- إضافة روابط مباشرة من مساحة العميل إلى استكشاف الخدمات ومقدمي الخدمات.
- استبدال شريط الجوال ذي العناصر السبعة بشريط سفلي مخصص من خمسة عناصر: الرئيسية، الخدمات، مقدمو الخدمات كإجراء مركزي بارز، المفضلة، وحسابي.
- إضافة تبويب مستقل لاستعراض مقدمي الخدمات المستنتجين من الخدمات النشطة والمعتمدة المنشورة، مع المدينة وعدد الخدمات والتصنيفات.
- دعم فتح صفحة الاستكشاف مباشرة على تبويب الخدمات أو مقدمي الخدمات، مع إمكانية عرض خدمات مقدم محدد.
- الحفاظ على ربط المفضلة بحساب العميل عند استكشاف الخدمات.

### Data scope
- قائمة مقدمي الخدمات تُبنى من سجلات الخدمات المنشورة والنشطة في Firestore؛ لا تعرض حسابات مقدمي الخدمات التي لا تملك خدمة منشورة.
- لم تتم إضافة صفحة ملف مقدم خدمة مستقلة أو معلومات تواصل خاصة غير موجودة في سجلات الخدمات.

### Verification
- يلزم اجتياز ESLint وبناء Next.js قبل دمج التغيير.
- يلزم اختبار الاستكشاف والمفضلة على مشروع Firebase فعلي بعد نشر قواعد Firestore والفهارس المطلوبة.

## [0.10.2] - 2026-11-29

### Fixed
- إصلاح تعارض اسم متغير البحث في صفحة الاستكشاف مع دالة Firestore query، والذي تسبب في أخطاء TypeScript عند الاشتراك بتحديثات المفضلة.
- تأجيل تحديث مفضلة الزائر إلى microtask لتجنب تحديث الحالة المتزامن داخل useEffect وفق قواعد React Hooks.

### Verification
- تم تحديد هذه المشكلات من سجل GitHub Actions بعد تشغيل الفحوصات على الإصدار السابق.
- يلزم إعادة تشغيل ESLint وبناء Next.js والتحقق من نجاحهما قبل الدمج.

## [0.10.1] - 2026-11-29

### Fixed
- إصلاح أخطاء TypeScript في لوحة العميل الناتجة عن احتمال عدم تهيئة Firebase، مع تثبيت مراجع Auth وFirestore بعد التحقق من توفرها.
- تحويل شرط تاريخ المناسبة من قيمة غير معروفة إلى شرط منطقي صريح لتوافق JSX مع ReactNode.
- إكمال الاشتراك بحالة المصادقة في صفحة الاستكشاف، وتحميل مفضلة المستخدم المسجل من Firestore وتحديثها لحظياً.
- إزالة استيرادات غير مستخدمة كانت تظهر كتحذيرات أثناء فحص ESLint.

### Verification
- أظهر سجل CI السابق نجاح ESLint وفشل TypeScript أثناء بناء Next.js؛ أضيفت إصلاحات لهذه الأخطاء.
- يلزم انتظار إعادة تشغيل GitHub Actions للتحقق من نجاح بناء الإنتاج قبل الدمج.
- لا يتضمن هذا الإصلاح نشر قواعد Firebase أو اختبار اتصال حي بمشروع Firebase.

## [0.10.0] - 2026-11-29

### Customer portal
- إعادة تصميم مساحة العميل بهوية Saudi Events (Emerald & Champagne) مع تنقل موحد للشاشات الكبيرة والجوال.
- إضافة حالات تحميل وفراغ ورسائل أخطاء، وملخصات للطلبات النشطة والإشعارات والمفضلة.
- إضافة تحرير الاسم ورقم الهاتف والمدينة مع حفظها في ملف المستخدم في Firestore، مع إبقاء البريد الإلكتروني للقراءة فقط.
- عرض الطلبات والإشعارات وبلاغات الدعم من Firestore، وإتاحة تحديد الإشعارات كمقروءة.
- إضافة إدارة حذف عناصر السلة والمفضلة من الحساب.
- نقل العناصر المحفوظة سابقاً في localStorage إلى مجموعات حساب العميل في Firestore عند تسجيل الدخول، دون حذف النسخة المحلية.
- إضافة قواعد Firestore خاصة بمفضلة العميل وسلته تمنع القراءة أو الحذف من مستخدم آخر، وفهارس الاستعلام اللازمة.

### Deployment and verification
- يتطلب نشر تحديثات `firestore.rules` و`firestore.indexes.json` إلى مشروع Firebase المرتبط قبل تفعيل السلة والمفضلة وبلاغات الدعم بشكل سليم.
- لم يتم تنفيذ أو إثبات نشر قواعد Firebase من هذا التغيير.
- هذا التحديث لا يضيف بوابة دفع أو تدفق حجز/دفع مكتمل، ولا يحوّل نموذج طلب عرض السعر التجريبي في تفاصيل الخدمة إلى عملية طلب فعلية.
- يلزم تشغيل ESLint وNext.js build واختبار تدفقات Firebase الفعلية قبل اعتماد الإطلاق الإنتاجي.

## [0.9.4] - 2026-11-29

### Deployment
- إضافة `render.yaml` لنشر تطبيق Next.js كخدمة Render Node Web Service واحدة تشمل الواجهة ومسارات API.
- إضافة `RENDER_DEPLOYMENT.md` لتوثيق إعداد Blueprint ومتغيرات Firebase وخطوات التحقق بعد النشر.
- تحديث تعليمات Firebase وREADME وواجهة إدارة المشرفين لتشير إلى Render بدلاً من Vercel.
- استخدام `npm install` في أمر البناء لأن المستودع لا يحتوي حاليًا على ملف قفل npm.

### Notes
- لم يتم إنشاء خدمة Render أو تنفيذ Deploy من هذا التغيير.
- لم يتم دمج الفرع إلى `main`، ولم يتم تغيير مشروع Vercel.
- تجهيز الاستضافة لا يعني اكتمال ترحيل جميع وظائف المنصة إلى Firestore.

## [0.9.0] - 2026-11-29

### Added
- إضافة مساحة عمل للعميل بعد تسجيل الدخول تشمل الطلبات وتتبع حالاتها والسلة والمفضلة والإشعارات والإعدادات والدعم، مع تنقل سفلي للجوال وقائمة جانبية للشاشات الكبيرة.
- إضافة نموذج دعم للعميل ومقدم الخدمة مع إمكانية ربط البلاغ بمعرّف محادثة وإرفاق صورة اختيارية عبر Firebase Storage.
- إضافة واجهة إدارة المشرفين وإنشاء حسابات تشغيلية من خلال API خادمي يستخدم Firebase Admin SDK، مع السماح لحسابات admin_staff بالدخول إلى لوحة الإدارة.
- إضافة مسار إشعارات لمقدم الخدمة وتسجيل الخروج وروابط الدعم والتنقل السفلي.

### Security
- إضافة قواعد Firestore لبلاغات الدعم بحيث يقرأ المستخدم بلاغاته فقط، ويقرأ المشرفون البلاغات، ولا يغيّر الحالات إلا الإدارة.
- إضافة storage.rules لرفع صور البلاغات ضمن مسار خاص بالمستخدم وبحد أقصى 5 ميجابايت، وتقييد القراءة بصاحب الملف والإدارة.
- إنشاء حسابات المشرفين يتم عبر Firebase Admin SDK من الخادم ولا يتم منح دور إداري من المتصفح.

### Configuration required
- يتطلب إنشاء حسابات المشرفين إضافة FIREBASE_SERVICE_ACCOUNT_JSON كمتغير سري في Vercel لكل بيئة مطلوبة.
- يتطلب رفع صور الدعم نشر storage.rules إلى مشروع Firebase.
- يجب نشر firestore.rules وfirestore.indexes.json إلى Firebase قبل تفعيل إرسال البلاغات وقراءة مؤشرات التشغيل.

### Notes
- السلة والمفضلة الحالية تحفظان محلياً على الجهاز؛ ربطهما الدائم بحساب العميل لم يكتمل.
- إدارة بيانات مقدم الخدمة والطلبات لا تزال تتضمن أجزاء تجريبية في الشاشات القديمة، ولا تعتبر هذه التعديلات ترحيلاً كاملاً لكل عمليات المنصة إلى Firestore.
- لم يتم تأكيد نجاح البناء أو اختبار تدفق كامل على Firebase بعد.

### Added
- إنشاء مركز أداء إداري يقرأ مجموعات المستخدمين ومقدمي الخدمات والخدمات والطلبات وعروض الأسعار والمحادثات والاشتراكات والإشعارات وبلاغات الدعم من Firestore.
- إضافة تصفية زمنية ومؤشرات إجمالية ورسوم حركة زمنية وتوزيع حالات ومقارنة بين مجموعات البيانات باستخدام Recharts.
- إنشاء واجهة إدارية لمراجعة بلاغات الدعم وعرض تفاصيل البلاغ والرسائل والمرفقات المرتبطة بالمحادثة.
- إضافة روابط مركز الأداء والدعم إلى تنقل لوحة الإدارة وإزالة رابط قسم الصلاحيات من القائمة.

### Security and limitations
- تعتمد قراءة المؤشرات والبلاغات على قواعد Firestore وهوية المدير الحالية.
- تتطلب مجموعة supportTickets قواعد Firestore مخصصة قبل تفعيل استقبال البلاغات من حسابات المستخدمين.
- واجهة إدارة الحسابات الإدارية الإضافية ورفع مرفقات الدعم تتطلبان خدمة خلفية موثوقة وFirebase Storage Rules؛ لا يتم إنشاء حسابات إدارية بصلاحيات مرتفعة من المتصفح.
- مؤشرات الفترة الزمنية تستخدم تاريخ الإنشاء عند توفره؛ السجلات التي لا تحتوي تاريخاً ستظهر ضمن العد الإجمالي للفترة دون إدخالها في الرسم الزمني.
- لم يتم بعد إثبات نجاح البناء أو نشر المعاينة.

## [0.23.2] - 2026-12-02

### Changed
- تثبيت هيدر مساحة مقدم الخدمة وشريط التنقل في صفحات المساحة، بما فيها صندوق المحادثات وصفحة المحادثة المنفصلة.
- توحيد رأس مقدم الخدمة مع شعار الموقع الأصلي وإبقاء اختصار الإشعارات فقط في الهيدر.
- تحويل تنقل مقدم الخدمة على الشاشات الكبيرة إلى قائمة جانبية مستوحاة من لوحة الإدارة، مع الإبقاء على نمط التنقل السفلي في الهواتف.
- استبدال قائمة «المزيد» المنبثقة بصفحة مستقلة تعرض جميع أقسام مقدم الخدمة.
- إضافة المحادثات إلى مساحة العميل، وتجميع عناصر صفحة «المزيد» ضمن أقسام واضحة، مع وضع المحادثات تحت «التواصل والمتابعة».

### Notes
- فتح محادثة العميل يبدأ من طلب قائم؛ ويظل إنشاء المحادثة وإرسال الرسائل خاضعاً لتحقق الخادم من أطراف الطلب وصلاحيات الحساب.
- لم تتم إضافة تكاملات خارجية أو تغيير إعدادات Firebase أو بيانات الإنتاج.
- لم يتم دمج التغييرات إلى `main` ضمن هذا الطلب.

# سجل التغييرات

## [0.9.3] - 2026-11-29

### Fixed
- إعادة بناء تجاوب حاوية تصفية النتائج في صفحة الاستكشاف على سطح المكتب والتابلت والجوال.
- ضبط عرض عناصر التصفية والقوائم المنسدلة لمنع تجاوز عرض الشاشة أو انضغاط المحتوى.
- إبقاء خيارات التصنيف في شريط أفقي قابل للتمرير على الشاشات الصغيرة.
- توسيط محتويات Hero في الصفحة الرئيسية على الشاشات المكتبية، بما يشمل العنوان والوصف والبحث والتصنيفات.

### Firebase
- إضافة متغيرات إعداد Firebase Web App إلى مشروع Vercel الجديد لبيئات Production وPreview وDevelopment، باستخدام إعدادات مشروع Firebase المرتبط بالمشروع السابق.
- يلزم نشر جديد حتى تُضمّن متغيرات NEXT_PUBLIC_FIREBASE في حزمة Next.js.

### Verification
- تم تحديث `app/globals.css` على الفرع `main`.
- لم يتم بعد تأكيد اكتمال نشر الإصدار أو اختبار تسجيل الدخول على النطاق الجديد.

## [0.8.4] - 2026-11-29

### Changed
- جعل هيدر الموقع شبه شفاف مع تأثير ضبابي خفيف وحدود أكثر هدوءاً.
- تحديث هيدر لوحة الإدارة: زر القائمة في يمين الواجهة العربية، وهوية Saudi Events / Dashboard في الجهة المقابلة.
- نقل تبديل الوضع الفاتح والداكن وتسجيل الخروج إلى أسفل القائمة الجانبية، مع تصميم مستقل لكل إجراء ودعم القائمة المطوية.
- إضافة زخارف دائرية متدرجة في فوتر الموقع مستوحاة من حاوية «لكل مناسبة حكاية».
- الإبقاء على شريط تصنيفات الاستكشاف الأفقي القابل للتمرير على الشاشات الصغيرة.

### Notes
- لم يتم تغيير منطق المصادقة أو إجراء تسجيل الخروج؛ جرى نقل واجهته فقط.
- لم يتم تغيير مصدر بيانات التصفية أو سلوكها.

## [0.9.2] - 2026-11-29

### Improved
- تقوية التدرج الداكن فوق صورة Hero من الأعلى إلى الأسفل مع الحفاظ على وضوح العنوان ومربع البحث.
- توسيط عنوان قسم مقدمي الخدمات ورابط استكشف الجميع.
- توسيط أزرار تصنيفات مقدمي الخدمات وإبقاؤها في صف أفقي واحد، مع تمرير أفقي عند ضيق الشاشة بدلاً من انتقال الأزرار إلى صف جديد.
- تجميع خيارات التصنيف في صفحة استكشاف الخدمات داخل حاوية مخصصة؛ لتظهر أفقياً في صف واحد على الشاشات الصغيرة مع التوسيط والتمرير عند الحاجة.
- الحفاظ على وظائف روابط التصنيفات وسلوك التصفية الحالي دون تغيير منطق البيانات.

### Verification
- تم تعديل `app/page.tsx` و`app/explore/explore-client.tsx` و`app/globals.css` ورفع التغييرات إلى `main`.
- ينتظر التحقق من بناء Vercel بعد الالتزامات.

## [0.9.2] - 2026-11-29

### Improved
- تقوية التدرج الداكن فوق صورة Hero من الأعلى إلى الأسفل مع الحفاظ على وضوح العنوان ومربع البحث.
- توسيط عنوان قسم مقدمي الخدمات ورابط استكشف الجميع.
- توسيط أزرار تصنيفات مقدمي الخدمات وإبقاؤها في صف أفقي واحد، مع تمرير أفقي عند ضيق الشاشة بدلاً من انتقال الأزرار إلى صف جديد.
- تحويل خيارات تصنيف صفحة استكشاف الخدمات على الشاشات الصغيرة إلى أزرار أفقية متناسقة ومتمركزة، مع تمرير أفقي على الشاشات الأضيق.
- الحفاظ على وظائف روابط التصنيفات وسلوك التصفية الحالي دون تغيير منطق البيانات.

### Verification
- تم تعديل `app/page.tsx` و`app/globals.css` ورفع التغييرات إلى `main`.
- ينتظر التحقق من بناء Vercel بعد الالتزامات.

## [0.9.2] - 2026-11-29

### Updated
- تعزيز التدرج الداكن أعلى صورة Hero بتدرج رأسي يحسن وضوح العنوان مع إبقاء الصورة ظاهرة.
- توسيط أزرار تصنيفات مقدمي الخدمات في الصفحة الرئيسية ومنع التفافها إلى أسطر متعددة؛ عند ضيق العرض تبقى في صف واحد مع تمرير أفقي سلس.
- إعادة تنظيم أزرار تصنيف صفحة استكشاف الخدمات في شبكة متوازنة على الشاشات الواسعة وصف أفقي قابل للتمرير على الهواتف.
- إضافة اسم فئة واضح لمجموعة تصنيفات الاستكشاف حتى تستهدفها قواعد CSS دون التأثير على بقية مجموعات التصفية.

### Verification
- تم تعديل CSS ومكون تصفية الاستكشاف ورفع التغييرات إلى main.
- بانتظار اكتمال نشر Vercel للتحقق من ظهور التعديلات على النطاق الإنتاجي.

## [0.9.1] - 2026-11-29

### Fixed
- إصلاح اختفاء تنسيقات الصفحة الرئيسية بإضافة قواعد CSS لجميع أصناف `se-*` المستخدمة في `app/page.tsx`.
- استعادة تخطيط الواجهة الرئيسية: مساحة البطل والبحث، شبكة التصنيفات، بطاقات مقدمي الخدمات، قسم أنواع المناسبات، خطوات الاستخدام، ودعوة الانضمام.
- إضافة أحجام ومسافات وهوامش وحشوات وألوان وحدود وظلال وحالات تفاعل واضحة.
- إضافة نقاط تجاوب للشاشات اللوحية والهواتف مع تحويل البحث والبطاقات والشبكات إلى تخطيطات مناسبة للأحجام الصغيرة.
- الإبقاء على ألوان وهوية Saudi Events الحالية دون تعديل وظائف الصفحة أو منطق Firebase.

### Root Cause
- كانت `app/layout.tsx` تستورد `app/globals.css` بشكل صحيح، لكن ملف CSS لم يتضمن أي محددات للأصناف `se-*` التي تستخدمها الصفحة الرئيسية؛ لذلك ظهرت عناصر المحتوى دون تنسيق بينما بقي الهيدر ظاهراً بسبب أصنافه المنفصلة.

### Verification
- تم التحقق من وجود جميع أصناف الصفحة الرئيسية في المصدر، وإضافة قواعد CSS لها.
- يلزم التحقق من نتيجة بناء ونشر Vercel بعد هذا الالتزام قبل إعلان اكتمال الإصلاح إنتاجياً.

## [0.9.1] - 2026-11-29

### Changed
- إعادة تصميم الصفحة الرئيسية بهوية Saudi Events وفق اتجاه Luxury Minimal والألوان الزمردية والشامبانيا والعاجية.
- تحديث شريط التنقل والتذييل والعنوان والوصف وبيانات Open Graph إلى اسم Saudi Events.
- إضافة قسم Hero بصورة خلفية ومحرك بحث يمرر عبارة البحث والمدينة ونوع المناسبة إلى صفحة الاستكشاف.
- تنظيم التصنيفات في بطاقات مرئية، وإضافة عرض مختلط لمقدمي الخدمات من تخصصات مختلفة مع توضيح أن بيانات العرض أمثلة.
- إضافة أقسام أنواع المناسبات، خطوات الاستخدام، ودعوة الانضمام كمقدم خدمة.
- تحسين تخطيط الصفحة للشاشات الصغيرة والمتوسطة والكبيرة مع مراعاة RTL وتقليل الحركة عند تفضيل المستخدم ذلك.

### Notes
- صور الصفحة تستخدم روابط صور خارجية من Unsplash.
- بيانات مقدمي الخدمات والأسعار في قسم العرض أمثلة توضيحية وليست سجلات حقيقية أو مزودين معتمدين.
- لم يتم تغيير إعدادات Firebase أو قواعد Firestore أو مسارات الحسابات ولوحات الإدارة.
- لم يتم التحقق من نجاح نشر Vercel أو اجتياز build في هذه العملية.

## [0.9.0] - 2026-11-29

### Added
- ربط تسجيل العميل عبر Firebase Authentication وإنشاء ملفه في Firestore.
- إضافة صفحة حساب العميل على المسار `/account` للتسجيل وتسجيل الدخول والتحقق من نوع الحساب.
- ربط تسجيل مقدم الخدمة بإنشاء حساب Firebase Authentication وإرسال طلب انضمام في `providerApplications/{uid}` مع ملف مستخدم بدور `provider_pending`.
- إضافة طبقة بيانات أولية في `app/lib/firebase/marketplace.ts` لإنشاء طلبات مقدمي الخدمات والخدمات وقراءة الخدمات المنشورة.
- ربط صفحة استكشاف الخدمات بقراءة الخدمات المعتمدة المنشورة من Firestore بدلاً من قائمة الخدمات التجريبية.
- ربط إرسال الخدمة من نموذج مقدم الخدمة بعملية كتابة Firestore، مع حالة `pending` ومنع نشرها قبل الاعتماد.

### Security
- السماح بإنشاء ملف مستخدم بدور `provider_pending` فقط ضمن كتابة ذرية تتضمن طلب انضمام مطابقاً في `providerApplications`.
- إضافة الحقول الوصفية اللازمة لمخطط طلب الانضمام وقائمة سماح محددة لحقول إنشاء الخدمة.
- إبقاء اعتماد مقدم الخدمة ونشر الخدمة تحت صلاحية الإدارة.

### Limitations
- لم يتم ربط وحدات لوحة الإدارة أو الطلبات أو عروض الأسعار أو المحادثات أو الاشتراكات أو الإشعارات بعد؛ ما زالت هذه الوحدات بحاجة إلى ترحيل منفصل من بيانات العرض المحلية.
- لا يتم رفع الوثائق أو الصور؛ Firebase Storage غير مستخدم ولم يتم تغيير إعدادات الفوترة.
- لا بد من نشر قواعد Firestore المحدثة إلى مشروع Firebase قبل نجاح تسجيل مقدم الخدمة.
- لا تزال لوحة مقدم الخدمة تحتاج إلى استكمال جلب الخدمات السابقة والتحقق من جلسة الحساب في كل مساراتها.
- لم يتم اعتماد هذا الإصدار إنتاجياً قبل نجاح CI واختبار Firebase فعلياً.

# سجل التغييرات

## [0.8.3] - 2026-11-29

### Fixed
- إصلاح تهيئة بيانات العرض في لوحة مقدم الخدمة بتأجيل قراءة localStorage إلى ما بعد أول تصيير، مع تنظيف المؤقت عند إزالة المكوّن.
- إزالة توجيه ESLint غير المستخدم الذي كان يخفي موضع المخالفة بدلاً من حلها.
- التحقق من أن تسلسل `\
` المتبقي في لوحة الإدارة مستخدم داخل تصدير CSV كسطر جديد، وليس فاصل أسطر مكسوراً في مصدر TSX.

### Verification
- سجل CI السابق أكد نجاح `next build` وTypeScript على commit `996edacd`، مع فشل ESLint بسبب تهيئة الحالة في لوحة مقدم الخدمة.
- أُضيف إصلاح ESLint في commit `db070153`؛ نتيجة التشغيل الجديد مطلوبة قبل إعلان اجتياز CI.
- أخطاء Vercel على commits أقدم لا تثبت فشل المصدر الحالي؛ يجب إعادة بناء commit الإصلاح والتحقق من سجلات المشروعين.

## [0.8.2] - 2026-11-29

### Added
- توحيد البحث والتصفية حسب الحالة في جميع أقسام الإدارة: مقدمو الخدمات، العملاء، التصنيفات، الاشتراكات، الطلبات، المحتوى، الإشعارات، الأدوار، وسجل التدقيق.
- إضافة بحث فوري متعدد الحقول يشمل الاسم والمعرّف والمدينة والتصنيف وبيانات التواصل بحسب الصفحة.
- عرض عدد النتائج المطابقة مع تحديث الجداول مباشرة عند تغيير البحث أو الحالة.
- تحسين حالات التركيز ولوحة المفاتيح وتباين عناصر الجداول في الوضع الداكن.
- توحيد البحث والتصفية في أقسام التصنيفات والمحتوى والإشعارات والأدوار وسجل التدقيق، إلى جانب الأقسام الأربعة الأساسية.
- توحيد تنسيق حقول النماذج ولوحات الإضافة والتجاوب مع الهواتف.

### Notes
- البحث والتصفية يعملان على بيانات العرض المحلية الحالية؛ لا يمثلان استعلامات Firestore ولا يضيفان اتصالاً بقاعدة البيانات.
- لا تزال بيانات الصفحات تجريبية ومحفوظة محلياً في المتصفح.
- أضيف سير عمل GitHub Actions لتشغيل ESLint وبناء Next.js عند الدفع إلى main أو فتح Pull Request. لم يتوفر تأكيد نتيجة التشغيل ضمن أدوات الاتصال الحالية.


## [0.8.1] - 2026-11-29

### Changed
- إعادة تنسيق بطاقات مؤشرات لوحة الإدارة واللوحات والجداول باستخدام أنماط مستوحاة من لوحة ARZAQ، مع الحفاظ على ألوان وهوية مناسبات.
- تحسين التباين والحركة وحالات التحويم في البطاقات والروابط، وإضافة تنسيقات مكافئة للوضع الداكن والشاشات الصغيرة.

### Notes
- التغيير بصري في لوحة النظرة العامة؛ لم يتم توصيل المؤشرات أو بيانات الجداول بمصدر بيانات حي في هذا الإصدار.
- لم يتم نقل مكونات ARZAQ مباشرة؛ تمت مواءمة الأنماط مع بنية Next.js الحالية.


## [0.8.0] - 2026-11-29

### Changed
- تحديث هيكل لوحة الإدارة بالاستفادة من نمط التنقل في مستودع ARZAQ: قائمة جانبية قابلة للطي على الشاشات الكبيرة ودرج جانبي للأجهزة المحمولة.
- إضافة زر تبديل الوضع الفاتح/الداكن إلى شريط الإدارة مع إبقاء لوحة الألوان الأصلية لمنصة مناسبات (الأخضر الزمردي والشامبانيا).
- تحسين حالات التنقل النشط وإمكانية الوصول إلى أزرار فتح وإغلاق القائمة.
- الإبقاء على مسارات لوحة مناسبات ومكونات بياناتها وسلوك تسجيل الخروج عبر Firebase دون نقل منطق وظائف ARZAQ.

### Notes
- ARZAQ مشروع وظائف مستقل مبني بـ React وVite، وليس مكتبة مكونات قابلة للتركيب مباشرة داخل Next.js؛ تم اعتماد أنماط الواجهة والسلوك فقط وتكييفها.
- بيانات لوحة الإدارة ما زالت تجريبية ومحلية كما هو موثق أدناه؛ لم يتم ربطها بـ Firestore في هذا التحديث.
- يلزم التحقق من البناء والنشر الفعلي قبل اعتبار التحديث جاهزاً للإنتاج.

# سجل التغييرات

## [0.7.0] - 2026-11-29

### Added
- إضافة صفحة تسجيل دخول إدارية على المسار `/admin/login` باستخدام Firebase Authentication بالبريد الإلكتروني وكلمة المرور.
- التحقق بعد تسجيل الدخول من مستند `users/{uid}` في Firestore، واشتراط `role: "admin"` و`active: true`.
- حماية مسارات لوحة الإدارة عبر مكوّن تحقق يعيد المستخدم غير المسجل أو غير المصرح له إلى صفحة الدخول.
- إضافة إجراء تسجيل خروج ينهي جلسة Firebase Authentication من لوحة الإدارة.
- إضافة رسائل توضيحية لحالات نقص إعداد Firebase أو عدم امتلاك الحساب لصلاحية الإدارة.

### Security
- لا تُمنح صلاحية الإدارة اعتماداً على البريد الإلكتروني؛ المرجع هو سجل المستخدم في Firestore.
- تبقى قواعد Firestore هي طبقة الحماية الفعلية للبيانات، ولا يُعد إخفاء واجهة الإدارة بديلاً عنها.

### Notes
- لم يتم تشغيل lint أو build أو اختبار تسجيل الدخول على نشر فعلي في هذه الخطوة.
- يجب إضافة متغيرات `NEXT_PUBLIC_FIREBASE_*` إلى بيئة Vercel وإعادة النشر قبل تجربة صفحة الدخول على الموقع المنشور.
- وحدات الإدارة ما زالت تستخدم بيانات تجريبية و`localStorage`؛ لم يتم ترحيلها إلى Firestore بعد.
- يجب تغيير كلمة مرور حساب المدير التي سبق مشاركتها في المحادثة، وعدم إعادة استخدامها.

# سجل التغييرات

## [0.6.1] - 2026-11-29

### Security
- تشديد قواعد Firestore لمنع تعديل أدوار المستخدمين وحالات تفعيلهم من العميل.
- تقييد حقول تعديل ملفات مقدمي الخدمات والخدمات والطلبات وعروض الأسعار والمحادثات.
- اشتراط أن يكون مقدم الخدمة معتمداً قبل إنشاء طلب جديد.
- حصر إنشاء الرسائل بأحد أطراف المحادثة والتحقق من المرسل ونوع الرسالة.
- منع إنشاء سجلات التدقيق من تطبيق المتصفح؛ يجب أن تنشأ من خادم موثوق.
- تقييد حقول إنشاء طلبات الانضمام والطلبات وعروض الأسعار والتقييمات.
- الإبقاء على الرفض الافتراضي لأي مجموعة غير معرفة.

### Notes
- هذه قواعد أساس أكثر تشدداً وليست اعتماداً إنتاجياً نهائياً.
- لم يتم نشر القواعد أو اختبارها عبر Firebase Emulator؛ يجب اختبارها قبل استقبال مستخدمين حقيقيين.
- واجهات السوق ولوحات التحكم ما زالت تستخدم بيانات العرض وlocalStorage، ولم يتم ربطها بهذه القواعد بعد.
- يجب أن تتطابق أسماء الحقول في عمليات الكتابة والاستعلامات مع المخطط الموثق في FIREBASE_SETUP.md.

## [0.6.0] - 2026-11-29

### Added
- إضافة اعتماد Firebase Web SDK باستخدام تهيئة عميل واحدة قابلة لإعادة الاستخدام.
- قراءة إعدادات Firebase من متغيرات البيئة العامة بدلاً من تضمينها في ملفات المصدر.
- إضافة `.env.example` لتوضيح متغيرات إعداد تطبيق الويب.
- إضافة `firebase.json` لربط إعدادات Firestore بقواعد الحماية والفهارس.
- إضافة قواعد Firestore أولية للمستخدمين ومقدمي الخدمات والخدمات والطلبات وعروض الأسعار والاشتراكات والمحادثات والتقييمات والإشعارات والمحتوى وسجل الإدارة.
- إضافة تعريفات الفهارس المركبة المطلوبة للاستعلامات الأساسية.
- إضافة دليل إعداد Firebase وتفعيل البريد وكلمة المرور وإنشاء Firestore وتهيئة أول مدير.

### Security
- منع المستخدم من تعيين دور المدير من خلال إنشاء أو تحديث ملفه الشخصي.
- جعل الوصول الافتراضي للمجموعات غير المعرفة مرفوضاً.
- قصر إدارة التصنيفات والاشتراكات والبنرات وسجل الإدارة على المدير.

### Notes
- تمت إضافة أساس الاتصال والقواعد فقط؛ لم يتم بعد ترحيل الشاشات الحالية من بيانات العرض و`localStorage` إلى Firestore.
- لم يتم نشر قواعد Firestore إلى مشروع Firebase؛ يلزم تنفيذ خطوات `FIREBASE_SETUP.md` بحساب مالك المشروع.
- لم يتم تفعيل Authentication أو إنشاء قاعدة Firestore أو إنشاء حساب مدير من داخل ChatGPT.
- لم يتم تشغيل Firebase Emulator أو اختبارات lint/build، ولم يتم النشر.
- رفع الملفات غير مفعّل؛ لا يتم استخدام Firebase Storage في هذا الأساس.

يتم تسجيل التغييرات المهمة في هذا الملف بترتيب زمني عكسي، مع فصل التغييرات حسب الإصدار. عمليات إنشاء الملفات وتحديثها موثقة أيضاً في سجل GitHub كـ commits مستقلة.

## [0.5.0] - 2026-11-29

### Added
- إنشاء لوحة الإدارة المركزية على المسارات `/admin` و`/admin/dashboard`.
- إضافة مؤشرات عامة لعدد مقدمي الخدمات والعملاء والطلبات والتصنيفات والاشتراكات المعلقة.
- إنشاء صفحة مراجعة مقدمي الخدمات مع البحث والاعتماد والرفض وإعادة الطلب للمراجعة.
- إنشاء صفحة إدارة العملاء وتغيير حالة الحساب.
- إنشاء إدارة التصنيفات الرئيسية والفرعية مع دعم اختيار تصنيف أب من أي مستوى وتفعيل/إيقاف التصنيف.
- إنشاء صفحة إدارة الاشتراكات ومتابعة نوع الحساب والمدة والحالة، مع توحيد المزايا والصلاحيات.
- إنشاء صفحة إدارة الطلبات وتحديث الحالات وتصدير بيانات الطلبات التجريبية إلى CSV.
- إنشاء صفحة إدارة البنرات والمحتوى الترويجي مع حفظ المسودات والنشر التجريبي.
- إنشاء صفحة إدارة الإشعارات وإنشاء الإشعارات وتغيير حالاتها محلياً.
- إنشاء صفحة الأدوار والصلاحيات مع أدوار وصفية قابلة للإضافة والتفعيل والتعطيل.
- إنشاء سجل تدقيق محلي لعمليات لوحة الإدارة.
- إضافة تخزين محلي لبيانات لوحة الإدارة عبر `localStorage`.
- إضافة واجهة متجاوبة للوحة الإدارة مع قوائم جانبية وجداول ونماذج وحالاتها.

### Changed
- تحديث README لتوثيق مسارات واجهة مقدم الخدمة وحدود النموذج التجريبي.
- تحديث هذا السجل لتوثيق إصدار لوحة الإدارة.
- استيراد أنواع React صراحة في مكون مساحة العمل لتجنب الاعتماد على React namespace العام.

### Notes
- لا توجد مصادقة إدارية أو فرض صلاحيات أو قاعدة بيانات أو تحقق قانوني من الوثائق.
- إجراءات الاعتماد والرفض وتفعيل الاشتراك ونشر المحتوى والإشعارات محاكاة محلية فقط.
- بيانات العملاء ومقدمي الخدمات والطلبات والاشتراكات تجريبية وليست سجلات حقيقية.
- سجل التدقيق محفوظ في متصفح العرض ويمكن تغييره؛ لا يعد سجلاً أمنياً.
- لم يتم تشغيل `npm install` أو `npm run lint` أو `npm run build` في بيئة تنفيذ فعلية، ولم يتم نشر المشروع.

## [0.4.0] - 2026-11-29

### Added
- إنشاء مساحة عمل موحدة لواجهات مقدم الخدمة ومكون مشترك يعرض المحتوى حسب المسار.
- إنشاء مسار تسجيل مقدم الخدمة `/provider/register` مع اختيار فرد مستقل أو شركة/مؤسسة.
- إضافة حقول التسجيل وبيانات النشاط والمدينة والوثائق المناسبة لنوع الحساب.
- إضافة اختيار تصنيفات متعددة لحساب مقدم الخدمة الواحد.
- إنشاء لوحة مقدم الخدمة `/provider/dashboard` مع مؤشرات الخدمات والطلبات وحالة المراجعة وإجراءات سريعة.
- إنشاء صفحة إدارة الخدمات والمنتجات `/provider/services`.
- إنشاء صفحة إضافة خدمة أو منتج `/provider/services/new` مع اختيار التصنيف والمدينة ونوع العنصر.
- إضافة طرق تسعير متعددة لكل عنصر ووحدات قياس تشمل الفرد والكيلو والقطعة والساعة واليوم والمتر والطاولة والباقة والطلب المخصص.
- إضافة حقول الحد الأدنى والأعلى للكمية ومدة التنفيذ والخيارات الإضافية.
- إنشاء صفحة الطلبات `/provider/requests` مع حالات قابلة للتغيير داخل النموذج.
- إنشاء صفحة الاشتراك `/provider/subscription` بخياري شهري وسنوي مع توحيد المزايا والصلاحيات.
- إضافة تخزين محلي عبر `localStorage` للخدمات والطلبات التي ينشئها المستخدم في واجهة مقدم الخدمة.
- إضافة أنماط CSS متجاوبة للوحة مقدم الخدمة ونماذجها والجداول وحالاتها.
- ربط زر تسجيل مقدم الخدمة في رأس الموقع بمسار التسجيل الجديد.

### Changed
- تحديث README لتوثيق مسارات واجهة مقدم الخدمة وقواعد نموذج العمل وحدود المحاكاة.
- تحديث هذا السجل لتوثيق إصدار لوحة مقدم الخدمة.
- استيراد أنواع React صراحة في مكون مساحة العمل لتجنب الاعتماد على React namespace العام.

### Notes
- التسجيل وحفظ بيانات النشاط غير متصلين بخادم؛ رسالة الإرسال توضيح تجريبي فقط.
- اختيار الوثائق والصور لا يرفع الملفات إلى تخزين سحابي.
- لا توجد مصادقة أو قاعدة بيانات أو مراجعة إدارية فعلية أو نشر للخدمات.
- حالات الطلبات وتحديد الاشتراك محاكاة محلية، ولا يوجد دفع أو إشعارات أو مراسلات حقيقية.
- بيانات البداية تجريبية ويمكن تعديلها في واجهة النموذج.
- لم يتم تشغيل `npm install` أو `npm run lint` أو `npm run build` في بيئة تنفيذ فعلية.

## [0.3.0] - 2026-11-28

### Added
- إنشاء صفحة استكشاف الخدمات على المسار `/explore`.
- إضافة بحث فوري بالاسم ومقدم الخدمة والتصنيف والمدينة والكلمات الوصفية.
- إضافة تصفية حسب التصنيف والمدينة والسعر الابتدائي.
- إضافة ترتيب النتائج حسب التقييم والسعر.
- إضافة بطاقات خدمات تتضمن مقدم الخدمة والمدينة والتقييم والسعر الابتدائي.
- إنشاء صفحات تفاصيل مستقلة للخدمات على المسار `/services/[slug]`.
- إضافة خيارات تسعير متعددة تدعم الفرد والباقة والقطعة والساعة واليوم والمتر والطلب المخصص.
- إضافة التحكم بالكمية وحساب الإجمالي التقديري.
- إضافة نموذج تجريبي لطلب عرض السعر مع توضيح أنه لا يرسل أو يخزن البيانات.
- إضافة ست خدمات تجريبية موزعة على ستة تصنيفات وأربع مدن سعودية.
- تطوير الصفحة الرئيسية لتتضمن روابط الاستكشاف وخدمات مقترحة وخطوات الاستخدام.

### Changed
- توسيع ملف CSS لدعم صفحات الاستكشاف وتفاصيل الخدمة والطلب التجريبي.
- توحيد استخدام المكونات المشتركة في الصفحة الرئيسية وصفحات السوق.
- ضبط روابط التنقل المشتركة لتعمل من الصفحة الرئيسية والصفحات الداخلية.

### Notes
- أسماء مقدمي الخدمات والأسعار والتقييمات والبيانات المعروضة تجريبية وليست عروضاً تجارية حقيقية.
- المفضلة والبحث والتصفية وحساب الأسعار تعمل داخل الواجهة فقط ولا تحفظ بيانات المستخدم.
- نموذج طلب عرض السعر محاكاة محلية ولا ينشئ حجزاً أو يرسل رسالة إلى مقدم الخدمة.
- لا يوجد ربط بقاعدة بيانات أو مصادقة أو بوابة دفع أو محادثات فعلية.

## [0.2.0] - 2026-11-28

### Added
- إنشاء ملف مركزي لمتغيرات التصميم يشمل الألوان والمسافات والزوايا والظلال.
- إضافة مكونات واجهة مشتركة: Container وButtonLink وSectionHeading وEyebrow وCategoryCard.
- إنشاء مكوني الرأس والتذييل المشتركين للموقع.
- توثيق الهوية البصرية وقواعد الاستخدام في DESIGN_SYSTEM.md.
- إضافة أنماط أساسية للتركيز وإمكانية الوصول والاستجابة للشاشات المختلفة.

### Changed
- إعادة تنظيم CSS ليرتكز على متغيرات التصميم.
- إعادة بناء الصفحة الرئيسية لاستخدام المكونات المشتركة بدلاً من تكرار markup.
- تحسين بيانات الصفحة الوصفية وOpen Graph باللغة العربية.
- إزالة عنوان النطاق التجريبي غير المعتمد من إعدادات metadata.

## [0.1.0] - 2026-11-28

### Added
- تأسيس مشروع Next.js باستخدام App Router وTypeScript.
- إعداد إعدادات TypeScript وNext.js وESLint.
- إضافة تخطيط عربي باتجاه RTL وبيانات وصفية أساسية.
- اعتماد الهوية البصرية المبدئية Emerald & Champagne.
- إنشاء واجهة رئيسية أولية تعرض فكرة المنصة والتصنيفات الرئيسية.
- إضافة ملف README يشرح التشغيل والنطاق الحالي.
- إضافة ملف .gitignore للملفات المحلية والمولدة.

### Notes
- هذه واجهة تأسيسية للنموذج الأولي وليست نسخة إنتاجية.
- لم يتم ربط قاعدة بيانات أو خدمات دفع أو مصادقة أو رسائل أو حجوزات فعلية.
