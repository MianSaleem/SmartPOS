# Settings

> Every SmartPOS setting explained: business details, app behaviour, payment methods, scale barcodes, currency, receipts, demo data and reset.

Web page: https://smartpos.co/docs/settings/

Settings control how SmartPOS looks and behaves. Only admins can open them, from the top bar or with `Ctrl` + `Shift` + `,`. Click **Save** at the bottom when you're done.

## Business details

- **Logo** (optional): Shown on receipts and invoices. Up to 400 × 200 px and 500 KB.
- **Business/Company name**: Your trading name.
- **Business/Company registration** (optional): Your company registration number.
- **Tax Number** (optional): Your VAT or sales tax number, printed on receipts and used in the receipt QR code.
- **Email address, Phone**: Printed on receipts and invoices.
- **Business/Company address** (optional): Printed on receipts and invoices.

## App settings

- **Theme**: Light, Dark or follow the System setting.
- **Locale**: The app's language: English, العربية (Arabic) or Español.
- **Enable RTL**: Right-to-left layout, used with Arabic.
- **Default category**: The category the POS screen opens on.
- **Default customer**: The customer selected for each new order, such as “Walk-in Customer”.
- **Default order tax** (optional): A tax added to every new order.
- **Rounding**: Round the grand total to the nearest 0.05, 0.10, 0.50 or 1.00, or turn rounding off.
- **POS item grid**: Show product names, photos or both on the POS screen.
- **After sale page**: Go back to the POS screen or show the receipt after each sale.
- **Auto print receipts**: Print the receipt automatically after each sale.
- **Table display rows**: How many rows each list shows per page.
- **Overselling**: Allow sales of items that are out of stock.
- **Date format**: How dates are written.

## Payment methods

The ways customers can pay, such as Cash, Card, Cheque or Bank transfer. Click **Add** for another method. **Gift Card** is always available and doesn't need adding. Register summaries total each method separately.

## Scale barcode settings

This section records the label format of a weighing scale: whether the barcode holds a weight or a price, its total length, and where the item code and the weight or price start and end.

> **Not active yet.** The current version saves these settings but doesn't read scale labels when you scan them. Until it does, sell weighed items by adding the product and typing the weight as the quantity.

## Currency & number format

- **Currency code**: The ISO currency code, such as USD, EUR, SAR or MYR.
- **Number format**: How numbers are grouped and which decimal separator is used.
- **Decimal points**: Decimal places for amounts.
- **Quantity decimal points**: Decimal places for quantities. Use 3 if you sell by weight.

## Receipt header & footer

Choose the default POS receipt: a narrow **POS Printer Receipt** for thermal printers, or a **Desktop Printer Page (A4)** for normal printers. You can upload a header image for A4 pages. The **Receipt Header** and **Receipt Footer** are printed above and below the items, for example opening hours or your returns policy. Printers themselves are set up in [Printers & receipts](https://smartpos.co/docs/printers/).

## Others

- **Enable Notifications**: Show a desktop notification when something goes wrong.
- **Enable Shortcuts**: Turn the [keyboard shortcuts](https://smartpos.co/docs/shortcuts/) on or off.
- **Google Drive backups**: Connect your Google Drive for off-site backups. See [Backups & sync](https://smartpos.co/docs/backups/#google-drive).

## Demo data and reset

At the bottom of Settings:

- **Load Demo Data** adds a sample café & mini-mart with categories, products, customers, suppliers and about a month of transactions. It's for exploring the app. Don't load it into a shop that's already trading.
- **Reset Data** deletes all products, categories, customers, suppliers, sales, purchases, payments, expenses, gift cards and registers. Users, settings and printers are kept. You confirm twice and type the text shown, and SmartPOS saves a backup to the Backups folder before deleting anything.
