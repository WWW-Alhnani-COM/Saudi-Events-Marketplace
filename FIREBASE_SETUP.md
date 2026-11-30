# Firebase setup

Firebase project: `saudi-events-marketplace`

This repository is prepared for the Firebase Web SDK and Cloud Firestore. The application configuration is read from environment variables; Firebase credentials and service-account files must never be committed.

## 1. Register the web app environment

Copy `.env.example` to `.env.local` and fill in the values from Firebase Console → Project settings → General → Your apps → Web app configuration.

Required values:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The browser Firebase API key is not a security boundary. Firestore Security Rules protect database access. Never place service-account private keys or Admin SDK credentials in `NEXT_PUBLIC_*` variables or Git.

## 2. Enable Authentication

In Firebase Console, open Build → Authentication → Sign-in method and enable Email/Password.

## 3. Create Cloud Firestore

Create the database in Production mode and choose its location carefully; the location cannot be changed after creation.

## 4. Administrator bootstrap

Create the first administrator account in Authentication. Then create a Firestore document at `users/{AUTH_UID}` with:
- `uid` (string): exact Firebase Authentication UID
- `role` (string): `admin`
- `active` (boolean): `true`
- `displayName` (string)
- `email` (string): administrator email

Only a trusted project owner should provision this first record manually. A user cannot assign or modify their own role or active state through the client rules.

## 5. Firestore rules

The maintained rules are in `firestore.rules`. They deny access by default and restrict profile, provider, service, order, quotation, conversation, message, review and notification writes to specified fields and actors.

Important:
- A provider must have a `providers/{providerId}` document with `ownerUid` equal to their Auth UID before creating services or quotations.
- A provider must have `status: "approved"` before a customer can create an order for them.
- Public service reads require `status: "published"` and `active: true`.
- Provider records are private: only the owning provider and active administrators can read `providers/{providerId}`. These documents contain contact and commercial-registration fields; public discovery must use a separately sanitized public-profile collection.
- Provider applications are limited to one document whose ID matches the authenticated UID.
- Orders can only target providers whose profile is both `approved` and `active`.
- Conversation creation currently supports exactly two participants.
- Admin audit events are server-only; browser clients cannot create them.
- Firestore rules are not filters. Queries must constrain results so every returned document satisfies its read rule.

These rules are a security baseline, not a production certification. The app's current dashboards and marketplace screens still use demo/localStorage behavior; they have not yet been migrated to Firestore. Do not assume the UI is database-connected.

## 6. Test before publishing

Before using real customer data, test both allowed and denied operations with the Firebase Emulator Suite or Rules Playground. At minimum test:
- customer cannot set `role: "admin"` or change `active`
- anonymous users and other accounts cannot read a provider's private `providers/{uid}` document; the owner and active admins can
- a provider cannot create a second application under an arbitrary document ID
- customers cannot create orders for providers that are inactive, even if their status is `approved`
- a user cannot read another user's private profile
- a provider cannot change `ownerUid`, approval status, or publish a service
- a customer cannot create an order for an unapproved provider
- a non-participant cannot read a conversation or its messages
- a conversation participant cannot add or remove participants
- a browser client cannot create admin audit records

Do not describe the rules as tested unless these checks have actually been run.

## 7. Free-plan and file-storage boundary

This integration does not upload files. Firebase Storage is not initialized. Do not enable Blaze or attach a payment method without explicit project-owner approval. Until a separately approved storage option is selected, provider documents and media are not uploaded or stored.

## 8. Render environment variables

Add the `NEXT_PUBLIC_FIREBASE_*` values from `.env.example` in the Render service → Environment settings, then choose Save, rebuild, and deploy. Do not commit `.env.local`. The Next.js browser bundle reads these public variables at build time.

## 9. Firebase Admin SDK on Render

Add `FIREBASE_SERVICE_ACCOUNT_JSON` as a secret environment variable in the Render service. Paste the complete service-account JSON from the correct Firebase project. Never add it to Git, `render.yaml`, or any `NEXT_PUBLIC_*` variable. This credential is used by the server-side route that provisions additional administrator accounts.

## 10. Administrator login

- Open `/admin/login` to sign in with the administrator's Firebase Authentication email and password.
- After authentication, the app reads `users/{AUTH_UID}` from Firestore and requires `role: "admin"` and `active: true`.
- Admin routes redirect unauthenticated or unauthorized users to the login page.
- The browser route guard is a user-interface gate only. Firestore Security Rules remain mandatory and are the database authorization boundary.
- Add all required `NEXT_PUBLIC_FIREBASE_*` variables from `.env.example` to the Render service environment, then rebuild and deploy. Never commit `.env.local`.

## Current implementation boundary

The SDK initialization module is available at `app/lib/firebase/client.ts`. Administrator sign-in and the admin route guard are implemented in `app/admin/login/page.tsx`, `app/admin/admin-auth-guard.tsx`, and `app/admin/layout.tsx`. The remaining marketplace and dashboard data still use demo/localStorage behavior and have not been migrated to Firestore. The current administrator dashboard is therefore protected by Firebase sign-in but its displayed records and actions are still demonstration data. No lint/build or deployed sign-in test has been performed as part of this change.


## 11. Operational integration scope

The provider workspace, customer service requests, quotations, order conversations, admin operational lists, categories, banners, and notifications read and write Firestore records. Admin dashboard counts are based on existing Firestore collections rather than seeded browser data. Provider application documents remain private to the owner and active administrators. The GitHub Actions Firebase deployment workflow deploys Firestore rules, indexes, and Storage rules when changes reach `main`; a preview pull request does not deploy production Firebase configuration.
