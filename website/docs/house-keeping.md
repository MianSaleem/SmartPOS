# Returns & stock adjustments

> Record customer returns, returns to suppliers, damaged, expired and found stock in SmartPOS House Keepings.

Web page: https://smartpos.co/docs/house-keeping/

**House Keepings** is where you record anything that changes stock outside a normal sale or purchase: returns in both directions, and stock that's damaged, expired or turns up unexpectedly.

## Types

| Type | Use it when | Stock | Balance |
| --- | --- | --- | --- |
| **Return Sale** | A customer brings items back. | Added back | The customer's balance goes down by the return value. |
| **Return Purchase** | You send items back to a supplier. | Removed | What you owe the supplier goes down. |
| **Damage Stock** | Items are broken or unsellable. | Removed | — |
| **Expired Stock** | Items are past their date. | Removed | — |
| **Found Unknown** | A stock count finds more than SmartPOS expected. | Added | — |

## Recording an entry

Open **House Keepings** and click **Create**, or press `Ctrl` + `Alt` + `K`.

- **Type**: One of the types above.
- **Date**: When it happened.
- **Reference** (optional): Your own reference, or leave blank to generate one.
- **Customer / Supplier**: Required for returns: the customer returning items, or the supplier you're returning to.
- **Items**: Scan or search to add products, and enter the quantities. Customer returns use the selling price, and everything else uses cost.
- **Taxes** (optional): For returns, the taxes and tax method to apply, so the refund matches the original invoice.
- **Note** (optional): Why the stock changed, for example “dropped crate” or “annual count”.

Each entry appears in the product trail, so you can always see why a quantity changed. Editing or deleting an entry reverses its effect first.

## Refunding a customer

A **Return Sale** lowers what the customer owes, or gives them credit if they've already paid. If you hand back money, record it as a [payment](https://smartpos.co/docs/payments-expenses/) to the customer as well.
