# Point of sale

> Use the SmartPOS point of sale screen: open orders, add items, choose customers, take payment, print receipts and show a customer display.

Web page: https://smartpos.co/docs/pos/

The point of sale screen is where you sell. Open it from the top bar, the sidebar or with `Alt` + `P`.

![The SmartPOS point of sale screen: categories, a product grid and the current order.](https://smartpos.co/assets/img/screens/light-pos.webp)

*Categories on the left, products in the middle, the current order on the right.*

## Before you start

Selling happens inside a [cash register](https://smartpos.co/docs/registers/) shift. The first time you open the POS screen, SmartPOS asks for the cash in the drawer and opens a register for you. Close it at the end of the day to count the drawer.

## Screen layout

- **Top bar**: your open orders, the product search box and quick access to alerts, reports, settings and your user menu.
- **Categories**: click a category to show its products. The list scrolls when you have many.
- **Product grid**: click a product to add it to the order. Choose whether the grid shows names, photos or both in [Settings](https://smartpos.co/docs/settings/#app-settings).
- **Order**: the customer at the top, the items in the middle, and the totals and actions at the bottom.

## Adding items

There are three ways to add an item:

- **Scan the barcode** with a USB or Bluetooth scanner. You don't need to click the search box first.
- **Search** by name or code in the top bar and pick from the suggestions.
- **Click** a product in the grid.

Adding the same product again increases its quantity. To change an item, click its name in the order to edit the price, discount, quantity, unit or taxes. You can type the quantity directly in the order too. To remove an item, edit it and set the quantity to `0`.

### Weighed items

For items sold by weight, add the product and type the weight as the quantity, for example `1.25`. Set **Quantity decimal points** to 3 in [Settings](https://smartpos.co/docs/settings/#currency) to allow grams.

### Combo items

A [combo product](https://smartpos.co/docs/products/#product-types) sells as one line on the receipt, while SmartPOS takes the stock from each item inside it.

## Choosing a customer

Every sale belongs to a customer. The **default customer** (usually “Walk-in Customer”, set in Settings) is selected automatically. To sell to someone else, search for them in the box above the items. Click the view icon to see their details and balance, or the plus icon to add a new customer without leaving the screen.

> **Selling on credit?** Credit sales need a named customer. A sale to the default customer must be paid in full. If a customer has a **due limit**, SmartPOS stops a sale that would take their balance over it.

## Multiple orders and tables

You can keep several orders open at once, which is handy for restaurant tables or when a customer steps away to fetch something. Click **Open New Order** in the top bar and give it a reference, such as a table number. Switch between open orders from the **Orders** menu. Open orders are saved as you go, so they're still there after a restart.

## Discounts and taxes

Give a discount on a single item by clicking it in the order, or on the whole order with **Discount** at the bottom. Enter a fixed amount such as `5` or a percentage such as `10%`. Order-level tax works the same way through **Tax**. The default order tax is set in Settings.

If a product has a **minimum price**, SmartPOS won't let the sale go through below it. That stops discounts from going further than you allow.

## Taking payment

![Finalize Sale dialog showing payable 29.20, paying 50.00 and change 20.80.](https://smartpos.co/assets/img/screens/light-pay.webp)

*The payment dialog works out the change as you tap the cash buttons.*

1. Click **Payment**. The **Finalize Sale** dialog shows the grand total, rounding and the amount payable.
2. Tap the cash buttons to count the notes you received, or type the amount in **Paying**. SmartPOS shows the **Change** to give back.
3. Choose the **Payment method**. For a gift card, pick **Gift Card** and enter its number to see the balance.
4. Click **Submit**.

To take less than the full amount, enter what the customer is paying now. The rest is added to their balance and shows in [their statement](https://smartpos.co/docs/customers-suppliers/#statements).

After the sale, SmartPOS goes back to a new order or shows the receipt, depending on **After sale page** in Settings. With **Auto print receipts** turned on, the receipt prints straight away.

## Order tickets, bills and receipts

- **Print Order** sends the items to your order printer, for example in the kitchen or the bar.
- **Print Bill** prints the bill for the customer to check before paying.
- **Receipt** is printed after payment. It can include a QR code with your business and tax details, as required for simplified tax invoices in some countries.

Receipt printers and A4 invoices are set up in [Printers & receipts](https://smartpos.co/docs/printers/).

## Customer display

If you have a second screen facing the customer, open the **Customer View** from the top bar or with `Ctrl` + `Shift` + `B`. It opens a separate window that you can drag onto that screen. It shows the items, totals and who's serving them as you ring them up.

## Deleting an order

**Delete** at the bottom of the order removes the open order after you confirm. Nothing is recorded as a sale. To undo a sale that's already been paid, record a [return](https://smartpos.co/docs/house-keeping/).
