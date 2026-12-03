# Printers & receipts

> Connect ESC/POS thermal receipt and kitchen printers to SmartPOS over the network or as a Windows shared printer, or print through the system dialog.

Web page: https://smartpos.co/docs/printers/

SmartPOS prints straight to ESC/POS thermal printers, the kind most shops use for receipts. You can send receipts to one printer and order tickets to another, such as a kitchen or bar printer.

## Without a thermal printer

If you haven't added a printer, SmartPOS opens your computer's normal print dialog instead. That works with any printer, or with **Save as PDF**. For full-page invoices on an office printer, set **Default POS Receipt** to **Desktop Printer Page (A4)** in [Settings](https://smartpos.co/docs/settings/#receipts).

## Adding a printer

Open **Printers** and click **Create**.

- **Name**: A name you'll recognise, such as “Front counter” or “Kitchen”.
- **Type**: **Network** for a printer with an Ethernet or Wi-Fi connection, or **Shared** for a printer shared from Windows.
- **Printer IP Address, Port**: Network printers only. The printer's IP address and port. The port is usually `9100`.
- **Shared Printer Path**: Shared printers only. The printer's share name, such as `POS-80`, or a full path such as `\\SHOP-PC\POS-80`.
- **Line Length**: Characters per line: usually 42 or 48 for 80 mm paper and 32 for 58 mm paper.
- **CodePage, Encoding**: The character set the printer uses. Change them if accented or non-Latin characters print wrongly.
- **Set as receipt printer**: Print customer receipts on this printer.
- **Set as order printer**: Print order tickets (**Print Order** on the POS screen) on this printer.

## Network printers

Most thermal printers print a self-test page with their IP address when you hold the feed button while turning them on. Give the printer a fixed IP address in your router so it doesn't change. SmartPOS connects to it directly, so it works the same on macOS, Windows and Linux.

## Windows shared printers

For a USB printer on Windows, install the printer's driver (or the *Generic / Text Only* driver), then open the printer's properties and share it under **Sharing → Share this printer**. Enter the share name in SmartPOS. If you enter just the name, SmartPOS adds this computer's name for you.

## What's on the receipt

Receipts show your logo and business details, the receipt header, the items, discounts and taxes, the payment and change, the receipt footer, and a QR code (see [Taxes](https://smartpos.co/docs/taxes/#qr-codes)). Edit the header and footer in [Settings](https://smartpos.co/docs/settings/#receipts).

## Troubleshooting

- **Nothing prints from a network printer**: check that the computer and printer are on the same network, and that the IP address and port are right. Try opening `http://<printer-ip>` in a browser, since many printers have a status page.
- **“Couldn't open shared printer path”**: check the share name in Windows, and that the printer is shared.
- **Wrong characters**: choose the CodePage listed in your printer's manual for your language, or try the other encoding.
- **Lines wrap or look short**: adjust the Line Length to match your paper width.

Printing errors are written to the log file, which you can open from the app menu with **Open Logs**.
