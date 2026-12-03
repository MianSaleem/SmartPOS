# Sales

> Find, view, create and edit sales in SmartPOS, including pending sales, due dates, discounts and taxes.

Web page: https://smartpos.co/docs/sales/

Every sale from the point of sale screen ends up in **Sales**. You can also create sales here directly, which is useful for invoices, phone orders and sales on account.

![The Sales list with reference, customer, status, totals and payment columns.](https://smartpos.co/assets/img/screens/light-sales.webp)

## The sales list

The list shows each sale's date, reference, customer, status and totals. Click the reference to open the sale, or use the row actions to view, edit or delete it. Staff users see only their own sales. Admins and managers see everyone's.

## Viewing and sharing a sale

A sale opens as a compact invoice: your logo and business details at the top, then the date, reference and a QR code, the customer, the items, a tax summary and any note. Print it from there for a paper or PDF invoice.

## Creating or editing a sale

- **Date**: The date of the sale.
- **Reference** (optional): Your own reference number. Leave it blank and SmartPOS generates one.
- **Customer**: Who the sale is for. Search by name or add a new customer from the form.
- **Status**: **Pending** is a draft: it doesn't change stock or the customer's balance. **Completed** finalises the sale.
- **Items**: Scan a barcode or search to add products. Click an item to change its price, discount, unit or taxes, or set the quantity to `0` to remove it.
- **Discount** (optional): An order discount as an amount (`10`) or a percentage (`10%`). It applies to the item total including item taxes.
- **Taxes** (optional): One or more order-level taxes, with the tax method (exclusive or inclusive).
- **Due Date** (optional): When payment is due, for sales on account.
- **Note** (optional): Anything you want printed on the invoice or kept for reference.

## What happens automatically

When a sale is **Completed**, SmartPOS:

- takes the sold quantities out of stock (for combo items, from each item inside),
- adds the unpaid amount to the customer's balance, and
- records the sale in the product trail and in your reports.

Editing or deleting a completed sale reverses these changes and applies them again. SmartPOS also checks stock (unless overselling is allowed), the customer's due limit and each product's minimum price, just like the POS screen.

## Getting paid later

When a customer pays an outstanding balance, record it as a [payment](https://smartpos.co/docs/payments-expenses/). Pending sales are listed under **Alerts** so they don't get forgotten.
