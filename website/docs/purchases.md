# Purchases

> Record purchases from suppliers in SmartPOS to add stock, track what you owe and keep costs up to date.

Web page: https://smartpos.co/docs/purchases/

Purchases record the stock you buy from suppliers. Completing a purchase adds the items to stock and adds what you still owe to the supplier's balance.

## Creating a purchase

Open **Purchases** and click **Create**, or press `Ctrl` + `Alt` + `P`.

- **Date**: The date of the purchase or the supplier's invoice.
- **Reference** (optional): The supplier's invoice number, or leave blank and SmartPOS generates one.
- **Supplier**: Who you bought from. Search by name, or add a new supplier from the form.
- **Status**: **Pending** is a draft. **Ordered** means you've placed the order but the goods haven't arrived. **Completed** means the goods are in, and it's the only status that changes stock.
- **Items**: Scan or search to add products, then enter the quantity and cost for each. Click an item to change its unit, discount or taxes.
- **Discount** (optional): A discount on the whole purchase, as an amount or a percentage.
- **Taxes** (optional): Order-level taxes and the tax method.
- **Due Date** (optional): When you need to pay the supplier.
- **Note** (optional): Anything worth keeping with the purchase.

## What happens automatically

When a purchase is **Completed**, SmartPOS adds the quantities to stock and records the movement in each product's trail. The unpaid amount is added to the supplier's balance. Record what you pay them as a [payment](https://smartpos.co/docs/payments-expenses/).

Pending purchases show under **Alerts** until you complete them.

## Returning stock to a supplier

To send items back, record a **Return Purchase** in [Returns & stock adjustments](https://smartpos.co/docs/house-keeping/).
