# Demo Financial Workflows

## Scope
The finance module is an internal demonstration ledger. It is not a payment processor, wallet, bank integration, tax invoicing system, or settlement service.

## Commission
An administrator must set the commission percentage in Admin > Demo Finance before completed orders can be reconciled. The value is stored in `platformSettings/finance` as basis points and percentage. The supported range is 0% through 50%. Changing the rate affects newly reconciled entries; it does not silently rewrite existing financial entries.

## Reconciliation
The administrator can reconcile completed orders in a single reconciliation request. Each eligible order is represented by a deterministic `financialEntries/{orderId}` document and a draft `invoices/{orderId}` document. Re-running reconciliation skips existing ledger entries. Orders missing a valid positive total, customer UID, or provider UID are skipped and reported.

The gross amount is calculated from the accepted quotation total when the order has a valid accepted quotation; otherwise it is calculated from the sum of the order's item totals. The commission is rounded to two decimal places. Provider net amount is gross less commission.

## Expenses and reporting
Administrators with the finance permission can record internal demo expenses by category (operations, marketing, support, or other). The admin summary compares recorded commission revenue with demo expenses; it is an accounting indicator only, not a cash or bank balance.

## Provider payout requests
Providers can request a payout only up to their recorded net amount minus pending or approved demo requests. A request is marked `pending_demo`. An administrator can mark it `approved_demo` or `rejected_demo`. Approval is not a bank transfer and does not indicate payment.

## Customer invoices
Invoices are marked `draft_demo`, with `paymentStatus: not_connected` and `taxStatus: not_a_tax_invoice`. They are internal records only and must not be represented as tax invoices, receipts, or evidence of payment.

## Security
Browser clients have read-only access to their own financial entries, invoices, and payout requests. All writes are performed by authenticated server APIs. Finance settings are readable only by the primary administrator and staff accounts with finance.manage; settings are server-write-only.

## Explicit exclusions
- No payment gateway or external API.
- No actual collection, refund, transfer, or bank reconciliation.
- No VAT/tax computation or legally compliant invoice issuance.
- No real withdrawal settlement.
