# Import from CSV

> Import categories, customers, suppliers and products into SmartPOS from CSV files, including product photos.

Web page: https://smartpos.co/docs/import/

Moving from a spreadsheet or another system? Import your categories, customers, suppliers and products from CSV files instead of typing them in.

## How importing works

1. Create a CSV (comma-separated values) file in the format below. Any spreadsheet app can save one: choose **File → Save as → CSV**.
2. Open the list you're importing into, such as **Products**, and click **Import**.
3. Click **Select**, choose your file and click **Read**. SmartPOS shows what it found, so you can check it.
4. Click **Save** to import. SmartPOS reports what was added or updated.

> **Rules for every file:** the first row must contain the column names exactly as shown. Put values that contain a comma in double quotes, for example `"817, Kundewalan Chowk"`. Save the file as UTF-8 if it contains accents or non-Latin text.

Import in this order, so products can find their categories, units and taxes: taxes and units (added by hand), then categories, then products.

## Categories

```
name,code,subcategories
Beverages,BEV,Hot Drinks.HOT|Cold Drinks.COLD
Bakery,BAK,
```

Write each subcategory as `Name.Code` and separate them with `|`. Leave the column empty if a category has no subcategories. A row with the name of an existing category updates it. Category codes must be unique.

## Customers and suppliers

Both use the same columns:

```
name,company,phone,email,address,state,country
Mr. Ajay Kumar,Ajay Holdings Inc.,+9110112233,ajay@example.com,"817, Kundewalan Chowk",Delhi,India
Ng Lee,,+60101122333,nglee@example.com,"155, Jalan Haruan 2/19, Seremban",Negeri Sembilan,Malaysia
```

Use full country and state names. Phone numbers must be unique, and a row with an existing phone number updates that customer or supplier.

## Products

```
type,code,name,symbology,cost,price,quantity,alert_quantity,category,unit,taxes,tax_method,alt_name,details
Standard,TP01,Test Product 1,CODE128,11,18,10,,Drinks,Piece,VAT,Inclusive,,
Standard,TP02,Test Product 2,CODE128,12,20,10,5,Drinks,Piece,VAT,Exclusive,,Sold chilled
```

| Column | What to enter |
| --- | --- |
| `type` | `Standard` or `Service`. Combo products are created by hand, because they list other products. |
| `code` | The barcode or item code. A row whose code already exists updates that product. |
| `symbology` | `CODE128`, `CODE39`, `EAN5`, `EAN8`, `EAN13` or `UPC`. |
| `cost`, `price` | Numbers without a currency symbol. |
| `quantity`, `alert_quantity` | Opening stock and the low-stock level. `alert_quantity` can be empty. |
| `category`, `unit` | The **name** of an existing category and unit. |
| `taxes` | The **name** of an existing tax, or several names. Leave empty for none. |
| `tax_method` | `Inclusive` or `Exclusive`. |
| `alt_name`, `details` | Optional. |

### Product photos

To import photos too, create a folder named `product_photos` on your desktop before you click **Read**. Put one image per product in it, named after the product code: `TP01.png` or `TP01.jpg`. SmartPOS picks them up and resizes them to fit the POS grid.

> **Importing works in the desktop app only,** because it reads files from your computer.
