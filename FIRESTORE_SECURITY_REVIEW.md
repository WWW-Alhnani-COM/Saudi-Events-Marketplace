# Firestore Security Review

Date: 2026-11-30
Base reviewed: `main` at `692eeb04df33c967172c3f5eee4d1237f5380936`

## Findings addressed in this change

### 1. Private provider data was readable by every visitor
The previous `providers/{providerId}` rule allowed public reads whenever a provider had `status: "approved"`. The approval workflow stores the provider's email, phone number, and (for businesses) commercial-registration number in that same document. Firestore document reads return the whole document; rules cannot hide selected fields.

**Change:** reads are now limited to the document owner and active administrators. Customer-facing provider discovery currently derives provider cards from published services and does not query the private `providers` collection. If public provider profiles are needed later, create a separate sanitized public collection and publish only approved public fields.

### 2. Duplicate provider applications could be created under arbitrary document IDs
The registration flow already uses the Auth UID as the application document ID, but the rule did not enforce that convention.

**Change:** `providerApplications/{applicationId}` creation now requires `applicationId == request.auth.uid` as well as `ownerUid == request.auth.uid`.

### 3. Inactive providers could still receive new orders
Order creation previously checked only `status == "approved"`.

**Change:** the provider approval predicate now also requires `active == true`.

## Composite index review

The existing `firestore.indexes.json` was reviewed against the Firestore queries currently present in the repository:

- `orders`: `customerUid + createdAt DESC`
- `notifications`: `recipientUid + createdAt DESC`
- `customerFavorites`: `ownerUid + createdAt DESC`
- `customerCart`: `ownerUid + createdAt DESC`
- `supportTickets`: `ownerUid + createdAt DESC`
- `services`: existing composite definitions cover the status/active and category/status query patterns with createdAt ordering.
- Admin directory queries use single-field equality filters or bounded collection reads; no additional composite index was identified for those queries.

No index file change is proposed because the current compound customer queries are already covered by the committed index definitions. Firestore may still request an index if a future query shape changes; use the exact generated index link and update this file through a separate reviewed change.

## Required verification before publishing

Run the Firestore Rules unit tests with the Firebase Emulator Suite (or Rules Playground) for these cases:

| Actor | Operation | Expected |
|---|---|---|
| Anonymous visitor | Read any provider document | Deny |
| Customer A | Read provider B private document | Deny |
| Provider owner | Read own provider document | Allow |
| Active administrator | Read provider document | Allow |
| Authenticated user | Create application at a random document ID | Deny |
| Authenticated user | Create application at own UID, with matching ownerUid | Allow |
| Customer | Create order for approved and active provider | Allow |
| Customer | Create order for approved but inactive provider | Deny |
| Customer A | Read customer B profile or private collections | Deny |

The repository's existing GitHub quality workflow runs application lint/build checks; it does not compile or execute Firestore Rules tests. No Firebase Emulator test or production rules deployment was performed for this PR.

## Deployment boundary

This PR changes only the repository's rules and documentation. It does **not** publish `firestore.rules` or `firestore.indexes.json` to Firebase. Publishing rules can immediately change access to production data and must be performed separately after review and explicit authorization.
