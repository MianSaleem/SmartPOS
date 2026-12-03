# Users & roles

> Add SmartPOS users, choose between admin, manager and staff roles, sign in with staff cards and reset forgotten passwords.

Web page: https://smartpos.co/docs/users/

Give everyone who uses SmartPOS their own account. Each sale, payment and expense records who made it, and the role decides what each person can see and change.

## Roles

| Role | Can do |
| --- | --- |
| **Admin** | Everything, including deleting records, users, settings, backups, restore and reset. |
| **Manager** | See and edit everyone's records, including purchases, returns, adjustments and taxes. They can't delete records or open users and settings. |
| **Staff** | Sell on the POS screen and work with their own sales, payments and expenses. |

A user is staff when neither **Admin** nor **Manager** is ticked.

## Adding a user

Open **Users** and click **Create**.

- **Name**: The person's full name, shown on receipts as “Serving by”.
- **Username**: What they type to sign in.
- **Password**: Their password, typed twice to confirm.
- **Active**: Only active users can sign in. Untick it when someone leaves instead of deleting them, so their history stays intact.
- **Admin / Manager**: The role, as described above.

> **Replace the built-in admin.** The `_admin` account created at first launch works, but create a personal admin account for yourself too. Then each admin action shows who did it.

## Staff cards

Every user has a staff card with a QR code. Print it from **Users**, and at the sign-in screen choose **Sign in with code** and scan the card. There's no typing at a busy till. If a card is lost, click **Issue new card code**. Previously printed cards stop working immediately.

## Forgotten password

On the sign-in screen, click **Forgot password? Reset Now** and enter the username.

- **With security questions**: answer them, then choose a new password.
- **Admin without security questions**, or with forgotten answers (click **Forgot the answers? Recover with a file**): SmartPOS shows a one-time code and a file path. Create a plain text file named `smartpos-recovery.txt` at that path containing only the code, then set the new password. This proves you have access to the computer itself. The file is deleted after use, and the code changes on every attempt.
- **Staff and managers** without security questions: an admin resets the password from **Users**.

Users can change their own password and security questions from the user menu in the top bar (**Your Profile** and **Change Password**).
