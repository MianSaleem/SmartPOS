# Customers & suppliers

> Manage customers and suppliers in SmartPOS, set due limits, see balances and print account statements.

Web page: https://smartpos.co/docs/customers-suppliers/

Customers and suppliers work the same way. Each has contact details and a running balance, so you always know who owes whom.

![The Customers list showing contact details, due limits and balances.](https://smartpos.co/assets/img/screens/light-customers.webp)

## Adding a customer or supplier

Open **Customers** or **Suppliers** and click **Create**. You can also add one without leaving the POS screen or a sale or purchase form.

- **Name**: The person's or business's name.
- **Company** (optional): The company they work for.
- **Phone**: A phone number. Each phone number can belong to only one customer.
- **Email Address** (optional): Used on invoices and statements.
- **Address** (optional): Printed on invoices.
- **Due Limit** (optional): Customers only. The most they can owe you. Sales that would take them over it are stopped.

## Balances, dues and advances

The list shows each balance as **Due** (they owe money) or **Adv.** (they've paid in advance). For customers, sales on account increase what's due, and payments and returns reduce it. For suppliers it works the other way: completed purchases increase what you owe, and your payments reduce it.

Customers close to their due limit appear under **Alerts → Customers reaching limit**.

## Statements

Open a customer's or supplier's **Statement** to see every transaction on their account: the date, the record, the amount as credit or debit, and the running balance. Print it to send with a payment reminder. Statements for any customer or supplier are also under **Reports**.

## The default customer

SmartPOS uses a default customer, such as “Walk-in Customer”, for counter sales where you don't need a name. Choose it in [Settings](https://smartpos.co/docs/settings/#app-settings). Sales to the default customer must be paid in full.

## Importing

Bring your existing customer and supplier lists in from a CSV file. See [Import from CSV](https://smartpos.co/docs/import/#customers-and-suppliers).
