# Demo Financial Workflows

## Scope and explicit boundaries
This module is an internal demonstration ledger. It is not a payment processor, wallet, bank integration, tax invoicing system, or settlement service. It does not connect to any external provider and does not collect, refund, or transfer real money.

## Commission configuration
An administrator with finance permission configures the platform commission rate in Admin > Demo Finance. The allowed range is 0% through 50%. The value is stored in `platformSettings/finance` as basis points and percentage. Changing the rate affects entries created by later reconciliation runs; existing entries are immutable through the client UI.

## Completed-order reconciliation
Only orders whose lifecycle status is `completed` are eligible. The gross amount is calculated from the accepted quotation total when the order references a valid accepted quotation; otherwise it is the sum of the order item totals. Orders missing a positive total, customer UID, or provider UID are skipped.

Reconciliation processes up to 100 orders per request, ordered by document ID. It stores a cursor and snapshots the commission rate for the duration of a multi-batch run. The next request continues from the cursor. A deterministic `financialEntries/{orderId}` record prevents duplicate ledger entries; the invoice is `invoices/{orderId}`. Each order is written in its own transaction so a failed request can be safely retried. When a page contains fewer than 100 orders, the cursor is reset and the cycle is complete.

The commission and provider net amounts are rounded to two decimal places. This is a demo accounting calculation only and does not assert that the customer paid.

## Provider balances and payout requests
Only active, approved, verified providers can view the demo financial ledger or request a payout. The available amount is the recorded provider net balance less pending and approved demo payout requests. Requests exceeding the available amount are rejected server-side. A request is marked `pending_demo`; an administrator with finance permission can mark it `approved_demo` or `rejected_demo`.

A pending or approved demo payout remains reserved to avoid creating duplicate withdrawal requests. Approval is only an internal workflow decision; it is not a bank transfer and does not mean money has been paid.

## Customer invoices
Customers can view invoices and ledger entries that belong to their own account. Invoices are marked `draft_demo`, with `paymentStatus: not_connected` and `taxStatus: not_a_tax_invoice`. They are internal draft documents only, not tax invoices, receipts, or proof of payment.

## Expenses and reporting
Administrators with finance permission can record internal demo expenses in operations, marketing, support, or other categories. The dashboard shows the loaded ledger totals, commission totals, expenses, and a demo net commission indicator. These figures are not bank balances or recognized financial statements.

## Security and audit
Browser clients cannot create or change financial settings, ledger entries, invoices, expenses, payout requests, or finance audit records. All writes go through authenticated server APIs. Customer/provider reads are restricted to their own records. Financial settings, expenses, and finance audit logs are restricted to administrators with `finance.manage` permission (or full administrators).

Financial audit events are stored separately in `financeAuditLogs` so administrators without finance permission cannot read amounts and finance actions through the general admin audit collection.

## Deferred work
- No payment gateway, bank, wallet, tax authority, or external service.
- No actual collection, refund, transfer, or bank reconciliation.
- No VAT/tax computation or legally compliant invoice issuance.
- No real withdrawal settlement or subscription payment automation.
- No external notifications or payment confirmation.
