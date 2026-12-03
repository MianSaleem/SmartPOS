# Categories & units

> Organise SmartPOS products with categories and subcategories, and sell in different units with subunit conversions.

Web page: https://smartpos.co/docs/categories-units/

Categories group your products on the POS screen and in reports. Units say how a product is counted, and subunits let you sell the same stock in another quantity, such as single cans from a 24-pack.

## Categories

Open **Categories** and click **Create**.

- **Name**: The name shown on the POS screen.
- **Code**: A short, unique code for the category.
- **Subcategories** (optional): A name and code for each subcategory. Click **Add Subcategory** for more rows.

The POS screen opens on the **Default category** you choose in Settings.

## Units and subunits

Open **Units** and click **Create**.

- **Name**: The base unit that stock is counted in, such as *Piece*, *Kilogram* or *Litre*.
- **Code**: A short code, such as `pc` or `kg`.
- **Subunits** (optional): Other units you sell in, each with a conversion to the base unit.

A subunit's **conversion operator** (plus, minus, multiply or divide) and **conversion value** turn a subunit quantity into the base unit. For example, with the base unit *Piece*:

| Subunit | Operator | Value | 1 subunit equals |
| --- | --- | --- | --- |
| Pack of 6 | Multiply | 6 | 6 pieces |
| Case of 24 | Multiply | 24 | 24 pieces |

In an order, click an item to switch it to a subunit. SmartPOS converts the quantity and price, and takes the right number of base units from stock.

## Importing categories

Categories, with their subcategories, can be imported from a CSV file. See [Import from CSV](https://smartpos.co/docs/import/#categories).
