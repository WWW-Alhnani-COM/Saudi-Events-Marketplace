# Firebase setup

Firebase project: `saudi-events-marketplace`

This repository is prepared for the Firebase Web SDK and Cloud Firestore. The application configuration is read from environment variables; Firebase credentials and service-account files must never be committed.

## 1. Register the local environment

Copy `.env.example` to `.env.local` and fill in the values from:

Firebase Console → Project settings → General → Your apps → Web app → SDK setup and configuration.

The web app configuration (including the Firebase API key) is designed to be used by a browser application. It is not a substitute for Firestore Security Rules. Do not place service-account private keys or Admin SDK credentials in `NEXT_PUBLIC_*` variables.

Required values:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Other SDK configuration values are optional for the current Firestore and Authentication foundation.

## 2. Enable Authentication

In Firebase Console:
1. Open Build → Authentication.
2. Select Get started.
3. Open Sign-in method.
4. Enable Email/Password.
5. Save.

Email-link, Google, phone and other providers are not enabled by this initial setup.

## 3. Create Cloud Firestore

In Firebase Console:
1. Open Build → Firestore Database.
2. Create the database using Production mode.
3. Choose the database location carefully; the location cannot be changed after creation.
4. Do not select test mode for a deployed application.

The current repository configuration targets Cloud Firestore. Realtime Database is not used by the application foundation.

## 4. Deploy the initial security rules and indexes

Install the Firebase CLI on a trusted development machine and authenticate with the Google account that owns the Firebase project. From the repository root, select the project and deploy only Firestore resources:

```bash
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes
```

Choose `saudi-events-marketplace` when prompted.

The rules intentionally deny access to collections not explicitly listed. They assume these document paths and core fields:
- `users/{uid}`: `role`, `active`, `displayName`, `email`, `phone`, `city`.
- `providerApplications/{applicationId}`: `ownerUid`, `status`.
- `providers/{providerId}`: `ownerUid`, `status`.
- `services/{serviceId}`: `ownerUid`, `providerId`, `status`, `active`.
- `orders/{orderId}`: `customerUid`, `providerId`, `status`.
- `quotations/{quotationId}`: `customerUid`, `providerUid`, `status`.
- `subscriptions/{subscriptionId}`: `ownerUid`.
- `conversations/{conversationId}`: `participantUids` (array of Firebase Auth UIDs).
- `conversations/{conversationId}/messages/{messageId}`: `senderUid`.
- `reviews/{reviewId}`: `customerUid`, `status`.
- `notifications/{notificationId}`: `recipientUid`, `isRead`, `readAt`.
- `banners/{bannerId}`: `status`.
- `adminLogs/{logId}`.

These are an initial security baseline, not a substitute for testing every query and workflow in the Firebase Emulator Suite before production use. Firestore rules are not filters: client queries must constrain results so every returned document satisfies the relevant read rule.

## 5. Bootstrap the first administrator safely

The initial administrator must be created manually by the project owner:
1. Enable Email/Password authentication and create the administrator user in Authentication.
2. Copy that user's Firebase Authentication UID.
3. In Firestore, create `users/{UID}` with at least:
   - `uid`: same UID
   - `role`: `admin`
   - `active`: `true`
   - `displayName`: administrator display name
   - `email`: administrator email
4. Never allow a normal client to set its own `role` to `admin`.

All subsequent user profile creation is intended to assign the `customer` role from the client. Provider onboarding is handled through `providerApplications`, then an administrator creates/approves a provider record.

## 6. Storage and the free plan

This initial Firebase integration does not upload files. Firebase Storage is deliberately not initialized because the project's requested deployment target is the no-billing Spark plan, and Cloud Storage availability for new Firebase projects may require a billing upgrade. Do not enable Blaze or attach a payment method without the project owner's explicit approval.

Until a separately approved storage solution is selected, provider documents, profile images and service media must not be treated as uploaded or stored.

## 7. Vercel environment variables

For a Vercel deployment, add the same `NEXT_PUBLIC_FIREBASE_*` values in Project → Settings → Environment Variables for the required environments, then redeploy. Do not commit `.env.local`.

## Current implementation boundary

The SDK initialization module is available at `app/lib/firebase/client.ts`. This commit establishes configuration, Firestore rules and index declarations. Existing marketplace and dashboard screens still contain demo/localStorage behavior until each workflow is migrated and verified against Firestore. Do not represent those screens as database-connected yet.
