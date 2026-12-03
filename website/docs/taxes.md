# Taxes

> Set up sales tax and VAT rates in SmartPOS, including fixed and percentage taxes, state-level taxes and compound taxes.

Web page: https://smartpos.co/docs/taxes/

Add each tax rate you charge once under **Taxes**. Then pick them on products, orders and expenses.

## Adding a tax

Open **Taxes** and click **Create**, or press `Ctrl` + `Alt` + `T`.

- **Name**: How the tax appears on receipts, for example “VAT 15%” or “GST”.
- **Code** (optional): A short code, if the tax has one.
- **Rate**: The amount or percentage.
- **Type**: **Percentage** of the amount, or a **Fixed** amount.
- **This is state level tax** (optional): For countries with state or provincial taxes.
- **Apply to same state customers** (optional): With a state-level tax: tick it to apply the tax to customers in your state, or leave it unticked to apply it to customers in other states.
- **This is compound tax** (optional): Calculated after the other taxes, on the total including them.

## Where taxes apply

- **Product taxes** are set on each [product](https://smartpos.co/docs/products/#tax-method), along with whether its price includes tax (inclusive) or not (exclusive).
- **Order taxes** apply to a whole sale or purchase. A **Default order tax** in Settings is added to every new POS order.
- **Expense taxes** split an expense into its net amount and tax for your records.

Receipts and invoices show a tax summary, and the [Tax & Total](https://smartpos.co/docs/reports/#tax-and-total) report adds it all up for a period.

## QR codes on receipts

Receipts and invoices include a QR code containing your business name, tax number, the date, the total and the tax. It follows the format used for simplified tax invoices in Saudi Arabia (ZATCA phase 1). Enter your **Tax Number** in [Settings](https://smartpos.co/docs/settings/#business-details) so it's included.
