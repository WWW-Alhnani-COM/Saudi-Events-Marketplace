# Operational Validation Plan

This checklist is intentionally scheduled for execution only after the implementation work is complete, as requested.

## Identity and permissions
- Customer sign-in, session restoration, profile access, and customer-only APIs.
- Provider sign-in, active/approved/verified gating, and provider ownership checks.
- Admin and admin-staff access, including orders.manage and finance.manage isolation.

## Marketplace and bookings
- Public service discovery and category filters.
- Service detail customization validation.
- Cart creation, quantity changes, and multi-provider checkout.
- Availability windows, booking locks, collision prevention, cancellation, and status transitions.
- Quotation creation, revision, acceptance, and rejection, including accepted quotation totals.

## Communication and engagement
- Conversation creation and participant-only message access.
- Internal notifications, read state, and recipient isolation.
- Review eligibility after completion, duplicate prevention, and moderation.
- Customer/provider complaints, replies, and administrator event history.

## Demo financial workflows
- Commission configuration and permission enforcement.
- Completed-order reconciliation, idempotency, accepted quotation amount handling, and missing-amount reporting.
- Customer invoice ownership and draft-only status.
- Provider balance calculation and payout amount limits under concurrent requests.
- Admin payout review decisions and audit history.
- Verify that no endpoint triggers a payment gateway, bank transfer, or other external integration.

## Release and production checks
- Firestore Rules and indexes deployment through GitHub Actions.
- Application build and CI checks.
- Render deployment status and production smoke checks.
- Verify the explicit demo notices for payments, payouts, file uploads, and deferred external integrations.

No tests, lint, build, emulator execution, or production smoke checks should be run before the implementation phase is declared complete.
