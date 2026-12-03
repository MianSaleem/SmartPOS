# Products

> Add and manage products in SmartPOS: standard, combo and service items, barcodes, prices, taxes, stock alerts and the product trail.

Web page: https://smartpos.co/docs/products/

Products are what you sell. Each one has a code (usually its barcode), a cost and price, a category and unit, and optional taxes and stock alert.

![The Products list with photos, quantities, costs, prices, categories and units.](https://smartpos.co/assets/img/screens/light-products.webp)

*The product list, with low-stock items flagged.*

## The product list

**Products** lists everything with its photo, quantity, cost, price, category, unit and taxes. Click a photo, name or code to see the full details, including the barcode and QR code. Use **Low Stock** to show only items at or below their alert quantity.

## Product types

- **Standard**: a physical item you keep in stock.
- **Combo**: a bundle of other products, such as a meal deal or a gift box. Add the items and quantities that make it up. When it sells, SmartPOS takes stock from each item.
- **Service**: work you charge for, such as delivery, repairs or a fitting.

## Adding or editing a product

Click **Create** in Products, or use `Ctrl` + `Alt` + `I` from anywhere.

- **Photo** (optional): A `.png` or `.jpg` image, up to 320 × 200 px and 100 KB, shown in the POS grid.
- **Type**: Standard, Combo or Service.
- **Name**: The name on the POS screen and receipts.
- **Code**: The barcode or your own item code. Each code must be unique.
- **Symbology**: The barcode format, used when SmartPOS shows the barcode: CODE128, CODE39, EAN5, EAN8, EAN13 or UPC.
- **Cost**: What you pay for the item. Used for profit and stock value.
- **Price**: The selling price.
- **Min. Price** (optional): The lowest price the item can be sold for, after any discount.
- **Quantity**: The stock on hand. After the first save, stock changes through purchases, sales and adjustments.
- **Alert Quantity** (optional): When stock falls to this level, the item shows in low-stock alerts.
- **Category**: The category and optional subcategory. You can add one from the form.
- **Unit**: How the item is counted, such as piece, kg or box. You can add one from the form.
- **Taxes** (optional): One or more taxes that apply to this product.
- **Tax Method**: Whether the price already includes the tax. See below.
- **Alternate Name** (optional): A second name, for example in another language.
- **Details** (optional): A longer description.

## Inclusive or exclusive tax

With a price of 100 and a 10% tax:

| Tax method | Net price | Tax | Customer pays |
| --- | --- | --- | --- |
| **Exclusive**: tax is added on top | 100.00 | 10.00 | 110.00 |
| **Inclusive**: tax is part of the price | 90.91 | 9.09 | 100.00 |

Exclusive tax is `price × rate ÷ 100`. Inclusive tax is `price × rate ÷ (100 + rate)`.

## Stock and the product trail

SmartPOS keeps stock up to date as you work. Completed purchases add stock, completed sales remove it, and [returns and adjustments](https://smartpos.co/docs/house-keeping/) correct it. To see why a quantity changed, open the product's **Trail**. It lists every movement with its date, the record it came from, the quantity in or out, and the running balance.

By default, SmartPOS won't sell more than you have in stock. Turn on **Overselling** in [Settings](https://smartpos.co/docs/settings/#app-settings) if you'd rather sell first and receive stock later.

## Importing products

To add many products at once, including photos, use **Import** in Products. The file format is described in [Import from CSV](https://smartpos.co/docs/import/#products).
